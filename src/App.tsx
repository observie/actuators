import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Detail } from "./Detail";
import { Filters } from "./Filters";
import { Methodology } from "./Methodology";
import { Table } from "./Table";
import {
  type SortState,
  actuators,
  catalogDate,
  catalogStats,
  emptyFilters,
  idOf,
  matches,
  sortRows,
  toggleSort,
} from "./model";

function isMethodologyPage(): boolean {
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  return path === "/methodology";
}

export function App() {
  const methodology = isMethodologyPage();
  const [filters, setFilters] = useState(emptyFilters);
  const [sort, setSort] = useState<SortState>({ key: "peak_torque_Nm", dir: "desc" });
  const [selected, setSelected] = useState<string | null>(null);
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

  useEffect(() => {
    document.body.classList.toggle("catalog-view", !methodology);
    return () => document.body.classList.remove("catalog-view");
  }, [methodology]);

  return (
    <>
      {methodology ? null : (
        <a className="skip" href="#catalog">
          Skip to catalog
        </a>
      )}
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
              {methodology ? <a href="/">Catalog</a> : <a href="/methodology">Methodology</a>}
            </p>
          </div>
        </div>
        {methodology ? null : (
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
        )}
      </header>
      <main className={selectedRow && !methodology ? "wrap page detail-open" : "wrap page"}>
        {methodology ? (
          <Methodology updated={date.label} />
        ) : (
          <>
        <Filters
          filters={filters}
          shown={filtered.length}
          total={actuators.length}
          unpricedHidden={unpricedHidden}
          onChange={setFilters}
          searchRef={searchRef}
        />
        <Table
          rows={filtered}
          sort={sort}
          selected={selected}
          onSort={(key) => setSort((current) => toggleSort(current, key))}
          onSortState={setSort}
          onSelect={setSelected}
        />
          </>
        )}
        <footer className="site-footer">
          <p>
            Comments or corrections? Reach out on X:{" "}
            <a href="https://x.com/observie" target="_blank" rel="noreferrer noopener">
              @observie
            </a>
          </p>
        </footer>
      </main>
      {!methodology && selectedRow && <Detail actuator={selectedRow} onClose={closeDetail} />}
    </>
  );
}
