import { type Actuator, COLUMNS } from "./model";

function cell(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "";
  let s = String(v);
  if (/^[=+@]/.test(s) || s.startsWith("\t")) s = `'${s}`;
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(rows: Actuator[]): string {
  const header = COLUMNS.join(",");
  const body = rows.map((row) => COLUMNS.map((key) => cell(row[key])).join(",")).join("\r\n");
  return `\uFEFF${header}\r\n${body}\r\n`;
}

export function downloadCsv(rows: Actuator[], isoDate: string): void {
  const csv = toCsv(rows);
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = isoDate ? `qdd-actuators-${isoDate}.csv` : "qdd-actuators.csv";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
