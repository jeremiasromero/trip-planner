import type { Stop } from "../types";

interface Props {
  stops: Stop[];
}

const STOP_ICONS: Record<string, string> = {
  pre_trip: "wrench",
  pickup: "package",
  dropoff: "flag",
  fuel: "fuel",
  rest_break: "coffee",
  sleeper: "bed",
  restart: "refresh",
  end: "check",
};

const STOP_COLORS: Record<string, { bg: string; border: string; text: string; dot: string }> = {
  pre_trip:   { bg: "bg-indigo-50",  border: "border-indigo-200", text: "text-indigo-700",  dot: "bg-indigo-500" },
  pickup:     { bg: "bg-emerald-50", border: "border-emerald-200", text: "text-emerald-700", dot: "bg-emerald-500" },
  dropoff:    { bg: "bg-orange-50",  border: "border-orange-200", text: "text-orange-700",  dot: "bg-orange-500" },
  fuel:       { bg: "bg-yellow-50",  border: "border-yellow-200", text: "text-yellow-700",  dot: "bg-yellow-500" },
  rest_break: { bg: "bg-cyan-50",    border: "border-cyan-200",   text: "text-cyan-700",    dot: "bg-cyan-500" },
  sleeper:    { bg: "bg-violet-50",  border: "border-violet-200", text: "text-violet-700",  dot: "bg-violet-500" },
  restart:    { bg: "bg-pink-50",    border: "border-pink-200",   text: "text-pink-700",    dot: "bg-pink-500" },
  end:        { bg: "bg-slate-50",   border: "border-slate-200",  text: "text-slate-700",   dot: "bg-slate-500" },
};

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

function formatDuration(hours: number): string {
  if (hours < 1 / 60) return "";
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function StopIcon({ type }: { type: string }) {
  const kind = STOP_ICONS[type] ?? "pin";
  const cls = "w-3.5 h-3.5";
  switch (kind) {
    case "wrench":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M11.42 15.17 17.25 21A2.652 2.652 0 0 0 21 17.25l-5.877-5.877M11.42 15.17l2.496-3.03c.317-.386.666-.742 1.044-1.065 2.215-1.893 5.323-1.893 7.078-.637M11.42 15.17l-4.655 5.653a2.548 2.548 0 1 1-3.586-3.586l6.837-5.63m5.108-.233c.55-.164 1.163-.188 1.743-.14a4.5 4.5 0 0 0 4.486-6.336l-3.276 3.277a3.004 3.004 0 0 1-2.25-2.25l3.276-3.276a4.5 4.5 0 0 0-6.336 4.486c.091 1.076-.071 2.264-.904 2.95l-.102.085" /></svg>;
    case "package":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="m20.25 7.5-.625 10.632a2.25 2.25 0 0 1-2.247 2.118H6.622a2.25 2.25 0 0 1-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" /></svg>;
    case "flag":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 3v1.5M3 21v-6m0 0 2.77-.693a9 9 0 0 1 6.208.682l.108.054a9 9 0 0 0 6.086.71l3.114-.732a48.524 48.524 0 0 1-.005-10.499l-3.11.732a9 9 0 0 1-6.085-.711l-.108-.054a9 9 0 0 0-6.208-.682L3 4.5M3 15V4.5" /></svg>;
    case "fuel":
      return <svg className={cls} viewBox="0 0 20 20" fill="currentColor"><path d="M2.5 3A1.5 1.5 0 0 0 1 4.5v10A1.5 1.5 0 0 0 2.5 16h7A1.5 1.5 0 0 0 11 14.5v-5a.5.5 0 0 1 .5-.5h1.25a.75.75 0 0 0 0-1.5H11.5A2 2 0 0 0 9.5 9.5v5a.5.5 0 0 1-.5.5h-7a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h7a.5.5 0 0 1 .5.5V7h1.5V4.5A1.5 1.5 0 0 0 9.5 3h-7Zm12.5 4.5V5l2 2v5.5a1 1 0 1 1-2 0V7.5Z" /></svg>;
    case "coffee":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8.25v-1.5m0 1.5c-1.355 0-2.697.056-4.024.166C6.845 8.51 6 9.473 6 10.608v2.513c0 1.135.845 2.098 1.976 2.192a48.424 48.424 0 0 0 3.024.166 48.424 48.424 0 0 0 3.024-.166c1.131-.094 1.976-1.057 1.976-2.192v-2.513c0-1.135-.845-2.098-1.976-2.192A48.59 48.59 0 0 0 12 8.25Zm-2.25-4.5a3 3 0 0 1 4.5 0" /></svg>;
    case "bed":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M21 11.25v8.25a1.5 1.5 0 0 1-1.5 1.5H5.25a1.5 1.5 0 0 1-1.5-1.5v-8.25M12 4.875A2.625 2.625 0 1 0 9.375 7.5H12m0-2.625V7.5m0-2.625A2.625 2.625 0 1 1 14.625 7.5H12m0 0V21m-8.625-9.75h18c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125h-18c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125Z" /></svg>;
    case "refresh":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182" /></svg>;
    case "check":
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>;
    default:
      return <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /></svg>;
  }
}

export default function TripSummary({ stops }: Props) {
  return (
    <div className="relative">
      {/* Timeline */}
      <div className="relative pl-8 sm:pl-10">
        {/* Vertical line */}
        <div className="absolute left-[13px] sm:left-[17px] top-3 bottom-3 w-px bg-gradient-to-b from-blue-300 via-slate-200 to-slate-200" />

        {stops.map((stop, i) => {
          const colors = STOP_COLORS[stop.type] ?? STOP_COLORS.end;
          const isMain = stop.type === "pickup" || stop.type === "dropoff";

          return (
            <div key={i} className="relative mb-3 last:mb-0">
              {/* Timeline dot */}
              <div className={`absolute -left-8 sm:-left-10 top-3 flex items-center justify-center ${
                isMain ? "w-7 h-7 sm:w-8 sm:h-8" : "w-6 h-6 sm:w-7 sm:h-7"
              }`}>
                <div className={`w-full h-full rounded-full ${colors.bg} ${colors.border} border flex items-center justify-center ${colors.text}`}>
                  <StopIcon type={stop.type} />
                </div>
              </div>

              {/* Card */}
              <div className={`rounded-xl border p-3 sm:p-3.5 transition-colors hover:shadow-sm ${
                isMain
                  ? `${colors.bg} ${colors.border} shadow-sm`
                  : "bg-white border-slate-200 hover:border-slate-300"
              }`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className={`font-semibold text-sm ${isMain ? colors.text : "text-slate-800"}`}>
                      {stop.label}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{stop.city}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-medium text-slate-700">
                      {formatTime(stop.start_time)}
                    </p>
                    {stop.duration_hours > 0 && (
                      <p className="text-xs text-slate-400 mt-0.5">
                        {formatDuration(stop.duration_hours)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                  <span>Mile {stop.mile_marker.toFixed(0)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
