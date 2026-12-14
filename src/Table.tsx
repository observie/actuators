import { useEffect, useRef, type ReactNode } from "react";
import {
  type Actuator,
  type SortKey,
  type SortState,
  classKey,
  encoderCount,
  fmtKg,
  fmtNum,
  fmtRatio,
  fmtSpeed,
  fmtUsd,
  idOf,
  textOrDash,
  ynCompact,
} from "./model";

type Props = {
  rows: Actuator[];
  sort: SortState;
  selected: string | null;
  onSort: (key: SortKey) => void;
  onSortState: (state: SortState) => void;
  onSelect: (id: string) => void;
};

const COLS: { key: SortKey; label: string; num?: boolean; title?: string }[] = [
  { key: "vendor", label: "Vendor" },
  { key: "model", label: "Model" },
  { key: "peak_torque_Nm", label: "Peak N·m", num: true },
  { key: "rated_torque_Nm", label: "Rated N·m", num: true },
  { key: "mass_g", label: "Mass kg", num: true },
  { key: "gear_ratio", label: "Ratio", num: true },
  { key: "torque_density_Nm_per_kg", label: "N·m/kg", num: true },
  { key: "rated_speed_rpm", label: "Rated speed (rpm)" },
  { key: "max_speed_rpm", label: "Max speed (rpm)" },
  { key: "voltage_V", label: "Voltage" },
  { key: "encoders", label: "Encoders", num: true },
  { key: "comms", label: "Comms" },
  { key: "driver_integrated", label: "Driver" },
  { key: "hollow_shaft", label: "Hollow" },
  { key: "gear_type", label: "Gear" },
  { key: "approx_price_USD", label: "Price", num: true },
  { key: "ip_rating", label: "IP", title: "Water/dust resistance (IP rating)" },
];

function HorizontalBar() {
  const barRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    const inner = innerRef.current;
    const wrap = bar?.parentElement?.querySelector(".table-wrap");
    if (!bar || !inner || !(wrap instanceof HTMLElement)) return;

    let lock = false;
    const place = () => {
      const hidden = getComputedStyle(wrap).display === "none";
      const overflows = wrap.scrollWidth > wrap.clientWidth + 2;
      bar.hidden = hidden || !overflows;
      if (bar.hidden) return;
      const rect = wrap.getBoundingClientRect();
      bar.style.left = `${rect.left}px`;
      bar.style.width = `${rect.width}px`;
      inner.style.width = `${wrap.scrollWidth}px`;
    };
    const fromWrap = () => {
      if (lock) return;
      lock = true;
      bar.scrollLeft = wrap.scrollLeft;
      lock = false;
    };
    const fromBar = () => {
      if (lock) return;
      lock = true;
      wrap.scrollLeft = bar.scrollLeft;
      lock = false;
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(wrap);
    const onWheel = (event: WheelEvent) => {
      if (!event.shiftKey || event.deltaY === 0) return;
      if (wrap.scrollWidth <= wrap.clientWidth + 2) return;
      event.preventDefault();
      wrap.scrollLeft += event.deltaY;
    };
    wrap.addEventListener("scroll", fromWrap, { passive: true });
    wrap.addEventListener("wheel", onWheel, { passive: false });
    bar.addEventListener("scroll", fromBar, { passive: true });
    window.addEventListener("scroll", place, { passive: true });
    window.addEventListener("resize", place);
    return () => {
      observer.disconnect();
      wrap.removeEventListener("scroll", fromWrap);
      wrap.removeEventListener("wheel", onWheel);
      bar.removeEventListener("scroll", fromBar);
      window.removeEventListener("scroll", place);
      window.removeEventListener("resize", place);
    };
  }, []);

  return (
    <div className="h-scroll-dock" ref={barRef} aria-hidden="true">
      <div ref={innerRef} />
    </div>
  );
}

function colClass(col: { key: SortKey; num?: boolean }, clipLong = false): string | undefined {
  const names: string[] = [];
  if (col.num) names.push("num");
  if (col.key === "vendor") names.push("pin", "pin-vendor");
  if (col.key === "model") names.push("pin", "pin-model");
  if (clipLong && (col.key === "comms" || col.key === "max_speed_rpm" || col.key === "rated_speed_rpm")) names.push("clip");
  return names.length ? names.join(" ") : undefined;
}

function cell(a: Actuator, key: SortKey): { node: ReactNode; title?: string } {
  switch (key) {
    case "spec":
      return { node: textOrDash(a.spec_source), title: a.spec_source };
    case "vendor":
      return { node: a.vendor, title: a.vendor };
    case "model":
      return { node: <span className="model-name">{a.model}</span> };
    case "gear_type":
      return { node: textOrDash(a.gear_type) };
    case "gear_ratio":
      return {
        node: (
          <>
            {fmtRatio(a.gear_ratio)}
            {classKey(a) === "border" && <span className="tag-border">40–50:1</span>}
          </>
        ),
      };
    case "qdd_class":
      return { node: a.qdd_class, title: a.qdd_class };
    case "peak_torque_Nm":
      return { node: fmtNum(a.peak_torque_Nm) };
    case "rated_torque_Nm":
      return { node: fmtNum(a.rated_torque_Nm) };
    case "mass_g":
      return { node: fmtKg(a.mass_g) };
    case "torque_density_Nm_per_kg":
      return { node: fmtNum(a.torque_density_Nm_per_kg) };
    case "rated_speed_rpm":
      return { node: fmtSpeed(a.rated_speed_rpm), title: a.rated_speed_rpm ? `${a.rated_speed_rpm} rpm, output side` : undefined };
    case "max_speed_rpm":
      return { node: fmtSpeed(a.max_speed_rpm), title: a.max_speed_rpm ? `${a.max_speed_rpm} rpm, output side` : undefined };
    case "voltage_V":
      return { node: textOrDash(a.voltage_V), title: a.voltage_V };
    case "encoders": {
      const count = encoderCount(a);
      return {
        node: count === "unknown" ? "—" : String(count),
        title: a.encoder_count_source || a.encoder || "Vendor did not state an encoder count",
      };
    }
    case "ip_rating":
      return { node: textOrDash(a.ip_rating), title: a.ip_rating_source || "No vendor IP rating" };
    case "comms":
      return { node: textOrDash(a.comms), title: a.comms };
    case "driver_integrated":
      return { node: ynCompact(a.driver_integrated) };
    case "hollow_shaft":
      return { node: ynCompact(a.hollow_shaft) };
    case "approx_price_USD":
      return { node: fmtUsd(a.approx_price_USD), title: a.price_source };
  }
}

export function Table({ rows, sort, selected, onSort, onSortState, onSelect }: Props) {
  return (
    <section id="catalog" className="catalog" aria-labelledby="catalog-title">
      <div className="catalog-head">
        <h2 id="catalog-title">Catalog</h2>
      </div>

      <label className="mobile-sort">
        <span>Sort</span>
        <select
          value={`${sort.key}:${sort.dir}`}
          onChange={(event) => {
            const [key, dir] = event.target.value.split(":");
            if (dir !== "asc" && dir !== "desc") return;
            onSortState({ key: key as SortKey, dir });
          }}
        >
          {COLS.flatMap((col) => [
            <option key={`${col.key}:asc`} value={`${col.key}:asc`}>
              {col.label} ascending
            </option>,
            <option key={`${col.key}:desc`} value={`${col.key}:desc`}>
              {col.label} descending
            </option>,
          ])}
        </select>
      </label>

      <div className="table-scroll">
        <HorizontalBar />
        <div className="table-wrap">
        <table>
          <thead>
            <tr>
              {COLS.map((col) => {
                const active = sort.key === col.key;
                return (
                  <th key={col.key} scope="col" className={colClass(col)} aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}>
                    <button type="button" title={col.title} onClick={() => onSort(col.key)}>
                      {col.label}
                      {active && <span aria-hidden="true">{sort.dir === "asc" ? " ↑" : " ↓"}</span>}
                    </button>
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const id = idOf(row);
              const on = id === selected;
              return (
                <tr
                  key={id}
                  data-row={id}
                  data-testid="row"
                  className={on ? "selected" : undefined}
                  onClick={() => onSelect(id)}
                >
                  {COLS.map((col) => {
                    const shown = cell(row, col.key);
                    return (
                      <td key={col.key} className={colClass(col, true)} title={shown.title}>
                        {shown.node}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <p className="empty">No actuators match these filters.</p>}
        </div>
      </div>

      <div className="cards">
        {rows.map((row) => {
          const id = idOf(row);
          return (
            <article
              key={id}
              data-row={id}
              className={id === selected ? "card selected" : "card"}
              onClick={() => onSelect(id)}
            >
              {classKey(row) === "border" && (
                <div className="card-top">
                  <span className="tag-border">40–50:1</span>
                </div>
              )}
              <h3>{row.model}</h3>
              <p className="card-vendor">{row.vendor}</p>
              <dl className="card-stats">
                <div>
                  <dt>Peak</dt>
                  <dd>{fmtNum(row.peak_torque_Nm)} N·m</dd>
                </div>
                <div>
                  <dt>Mass</dt>
                  <dd>{fmtKg(row.mass_g)} kg</dd>
                </div>
                <div>
                  <dt>Ratio</dt>
                  <dd>{fmtRatio(row.gear_ratio)}</dd>
                </div>
                <div>
                  <dt>Encoders</dt>
                  <dd>{encoderCount(row) === "unknown" ? "—" : encoderCount(row)}</dd>
                </div>
                <div>
                  <dt>Rated speed</dt>
                  <dd>{fmtSpeed(row.rated_speed_rpm)}</dd>
                </div>
                <div>
                  <dt>Max speed</dt>
                  <dd>{fmtSpeed(row.max_speed_rpm)}</dd>
                </div>
                <div>
                  <dt>Comms</dt>
                  <dd>{textOrDash(row.comms)}</dd>
                </div>
                <div>
                  <dt>Gear</dt>
                  <dd>{textOrDash(row.gear_type)}</dd>
                </div>
                <div>
                  <dt>Price</dt>
                  <dd>{fmtUsd(row.approx_price_USD)}</dd>
                </div>
                <div>
                  <dt title="Water/dust resistance (IP rating)">IP</dt>
                  <dd>{textOrDash(row.ip_rating)}</dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>
    </section>
  );
}
