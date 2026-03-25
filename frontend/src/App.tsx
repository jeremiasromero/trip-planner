import { useRef, useState } from "react";
import TripForm from "./components/TripForm";
import RouteMap from "./components/RouteMap";
import TripSummary from "./components/TripSummary";
import DailyLogSheet from "./components/DailyLogSheet";
import { planTrip } from "./services/api";
import type { TripPlanRequest, TripPlanResponse } from "./types";

export default function App() {
  const [result, setResult] = useState<TripPlanResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  async function handleSubmit(data: TripPlanRequest) {
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const res = await planTrip(data);
      setResult(res);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 100);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-blue-50/30">
      {/* Header */}
      <header className="relative overflow-hidden bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 text-white">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4wMyI+PHBhdGggZD0iTTM2IDE4YzMuMzE0IDAgNi0yLjY4NiA2LTZWMGM5LTMuMzE0IDAtNiAyLjY4Ni02IDYiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-50" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-4">
          <div className="flex items-center justify-center w-11 h-11 rounded-xl bg-blue-500/20 backdrop-blur-sm border border-blue-400/20">
            <svg className="w-6 h-6 text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 0 1-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 0 0-3.213-9.193 2.056 2.056 0 0 0-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 0 0-10.026 0 1.106 1.106 0 0 0-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
            </svg>
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">ELD Trip Planner</h1>
            <p className="text-sm text-blue-200/70 mt-0.5">
              FMCSA HOS-compliant route planning & daily log generation
            </p>
          </div>
          <div className="ml-auto hidden sm:flex items-center gap-2 text-xs text-slate-400">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
              Property Carrier
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/5 border border-white/10">
              70hr / 8-day
            </span>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {/* Top section: form + map */}
        <div className="grid lg:grid-cols-[400px_1fr] gap-6 mb-8">
          {/* Form panel */}
          <div className="no-print">
            <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-200/50 p-6">
              <div className="flex items-center gap-2.5 mb-5">
                <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-blue-50 text-blue-600">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">Trip Details</h2>
                  <p className="text-xs text-slate-500">Plan your route with HOS compliance</p>
                </div>
              </div>
              <TripForm onSubmit={handleSubmit} loading={loading} />
            </div>

            {/* HOS info card */}
            <div className="mt-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 p-4">
              <h3 className="text-xs font-bold text-blue-900 uppercase tracking-wider mb-2">HOS Rules Applied</h3>
              <ul className="space-y-1.5 text-xs text-blue-800/80">
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                  11-hour driving / 14-hour duty window
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                  30-min break after 8h driving
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                  10-hour off-duty between shifts
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                  70-hour / 8-day cycle with 34-hr restart
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-0.5 w-1 h-1 rounded-full bg-blue-400 shrink-0" />
                  Fuel stop every 1,000 miles
                </li>
              </ul>
            </div>
          </div>

          {/* Map */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-200/50 overflow-hidden min-h-[420px] lg:min-h-0">
            <RouteMap
              route={result?.route ?? null}
              stops={result?.stops ?? []}
            />
          </div>
        </div>

        {/* Error */}
        {error && (
          <div className="mb-6 rounded-xl bg-red-50 border border-red-200 px-5 py-4 flex items-start gap-3 animate-fade-in-up">
            <div className="shrink-0 mt-0.5">
              <svg className="w-5 h-5 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-800">Trip Planning Error</p>
              <p className="text-sm text-red-700 mt-0.5">{error}</p>
            </div>
          </div>
        )}

        {/* Results */}
        <div ref={resultsRef}>
          {result && (
            <div className="space-y-8 animate-fade-in-up">
              {/* Stats bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <StatCard
                  label="Total Distance"
                  value={`${result.route.total_distance_miles.toLocaleString()} mi`}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.115 5.19l.319 1.913A6 6 0 0 0 8.11 10.36L9.75 12l-.387.775c-.217.433-.132.956.21 1.298l1.348 1.348c.21.21.329.497.329.795v1.089c0 .426.24.815.622 1.006l.153.076c.433.217.956.132 1.298-.21l.723-.723a8.7 8.7 0 0 0 2.288-4.042 1.087 1.087 0 0 0-.358-1.099l-1.33-1.108c-.251-.21-.582-.299-.905-.245l-1.17.195a1.125 1.125 0 0 1-.98-.314l-.295-.295a1.125 1.125 0 0 1 0-1.591l.13-.132a1.125 1.125 0 0 1 1.3-.21l.603.302a.809.809 0 0 0 1.086-1.086L14.25 7.5l1.256-.837a4.5 4.5 0 0 0 1.528-1.732l.146-.292M6.115 5.19A9 9 0 1 0 17.18 4.64M6.115 5.19A8.965 8.965 0 0 1 12 3c1.929 0 3.716.607 5.18 1.64" /></svg>}
                  color="bg-blue-50 text-blue-700"
                />
                <StatCard
                  label="Drive Time"
                  value={formatDuration(result.route.total_duration_hours)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" /></svg>}
                  color="bg-emerald-50 text-emerald-700"
                />
                <StatCard
                  label="Stops"
                  value={String(result.stops.length)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" /><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" /></svg>}
                  color="bg-amber-50 text-amber-700"
                />
                <StatCard
                  label="Log Days"
                  value={String(result.daily_logs.length)}
                  icon={<svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" /></svg>}
                  color="bg-violet-50 text-violet-700"
                />
              </div>

              {/* Trip itinerary */}
              <section>
                <SectionHeader
                  title="Trip Itinerary"
                  subtitle="Stops, rests, and fuel along your route"
                />
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-lg shadow-slate-200/50 p-5 sm:p-6">
                  <TripSummary stops={result.stops} />
                </div>
              </section>

              {/* Daily log sheets */}
              <section>
                <SectionHeader
                  title="Daily Log Sheets"
                  subtitle={`${result.daily_logs.length} day${result.daily_logs.length > 1 ? "s" : ""} of record of duty status`}
                />
                <div className="space-y-6">
                  {result.daily_logs.map((log, i) => (
                    <div key={log.date} className={i > 0 ? "print-break" : ""}>
                      <DailyLogSheet
                        log={log}
                        dayIndex={i}
                        totalDays={result.daily_logs.length}
                      />
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </div>

        {/* Empty state */}
        {!result && !loading && !error && (
          <div className="text-center py-20">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-gradient-to-br from-blue-50 to-indigo-100 mb-5">
              <svg className="w-10 h-10 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 6.75V15m6-6v8.25m.503 3.498 4.875-2.437c.381-.19.622-.58.622-1.006V4.82c0-.836-.88-1.38-1.628-1.006l-3.869 1.934c-.317.159-.69.159-1.006 0L9.503 3.252a1.125 1.125 0 0 0-1.006 0L3.622 5.689C3.24 5.88 3 6.27 3 6.695V19.18c0 .836.88 1.38 1.628 1.006l3.869-1.934c.317-.159.69-.159 1.006 0l4.994 2.497c.317.158.69.158 1.006 0Z" />
              </svg>
            </div>
            <h3 className="text-lg font-semibold text-slate-800 mb-2">Plan Your Trip</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
              Enter your current location, pickup, and drop-off to generate an
              HOS-compliant route with automatic daily log sheets.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200/80 mt-16 py-6 text-center">
        <p className="text-xs text-slate-400">
          ELD Trip Planner — FMCSA Hours of Service (Property Carrier, 70hr/8day) — 49 CFR Part 395
        </p>
      </footer>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}) {
  return (
    <div className="bg-white rounded-xl border border-slate-200/80 shadow-sm p-4 flex items-center gap-3">
      <div className={`flex items-center justify-center w-10 h-10 rounded-lg ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-lg font-bold text-slate-900 leading-tight">{value}</p>
        <p className="text-xs text-slate-500 mt-0.5">{label}</p>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="mb-4">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>
    </div>
  );
}

function formatDuration(hours: number): string {
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}
