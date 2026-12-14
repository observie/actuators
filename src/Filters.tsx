import { useEffect, useId, useRef, useState } from "react";
import type { RefObject } from "react";
import {
  COMMS,
  type CommsTag,
  type FilterState,
  type GearKey,
  emptyFilters,
  filtersActive,
  vendorModelCounts,
  vendors,
} from "./model";

type Props = {
  filters: FilterState;
  shown: number;
  total: number;
  unpricedHidden: number;
  onChange: (next: FilterState) => void;
  onDownload: () => void;
  searchRef: RefObject<HTMLInputElement | null>;
};

const GEARS: { id: GearKey; label: string }[] = [
  { id: "planetary", label: "Planetary" },
  { id: "cycloidal", label: "Cycloidal" },
  { id: "unstated", label: "Unstated" },
];

export function Filters({ filters, shown, total, unpricedHidden, onChange, onDownload, searchRef }: Props) {
  const vendorMenuId = useId();
  const [vendorOpen, setVendorOpen] = useState(false);
  const vendorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!vendorOpen) return;
    function onDoc(event: MouseEvent) {
      if (!vendorRef.current?.contains(event.target as Node)) setVendorOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setVendorOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [vendorOpen]);

  function patch(partial: Partial<FilterState>) {
    onChange({ ...filters, ...partial });
  }

  function toggleVendor(vendor: string) {
    const current = filters.vendors.length === 0 ? [...vendors] : filters.vendors;
    const next = current.includes(vendor) ? current.filter((item) => item !== vendor) : [...current, vendor];
    patch({ vendors: next.length === vendors.length ? [] : next });
  }

  function toggleGear(gear: GearKey) {
    const has = filters.gears.includes(gear);
    patch({ gears: has ? filters.gears.filter((item) => item !== gear) : [...filters.gears, gear] });
  }

  function toggleComms(tag: CommsTag) {
    const has = filters.comms.includes(tag);
    patch({ comms: has ? filters.comms.filter((item) => item !== tag) : [...filters.comms, tag] });
  }

  const vendorLabel =
    filters.vendors.length === 0
      ? "All vendors"
      : filters.vendors.length === 1
        ? filters.vendors[0]
        : `${filters.vendors.length} vendors`;

  const active = filtersActive(filters);

  return (
    <form
      className="filters"
      onSubmit={(event) => event.preventDefault()}
      aria-label="Filter actuators"
    >
      <div className="filter-row">
        <label className="field search">
          <span>Search</span>
          <input
            ref={searchRef}
            type="search"
            placeholder="Model, vendor, notes…"
            value={filters.query}
            autoComplete="off"
            data-testid="search"
            onChange={(event) => patch({ query: event.target.value })}
          />
        </label>
        <div className="field vendor-field" ref={vendorRef}>
          <span id={`${vendorMenuId}-label`}>Vendor</span>
          <button
            type="button"
            className="menu-btn"
            aria-haspopup="listbox"
            aria-expanded={vendorOpen}
            aria-labelledby={`${vendorMenuId}-label`}
            onClick={() => setVendorOpen((open) => !open)}
          >
            {vendorLabel}
          </button>
          {vendorOpen && (
            <div className="menu-panel" role="listbox" aria-multiselectable="true" aria-label="Vendors">
              <button type="button" className="menu-clear" onClick={() => patch({ vendors: [] })}>
                All vendors
              </button>
              {vendors.map((vendor) => {
                const checked = filters.vendors.length === 0 || filters.vendors.includes(vendor);
                return (
                  <label key={vendor} className="menu-option">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleVendor(vendor)}
                    />
                    <span>{vendor}</span>
                    <span className="menu-count">{vendorModelCounts[vendor]}</span>
                  </label>
                );
              })}
            </div>
          )}
        </div>
        <label className="field">
          <span>Spec source</span>
          <select
            value={filters.source}
            data-testid="source"
            onChange={(event) => patch({ source: event.target.value as FilterState["source"] })}
          >
            <option value="all">Any source</option>
            <option value="vendor">Vendor</option>
            <option value="reseller">Reseller, unverified</option>
          </select>
        </label>
        <label className="field">
          <span>Ratio class</span>
          <select
            value={filters.klass}
            onChange={(event) => patch({ klass: event.target.value as FilterState["klass"] })}
          >
            <option value="all">Any class</option>
            <option value="qdd">QDD (≤12:1)</option>
            <option value="low">Low-ratio (13–40:1)</option>
            <option value="border">Borderline (40–50:1)</option>
          </select>
        </label>
      </div>

      <div className="filter-row">
        <fieldset className="chipset">
          <legend>Comms</legend>
          <div className="chips">
            {COMMS.map((tag) => (
              <button
                key={tag}
                type="button"
                className="chip"
                aria-pressed={filters.comms.includes(tag)}
                data-testid={`comms-${tag}`}
                onClick={() => toggleComms(tag)}
              >
                {tag}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="chipset">
          <legend>Gear</legend>
          <div className="chips">
            {GEARS.map((gear) => (
              <button
                key={gear.id}
                type="button"
                className="chip"
                aria-pressed={filters.gears.includes(gear.id)}
                onClick={() => toggleGear(gear.id)}
              >
                {gear.label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="filter-row">
        <fieldset className="range">
          <legend>Peak torque (N·m)</legend>
          <div className="range-inputs">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="min"
              aria-label="Minimum peak torque"
              value={filters.torqueMin}
              data-testid="torque-min"
              onChange={(event) => patch({ torqueMin: event.target.value })}
            />
            <span aria-hidden="true">to</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="max"
              aria-label="Maximum peak torque"
              value={filters.torqueMax}
              data-testid="torque-max"
              onChange={(event) => patch({ torqueMax: event.target.value })}
            />
          </div>
        </fieldset>
        <label className="field narrow">
          <span>Max mass (kg)</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="no max"
            value={filters.massMax}
            data-testid="mass-max"
            onChange={(event) => patch({ massMax: event.target.value })}
          />
        </label>
        <label className="field narrow">
          <span>Max price (USD)</span>
          <input
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            placeholder="no max"
            value={filters.priceMax}
            data-testid="price-max"
            onChange={(event) => patch({ priceMax: event.target.value })}
          />
        </label>
        <label className="field">
          <span>Integrated driver</span>
          <select
            value={filters.driver}
            data-testid="driver"
            onChange={(event) => patch({ driver: event.target.value as FilterState["driver"] })}
          >
            <option value="all">Any</option>
            <option value="y">Yes</option>
            <option value="n">No</option>
            <option value="unstated">Unstated</option>
          </select>
        </label>
        <label className="field">
          <span>Hollow shaft</span>
          <select
            value={filters.hollow}
            data-testid="hollow"
            onChange={(event) => patch({ hollow: event.target.value as FilterState["hollow"] })}
          >
            <option value="all">Any</option>
            <option value="y">Yes</option>
            <option value="n">No</option>
            <option value="unstated">Unstated</option>
          </select>
        </label>
      </div>

      <div className="filter-status">
        <p data-testid="result-count" aria-live="polite">
          Showing <strong>{shown}</strong> of {total}
          {unpricedHidden > 0
            ? `. ${unpricedHidden} ${unpricedHidden === 1 ? "model has" : "models have"} no public price and ${unpricedHidden === 1 ? "is" : "are"} hidden by the price cap.`
            : ""}
        </p>
        <div className="status-actions">
          <button type="button" className="btn secondary" disabled={!active} onClick={() => onChange(emptyFilters())}>
            Reset
          </button>
          <button type="button" className="btn" data-testid="download" onClick={onDownload}>
            Download CSV
          </button>
        </div>
      </div>
    </form>
  );
}
