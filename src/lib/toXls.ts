import { buildXlsXml, type XlsRow } from "./xlsExport.js";
import { downloadBlob } from "./downloadBlob.js";

/**
 * Build and download the legacy SpreadsheetML workbook.
 * Keep the existing filename fallback and MIME type unchanged.
 */
export function toXLS(
  rows: readonly XlsRow[],
  cols: readonly string[],
  sheetName?: string | null,
): void {
  const xml = buildXlsXml(rows, cols, sheetName);
  downloadBlob(
    xml,
    (sheetName || "export") + ".xls",
    "application/vnd.ms-excel",
  );
}
