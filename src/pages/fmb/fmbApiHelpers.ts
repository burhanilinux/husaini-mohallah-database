/** Escape the HTML characters handled by the legacy FMB API helper. */
export function esc(value: unknown): string {
  return String(value == null ? "" : value)
    .split("&").join("&amp;")
    .split("<").join("&lt;")
    .split(">").join("&gt;");
}
