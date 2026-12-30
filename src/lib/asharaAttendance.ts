/**
 * Read an Ashara Mubaraka attendance count from the normalized field or
 * its legacy source-data column. Missing and non-numeric values stay null.
 */
export function getAsharaMubarakaCount(
  primaryValue: unknown,
  sourceValue: unknown,
): number | null {
  const raw = primaryValue !== undefined && primaryValue !== null
    ? primaryValue
    : sourceValue;
  if (raw === null || raw === undefined || String(raw).trim() === "") {
    return null;
  }
  const count = Number(raw);
  return Number.isFinite(count) ? count : null;
}
