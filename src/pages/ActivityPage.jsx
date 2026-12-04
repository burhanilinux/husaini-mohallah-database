import { useAppContext } from "../context/AppContext.jsx";

export function ActivityPage() {
  var ctx = useAppContext();
  var activityLog = ctx.activityLog, loadAll = ctx.loadAll;

  return (
    <div>
      <div className="page-hdr" style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between" }}>
        <div><div className="page-title">Activity Log</div><div className="page-sub">Recent actions across the system</div></div>
        <button className="btn btn-ghost btn-sm" onClick={function () { loadAll(); }}>↻ Refresh</button>
      </div>
      <div className="card">
        {activityLog.length === 0 ? (
          <div className="empty" style={{ padding: 50 }}>
            <div className="empty-icon">🕘</div>
            <div>No activity recorded yet.</div>
          </div>
        ) : (
          <div>
            {activityLog.map(function (a) {
              var icons = { create: "➕", update: "✏️", delete: "🗑", restore: "↩️", permanent_delete: "❌", backup: "💾", restore_backup: "📤", import: "📥", sync: "🔄" };
              var verbs = { create: "created", update: "updated", delete: "moved to Trash", restore: "restored", permanent_delete: "permanently deleted", backup: "created a backup of", restore_backup: "restored", import: "imported", sync: "synchronized" };
              var icon = icons[a.action] || "•";
              var verb = verbs[a.action] || String(a.action || "updated").replace(/_/g, " ");
              var safeAction = String(a.action || "unknown").toLowerCase().replace(/[^a-z0-9_-]/g, "-");
              var labels = { mumin: "Mumin record", file: "Umoor file", sector: "Sector", sub_sector: "Sub-Sector", vajebaat: "Vajebaat record", survey: "Survey", survey_visit: "Survey visit", survey_family: "Survey family", reception: "Reception visit", umb_document: "UMB document", umb_type: "UMB document type", system: "database snapshot" };
              var typeLabel = labels[a.entity_type] || (a.entity_type ? String(a.entity_type).replace(/_/g, " ") : "record");
              if (a.action === "backup") typeLabel = "database snapshot";
              if (a.action === "restore_backup") typeLabel = "database records";
              return (
                <div className="activity-item" key={a.id}>
                  <div className={"activity-icon activity-icon-" + safeAction}>{icon}</div>
                  <div style={{ flex: 1 }}>
                    <div className="activity-text">
                      <b>{a.user_email}</b> {verb} {typeLabel.toLowerCase()}{a.entity_name ? " — " + a.entity_name : ""}
                    </div>
                    <div className="activity-meta">{new Date(a.created_at).toLocaleString()}</div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
