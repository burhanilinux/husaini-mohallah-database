/** Normalize an Office attachment filename using the legacy 80-character limit. */
export function safeLegacyUmoorFileName(name: unknown): string {
  const cleaned = String(name || "file")
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "file").slice(-80);
}
