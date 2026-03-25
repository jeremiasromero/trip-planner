import type { TripPlanRequest, TripPlanResponse } from "../types";

const API_BASE = import.meta.env.VITE_API_BASE ?? "";

export async function planTrip(
  data: TripPlanRequest,
): Promise<TripPlanResponse> {
  const resp = await fetch(`${API_BASE}/api/trip/plan/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });

  const json = await resp.json();

  if (!resp.ok) {
    throw new Error(json.error ?? `Request failed (${resp.status})`);
  }

  return json as TripPlanResponse;
}

export interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

export async function searchLocations(
  query: string,
): Promise<NominatimResult[]> {
  if (query.trim().length < 2) return [];

  const resp = await fetch(
    `https://nominatim.openstreetmap.org/search?` +
      new URLSearchParams({
        q: query,
        format: "json",
        limit: "5",
        countrycodes: "us",
      }),
    { headers: { "User-Agent": "TruckHOSTripPlanner/1.0" } },
  );

  if (!resp.ok) return [];
  return resp.json();
}
