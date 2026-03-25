"""
Core trip simulation engine.
Walks through the route, enforcing HOS rules and generating stops + daily log data.
"""

import logging
from datetime import datetime, timedelta

from . import services
from .hos_rules import (
    DRIVING_BEFORE_BREAK_HOURS,
    DROPOFF_HOURS,
    FUEL_INTERVAL_MILES,
    FUEL_STOP_HOURS,
    MAX_CYCLE_HOURS,
    MAX_DRIVING_HOURS,
    MAX_DUTY_WINDOW_HOURS,
    PICKUP_HOURS,
    PRE_TRIP_HOURS,
    REQUIRED_BREAK_HOURS,
    REQUIRED_OFF_DUTY_HOURS,
    RESTART_HOURS,
    DutyStatus,
)

logger = logging.getLogger(__name__)

EPS = 1e-6  # floating-point tolerance (hours)


# ---------------------------------------------------------------------------
# Public entry point
# ---------------------------------------------------------------------------

def plan_trip(data: dict) -> dict:
    """
    Main entry point called by the API view.
    Returns {route, stops, daily_logs}.
    """
    current_loc = services.geocode(data["current_location"])
    pickup_loc = services.geocode(data["pickup_location"])
    dropoff_loc = services.geocode(data["dropoff_location"])

    if not current_loc:
        raise ValueError(f"Could not geocode current location: {data['current_location']}")
    if not pickup_loc:
        raise ValueError(f"Could not geocode pickup location: {data['pickup_location']}")
    if not dropoff_loc:
        raise ValueError(f"Could not geocode dropoff location: {data['dropoff_location']}")

    # OSRM wants (lng, lat)
    waypoints = [
        (current_loc["lng"], current_loc["lat"]),
        (pickup_loc["lng"], pickup_loc["lat"]),
        (dropoff_loc["lng"], dropoff_loc["lat"]),
    ]
    route = services.get_route(waypoints)

    leg1 = route["legs"][0]  # current → pickup
    leg2 = route["legs"][1]  # pickup  → dropoff

    # Avg speed derived from OSRM (accounts for road types)
    total_dist = route["distance_miles"]
    total_dur = route["duration_hours"]
    avg_speed = total_dist / total_dur if total_dur > 0 else 55.0

    current_cycle_hours = data["current_cycle_hours"]

    # Simulate the trip
    sim = _TripSimulator(
        route_geometry=route["geometry"],
        total_route_miles=total_dist,
        avg_speed_mph=avg_speed,
        current_cycle_hours=current_cycle_hours,
        current_loc=current_loc,
        pickup_loc=pickup_loc,
        dropoff_loc=dropoff_loc,
        leg1_miles=leg1["distance_miles"],
        leg2_miles=leg2["distance_miles"],
    )
    sim.run()

    stops = sim.get_stops()
    daily_logs = sim.get_daily_logs()

    return {
        "route": {
            "geometry": route["geometry"],
            "total_distance_miles": round(total_dist, 1),
            "total_duration_hours": round(total_dur, 1),
        },
        "stops": stops,
        "daily_logs": daily_logs,
    }


# ---------------------------------------------------------------------------
# Trip simulator
# ---------------------------------------------------------------------------

class _TripSimulator:
    def __init__(
        self,
        route_geometry: list,
        total_route_miles: float,
        avg_speed_mph: float,
        current_cycle_hours: float,
        current_loc: dict,
        pickup_loc: dict,
        dropoff_loc: dict,
        leg1_miles: float,
        leg2_miles: float,
    ):
        self.geometry = route_geometry
        self.total_miles = total_route_miles
        self.avg_speed = avg_speed_mph
        self.current_loc = current_loc
        self.pickup_loc = pickup_loc
        self.dropoff_loc = dropoff_loc
        self.leg1_miles = leg1_miles
        self.leg2_miles = leg2_miles

        # Start time: right now, rounded to next quarter-hour
        now = datetime.utcnow().replace(second=0, microsecond=0)
        minute_round = (now.minute // 15 + 1) * 15
        if minute_round >= 60:
            now = now.replace(minute=0) + timedelta(hours=1)
        else:
            now = now.replace(minute=minute_round)
        self.start_time = now

        # HOS state
        self.clock = now
        self.driving_hours = 0.0       # driving in current duty window
        self.duty_hours = 0.0          # total on-duty in current window
        self.hours_since_break = 0.0   # driving since last 30-min break
        self.miles_driven = 0.0        # total trip odometer
        self.miles_since_fuel = 0.0

        # 70-hour/8-day cycle: simplified as a running accumulator seeded with
        # the user-provided current_cycle_hours and only reset by a 34-hr restart.
        # A true rolling window would drop hours from >8 days ago, but the API
        # only receives a single float (no per-day history), so this conservative
        # approach is the best we can do and matches standard ELD behaviour for
        # single-trip planning.
        self.cycle_hours = current_cycle_hours

        # Completed pickup / dropoff flags
        self.pickup_done = False
        self.dropoff_done = False

        # Events: [{type, status, start_time, end_time, hours, miles_at, location:{lat,lng}, city}]
        self.events: list[dict] = []

    # ------------------------------------------------------------------
    # Main simulation loop
    # ------------------------------------------------------------------

    def run(self):
        # If cycle is already exhausted, take a 34-hr restart before anything
        if self.cycle_hours >= MAX_CYCLE_HOURS - PRE_TRIP_HOURS - EPS:
            self._take_34hr_restart()
        else:
            self._add_on_duty_event(
                PRE_TRIP_HOURS, "pre_trip", self.current_loc, "Pre-trip inspection"
            )

        # Phase 1: drive to pickup
        self._drive_miles(self.leg1_miles)

        # Pickup stop
        self.pickup_done = True
        self._add_on_duty_event(
            PICKUP_HOURS, "pickup", self.pickup_loc, "Pickup - loading"
        )

        # Phase 2: drive to dropoff
        self._drive_miles(self.leg2_miles)

        # Dropoff stop
        self.dropoff_done = True
        self._add_on_duty_event(
            DROPOFF_HOURS, "dropoff", self.dropoff_loc, "Dropoff - unloading"
        )

        # End: go off duty
        self._add_event(
            event_type="end",
            duty_status=DutyStatus.OFF_DUTY,
            hours=0,
            label="Off duty",
        )

    # ------------------------------------------------------------------
    # Driving simulation
    # ------------------------------------------------------------------

    def _drive_miles(self, miles_to_drive: float):
        """Drive a certain number of miles, respecting all HOS limits."""
        remaining = miles_to_drive
        safety_counter = 0

        while remaining > EPS:
            safety_counter += 1
            if safety_counter > 2000:
                logger.error("Trip simulation safety limit reached")
                break

            # Guard: force fuel stop if counter overflowed past the interval
            if self.miles_since_fuel >= FUEL_INTERVAL_MILES - EPS:
                self._take_fuel_stop()

            # Time to drive the remaining distance at avg speed
            time_for_remaining = remaining / self.avg_speed

            # Find the soonest limit that would be hit
            max_drive_time = time_for_remaining
            limit_reason = None

            # 11-hour driving limit
            time_to_11 = MAX_DRIVING_HOURS - self.driving_hours
            if time_to_11 < max_drive_time - EPS:
                max_drive_time = max(time_to_11, 0)
                limit_reason = "11hr_driving"

            # 14-hour duty window
            time_to_14 = MAX_DUTY_WINDOW_HOURS - self.duty_hours
            if time_to_14 < max_drive_time - EPS:
                max_drive_time = max(time_to_14, 0)
                limit_reason = "14hr_window"

            # 8-hour driving → 30-min break
            time_to_break = DRIVING_BEFORE_BREAK_HOURS - self.hours_since_break
            if time_to_break < max_drive_time - EPS:
                max_drive_time = max(time_to_break, 0)
                limit_reason = "30min_break"

            # 70-hour cycle
            time_to_cycle = MAX_CYCLE_HOURS - self.cycle_hours
            if time_to_cycle < max_drive_time - EPS:
                max_drive_time = max(time_to_cycle, 0)
                limit_reason = "70hr_cycle"

            # Fuel stop every 1000 miles
            miles_can_drive = max_drive_time * self.avg_speed
            miles_to_fuel = FUEL_INTERVAL_MILES - self.miles_since_fuel
            if miles_to_fuel < miles_can_drive - EPS and miles_to_fuel > EPS:
                fuel_time = miles_to_fuel / self.avg_speed
                if fuel_time < max_drive_time - EPS:
                    max_drive_time = fuel_time
                    limit_reason = "fuel"

            # Drive whatever we can
            if max_drive_time > EPS:
                drive_miles = min(max_drive_time * self.avg_speed, remaining)
                drive_hours = drive_miles / self.avg_speed

                miles_before = self.miles_driven
                self.driving_hours += drive_hours
                self.duty_hours += drive_hours
                self.hours_since_break += drive_hours
                self.cycle_hours += drive_hours
                self.miles_driven += drive_miles
                self.miles_since_fuel += drive_miles

                self._add_event(
                    event_type="driving",
                    duty_status=DutyStatus.DRIVING,
                    hours=drive_hours,
                    label="Driving",
                    miles_start=miles_before,
                    miles_end=self.miles_driven,
                )
                self.clock += timedelta(hours=drive_hours)
                remaining -= drive_miles

            # Handle the limit that was hit
            if remaining <= EPS:
                pass
            elif limit_reason == "fuel":
                # Fuel stop (30 min) also satisfies the 30-min break
                self._take_fuel_stop()
            elif limit_reason == "30min_break":
                # If fuel is also needed soon, combine into one fuel stop
                if self.miles_since_fuel >= FUEL_INTERVAL_MILES * 0.85:
                    self._take_fuel_stop()
                else:
                    self._take_30min_break()
            elif limit_reason in ("11hr_driving", "14hr_window"):
                if self.cycle_hours >= MAX_CYCLE_HOURS - PRE_TRIP_HOURS - EPS:
                    self._take_34hr_restart()
                else:
                    self._take_10hr_rest()
            elif limit_reason == "70hr_cycle":
                self._take_34hr_restart()
            elif max_drive_time <= EPS and limit_reason is not None:
                if self.cycle_hours >= MAX_CYCLE_HOURS - EPS:
                    self._take_34hr_restart()
                else:
                    self._take_10hr_rest()

    # ------------------------------------------------------------------
    # Rest / stop helpers
    # ------------------------------------------------------------------

    def _take_30min_break(self):
        self._add_event(
            event_type="rest_break",
            duty_status=DutyStatus.ON_DUTY_ND,
            hours=REQUIRED_BREAK_HOURS,
            label="30-min rest break",
        )
        self.duty_hours += REQUIRED_BREAK_HOURS
        self.cycle_hours += REQUIRED_BREAK_HOURS
        self.clock += timedelta(hours=REQUIRED_BREAK_HOURS)
        self.hours_since_break = 0.0

    def _take_fuel_stop(self):
        self._add_event(
            event_type="fuel",
            duty_status=DutyStatus.ON_DUTY_ND,
            hours=FUEL_STOP_HOURS,
            label="Fuel stop",
        )
        self.duty_hours += FUEL_STOP_HOURS
        self.cycle_hours += FUEL_STOP_HOURS
        self.clock += timedelta(hours=FUEL_STOP_HOURS)
        self.miles_since_fuel = 0.0
        # A 30+ minute consecutive non-driving stop satisfies the break requirement
        if FUEL_STOP_HOURS >= REQUIRED_BREAK_HOURS - EPS:
            self.hours_since_break = 0.0

    def _take_10hr_rest(self):
        # If cycle is also exhausted, skip straight to 34-hr restart instead
        if self.cycle_hours >= MAX_CYCLE_HOURS - PRE_TRIP_HOURS - EPS:
            self._take_34hr_restart()
            return

        self._add_event(
            event_type="sleeper",
            duty_status=DutyStatus.SLEEPER,
            hours=REQUIRED_OFF_DUTY_HOURS,
            label="10-hr sleeper berth",
        )
        self.clock += timedelta(hours=REQUIRED_OFF_DUTY_HOURS)
        # Reset window
        self.driving_hours = 0.0
        self.duty_hours = 0.0
        self.hours_since_break = 0.0

        self._add_on_duty_event(
            PRE_TRIP_HOURS, "pre_trip", None, "Pre-trip inspection"
        )

    def _take_34hr_restart(self):
        self._add_event(
            event_type="restart",
            duty_status=DutyStatus.OFF_DUTY,
            hours=RESTART_HOURS,
            label="34-hr restart",
        )
        self.clock += timedelta(hours=RESTART_HOURS)
        # Full reset
        self.driving_hours = 0.0
        self.duty_hours = 0.0
        self.hours_since_break = 0.0
        self.cycle_hours = 0.0

        # Pre-trip after restart
        self._add_on_duty_event(
            PRE_TRIP_HOURS, "pre_trip", None, "Pre-trip inspection"
        )

    def _add_on_duty_event(self, hours, event_type, location_dict, label):
        self._add_event(
            event_type=event_type,
            duty_status=DutyStatus.ON_DUTY_ND,
            hours=hours,
            label=label,
            location_override=location_dict,
        )
        self.duty_hours += hours
        self.cycle_hours += hours
        self.clock += timedelta(hours=hours)
        # Consecutive non-driving time >= 30 min resets the break clock
        if hours >= REQUIRED_BREAK_HOURS - EPS:
            self.hours_since_break = 0.0

    # ------------------------------------------------------------------
    # Event recording
    # ------------------------------------------------------------------

    def _current_location_on_route(self) -> dict:
        """Get lat/lng of current position along the route."""
        if self.total_miles == 0:
            return {"lat": self.geometry[0][0], "lng": self.geometry[0][1]}
        fraction = min(self.miles_driven / self.total_miles, 1.0)
        pt = services.interpolate_point(self.geometry, fraction)
        return {"lat": pt[0], "lng": pt[1]}

    def _add_event(
        self,
        event_type: str,
        duty_status: str,
        hours: float,
        label: str,
        location_override: dict | None = None,
        miles_start: float | None = None,
        miles_end: float | None = None,
    ):
        loc = location_override or self._current_location_on_route()
        event = {
            "type": event_type,
            "status": duty_status,
            "start_time": self.clock.isoformat(),
            "end_time": (self.clock + timedelta(hours=hours)).isoformat(),
            "hours": round(hours, 4),
            "miles_at": round(self.miles_driven, 1),
            "location": {"lat": round(loc["lat"], 5), "lng": round(loc["lng"], 5)},
            "label": label,
        }
        if miles_start is not None:
            event["miles_start"] = round(miles_start, 1)
        if miles_end is not None:
            event["miles_end"] = round(miles_end, 1)
        self.events.append(event)

    # ------------------------------------------------------------------
    # Output: stops list
    # ------------------------------------------------------------------

    def get_stops(self) -> list[dict]:
        """Build the stops array for the API response, with reverse-geocoded city names."""
        stops = []
        geocode_cache: dict[str, str] = {}

        for ev in self.events:
            if ev["type"] == "driving":
                continue  # driving segments aren't stops

            loc = ev["location"]
            cache_key = f"{loc['lat']:.3f},{loc['lng']:.3f}"
            if cache_key not in geocode_cache:
                try:
                    geocode_cache[cache_key] = services.reverse_geocode(
                        loc["lat"], loc["lng"]
                    )
                except Exception:
                    geocode_cache[cache_key] = f"{loc['lat']:.2f}, {loc['lng']:.2f}"
            city = geocode_cache[cache_key]

            stops.append(
                {
                    "type": ev["type"],
                    "location": loc,
                    "city": city,
                    "start_time": ev["start_time"],
                    "duration_hours": ev["hours"],
                    "mile_marker": ev["miles_at"],
                    "label": ev["label"],
                }
            )

        return stops

    # ------------------------------------------------------------------
    # Output: daily log sheets
    # ------------------------------------------------------------------

    def get_daily_logs(self) -> list[dict]:
        """
        Split events into calendar days and build log-sheet data.
        Each day midnight-to-midnight in UTC (home terminal time).
        """
        if not self.events:
            return []

        first_day = datetime.fromisoformat(self.events[0]["start_time"]).date()
        last_day = datetime.fromisoformat(self.events[-1]["end_time"]).date()

        logs = []
        current = first_day

        while current <= last_day:
            day_start = datetime(current.year, current.month, current.day)
            day_end = day_start + timedelta(days=1)

            entries = []
            remarks = []
            day_miles_start = None
            day_miles_end = 0.0

            for ev in self.events:
                ev_start = datetime.fromisoformat(ev["start_time"])
                ev_end = datetime.fromisoformat(ev["end_time"])

                if ev_end <= day_start or ev_start >= day_end:
                    continue

                clipped_start = max(ev_start, day_start)
                clipped_end = min(ev_end, day_end)
                start_hour = (clipped_start - day_start).total_seconds() / 3600.0
                end_hour = (clipped_end - day_start).total_seconds() / 3600.0

                if end_hour - start_hour < EPS:
                    continue

                entries.append(
                    {
                        "status": ev["status"],
                        "start_hour": round(start_hour, 4),
                        "end_hour": round(end_hour, 4),
                    }
                )

                # Prorate driving miles for segments that span midnight
                if ev["type"] == "driving" and "miles_start" in ev and "miles_end" in ev:
                    total_ev_hours = (ev_end - ev_start).total_seconds() / 3600.0
                    if total_ev_hours > EPS:
                        clipped_fraction = (clipped_end - clipped_start).total_seconds() / 3600.0 / total_ev_hours
                    else:
                        clipped_fraction = 1.0
                    seg_miles = (ev["miles_end"] - ev["miles_start"]) * clipped_fraction
                    if day_miles_start is None:
                        day_miles_start = 0.0
                    day_miles_end += seg_miles
                else:
                    if day_miles_start is None:
                        day_miles_start = ev["miles_at"]

                if ev["type"] != "driving":
                    # Remark for events starting on this day
                    if ev_start >= day_start and ev_start < day_end:
                        remarks.append(
                            {
                                "hour": round(start_hour, 2),
                                "location": ev["location"],
                                "note": ev["label"],
                            }
                        )
                    # Remark at midnight for events that started the previous day
                    elif ev_start < day_start and ev_end > day_start:
                        remarks.append(
                            {
                                "hour": 0.0,
                                "location": ev["location"],
                                "note": f"{ev['label']} (cont.)",
                            }
                        )

            # Fill gaps with off-duty (beginning / end of day)
            entries = _fill_day_gaps(entries)

            # Calculate total hours per status
            totals = {
                DutyStatus.OFF_DUTY: 0.0,
                DutyStatus.SLEEPER: 0.0,
                DutyStatus.DRIVING: 0.0,
                DutyStatus.ON_DUTY_ND: 0.0,
            }
            for e in entries:
                totals[e["status"]] = totals.get(e["status"], 0) + (
                    e["end_hour"] - e["start_hour"]
                )

            logs.append(
                {
                    "date": current.isoformat(),
                    "total_miles": round(day_miles_end, 1),
                    "entries": entries,
                    "remarks": remarks,
                    "total_hours": {
                        k: round(v, 2) for k, v in totals.items()
                    },
                }
            )
            current += timedelta(days=1)

        # Reverse-geocode remark locations (batch)
        _enrich_remarks_with_cities(logs)

        # Derive from_city / to_city for each day from its remarks
        for log in logs:
            rems = log.get("remarks", [])
            log["from_city"] = rems[0]["city"] if rems else ""
            log["to_city"] = rems[-1]["city"] if rems else ""

        return logs


# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------

def _fill_day_gaps(entries: list[dict]) -> list[dict]:
    """Ensure entries cover the full 0-24 hour range, filling gaps with off-duty."""
    if not entries:
        return [{"status": DutyStatus.OFF_DUTY, "start_hour": 0.0, "end_hour": 24.0}]

    entries.sort(key=lambda e: e["start_hour"])
    filled = []

    if entries[0]["start_hour"] > EPS:
        filled.append(
            {
                "status": DutyStatus.OFF_DUTY,
                "start_hour": 0.0,
                "end_hour": round(entries[0]["start_hour"], 4),
            }
        )

    for i, entry in enumerate(entries):
        # Fill gap between previous and this entry
        if filled and entry["start_hour"] - filled[-1]["end_hour"] > EPS:
            filled.append(
                {
                    "status": DutyStatus.OFF_DUTY,
                    "start_hour": filled[-1]["end_hour"],
                    "end_hour": entry["start_hour"],
                }
            )
        filled.append(entry)

    if filled[-1]["end_hour"] < 24.0 - EPS:
        filled.append(
            {
                "status": DutyStatus.OFF_DUTY,
                "start_hour": filled[-1]["end_hour"],
                "end_hour": 24.0,
            }
        )

    return filled


def _enrich_remarks_with_cities(logs: list[dict]):
    """Add 'city' field to each remark using reverse geocoding."""
    cache: dict[str, str] = {}

    for log in logs:
        for remark in log.get("remarks", []):
            loc = remark.get("location", {})
            lat, lng = loc.get("lat", 0), loc.get("lng", 0)
            key = f"{lat:.3f},{lng:.3f}"
            if key not in cache:
                try:
                    cache[key] = services.reverse_geocode(lat, lng)
                except Exception:
                    cache[key] = f"{lat:.2f}, {lng:.2f}"
            remark["city"] = cache[key]
