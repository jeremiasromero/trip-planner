"""
FMCSA Hours-of-Service constants and helpers for property-carrying CMVs.
Reference: 49 CFR Part 395, FMCSA Interstate Truck Driver's Guide (April 2022).
Assumptions: 70-hour/8-day rule, no adverse driving conditions.
"""

# § 395.3(a)(2) — 14 consecutive hours from first on-duty
MAX_DUTY_WINDOW_HOURS = 14.0

# § 395.3(a)(3) — max 11 hours driving within the 14-hour window
MAX_DRIVING_HOURS = 11.0

# § 395.3(a)(3)(ii) — 30-min break required after 8 cumulative driving hours
DRIVING_BEFORE_BREAK_HOURS = 8.0
REQUIRED_BREAK_MINUTES = 30
REQUIRED_BREAK_HOURS = REQUIRED_BREAK_MINUTES / 60.0  # 0.5

# § 395.3(a)(1) — 10 consecutive hours off duty to reset the window
REQUIRED_OFF_DUTY_HOURS = 10.0

# § 395.3(b) — 70-hour/8-day on-duty limit
# note: The true regulation uses a rolling 8-day window, but the API only
# receives a single "current_cycle_hours" value (no per-day breakdown), so the
# trip planner uses a simple accumulator that resets on 34-hr restart.
MAX_CYCLE_HOURS = 70.0
CYCLE_DAYS = 8

# § 395.3(c) — 34 consecutive hours off resets the cycle
RESTART_HOURS = 34.0

# Trip-specific assumptions
FUEL_INTERVAL_MILES = 1000.0
FUEL_STOP_HOURS = 0.5          # 30 min for fueling (on-duty not driving)
PICKUP_HOURS = 1.0             # 1 hour loading
DROPOFF_HOURS = 1.0            # 1 hour unloading
PRE_TRIP_HOURS = 15 / 60.0     # 15-minute pre-trip inspection

# Average truck speed fallback (only used when OSRM doesn't provide duration)
DEFAULT_AVG_SPEED_MPH = 55.0


class DutyStatus:
    OFF_DUTY = "off_duty"
    SLEEPER = "sleeper_berth"
    DRIVING = "driving"
    ON_DUTY_ND = "on_duty_not_driving"
