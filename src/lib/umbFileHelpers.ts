/** Pure filename and file-size helpers for Umoor Marafiq Burhaniyah documents. */

/** Preserve the existing filename cleanup and 80-character tail limit. */
export function safeName(name: unknown): string {
  const cleaned = String(name || "file")
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "file").slice(-80);
}

/** Format a byte count using the existing B / KB / MB thresholds and rounding. */
export function fmtSize(bytes: unknown): string {
  const value = Number(bytes) || 0;
  if (value < 1024) return value + " B";
  if (value < 1048576) return (value / 1024).toFixed(0) + " KB";
  return (value / 1048576).toFixed(1) + " MB";
}
