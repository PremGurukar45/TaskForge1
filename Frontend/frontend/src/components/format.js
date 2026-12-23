"use strict";
export const fmt = (v) => v ? new Date(v).toLocaleString(void 0, { dateStyle: "medium", timeStyle: "short" }) : "Unavailable";
export const val = (v) => v === null || v === void 0 || v === "" ? "Unavailable" : String(v);
export const duration = (s) => s === null ? "Unavailable" : `${Math.floor(s / 3600)}h ${Math.floor(s % 3600 / 60)}m ${s % 60}s`;
export function exportFile(filename, data) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
