/** Pure SpreadsheetML serialization for legacy .xls exports. */

export type XlsRow = Record<string, unknown>;

/** Escape a value for inclusion in SpreadsheetML text nodes and attributes. */
function xmlEsc(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** Build the existing SpreadsheetML workbook document without triggering a download. */
export function buildXlsXml(
  rows: readonly XlsRow[],
  cols: readonly string[],
  sheetName?: string | null,
): string {
  let xml = '<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?>';
  xml += '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" ';
  xml += 'xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">';
  xml += '<Worksheet ss:Name="' + xmlEsc((sheetName || "Sheet1").slice(0, 31)) + '"><Table>';
  xml += "<Row>";
  cols.forEach((column) => {
    xml += '<Cell><Data ss:Type="String">' + xmlEsc(column) + "</Data></Cell>";
  });
  xml += "</Row>";
  rows.forEach((row) => {
    xml += "<Row>";
    cols.forEach((column) => {
      let value = row[column] == null ? "" : String(row[column]);
      const type =
        value === "" ||
        value.trim() === "" ||
        /^0\\d/.test(value) ||
        !/^-?\\d+(\\.\\d+)?$/.test(value.trim())
          ? "String"
          : "Number";
      value = xmlEsc(value);
      xml += '<Cell><Data ss:Type="' + type + '">' + value + "</Data></Cell>";
    });
    xml += "</Row>";
  });
  xml += "</Table></Worksheet></Workbook>";
  return xml;
}
