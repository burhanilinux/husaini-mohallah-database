/** Normalize an uploaded Umoor filename using the existing storage naming rules. */
export function safeUmoorFileName(name: unknown): string {
  const cleaned = String(name || "file")
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "file").slice(-100);
}
