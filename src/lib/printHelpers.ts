// Shared pure helpers for the existing print layouts.
// Keep output identical to the JavaScript implementations during migration.

export function esc(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\\'/g, "&#039;");
}

// Deterministic pseudo-barcode used for visual display on the ID card only.
export function makeBarcode(value: unknown): string {
  const str = String(value || "0000000");
  let bars = "";

  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const w1 = (code % 3) + 1;
    const h1 = 18 + (code % 16);
    bars += "<div style='width:" + w1 + "px;height:" + h1 + "px;background:#fff;margin-right:1px'></div>";

    const w2 = ((code >> 2) % 2) + 1;
    const h2 = 22 + ((code >> 1) % 12);
    bars += "<div style='width:" + w2 + "px;height:" + h2 + "px;background:#fff;margin-right:1px'></div>";
  }

  return bars;
}
