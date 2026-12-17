"use client";

import { useRef, useState } from "react";
import type { TrendSeries } from "@/lib/admin-stats";

// viewBox geometry. Rendered responsively (w-full), uniform scaling so the
// line weight and dots never distort.
const W = 600;
const H = 180;
const PAD_X = 10;
const PAD_TOP = 16;
const PAD_BOTTOM = 14;

function fmtDate(iso: string): string {
  // iso is YYYY-MM-DD at UTC; format as "Mon D" without a timezone shift.
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  return dt.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

// Catmull-Rom -> cubic Bezier for a smooth line through every point.
function smoothPath(pts: readonly (readonly [number, number])[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M${pts[0][0]},${pts[0][1]}`;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const cp1x = p1[0] + (p2[0] - p0[0]) / 6;
    const cp1y = p1[1] + (p2[1] - p0[1]) / 6;
    const cp2x = p2[0] - (p3[0] - p1[0]) / 6;
    const cp2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return d;
}

/** One metric's daily trend as a smooth, interactive area + line chart. */
export function TrendChart({ series, hue }: { series: TrendSeries; hue: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const pts = series.points;
  const n = pts.length;
  const max = Math.max(1, ...pts.map((p) => p.count));
  const gradId = `trend-${hue.replace("#", "")}`;

  const x = (i: number) => (n <= 1 ? W / 2 : PAD_X + (i * (W - PAD_X * 2)) / (n - 1));
  const y = (v: number) => PAD_TOP + (H - PAD_TOP - PAD_BOTTOM) * (1 - v / max);

  const coords = pts.map((p, i) => [x(i), y(p.count)] as const);
  const line = smoothPath(coords);
  const area =
    n > 0
      ? `${line} L${x(n - 1).toFixed(1)},${H - PAD_BOTTOM} L${x(0).toFixed(1)},${H - PAD_BOTTOM} Z`
      : "";

  const peakIdx = pts.reduce((best, p, i) => (p.count > pts[best].count ? i : best), 0);
  const active = hover ?? null;
  const shown = active !== null ? pts[active] : null;

  const onMove = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || n <= 1) return;
    const ratio = (clientX - rect.left) / rect.width;
    setHover(Math.max(0, Math.min(n - 1, Math.round(ratio * (n - 1)))));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="flex items-baseline justify-between">
        <h3 className="text-sm font-semibold text-slate-700">{series.label}</h3>
        <div className="text-right">
          <span className="text-lg font-bold text-ink">
            {(shown ? shown.count : series.total).toLocaleString("en-US")}
          </span>
          <span className="ml-1 text-[11px] font-medium text-slate-400">
            {shown ? fmtDate(shown.date) : "total"}
          </span>
        </div>
      </div>

      {series.total === 0 ? (
        <div className="mt-3 flex h-[120px] items-center justify-center rounded-xl bg-slate-50 text-xs text-slate-400">
          No activity yet
        </div>
      ) : (
        <div className="relative mt-3">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${W} ${H}`}
            className="h-auto w-full touch-none"
            role="img"
            aria-label={`${series.label}: ${series.total} over ${n} days`}
            onMouseMove={(e) => onMove(e.clientX)}
            onMouseLeave={() => setHover(null)}
            onTouchStart={(e) => onMove(e.touches[0].clientX)}
            onTouchMove={(e) => onMove(e.touches[0].clientX)}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={hue} stopOpacity="0.32" />
                <stop offset="100%" stopColor={hue} stopOpacity="0.02" />
              </linearGradient>
            </defs>

            {/* horizontal gridlines at 0, half, max */}
            {[0, 0.5, 1].map((t) => {
              const gy = PAD_TOP + (H - PAD_TOP - PAD_BOTTOM) * (1 - t);
              return (
                <g key={t}>
                  <line
                    x1={PAD_X}
                    y1={gy}
                    x2={W - PAD_X}
                    y2={gy}
                    stroke="#eef2f7"
                    strokeWidth="1"
                  />
                  <text
                    x={PAD_X}
                    y={gy - 3}
                    fontSize="10"
                    fill="#cbd5e1"
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                  >
                    {Math.round(max * t)}
                  </text>
                </g>
              );
            })}

            {/* area + smooth line (line draws on mount) */}
            <path d={area} fill={`url(#${gradId})`} />
            <path
              d={line}
              fill="none"
              stroke={hue}
              strokeWidth="2.5"
              strokeLinejoin="round"
              strokeLinecap="round"
              pathLength={1}
              style={{
                strokeDasharray: 1,
                strokeDashoffset: 1,
                animation: "trend-draw 0.9s ease-out forwards",
              }}
            />

            {/* peak marker */}
            <circle cx={x(peakIdx)} cy={y(pts[peakIdx].count)} r="3.5" fill={hue} opacity="0.5" />

            {/* hover crosshair + dot */}
            {active !== null && (
              <g>
                <line
                  x1={x(active)}
                  y1={PAD_TOP}
                  x2={x(active)}
                  y2={H - PAD_BOTTOM}
                  stroke={hue}
                  strokeWidth="1"
                  strokeDasharray="3 3"
                  opacity="0.5"
                />
                <circle cx={x(active)} cy={y(pts[active].count)} r="5" fill="#fff" stroke={hue} strokeWidth="2.5" />
              </g>
            )}
          </svg>

          {/* tooltip */}
          {shown && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-[135%] rounded-lg bg-ink px-2.5 py-1 text-center text-white shadow-lg"
              style={{ left: `${(x(active as number) / W) * 100}%`, top: `${(y(shown.count) / H) * 100}%` }}
            >
              <div className="text-sm font-bold leading-none">{shown.count.toLocaleString("en-US")}</div>
              <div className="mt-0.5 text-[10px] leading-none text-slate-300">{fmtDate(shown.date)}</div>
            </div>
          )}
        </div>
      )}

      <div className="mt-2 flex justify-between text-[10px] text-slate-400">
        <span>{pts[0] ? fmtDate(pts[0].date) : ""}</span>
        <span>{pts[n - 1] ? fmtDate(pts[n - 1].date) : ""}</span>
      </div>
    </div>
  );
}
