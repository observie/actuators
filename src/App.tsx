import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chart } from "./Chart";
import { Detail } from "./Detail";
import { Filters } from "./Filters";
import { Methodology } from "./Methodology";
import { Table } from "./Table";
import { downloadCsv } from "./csv";
import {
  type SortState,
  actuators,
  catalogDate,
  catalogStats,
  emptyFilters,
  idOf,
  inLeggedRange,
  matches,
  sortRows,
  toggleSort,
} from "./model";

export function App() {
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState<SortState>({ key: "peak_torque_Nm", dir: "desc" });
  const [selected, setSelected] = useState<string | null>(null);
  const [logScale, setLogScale] = useState(false);
  const [leggedZoom, setLeggedZoom] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const date = catalogDate(actuators);
  const closeDetail = useCallback(() => setSelected(null), []);

  const filtered = useMemo(
    () => sortRows(actuators.filter((row) => matches(row, filters)), sort),
    [filters, sort],
  );

  const selectedRow = selected ? (actuators.find((row) => idOf(row) === selected) ?? null) : null;

  useEffect(() => {
    if (selected && !filtered.some((row) => idOf(row) === selected)) setSelected(null);
  }, [filtered, selected]);

  useEffect(() => {
    document.body.classList.toggle("detail-open", selectedRow != null);
    return () => document.body.classList.remove("detail-open");
  }, [selectedRow]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const unpricedHidden = useMemo(() => {
    if (!filters.priceMax.trim()) return 0;
    const open = { ...filters, priceMax: "" };
    return actuators.filter((row) => matches(row, open) && row.approx_price_USD == null).length;
  }, [filters]);

  function select(id: string, source: "chart" | "table") {
    const row = actuators.find((item) => idOf(item) === id);
    if (source === "table" && row && leggedZoom && !inLeggedRange(row)) setLeggedZoom(false);
    setSelected(id);
    if (source === "chart") {
      requestAnimationFrame(() => {
        const nodes = document.querySelectorAll(`[data-row="${CSS.escape(id)}"]`);
        for (const node of nodes) {
          if (node instanceof HTMLElement && node.offsetParent !== null) {
            node.scrollIntoView({ block: "nearest" });
            break;
          }
        }
      });
    }
  }

  function onDownload() {
    downloadCsv(actuators, date.iso);
  }

  return (
    <>
      <a className="skip" href="#catalog">
        Skip to catalog
      </a>
      <header className="site-header">
        <div className="wrap header-grid">
          <div>
            <p className="kicker">Legged robots · quasi-direct drive</p>
            <h1>QDD Actuator Map</h1>
            <p className="deck">
              Commercially available quasi-direct-drive joint actuators for quadrupeds and humanoids, compared from
              published specs.
            </p>
          </div>
          <div className="header-meta">
            <p>
              Last updated <time dateTime={date.iso}>{date.label}</time>
            </p>
            <p>
              <a href="#methodology">Methodology</a>
            </p>
          </div>
        </div>
        <div className="wrap stats">
          <span>
            <strong>{catalogStats.models}</strong> models
          </span>
          <span>
            <strong>{catalogStats.vendors}</strong> vendors
          </span>
          <span>
            <strong>{catalogStats.vendorSourced}</strong> vendor-sourced
          </span>
          <span>
            <strong>{catalogStats.resellerSourced}</strong> reseller-sourced
          </span>
        </div>
      </header>
      <main className={selectedRow ? "wrap page detail-open" : "wrap page"}>
        <Chart
          rows={filtered}
          selected={selected}
          logScale={logScale}
          leggedZoom={leggedZoom}
          onLogScale={setLogScale}
          onLeggedZoom={setLeggedZoom}
          onSelect={(id) => select(id, "chart")}
          onVendor={(vendor) =>
            setFilters((current) => ({
              ...current,
              vendors: current.vendors.length === 1 && current.vendors[0] === vendor ? [] : [vendor],
            }))
          }
          activeVendors={filters.vendors}
        />
        <Filters
          filters={filters}
          shown={filtered.length}
          total={actuators.length}
          unpricedHidden={unpricedHidden}
          onChange={setFilters}
          onDownload={onDownload}
          searchRef={searchRef}
        />
        <Table
          rows={filtered}
          sort={sort}
          selected={selected}
          onSort={(key) => setSort((current) => toggleSort(current, key))}
          onSortState={setSort}
          onSelect={(id) => select(id, "table")}
        />
        <Methodology updated={date.label} />
        <footer className="site-footer">
          <p>
            Last updated <time dateTime={date.iso}>{date.label}</time>. The CSV download is the full catalog.
          </p>
          <p>Suggest a correction. Corrections and missing commercial models are welcome. No contact address is published here yet.</p>
        </footer>
      </main>
      {selectedRow && <Detail actuator={selectedRow} onClose={closeDetail} />}
    </>
  );
}
