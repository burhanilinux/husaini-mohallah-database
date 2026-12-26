type PhotoMap = Record<string, string | null | undefined>;

export interface MasoolHofRow {
  name?: string | null;
  its?: string | null;
  phone?: string | null;
  photo_url?: string | null;
}

export function esc(value: unknown): string {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

// Builds the Masool / Musaid leadership header card used in the directory print.
export function leadHtml(
  role: string,
  name: string | null | undefined,
  its: string | number | null | undefined,
  phone: string | null | undefined,
  photoUrl: string | null | undefined,
  photoMap: PhotoMap,
  tag: string,
  extraStyle?: string,
): string {
  const url = photoUrl ? photoMap[photoUrl] : null;
  const initial = esc((name || "?").trim().charAt(0).toUpperCase());
  const photo = url
    ? "<img class='ph' src='" + esc(url) + "' alt=''>"
    : "<div class='ph e'>" + initial + "</div>";
  return "<div class='lead'" + (extraStyle ? " style='" + extraStyle + "'" : "") + ">" + photo +
    "<div class='info'><span class='role'>" + esc(role) + "</span><span class='nm'>" + esc(name || "Not assigned") + "</span>" +
    "<span class='meta'>ITS: " + esc(its || "—") + " &nbsp;·&nbsp; Phone: " + esc(phone || "—") + "</span></div>" +
    (tag ? "<div class='tag'>" + tag + "</div>" : "") + "</div>";
}

export function hofTable(hofs: MasoolHofRow[], photoMap: PhotoMap): string {
  if (!hofs.length) return "<div class='empty'>No HOF records found.</div>";
  let html = "<table><thead><tr><th>#</th><th>Photo</th><th>HOF Name</th><th>ITS No.</th><th>Phone</th></tr></thead><tbody>";
  hofs.forEach((m, index) => {
    const url = m.photo_url ? photoMap[m.photo_url] : null;
    const initial = esc((m.name || "?").trim().charAt(0).toUpperCase());
    const photo = url
      ? "<img class='ph' src='" + esc(url) + "' alt=''>"
      : "<div class='ph e'>" + initial + "</div>";
    html += "<tr><td class='n'>" + (index + 1) + "</td><td class='p'>" + photo + "</td><td><strong>" +
      esc(m.name || "—") + "</strong></td><td>" + esc(m.its || "—") + "</td><td>" +
      esc(m.phone || "—") + "</td></tr>";
  });
  return html + "</tbody></table>";
}
