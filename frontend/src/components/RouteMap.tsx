import { useEffect, useMemo } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  Popup,
  TileLayer,
  useMap,
} from "react-leaflet";
import type { LatLngBoundsExpression } from "leaflet";
import type { RouteInfo, Stop } from "../types";

interface Props {
  route: RouteInfo | null;
  stops: Stop[];
}

const STOP_COLORS: Record<string, string> = {
  pre_trip: "#6366f1",
  pickup: "#22c55e",
  dropoff: "#f97316",
  fuel: "#eab308",
  rest_break: "#06b6d4",
  sleeper: "#8b5cf6",
  restart: "#ec4899",
  end: "#64748b",
};

const STOP_LABELS: Record<string, string> = {
  pre_trip: "Pre-Trip",
  pickup: "Pickup",
  dropoff: "Drop-off",
  fuel: "Fuel Stop",
  rest_break: "Rest Break",
  sleeper: "Sleeper Berth",
  restart: "34hr Restart",
  end: "End",
};

function stopColor(type: string): string {
  return STOP_COLORS[type] ?? "#3b82f6";
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function FitBounds({ bounds }: { bounds: LatLngBoundsExpression }) {
  const map = useMap();
  useEffect(() => {
    map.fitBounds(bounds, { padding: [50, 50] });
  }, [map, bounds]);
  return null;
}

export default function RouteMap({ route, stops }: Props) {
  const bounds = useMemo<LatLngBoundsExpression | null>(() => {
    if (!route || route.geometry.length === 0) return null;
    const lats = route.geometry.map((p) => p[0]);
    const lngs = route.geometry.map((p) => p[1]);
    return [
      [Math.min(...lats), Math.min(...lngs)],
      [Math.max(...lats), Math.max(...lngs)],
    ];
  }, [route]);

  return (
    <MapContainer
      center={[39.5, -98.35]}
      zoom={4}
      className="h-full w-full"
      style={{ minHeight: "420px" }}
      scrollWheelZoom
    >
      <TileLayer
        attribution='&copy; <a href="https://carto.com/">CARTO</a> &copy; <a href="https://www.openstreetmap.org/copyright">OSM</a>'
        url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      />

      {route && (
        <>
          {/* Shadow polyline */}
          <Polyline
            positions={route.geometry as [number, number][]}
            pathOptions={{ color: "#1e3a5f", weight: 7, opacity: 0.15 }}
          />
          {/* Main route polyline */}
          <Polyline
            positions={route.geometry as [number, number][]}
            pathOptions={{ color: "#3b82f6", weight: 4, opacity: 0.9 }}
          />
        </>
      )}

      {bounds && <FitBounds bounds={bounds} />}

      {stops.map((stop, i) => {
        const isMain = stop.type === "pickup" || stop.type === "dropoff";
        return (
          <CircleMarker
            key={i}
            center={[stop.location.lat, stop.location.lng]}
            radius={isMain ? 10 : stop.type === "end" ? 5 : 7}
            pathOptions={{
              fillColor: stopColor(stop.type),
              color: "#fff",
              weight: isMain ? 3 : 2,
              fillOpacity: 0.95,
            }}
          >
            <Popup>
              <div className="text-sm min-w-[180px]">
                <div className="flex items-center gap-2 mb-1.5">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: stopColor(stop.type) }}
                  />
                  <span className="font-bold text-slate-900">
                    {STOP_LABELS[stop.type] ?? stop.type}
                  </span>
                </div>
                <p className="text-slate-700 font-medium">{stop.city}</p>
                <div className="mt-2 pt-2 border-t border-slate-100 space-y-0.5">
                  <p className="text-slate-500 text-xs">{formatTime(stop.start_time)}</p>
                  {stop.duration_hours > 0 && (
                    <p className="text-slate-500 text-xs">
                      Duration: {stop.duration_hours >= 1
                        ? `${Math.floor(stop.duration_hours)}h ${Math.round((stop.duration_hours % 1) * 60)}m`
                        : `${Math.round(stop.duration_hours * 60)} min`}
                    </p>
                  )}
                  <p className="text-slate-400 text-xs">
                    Mile {stop.mile_marker.toFixed(0)}
                  </p>
                </div>
              </div>
            </Popup>
          </CircleMarker>
        );
      })}
    </MapContainer>
  );
}
