import { useAppContext } from "../context/AppContext.jsx";
import { getMuminAge, sortFamilyMembers } from "../lib/utils.js";
import { printElements } from "../lib/printFrame.js";

function ext(m) { return m.source_data || {}; }
function getVal(m, col, key) { return m[col] || ext(m)[key] || ""; }
function ashCount(m) {
  var raw = m.ashara_mubaraka !== undefined && m.ashara_mubaraka !== null ? m.ashara_mubaraka : ext(m).Ashara_Mubaraka;
  if (raw === null || raw === undefined || String(raw).trim() === "") return null;
  var n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export function ReportsPage() {
  var ctx = useAppContext();
  var muminData = ctx.muminData, areaSectors = ctx.areaSectors, sectorsData = ctx.sectorsData, activityLog = ctx.activityLog;
  var organisationsData = ctx.organisationsData || [], membershipsData = ctx.membershipsData || [];
  var importLogData = ctx.importLogData || [];
  var printTarget = ctx.printTarget, setPrintTarget = ctx.setPrintTarget;
  var exportReportXLS = ctx.exportReportXLS, getSectorInfo = ctx.getSectorInfo;

  var reports = [
    { id: "mumin", icon: "👤", label: "Mumin Directory", desc: "Full list of registered members", data: muminData.length + " members" },
    { id: "families", icon: "🏠", label: "Sabil Family Directory", desc: "Members grouped by Sabil No.", data: muminData.filter(function (m) { return m.sabil_no && String(m.sabil_no).trim(); }).length + " members" },
    { id: "age_groups", icon: "📊", label: "Age Group Summary", desc: "Members by age group", data: muminData.length + " members" },
    { id: "sector_summary", icon: "📍", label: "Sector Summary", desc: "Member breakdown by area sector", data: areaSectors.length + " sectors" },
    { id: "masool_directory", icon: "🧭", label: "Masool Directory", desc: "Sectors, Masool & Musaid contacts", data: sectorsData.length + " sectors" },
    { id: "occupation_directory", icon: "💼", label: "Occupation Directory", desc: "Members grouped by occupation", data: muminData.length + " members" },
    { id: "blood_group_directory", icon: "🩸", label: "Blood Group / Emergency", desc: "Blood group directory for emergencies", data: muminData.filter(function (m) { return getVal(m, "blood_group", "Blood_Group"); }).length + " with blood group on file" },
    { id: "verification_pending", icon: "✅", label: "Pending Verification", desc: "Members with unverified data or photo", data: "Data quality" },
    { id: "city_distribution", icon: "🌆", label: "City Distribution", desc: "Members grouped by city", data: muminData.length + " members" },
    { id: "marital_status_summary", icon: "💍", label: "Marital Status Summary", desc: "Breakdown by marital status", data: muminData.length + " members" },
    { id: "qualification_summary", icon: "🎓", label: "Qualification Summary", desc: "Breakdown by qualification", data: muminData.length + " members" },
    { id: "organisation_directory", icon: "🏛", label: "Organisation Directory", desc: "Members by organisation & role", data: organisationsData.length + " organisations" },
    { id: "ashara_mubaraka", icon: "🕌", label: "Ashara Mubaraka Attendance", desc: "Attendance distribution across the Jamaat", data: muminData.filter(function (m) { return ashCount(m) !== null; }).length + " with data on file" },
    { id: "ashara_mubaraka_top", icon: "🏅", label: "Ashara Mubaraka — Top Attendees", desc: "Members ranked by times attended", data: muminData.filter(function (m) { return ashCount(m) > 0; }).length + " attendees" },
    { id: "import_history", icon: "🕘", label: "Import History", desc: "Log of recent Excel synchronizations", data: importLogData.length + " runs" },
    { id: "activity_log", icon: "🕘", label: "Activity Log", desc: "History of system actions", data: activityLog.length + " entries" },
  ];

  function printReport(r) {
    setPrintTarget(r);
    setTimeout(function () {
      printElements([document.getElementById("print-header"), document.getElementById("report-print-area")], "Husaini Mohallah — " + r.label);
    }, 250);
  }

  return (
    <div>
      <div className="page-hdr no-print"><div className="page-title">Reports</div><div className="page-sub">Print and export formatted reports</div></div>
      <div className="print-header" id="print-header"><h2>Husaini Mohallah — {printTarget && printTarget.label}</h2><p>Generated: {new Date().toLocaleDateString()}</p></div>
      <div className="no-print" style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 16, marginBottom: 28 }}>
        {reports.map(function (r) {
          return <div key={r.id} className="umoor-card" style={{ cursor: "pointer", position: "relative" }} onClick={function () { printReport(r); }}>
            <button className="btn-xls-mini" title="Download as Excel" onClick={function (e) { e.stopPropagation(); exportReportXLS(r.id); }}>📊 XLS</button>
            <div style={{ fontSize: 28, marginBottom: 8 }}>{r.icon}</div><div className="umoor-name" style={{ fontSize: 14, marginBottom: 4 }}>{r.label}</div><div className="umoor-count">{r.desc}</div><div style={{ marginTop: 10, fontSize: 11, color: "#c9a84c" }}>{r.data} · Click to Print</div>
          </div>;
        })}
      </div>

      {areaSectors.length > 0 && <div className="card no-print" style={{ marginTop: 20 }}>
        <div className="card-hdr" style={{ padding: "16px 24px", borderBottom: "1px solid rgba(184,152,90,.1)" }}><span style={{ fontSize: 14, fontWeight: 600, color: "#e2d9c9" }}>Print by Area Sector</span></div>
        <div style={{ padding: 16, display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 10 }}>
          {areaSectors.map(function (s) { var count = muminData.filter(function (m) { return m.area_sector === s; }).length; return <div key={s} className="umoor-card" style={{ position: "relative" }} onClick={function () { printReport({ id: "sector", label: s + " — Mumin Directory", sector: s }); }}><button className="btn-xls-mini" title="Download as Excel" onClick={function (e) { e.stopPropagation(); exportReportXLS("sector", s); }}>📊 XLS</button><div className="umoor-name" style={{ fontSize: 12 }}>{s}</div><div className="umoor-count">{count} member{count !== 1 ? "s" : ""} · Click to Print</div></div>; })}
        </div>
      </div>}

      <div id="report-print-area" style={{ marginTop: 24 }}>
        {printTarget && printTarget.id === "mumin" && <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>ITS</th><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th><th>Address</th><th>Sector</th><th>Masool</th><th>Status</th></tr></thead><tbody>{muminData.map(function (m) { var si = getSectorInfo(m); return <tr key={m.id}><td>{m.its_number}</td><td>{m.name}</td><td>{getMuminAge(m)}</td><td>{m.gender}</td><td>{m.phone}</td><td>{m.address}</td><td>{m.area_sector || "—"}</td><td>{si.masoolName || "—"}</td><td>{m.status}</td></tr>; })}</tbody></table>}

        {printTarget && printTarget.id === "families" && (function () { var groups = {}; muminData.forEach(function (m) { if (m.sabil_no && String(m.sabil_no).trim()) { var k = String(m.sabil_no).trim(); if (!groups[k]) groups[k] = []; groups[k].push(m); } }); return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Sabil No.</th><th>Members</th><th>Names</th></tr></thead><tbody>{Object.keys(groups).sort().map(function (k) { return <tr key={k}><td>{k}</td><td>{groups[k].length}</td><td>{sortFamilyMembers(groups[k]).map(function (m) { return m.name; }).join(", ")}</td></tr>; })}</tbody></table>; })()}

        {printTarget && printTarget.id === "age_groups" && (function () { var groups = [{ label: "Children (0-15)", min: 0, max: 15 }, { label: "Youth (16-30)", min: 16, max: 30 }, { label: "Adults (31-60)", min: 31, max: 60 }, { label: "Seniors (61+)", min: 61, max: 999 }]; return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Age Group</th><th>Count</th><th>Male</th><th>Female</th></tr></thead><tbody>{groups.map(function (g) { var mem = muminData.filter(function (m) { var a = getMuminAge(m); return a !== null && a >= g.min && a <= g.max; }); var male = mem.filter(function (m) { return m.gender === "Male"; }).length; return <tr key={g.label}><td>{g.label}</td><td>{mem.length}</td><td>{male}</td><td>{mem.length - male}</td></tr>; })}</tbody></table>; })()}

        {printTarget && printTarget.id === "sector_summary" && <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Area Sector</th><th>Masool</th><th>Members</th><th>Male</th><th>Female</th></tr></thead><tbody>{areaSectors.map(function (s) { var mem = muminData.filter(function (m) { return m.area_sector === s; }); var male = mem.filter(function (m) { return m.gender === "Male"; }).length; var sec = sectorsData.find(function (x) { return x.name === s; }); var si = sec && sec.masool_its ? ctx.getMuminByIts(sec.masool_its) : null; return <tr key={s}><td>{s}</td><td>{si ? si.name : (sec && sec.masool_name) || "—"}</td><td>{mem.length}</td><td>{male}</td><td>{mem.length - male}</td></tr>; })}</tbody></table>}

        {printTarget && printTarget.id === "sector" && (function () { var mem = muminData.filter(function (m) { return m.area_sector === printTarget.sector; }); return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>ITS</th><th>Name</th><th>Age</th><th>Gender</th><th>Phone</th><th>Status</th></tr></thead><tbody>{mem.map(function (m) { return <tr key={m.id}><td>{m.its_number}</td><td>{m.name}</td><td>{getMuminAge(m)}</td><td>{m.gender}</td><td>{m.phone}</td><td>{m.status}</td></tr>; })}</tbody></table>; })()}

        {printTarget && printTarget.id === "masool_directory" && <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Sector</th><th>Masool</th><th>Masool Phone</th></tr></thead><tbody>{sectorsData.map(function (s) { var m = s.masool_its ? ctx.getMuminByIts(s.masool_its) : null; return <tr key={s.id}><td>{s.name}</td><td>{m ? m.name : (s.masool_name || "—")}</td><td>{s.masool_phone || "—"}</td></tr>; })}</tbody></table>}

        {printTarget && printTarget.id === "occupation_directory" && (function () {
          var occMap = {};
          muminData.forEach(function (m) { var occ = getVal(m, "occupation", "Occupation").trim() || "Not Specified"; if (!occMap[occ]) occMap[occ] = []; occMap[occ].push(m); });
          var keys = Object.keys(occMap).sort(function (a, b) { return occMap[b].length - occMap[a].length; });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Occupation</th><th>Count</th><th>Members</th></tr></thead><tbody>{keys.map(function (k) { return <tr key={k}><td>{k}</td><td>{occMap[k].length}</td><td style={{ fontSize: 11 }}>{occMap[k].map(function (m) { return m.name; }).join(", ")}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "blood_group_directory" && (function () {
          var rows = muminData.filter(function (m) { return getVal(m, "blood_group", "Blood_Group").trim(); })
            .sort(function (a, b) { return getVal(a, "blood_group", "Blood_Group").localeCompare(getVal(b, "blood_group", "Blood_Group")); });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Blood Group</th><th>ITS</th><th>Name</th><th>Phone</th><th>Sector</th></tr></thead><tbody>{rows.map(function (m) { return <tr key={m.id}><td>{getVal(m, "blood_group", "Blood_Group")}</td><td>{m.its_number}</td><td>{m.name}</td><td>{m.phone}</td><td>{m.area_sector || "—"}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "verification_pending" && (function () {
          var rows = muminData.map(function (m) { return { m: m, data: getVal(m, "data_verification_status", "Data_Verifcation_Status") || "Unknown", photo: getVal(m, "photo_verification_status", "Photo_Verifcation_Status") || "Unknown" }; })
            .filter(function (r) { return r.data.toLowerCase().indexOf("not") === 0 || r.photo.toLowerCase().indexOf("not") === 0 || r.data === "Unknown" || r.photo === "Unknown"; });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>ITS</th><th>Name</th><th>Data Status</th><th>Photo Status</th><th>Sector</th></tr></thead><tbody>{rows.map(function (r) { return <tr key={r.m.id}><td>{r.m.its_number}</td><td>{r.m.name}</td><td>{r.data}</td><td>{r.photo}</td><td>{r.m.area_sector || "—"}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "city_distribution" && (function () {
          var map = {}; muminData.forEach(function (m) { var c = getVal(m, "city", "City").trim() || "Not Specified"; map[c] = (map[c] || 0) + 1; });
          var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>City</th><th>Count</th></tr></thead><tbody>{keys.map(function (k) { return <tr key={k}><td>{k}</td><td>{map[k]}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "marital_status_summary" && (function () {
          var map = {}; muminData.forEach(function (m) { var s = getVal(m, "marital_status", "Marital_Status").trim() || "Not Specified"; map[s] = (map[s] || 0) + 1; });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Marital Status</th><th>Count</th></tr></thead><tbody>{Object.keys(map).sort().map(function (k) { return <tr key={k}><td>{k}</td><td>{map[k]}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "qualification_summary" && (function () {
          var map = {}; muminData.forEach(function (m) { var q = getVal(m, "qualification", "Qualification").trim() || "Not Specified"; map[q] = (map[q] || 0) + 1; });
          var keys = Object.keys(map).sort(function (a, b) { return map[b] - map[a]; });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Qualification</th><th>Count</th></tr></thead><tbody>{keys.map(function (k) { return <tr key={k}><td>{k}</td><td>{map[k]}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "organisation_directory" && (function () {
          var rows = [];
          organisationsData.forEach(function (org) {
            membershipsData.filter(function (mo) { return Number(mo.org_id) === Number(org.org_id); }).forEach(function (mo) {
              var person = muminData.find(function (m) { return Number(m.its_id) === Number(mo.its_id); });
              rows.push({ org: org.name, person: person ? person.name : "Unknown", its: person ? person.its_number : "—", role: mo.role || "—" });
            });
          });
          if (!rows.length) return <div style={{ padding: 20, color: "#6b7280", fontSize: 13 }}>No organisation memberships synced yet.</div>;
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Organisation</th><th>Member</th><th>ITS</th><th>Role</th></tr></thead><tbody>{rows.map(function (r, i) { return <tr key={i}><td>{r.org}</td><td>{r.person}</td><td>{r.its}</td><td>{r.role}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "ashara_mubaraka" && (function () {
          var buckets = [
            { label: "No Data", test: function (v) { return v === null; } },
            { label: "Never Attended (0)", test: function (v) { return v === 0; } },
            { label: "1 – 5 times", test: function (v) { return v >= 1 && v <= 5; } },
            { label: "6 – 10 times", test: function (v) { return v >= 6 && v <= 10; } },
            { label: "11 – 20 times", test: function (v) { return v >= 11 && v <= 20; } },
            { label: "21+ times", test: function (v) { return v >= 21; } },
          ];
          var recorded = muminData.map(ashCount).filter(function (c) { return c !== null; });
          var avg = recorded.length ? (recorded.reduce(function (s, c) { return s + c; }, 0) / recorded.length).toFixed(1) : "0";
          return (
            <div>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead><tr><th>Attendance Range</th><th>Count</th><th>% of Members</th></tr></thead>
                <tbody>
                  {buckets.map(function (b) {
                    var mem = muminData.filter(function (m) { return b.test(ashCount(m)); });
                    var pct = muminData.length ? ((mem.length / muminData.length) * 100).toFixed(1) : "0.0";
                    return <tr key={b.label}><td>{b.label}</td><td>{mem.length}</td><td>{pct}%</td></tr>;
                  })}
                </tbody>
              </table>
              <div style={{ marginTop: 14, fontSize: 13, color: "#6b7280" }}>
                Average attendance among members with recorded data: <strong style={{ color: "#e2d9c9" }}>{avg}</strong> times ·
                {" "}Total members: <strong style={{ color: "#e2d9c9" }}>{muminData.length}</strong>
              </div>
            </div>
          );
        })()}

        {printTarget && printTarget.id === "ashara_mubaraka_top" && (function () {
          var rows = muminData.filter(function (m) { return ashCount(m) > 0; }).sort(function (a, b) { return ashCount(b) - ashCount(a); });
          return <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Rank</th><th>ITS</th><th>Name</th><th>Sector</th><th>Times Attended</th></tr></thead><tbody>{rows.map(function (m, i) { return <tr key={m.id}><td>{i + 1}</td><td>{m.its_number}</td><td>{m.name}</td><td>{m.area_sector || "—"}</td><td>{ashCount(m)}</td></tr>; })}</tbody></table>;
        })()}

        {printTarget && printTarget.id === "import_history" && <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Date</th><th>File</th><th>By</th><th>New</th><th>Updated</th><th>Unchanged</th><th>Conflicts</th><th>Invalid</th></tr></thead><tbody>{importLogData.map(function (l) { return <tr key={l.id}><td>{l.imported_at ? new Date(l.imported_at).toLocaleString() : ""}</td><td>{l.file_name || "—"}</td><td>{l.imported_by || "—"}</td><td>{l.new_count || 0}</td><td>{l.updated_count || 0}</td><td>{l.unchanged_count || 0}</td><td>{l.conflict_count || 0}</td><td>{l.invalid_count || 0}</td></tr>; })}</tbody></table>}

        {printTarget && printTarget.id === "activity_log" && <table style={{ width: "100%", borderCollapse: "collapse" }}><thead><tr><th>Date</th><th>User</th><th>Action</th><th>Entity</th></tr></thead><tbody>{activityLog.map(function (a) { return <tr key={a.id}><td>{a.created_at ? new Date(a.created_at).toLocaleString() : ""}</td><td>{a.user_email}</td><td>{a.action}</td><td>{a.entity_type} — {a.entity_name}</td></tr>; })}</tbody></table>}
      </div>
    </div>
  );
}
