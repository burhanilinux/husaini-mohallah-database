import { noteLines, splitStamp, type PrintableNote } from "./noteText.ts";

// Only flagged notes, and only when the user opted in at print time.
export function printableNotes(
  notes: readonly PrintableNote[] | null | undefined,
  include: boolean,
): PrintableNote[] {
  return include ? (notes || []).filter((note) => note.is_printable) : [];
}

function esc(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Appended to each print document's <style>. Sizes are em-based so it scales
// with the A4 / A5 / Full Profile / Family base font.
export const REMARKS_CSS =
  ".remarks{border:1px solid #e1e1e1;border-radius:4px;padding:6px 8px;margin-top:4px}" +
  ".remark{font-size:1em;line-height:1.35;word-break:break-word;margin-bottom:5px;break-inside:avoid}" +
  ".remark:last-child{margin-bottom:0}" +
  ".remark small{display:block;color:#888;font-size:.75em;margin-bottom:1px}" +
  ".remark-stamp{font-size:.8em;color:#777;margin-left:3px}" +
  ".remark ul{margin:0;padding-left:1.2em;list-style:disc}.remark li{margin:0 0 1px}";

// Returns "" when there is nothing to print, so callers can always append it.
export function remarksSectionHtml(
  notes: readonly PrintableNote[] | null | undefined,
): string {
  if (!notes || !notes.length) return "";

  const items = notes.map((note) => {
    const date = note.created_at
      ? new Date(note.created_at).toLocaleDateString("en-GB", {
          day: "2-digit",
          month: "short",
          year: "numeric",
        })
      : "";
    const lines = noteLines(note.note)
      .map((line) => {
        const parts = splitStamp(line);
        return (
          "<li>" +
          esc(parts.text) +
          (parts.stamp
            ? " <span class='remark-stamp'>· " + esc(parts.stamp) + "</span>"
            : "") +
          "</li>"
        );
      })
      .join("");
    return "<div class='remark'><small>" + esc(date) + "</small><ul>" + lines + "</ul></div>";
  }).join("");

  return "<div class='section'><div class='section-title'>Remarks</div><div class='remarks'>" + items + "</div></div>";
}
