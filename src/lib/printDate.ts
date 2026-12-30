/**
 * Format the date label shared by the legacy print layouts.
 * Keep the locale and options identical to the original inline calls.
 */
export function formatPrintDate(date: Date): string {
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}
