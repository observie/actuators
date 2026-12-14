import { useEffect, useId, useState, type MouseEvent } from "react";
import {
  type Actuator,
  LEGGED,
  fmtKg,
  fmtNum,
  idOf,
  inLeggedRange,
  vendorColor,
  vendors,
} from "./model";

type Props = {
  rows: Actuator[];
  selected: string | null;
  logScale: boolean;
  leggedZoom: boolean;
  onLogScale: (value: boolean) => void;
  onLeggedZoom: (value: boolean) => void;
  onSelect: (id: string) => void;
  onVendor: (vendor: string) => void;
  activeVendors: string[];
};

const VB_W_WIDE = 1000;
const VB_H_WIDE = 400;
const VB_W_NARROW = 800;
const VB_H_NARROW = 520;

function niceStep(raw: number): number {
  if (!(raw > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(raw));
  const n = raw / p;
  const f = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return f * p;
}

function linearTicks(min: number, max: number, count: number): number[] {
  const span = max - min;
  if (!(span > 0)) return [min];
  const step = niceStep(span / count);
  const start = Math.ceil((min - step * 1e-9) / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 1e-6 && out.length < 10; v += step) {
    if (v < min - step * 0.01) continue;
    const rounded = Number(v.toPrecision(12));
    out.push(Math.abs(rounded) < 1e-9 ? 0 : rounded);
  }
  return out;
}

function logTicks(min: number, max: number): number[] {
  const out: number[] = [];
  const e0 = Math.floor(Math.log10(min));
  const e1 = Math.ceil(Math.log10(max));
  for (let e = e0; e <= e1; e++) {
    for (const m of [1, 2, 5]) {
      const v = m * 10 ** e;
      if (v >= min * 0.999 && v <= max * 1.001) out.push(v);
    }
  }
  return out;
}

function paddedDomain(values: number[], log: boolean): [number, number] {
  let min = Math.min(...values);
  let max = Math.max(...values);
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [1, 10];
  if (min === max) {
    min *= 0.8;
    max *= 1.2;
  }
  if (log) {
    const a = Math.log10(Math.max(min, 1e-9));
    const b = Math.log10(Math.max(max, min * 1.01));
    const pad = (b - a) * 0.08 || 0.15;
    return [10 ** (a - pad), 10 ** (b + pad)];
  }
  const pad = (max - min) * 0.08 || min * 0.1 || 1;
  return [Math.max(0, min - pad), max + pad];
}

function unitScale(v: number, min: number, max: number, log: boolean): number {
  if (max === min) return 0.5;
  if (log) return (Math.log10(v) - Math.log10(min)) / (Math.log10(max) - Math.log10(min));
  return (v - min) / (max - min);
}

function fmtTick(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 100) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
  if (abs >= 10) return n.toLocaleString("en-US", { maximumFractionDigits: 1 });
  if (abs >= 1) return n.toLocaleString("en-US", { maximumFractionDigits: 2 });
  return n.toLocaleString("en-US", { maximumFractionDigits: 3 });
}

export function Chart({
  rows,
  selected,
  logScale,
  leggedZoom,
  onLogScale,
  onLeggedZoom,
  onSelect,
  onVendor,
  activeVendors,
}: Props) {
  const titleId = useId();
  const [narrow, setNarrow] = useState(false);
  const [hover, setHover] = useState<{ id: string; x: number; y: number; flip: boolean } | null>(null);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 800px)");
    const apply = () => setNarrow(mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  const VB_W = narrow ? VB_W_NARROW : VB_W_WIDE;
  const height = narrow ? VB_H_NARROW : VB_H_WIDE;
  const plotted = leggedZoom ? rows.filter(inLeggedRange) : rows;
  const outside = rows.length - plotted.length;
  const selectedOutside =
    selected != null && leggedZoom && !plotted.some((row) => idOf(row) === selected);

  const margin = { l: narrow ? 52 : 68, r: 16, t: 14, b: 36 };
  const innerW = VB_W - margin.l - margin.r;
  const innerH = height - margin.t - margin.b;

  const xDomain: [number, number] = leggedZoom
    ? [LEGGED.massMinKg, LEGGED.massMaxKg]
    : paddedDomain(
        plotted.map((row) => row.mass_g / 1000),
        logScale,
      );
  const yDomain: [number, number] = leggedZoom
    ? [LEGGED.torqueMin, LEGGED.torqueMax]
    : paddedDomain(
        plotted.map((row) => row.peak_torque_Nm),
        logScale,
      );

  const sx = (kg: number) => margin.l + unitScale(kg, xDomain[0], xDomain[1], logScale) * innerW;
  const sy = (nm: number) => margin.t + (1 - unitScale(nm, yDomain[0], yDomain[1], logScale)) * innerH;

  const xTicks = (logScale ? logTicks(xDomain[0], xDomain[1]) : linearTicks(xDomain[0], xDomain[1], 5)).filter(
    (t) => t >= xDomain[0] && t <= xDomain[1],
  );
  const yTicks = (logScale ? logTicks(yDomain[0], yDomain[1]) : linearTicks(yDomain[0], yDomain[1], 5)).filter(
    (t) => t >= yDomain[0] && t <= yDomain[1],
  );

  const points = plotted.map((row) => ({
    row,
    x: sx(row.mass_g / 1000),
    y: sy(row.peak_torque_Nm),
  }));

  function hitTest(event: MouseEvent<SVGSVGElement>) {
    const svg = event.currentTarget;
    const rect = svg.getBoundingClientRect();
    const px = ((event.clientX - rect.left) / rect.width) * VB_W;
    const py = ((event.clientY - rect.top) / rect.height) * height;
    const maxDist = (22 / rect.width) * VB_W;
    let best: (typeof points)[number] | null = null;
    let bestD = maxDist;
    for (const point of points) {
      const d = Math.hypot(point.x - px, point.y - py);
      if (d <= bestD) {
        best = point;
        bestD = d;
      }
    }
    return best;
  }

  const legendVendors = vendors.filter((vendor) => rows.some((row) => row.vendor === vendor));
  const hovered = hover ? plotted.find((row) => idOf(row) === hover.id) : null;

  let windowRect: { x: number; y: number; w: number; h: number } | null = null;
  if (!leggedZoom && plotted.length) {
    const x0 = Math.max(margin.l, Math.min(margin.l + innerW, sx(LEGGED.massMinKg)));
    const x1 = Math.max(margin.l, Math.min(margin.l + innerW, sx(LEGGED.massMaxKg)));
    const y0 = Math.max(margin.t, Math.min(margin.t + innerH, sy(LEGGED.torqueMax)));
    const y1 = Math.max(margin.t, Math.min(margin.t + innerH, sy(LEGGED.torqueMin)));
    if (x1 - x0 > 4 && y1 - y0 > 4) windowRect = { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }

  return (
    <section className="chart-card" aria-labelledby={titleId}>
      <div className="chart-head">
        <div>
          <h2 id={titleId}>Peak torque vs mass</h2>
          <p className="chart-caption">
            One point per model, coloured by vendor. Click a point to select its row.
            {leggedZoom
              ? ` Legged range is ${LEGGED.massMinKg}–${LEGGED.massMaxKg} kg and ${LEGGED.torqueMin}–${LEGGED.torqueMax} N·m.`
              : " The tinted box is the legged range."}
          </p>
        </div>
        <div className="chart-toggles">
          <div className="seg" role="group" aria-label="Axis scale">
            <button type="button" aria-pressed={!logScale} onClick={() => onLogScale(false)}>
              Linear
            </button>
            <button type="button" aria-pressed={logScale} onClick={() => onLogScale(true)}>
              Log
            </button>
          </div>
          <div className="seg" role="group" aria-label="Chart window">
            <button type="button" aria-pressed={!leggedZoom} onClick={() => onLeggedZoom(false)}>
              Full range
            </button>
            <button type="button" aria-pressed={leggedZoom} onClick={() => onLeggedZoom(true)}>
              Legged range
            </button>
          </div>
        </div>
      </div>

      {rows.length === 0 ? (
        <p className="empty">No actuators match these filters.</p>
      ) : (
        <div className="chart-frame">
          <svg
            viewBox={`0 0 ${VB_W} ${height}`}
            className="chart-svg"
            role="img"
            aria-label={`Scatter chart of peak torque versus mass for ${plotted.length} models.`}
            onMouseMove={(event) => {
              const hit = hitTest(event);
              if (!hit) {
                setHover(null);
                return;
              }
              const rect = event.currentTarget.getBoundingClientRect();
              const frame = event.currentTarget.parentElement?.getBoundingClientRect();
              const left = frame ? rect.left - frame.left : 0;
              const top = frame ? rect.top - frame.top : 0;
              const x = left + (hit.x / VB_W) * rect.width;
              const y = top + (hit.y / height) * rect.height;
              setHover({
                id: idOf(hit.row),
                x,
                y,
                flip: x > rect.width * 0.62,
              });
            }}
            onMouseLeave={() => setHover(null)}
            onClick={(event) => {
              const hit = hitTest(event);
              if (hit) onSelect(idOf(hit.row));
            }}
          >
            {xTicks.map((tick) => (
              <g key={`x${tick}`}>
                <line x1={sx(tick)} x2={sx(tick)} y1={margin.t} y2={margin.t + innerH} className="grid" />
                <text x={sx(tick)} y={height - 16} textAnchor="middle" className="tick">
                  {fmtTick(tick)}
                </text>
              </g>
            ))}
            {yTicks.map((tick) => (
              <g key={`y${tick}`}>
                <line y1={sy(tick)} y2={sy(tick)} x1={margin.l} x2={margin.l + innerW} className="grid" />
                <text x={margin.l - 8} y={sy(tick) + 4} textAnchor="end" className="tick">
                  {fmtTick(tick)}
                </text>
              </g>
            ))}
            <text x={margin.l + innerW / 2} y={height - 2} textAnchor="middle" className="axis-label">
              Mass (kg)
            </text>
            <text
              transform={`translate(16 ${margin.t + innerH / 2}) rotate(-90)`}
              textAnchor="middle"
              className="axis-label"
            >
              Peak torque (N·m)
            </text>
            {windowRect && (
              <rect
                x={windowRect.x}
                y={windowRect.y}
                width={windowRect.w}
                height={windowRect.h}
                className="legged-window"
              />
            )}
            {[...points]
              .sort((a, b) => Number(idOf(a.row) === selected) - Number(idOf(b.row) === selected))
              .map((point) => {
              const id = idOf(point.row);
              const on = id === selected || id === hover?.id;
              return (
                <circle
                  key={id}
                  cx={point.x}
                  cy={point.y}
                  r={on ? 8 : 5.2}
                  fill={vendorColor(point.row.vendor)}
                  className={id === selected ? "point selected" : "point"}
                />
              );
            })}
          </svg>
          {hovered && hover && (
            <div
              className="tip"
              style={{
                left: hover.x,
                top: Math.max(8, hover.y),
                transform: hover.flip ? "translate(-110%, -110%)" : "translate(12px, -110%)",
              }}
            >
              <strong>{hovered.vendor}</strong>
              <div>{hovered.model}</div>
              <div>
                {fmtNum(hovered.peak_torque_Nm)} N·m · {fmtKg(hovered.mass_g)} kg
              </div>
            </div>
          )}
        </div>
      )}

      {outside > 0 && (
        <p className="chart-note">
          {outside} {outside === 1 ? "model is" : "models are"} outside the legged window and hidden on this chart.
          They stay in the table.
        </p>
      )}
      {selectedOutside && (
        <p className="chart-note">
          The selected model is outside this window.{" "}
          <button type="button" className="text-btn" onClick={() => onLeggedZoom(false)}>
            Show full range
          </button>
        </p>
      )}

      {legendVendors.length > 0 && (
        <div className="legend" aria-label="Vendors">
          {legendVendors.map((vendor) => {
            const only = activeVendors.length === 1 && activeVendors[0] === vendor;
            const n = rows.filter((row) => row.vendor === vendor).length;
            return (
              <button
                key={vendor}
                type="button"
                className={only ? "legend-item on" : "legend-item"}
                aria-pressed={only}
                onClick={() => onVendor(vendor)}
              >
                <i style={{ background: vendorColor(vendor) }} aria-hidden="true" />
                {vendor}
                <span className="legend-n">{n}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
