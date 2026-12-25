import * as XLSX from "xlsx";
import { cleanRow, type ExcelRow } from "./excelMuminRow";

export async function parseMuminExcel(
  file: Pick<Blob, "arrayBuffer">,
): Promise<ExcelRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, {
    type: "array",
    cellDates: true,
    raw: false,
  });

  if (!workbook.SheetNames.length) {
    throw new Error("The workbook contains no worksheets.");
  }

  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<ExcelRow>(sheet, {
    defval: "",
    raw: false,
    blankrows: false,
  });

  if (!rows.length) {
    throw new Error("The first worksheet contains no data rows.");
  }

  return rows.map(cleanRow);
}
