import { useMemo, useState } from "react";
import { useAppContext } from "../context/AppContext.jsx";
import { sbGetPage } from "../lib/supabase.js";
import { toXLS } from "../lib/utils.js";

var ACTIONS = {
  create: ["➕", "created"], update: ["✏️", "updated"], delete: ["🗑", "moved to Trash"],
  restore: ["↩️", "restored"], permanent_delete: ["❌", "permanently deleted"],
  backup: ["💾", "created a backup of"], restore_backup: ["📤", "restored"],
  import: ["📥", "imported"], sync: ["🔄", "synchronized"],
};
var ENTITIES = {
  mumin: "Mumin record", file: "Umoor file", sector: "Sector", sub_sector: "Sub-Sector",
  vajebaat: "Vajebaat record", survey: "Survey", survey_visit: "Survey visit",
  survey_family: "Survey family", reception: "Reception visit", umb_document: "UMB document",
  umb_type: "UMB document type", system: "database snapshot",
};

function actionWords(action) {
  return ACTIONS[action] || ["•", String(action || "updated").replace(/_/g, " ")];
}
function entityWords(entity) {
  return ENTITIES[entity] || (entity ? String(entity).replace(/_/g, " ") : "record");
}

export function ActivityPage() {
  var ctx = useAppContext();
  var activityLog = ctx.activityLog || [];
  var [older, setOlder] = useState([]);
  var [action, setAction] = useState("all");
  var [entity, setEntity] = useState("all");
  var [query, setQuery] = useState("");
  var [loadingOlder, setLoadingOlder] = useState(false);
  var [hasOlder, setHasOlder] = useState(null);
  var [loadError, setLoadError] = useState("");
  var rows = activityLog.concat(older);

  var actions = useMemo(function () {
    return Array.from(new Set(rows.map(function (a) { return a.action; }).filter(Boolean))).sort();
  }, [rows]);
  var entities = useMemo(function () {
    return Array.from(new Set(rows.map(function (a) { return a.entity_type; }).filter(Boolean))).sort();
  }, [rows]);
  var filtered = useMemo(function () {
    var q = query.trim().toLowerCase();
    return rows.filter(function (a) {
      if (action !== "all" && a.action !== action) return false;
      if (entity !== "all" && a.entity_type !== entity) return false;
      if (!q) return true;
      return [a.user_email, a.action, a.entity_type, a.entity_name]
        .some(function (value) { return String(value || "").toLowerCase().indexOf(q) >= 0; });
    });
  }, [rows, action, entity, query]);

  async function loadOlder() {
    if (loadingOlder || !rows.length) return;
    setLoadingOlder(true); setLoadError("");
    try {
      var oldestId = rows.reduce(function (min, a) { return Math.min(min, Number(a.id) || min); }, Number.MAX_SAFE_INTEGER);
      if (!Number.isFinite(oldestId) || oldestId === Number.MAX_SAFE_INTEGER) { setHasOlder(false); return; }
      var result = await sbGetPage("activity_log", "id=lt." + encodeURIComponent(oldestId) + "&order=id.desc", 0, 100);
      var next = result.rows || [];
      setOlder(function (current) { return current.concat(next); });
      setHasOlder(next.length === 100);
    } catch (e) {
      setLoadError(e.message || "Could not load older activity.");
    } finally { setLoadingOlder(false); }
  }

  function refresh() {
    setOlder([]); setHasOlder(null); setLoadError("");
    ctx.loadAll({ activity: true });
  }

  function exportResults() {
    toXLS(filtered.map(function (a) {
      return {
        timestamp: a.created_at ? new Date(a.created_at).toISOString() : "",
        user: a.user_email || "",
        action: a.action || "",
        entity_type: a.entity_type || "",
        entity_name: a.entity_name || "",
      };
    }), ["timestamp", "user", "action", "entity_type", "entity_name"], "Activity-Log");
  }

  var initialHasOlder = activityLog.length >= 200;
  var canLoadOlder = hasOlder === null ? initialHasOlder : hasOlder;

  return (
    <div>
      <div className="page-hdr" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
        <div><div className="page-title">Activity Log</div><div className="page-sub">Search and review recent actions across the system</div></div>
        <button className="btn btn-ghost btn-sm" onClick={refresh}>↻ Refresh</button>
      </div>
      <div className="card">
        <div className="card-hdr" style={{ gap: 10, flexWrap: "wrap" }}>
          <span className="card-title">Activity ({filtered.length} shown from {rows.length})</span>
          <div className="results-toolbar" style={{ flexWrap: "wrap" }}>
            <input aria-label="Search activity" placeholder="Search person, action, record…" value={query} onChange={function (e) { setQuery(e.target.value); }} style={{ width: 220 }} />
            <select aria-label="Filter by action" value={action} onChange={function (e) { setAction(e.target.value); }} style={{ width: 150 }}>
              <option value="all">All actions</option>
              {actions.map(function (value) { return <option key={value} value={value}>{value.replace(/_/g, " ")}</option>; })}
            </select>
            <select aria-label="Filter by record type" value={entity} onChange={function (e) { setEntity(e.target.value); }} style={{ width: 175 }}>
              <option value="all">All record types</option>
              {entities.map(function (value) { return <option key={value} value={value}>{entityWords(value)}</option>; })}
            </select>
            <button className="btn btn-ghost btn-sm" onClick={exportResults} disabled={!filtered.length}>Export results</button>
          </div>
        </div>
        {loadError && <div role="alert" style={{ padding: "10px 16px", color: "#f87171", fontSize: 12 }}>{loadError}</div>}
        {rows.length === 0 ? (
          <div className="empty" style={{ padding: 50 }}>
            <div className="empty-icon">🕘</div>
            <div>No activity recorded yet.</div>
          </div>
        ) : filtered.length === 0 ? (
          <div className="empty" style={{ padding: 36 }}>No activity matches these filters.</div>
        ) : (
          <div>
            {filtered.map(function (a) {
              var actionInfo = actionWords(a.action);
              var typeLabel = entityWords(a.entity_type);
              if (a.action === "backup") typeLabel = "database snapshot";
              if (a.action === "restore_backup") typeLabel = "database records";
              var safeAction = String(a.action || "unknown").toLowerCase().replace(/[^a-z0-9_-]/g, "-");
              return (
                <div className="activity-item" key={a.id}>
                  <div className={"activity-icon activity-icon-" + safeAction}>{actionInfo[0]}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="activity-text">
                      <b>{a.user_email || "Unknown user"}</b> {actionInfo[1]} {typeLabel.toLowerCase()}{a.entity_name ? " — " + a.entity_name : ""}
                    </div>
                    <div className="activity-meta">{a.created_at ? new Date(a.created_at).toLocaleString() : "Time unavailable"}</div>
                  </div>
                </div>
              );
            })}
            {canLoadOlder && <div style={{ padding: 14, textAlign: "center" }}><button className="btn btn-ghost btn-sm" disabled={loadingOlder} onClick={loadOlder}>{loadingOlder ? "Loading…" : "Load older activity"}</button></div>}
            {hasOlder === false && rows.length > 0 && <div style={{ padding: 12, textAlign: "center", color: "#6b7280", fontSize: 11 }}>You’ve reached the beginning of the activity history.</div>}
          </div>
        )}
      </div>
    </div>
  );
}
