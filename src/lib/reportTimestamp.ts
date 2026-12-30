/**
 * Format an optional report timestamp using the browser's current locale.
 * Keep the existing empty-value behavior and Date#toLocaleString defaults.
 */
export function formatReportTimestamp(value: string | number | Date | null | undefined): string {
  return value ? new Date(value).toLocaleString() : "";
}
