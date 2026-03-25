import type { DutyStatus, LogEntry } from "../types";

interface Props {
  entries: LogEntry[];
  totalHours: Record<DutyStatus, number>;
}

const GRID_X = 110;
const GRID_Y = 22;
const HOUR_W = 26;
const ROW_H = 30;
const GRID_W = HOUR_W * 24;
const GRID_H = ROW_H * 4;
const TOTAL_COL_W = 48;
const SVG_W = GRID_X + GRID_W + TOTAL_COL_W + 6;
const SVG_H = GRID_Y + GRID_H + 4;

const ROW_LABELS: { key: DutyStatus; label: string; num: string }[] = [
  { key: "off_duty", label: "Off Duty", num: "1" },
  { key: "sleeper_berth", label: "Sleeper Berth", num: "2" },
  { key: "driving", label: "Driving", num: "3" },
  { key: "on_duty_not_driving", label: "On Duty", num: "4" },
];

const STATUS_ROW: Record<DutyStatus, number> = {
  off_duty: 0,
  sleeper_berth: 1,
  driving: 2,
  on_duty_not_driving: 3,
};

const STATUS_CLR: Record<DutyStatus, string> = {
  off_duty: "#1d4ed8",
  sleeper_berth: "#7c3aed",
  driving: "#15803d",
  on_duty_not_driving: "#b45309",
};

function hX(h: number) { return GRID_X + h * HOUR_W; }
function rY(r: number) { return GRID_Y + r * ROW_H + ROW_H / 2; }

export default function LogSheetGrid({ entries, totalHours }: Props) {
  return (
    <svg
      viewBox={`0 0 ${SVG_W} ${SVG_H}`}
      className="w-full"
      xmlns="http://www.w3.org/2000/svg"
      style={{ fontFamily: "'Inter', system-ui, sans-serif" }}
    >
      {/* Background gradient on grid area */}
      <defs>
        <linearGradient id="gridBg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#fafbfc" />
          <stop offset="100%" stopColor="#f1f5f9" />
        </linearGradient>
      </defs>

      {/* Row labels */}
      {ROW_LABELS.map((r, i) => (
        <g key={r.key}>
          {/* Number badge */}
          <rect
            x={2}
            y={GRID_Y + i * ROW_H + ROW_H / 2 - 6}
            width={12}
            height={12}
            rx={3}
            fill={STATUS_CLR[r.key]}
            opacity={0.12}
          />
          <text
            x={8}
            y={GRID_Y + i * ROW_H + ROW_H / 2 + 0.5}
            textAnchor="middle"
            fontSize={5.5}
            fontWeight="700"
            fill={STATUS_CLR[r.key]}
            dominantBaseline="middle"
          >
            {r.num}
          </text>
          {/* Label text */}
          <text
            x={18}
            y={GRID_Y + i * ROW_H + ROW_H / 2 + 0.5}
            fontSize={5.2}
            fill="#475569"
            fontWeight="600"
            dominantBaseline="middle"
          >
            {r.label}
          </text>
          {r.key === "on_duty_not_driving" && (
            <text
              x={18}
              y={GRID_Y + i * ROW_H + ROW_H / 2 + 7}
              fontSize={4}
              fill="#94a3b8"
              dominantBaseline="middle"
            >
              (Not Driving)
            </text>
          )}
        </g>
      ))}

      {/* Grid background */}
      <rect
        x={GRID_X}
        y={GRID_Y}
        width={GRID_W}
        height={GRID_H}
        fill="url(#gridBg)"
        stroke="#94a3b8"
        strokeWidth={0.6}
        rx={0}
      />

      {/* Row divider lines */}
      {[1, 2, 3].map((i) => (
        <line
          key={`row-${i}`}
          x1={GRID_X}
          y1={GRID_Y + i * ROW_H}
          x2={GRID_X + GRID_W}
          y2={GRID_Y + i * ROW_H}
          stroke="#cbd5e1"
          strokeWidth={0.3}
        />
      ))}

      {/* Hour lines and labels */}
      {Array.from({ length: 25 }, (_, h) => {
        const x = hX(h);
        const isMid = h === 0 || h === 24;
        const isNoon = h === 12;
        const isMajor = isMid || isNoon;
        return (
          <g key={`h-${h}`}>
            <line
              x1={x} y1={GRID_Y}
              x2={x} y2={GRID_Y + GRID_H}
              stroke={isMajor ? "#64748b" : "#e2e8f0"}
              strokeWidth={isMajor ? 0.7 : 0.3}
            />
            {h < 24 && (
              <text
                x={x + HOUR_W / 2}
                y={GRID_Y - 5}
                textAnchor="middle"
                fontSize={isMajor && h < 24 ? 5 : 4.2}
                fontWeight={isMajor ? "700" : "500"}
                fill={isMajor ? "#334155" : "#94a3b8"}
              >
                {h === 0
                  ? "Mid-"
                  : h === 12
                    ? "Noon"
                    : h > 12
                      ? String(h - 12)
                      : String(h)}
              </text>
            )}
            {/* Sublabel "night" at left midnight */}
            {(h === 0) && (
              <text
                x={x + HOUR_W / 2}
                y={GRID_Y - 0.5}
                textAnchor="middle"
                fontSize={3}
                fill="#94a3b8"
              >
                night
              </text>
            )}
            {/* Right-side Midnight label */}
            {h === 24 && (
              <>
                <text
                  x={x - HOUR_W / 2}
                  y={GRID_Y - 5}
                  textAnchor="middle"
                  fontSize={5}
                  fontWeight="700"
                  fill="#334155"
                >
                  Mid-
                </text>
                <text
                  x={x - HOUR_W / 2}
                  y={GRID_Y - 0.5}
                  textAnchor="middle"
                  fontSize={3}
                  fill="#94a3b8"
                >
                  night
                </text>
              </>
            )}
          </g>
        );
      })}

      {/* 15-minute tick marks */}
      {Array.from({ length: 24 * 4 }, (_, i) => {
        if (i % 4 === 0) return null;
        const x = GRID_X + (i / 4) * HOUR_W;
        const is30 = i % 2 === 0;
        return (
          <g key={`t-${i}`}>
            {[0, 1, 2, 3].map((row) => (
              <line
                key={row}
                x1={x}
                y1={GRID_Y + row * ROW_H + ROW_H / 2 - (is30 ? 4 : 2.5)}
                x2={x}
                y2={GRID_Y + row * ROW_H + ROW_H / 2 + (is30 ? 4 : 2.5)}
                stroke={is30 ? "#cbd5e1" : "#e2e8f0"}
                strokeWidth={is30 ? 0.3 : 0.2}
              />
            ))}
          </g>
        );
      })}

      {/* Total Hours column */}
      <rect
        x={GRID_X + GRID_W}
        y={GRID_Y}
        width={TOTAL_COL_W}
        height={GRID_H}
        fill="#f8fafc"
        stroke="#94a3b8"
        strokeWidth={0.6}
      />
      <text
        x={GRID_X + GRID_W + TOTAL_COL_W / 2}
        y={GRID_Y - 5}
        textAnchor="middle"
        fontSize={4.5}
        fontWeight="700"
        fill="#475569"
      >
        Total
      </text>
      <text
        x={GRID_X + GRID_W + TOTAL_COL_W / 2}
        y={GRID_Y - 0.5}
        textAnchor="middle"
        fontSize={3}
        fill="#94a3b8"
      >
        Hours
      </text>
      {ROW_LABELS.map((r, i) => (
        <g key={`tot-${r.key}`}>
          {i > 0 && (
            <line
              x1={GRID_X + GRID_W}
              y1={GRID_Y + i * ROW_H}
              x2={GRID_X + GRID_W + TOTAL_COL_W}
              y2={GRID_Y + i * ROW_H}
              stroke="#cbd5e1"
              strokeWidth={0.3}
            />
          )}
          <text
            x={GRID_X + GRID_W + TOTAL_COL_W / 2}
            y={GRID_Y + i * ROW_H + ROW_H / 2 + 0.5}
            textAnchor="middle"
            fontSize={6.5}
            fontWeight="700"
            fill={STATUS_CLR[r.key]}
            dominantBaseline="middle"
          >
            {(totalHours[r.key] ?? 0).toFixed(2)}
          </text>
        </g>
      ))}

      {/* === DUTY STATUS LINES === */}
      {entries.map((entry, idx) => {
        const row = STATUS_ROW[entry.status];
        const color = STATUS_CLR[entry.status];
        const x1 = hX(entry.start_hour);
        const x2 = hX(entry.end_hour);
        const y = rY(row);

        const prev = idx > 0 ? entries[idx - 1] : null;
        const prevRow = prev ? STATUS_ROW[prev.status] : null;
        const prevY = prevRow !== null ? rY(prevRow) : null;

        return (
          <g key={`e-${idx}`}>
            {/* Vertical transition */}
            {prevY !== null && prevY !== y && (
              <line
                x1={x1} y1={prevY}
                x2={x1} y2={y}
                stroke="#0f172a"
                strokeWidth={1.2}
                strokeLinecap="round"
              />
            )}
            {/* Horizontal duty line */}
            <line
              x1={x1} y1={y}
              x2={x2} y2={y}
              stroke={color}
              strokeWidth={2}
              strokeLinecap="round"
            />
          </g>
        );
      })}
    </svg>
  );
}
