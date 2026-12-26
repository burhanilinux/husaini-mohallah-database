export type CsvRow = Record<string, unknown>;
export type ParsedCsvRow = Record<string, string>;

// Keep the existing CSV escaping and column ordering behavior unchanged.
export function toCSV(rows: CsvRow[], cols: string[]): string {
  const escape = (value: unknown): string => {
    const text = String(value == null ? "" : value).split('"').join('""');
    return text.indexOf(",") >= 0 || text.indexOf("\n") >= 0 || text.indexOf('"') >= 0
      ? '"' + text + '"'
      : text;
  };

  return [cols.join(",")]
    .concat(rows.map((row) => cols.map((column) => escape(row[column])).join(",")))
    .join("\n");
}

// Preserve the existing lightweight parser behavior; this is not a full RFC 4180 parser.
export function parseCSV(text: string): ParsedCsvRow[] {
  const lines = text.trim().split("\n");
  if (lines.length < 2) return [];

  const headers = lines[0].split(",").map((header) => {
    let value = header.trim();
    if (value.charAt(0) === '"') value = value.slice(1);
    if (value.charAt(value.length - 1) === '"') value = value.slice(0, -1);
    return value;
  });

  return lines.slice(1).map((line) => {
    const values: string[] = [];
    let current = "";
    let inQuotes = false;

    for (let index = 0; index < line.length; index += 1) {
      const character = line[index];
      if (character === '"') inQuotes = !inQuotes;
      else if (character === "," && !inQuotes) {
        values.push(current);
        current = "";
      } else current += character;
    }

    values.push(current);
    const row: ParsedCsvRow = {};
    headers.forEach((header, index) => {
      row[header] = (values[index] || "").trim();
    });
    return row;
  });
}
