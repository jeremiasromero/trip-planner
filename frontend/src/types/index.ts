export interface LatLng {
  lat: number;
  lng: number;
}

export interface TripPlanRequest {
  current_location: string;
  pickup_location: string;
  dropoff_location: string;
  current_cycle_hours: number;
}

export interface RouteInfo {
  geometry: [number, number][];
  total_distance_miles: number;
  total_duration_hours: number;
}

export interface Stop {
  type: string;
  location: LatLng;
  city: string;
  start_time: string;
  duration_hours: number;
  mile_marker: number;
  label: string;
}

export interface LogEntry {
  status: DutyStatus;
  start_hour: number;
  end_hour: number;
}

export interface LogRemark {
  hour: number;
  location: LatLng;
  note: string;
  city?: string;
}

export interface DailyLog {
  date: string;
  total_miles: number;
  entries: LogEntry[];
  remarks: LogRemark[];
  total_hours: Record<DutyStatus, number>;
  from_city?: string;
  to_city?: string;
}

export interface TripPlanResponse {
  route: RouteInfo;
  stops: Stop[];
  daily_logs: DailyLog[];
  error?: string;
}

export type DutyStatus =
  | "off_duty"
  | "sleeper_berth"
  | "driving"
  | "on_duty_not_driving";
