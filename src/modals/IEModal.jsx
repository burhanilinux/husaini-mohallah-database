import { useState, useRef, useEffect } from "react";
import { Spinner } from "../components/Shared.jsx";
import { MUMIN_COLS } from "../lib/constants.js";
import { downloadBlob, toCSV, toXLS } from "../lib/utils.js";
import { parseMuminExcel, getRecentImports, SOURCE_COLUMNS } from "../lib/excelMuminSync.js";
import { safeSyncMuminExcel, previewMuminImport } from "../lib/safeMuminImport.js";
import { useAppContext } from "../context/AppContext.jsx";

export function IEModal({ onClose, muminData }) {
  var ctx = useAppContext();
  const [tab, setTab] = useState("export");
  const [preview, setPreview] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [progress, setProgress] = useState("");
  const [parsedRows, setParsedRows] = useState([]);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [detailTab, setDetailTab] = useState("updated");
  const [recentImports, setRecentImports] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const ref = useRef();

  useEffect(function () {
    if (tab !== "import") return;
    setLoadingHistory(true);
    getRecentImports(5).then(function (rows) { setRecentImports(rows || []); }).finally(function () { setLoadingHistory(false); });
  }, [tab]);

  function sectorNames() {
    return (ctx.sectorsData || []).map(function (s) { return s.name; });
  }

  async function handleFile(file) {
    setSyncError(null);
    setAnalysis(null);
    setPreview(null);
    setParsedRows([]);
    try {
      if (!file.name.toLowerCase().endsWith(".xls")) throw new Error("Choose the .xls file downloaded from the Jamaat site.");
      var rows = await parseMuminExcel(file);
      var nextAnalysis = await previewMuminImport(rows, sectorNames());
      var families = {}, sectors = {}, subs = {};
      rows.forEach(function (r) {
        if (r.Family_ID) families[String(r.Family_ID)] = true;
        if (r.Sector) sectors[String(r.Sector).trim()] = true;
        if (r.Sector && r.Sub_Sector) subs[String(r.Sector).trim() + "\u0000" + String(r.Sub_Sector).trim()] = true;
      });
      setParsedRows(rows);
      setAnalysis(nextAnalysis);
      setPreview({
        name: file.name,
        count: rows.length,
        families: Object.keys(families).length,
        sectors: Object.keys(sectors).length,
        subSectors: Object.keys(subs).length,
      });
    } catch (err) {
      setPreview({ error: err.message || "Could not read the file." });
    }
  }

  async function startImport() {
    if (!parsedRows.length || !analysis || analysis.blocking) return;
    setSyncError(null);
    setSyncing(true);
    try {
      var outcome = await safeSyncMuminExcel(parsedRows, {
        fileName: preview.name,
        importedBy: ctx.getUserEmail ? ctx.getUserEmail() : "Unknown",
        existingSectorNames: sectorNames(),
        progress: function (p) { setProgress(p.stage); },
      });
      await ctx.loadAll();
      var orgError = outcome && outcome.syncResult && outcome.syncResult.organisationSyncError;
      if (orgError) {
        setSyncError("Mumin data synchronized, but organisation linking failed: " + orgError);
      } else {
        if (ctx.showToast) ctx.showToast("Excel synchronization completed: " + parsedRows.length + " records");
        onClose();
      }
    } catch (e) {
      setSyncError((e.message || "Import failed") + " Some records may already have been saved. Run the same file again.");
    }
    setSyncing(false);
  }

  function close() { if (!syncing) onClose(); }

  function detailRows() {
    return analysis && analysis.details ? analysis.details[detailTab] || [] : [];
  }

  return (
    <div className="modal-overlay" onClick={close}>
      <div className="ie-modal" onClick={function (e) { e.stopPropagation(); }}>
        <div className="modal-hdr"><div className="modal-title">Import / Export</div><button className="modal-close" onClick={close} disabled={syncing}>×</button></div>
        <div className="ie-tabs">
          <button className={"ie-tab" + (tab === "export" ? " active" : "")} onClick={function () { setTab("export"); }}>⬇ Export</button>
          <button className={"ie-tab" + (tab === "import" ? " active" : "")} onClick={function () { setTab("import"); }}>⬆ Import</button>
        </div>
        <div className="ie-body">
          {tab === "export" && <div>
            <p style={{ fontSize: 12, color: "#6b7280", marginBottom: 16 }}>Download Mumin data as CSV, XLS or JSON.</p>
            <div className="ie-opt">
              <div><div className="ie-opt-title">👤 Mumin Data</div><div className="ie-opt-desc">{muminData.length} records</div></div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button className="btn btn-ghost btn-sm" onClick={function () { downloadBlob(toCSV(muminData, MUMIN_COLS), "mumin_data.csv", "text/csv"); }}>CSV</button>
                <button className="btn btn-ghost btn-sm" onClick={function () { toXLS(muminData, MUMIN_COLS, "mumin_data"); }}>XLS</button>
                <button className="btn btn-ghost btn-sm" onClick={function () { downloadBlob(JSON.stringify(muminData, null, 2), "mumin_data.json", "application/json"); }}>JSON</button>
              </div>
            </div>
          </div>}
          {tab === "import" && <div>
            <p style={{ fontSize: 12, color: "#6b7280", marginBottom: 14 }}>
              Excel synchronization uses ITS_ID as the stable key, preserves the complete source row, and does not delete records missing from the workbook. A full preview is shown before anything is synchronized.
            </p>
            <p style={{ fontSize: 11, color: "#6b7280", marginBottom: 8 }}>
              Full Jamaat workbook columns supported: <span style={{ color: "#c9a84c", fontFamily: "monospace" }}>{SOURCE_COLUMNS.length}</span>
            </p>

            {!loadingHistory && recentImports.length > 0 && (
              <div style={{ marginBottom: 14, border: "1px solid #252a33", borderRadius: 8, overflow: "hidden" }}>
                <div style={{ padding: "8px 12px", fontSize: 11, fontWeight: 600, color: "#9ca3af", background: "rgba(255,255,255,.02)" }}>Recent Imports</div>
                {recentImports.map(function (log) {
                  return (
                    <div key={log.id} style={{ display: "flex", justifyContent: "space-between", padding: "7px 12px", fontSize: 11, borderTop: "1px solid rgba(255,255,255,.04)" }}>
                      <span style={{ color: "#d1c9bb" }}>{log.file_name || "Unnamed file"}</span>
                      <span style={{ color: "#6b7280" }}>
                        {log.new_count ?? 0} new · {log.updated_count ?? 0} updated{log.conflict_count ? " · " + log.conflict_count + " conflicts" : ""}
                        {" · "}{log.imported_at ? new Date(log.imported_at).toLocaleString() : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            <input ref={ref} type="file" accept=".xls" style={{ display: "none" }} onChange={function (e) { var file = e.target.files[0]; e.target.value = ""; if (file && !syncing) handleFile(file); }} />
            <div className="drop-zone" onClick={function () { ref.current.click(); }}><div style={{ fontSize: 28, marginBottom: 8, opacity: 0.5 }}>📂</div><div style={{ fontSize: 13, color: "#9ca3af" }}>Click to choose file</div><div style={{ fontSize: 11, color: "#4b5563", marginTop: 4 }}>Only the Jamaat .xls export</div></div>

            {preview && !preview.error && <div className="imp-preview">
              <strong>{preview.name}</strong> — <strong>{preview.count} rows</strong>, all required columns found.
              <div style={{ marginTop: 6, fontSize: 11 }}>Families: {preview.families} · Sectors: {preview.sectors} · Sub-sectors: {preview.subSectors}</div>
            </div>}

            {analysis && <div style={{ marginTop: 14 }}>
              <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Synchronization Preview</div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(5, minmax(0,1fr))", gap: 6 }}>
                {["new", "updated", "unchanged", "conflicts", "invalid"].map(function (key) {
                  var labels = { new: "New", updated: "Updated", unchanged: "Unchanged", conflicts: "Conflicts", invalid: "Invalid" };
                  var value = analysis.counts[key];
                  return <button key={key} className="btn btn-ghost btn-sm" style={{ textAlign: "left", padding: "9px 8px", borderColor: (detailTab === key ? "#c9a84c" : undefined) }} onClick={function () { setDetailTab(key); }}><div style={{ fontSize: 10, color: "#9ca3af" }}>{labels[key]}</div><div style={{ fontSize: 18, fontWeight: 700 }}>{value}</div></button>;
                })}
              </div>
              {analysis.blocking && <div style={{ marginTop: 10, padding: 10, border: "1px solid #7f1d1d", color: "#fca5a5", borderRadius: 6, fontSize: 11 }}>⚠ Synchronization is blocked. Fix all invalid rows and duplicate ITS_ID conflicts before importing.</div>}
              {!analysis.blocking && analysis.counts.conflicts > 0 && <div style={{ marginTop: 10, padding: 10, border: "1px solid #854d0e", color: "#fbbf24", borderRadius: 6, fontSize: 11 }}>⚠ {analysis.counts.conflicts} non-blocking data conflict(s) were detected. Review them before synchronizing.</div>}

              {analysis.newSectors && analysis.newSectors.length > 0 && (
                <div style={{ marginTop: 10, padding: 10, border: "1px solid #1e3a5f", color: "#93c5fd", borderRadius: 6, fontSize: 11 }}>
                  ℹ {analysis.newSectors.length} sector{analysis.newSectors.length !== 1 ? "s" : ""} in this workbook don't exist yet and will be auto-created on sync: <strong>{analysis.newSectors.join(", ")}</strong>.
                </div>
              )}
              {analysis.selfHeadedFM && analysis.selfHeadedFM.length > 0 && (
                <div style={{ marginTop: 10, padding: 10, border: "1px solid #3f3f1f", color: "#e5e5a3", borderRadius: 6, fontSize: 11 }}>
                  ℹ {analysis.selfHeadedFM.length} row{analysis.selfHeadedFM.length !== 1 ? "s are" : " is"} marked "FM" with no HOF_ID, so their family gets no head from these rows. Relabel as "HOF" on the site if they head it: {analysis.selfHeadedFM.slice(0, 8).map(function (x) { return x.name + " (" + x.its + ")"; }).join(", ")}{analysis.selfHeadedFM.length > 8 ? "…" : ""}
                </div>
              )}

              <div style={{ marginTop: 10, maxHeight: 180, overflow: "auto", border: "1px solid #252a33", borderRadius: 6 }}>
                {detailRows().length === 0 ? <div style={{ padding: 14, color: "#6b7280", fontSize: 11 }}>No {detailTab} rows.</div> : <table><thead><tr><th>Row</th><th>ITS</th><th>Name</th><th>Details</th></tr></thead><tbody>{detailRows().slice(0, 100).map(function (r, i) { return <tr key={i}><td>{r.row || "—"}</td><td>{r.its || "—"}</td><td>{r.name || "—"}</td><td>{r.reason || (r.changes ? r.changes.join(", ") : "—")}</td></tr>; })}</tbody></table>}
              </div>
              {detailRows().length > 100 && <div style={{ fontSize: 10, color: "#6b7280", marginTop: 5 }}>Showing first 100 rows in this preview.</div>}
            </div>}

            {preview && preview.error && <div className="imp-preview" style={{ color: "#f87171" }}>⚠ {preview.error}</div>}
            {syncError && <div className="imp-preview" style={{ color: "#f87171", marginTop: 8 }}>⚠ {syncError}</div>}
            {parsedRows.length > 0 && <div style={{ marginTop: 16, display: "flex", justifyContent: "flex-end" }}>
              <button className="btn btn-primary" disabled={syncing || !analysis || analysis.blocking} onClick={startImport}>
                {syncing ? <span><Spinner /> {progress || "Synchronizing"}…</span> : "Synchronize " + parsedRows.length + " records ☁"}
              </button>
            </div>}
          </div>}
        </div>
      </div>
    </div>
  );
}
