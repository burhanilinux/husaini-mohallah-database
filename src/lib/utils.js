import { buildXlsXml } from "./xlsExport.js";
import { fmtBytes } from "./fileSizeHelpers.js";
import { downloadBlob } from "./downloadBlob.js";

export { fmtBytes, downloadBlob };

// Legacy Umoor prefix lookup is implemented in TypeScript.
export { getUmoorPrefix } from "./umoorPrefix.ts";

// Mumin age and family-ordering helpers are implemented in TypeScript.
export { calcAge, getMuminAge, compareMuminByAge, sortFamilyMembers } from "./muminAge";

// CSV formatting and parsing helpers are implemented in TypeScript.
export { toCSV, parseCSV } from "./csvHelpers.ts";

// Browser file conversion is implemented in TypeScript.
export { fileToBase64 } from "./fileToBase64.ts";

// ── Export helpers ────────────────────────────────────────────────
export function toXLS(rows, cols, sheetName) {
  var xml = buildXlsXml(rows, cols, sheetName);
  downloadBlob(xml, (sheetName || "export") + ".xls", "application/vnd.ms-excel");
}
