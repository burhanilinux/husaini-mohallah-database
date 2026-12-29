import { UMOOR_PREFIX } from "./constants.js";
import { buildXlsXml } from "./xlsExport.js";

// ── Umoor helpers ─────────────────────────────────────────────────
export function getUmoorPrefix(umoorType) {
  return UMOOR_PREFIX[umoorType] || "GEN";
}

// Mumin age and family-ordering helpers are implemented in TypeScript.
export { calcAge, getMuminAge, compareMuminByAge, sortFamilyMembers } from "./muminAge";

// CSV formatting and parsing helpers are implemented in TypeScript.
export { toCSV, parseCSV } from "./csvHelpers.ts";

// ── File helpers ──────────────────────────────────────────────────
export function fileToBase64(file) {
  return new Promise(function (res, rej) {
    var r = new FileReader();
    r.onload = function () { res(r.result); };
    r.onerror = rej;
    r.readAsDataURL(file);
  });
}

export function fmtBytes(b) {
  if (b < 1024)    return b + " B";
  if (b < 1048576) return (b / 1024).toFixed(1)    + " KB";
  return               (b / 1048576).toFixed(1) + " MB";
}

// ── Export helpers ────────────────────────────────────────────────
export function downloadBlob(content, filename, mime) {
  var blob = new Blob([content], { type: mime });
  var url  = URL.createObjectURL(blob);
  var a    = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  // Safari/iOS may begin the download after the click handler returns.
  // Revoking synchronously can cancel the hand-off before it starts.
  window.setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
}

export function toXLS(rows, cols, sheetName) {
  var xml = buildXlsXml(rows, cols, sheetName);
  downloadBlob(xml, (sheetName || "export") + ".xls", "application/vnd.ms-excel");
}
