import { useState } from "react";
import { Spinner } from "./Shared.jsx";
import { SUPABASE_URL, SUPABASE_ANON, getToken, refreshSession } from "../lib/supabase.js";
import { sanitizeSpec } from "../lib/aiReportSpec.js";

var EXAMPLES = [
  "HOFs of Sector A with photo, ITS, phone and a signature column, landscape",
  "Women over 60 with phone, sector and address",
  "Compact list of members aged 18 to 30 with blood group",
];

async function callFunction(payload) {
  async function go(token) {
    return fetch(SUPABASE_URL + "/functions/v1/report-spec", {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: SUPABASE_ANON, Authorization: "Bearer " + token },
      body: JSON.stringify(payload),
    });
  }
  var res = await go(getToken());
  if (res.status === 401) {
    var fresh = await refreshSession();
    if (fresh && fresh.access_token) res = await go(fresh.access_token);
  }
  var data = null;
  try { data = await res.json(); } catch (_e) {}
  if (!res.ok) throw new Error((data && data.error) || "AI request failed (" + res.status + ").");
  return data;
}

// onApply receives a validated spec with the same field names the Report
// Builder already uses (search, startAge, ... columns, extraCols, layout).
export function AiReportBox({ enabled, sectors, fieldOptions, onApply }) {
  var [text, setText] = useState("");
  var [busy, setBusy] = useState(false);
  var [error, setError] = useState("");
  var [summary, setSummary] = useState("");

  if (!enabled) return null;

  async function build() {
    if (!text.trim() || busy) return;
    setBusy(true); setError(""); setSummary("");
    try {
      var data = await callFunction({
        request: text.trim(),
        fields: fieldOptions.map(function (f) { return { key: f.key, label: f.label }; }),
        sectors: sectors,
      });
      var spec = sanitizeSpec(data && data.spec, fieldOptions.map(function (f) { return f.key; }), sectors);
      onApply(spec);
      var bits = [spec.columns.length + " columns"];
      if (spec.extraCols.length) bits.push("blank: " + spec.extraCols.join(", "));
      if (spec.layout) bits.push(spec.layout);
      setSummary((spec.explanation ? spec.explanation + " " : "") + "(" + bits.join(" · ") + ") Review the filters below, then print.");
    } catch (e) {
      setError(e.message || "Could not build the report.");
    }
    setBusy(false);
  }

  return (
    <div className="card" style={{ marginBottom: 16, padding: 16 }}>
      <div className="sec-lbl">✨ Describe your report</div>
      <textarea rows={2} maxLength={600} value={text} placeholder="e.g. HOFs of Sector A with photo, ITS, phone and a signature column"
        onChange={function (e) { setText(e.target.value); }}
        onKeyDown={function (e) { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) build(); }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
        <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()} onClick={build}>{busy ? <span><Spinner /> Building…</span> : "Build report"}</button>
        {EXAMPLES.map(function (ex) {
          return <button key={ex} className="btn btn-ghost btn-sm" disabled={busy} onClick={function () { setText(ex); }}>{ex.length > 38 ? ex.slice(0, 36) + "…" : ex}</button>;
        })}
      </div>
      <div style={{ fontSize: 11, color: "#6b7280", marginTop: 8 }}>Only your sentence and the field names are sent to the AI, never member records.</div>
      {error && <div className="err-banner" role="alert" style={{ marginTop: 10 }}>{error}</div>}
      {summary && <div className="vajebaat-notice" role="status" style={{ marginTop: 10 }}>{summary}</div>}
    </div>
  );
}
