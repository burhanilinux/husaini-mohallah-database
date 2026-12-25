export type ExcelRow = Record<string, unknown>;

export function text(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

export function intOrNull(value: unknown): number | null {
  const raw = text(value);
  if (!raw) return null;
  const number = Number(raw);
  return Number.isFinite(number) && number !== 0 ? Math.trunc(number) : null;
}

export function intOrNullAllowZero(value: unknown): number | null {
  const raw = text(value);
  if (!raw) return null;
  const number = Number(raw);
  return Number.isFinite(number) ? Math.trunc(number) : null;
}

export function cleanRow(row: ExcelRow | null | undefined): ExcelRow {
  const output: ExcelRow = {};
  Object.keys(row || {}).forEach((key) => {
    const value = row?.[key];
    output[key] = value === undefined || value === null ? "" : value;
  });
  return output;
}
