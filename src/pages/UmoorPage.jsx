import { useEffect, useMemo, useState } from "react";
import { useAppContext } from "../context/AppContext.jsx";
import { Spinner } from "../components/Shared.jsx";
import { sbGet, sbInsert, sbUpdate, sbDelete, logActivity } from "../lib/supabase.js";
import { toXLS } from "../lib/utils.js";
import { printHtml } from "../lib/printFrame.js";
import { fmtSize } from "../lib/umb.js";
import { getPhotoUrl } from "../lib/storage.js";
import { ACCEPT_ATTR, listUmoorFiles, uploadUmoorFile, deleteUmoorFile, getUmoorFileUrl, downloadUmoorFile } from "../lib/umoorFiles.js";

// kind: male / female coordinators live in umoor_coordinators, members in umoor_members.
var KINDS = [
  { key: "male", label: "Male coordinators", single: "Male coordinator", short: "Male" },
  { key: "female", label: "Female coordinators", single: "Female coordinator", short: "Female" },
  { key: "member", label: "Members", single: "Member", short: "Member" },
];
function tableOf(kind) { return kind === "member" ? "umoor_members" : "umoor_coordinators"; }
function roleLabel(kind) { return (KINDS.filter(function (k) { return k.key === kind; })[0] || {}).single || kind; }

function esc(v) {
  return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function UmoorPage() {
  var ctx = useAppContext();
  var canEdit = !!ctx.canEdit;
  var muminData = ctx.muminData || [];

  var [umoor, setUmoor] = useState([]);
  var [coords, setCoords] = useState([]);
  var [members, setMembers] = useState([]);
  var [loading, setLoading] = useState(true);
  var [busy, setBusy] = useState(false);
  var [error, setError] = useState("");
  var [notice, setNotice] = useState("");
  var [view, setView] = useState("cards"); // cards | list
  var [openMembers, setOpenMembers] = useState({}); // umoor id -> true
  var [panel, setPanel] = useState(null); // { umoorId, kind, linkId }
  var [query, setQuery] = useState("");
  var [manualName, setManualName] = useState("");
  var [manualPhone, setManualPhone] = useState("");
  var [bulkText, setBulkText] = useState("");
  var [fUmoor, setFUmoor] = useState("");
  var [fRole, setFRole] = useState("");
  var [fText, setFText] = useState("");
  var [files, setFiles] = useState([]);
  var [filesReady, setFilesReady] = useState(true);
  var [openFiles, setOpenFiles] = useState({}); // umoor id -> true
  var [upl, setUpl] = useState({}); // umoor id -> { file, title }
  var [fileKey, setFileKey] = useState(0);
  var [printOptionsOpen, setPrintOptionsOpen] = useState(false);
  var [printOptions, setPrintOptions] = useState({ photos: true, its: true, phone: true, sector: true, role: true, meaning: true, umoorId: "all" });

  var byId = useMemo(function () {
    var map = {};
    muminData.forEach(function (m) { map[String(m.id)] = m; });
    return map;
  }, [muminData]);
  var byIts = useMemo(function () {
    var map = {};
    muminData.forEach(function (m) {
      if (m.deleted_at) return;
      if (m.its_number) map[String(m.its_number).trim()] = m;
      if (m.its_id) map[String(m.its_id).trim()] = m;
    });
    return map;
  }, [muminData]);

  async function load() {
    setLoading(true); setError("");
    try {
      var result = await Promise.all([
        sbGet("umoor", "select=*&order=sort_order.asc"),
        sbGet("umoor_coordinators", "select=*&order=created_at.asc"),
        sbGet("umoor_members", "select=*&order=created_at.asc"),
      ]);
      setUmoor(Array.isArray(result[0]) ? result[0] : []);
      setCoords(Array.isArray(result[1]) ? result[1] : []);
      setMembers(Array.isArray(result[2]) ? result[2] : []);
      // Files are optional: the rest of the page still works until the files migration is applied.
      try { setFiles(await listUmoorFiles()); setFilesReady(true); }
      catch (_e) { setFiles([]); setFilesReady(false); }
    } catch (e) {
      setError("Could not load the 12 Umoor. " + (e.message || "Check that both Umoor migrations have been applied."));
    } finally { setLoading(false); }
  }
  useEffect(function () { load(); }, []);

  // Every coordinator and member in one list, tagged with its kind.
  var people = useMemo(function () {
    return coords.map(function (c) { return Object.assign({}, c, { kind: c.coordinator_type }); })
      .concat(members.map(function (m) { return Object.assign({}, m, { kind: "member" }); }));
  }, [coords, members]);

  function umoorName(id) { return (umoor.filter(function (u) { return u.id === id; })[0] || {}).name || "Umoor"; }

  // A person is either a Mumin record or a typed-in name and phone.
  function personOf(c) {
    if (c.mumin_id) {
      var m = byId[String(c.mumin_id)];
      if (m) return { name: m.name || "Unnamed", its: m.its_number || m.its_id || "", phone: m.phone || m.whatsapp_no || "", sector: m.area_sector || "", mumin: m };
      return { name: c.manual_name || "Record no longer available", its: "", phone: c.manual_phone || "", sector: "", mumin: null };
    }
    return { name: c.manual_name, its: "", phone: c.manual_phone || "", sector: "", mumin: null };
  }

  function peopleFor(umoorId, kind) {
    return people.filter(function (c) { return c.umoor_id === umoorId && c.kind === kind; });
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

  function openPanel(umoorId, kind, linkId) {
    setPanel({ umoorId: umoorId, kind: kind, linkId: linkId || null });
    setQuery(""); setManualName(""); setManualPhone(""); setBulkText(""); setError(""); setNotice("");
    if (kind === "member") setOpenMembers(function (o) { var n = Object.assign({}, o); n[umoorId] = true; return n; });
  }
  function closePanel() { setPanel(null); setQuery(""); setManualName(""); setManualPhone(""); setBulkText(""); }

  async function insertPerson(kind, umoorId, fields, label) {
    setBusy(true); setError("");
    try {
      var body = Object.assign({ umoor_id: umoorId, created_by: ctx.getUserEmail() }, fields);
      if (kind !== "member") body.coordinator_type = kind;
      await sbInsert(tableOf(kind), body, false);
      await logActivity("create", "umoor_" + (kind === "member" ? "member" : "coordinator"), label + " · " + umoorName(umoorId), ctx.getUserEmail());
      closePanel();
      await load();
    } catch (e) {
      setError(e.code === "23505" ? "This person is already on this list for this Umoor." : (e.message || "Could not add the person."));
    } finally { setBusy(false); }
  }
  function pickMumin(m) {
    if (!panel) return;
    if (panel.linkId) { linkRecord(panel, m); return; }
    insertPerson(panel.kind, panel.umoorId, { mumin_id: m.id }, m.name || "Mumin");
  }
  function addManual() {
    var name = manualName.trim();
    if (!name) { setError("Enter the person's name."); return; }
    insertPerson(panel.kind, panel.umoorId, { manual_name: name, manual_phone: manualPhone.trim() }, name);
  }

  // Attach a Mumin Data record to a person who was entered by name only (e.g. loaded from the chart).
  async function linkRecord(p, m) {
    setBusy(true); setError("");
    try {
      await sbUpdate(tableOf(p.kind), p.linkId, { mumin_id: m.id });
      await logActivity("update", "umoor_" + (p.kind === "member" ? "member" : "coordinator"), "Linked " + (m.name || "Mumin") + " · " + umoorName(p.umoorId), ctx.getUserEmail());
      closePanel();
      await load();
    } catch (e) {
      setError(e.code === "23505" ? "That Mumin is already on this list for this Umoor." : (e.message || "Could not link the record."));
    } finally { setBusy(false); }
  }

  // Add many members at once from pasted ITS numbers.
  async function addBulk() {
    if (!panel) return;
    var tokens = bulkText.split(/[\s,;]+/).filter(Boolean);
    var seen = {}, unique = [];
    tokens.forEach(function (t) { if (!seen[t]) { seen[t] = true; unique.push(t); } });
    if (!unique.length) { setError("Paste one or more ITS numbers first."); return; }
    var already = {};
    peopleFor(panel.umoorId, "member").forEach(function (x) { if (x.mumin_id) already[String(x.mumin_id)] = true; });
    var rows = [], notFound = [], dupes = 0;
    unique.forEach(function (its) {
      var m = byIts[its];
      if (!m) { notFound.push(its); return; }
      if (already[String(m.id)]) { dupes++; return; }
      already[String(m.id)] = true;
      rows.push({ umoor_id: panel.umoorId, mumin_id: m.id, created_by: ctx.getUserEmail() });
    });
    setBusy(true); setError("");
    try {
      if (rows.length) {
        await sbInsert("umoor_members", rows, false);
        await logActivity("create", "umoor_member", rows.length + " members · " + umoorName(panel.umoorId), ctx.getUserEmail());
      }
      var msg = rows.length + " member" + (rows.length === 1 ? "" : "s") + " added";
      if (dupes) msg += " · " + dupes + " already on the list";
      if (notFound.length) msg += " · not found in Mumin Data: " + notFound.slice(0, 10).join(", ") + (notFound.length > 10 ? "…" : "");
      closePanel();
      await load();
      setNotice(msg + ".");
    } catch (e) { setError(e.message || "Could not add the members."); }
    finally { setBusy(false); }
  }

  async function remove(c) {
    var p = personOf(c);
    if (!window.confirm("Remove " + p.name + " from " + umoorName(c.umoor_id) + " (" + roleLabel(c.kind).toLowerCase() + ")?")) return;
    setBusy(true); setError("");
    try {
      await sbDelete(tableOf(c.kind), c.id);
      await logActivity("delete", "umoor_" + (c.kind === "member" ? "member" : "coordinator"), p.name + " · " + umoorName(c.umoor_id), ctx.getUserEmail());
      if (c.kind === "member") setMembers(function (old) { return old.filter(function (x) { return x.id !== c.id; }); });
      else setCoords(function (old) { return old.filter(function (x) { return x.id !== c.id; }); });
    } catch (e) { setError(e.message || "Could not remove this person."); }
    finally { setBusy(false); }
  }

  function filesFor(umoorId) { return files.filter(function (f) { return f.umoor_id === umoorId; }); }
  function setUp(umoorId, patch) {
    setUpl(function (o) { var n = Object.assign({}, o); n[umoorId] = Object.assign({}, o[umoorId] || {}, patch); return n; });
  }
  async function uploadFor(u) {
    var st = upl[u.id] || {};
    if (!st.file) { setError("Choose a file to upload."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      var row = await uploadUmoorFile({ umoorId: u.id, umoorName: u.name, file: st.file, title: st.title, userEmail: ctx.getUserEmail() });
      setFiles(function (old) { return [row].concat(old); });
      setUpl(function (o) { var n = Object.assign({}, o); delete n[u.id]; return n; });
      setFileKey(function (k) { return k + 1; });
      setNotice("File added to " + u.name + ".");
    } catch (e) { setError(e.message || "Upload failed."); }
    finally { setBusy(false); }
  }
  async function viewFile(f) {
    var w = window.open("", "_blank");
    if (!w) { setError("Allow pop-ups to view files."); return; }
    try { w.location.href = await getUmoorFileUrl(f); }
    catch (e) { try { w.close(); } catch (_e) {} setError(e.message || "Could not open the file."); }
  }
  async function downloadFile(f) {
    try { await downloadUmoorFile(f); } catch (e) { setError(e.message || "Download failed."); }
  }
  async function removeFile(f) {
    if (!window.confirm("Delete " + (f.title || f.file_name) + "? This cannot be undone.")) return;
    setBusy(true); setError("");
    try {
      await deleteUmoorFile(f, umoorName(f.umoor_id), ctx.getUserEmail());
      setFiles(function (old) { return old.filter(function (x) { return x.id !== f.id; }); });
    } catch (e) { setError(e.message || "Could not delete the file."); }
    finally { setBusy(false); }
  }

  // Ordered flat list used by the list view, the Excel export and the print directory.
  function orderedRows() {
    var rows = [];
    umoor.forEach(function (u) {
      KINDS.forEach(function (k) {
        peopleFor(u.id, k.key).map(function (c) { return { c: c, p: personOf(c) }; })
          .sort(function (a, b) { return String(a.p.name).localeCompare(String(b.p.name)); })
          .forEach(function (x) { rows.push({ umoorId: u.id, umoor: u.name, kind: k.key, role: k.single, c: x.c, p: x.p }); });
      });
    });
    return rows;
  }

  function exportExcel() {
    var rows = orderedRows().map(function (r) {
      return { umoor: r.umoor, role: r.role, name: r.p.name, its_number: r.p.its, phone: r.p.phone, sector: r.p.sector };
    });
    if (!rows.length) { setError("Nothing to export yet."); return; }
    toXLS(rows, ["umoor", "role", "name", "its_number", "phone", "sector"], "Umoor_Coordinators_and_Members");
  }

  async function printDirectory(options) {
    var opts = Object.assign({ photos: true, its: true, phone: true, sector: true, role: true, meaning: true, umoorId: "all" }, options || {});
    var all = orderedRows().filter(function (r) { return opts.umoorId === "all" || String(r.umoorId) === String(opts.umoorId); });
    var printableRows = opts.photos ? await Promise.all(all.map(async function (r) {
      var photo = r.p.mumin && r.p.mumin.photo_url ? await getPhotoUrl(r.p.mumin.photo_url) : null;
      return Object.assign({}, r, { photoUrl: photo });
    })) : all;
    var body = "";
    umoor.filter(function (u) { return opts.umoorId === "all" || String(u.id) === String(opts.umoorId); }).forEach(function (u) {
      var rows = printableRows.filter(function (r) { return r.umoorId === u.id; }).map(function (r) {
        var cells = [];
        if (opts.photos) cells.push(r.photoUrl ? "<img class='profile-photo' src='" + esc(r.photoUrl) + "' alt=''>" : "<span class='photo-empty'>—</span>");
        if (opts.role) cells.push(esc(r.role));
        cells.push(esc(r.p.name));
        if (opts.its) cells.push(esc(r.p.its || "—"));
        if (opts.phone) cells.push(esc(r.p.phone || "—"));
        if (opts.sector) cells.push(esc(r.p.sector || "—"));
        return "<tr>" + cells.map(function (v) { return "<td>" + v + "</td>"; }).join("") + "</tr>";
      }).join("");
      var headings = [];
      if (opts.photos) headings.push("Photo");
      if (opts.role) headings.push("Role");
      headings.push("Name");
      if (opts.its) headings.push("ITS");
      if (opts.phone) headings.push("Phone");
      if (opts.sector) headings.push("Sector");
      body += "<section class='u'><h2>" + esc(u.name) + "</h2>" + (opts.meaning && u.meaning ? "<div class='m'>" + esc(u.meaning) + "</div>" : "") +
        (rows ? "<table><thead><tr>" + headings.map(function (v) { return "<th>" + v + "</th>"; }).join("") + "</tr></thead><tbody>" + rows + "</tbody></table>" : "<div class='m'>No one assigned yet.</div>") + "</section>";
    });
    var css = "@page{size:A4;margin:12mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
      "body{font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;font-size:11px}" +
      "h1{font-size:18px;margin:0 0 2px}.sub{font-size:11px;color:#555;border-bottom:2px solid #b08a2e;padding-bottom:6px;margin-bottom:10px}" +
      ".u{margin-bottom:12px}h2{font-size:13px;margin:0 0 2px;color:#8a681d;break-after:avoid}.m{font-size:10px;color:#666;margin-bottom:4px}" +
      "table{width:100%;border-collapse:collapse;table-layout:fixed}thead{display:table-header-group}tr{break-inside:avoid}th,td{border:1px solid #aaa;padding:4px 5px;text-align:left;vertical-align:middle;overflow-wrap:anywhere}th{background:#eee}" +
      ".profile-photo{display:block;width:42px;height:48px;object-fit:cover;border-radius:3px}.photo-empty{color:#aaa}";
    var doc = "<!doctype html><html><head><meta charset='utf-8'><title>12 Umoor — Coordinators and Members</title><style>" + css + "</style></head><body>" +
      "<h1>Husaini Mohallah — 12 Umoor</h1><div class='sub'>Coordinators and members · Printed " + esc(new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "long", year: "numeric" })) + "</div>" + body + "</body></html>";
    printHtml("12 Umoor — Coordinators and Members", doc, { manual: true });
  }

  function renderPerson(c) {
    var p = personOf(c);
    var tel = p.phone ? p.phone.replace(/[^0-9+]/g, "") : "";
    var wa = p.phone ? p.phone.replace(/[^0-9]/g, "") : "";
    return <div key={c.kind + c.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,.04)", flexWrap: "wrap" }}>
      <div style={{ flex: 1, minWidth: 150 }}>
        {p.mumin
          ? <button className="btn btn-ghost btn-sm" style={{ padding: 0, border: 0, fontSize: 13, color: "#e2d9c9" }} onClick={function () { ctx.setMuminPreview(p.mumin); }}>{p.name}</button>
          : <div style={{ fontSize: 13, color: "#e2d9c9" }}>{p.name}</div>}
        <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>
          {p.its ? "ITS " + p.its : "Not linked to Mumin Data"}{p.sector ? " · " + p.sector : ""}{p.phone ? " · " + p.phone : ""}
        </div>
      </div>
      {p.phone && <span style={{ display: "flex", gap: 4 }}>
        <a href={"tel:" + tel} className="quick-contact-btn quick-call" title="Call">📞</a>
        <a href={"https://wa.me/" + wa} target="_blank" rel="noopener noreferrer" className="quick-contact-btn quick-wa" title="WhatsApp">💬</a>
      </span>}
      {canEdit && !c.mumin_id && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={function () { openPanel(c.umoor_id, c.kind, c.id); }}>Link to Mumin</button>}
      {canEdit && <button className="btn btn-danger" disabled={busy} onClick={function () { remove(c); }} title="Remove">🗑</button>}
    </div>;
  }

  function renderPanel(u, kind) {
    var open = panel && panel.umoorId === u.id && panel.kind === kind;
    if (!open) {
      return canEdit ? <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={function () { openPanel(u.id, kind); }}>{kind === "member" ? "+ Add member" : "+ Add coordinator"}</button> : null;
    }
    var linking = !!panel.linkId;
    return <div style={{ marginTop: 10, padding: 12, border: "1px solid rgba(201,168,76,.18)", borderRadius: 10, background: "rgba(201,168,76,.03)" }}>
      {linking && <div style={{ fontSize: 12, color: "#c9a84c", marginBottom: 8 }}>Search the Mumin record to link to this person.</div>}
      <input autoFocus placeholder="Search Mumin by ITS (4+ digits) or name (3+ letters)" value={query} onChange={function (e) { setQuery(e.target.value); }} />
      {matches.map(function (m) {
        return <button key={m.id} className="btn btn-ghost" disabled={busy} style={{ display: "flex", justifyContent: "space-between", width: "100%", marginTop: 6, textAlign: "left" }} onClick={function () { pickMumin(m); }}>
          <span>{m.name}</span><span style={{ fontSize: 11, color: "#9ca3af" }}>ITS {m.its_number || m.its_id}{m.area_sector ? " · " + m.area_sector : ""}</span>
        </button>;
      })}
      {query.trim().length >= 3 && matches.length === 0 && <div style={{ fontSize: 12, color: "#6b7280", marginTop: 8 }}>No one matches that search.</div>}
      {!linking && <div>
        <div style={{ fontSize: 11, color: "#6b7280", margin: "12px 0 6px" }}>Not in Mumin Data? Enter the details:</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <input style={{ flex: 1, minWidth: 140 }} placeholder="Name" value={manualName} onChange={function (e) { setManualName(e.target.value); }} />
          <input style={{ flex: 1, minWidth: 120 }} placeholder="Phone" value={manualPhone} onChange={function (e) { setManualPhone(e.target.value); }} />
          <button className="btn btn-primary btn-sm" disabled={busy || !manualName.trim()} onClick={addManual}>Add</button>
        </div>
        {kind === "member" && <div>
          <div style={{ fontSize: 11, color: "#6b7280", margin: "12px 0 6px" }}>Or add many at once — paste ITS numbers (separated by commas, spaces or new lines):</div>
          <textarea rows={3} value={bulkText} onChange={function (e) { setBulkText(e.target.value); }} placeholder={"20309520, 30336904\n30336905"} />
          <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }} disabled={busy || !bulkText.trim()} onClick={addBulk}>Add all</button>
        </div>}
      </div>}
      <div style={{ marginTop: 10 }}><button className="btn btn-ghost btn-sm" disabled={busy} onClick={closePanel}>Cancel</button></div>
    </div>;
  }

  var coordinatorCount = coords.length, memberCount = members.length;

  var listRows = orderedRows().filter(function (r) {
    if (fUmoor && String(r.umoorId) !== fUmoor) return false;
    if (fRole && r.kind !== fRole) return false;
    var t = fText.trim().toLowerCase();
    if (!t) return true;
    return String(r.p.name || "").toLowerCase().indexOf(t) >= 0 || String(r.p.its || "").indexOf(t) >= 0 || String(r.p.phone || "").replace(/\s/g, "").indexOf(t.replace(/\s/g, "")) >= 0;
  });

  return <div>
    <div className="page-hdr" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
      <div>
        <div className="page-title">12 Umoor</div>
        <div className="page-sub">{coordinatorCount} coordinator{coordinatorCount === 1 ? "" : "s"} · {memberCount} member{memberCount === 1 ? "" : "s"} across the twelve departments</div>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button className={"btn btn-sm " + (view === "cards" ? "btn-gold" : "btn-ghost")} onClick={function () { setView("cards"); }}>By Umoor</button>
        <button className={"btn btn-sm " + (view === "list" ? "btn-gold" : "btn-ghost")} onClick={function () { setView("list"); }}>All people</button>
        <button className="btn btn-ghost btn-sm" onClick={load} disabled={loading}>↻ Refresh</button>
        <button className="btn btn-ghost btn-sm" onClick={function () { setPrintOptionsOpen(true); }} disabled={loading || !umoor.length}>🖨 Print</button>
        <button className="btn btn-gold btn-sm" onClick={exportExcel} disabled={loading || !umoor.length}>📊 Excel</button>
      </div>
    </div>

    {printOptionsOpen && <div style={{ position: "fixed", inset: 0, zIndex: 1000, background: "rgba(0,0,0,.72)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={function (e) { if (e.target === e.currentTarget) setPrintOptionsOpen(false); }}>
      <div className="card" role="dialog" aria-modal="true" aria-label="12 Umoor print options" style={{ width: "min(100%, 460px)", maxHeight: "90vh", overflowY: "auto", padding: 20 }}>
        <div style={{ fontSize: 17, fontWeight: 700, marginBottom: 4 }}>Print options</div>
        <div style={{ fontSize: 12, color: "#9ca3af", marginBottom: 14 }}>Choose what to include in the 12 Umoor directory.</div>
        <label style={{ display: "block", fontSize: 12, marginBottom: 6 }}>Umoor to print</label>
        <select value={printOptions.umoorId} onChange={function (e) { setPrintOptions(function (o) { return Object.assign({}, o, { umoorId: e.target.value }); }); }} style={{ width: "100%", marginBottom: 14 }}>
          <option value="all">All 12 Umoor</option>
          {umoor.map(function (u) { return <option key={u.id} value={String(u.id)}>{u.name}</option>; })}
        </select>
        <div style={{ fontSize: 12, fontWeight: 600, marginBottom: 8 }}>Include in print</div>
        {[["photos","Profile photos"],["role","Role / designation"],["its","ITS number"],["phone","Phone number"],["sector","Sector"],["meaning","Umoor description"]].map(function (item) {
          return <label key={item[0]} style={{ display: "flex", flexDirection: "row", alignItems: "center", justifyContent: "flex-start", gap: 10, width: "100%", boxSizing: "border-box", padding: "8px 0", margin: 0, fontSize: 13, lineHeight: 1.4, color: "#e2d9c9", textTransform: "none", letterSpacing: 0, textAlign: "left", cursor: "pointer" }}>
            <input type="checkbox" style={{ flex: "0 0 16px", width: 16, height: 16, margin: 0, padding: 0, accentColor: "#c9a84c" }} checked={!!printOptions[item[0]]} onChange={function (e) { var key = item[0], value = e.target.checked; setPrintOptions(function (o) { var next = Object.assign({}, o); next[key] = value; return next; }); }} />
            <span style={{ display: "block", flex: "1 1 auto", minWidth: 0 }}>{item[1]}</span>
          </label>;
        })}
        <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 16, flexWrap: "wrap" }}>
          <button className="btn btn-ghost btn-sm" onClick={function () { setPrintOptionsOpen(false); }}>Cancel</button>
          <button className="btn btn-gold btn-sm" onClick={function () { setPrintOptionsOpen(false); printDirectory(printOptions).catch(function (e) { setError(e.message || "Could not prepare print preview."); }); }}>Continue to print preview</button>
        </div>
      </div>
    </div>}

    {error && <div className="err-banner" role="alert">⚠ {error}<button className="btn btn-ghost btn-sm" style={{ marginLeft: 8 }} onClick={function () { setError(""); }}>Dismiss</button></div>}
    {notice && <div className="vajebaat-notice" role="status">{notice}<button onClick={function () { setNotice(""); }} aria-label="Dismiss">×</button></div>}

    {loading ? <div className="loading"><Spinner /> Loading…</div> : umoor.length === 0 ? (
      <div className="card"><div className="empty"><div className="empty-icon">🏛</div><div>No Umoor found. Apply both Umoor migrations, then refresh.</div></div></div>
    ) : view === "list" ? (
      <div className="card">
        <div className="toolbar">
          <select value={fUmoor} onChange={function (e) { setFUmoor(e.target.value); }} style={{ maxWidth: 240 }}>
            <option value="">All Umoor</option>
            {umoor.map(function (u) { return <option key={u.id} value={String(u.id)}>{u.name}</option>; })}
          </select>
          <select value={fRole} onChange={function (e) { setFRole(e.target.value); }} style={{ maxWidth: 200 }}>
            <option value="">All roles</option>
            {KINDS.map(function (k) { return <option key={k.key} value={k.key}>{k.single}</option>; })}
          </select>
          <input value={fText} onChange={function (e) { setFText(e.target.value); }} placeholder="Search name, ITS or phone" style={{ maxWidth: 260 }} />
          <span style={{ fontSize: 12, color: "#6b7280" }}>{listRows.length} shown</span>
        </div>
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead><tr><th>Umoor</th><th>Role</th><th>Name</th><th>ITS</th><th>Phone</th><th>Sector</th>{canEdit && <th></th>}</tr></thead>
            <tbody>
              {listRows.length === 0 && <tr><td colSpan={canEdit ? 7 : 6} className="empty">No one matches these filters.</td></tr>}
              {listRows.map(function (r) {
                return <tr key={r.kind + r.c.id}>
                  <td>{r.umoor}</td><td>{r.role}</td>
                  <td style={{ fontWeight: 500 }}>{r.p.mumin ? <button className="btn btn-ghost btn-sm" style={{ padding: 0, border: 0, color: "#e2d9c9" }} onClick={function () { ctx.setMuminPreview(r.p.mumin); }}>{r.p.name}</button> : r.p.name}</td>
                  <td>{r.p.its ? <span className="file-no">{r.p.its}</span> : <span style={{ color: "#6b7280" }}>not linked</span>}</td>
                  <td>{r.p.phone || "—"}</td><td>{r.p.sector || "—"}</td>
                  {canEdit && <td><div className="act-col">{!r.c.mumin_id && <button className="btn btn-ghost btn-sm" onClick={function () { setView("cards"); openPanel(r.c.umoor_id, r.c.kind, r.c.id); }}>Link</button>}<button className="btn btn-danger" disabled={busy} onClick={function () { remove(r.c); }}>🗑</button></div></td>}
                </tr>;
              })}
            </tbody>
          </table>
        </div>
      </div>
    ) : (
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 16 }}>
        {umoor.map(function (u) {
          var memberList = peopleFor(u.id, "member");
          var membersOpen = !!openMembers[u.id] || (panel && panel.umoorId === u.id && panel.kind === "member");
          var fileList = filesFor(u.id);
          var filesOpen = !!openFiles[u.id];
          var st = upl[u.id] || {};
          return <div className="card" key={u.id} style={{ marginBottom: 0, padding: 18 }}>
            <div style={{ fontSize: 15, fontWeight: 600, color: "#c9a84c" }}>{u.name}</div>
            {u.meaning && <div style={{ fontSize: 12, color: "#6b7280", marginTop: 3, marginBottom: 6 }}>{u.meaning}</div>}
            {["male", "female"].map(function (kind) {
              var list = peopleFor(u.id, kind);
              return <div key={kind} style={{ marginTop: 12 }}>
                <div className="preview-sec-title" style={{ marginBottom: 2 }}>{roleLabel(kind) + "s"} ({list.length})</div>
                {list.length === 0 ? <div style={{ fontSize: 12, color: "#4b5563", padding: "6px 0" }}>Not assigned yet.</div> : list.map(renderPerson)}
                {renderPanel(u, kind)}
              </div>;
            })}
            <div style={{ marginTop: 14, borderTop: "1px solid rgba(201,168,76,.12)", paddingTop: 10 }}>
              <button className="preview-sec-title" style={{ background: "transparent", border: 0, padding: 0, cursor: "pointer", width: "100%", textAlign: "left", color: "#c9a84c", marginBottom: 2 }}
                onClick={function () { setOpenMembers(function (o) { var n = Object.assign({}, o); n[u.id] = !o[u.id]; return n; }); }}>
                {membersOpen ? "▾" : "▸"} Members ({memberList.length})
              </button>
              {membersOpen && <div>
                {memberList.length === 0 ? <div style={{ fontSize: 12, color: "#4b5563", padding: "6px 0" }}>No members added yet.</div> : memberList.map(renderPerson)}
                {renderPanel(u, "member")}
              </div>}
            </div>
            <div style={{ marginTop: 14, borderTop: "1px solid rgba(201,168,76,.12)", paddingTop: 10 }}>
              <button className="preview-sec-title" style={{ background: "transparent", border: 0, padding: 0, cursor: "pointer", width: "100%", textAlign: "left", color: "#c9a84c", marginBottom: 2 }}
                onClick={function () { setOpenFiles(function (o) { var n = Object.assign({}, o); n[u.id] = !o[u.id]; return n; }); }}>
                {filesOpen ? "▾" : "▸"} Files ({fileList.length})
              </button>
              {filesOpen && <div>
                {!filesReady && <div style={{ fontSize: 12, color: "#fbbf24", padding: "6px 0" }}>Files are not set up yet. Apply the 20261208_umoor_documents migration, then refresh.</div>}
                {filesReady && fileList.length === 0 && <div style={{ fontSize: 12, color: "#4b5563", padding: "6px 0" }}>No files uploaded yet.</div>}
                {fileList.map(function (f) {
                  return <div key={f.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "8px 0", borderBottom: "1px solid rgba(255,255,255,.04)", flexWrap: "wrap" }}>
                    <div style={{ flex: 1, minWidth: 150 }}>
                      <div style={{ fontSize: 13, color: "#e2d9c9", overflowWrap: "anywhere" }}>{f.title || f.file_name}</div>
                      <div style={{ fontSize: 11, color: "#6b7280", overflowWrap: "anywhere" }}>{f.title ? f.file_name + " · " : ""}{fmtSize(f.size_bytes)} · {f.created_at ? new Date(f.created_at).toLocaleDateString("en-IN") : ""}{f.uploaded_by ? " · " + f.uploaded_by : ""}</div>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={function () { viewFile(f); }}>View</button>
                    <button className="btn btn-ghost btn-sm" onClick={function () { downloadFile(f); }}>Download</button>
                    {canEdit && <button className="btn btn-danger" disabled={busy} onClick={function () { removeFile(f); }} title="Delete file">🗑</button>}
                  </div>;
                })}
                {canEdit && filesReady && <div style={{ marginTop: 10, display: "flex", flexDirection: "column", gap: 8 }}>
                  <input placeholder="Title (optional), e.g. Minutes of meeting" value={st.title || ""} onChange={function (e) { setUp(u.id, { title: e.target.value }); }} />
                  <input key={fileKey} type="file" accept={ACCEPT_ATTR} onChange={function (e) { setUp(u.id, { file: (e.target.files && e.target.files[0]) || null }); }} />
                  <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                    <button className="btn btn-primary btn-sm" disabled={busy || !st.file} onClick={function () { uploadFor(u); }}>{busy ? "Working…" : "Upload file"}</button>
                    <span style={{ fontSize: 11, color: "#6b7280" }}>JPG, PNG, WebP (compressed), PDF, Word, Excel or PowerPoint, up to 5 MB.</span>
                  </div>
                </div>}
              </div>}
            </div>
          </div>;
        })}
      </div>
    )}
  </div>;
}
