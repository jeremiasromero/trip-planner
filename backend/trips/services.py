"""
External API integrations: Nominatim (geocoding) and OSRM (routing).
Both are free, public, and require no API key.
"""

import logging
import time
from typing import Optional

import requests

logger = logging.getLogger(__name__)

NOMINATIM_BASE = "https://nominatim.openstreetmap.org"
OSRM_BASE = "https://router.project-osrm.org"
USER_AGENT = "TruckHOSTripPlanner/1.0"

_last_nominatim_call = 0.0


def _nominatim_throttle():
    """Respect Nominatim's 1-request-per-second policy."""
    global _last_nominatim_call
    elapsed = time.time() - _last_nominatim_call
    if elapsed < 1.05:
        time.sleep(1.05 - elapsed)
    _last_nominatim_call = time.time()


def geocode(query: str) -> Optional[dict]:
    """Convert a place name / address to {lat, lng, display_name}."""
    _nominatim_throttle()
    resp = requests.get(
        f"{NOMINATIM_BASE}/search",
        params={"q": query, "format": "json", "limit": 1, "countrycodes": "us"},
        headers={"User-Agent": USER_AGENT},
        timeout=10,
    )
    resp.raise_for_status()
    results = resp.json()
    if not results:
        return None
    r = results[0]
    return {
        "lat": float(r["lat"]),
        "lng": float(r["lon"]),
        "display_name": r["display_name"],
    }


def reverse_geocode(lat: float, lng: float) -> str:
    """Convert lat/lng to a short city, state string."""
    _nominatim_throttle()
    try:
        resp = requests.get(
            f"{NOMINATIM_BASE}/reverse",
            params={"lat": lat, "lon": lng, "format": "json", "zoom": 10},
            headers={"User-Agent": USER_AGENT},
            timeout=10,
        )
        resp.raise_for_status()
        data = resp.json()
        addr = data.get("address", {})
        city = (
            addr.get("city")
            or addr.get("town")
            or addr.get("village")
            or addr.get("county", "")
        )
        state = addr.get("state", "")
        if city and state:
            return f"{city}, {state}"
        return data.get("display_name", f"{lat:.2f}, {lng:.2f}")
    except Exception:
        logger.exception("reverse_geocode failed")
        return f"{lat:.2f}, {lng:.2f}"


def get_route(coords: list[tuple[float, float]]) -> dict:
    """
    Get a driving route between ordered waypoints via OSRM.

    coords: list of (lng, lat) tuples — OSRM uses lng,lat order.

    Returns {
        distance_miles: float,
        duration_hours: float,
        geometry: list of [lat, lng],   # Leaflet-friendly order
        legs: [{distance_miles, duration_hours}, ...]
    }
    """
    coord_str = ";".join(f"{lng},{lat}" for lng, lat in coords)
    resp = requests.get(
        f"{OSRM_BASE}/route/v1/driving/{coord_str}",
        params={
            "overview": "full",
            "geometries": "geojson",
            "steps": "false",
        },
        timeout=30,
    )
    resp.raise_for_status()
    data = resp.json()

    if data.get("code") != "Ok":
        raise ValueError(f"OSRM error: {data.get('message', data.get('code'))}")

    route = data["routes"][0]
    geojson_coords = route["geometry"]["coordinates"]  # [[lng, lat], ...]
    geometry = [[c[1], c[0]] for c in geojson_coords]  # → [[lat, lng], ...]

    legs = []
    for leg in route["legs"]:
        legs.append(
            {
                "distance_miles": leg["distance"] * 0.000621371,
                "duration_hours": leg["duration"] / 3600.0,
            }
        )

    return {
        "distance_miles": route["distance"] * 0.000621371,
        "duration_hours": route["duration"] / 3600.0,
        "geometry": geometry,
        "legs": legs,
    }


def interpolate_point(geometry: list[list[float]], fraction: float) -> list[float]:
    """
    Given a route geometry (list of [lat, lng]) and a fraction 0..1 along
    the total distance, return the approximate [lat, lng] at that point.
    Uses linear interpolation between polyline vertices.
    """
    if fraction <= 0:
        return geometry[0]
    if fraction >= 1:
        return geometry[-1]

    import math

    def haversine_dist(p1, p2):
        R = 3958.8  # miles
        lat1, lon1 = math.radians(p1[0]), math.radians(p1[1])
        lat2, lon2 = math.radians(p2[0]), math.radians(p2[1])
        dlat = lat2 - lat1
        dlon = lon2 - lon1
        a = (
            math.sin(dlat / 2) ** 2
            + math.cos(lat1) * math.cos(lat2) * math.sin(dlon / 2) ** 2
        )
        return R * 2 * math.asin(math.sqrt(a))

    # Build cumulative distances
    cum_dist = [0.0]
    for i in range(1, len(geometry)):
        cum_dist.append(cum_dist[-1] + haversine_dist(geometry[i - 1], geometry[i]))

    total = cum_dist[-1]
    if total == 0:
        return geometry[0]

    target = fraction * total

    for i in range(1, len(cum_dist)):
        if cum_dist[i] >= target:
            seg_start = cum_dist[i - 1]
            seg_len = cum_dist[i] - seg_start
            if seg_len == 0:
                return geometry[i]
            t = (target - seg_start) / seg_len
            lat = geometry[i - 1][0] + t * (geometry[i][0] - geometry[i - 1][0])
            lng = geometry[i - 1][1] + t * (geometry[i][1] - geometry[i - 1][1])
            return [lat, lng]

    return geometry[-1]
