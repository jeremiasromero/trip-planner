import type { DailyLog } from "../types";
import LogSheetGrid from "./LogSheetGrid";

interface Props {
  log: DailyLog;
  dayIndex: number;
  totalDays: number;
}

function formatDate(iso: string): string {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function formatShortDate(iso: string): { month: string; day: string; year: string } {
  const d = new Date(iso + "T00:00:00");
  return {
    month: String(d.getMonth() + 1).padStart(2, "0"),
    day: String(d.getDate()).padStart(2, "0"),
    year: String(d.getFullYear()),
  };
}

function formatHour(h: number): string {
  const hr = Math.floor(h);
  const min = Math.round((h - hr) * 60);
  const ampm = hr >= 12 ? "PM" : "AM";
  const hr12 = hr === 0 ? 12 : hr > 12 ? hr - 12 : hr;
  return `${hr12}:${min.toString().padStart(2, "0")} ${ampm}`;
}

function FormField({ label, value, className = "" }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">{label}</span>
      <div className="mt-0.5 text-xs text-slate-700 font-medium bg-white px-2 py-1 rounded border border-slate-200 min-h-[26px] flex items-center">
        {value || <span className="text-slate-300 italic">—</span>}
      </div>
    </div>
  );
}

export default function DailyLogSheet({ log, dayIndex, totalDays }: Props) {
  const totalAll = Object.values(log.total_hours).reduce((a, b) => a + b, 0);
  const date = formatShortDate(log.date);
  const onDutyToday = log.total_hours.driving + log.total_hours.on_duty_not_driving;

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-200/50 overflow-hidden print:shadow-none print:rounded-none print:border">
      {/* === FORM HEADER === */}
      <div className="bg-gradient-to-r from-slate-800 via-slate-900 to-slate-800 text-white px-5 sm:px-6 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              <h3 className="text-base font-bold tracking-wide">
                Driver's Daily Log
              </h3>
            </div>
            <p className="text-xs text-blue-200/60 mt-0.5 ml-7">
              Original — File at home terminal &middot; 24 Hours
            </p>
          </div>
          <div className="text-right shrink-0">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/10 backdrop-blur-sm text-sm font-bold">
              Day {dayIndex + 1}
              <span className="text-slate-400 font-normal">of {totalDays}</span>
            </span>
          </div>
        </div>
      </div>

      {/* === ROW 1: Date + From / To === */}
      <div className="px-5 sm:px-6 py-3 bg-slate-50 border-b border-slate-200">
        <div className="grid grid-cols-12 gap-x-4 gap-y-2">
          {/* Date fields */}
          <div className="col-span-4 sm:col-span-3">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Date</span>
            <div className="flex items-center gap-1 mt-0.5">
              <span className="text-xs font-mono text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">{date.month}</span>
              <span className="text-[10px] text-slate-400">/</span>
              <span className="text-xs font-mono text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">{date.day}</span>
              <span className="text-[10px] text-slate-400">/</span>
              <span className="text-xs font-mono text-slate-700 bg-white px-1.5 py-0.5 rounded border border-slate-200">{date.year}</span>
            </div>
          </div>
          {/* From */}
          <FormField label="From" value={log.from_city ?? ""} className="col-span-4 sm:col-span-4" />
          {/* To */}
          <FormField label="To" value={log.to_city ?? ""} className="col-span-4 sm:col-span-5" />
        </div>
      </div>

      {/* === ROW 2: Miles, Carrier, Vehicle === */}
      <div className="px-5 sm:px-6 py-3 bg-white border-b border-slate-100">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-x-4 gap-y-2">
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Total Miles Driving Today</span>
            <p className="text-sm font-bold text-slate-900 mt-0.5">{log.total_miles.toLocaleString()}</p>
          </div>
          <FormField label="Name of Carrier" value="ELD Trip Planner" />
          <FormField label="Main Office Address" value="" />
          <FormField label="Home Terminal Address" value="" />
        </div>
      </div>

      {/* === ROW 3: Vehicle info + 24h period === */}
      <div className="px-5 sm:px-6 py-2 bg-slate-50/50 border-b border-slate-100">
        <div className="grid grid-cols-3 gap-x-4 gap-y-2">
          <FormField label="Truck/Tractor & Trailer Numbers" value="" />
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">Day</span>
            <p className="text-xs text-slate-600 mt-0.5 pt-1">{formatDate(log.date)}</p>
          </div>
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider">24-Hour Period</span>
            <p className="text-xs text-slate-600 mt-0.5 pt-1">Midnight — Midnight</p>
          </div>
        </div>
      </div>

      {/* Status hour summary chips */}
      <div className="px-5 sm:px-6 py-3 flex flex-wrap items-center gap-2 border-b border-slate-100">
        <StatusChip label="Off Duty" value={log.total_hours.off_duty} color="blue" />
        <StatusChip label="Sleeper" value={log.total_hours.sleeper_berth} color="violet" />
        <StatusChip label="Driving" value={log.total_hours.driving} color="green" />
        <StatusChip label="On Duty ND" value={log.total_hours.on_duty_not_driving} color="amber" />
        <span className="ml-auto text-xs font-bold text-slate-600 tabular-nums">
          = {totalAll.toFixed(2)}h
        </span>
      </div>

      {/* === GRAPH GRID === */}
      <div className="px-3 sm:px-4 py-4 bg-white">
        <LogSheetGrid entries={log.entries} totalHours={log.total_hours} />
      </div>

      {/* === REMARKS === */}
      <div className="px-5 sm:px-6 py-4 border-t border-slate-100 bg-slate-50/50">
        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2.5 flex items-center gap-1.5">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 0 1 .865-.501 48.172 48.172 0 0 0 3.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0 0 12 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018Z" />
          </svg>
          Remarks — Enter name of place you reported and where released from work
        </h4>
        {log.remarks.length > 0 ? (
          <div className="space-y-1">
            {log.remarks.map((r, i) => (
              <div key={i} className="flex items-start gap-3 text-xs py-1 px-2 rounded-lg hover:bg-white transition-colors">
                <span className="font-mono text-slate-400 shrink-0 w-[60px] text-right tabular-nums">
                  {formatHour(r.hour)}
                </span>
                <span className="w-px h-4 bg-slate-200 shrink-0 self-center" />
                <span className="font-semibold text-slate-700">
                  {r.city ?? `${r.location.lat.toFixed(2)}, ${r.location.lng.toFixed(2)}`}
                </span>
                <span className="text-slate-400 italic">{r.note}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-300 italic px-2">No duty status changes this day</p>
        )}
      </div>

      {/* === SHIPPING DOCUMENTS === */}
      <div className="px-5 sm:px-6 py-3 border-t border-slate-100 bg-white">
        <div className="grid grid-cols-2 gap-4">
          <FormField label="DVL or Manifest No." value="" />
          <FormField label="Shipper & Commodity" value="" />
        </div>
      </div>

      {/* === RECAP: 70-Hour / 8-Day === */}
      <div className="px-5 sm:px-6 py-3 border-t border-slate-100 bg-slate-50/50">
        <h4 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 0 1 3 19.875v-6.75ZM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V8.625ZM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 0 1-1.125-1.125V4.125Z" />
          </svg>
          Recap — Complete at end of day (70-Hour / 8-Day)
        </h4>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <div className="bg-white rounded-lg border border-slate-200 p-2.5 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">On-Duty Hours Today</p>
            <p className="text-base font-bold text-slate-800 mt-1 tabular-nums">{onDutyToday.toFixed(2)}</p>
            <p className="text-[9px] text-slate-400 mt-0.5">Lines 3 & 4</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 p-2.5 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Hours Available</p>
            <p className="text-base font-bold text-emerald-600 mt-1 tabular-nums">{Math.max(70 - onDutyToday, 0).toFixed(2)}</p>
            <p className="text-[9px] text-slate-400 mt-0.5">70 hr minus A*</p>
          </div>
          <div className="bg-white rounded-lg border border-slate-200 p-2.5 text-center">
            <p className="text-[10px] text-slate-400 uppercase font-semibold">Total Miles</p>
            <p className="text-base font-bold text-slate-800 mt-1 tabular-nums">{log.total_miles.toLocaleString()}</p>
            <p className="text-[9px] text-slate-400 mt-0.5">Driving today</p>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="px-5 sm:px-6 py-2.5 border-t border-slate-100 bg-slate-50/80">
        <div className="flex items-center justify-between">
          <p className="text-[10px] text-slate-400">
            Use time standard of home terminal.
          </p>
          <p className="text-[10px] text-slate-400">
            49 CFR § 395.8 — Property CMV — 70hr / 8-day
          </p>
        </div>
      </div>
    </div>
  );
}

function StatusChip({
  label,
  value,
  color,
}: {
  label: string;
  value: number;
  color: "blue" | "violet" | "green" | "amber";
}) {
  const styles = {
    blue:   "bg-blue-50 text-blue-700 border-blue-200",
    violet: "bg-violet-50 text-violet-700 border-violet-200",
    green:  "bg-emerald-50 text-emerald-700 border-emerald-200",
    amber:  "bg-amber-50 text-amber-700 border-amber-200",
  };
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold border ${styles[color]} tabular-nums`}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-60" />
      {label}: {value.toFixed(2)}h
    </span>
  );
}
