import { useState } from "react";
import type { RefObject } from "react";
import {
  COMMS,
  type CommsTag,
  type EncoderCount,
  type FilterState,
  type GearKey,
  type VoltageBucket,
  VOLTAGE_BUCKETS,
  activeFilterCount,
  emptyFilters,
  filtersActive,
  HQ_COUNTRIES,
  MADE_IN_COUNTRIES,
  vendorModelCounts,
  vendors,
} from "./model";

type Props = {
  filters: FilterState;
  shown: number;
  total: number;
  unpricedHidden: number;
  onChange: (next: FilterState) => void;
  searchRef: RefObject<HTMLInputElement | null>;
};

const GEARS: { id: GearKey; label: string }[] = [
  { id: "planetary", label: "Planetary" },
  { id: "cycloidal", label: "Cycloidal" },
  { id: "unstated", label: "Unstated" },
];

const ENCODER_OPTIONS: { id: EncoderCount; label: string }[] = [
  { id: 1, label: "1" },
  { id: 2, label: "2" },
  { id: "varies", label: "Varies" },
  { id: "unknown", label: "Not stated" },
];

const VOLTAGE_LABELS: Record<VoltageBucket, string> = {
  "24": "24 V",
  "36": "36 V",
  "48": "48 V",
  other: "Other",
  unstated: "Unstated",
};

export function Filters({ filters, shown, total, unpricedHidden, onChange, searchRef }: Props) {
  function patch(partial: Partial<FilterState>) {
    onChange({ ...filters, ...partial });
  }

  function toggleVendor(vendor: string) {
    const current = filters.vendors === null ? [...vendors] : filters.vendors;
    const next = current.includes(vendor) ? current.filter((item) => item !== vendor) : [...current, vendor];
    patch({ vendors: next.length === vendors.length ? null : next });
  }

  function toggleGear(gear: GearKey) {
    const has = filters.gears.includes(gear);
    patch({ gears: has ? filters.gears.filter((item) => item !== gear) : [...filters.gears, gear] });
  }

  function toggleComms(tag: CommsTag) {
    const has = filters.comms.includes(tag);
    patch({ comms: has ? filters.comms.filter((item) => item !== tag) : [...filters.comms, tag] });
  }

  function toggleEncoder(id: EncoderCount) {
    const has = filters.encoders.includes(id);
    patch({ encoders: has ? filters.encoders.filter((item) => item !== id) : [...filters.encoders, id] });
  }

  function toggleMadeIn(country: string) {
    const has = filters.madeIn.includes(country);
    patch({ madeIn: has ? filters.madeIn.filter((item) => item !== country) : [...filters.madeIn, country] });
  }

  function toggleHq(country: string) {
    const has = filters.hqCountries.includes(country);
    patch({
      hqCountries: has ? filters.hqCountries.filter((item) => item !== country) : [...filters.hqCountries, country],
    });
  }

  function toggleVoltage(bucket: VoltageBucket) {
    const has = filters.voltages.includes(bucket);
    patch({ voltages: has ? filters.voltages.filter((item) => item !== bucket) : [...filters.voltages, bucket] });
  }

  const active = filtersActive(filters);
  const activeCount = activeFilterCount(filters);
  const [open, setOpen] = useState(true);

  return (
    <div className="filters">
      <button
        type="button"
        className="filter-toggle"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span>{open ? "Hide filters ▲" : `Show filters${activeCount ? ` (${activeCount} active)` : ""} ▼`}</span>
        <span className="summary-count">
          {shown} of {total}
        </span>
      </button>
    {open ? (
    <form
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

      <fieldset className="chipset vendor-set">
        <legend>
          Vendors
          <span className="legend-actions">
            <button type="button" className="text-link" onClick={() => patch({ vendors: null })}>
              All
            </button>
            <button type="button" className="text-link" onClick={() => patch({ vendors: [] })}>
              Clear
            </button>
          </span>
        </legend>
        <div className="chips" role="group" aria-label="Vendors">
          {vendors.map((vendor) => {
            const on = filters.vendors === null || filters.vendors.includes(vendor);
            return (
              <button
                key={vendor}
                type="button"
                className="chip vendor-chip"
                aria-pressed={on}
                data-testid={`vendor-${vendor}`}
                onClick={() => toggleVendor(vendor)}
              >
                {vendor}
                <span className="chip-count">{vendorModelCounts[vendor]}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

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
        <fieldset className="chipset" title="Country of manufacture. Unknown means no vendor, factory, or reseller statement was found for that model.">
          <legend>Made in</legend>
          <div className="chips">
            {MADE_IN_COUNTRIES.map((country) => (
              <button
                key={country}
                type="button"
                className="chip"
                aria-pressed={filters.madeIn.includes(country)}
                data-testid={`made-in-${country}`}
                onClick={() => toggleMadeIn(country)}
              >
                {country}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset className="chipset" title="Brand headquarters country.">
          <legend>HQ</legend>
          <div className="chips">
            {HQ_COUNTRIES.map((country) => (
              <button
                key={country}
                type="button"
                className="chip"
                aria-pressed={filters.hqCountries.includes(country)}
                data-testid={`hq-${country}`}
                onClick={() => toggleHq(country)}
              >
                {country}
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
        <fieldset
          className="chipset"
          title="1 is a single encoder. 2 is dual (motor and output). Varies means the count is 1-2 depending on the variant. Not stated means the source did not give a count. Leave all off to allow any."
        >
          <legend>Encoders</legend>
          <div className="chips">
            {ENCODER_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className="chip"
                aria-pressed={filters.encoders.includes(option.id)}
                data-testid={`encoder-${option.id}`}
                onClick={() => toggleEncoder(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </fieldset>
        <fieldset
          className="chipset"
          title="A row matches when that voltage is inside its stated supply window. 24/48 matches 24 V and 48 V. A dash range such as 10-44 matches every common bus inside it. Other is a stated voltage outside 24, 36, and 48 V."
        >
          <legend>Voltage</legend>
          <div className="chips">
            {VOLTAGE_BUCKETS.map((bucket) => (
              <button
                key={bucket}
                type="button"
                className="chip"
                aria-pressed={filters.voltages.includes(bucket)}
                data-testid={`voltage-${bucket}`}
                onClick={() => toggleVoltage(bucket)}
              >
                {VOLTAGE_LABELS[bucket]}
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
        <fieldset className="range" title="Peak torque (N·m) divided by the listed single-unit price in USD from the vendor or reseller page. Excludes shipping, tax, and volume discounts. Blank where peak torque or price isn't published.">
          <legend>N·m/$</legend>
          <div className="range-inputs">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="min"
              aria-label="Minimum peak torque per dollar"
              value={filters.nmPerDollarMin}
              data-testid="nm-per-dollar-min"
              onChange={(event) => patch({ nmPerDollarMin: event.target.value })}
            />
            <span aria-hidden="true">to</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="max"
              aria-label="Maximum peak torque per dollar"
              value={filters.nmPerDollarMax}
              data-testid="nm-per-dollar-max"
              onChange={(event) => patch({ nmPerDollarMax: event.target.value })}
            />
          </div>
        </fieldset>
        <fieldset className="range">
          <legend>Rated rpm</legend>
          <div className="range-inputs">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="min"
              aria-label="Minimum rated speed"
              value={filters.ratedRpmMin}
              data-testid="rated-rpm-min"
              onChange={(event) => patch({ ratedRpmMin: event.target.value })}
            />
            <span aria-hidden="true">to</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="max"
              aria-label="Maximum rated speed"
              value={filters.ratedRpmMax}
              data-testid="rated-rpm-max"
              onChange={(event) => patch({ ratedRpmMax: event.target.value })}
            />
          </div>
        </fieldset>
        <fieldset className="range">
          <legend>Max rpm</legend>
          <div className="range-inputs">
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="min"
              aria-label="Minimum max speed"
              value={filters.maxRpmMin}
              data-testid="max-rpm-min"
              onChange={(event) => patch({ maxRpmMin: event.target.value })}
            />
            <span aria-hidden="true">to</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="max"
              aria-label="Maximum max speed"
              value={filters.maxRpmMax}
              data-testid="max-rpm-max"
              onChange={(event) => patch({ maxRpmMax: event.target.value })}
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
          <span title="Water/dust resistance (IP rating)">IP rating</span>
          <select
            value={filters.ip}
            data-testid="ip"
            onChange={(event) => patch({ ip: event.target.value as FilterState["ip"] })}
          >
            <option value="all">Any</option>
            <option value="any">Any stated IP rating</option>
            <option value="65">IP65+</option>
            <option value="67">IP67+</option>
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
        </div>
      </div>
    </form>
    ) : null}
    </div>
  );
}
