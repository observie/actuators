// Catalog source of truth: data/actuators.json
// Imported as text so the row type stays wide and a catalog edit does not
// require a code change.
import rawText from "../data/actuators.json?raw";

export interface Actuator {
  vendor: string;
  model: string;
  vendor_country: string;
  gear_type: string;
  gear_ratio: number;
  rated_torque_Nm: number | null;
  peak_torque_Nm: number;
  rated_speed_rpm: string;
  max_speed_rpm: string;
  voltage_V: string;
  rated_current_A: string;
  peak_current_A: string;
  mass_g: number;
  outer_diameter_mm: number | null;
  length_mm: number | null;
  torque_density_Nm_per_kg: number | null;
  encoder: string;
  comms: string;
  driver_integrated: string;
  hollow_shaft: string;
  approx_price_USD: number | null;
  price_source: string;
  typical_use: string;
  notable_robots_using_it: string;
  product_url: string;
  datasheet_url: string;
  last_verified: string;
  notes: string;
  qdd_class: string;
  gear_type_basis: string;
  current_basis: string;
  spec_source: string;
}

export const actuators: Actuator[] = JSON.parse(rawText) as Actuator[];

export const COLUMNS = Object.keys(actuators[0] ?? {}) as (keyof Actuator)[];

export function idOf(a: Actuator): string {
  return `${a.vendor}:::${a.model}`;
}

export type SpecKind = "vendor" | "reseller";

export function specKind(a: Actuator): SpecKind {
  return a.spec_source.trim().toLowerCase().startsWith("vendor") ? "vendor" : "reseller";
}

export const COMMS = ["CAN", "CAN-FD", "EtherCAT", "RS485"] as const;
export type CommsTag = (typeof COMMS)[number];

/** CAN-FD is not also tagged as CAN unless CAN appears as its own token. */
export function commsTags(comms: string): CommsTag[] {
  const u = (comms || "").toUpperCase();
  const tags: CommsTag[] = [];
  if (u.includes("ETHERCAT")) tags.push("EtherCAT");
  if (/RS-?485/.test(u)) tags.push("RS485");
  if (/CAN-?FD/.test(u)) tags.push("CAN-FD");
  if (/CAN(?!-?FD)/.test(u)) tags.push("CAN");
  return tags;
}

export type GearKey = "planetary" | "cycloidal" | "unstated";

export function gearKey(a: Actuator): GearKey {
  if (a.gear_type === "planetary" || a.gear_type === "cycloidal") return a.gear_type;
  return "unstated";
}

export type Tri = "y" | "n" | "unstated";

export function triKey(v: string): Tri {
  if (v === "y" || v === "n") return v;
  return "unstated";
}

export type ClassKey = "qdd" | "low" | "border";

export function classKey(a: Actuator): ClassKey {
  if (a.qdd_class.toLowerCase().includes("border")) return "border";
  if (a.qdd_class.startsWith("QDD")) return "qdd";
  return "low";
}

export function classLabel(a: Actuator): string {
  const k = classKey(a);
  if (k === "qdd") return "QDD";
  if (k === "border") return "Borderline";
  return "Low-ratio";
}

export const LEGGED = {
  massMinKg: 0.2,
  massMaxKg: 1.5,
  torqueMin: 5,
  torqueMax: 150,
} as const;

export function inLeggedRange(a: Actuator): boolean {
  const kg = a.mass_g / 1000;
  return (
    kg >= LEGGED.massMinKg &&
    kg <= LEGGED.massMaxKg &&
    a.peak_torque_Nm >= LEGGED.torqueMin &&
    a.peak_torque_Nm <= LEGGED.torqueMax
  );
}

export const vendors: string[] = [...new Set(actuators.map((a) => a.vendor))].sort((a, b) =>
  a.localeCompare(b, "en", { sensitivity: "base" }),
);

const PALETTE = [
  "#1d4e89",
  "#c2410c",
  "#0f766e",
  "#6d28d9",
  "#a16207",
  "#be123c",
  "#3f6212",
  "#0369a1",
  "#9a3412",
  "#4338ca",
  "#0e7490",
  "#b45309",
  "#166534",
  "#9f1239",
  "#1e3a8a",
  "#4d7c0f",
  "#7f1d1d",
  "#155e75",
  "#854d0e",
  "#5b21b6",
  "#115e59",
  "#c2410c",
];

const colorByVendor = new Map(vendors.map((v, i) => [v, PALETTE[i % PALETTE.length]]));

export function vendorColor(vendor: string): string {
  return colorByVendor.get(vendor) ?? "#5c564c";
}

export function catalogDate(rows: Actuator[]): { label: string; iso: string } {
  const dates = [...new Set(rows.map((r) => r.last_verified).filter(Boolean))].sort();
  const fmt = (iso: string) => {
    const [y, m, d] = iso.split("-").map(Number);
    const months = [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ];
    if (!y || !m || !d || m < 1 || m > 12) return iso;
    return `${d} ${months[m - 1]} ${y}`;
  };
  if (!dates.length) return { label: "unknown", iso: "" };
  if (dates.length === 1) return { label: fmt(dates[0]), iso: dates[0] };
  return { label: `${fmt(dates[0])} – ${fmt(dates[dates.length - 1])}`, iso: dates[dates.length - 1] };
}

export const catalogStats = {
  models: actuators.length,
  vendors: vendors.length,
  vendorSourced: actuators.filter((a) => specKind(a) === "vendor").length,
  resellerSourced: actuators.filter((a) => specKind(a) === "reseller").length,
};

export interface FilterState {
  query: string;
  vendors: string[];
  gears: GearKey[];
  comms: CommsTag[];
  source: "all" | SpecKind;
  klass: "all" | ClassKey;
  torqueMin: string;
  torqueMax: string;
  massMax: string;
  priceMax: string;
  driver: "all" | Tri;
  hollow: "all" | Tri;
}

export function emptyFilters(): FilterState {
  return {
    query: "",
    vendors: [],
    gears: [],
    comms: [],
    source: "all",
    klass: "all",
    torqueMin: "",
    torqueMax: "",
    massMax: "",
    priceMax: "",
    driver: "all",
    hollow: "all",
  };
}

export function filtersActive(f: FilterState): boolean {
  const e = emptyFilters();
  return (Object.keys(e) as (keyof FilterState)[]).some((k) => {
    const a = f[k];
    const b = e[k];
    if (Array.isArray(a) && Array.isArray(b)) return a.length !== 0;
    return a !== b;
  });
}

function numOrNull(s: string): number | null {
  const t = s.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

const haystacks = new Map<string, string>();

function haystack(a: Actuator): string {
  const id = idOf(a);
  const cached = haystacks.get(id);
  if (cached) return cached;
  const text = [
    a.vendor,
    a.model,
    a.vendor_country,
    a.gear_type,
    a.qdd_class,
    a.comms,
    a.encoder,
    a.notes,
    a.typical_use,
    a.notable_robots_using_it,
    a.spec_source,
    a.voltage_V,
    a.current_basis,
    a.gear_type_basis,
    a.price_source,
  ]
    .join("\n")
    .toLowerCase();
  haystacks.set(id, text);
  return text;
}

export function matches(a: Actuator, f: FilterState): boolean {
  const tokens = f.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (tokens.length) {
    const hay = haystack(a);
    if (tokens.some((t) => !hay.includes(t))) return false;
  }
  if (f.vendors.length && !f.vendors.includes(a.vendor)) return false;
  if (f.gears.length && !f.gears.includes(gearKey(a))) return false;
  if (f.comms.length) {
    const tags = commsTags(a.comms);
    if (!f.comms.some((c) => tags.includes(c))) return false;
  }
  if (f.source !== "all" && specKind(a) !== f.source) return false;
  if (f.klass !== "all" && classKey(a) !== f.klass) return false;
  const tMin = numOrNull(f.torqueMin);
  const tMax = numOrNull(f.torqueMax);
  if (tMin != null && a.peak_torque_Nm < tMin) return false;
  if (tMax != null && a.peak_torque_Nm > tMax) return false;
  const massMax = numOrNull(f.massMax);
  if (massMax != null && a.mass_g / 1000 > massMax) return false;
  const priceMax = numOrNull(f.priceMax);
  if (priceMax != null && (a.approx_price_USD == null || a.approx_price_USD > priceMax)) return false;
  if (f.driver !== "all" && triKey(a.driver_integrated) !== f.driver) return false;
  if (f.hollow !== "all" && triKey(a.hollow_shaft) !== f.hollow) return false;
  return true;
}

export type SortKey =
  | "spec"
  | "vendor"
  | "model"
  | "gear_type"
  | "gear_ratio"
  | "qdd_class"
  | "peak_torque_Nm"
  | "rated_torque_Nm"
  | "mass_g"
  | "torque_density_Nm_per_kg"
  | "max_speed_rpm"
  | "voltage_V"
  | "comms"
  | "driver_integrated"
  | "hollow_shaft"
  | "approx_price_USD";

export interface SortState {
  key: SortKey;
  dir: "asc" | "desc";
}

const NUMERIC_SORT = new Set<SortKey>([
  "gear_ratio",
  "peak_torque_Nm",
  "rated_torque_Nm",
  "mass_g",
  "torque_density_Nm_per_kg",
  "max_speed_rpm",
  "approx_price_USD",
]);

export function toggleSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) return { key, dir: current.dir === "asc" ? "desc" : "asc" };
  return { key, dir: NUMERIC_SORT.has(key) ? "desc" : "asc" };
}

function leadingNumber(s: string): number | null {
  const m = /^\s*(-?\d+(?:\.\d+)?)/.exec(s || "");
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

function sortValue(a: Actuator, key: SortKey): string | number | null {
  switch (key) {
    case "spec":
      return specKind(a);
    case "vendor":
      return a.vendor;
    case "model":
      return a.model;
    case "gear_type":
      return a.gear_type;
    case "gear_ratio":
      return a.gear_ratio;
    case "qdd_class":
      return classLabel(a);
    case "peak_torque_Nm":
      return a.peak_torque_Nm;
    case "rated_torque_Nm":
      return a.rated_torque_Nm;
    case "mass_g":
      return a.mass_g;
    case "torque_density_Nm_per_kg":
      return a.torque_density_Nm_per_kg;
    case "max_speed_rpm":
      return leadingNumber(a.max_speed_rpm);
    case "voltage_V":
      return a.voltage_V;
    case "comms":
      return a.comms;
    case "driver_integrated":
      return a.driver_integrated;
    case "hollow_shaft":
      return a.hollow_shaft;
    case "approx_price_USD":
      return a.approx_price_USD;
  }
}

export function sortRows(rows: Actuator[], sort: SortState): Actuator[] {
  const sign = sort.dir === "asc" ? 1 : -1;
  return [...rows].sort((a, b) => {
    const va = sortValue(a, sort.key);
    const vb = sortValue(b, sort.key);
    const aNil = va == null || va === "";
    const bNil = vb == null || vb === "";
    if (aNil && bNil) return a.vendor.localeCompare(b.vendor) || a.model.localeCompare(b.model);
    if (aNil) return 1;
    if (bNil) return -1;
    if (typeof va === "number" && typeof vb === "number") {
      if (va !== vb) return (va - vb) * sign;
    } else {
      const c = String(va).localeCompare(String(vb), "en", { numeric: true, sensitivity: "base" });
      if (c) return c * sign;
    }
    return a.vendor.localeCompare(b.vendor) || a.model.localeCompare(b.model);
  });
}

export function fmtNum(n: number | null | undefined, digits = 2): string {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toLocaleString("en-US", { maximumFractionDigits: digits });
}

export function fmtKg(g: number | null | undefined): string {
  if (g == null) return "—";
  return fmtNum(g / 1000, 3);
}

export function fmtUsd(n: number | null | undefined): string {
  if (n == null) return "—";
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function fmtRatio(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  const s = Number.isInteger(n) ? String(n) : fmtNum(n, 3);
  return `${s}:1`;
}

export function ynCompact(v: string): string {
  if (v === "y") return "Yes";
  if (v === "n") return "No";
  return "—";
}

export function ynLong(v: string, yes: string, no: string): string {
  if (v === "y") return yes;
  if (v === "n") return no;
  return "Not stated";
}

export function textOrDash(v: string | null | undefined): string {
  const t = (v ?? "").trim();
  return t || "—";
}

export function safeHttpUrl(raw: string): string | null {
  const t = (raw || "").trim();
  if (!t) return null;
  try {
    const u = new URL(t);
    if (u.protocol !== "https:" && u.protocol !== "http:") return null;
    return u.href;
  } catch {
    return null;
  }
}

export function countWhere(rows: Actuator[], pred: (a: Actuator) => boolean): number {
  let n = 0;
  for (const a of rows) if (pred(a)) n += 1;
  return n;
}

export const vendorModelCounts: Record<string, number> = {};
for (const a of actuators) vendorModelCounts[a.vendor] = (vendorModelCounts[a.vendor] ?? 0) + 1;
