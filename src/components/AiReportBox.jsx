import { useState } from "react";
import { sanitizeSpec } from "../lib/aiReportSpec.js";
import { parseReportRequest } from "../lib/ruleReportParser.js";

var EXAMPLES = [
  "HOFs of Sector A with photo, ITS, phone and a signature column, landscape",
  "Women over 60 with phone, sector and address",
  "Compact list of members aged 18 to 30 with blood group",
  "Inactive members with city and occupation",
];

// Free and offline: the sentence is parsed in the browser by ruleReportParser.js.
// Nothing is sent anywhere, so no API key or server function is needed.
// (The "enabled" prop is accepted for compatibility but ignored.)
export function AiReportBox({ sectors, fieldOptions, onApply }) {
  var [text, setText] = useState("");
  var [error, setError] = useState("");
  var [summary, setSummary] = useState("");
  var [notes, setNotes] = useState([]);

  function build() {
    if (!text.trim()) return;
    setError(""); setSummary(""); setNotes([]);
    var result = parseReportRequest(text, fieldOptions, sectors);
    setNotes(result.notes);
    if (!result.recognized) {
      setError("I couldn't find anything to apply. Try words like HOF, women, over 60, a sector name, phone, photo, or \"signature column\".");
      return;
    }
    var spec = sanitizeSpec(result.spec, fieldOptions.map(function (f) { return f.key; }), sectors);
    onApply(spec);
    setSummary("Applied: " + result.understood.join(" · ") + ". Review the filters below, then print.");
  }

  return (
    <div className="card" style={{ marginBottom: 16, padding: 16 }}>
      <div className="sec-lbl">✨ Describe your report</div>
      <textarea rows={2} maxLength={600} value={text}
        placeholder="e.g. HOFs of Sector A with photo, ITS, phone and a signature column, landscape"
        onChange={function (e) { setText(e.target.value); }}
        onKeyDown={function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); build(); } }} />
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
        <button className="btn btn-primary btn-sm" disabled={!text.trim()} onClick={build}>Build report</button>
        {EXAMPLES.map(function (ex) {
          return <button key={ex} className="btn btn-ghost btn-sm" onClick={function () { setText(ex); }}>{ex.length > 38 ? ex.slice(0, 36) + "…" : ex}</button>;
        })}
      </div>
      <div style={{ fontSize: 11, color: "#6b7280", marginTop: 8 }}>
        Understands: HOF, men/women, status, age (over 60, 18 to 30, seniors), sector names, ITS numbers, field names (photo, phone, blood group…), blank columns (signature, remarks, attendance, "2 blank columns"), landscape/portrait. Runs in your browser; nothing is sent anywhere.
      </div>
      {error && <div className="err-banner" role="alert" style={{ marginTop: 10 }}>{error}</div>}
      {summary && <div className="vajebaat-notice" role="status" style={{ marginTop: 10 }}>{summary}</div>}
      {notes.map(function (n) { return <div key={n} style={{ fontSize: 12, color: "#fbbf24", marginTop: 6 }}>ℹ {n}</div>; })}
    </div>
  );
}
