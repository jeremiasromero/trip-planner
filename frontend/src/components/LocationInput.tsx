import { useCallback, useEffect, useRef, useState } from "react";
import { searchLocations, type NominatimResult } from "../services/api";

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  icon: React.ReactNode;
  dotColor?: string;
}

export default function LocationInput({
  label,
  value,
  onChange,
  placeholder,
  icon,
  dotColor = "bg-blue-500",
}: Props) {
  const [suggestions, setSuggestions] = useState<NominatimResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [highlightIdx, setHighlightIdx] = useState(-1);
  const debounce = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const fetchSuggestions = useCallback((q: string) => {
    if (debounce.current) clearTimeout(debounce.current);
    if (q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    debounce.current = setTimeout(async () => {
      const results = await searchLocations(q);
      setSuggestions(results);
      setOpen(results.length > 0);
      setHighlightIdx(-1);
      setLoading(false);
    }, 350);
  }, []);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function selectSuggestion(s: NominatimResult) {
    const parts = s.display_name.split(",");
    const short = parts.length >= 2
      ? `${parts[0].trim()}, ${parts[parts.length - 3]?.trim() || parts[1].trim()}`
      : s.display_name;
    onChange(short);
    setOpen(false);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (!open || suggestions.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setHighlightIdx((prev) => Math.min(prev + 1, suggestions.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlightIdx((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && highlightIdx >= 0) {
      e.preventDefault();
      selectSuggestion(suggestions[highlightIdx]);
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div ref={wrapperRef} className="relative">
      <label className="block text-sm font-semibold text-slate-700 mb-1.5">
        {label}
      </label>
      <div className="relative group">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-blue-500 transition-colors">
          {icon}
        </span>
        <input
          type="text"
          className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-3 text-sm placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 focus:outline-none focus:bg-white transition"
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            fetchSuggestions(e.target.value);
          }}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          onKeyDown={handleKeyDown}
        />
        {loading && (
          <span className="absolute right-3 top-1/2 -translate-y-1/2">
            <span className="block h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-500" />
          </span>
        )}
        {/* Colored dot indicator */}
        <span className={`absolute -left-0.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full ${dotColor} hidden sm:block`} />
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-50 mt-1.5 w-full rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-200/50 max-h-56 overflow-auto py-1">
          {suggestions.map((s, i) => {
            const parts = s.display_name.split(",");
            const primary = parts[0]?.trim();
            const secondary = parts.slice(1).join(",").trim();
            return (
              <li
                key={i}
                className={`cursor-pointer px-3 py-2.5 text-sm transition-colors flex items-start gap-2.5 ${
                  i === highlightIdx ? "bg-blue-50" : "hover:bg-slate-50"
                }`}
                onMouseDown={() => selectSuggestion(s)}
                onMouseEnter={() => setHighlightIdx(i)}
              >
                <svg className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 truncate">{primary}</p>
                  <p className="text-xs text-slate-500 truncate">{secondary}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
