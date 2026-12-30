/**
 * Escape text for safe insertion into an HTML attribute or text context.
 * Preserve the print-frame legacy escaping behavior exactly.
 */
export function escapePrintFrameHtml(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
