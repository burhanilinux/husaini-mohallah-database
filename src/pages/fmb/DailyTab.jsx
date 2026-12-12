import React, { useState, useEffect } from 'react';
import { dbGet, dbPost, dbPatch, dbRpc, MUMIN, mSelect, today, esc, openPrint } from './fmbApi';
import { useFmb } from './FmbContext';

function tally(list, keyFn) {
  var o = {};
  list.forEach(function (x) { var k = keyFn(x) || '-'; o[k] = (o[k] || 0) + 1; });
  return o;
}
function Chips(props) {
  return (
    <div className="fmb-row">
      <b>{props.title}</b>
      {Object.keys(props.data).map(function (k) { return <span key={k} className="chip">{k}: {props.data[k]}</span>; })}
    </div>
  );
}

export default function DailyTab() {
  var f = useFmb();
  var [date, setDate] = useState(today());
  var [rows, setRows] = useState([]);
  var [stopped, setStopped] = useState([]);
  var [menu, setMenu] = useState(null);
  var [sector, setSector] = useState('');
  var [bulk, setBulk] = useState('');

  async function load() {
    try {
      var active = await dbRpc('fmb_thalis_on', { p_date: date });
      var ids = active.map(function (e) { return e.id; });
      var enr = ids.length
        ? await dbGet('fmb_enrollment?id=in.(' + ids.join(',') + ')&select=id,thali_no,thali_type_id,' + mSelect() + ',type:fmb_thali_type(name)&order=thali_no')
        : [];
      var del = await dbGet('fmb_delivery?delivery_date=eq.' + date);
      var dm = {};
      del.forEach(function (x) { dm[x.enrollment_id] = x; });
      setRows(enr.map(function (e) { return { e: e, d: dm[e.id] || null }; }));
      var menus = await dbGet('fmb_menu?menu_date=eq.' + date + '&select=id,menu_date,notes,dishes:fmb_menu_dish(sort_order,dish:fmb_dish(name),quantities:fmb_dish_quantity(thali_type_id,quantity))');
      setMenu(menus[0] || null);
      setStopped(await dbGet('fmb_stop_request?deleted_at=is.null&from_date=lte.' + date + '&to_date=gte.' + date + '&select=id,enrollment:fmb_enrollment(type:fmb_thali_type(name))'));
    } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { load(); }, [date]);

  function sectorOf(r) { return (r.e.mumin || {})[MUMIN.sector]; }

  function shareMenu() {
    if (!menu) { f.setMsg('No menu saved for this date'); return; }
    var names = (menu.dishes || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; })
      .map(function (md) { return md.dish && md.dish.name ? md.dish.name : ''; }).filter(Boolean);
    var message = 'Faizul Mawaid Burhaniyah - Husaini Mohallah\nMenu for ' + date + '\n' + names.map(function (name) { return '- ' + name; }).join('\n');
    if (menu.notes) message += '\nNotes: ' + menu.notes;
    window.open('https://wa.me/?text=' + encodeURIComponent(message), '_blank', 'noopener,noreferrer');
  }

  async function generate() {
    var missing = rows.filter(function (r) { return !r.d; }).map(function (r) { return { delivery_date: date, enrollment_id: r.e.id }; });
    if (!missing.length) { f.setMsg('Delivery list already generated'); return; }
    try {
      await dbPost('fmb_delivery?on_conflict=delivery_date,enrollment_id', missing, 'resolution=ignore-duplicates,return=minimal');
      f.setMsg(''); load();
    } catch (e) { f.setMsg(e.message); }
  }

  async function setDelivery(r, patch) {
    try {
      if (patch.status === 'delivered' && !r.d.delivered_at) patch.delivered_at = new Date().toISOString();
      var res = await dbPatch('fmb_delivery?id=eq.' + r.d.id, patch);
      setRows(rows.map(function (x) { return x.e.id === r.e.id ? { e: x.e, d: res[0] } : x; }));
    } catch (e) { f.setMsg(e.message); }
  }

  async function assignShown() {
    var ids = shown.filter(function (r) { return r.d; }).map(function (r) { return r.d.id; });
    if (!bulk || !ids.length) { f.setMsg('Generate the list, then pick a distributor'); return; }
    try {
      await dbPatch('fmb_delivery?id=in.(' + ids.join(',') + ')', { distributor_id: Number(bulk) });
      f.setMsg(''); load();
    } catch (e) { f.setMsg(e.message); }
  }

  var shown = rows.filter(function (r) { return !sector || sectorOf(r) === sector; });
  var sectors = Object.keys(tally(rows, sectorOf)).sort();
  var distName = {};
  f.distributors.forEach(function (d) { distName[d.id] = d.name; });

  function printSheet() {
    var groups = {};
    shown.forEach(function (r) {
      var k = r.d && r.d.distributor_id ? distName[r.d.distributor_id] || 'Unassigned' : 'Unassigned';
      (groups[k] = groups[k] || []).push(r);
    });
    var html = '<html><head><meta charset="utf-8"><title>Delivery ' + esc(date) + '</title><style>' +
      'body{font-family:Arial,sans-serif;font-size:12px;margin:16px}h2{margin:18px 0 6px;page-break-after:avoid}' +
      'table{border-collapse:collapse;width:100%}td,th{border:1px solid #444;padding:4px 6px;text-align:left}' +
      '.g{page-break-inside:avoid}@media print{h2{break-before:page}h2:first-of-type{break-before:auto}}</style></head><body>' +
      '<h1>Thali delivery - ' + esc(date) + '</h1>';
    Object.keys(groups).sort().forEach(function (name) {
      html += '<h2>' + esc(name) + ' (' + groups[name].length + ')</h2><table><tr><th>Thali</th><th>Name</th><th>ITS</th><th>Sector</th><th>Size</th><th>Delivered</th><th>Returned</th><th>Remark</th></tr>';
      groups[name].forEach(function (r) {
        var m = r.e.mumin || {};
        html += '<tr><td>' + esc(r.e.thali_no) + '</td><td>' + esc(m[MUMIN.name]) + '</td><td>' + esc(m[MUMIN.its]) + '</td><td>' +
          esc(m[MUMIN.sector]) + '</td><td>' + esc(r.e.type && r.e.type.name) + '</td><td>&#9744;</td><td>&#9744;</td><td></td></tr>';
      });
      html += '</table>';
    });
    openPrint(html + '</body></html>');
  }

  var status = tally(rows.filter(function (r) { return r.d; }), function (r) { return r.d.status; });
  var stoppedBy = tally(stopped, function (s) { return s.enrollment && s.enrollment.type ? s.enrollment.type.name : '?'; });
  var dishTotals = {};
  if (menu && Array.isArray(menu.dishes)) {
    menu.dishes.slice().sort(function (a, b) { return a.sort_order - b.sort_order; }).forEach(function (md) {
      var name = md.dish && md.dish.name ? md.dish.name : 'Dish';
      var total = 0;
      (md.quantities || []).forEach(function (q) {
        var count = rows.filter(function (r) { return Number(r.e.thali_type_id) === Number(q.thali_type_id); }).length;
        total += count * Number(q.quantity || 0);
      });
      dishTotals[name] = (dishTotals[name] || 0) + total;
    });
  }

  return (
    <div>
      <div className="fmb-card">
        <div className="fmb-row">
          <label>Date <input type="date" value={date} onChange={function (e) { setDate(e.target.value); }} /></label>
          <b>Total thalis: {rows.length}</b>
          <button className="pri" onClick={generate}>Generate delivery list</button>
          <button onClick={printSheet}>Print delivery sheet</button>
          <button onClick={shareMenu} disabled={!menu}>Share menu on WhatsApp</button>
        </div>
        <Chips title="By size" data={tally(rows, function (r) { return r.e.type && r.e.type.name; })} />
        <div className="fmb-row"><b>Dish quantities to prepare</b>
          {!menu && <span className="fmb-hint">No menu saved for this date.</span>}
          {menu && Object.keys(dishTotals).map(function (name) { return <span key={name} className="chip">{name}: {dishTotals[name]}</span>; })}
        </div>
        <Chips title="By sector" data={tally(rows, sectorOf)} />
        <Chips title="Status" data={status} />
        <Chips title="Stopped today" data={stoppedBy} />
      </div>

      <div className="fmb-card">
        <div className="fmb-row">
          <select value={sector} onChange={function (e) { setSector(e.target.value); }}>
            <option value="">All sectors</option>
            {sectors.map(function (s) { return <option key={s} value={s}>{s}</option>; })}
          </select>
          <select value={bulk} onChange={function (e) { setBulk(e.target.value); }}>
            <option value="">Distributor...</option>
            {f.distributors.filter(function (d) { return d.active; }).map(function (d) { return <option key={d.id} value={d.id}>{d.name}</option>; })}
          </select>
          <button onClick={assignShown}>Assign to {shown.length} shown</button>
        </div>
        <table>
          <thead><tr><th>Thali</th><th>Name</th><th>Sector</th><th>Size</th><th>Distributor</th><th>Status</th><th>Gate pass</th><th>Remark</th></tr></thead>
          <tbody>
            {shown.map(function (r) {
              var m = r.e.mumin || {};
              return (
                <tr key={r.e.id}>
                  <td>{r.e.thali_no}</td><td>{m[MUMIN.name]}</td><td>{m[MUMIN.sector]}</td><td>{r.e.type && r.e.type.name}</td>
                  {r.d ? [
                    <td key="a">
                      <select value={r.d.distributor_id || ''} onChange={function (e) { setDelivery(r, { distributor_id: e.target.value ? Number(e.target.value) : null }); }}>
                        <option value="">-</option>
                        {f.distributors.map(function (d) { return <option key={d.id} value={d.id}>{d.name}</option>; })}
                      </select>
                    </td>,
                    <td key="b">
                      <select value={r.d.status} onChange={function (e) { setDelivery(r, { status: e.target.value }); }}>
                        <option value="pending">Pending</option><option value="delivered">Delivered</option><option value="returned">Returned</option>
                      </select>
                    </td>,
                    <td key="c"><input type="checkbox" checked={r.d.gate_pass} onChange={function (e) { setDelivery(r, { gate_pass: e.target.checked }); }} /></td>,
                    <td key="d"><input defaultValue={r.d.remark || ''} onBlur={function (e) { if (e.target.value !== (r.d.remark || '')) setDelivery(r, { remark: e.target.value }); }} /></td>
                  ] : <td colSpan="4" className="fmb-hint">Not generated yet</td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
