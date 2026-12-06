import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../context/AppContext.jsx";
import { Spinner } from "../components/Shared.jsx";
import { sbGet, sbInsert, sbDelete, logActivity } from "../lib/supabase.js";
import { toXLS } from "../lib/utils.js";
import { printHtml } from "../lib/printFrame.js";

var TYPES = [
  { key: "male", label: "Male coordinators" },
  { key: "female", label: "Female coordinators" },
];

function esc(v) {
  return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function UmoorPage() {
  var ctx = useAppContext();
  var canEdit = !!ctx.canEdit;
  var muminData = ctx.muminData || [];

  var [umoor, setUmoor] = useState([]);
  var [coords, setCoords] = useState([]);
  var [loading, setLoading] = useState(true);
  var [busy, setBusy] = useState(false);
  var [error, setError] = useState("");
  var [add, setAdd] = useState(null); // { umoorId, type }
  var [query, setQuery] = useState("");
  var [manualName, setManualName] = useState("");
  var [manualPhone, setManualPhone] = useState("");

  var byId = useMemo(function () {
    var map = {};
    muminData.forEach(function (m) { map[String(m.id)] = m; });
    return map;
  }, [muminData]);

  async function load() {
    setLoading(true); setError("");
    try {
      var result = await Promise.all([
        sbGet("umoor", "select=*&order=sort_order.asc"),
        sbGet("umoor_coordinators", "select=*&order=created_at.asc"),
      ]);
      setUmoor(Array.isArray(result[0]) ? result[0] : []);
      setCoords(Array.isArray(result[1]) ? result[1] : []);
    } catch (e) {
      setError("Could not load the 12 Umoor. " + (e.message || "Check that the Umoor migration has been applied."));
    } finally { setLoading(false); }
  }
  useEffect(function () { load(); }, []);

  // A coordinator is either a Mumin record or a typed-in name and phone.
  function personOf(c) {
    if (c.mumin_id) {
      var m = byId[String(c.mumin_id)];
      if (m) return { name: m.name || "Unnamed", its: m.its_number || m.its_id || "", phone: m.phone || m.whatsapp_no || "", sector: m.area_sector || "", mumin: m };
      return { name: "Record no longer available", its: "", phone: "", sector: "", mumin: null };
    }
    return { name: c.manual_name, its: "", phone: c.manual_phone || "", sector: "", mumin: null };
  }

  function coordsFor(umoorId, type) {
    return coords.filter(function (c) { return c.umoor_id === umoorId && c.coordinator_type === type; });
  }

  var matches = useMemo(function () {
    var q = query.trim().toLowerCase();
    var digits = /^\d+$/.test(q);
    if (digits ? q.length < 4 : q.length < 3) return [];
    return muminData.filter(function (m) {
      if (m.deleted_at) return false;
      if (digits) return String(m.its_number || m.its_id || "").indexOf(q) === 0;
      return String(m.name || "").toLowerCase().indexOf(q) >= 0;
    }).slice(0, 8);
  }, [muminData, query]);

  function openAdd(umoorId, type) {
    setAdd({ umoorId: umoorId, type: type });
    setQuery(""); setManualName(""); setManualPhone(""); setError("");
  }
  function closeAdd() { setAdd(null); setQuery(""); setManualName(""); setManualPhone(""); }

  async function save(body, label) {
    setBusy(true); setError("");
    try {
      await sbInsert("umoor_coordinators", Object.assign({ created_by: ctx.getUserEmail() }, body));
      var umoorName = (umoor.find(function (u) { return u.id === body.umoor_id; }) || {}).name || "Umoor";
      await logActivity("create", "umoor_coordinator", label + " · " + umoorName, ctx.getUserEmail());
      closeAdd();
      await load();
    } catch (e) {
      setError(e.code === "23505" ? "This person is already a coordinator for this Umoor." : (e.message || "Could not add the coordinator."));
    } finally { setBusy(false); }
  }
  function addMumin(m) {
    save({ umoor_id: add.umoorId, coordinator_type: add.type, mumin_id: m.id }, m.name || "Mumin");
  }
  function addManual() {
    var name = manualName.trim();
    if (!name) { setError("Enter the coordinator's name."); return; }
    save({ umoor_id: add.umoorId, coordinator_type: add.type, manual_name: name, manual_phone: manualPhone.trim() }, name);
  }

  async function remove(c) {
    var p = personOf(c);
    if (!window.confirm("Remove " + p.name + " as coordinator?")) return;
    setBusy(true); setError("");
    try {
      await sbDelete("umoor_coordinators", c.id);
      var umoorName = (umoor.find(function (u) { return u.id === c.umoor_id; }) || {}).name || "Umoor";
      await logActivity("delete", "umoor_coordinator", p.name + " · " + umoorName, ctx.getUserEmail());
      setCoords(function (old) { return old.filter(function (x) { return x.id !== c.id; }); });
    } catch (e) { setError(e.message || "Could not remove the coordinator."); }
    finally { setBusy(false); }
  }

  function flatRows() {
    var rows = [];
    umoor.forEach(function (u) {
      TYPES.forEach(function (t) {
        coordsFor(u.id, t.key).forEach(function (c) {
          var p = personOf(c);
          rows.push({ umoor: u.name, type: t.key === "male" ? "Male" : "Female", name: p.name, its_number: p.its, phone: p.phone, sector: p.sector });
        });
      });
    });
    return rows;
  }

  function exportExcel() {
    var rows = flatRows();
    if (!rows.length) { setError("No coordinators to export yet."); return; }
    toXLS(rows, ["umoor", "type", "name", "its_number", "phone", "sector"], "Umoor_Coordinators");
  }

  function printDirectory() {
    var body = "";
    umoor.forEach(function (u) {
      var rows = "";
      TYPES.forEach(function (t) {
        coordsFor(u.id, t.key).forEach(function (c) {
          var p = personOf(c);
          rows += "<tr><td>" + (t.key === "male" ? "Male" : "Female") + "</td><td>" + esc(p.name) + "</td><td>" + esc(p.its || "—") + "</td><td>" + esc(p.phone || "—") + "</td><td>" + esc(p.sector || "—") + "</td></tr>";
        });
      });
      body += "<section class='u'><h2>" + esc(u.name) + "</h2><div class='m'>" + esc(u.meaning) + "</div>" +
        (rows ? "<table><thead><tr><th>Type</th><th>Name</th><th>ITS</th><th>Phone</th><th>Sector</th></tr></thead><tbody>" + rows + "</tbody></table>" : "<div class='m'>No coordinators assigned.</div>") + "</section>";
    });
    var css = "@page{size:A4;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
      "body{font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;font-size:11px}" +
      "h1{font-size:18px;margin:0 0 2px}.sub{font-size:11px;color:#555;border-bottom:2px solid #b08a2e;padding-bottom:6px;margin-bottom:10px}" +
      ".u{break-inside:avoid;margin-bottom:12px}h2{font-size:13px;margin:0 0 2px;color:#8a681d}.m{font-size:10px;color:#666;margin-bottom:4px}" +
      "table{width:100%;border-collapse:collapse}th,td{border:1px solid #aaa;padding:4px 6px;text-align:left}th{background:#eee}";
    var doc = "<!doctype html><html><head><meta charset='utf-8'><title>12 Umoor — Coordinators</title><style>" + css + "</style></head><body>" +
      "<h1>Husaini Mohallah — 12 Umoor</h1><div class='sub'>Coordinators directory · Printed " + esc(new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })) + "</div>" + body + "</body></html>";
    printHtml("12 Umoor — Coordinators", doc);
  }

  function renderCoordinator(c) {
    var p = personOf(c);
    var tel = p.phone ? p.phone.replace(/[^0-9+]/g, "") : "";
    var wa = p.phone ? p.phone.replace(/[^0-9]/g, "") : "";
    return <div key={c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,.04)", flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 150 }}>
        {p.mumin
          ? <button className="btn btn-ghost btn-sm" style={{ padding: 0, border: 0, fontSize: 13, color: "#e2d9c9" }} onClick={function () { ctx.setMuminPreview(p.mumin); }}>{p.name}</button>
          : <div style={{ fontSize: 13, color: "#e2d9c9" }}>{p.name}</div>}
        <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>
          {p.its ? "ITS " + p.its : "Not in Mumin Data"}{p.sector ? " · " + p.sector : ""}{p.phone ? " · " + p.phone : ""}
        </div>
      </div>
      {p.phone && <span style={{ display: "flex", gap: 4 }}>
        <a href={"tel:" + tel} className="quick-contact-btn quick-call" title="Call">📞</a>
        <a href={"https://wa.me/" + wa} target="_blank" rel="noopener noreferrer" className="quick-contact-btn quick-wa" title="WhatsApp">💬</a>
      </span>}
      {canEdit && <button className="btn btn-danger" disabled={busy} onClick={function () { remove(c); }} title="Remove coordinator">🗑</button>}
    </div>;
  }

  function renderAddPanel(u, type) {
    if (!add || add.umoorId !== u.id || add.type !== type) {
      return canEdit ? <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={function () { openAdd(u.id, type); }}>+ Add coordinator</button> : null;
    }
    return <div style={{ marginTop: 10, padding: 12, border: "1px solid rgba(201,168,76,.18)", borderRadius: 10, background: "rgba(201,168,76,.03)" }}>
      <input autoFocus placeholder="Search Mumin by ITS (4+ digits) or name (3+ letters)" value={query} onChange={function (e) { setQuery(e.target.value); }} />
      {matches.map(function (m) {
        return <button key={m.id} className="btn btn-ghost" disabled={busy} style={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: 6, textAlign: "left" }} onClick={function () { addMumin(m); }}>
          <span>{m.name}</span><span style={{ fontSize: 11, color: "#9ca3af" }}>ITS {m.its_number || m.its_id}{m.area_sector ? " · " + m.area_sector : ""}</span>
        </button>;
      })}
      {query.trim().length >= 3 && matches.length === 0 && <div style={{ fontSize: 12, color: "#6b7280", marginTop: 8 }}>No one matches. You can type the name below instead.</div>}
      <div style={{ fontSize: 11, color: "#6b7280", margin: "12px 0 6px" }}>Not in Mumin Data? Enter the details:</div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <input style={{ flex: 1, minWidth: 140 }} placeholder="Name" value={manualName} onChange={function (e) { setManualName(e.target.value); }} />
        <input style={{ flex: 1, minWidth: 120 }} placeholder="Phone" value={manualPhone} onChange={function (e) { setManualPhone(e.target.value); }} />
        <button className="btn btn-primary btn-sm" disabled={busy || !manualName.trim()} onClick={addManual}>Add</button>
        <button className="btn btn-ghost btn-sm" disabled={busy} onClick={closeAdd}>Cancel</button>
      </div>
    </div>;
  }

  var assignedCount = coords.length;

  return <div>
    <div className="page-hdr" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
      <div>
        <div className="page-title">12 Umoor</div>
        <div className="page-sub">The twelve departments and their coordinators · {assignedCount} coordinator{assignedCount === 1 ? "" : "s"} assigned</div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>↻ Refresh</button>
        <button className="btn btn-ghost btn-sm" onClick={printDirectory} disabled={loading || !umoor.length}>🖨 Print directory</button>
        <button className="btn btn-gold btn-sm" onClick={exportExcel} disabled={loading || !umoor.length}>📊 Export Excel</button>
      </div>
    </div>

    {error && <div className="err-banner" role="alert">⚠ {error}<button className="btn btn-ghost btn-sm" style={{ marginLeft: 8 }} onClick={function () { setError(""); }}>Dismiss</button></div>}

    {loading ? <div className="loading"><Spinner /> Loading…</div> : umoor.length === 0 ? (
      <div className="card"><div className="empty"><div className="empty-icon">🏛</div><div>No Umoor found. Apply the Umoor migration, then refresh.</div></div></div>
    ) : (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 16 }}>
        {umoor.map(function (u) {
          return <div className="card" key={u.id} style={{ marginBottom: 0, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#c9a84c" }}>{u.name}</div>
            {u.meaning && <div style={{ fontSize: 12, color: "#6b7280", marginTop: 3, marginBottom: 6 }}>{u.meaning}</div>}
            {TYPES.map(function (t) {
              var list = coordsFor(u.id, t.key);
              return <div key={t.key} style={{ marginTop: 12 }}>
                <div className="preview-sec-title" style={{ marginBottom: 2 }}>{t.label} ({list.length})</div>
                {list.length === 0 ? <div style={{ fontSize: 12, color: "#4b5563", padding: "6px 0" }}>Not assigned yet.</div> : list.map(renderCoordinator)}
                {renderAddPanel(u, t.key)}
              </div>;
            })}
          </div>;
        })}
      </div>
    )}
  </div>;
}
