import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import {
  type Actuator,
  type SortKey,
  type SortState,
  encoderLabel,
  fmtKg,
  fmtNum,
  fmtRatioNumber,
  fmtUsd,
  idOf,
  nominalVoltage,
  shownSpeed,
  textOrDash,
  vendorShort,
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
  { key: "peak_torque_Nm", label: "Peak N·m", num: true, title: "Peak torque, N·m" },
  { key: "rated_torque_Nm", label: "Rated N·m", num: true, title: "Rated torque, N·m" },
  { key: "mass_g", label: "kg", num: true, title: "Mass, kilograms" },
  { key: "gear_ratio", label: "Ratio", num: true, title: "Gear ratio" },
  { key: "torque_density_Nm_per_kg", label: "N·m/kg", num: true, title: "Peak torque per kilogram" },
  { key: "speed", label: "Rated rpm", num: true, title: "Rated speed in rpm; values marked ᵐ are max/no-load speed because rated isn't stated" },
  { key: "voltage_V", label: "V", num: true, title: "Rated voltage. Full range in the detail pane." },
  { key: "encoders", label: "Enc", num: true, title: "Encoder count (2 = motor + output side)" },
  { key: "approx_price_USD", label: "Price", num: true, title: "Approximate price, USD" },
  { key: "comms", label: "Comms", title: "Communication interface" },
  { key: "driver_integrated", label: "Drv", title: "Integrated driver" },
  { key: "hollow_shaft", label: "Hlw", title: "Hollow shaft" },
  { key: "gear_type", label: "Gear", title: "Gear type" },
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
      const table = wrap.querySelector("table");
      const vendor = wrap.querySelector("th.pin-vendor");
      if (table instanceof HTMLElement && vendor instanceof HTMLElement) {
        table.style.setProperty("--pin-vendor", `${vendor.offsetWidth}px`);
      }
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
    const table = wrap.querySelector("table");
    if (table) observer.observe(table);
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

function colClass(col: { key: SortKey; num?: boolean }): string | undefined {
  const names = ["fit"];
  if (col.num) names.push("num");
  if (col.key === "vendor") names.push("pin", "pin-vendor");
  if (col.key === "model") names.push("pin", "pin-model");
  return names.join(" ");
}

function cell(a: Actuator, key: SortKey): { node: ReactNode; title?: string } {
  switch (key) {
    case "spec":
      return { node: textOrDash(a.spec_source), title: a.spec_source };
    case "vendor":
      return { node: vendorShort(a.vendor), title: a.vendor };
    case "model":
      return { node: <span className="model-name">{a.model}</span> };
    case "gear_type":
      return { node: textOrDash(a.gear_type), title: a.gear_type || "Gear type not stated" };
    case "gear_ratio":
      return { node: fmtRatioNumber(a.gear_ratio), title: "Gear ratio" };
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
    case "speed": {
      const speed = shownSpeed(a);
      return { node: speed.text, title: speed.title };
    }
    case "voltage_V": {
      const label = nominalVoltage(a.voltage_V);
      const raw = (a.voltage_V || "").trim();
      return { node: textOrDash(label), title: raw && raw !== label.replace(/V$/, "") ? raw : undefined };
    }
    case "encoders": {
      const label = encoderLabel(a);
      const title =
        label === "1-2"
          ? a.encoder_variants || "Count depends on the variant"
          : label === "—"
            ? "Not stated"
            : a.encoder_detail || undefined;
      return { node: label, title };
    }
    case "ip_rating":
      return {
        node: textOrDash(a.ip_rating),
        title: a.ip_note || (a.ip_rating ? a.ip_rating_source || a.ip_rating : "Not stated"),
      };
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
  const tableRef = useRef<HTMLTableElement>(null);
  useLayoutEffect(() => {
    const table = tableRef.current;
    if (!table) return;
    const sync = () => {
      const vendor = table.querySelector("th.pin-vendor");
      if (vendor instanceof HTMLElement) table.style.setProperty("--pin-vendor", `${vendor.offsetWidth}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(table);
    return () => observer.disconnect();
  }, [rows]);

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
        <table ref={tableRef}>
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
                      <td key={col.key} className={colClass(col)} title={shown.title}>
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
              <h3>{row.model}</h3>
              <p className="card-vendor" title={row.vendor}>
                {vendorShort(row.vendor)}
              </p>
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
                  <dd>{fmtRatioNumber(row.gear_ratio)}</dd>
                </div>
                <div>
                  <dt>Encoders</dt>
                  <dd>{encoderLabel(row)}</dd>
                </div>
                <div>
                  <dt title="Rated speed in rpm; values marked ᵐ are max/no-load speed because rated isn't stated">Rated rpm</dt>
                  <dd title={shownSpeed(row).title}>{shownSpeed(row).text}</dd>
                </div>
                <div>
                  <dt title="Rated voltage. Full range in the detail pane.">V</dt>
                  <dd title={row.voltage_V}>{textOrDash(nominalVoltage(row.voltage_V))}</dd>
                </div>
                <div>
                  <dt>Price</dt>
                  <dd>{fmtUsd(row.approx_price_USD)}</dd>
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
