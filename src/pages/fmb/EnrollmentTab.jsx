import React, { useState, useEffect } from 'react';
import { dbGet, dbGetAll, dbPost, dbPatch, MUMIN, mSelect, today } from './fmbApi';
import { useFmb } from './FmbContext';
import { downloadCsv } from './fmbFormat';

var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
var EMPTY = { thali_no: '', thali_type_id: '', is_regular: true, days: [], reason: '' };

export default function EnrollmentTab() {
  var f = useFmb();
  var [rows, setRows] = useState([]);
  var [filter, setFilter] = useState('');
  var [find, setFind] = useState('');
  var [found, setFound] = useState([]);
  var [pick, setPick] = useState(null);
  var [form, setForm] = useState(EMPTY);

  async function load() {
    try {
      setRows(await dbGetAll('fmb_enrollment?deleted_at=is.null&select=*,' + mSelect() + ',type:fmb_thali_type(name)&order=thali_no'));
    } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { load(); }, []);

  function upd(k, v) { var n = Object.assign({}, form); n[k] = v; setForm(n); }
  function toggleDay(i) {
    var d = form.days.indexOf(i) >= 0 ? form.days.filter(function (x) { return x !== i; }) : form.days.concat([i]);
    upd('days', d);
  }

  async function search() {
    var t = find.trim();
    if (!t) return;
    var cond = isNaN(Number(t)) ? MUMIN.name + '=ilike.*' + encodeURIComponent(t) + '*' : MUMIN.its + '=eq.' + t;
    try {
      setFound(await dbGet('mumin_data?deleted_at=is.null&' + cond + '&limit=10&select=id,' + MUMIN.name + ',' + MUMIN.its + ',' + MUMIN.sector));
    } catch (e) { f.setMsg(e.message); }
  }

  async function add() {
    if (!pick || !form.thali_type_id) { f.setMsg('Pick a member and a thali size'); return; }
    try {
      await dbPost('fmb_enrollment', [{
        mumin_id: pick.id,
        thali_no: form.thali_no.trim() || null,
        thali_type_id: Number(form.thali_type_id),
        is_regular: form.is_regular,
        thali_days: form.is_regular ? null : form.days,
        not_taking_reason: form.reason || null,
        started_on: today()
      }]);
      setPick(null); setForm(EMPTY); setFound([]); setFind(''); f.setMsg(''); load();
    } catch (e) { f.setMsg(e.message); }
  }

  async function change(id, patch) {
    try { await dbPatch('fmb_enrollment?id=eq.' + id, patch); load(); } catch (e) { f.setMsg(e.message); }
  }

  function exportEnrollments() {
    var data = [['Thali No', 'Name', 'ITS', 'Sector', 'Thali Size', 'Schedule', 'Active', 'Started On', 'Ended On', 'Reason']];
    shown.forEach(function (r) {
      var m = r.mumin || {};
      var schedule = r.is_regular ? 'Daily' : (r.thali_days || []).map(function (d) { return DAYS[d]; }).join(', ');
      data.push([r.thali_no, m[MUMIN.name], m[MUMIN.its], m[MUMIN.sector],
        r.type && r.type.name, schedule, r.active ? 'Yes' : 'No',
        r.started_on, r.ended_on, r.not_taking_reason]);
    });
    downloadCsv('fmb-enrollments.csv', data);
    f.setMsg('Exported ' + shown.length + ' enrollment records');
  }

  var shown = rows.filter(function (r) {
    var t = filter.trim().toLowerCase();
    if (!t) return true;
    var m = r.mumin || {};
    return String(m[MUMIN.name] || '').toLowerCase().indexOf(t) >= 0 ||
      String(m[MUMIN.its] || '').indexOf(t) >= 0 ||
      String(r.thali_no || '').toLowerCase().indexOf(t) >= 0;
  });

  return (
    <div>
      <div className="fmb-card">
        <h3>Enroll a family</h3>
        <div className="fmb-row">
          <input placeholder="Search member by name or ITS no." value={find} onChange={function (e) { setFind(e.target.value); }}
            onKeyDown={function (e) { if (e.key === 'Enter') search(); }} />
          <button onClick={search}>Search</button>
        </div>
        {found.map(function (m) {
          return (
            <div key={m.id} className={'fmb-pick' + (pick && pick.id === m.id ? ' on' : '')} onClick={function () { setPick(m); }}>
              {m[MUMIN.name]} - {m[MUMIN.its]} {m[MUMIN.sector] ? '(' + m[MUMIN.sector] + ')' : ''}
            </div>
          );
        })}
        {pick && (
          <div>
            <div className="fmb-row">
              <input placeholder="Thali no." value={form.thali_no} onChange={function (e) { upd('thali_no', e.target.value); }} />
              <select value={form.thali_type_id} onChange={function (e) { upd('thali_type_id', e.target.value); }}>
                <option value="">Thali size</option>
                {f.types.map(function (t) { return <option key={t.id} value={t.id}>{t.name}</option>; })}
              </select>
              <label><input type="checkbox" checked={form.is_regular} onChange={function (e) { upd('is_regular', e.target.checked); }} /> Regular (every day)</label>
            </div>
            {!form.is_regular && (
              <div className="fmb-row">
                {DAYS.map(function (d, i) {
                  return <label key={d}><input type="checkbox" checked={form.days.indexOf(i) >= 0} onChange={function () { toggleDay(i); }} /> {d}</label>;
                })}
              </div>
            )}
            <div className="fmb-row">
              <input placeholder="Reason for not taking thali on other days (optional)" value={form.reason} onChange={function (e) { upd('reason', e.target.value); }} />
              <button className="pri" onClick={add}>Add enrollment</button>
            </div>
          </div>
        )}
      </div>

      <div className="fmb-card">
        <h3>Enrolled ({shown.length})</h3>
        <div className="fmb-row">
          <input placeholder="Filter by name, ITS or thali no." value={filter} onChange={function (e) { setFilter(e.target.value); }} />
          <button onClick={exportEnrollments}>Export shown to CSV</button>
        </div>
        <table>
          <thead><tr><th>Thali</th><th>Name</th><th>ITS</th><th>Sector</th><th>Size</th><th>Days</th><th>Active</th><th></th></tr></thead>
          <tbody>
            {shown.map(function (r) {
              var m = r.mumin || {};
              return (
                <tr key={r.id} className={r.active ? '' : 'off'}>
                  <td>{r.thali_no}</td>
                  <td>{m[MUMIN.name]}</td>
                  <td>{m[MUMIN.its]}</td>
                  <td>{m[MUMIN.sector]}</td>
                  <td>
                    <select value={r.thali_type_id} onChange={function (e) { change(r.id, { thali_type_id: Number(e.target.value) }); }}>
                      {f.types.map(function (t) { return <option key={t.id} value={t.id}>{t.name}</option>; })}
                    </select>
                  </td>
                  <td>{r.is_regular ? 'Daily' : (r.thali_days || []).map(function (d) { return DAYS[d]; }).join(', ')}</td>
                  <td><input type="checkbox" checked={r.active} onChange={function (e) { change(r.id, { active: e.target.checked, ended_on: e.target.checked ? null : today() }); }} /></td>
                  <td><button onClick={function () { if (window.confirm('Remove this enrollment?')) change(r.id, { deleted_at: new Date().toISOString() }); }}>Remove</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
