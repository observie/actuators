import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const file = join(root, "data", "actuators.json");
const data = JSON.parse(readFileSync(file, "utf8"));

const required = [
  "vendor",
  "model",
  "vendor_country",
  "hq_country",
  "hq_source",
  "made_in",
  "made_in_basis",
  "made_in_source",
  "gear_type",
  "gear_ratio",
  "rated_torque_Nm",
  "peak_torque_Nm",
  "rated_speed_rpm",
  "max_speed_rpm",
  "voltage_V",
  "rated_current_A",
  "peak_current_A",
  "mass_g",
  "outer_diameter_mm",
  "length_mm",
  "torque_density_Nm_per_kg",
  "encoder",
  "encoder_count",
  "encoder_count_source",
  "encoder_detail",
  "encoder_variants",
  "encoder_ip_source_type",
  "encoder_ip_source_note",
  "ip_rating",
  "ip_rating_source",
  "ip_note",
  "comms",
  "driver_integrated",
  "hollow_shaft",
  "approx_price_USD",
  "price_source",
  "typical_use",
  "notable_robots_using_it",
  "product_url",
  "datasheet_url",
  "last_verified",
  "notes",
  "qdd_class",
  "gear_type_basis",
  "gear_stages",
  "gear_type_detail",
  "gear_type_source_url",
  "gear_type_source_note",
  "gear_type_source_type",
  "gear_type_supporting_sources",
  "gear_ratio_source_url",
  "current_basis",
  "spec_source",
];

if (!Array.isArray(data) || data.length < 1) {
  console.error("actuators.json must be a non-empty array");
  process.exit(1);
}

const seen = new Set();
const email = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

for (const row of data) {
  for (const key of required) {
    if (!Object.prototype.hasOwnProperty.call(row, key)) {
      console.error(`missing ${key} on ${row.vendor} ${row.model}`);
      process.exit(1);
    }
  }
  const id = `${row.vendor}\n${row.model}`;
  if (seen.has(id)) {
    console.error(`duplicate ${row.vendor} ${row.model}`);
    process.exit(1);
  }
  seen.add(id);
  if (row.gear_type && !/^[a-z][a-z0-9-]*$/i.test(row.gear_type)) {
    console.error(`gear_type must be a short type name or empty on ${row.model}`);
    process.exit(1);
  }
  if (!["", "vendor", "reseller"].includes(row.gear_type_source_type)) {
    console.error(`gear_type_source_type must be vendor, reseller, or empty on ${row.model}`);
    process.exit(1);
  }
  if (row.gear_type_detail && !row.gear_type_source_type) {
    console.error(`gear_type_source_type required on ${row.model}`);
    process.exit(1);
  }
  if (row.gear_type_detail && !String(row.gear_type_source_url || "").startsWith("http")) {
    console.error(`gear_type_source_url required on ${row.model}`);
    process.exit(1);
  }
  if (typeof row.gear_ratio !== "number" || row.gear_ratio <= 1 || row.gear_ratio > 200) {
    console.error(`gear ratio out of range on ${row.model}: ${row.gear_ratio}`);
    process.exit(1);
  }
  if (typeof row.peak_torque_Nm !== "number" || row.peak_torque_Nm <= 0) {
    console.error(`peak torque missing on ${row.model}`);
    process.exit(1);
  }
  if (row.mass_g != null && (typeof row.mass_g !== "number" || row.mass_g <= 0)) {
    console.error(`mass must be a positive number or null on ${row.model}`);
    process.exit(1);
  }
  if (row.torque_density_Nm_per_kg != null && typeof row.torque_density_Nm_per_kg !== "number") {
    console.error(`torque density must be a number or null on ${row.model}`);
    process.exit(1);
  }
  if ((row.mass_g == null) !== (row.torque_density_Nm_per_kg == null)) {
    console.error(`mass and torque density must both be blank or both be set on ${row.model}`);
    process.exit(1);
  }
  const source = String(row.spec_source || "").trim().toLowerCase();
  if (!source.startsWith("vendor") && !source.startsWith("reseller")) {
    console.error(`spec_source must start with vendor or reseller on ${row.model}`);
    process.exit(1);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(row.last_verified)) {
    console.error(`last_verified must be YYYY-MM-DD on ${row.model}`);
    process.exit(1);
  }
  for (const flag of ["driver_integrated", "hollow_shaft"]) {
    if (!["y", "n", ""].includes(row[flag])) {
      console.error(`${flag} must be y, n, or empty on ${row.model}`);
      process.exit(1);
    }
  }
  if (row.encoder_count !== null && row.encoder_count !== 1 && row.encoder_count !== 2) {
    console.error(`encoder_count must be null, 1, or 2 on ${row.model}`);
    process.exit(1);
  }
  if (row.encoder_variants && row.encoder_count != null) {
    console.error(`encoder_variants requires an empty encoder_count on ${row.model}`);
    process.exit(1);
  }
  if (!["", "vendor", "reseller"].includes(row.encoder_ip_source_type)) {
    console.error(`encoder_ip_source_type must be vendor, reseller, or empty on ${row.model}`);
    process.exit(1);
  }
  if ((row.encoder_detail || row.encoder_variants || row.encoder_count != null) && !row.encoder_ip_source_type) {
    console.error(`encoder_ip_source_type required on ${row.model}`);
    process.exit(1);
  }
  if ((row.encoder_count != null || row.encoder_variants) && !String(row.encoder_count_source || "").startsWith("http")) {
    console.error(`encoder_count_source required on ${row.model}`);
    process.exit(1);
  }
  if (!row.hq_country || typeof row.hq_country !== "string") {
    console.error(`hq_country required on ${row.model}`);
    process.exit(1);
  }
  if (!String(row.hq_source || "").startsWith("http")) {
    console.error(`hq_source required on ${row.model}`);
    process.exit(1);
  }
  if (row.made_in != null && typeof row.made_in !== "string") {
    console.error(`made_in must be a string or null on ${row.model}`);
    process.exit(1);
  }
  if (row.made_in && !String(row.made_in_source || "").startsWith("http")) {
    console.error(`made_in_source required on ${row.model}`);
    process.exit(1);
  }
  if (typeof row.ip_note !== "string") {
    console.error(`ip_note must be a string on ${row.model}`);
    process.exit(1);
  }
  if (row.ip_rating && !/^IP\d{2}$/.test(row.ip_rating)) {
    console.error(`ip_rating must be blank or IPnn on ${row.model}`);
    process.exit(1);
  }
  if (row.ip_rating && !String(row.ip_rating_source || "").startsWith("http")) {
    console.error(`ip_rating_source required on ${row.model}`);
    process.exit(1);
  }
  const links = ["product_url", "datasheet_url", "encoder_count_source", "ip_rating_source", "gear_type_source_url", "gear_ratio_source_url", "hq_source"];
  for (const link of links) {
    const url = String(row[link] || "");
    if (!url) continue;
    let parsed;
    try {
      parsed = new URL(url);
    } catch {
      console.error(`bad ${link} on ${row.model}`);
      process.exit(1);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      console.error(`${link} must be http(s) on ${row.model}`);
      process.exit(1);
    }
  }
  for (const url of String(row.made_in_source || "").split(/\s*;\s*/)) {
    if (!url.trim()) continue;
    let parsed;
    try {
      parsed = new URL(url.trim());
    } catch {
      console.error(`bad made_in_source on ${row.model}`);
      process.exit(1);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      console.error(`made_in_source must be http(s) on ${row.model}`);
      process.exit(1);
    }
  }
  for (const url of String(row.gear_type_supporting_sources || "").split("\n")) {
    if (!url.trim()) continue;
    let parsed;
    try {
      parsed = new URL(url.trim());
    } catch {
      console.error(`bad supporting gear source on ${row.model}`);
      process.exit(1);
    }
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      console.error(`supporting gear source must be http(s) on ${row.model}`);
      process.exit(1);
    }
  }
  for (const value of Object.values(row)) {
    if (typeof value === "string" && email.test(value)) {
      console.error(`email-like string in ${row.model}`);
      process.exit(1);
    }
  }
}

const dates = [...new Set(data.map((row) => row.last_verified))].sort();
console.log(`ok ${data.length} models, ${seen.size} unique, verified ${dates.join(", ")}`);
