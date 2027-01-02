import * as XLSX from "xlsx";
import { cleanRow, type ExcelRow } from "./excelMuminRow";
import { SOURCE_COLUMNS } from "./excelMuminSourceColumns";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

// Returns YYYY-MM-DD, "" for a blank cell, or null when the value cannot be trusted.
// Text dates with numbers only are read day first (DD-MM-YYYY).
export function toIsoDate(value: unknown): string | null {
  let y: number, m: number, d: number;
  if (typeof value === "number") {
    // Excel day serial: day 0 is 1899-12-30.
    const serial = new Date(Date.UTC(1899, 11, 30) + Math.floor(value) * 86400000);
    if (Number.isNaN(serial.getTime())) return null;
    [y, m, d] = [serial.getUTCFullYear(), serial.getUTCMonth() + 1, serial.getUTCDate()];
  } else {
    const s = String(value ?? "").trim().replace(/[ T]\d{1,2}:\d{2}.*$/, "");
    if (!s || /^[0\-/.]+$/.test(s)) return "";
    let match = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
    if (match) {
      [y, m, d] = [+match[1], +match[2], +match[3]];
    } else {
      match = s.match(/^(\d{1,2})[-/. ](\d{1,2}|[A-Za-z]{3,9})[-/. ](\d{4})$/);
      if (!match) return null;
      [y, d] = [+match[3], +match[1]];
      m = /^\d+$/.test(match[2]) ? +match[2] : MONTHS.indexOf(match[2].slice(0, 3).toLowerCase()) + 1;
    }
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  const real = date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
  if (!real || y < 1900 || date.getTime() > Date.now()) return null;
  return date.toISOString().slice(0, 10);
}

function trimKeys(row: ExcelRow): ExcelRow {
  const output: ExcelRow = {};
  Object.keys(row).forEach((key) => { output[key.trim()] = row[key]; });
  return output;
}

// Reads the Jamaat export. Throws, so nothing is written, if the layout or any date is wrong.
export async function parseMuminExcel(
  file: Pick<Blob, "arrayBuffer">,
): Promise<ExcelRow[]> {
  // raw: true stops text dates (HTML or CSV style .xls files) being guessed month first.
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array", raw: true });
  if (!workbook.SheetNames.length) throw new Error("The workbook contains no worksheets.");

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const options = { defval: "", blankrows: false };
  const shown = XLSX.utils.sheet_to_json<ExcelRow>(sheet, { ...options, raw: false }).map(trimKeys);
  const stored = XLSX.utils.sheet_to_json<ExcelRow>(sheet, { ...options, raw: true }).map(trimKeys);
  if (!shown.length) throw new Error("The first worksheet contains no data rows.");

  const missing = SOURCE_COLUMNS.filter((column) => !(column in shown[0]));
  if (missing.length) {
    throw new Error("This is not the expected Jamaat export. Missing column(s): " + missing.join(", "));
  }

  const date1904 = !!workbook.Workbook?.WBProps?.date1904;
  const badDates: string[] = [];
  const rows = shown.map((row, index) => {
    const cell = stored[index].Date_Of_Birth;
    // Workbooks on the 1904 date system count from 1462 days later.
    const dob = toIsoDate(typeof cell === "number" && date1904 ? cell + 1462 : cell);
    if (dob === null) badDates.push("row " + (index + 2) + " (" + String(row.Date_Of_Birth) + ")");
    return cleanRow({ ...row, Date_Of_Birth: dob ?? "" });
  });
  if (badDates.length) {
    throw new Error(badDates.length + " unreadable Date_Of_Birth value(s): " + badDates.slice(0, 5).join(", "));
  }
  return rows;
}
