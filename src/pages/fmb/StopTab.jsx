import React, { useState, useEffect } from 'react';
import { dbGet, dbPost, dbPatch, MUMIN, today } from './fmbApi';
import { useFmb } from './FmbContext';

export default function StopTab() {
  var f = useFmb();
  var [enr, setEnr] = useState([]);
  var [rows, setRows] = useState([]);
  var [edit, setEdit] = useState(null);
  var [onDate, setOnDate] = useState('');
  var blank = { enrollment_id: '', from_date: today(), to_date: today(), reason: '' };
  var [form, setForm] = useState(blank);

  var mm = 'mumin:mumin_data(' + MUMIN.name + ',' + MUMIN.its + ')';
  async function load() {
    try {
      setEnr(await dbGet('fmb_enrollment?deleted_at=is.null&select=id,thali_no,' + mm + '&order=thali_no'));
      setRows(await dbGet('fmb_stop_request?deleted_at=is.null&order=from_date.desc&limit=300&select=*,enrollment:fmb_enrollment(thali_no,' + mm + ',type:fmb_thali_type(name))'));
    } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { load(); }, []);

  function upd(k, v) { var n = Object.assign({}, form); n[k] = v; setForm(n); }

  async function save() {
    if (!form.enrollment_id) { f.setMsg('Choose a family'); return; }
    if (form.to_date < form.from_date) { f.setMsg('To date is before from date'); return; }
    var body = { from_date: form.from_date, to_date: form.to_date, reason: form.reason || null };
    try {
      if (edit) await dbPatch('fmb_stop_request?id=eq.' + edit, body);
      else await dbPost('fmb_stop_request', [Object.assign({ enrollment_id: Number(form.enrollment_id) }, body)]);
      setForm(blank); setEdit(null); f.setMsg(''); load();
    } catch (e) { f.setMsg(e.message); }
  }
  async function cancel(id) {
    try { await dbPatch('fmb_stop_request?id=eq.' + id, { deleted_at: new Date().toISOString() }); load(); } catch (e) { f.setMsg(e.message); }
  }

  var shown = rows.filter(function (r) { return !onDate || (r.from_date <= onDate && r.to_date >= onDate); });
  var totals = {};
  shown.forEach(function (r) { var n = r.enrollment && r.enrollment.type ? r.enrollment.type.name : '?'; totals[n] = (totals[n] || 0) + 1; });

  return (
    <div>
      <div className="fmb-card">
        <h3>{edit ? 'Edit stop request' : 'New stop-thali request'}</h3>
        <div className="fmb-row">
          <select value={form.enrollment_id} disabled={!!edit} onChange={function (e) { upd('enrollment_id', e.target.value); }}>
            <option value="">Choose family</option>
            {enr.map(function (e) {
              var m = e.mumin || {};
              return <option key={e.id} value={e.id}>{e.thali_no} - {m[MUMIN.name]}</option>;
            })}
          </select>
          <label>From <input type="date" value={form.from_date} onChange={function (e) { upd('from_date', e.target.value); }} /></label>
          <label>To <input type="date" value={form.to_date} onChange={function (e) { upd('to_date', e.target.value); }} /></label>
        </div>
        <div className="fmb-row">
          <input placeholder="Reason (e.g. out of town)" value={form.reason} onChange={function (e) { upd('reason', e.target.value); }} />
          <button className="pri" onClick={save}>{edit ? 'Update' : 'Add'}</button>
          {edit && <button onClick={function () { setEdit(null); setForm(blank); }}>Cancel edit</button>}
        </div>
      </div>

      <div className="fmb-card">
        <h3>Stop list ({shown.length})</h3>
        <div className="fmb-row">
          <label>Show stopped on <input type="date" value={onDate} onChange={function (e) { setOnDate(e.target.value); }} /></label>
          {onDate && <button onClick={function () { setOnDate(''); }}>Show all</button>}
          <span>{Object.keys(totals).map(function (k) { return k + ': ' + totals[k]; }).join('  |  ')}</span>
        </div>
        <table>
          <thead><tr><th>Thali</th><th>Name</th><th>Size</th><th>From</th><th>To</th><th>Reason</th><th></th></tr></thead>
          <tbody>
            {shown.map(function (r) {
              var e = r.enrollment || {}, m = e.mumin || {};
              return (
                <tr key={r.id}>
                  <td>{e.thali_no}</td><td>{m[MUMIN.name]}</td><td>{e.type && e.type.name}</td>
                  <td>{r.from_date}</td><td>{r.to_date}</td><td>{r.reason}</td>
                  <td>
                    <button onClick={function () { setEdit(r.id); setForm({ enrollment_id: String(r.enrollment_id), from_date: r.from_date, to_date: r.to_date, reason: r.reason || '' }); }}>Edit</button>
                    <button onClick={function () { if (window.confirm('Cancel this stop request?')) cancel(r.id); }}>Cancel</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
