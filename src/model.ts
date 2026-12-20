// Catalog source of truth: data/actuators.json
// Imported as text so the row type stays wide and a catalog edit does not
// require a code change.
import rawText from "../data/actuators.json?raw";
import dimensionsText from "../data/dimensions.json?raw";

export interface Actuator {
  vendor: string;
  model: string;
  vendor_country: string;
  hq_country: string;
  hq_source: string;
  made_in: string | null;
  made_in_basis: string;
  made_in_source: string;
  gear_type: string;
  gear_ratio: number;
  rated_torque_Nm: number | null;
  peak_torque_Nm: number;
  rated_speed_rpm: string;
  max_speed_rpm: string;
  voltage_V: string;
  rated_current_A: string;
  peak_current_A: string;
  mass_g: number | null;
  outer_diameter_mm: number | null;
  length_mm: number | null;
  torque_density_Nm_per_kg: number | null;
  encoder: string;
  encoder_count: number | null;
  encoder_count_source: string;
  encoder_detail: string;
  encoder_variants: string;
  encoder_ip_source_type: string;
  encoder_ip_source_note: string;
  ip_rating: string;
  ip_rating_source: string;
  ip_note: string;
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
  gear_stages: string;
  gear_type_detail: string;
  gear_type_source_url: string;
  gear_type_source_note: string;
  gear_type_source_type: string;
  gear_type_supporting_sources: string;
  gear_ratio_source_url: string;
  current_basis: string;
  spec_source: string;
}

export const actuators: Actuator[] = JSON.parse(rawText) as Actuator[];

export interface Dimension {
  id: string;
  vendor: string;
  model: string;
  diameter_mm: number | null;
  length_mm: number | null;
  shape_note: string | null;
  source_url: string;
  source_type: string;
  note: string;
  doubtful: boolean;
}

export const dimensions: Dimension[] = JSON.parse(dimensionsText) as Dimension[];

const dimensionByModel = new Map<string, Dimension>(
  dimensions.map((row) => [`${row.vendor}|${row.model}`, row]),
);

/** Published housing size, joined on vendor and model. */
export function dimensionsOf(actuator: Actuator): Dimension | undefined {
  return dimensionByModel.get(`${actuator.vendor}|${actuator.model}`);
}

/** Stored precision, without a trailing zero. Table cells use one decimal instead. */
export function fmtDim(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export const COLUMNS = Object.keys(actuators[0] ?? {}) as (keyof Actuator)[];

export function idOf(a: Actuator): string {
  return `${a.vendor}:::${a.model}`;
}

/** Compact table label. Skyentix harmonic models keep the full name in the detail pane. */
export function tableModel(a: Actuator): string {
  if (a.vendor === "Skyentix") {
    const match = /^(H\d+)\b/.exec(a.model);
    if (match) return match[1];
  }
  return a.model;
}

export type SpecKind = "vendor" | "reseller";

export function countryShort(country: string | null | undefined): string {
  if (!country) return "Unknown";
  if (country === "United States") return "USA";
  return country;
}

export function madeInLabel(row: Actuator): string {
  return countryShort(row.made_in);
}

export function originLinks(raw: string | null | undefined): string[] {
  return (raw || "")
    .split(/\s*;\s*/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export const MADE_IN_COUNTRIES: string[] = [...new Set(actuators.map((row) => madeInLabel(row)))].sort((a, b) => {
  if (a === "Unknown") return 1;
  if (b === "Unknown") return -1;
  return a.localeCompare(b, "en");
});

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

/** Interface names only, in the order they appear. Notes, bitrates, and parentheticals are left out. */
export function commsLabel(raw: string): string {
  const text = (raw || "").replace(/\([^)]*\)/g, " ").replace(/CANopen\s+docs\b/gi, " ");
  const found: { name: string; at: number }[] = [];
  const consider = (name: string, re: RegExp) => {
    const match = re.exec(text);
    if (match && match.index >= 0) found.push({ name, at: match.index });
  };
  consider("CAN-FD", /CAN-?FD/i);
  consider("CANopen", /CANopen/i);
  consider("EtherCAT", /EtherCAT/i);
  consider("RS-485", /RS-?485/i);
  consider("UART", /UART/i);
  consider("CAN", /CAN(?!-?FD)/i);
  found.sort((a, b) => a.at - b.at);
  return found.map((item) => item.name).join(", ");
}

export type GearKey = string;

export function gearKey(a: Actuator): GearKey {
  const type = (a.gear_type || "").trim().toLowerCase();
  return type || "unstated";
}

export function gearTypeLabel(key: string): string {
  if (key === "unstated") return "Unstated";
  return key.charAt(0).toUpperCase() + key.slice(1);
}

const TYPE_FIRST = ["planetary", "cycloidal", "harmonic"];

export const GEAR_TYPES: GearKey[] = (() => {
  const found = new Set(actuators.map((row) => gearKey(row)));
  const first = TYPE_FIRST.filter((key) => found.has(key) || key === "harmonic");
  const rest = [...found].filter((key) => key !== "unstated" && !TYPE_FIRST.includes(key)).sort();
  return [...first, ...rest, ...(found.has("unstated") ? ["unstated"] : [])];
})();

export type Tri = "y" | "n" | "unstated";

export function triKey(v: string): Tri {
  if (v === "y" || v === "n") return v;
  return "unstated";
}

export type ClassKey = "qdd" | "low" | "border" | "harmonic";

export function classKey(a: Actuator): ClassKey {
  const text = a.qdd_class.toLowerCase();
  if (text.includes("harmonic")) return "harmonic";
  if (text.includes("border")) return "border";
  if (a.qdd_class.startsWith("QDD")) return "qdd";
  return "low";
}

export function classLabel(a: Actuator): string {
  const k = classKey(a);
  if (k === "qdd") return "QDD";
  if (k === "border") return "Borderline";
  if (k === "harmonic") return "Harmonic";
  return "Low-ratio";
}

export const vendors: string[] = [...new Set(actuators.map((a) => a.vendor))].sort((a, b) =>
  a.localeCompare(b, "en", { sensitivity: "base" }),
);

const VENDOR_SHORT: Record<string, string> = {
  "AgiBot (Zhiyuan)": "AgiBot",
  "CubeMars (T-Motor)": "CubeMars",
  "DAMIAO (DMBots)": "Damiao",
  "DEEP Robotics": "DEEP",
  Daran: "Daran",
  ENCOS: "ENCOS",
  ENVO: "ENVO",
  EYOU: "EYOU",
  "HighTorque Robotics": "HighTorque",
  LKMTech: "LKMTech",
  LUMOS: "LUMOS",
  LinkDynamics: "LinkDynamics",
  MyActuator: "MyActuator",
  PHYBOT: "PHYBOT",
  "RobStride (Lingzu)": "RobStride",
  "RomoDynamics (RoboParty)": "RomoDynamics",
  Steadywin: "Steadywin",
  Unitree: "Unitree",
  Xiaomi: "Xiaomi",
  mjbots: "mjbots",
};

/** One short word for the table. The detail pane keeps the full vendor name. */
export function vendorShort(vendor: string): string {
  const known = VENDOR_SHORT[vendor];
  if (known) return known;
  const word = vendor.trim().split(/\s+/)[0];
  return word || vendor;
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
  const latest = dates[dates.length - 1];
  return { label: fmt(latest), iso: latest };
}

export const catalogStats = {
  models: actuators.length,
  vendors: vendors.length,
};

export type EncoderCount = 1 | 2 | "varies" | "unknown";

/** Uses only a stated count. Text in `encoder` is not treated as a count. */
export function encoderCount(row: Actuator): EncoderCount {
  if (row.encoder_count === 1 || row.encoder_count === 2) return row.encoder_count;
  if ((row.encoder_variants || "").trim()) return "varies";
  return "unknown";
}

export function encoderLabel(row: Actuator): string {
  const count = encoderCount(row);
  if (count === "varies") return "1-2";
  if (count === "unknown") return "—";
  return String(count);
}

function speedFigures(raw: string): number[] {
  const stripped = (raw || "").replace(/\([^)]*\)/g, " ");
  const nums: number[] = [];
  for (const part of stripped.split(/[/;]/)) {
    const match = /(\d+(?:\.\d+)?)/.exec(part);
    if (!match) continue;
    const value = Number(match[1]);
    if (Number.isFinite(value)) nums.push(value);
  }
  return nums;
}

export function fmtOneDecimal(n: number): string {
  const text = n.toFixed(1);
  return text.endsWith(".0") ? text.slice(0, -2) : text;
}

/** One speed cell. Empty source becomes an em dash. Several figures stay slash-separated. */
export function speedCell(raw: string): { text: string; value: number | null; title?: string } {
  const nums = speedFigures(raw);
  if (!nums.length) return { text: "—", value: null };
  const text = nums.map((value) => fmtOneDecimal(value)).join("/");
  const source = (raw || "").trim();
  return { text, value: nums[0], title: source && source !== text ? source : undefined };
}

export function speedInRange(raw: string, min: number | null, max: number | null): boolean {
  if (min == null && max == null) return true;
  const nums = speedFigures(raw);
  if (!nums.length) return false;
  return nums.some((value) => (min == null || value >= min) && (max == null || value <= max));
}

function voltLabel(value: number): string {
  const shown = Math.abs(value - Math.round(value)) < 1e-6 ? String(Math.round(value)) : String(value);
  return `${shown}V`;
}

/** Rated or nominal voltage as one number. A bare range uses its upper value. */
export function nominalVoltage(raw: string): string {
  const text = (raw || "").trim();
  if (!text) return "";
  const lead = /^(\d+(?:\.\d+)?)\s*(?:V)?\s*\(/.exec(text);
  if (lead) return voltLabel(Number(lead[1]));
  if (!text.includes("(")) {
    const range = /^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/.exec(text);
    if (range) return voltLabel(Number(range[2]));
  }
  if (text.includes("/")) {
    const nums = [...text.matchAll(/\d+(?:\.\d+)?/g)].map((match) => Number(match[0])).filter((value) => Number.isFinite(value));
    if (nums.length) return voltLabel(Math.max(...nums));
  }
  const single = /(\d+(?:\.\d+)?)/.exec(text);
  return single ? voltLabel(Number(single[1])) : "";
}

export function nominalVoltageValue(raw: string): number | null {
  const label = nominalVoltage(raw);
  if (!label) return null;
  const value = Number(label.slice(0, -1));
  return Number.isFinite(value) ? value : null;
}

export type IpFilter = "all" | "any" | "65" | "67";

export function ipCode(rating: string): number | null {
  const match = /IP\s*(\d{2})/i.exec(rating || "");
  if (!match) return null;
  const code = Number(match[1]);
  return Number.isFinite(code) ? code : null;
}

export function matchesIp(rating: string, filter: IpFilter): boolean {
  if (filter === "all") return true;
  const code = ipCode(rating);
  if (filter === "any") return code != null;
  if (code == null) return false;
  if (filter === "65") return code >= 65;
  return code >= 67;
}

export const VOLTAGE_BUCKETS = ["24", "36", "48", "other", "unstated"] as const;
export type VoltageBucket = (typeof VOLTAGE_BUCKETS)[number];

const COMMON_VOLTS = [24, 36, 48];

function voltageNumbers(text: string): number[] {
  return [...text.matchAll(/\d+(?:\.\d+)?/g)].map((match) => Number(match[0]));
}

/**
 * Buckets a stated supply. A parenthetical or bare dash range matches every
 * common bus inside that window. "24 / 48" matches 24 and 48 only.
 * A stated voltage outside 24, 36, and 48 V is "other".
 */
export function voltageBuckets(raw: string): VoltageBucket[] {
  const text = (raw || "").trim();
  if (!text) return ["unstated"];
  let covered: number[] = [];
  const paren = /\(([^)]*)\)/.exec(text);
  if (paren) {
    const inside = voltageNumbers(paren[1]);
    if (inside.length >= 2) {
      const lo = Math.min(...inside);
      const hi = Math.max(...inside);
      covered = COMMON_VOLTS.filter((volt) => volt >= lo - 0.05 && volt <= hi + 0.05);
    }
  } else if (/^\d+(?:\.\d+)?\s*-\s*\d+(?:\.\d+)?$/.test(text)) {
    const inside = voltageNumbers(text);
    const lo = Math.min(...inside);
    const hi = Math.max(...inside);
    covered = COMMON_VOLTS.filter((volt) => volt >= lo - 0.05 && volt <= hi + 0.05);
  } else {
    const listed = voltageNumbers(text.replace(/\([^)]*\)/g, " "));
    covered = COMMON_VOLTS.filter((volt) => listed.some((value) => Math.abs(value - volt) < 0.05));
  }
  const buckets: VoltageBucket[] = [];
  if (covered.includes(24)) buckets.push("24");
  if (covered.includes(36)) buckets.push("36");
  if (covered.includes(48)) buckets.push("48");
  if (!buckets.length) buckets.push("other");
  return buckets;
}

export function fmtSpeed(raw: string): string {
  const text = (raw || "").trim();
  if (!text) return "—";
  if (/rpm/i.test(text)) return text;
  return `${text} rpm`;
}

export interface FilterState {
  query: string;
  vendors: string[] | null;
  gears: GearKey[];
  comms: CommsTag[];
  encoders: Array<EncoderCount>;
  madeIn: string[];
  voltages: VoltageBucket[];
  klass: "all" | ClassKey;
  torqueMin: string;
  torqueMax: string;
  massMax: string;
  priceMax: string;
  nmPerDollarMin: string;
  nmPerDollarMax: string;
  ratedRpmMin: string;
  ratedRpmMax: string;
  maxRpmMin: string;
  maxRpmMax: string;
  driver: "all" | Tri;
  hollow: "all" | Tri;
  ip: IpFilter;
}

export function emptyFilters(): FilterState {
  return {
    query: "",
    vendors: null,
    gears: [],
    comms: [],
    encoders: [],
    madeIn: [],
    voltages: [],
    klass: "all",
    torqueMin: "",
    torqueMax: "",
    massMax: "",
    priceMax: "",
    nmPerDollarMin: "",
    nmPerDollarMax: "",
    ratedRpmMin: "",
    ratedRpmMax: "",
    maxRpmMin: "",
    maxRpmMax: "",
    driver: "all",
    hollow: "all",
    ip: "all",
  };
}

export function activeFilterCount(f: FilterState): number {
  let n = 0;
  if (f.query.trim()) n += 1;
  if (f.vendors !== null) n += 1;
  if (f.gears.length) n += 1;
  if (f.comms.length) n += 1;
  if (f.encoders.length) n += 1;
  if (f.madeIn.length) n += 1;
  if (f.voltages.length) n += 1;
  if (f.klass !== "all") n += 1;
  if (f.torqueMin.trim() || f.torqueMax.trim()) n += 1;
  if (f.massMax.trim()) n += 1;
  if (f.priceMax.trim()) n += 1;
  if (f.nmPerDollarMin.trim() || f.nmPerDollarMax.trim()) n += 1;
  if (f.ratedRpmMin.trim() || f.ratedRpmMax.trim()) n += 1;
  if (f.maxRpmMin.trim() || f.maxRpmMax.trim()) n += 1;
  if (f.driver !== "all") n += 1;
  if (f.hollow !== "all") n += 1;
  if (f.ip !== "all") n += 1;
  return n;
}

export function filtersActive(f: FilterState): boolean {
  return activeFilterCount(f) > 0;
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
  if (f.vendors && !f.vendors.includes(a.vendor)) return false;
  if (f.gears.length && !f.gears.includes(gearKey(a))) return false;
  if (f.comms.length) {
    const tags = commsTags(a.comms);
    if (!f.comms.some((c) => tags.includes(c))) return false;
  }
  if (f.encoders.length && !f.encoders.includes(encoderCount(a))) return false;
  if (f.madeIn.length && !f.madeIn.includes(madeInLabel(a))) return false;
  if (!matchesIp(a.ip_rating, f.ip)) return false;
  if (f.voltages.length && !f.voltages.some((bucket) => voltageBuckets(a.voltage_V).includes(bucket))) return false;
  if (f.klass !== "all" && classKey(a) !== f.klass) return false;
  const tMin = numOrNull(f.torqueMin);
  const tMax = numOrNull(f.torqueMax);
  if (tMin != null && a.peak_torque_Nm < tMin) return false;
  if (tMax != null && a.peak_torque_Nm > tMax) return false;
  const massMax = numOrNull(f.massMax);
  if (massMax != null && (a.mass_g == null || a.mass_g / 1000 > massMax)) return false;
  const priceMax = numOrNull(f.priceMax);
  if (priceMax != null && (a.approx_price_USD == null || a.approx_price_USD > priceMax)) return false;
  const perDollarMin = numOrNull(f.nmPerDollarMin);
  const perDollarMax = numOrNull(f.nmPerDollarMax);
  if (perDollarMin != null || perDollarMax != null) {
    const perDollar = torquePerDollar(a);
    if (perDollar == null) return false;
    if (perDollarMin != null && perDollar < perDollarMin) return false;
    if (perDollarMax != null && perDollar > perDollarMax) return false;
  }
  if (!speedInRange(a.rated_speed_rpm, numOrNull(f.ratedRpmMin), numOrNull(f.ratedRpmMax))) return false;
  if (!speedInRange(a.max_speed_rpm, numOrNull(f.maxRpmMin), numOrNull(f.maxRpmMax))) return false;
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
  | "diameter_mm"
  | "length_mm"
  | "torque_density_Nm_per_kg"
  | "speed"
  | "max_speed"
  | "voltage_V"
  | "encoders"
  | "made_in"
  | "ip_rating"
  | "comms"
  | "driver_integrated"
  | "hollow_shaft"
  | "approx_price_USD"
  | "nm_per_dollar";

export interface SortState {
  key: SortKey;
  dir: "asc" | "desc";
}

const NUMERIC_SORT = new Set<SortKey>([
  "gear_ratio",
  "peak_torque_Nm",
  "rated_torque_Nm",
  "mass_g",
  "diameter_mm",
  "length_mm",
  "torque_density_Nm_per_kg",
  "speed",
  "max_speed",
  "encoders",
  "approx_price_USD",
  "nm_per_dollar",
]);

export function toggleSort(current: SortState, key: SortKey): SortState {
  if (current.key === key) return { key, dir: current.dir === "asc" ? "desc" : "asc" };
  return { key, dir: NUMERIC_SORT.has(key) ? "desc" : "asc" };
}

function sortValue(a: Actuator, key: SortKey): string | number | null {
  switch (key) {
    case "spec":
      return specKind(a);
    case "vendor":
      return vendorShort(a.vendor);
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
    case "diameter_mm":
      return dimensionsOf(a)?.diameter_mm ?? null;
    case "length_mm":
      return dimensionsOf(a)?.length_mm ?? null;
    case "torque_density_Nm_per_kg":
      return a.torque_density_Nm_per_kg;
    case "speed":
      return speedCell(a.rated_speed_rpm).value;
    case "max_speed":
      return speedCell(a.max_speed_rpm).value;
    case "voltage_V":
      return nominalVoltageValue(a.voltage_V);
    case "encoders": {
      const count = encoderCount(a);
      if (count === "unknown") return null;
      if (count === "varies") return 1.5;
      return count;
    }
    case "made_in":
      return a.made_in ? countryShort(a.made_in) : null;
    case "ip_rating":
      return a.ip_rating;
    case "comms":
      return commsLabel(a.comms);
    case "driver_integrated":
      return a.driver_integrated;
    case "hollow_shaft":
      return a.hollow_shaft;
    case "approx_price_USD":
      return a.approx_price_USD;
    case "nm_per_dollar":
      return torquePerDollar(a);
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

export const TORQUE_PER_DOLLAR_NOTE =
  "Peak torque (N·m) divided by the listed single-unit price in USD from the vendor or reseller page. Excludes shipping, tax, and volume discounts. Blank where peak torque or price isn't published.";

export function torquePerDollar(row: Actuator): number | null {
  const price = row.approx_price_USD;
  const torque = row.peak_torque_Nm;
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) return null;
  if (typeof torque !== "number" || !Number.isFinite(torque)) return null;
  return torque / price;
}

export function fmtTorquePerDollar(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return "—";
  return n.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
}

export function fmtUsd(n: number | null | undefined): string {
  if (n == null) return "—";
  return `$${n.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
}

export function fmtRatioNumber(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return Number.isInteger(n) ? String(n) : fmtNum(n, 3);
}

export function fmtTableNum(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return fmtOneDecimal(n);
}

export function fmtTableKg(g: number | null | undefined): string {
  if (g == null) return "—";
  return fmtOneDecimal(g / 1000);
}

export function fmtTableRatio(n: number | null | undefined): string {
  if (n == null || Number.isNaN(n)) return "—";
  return `${fmtOneDecimal(n)}:1`;
}

export function tableVoltage(raw: string): string {
  const label = nominalVoltage(raw);
  if (!label) return "";
  const value = Number(label.slice(0, -1));
  if (!Number.isFinite(value)) return label;
  return `${fmtOneDecimal(value)}V`;
}

export function driverLabel(v: string): string {
  if (v === "y") return "Integrated";
  if (v === "n") return "External";
  return "—";
}

export function fmtRatio(n: number | null | undefined): string {
  const s = fmtRatioNumber(n);
  return s === "—" ? s : `${s}:1`;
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
