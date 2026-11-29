// Never trust the AI's output. Everything it returns is checked against the
// app's own field list and sector names before it touches the Report Builder.
function ageOrEmpty(v) {
  if (v === null || v === undefined || v === "") return "";
  var n = Number(v);
  return Number.isFinite(n) && n >= 0 && n <= 120 ? Math.trunc(n) : "";
}

export function sanitizeSpec(raw, fieldKeys, sectors) {
  var r = raw && typeof raw === "object" ? raw : {};
  var seen = {};
  var columns = (Array.isArray(r.columns) ? r.columns : []).filter(function (k) {
    if (fieldKeys.indexOf(k) < 0 || seen[k]) return false;
    seen[k] = true;
    return true;
  });
  if (!columns.length) columns = ["its", "name"];

  var extraCols = (Array.isArray(r.extraCols) ? r.extraCols : [])
    .map(function (c) { return String(c == null ? "" : c).trim().slice(0, 30); })
    .filter(Boolean).slice(0, 6);

  var template = ["detailed", "compact", "hof"].indexOf(r.template) >= 0 ? r.template : "detailed";
  var layout = r.layout === "portrait" || r.layout === "landscape" ? r.layout : "";

  return {
    search: typeof r.search === "string" ? r.search.trim().slice(0, 300) : "",
    startAge: ageOrEmpty(r.startAge),
    endAge: ageOrEmpty(r.endAge),
    sector: sectors.indexOf(r.sector) >= 0 ? r.sector : "",
    gender: r.gender === "Male" || r.gender === "Female" ? r.gender : "",
    status: r.status === "Active" || r.status === "Inactive" ? r.status : "",
    hofOnly: r.hofOnly === true,
    hasPhone: r.hasPhone === true,
    template: template,
    columns: columns,
    extraCols: extraCols,
    layout: layout,
    explanation: typeof r.explanation === "string" ? r.explanation.slice(0, 300) : "",
  };
}
