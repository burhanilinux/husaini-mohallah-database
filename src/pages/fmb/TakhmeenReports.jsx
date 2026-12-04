import React, { useState, useEffect } from 'react';
import { dbGet, dbGetAll, esc, openPrint } from './fmbApi';
import { useFmb } from './FmbContext';
import MemberPicker from './MemberPicker';
import { money, downloadCsv, PRINT_CSS, printReceipt, typeLabel, modeLabel } from './fmbFormat';

function sum(list, key) { var t = 0; list.forEach(function (r) { t += Number(r[key]) || 0; }); return t; }

export function Outstanding() {
  var f = useFmb();
  var [rows, setRows] = useState([]);
  var [year, setYear] = useState('');
  var [onlyDue, setOnlyDue] = useState(true);
  var [sector, setSector] = useState('');
  var [q, setQ] = useState('');

  useEffect(function () {
    dbGetAll('fmb_takhmeen_balance?order=name,id').then(setRows).catch(function (e) { f.setMsg(e.message); });
  }, []);

  var labels = [], byYear = {};
  rows.forEach(function (r) {
    if (!byYear[r.year_label]) { byYear[r.year_label] = []; labels.push(r.year_label); }
    byYear[r.year_label].push(r);
  });
  labels.sort().reverse();
  var sectors = [];
  rows.forEach(function (r) { if (r.area_sector && sectors.indexOf(r.area_sector) < 0) sectors.push(r.area_sector); });
  sectors.sort();

  var shown = rows.filter(function (r) {
    if (year && r.year_label !== year) return false;
    if (sector && r.area_sector !== sector) return false;
    if (onlyDue && Number(r.balance) <= 0) return false;
    var t = q.trim().toLowerCase();
    return !t || String(r.name || '').toLowerCase().indexOf(t) >= 0 || String(r.its_number || '').indexOf(t) >= 0;
  });

  function csv() {
    var data = [['Year', 'ITS', 'Name', 'Sector', 'Takhmeen', 'Paid', 'Balance']];
    shown.forEach(function (r) { data.push([r.year_label, r.its_number, r.name, r.area_sector, r.takhmeen, r.paid, r.balance]); });
    downloadCsv('takhmeen-outstanding.csv', data);
  }
  function print() {
    var h = '<html><head><meta charset="utf-8"><title>Takhmeen outstanding</title><style>' + PRINT_CSS + '</style></head><body><h2>Takhmeen outstanding' +
      (year ? ' - ' + esc(year) : '') + (sector ? ' - ' + esc(sector) : '') + '</h2><table><tr><th>Year</th><th>ITS</th><th>Name</th><th>Sector</th><th>Takhmeen</th><th>Paid</th><th>Balance</th></tr>';
    shown.forEach(function (r) {
      h += '<tr><td>' + esc(r.year_label) + '</td><td>' + esc(r.its_number) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.area_sector) +
        '</td><td class="r">' + money(r.takhmeen) + '</td><td class="r">' + money(r.paid) + '</td><td class="r">' + money(r.balance) + '</td></tr>';
    });
    h += '<tr><th colspan="4">Total (' + shown.length + ')</th><th class="r">' + money(sum(shown, 'takhmeen')) + '</th><th class="r">' + money(sum(shown, 'paid')) +
      '</th><th class="r">' + money(sum(shown, 'balance')) + '</th></tr></table></body></html>';
    openPrint(h);
  }

  return (
    <div>
      <div className="fmb-card">
        <h3>Year-wise summary</h3>
        <table>
          <thead><tr><th>Year</th><th>Families</th><th>Takhmeen</th><th>Paid</th><th>Outstanding</th><th>Collected</th></tr></thead>
          <tbody>
            {labels.map(function (l) {
              var list = byYear[l], tk = sum(list, 'takhmeen'), pd = sum(list, 'paid');
              return <tr key={l}><td>{l}</td><td>{list.length}</td><td>{money(tk)}</td><td>{money(pd)}</td><td>{money(tk - pd)}</td><td>{tk ? Math.round(pd * 100 / tk) + '%' : '-'}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
      <div className="fmb-card">
        <h3>Details</h3>
        <div className="fmb-row">
          <select value={year} onChange={function (e) { setYear(e.target.value); }}>
            <option value="">All years</option>
            {labels.map(function (l) { return <option key={l} value={l}>{l}</option>; })}
          </select>
          <select value={sector} onChange={function (e) { setSector(e.target.value); }}>
            <option value="">All sectors</option>
            {sectors.map(function (s) { return <option key={s} value={s}>{s}</option>; })}
          </select>
          <input placeholder="Name or ITS" value={q} onChange={function (e) { setQ(e.target.value); }} />
          <label><input type="checkbox" checked={onlyDue} onChange={function (e) { setOnlyDue(e.target.checked); }} /> Outstanding only</label>
          <button onClick={print}>Print</button><button onClick={csv}>Export CSV</button>
        </div>
        <table>
          <thead><tr><th>Year</th><th>ITS</th><th>Name</th><th>Sector</th><th>Takhmeen</th><th>Paid</th><th>Balance</th></tr></thead>
          <tbody>
            {shown.map(function (r) {
              return <tr key={r.id}><td>{r.year_label}</td><td>{r.its_number}</td><td>{r.name}</td><td>{r.area_sector}</td>
                <td>{money(r.takhmeen)}</td><td>{money(r.paid)}</td><td>{money(r.balance)}</td></tr>;
            })}
            <tr><th colSpan="4">Total ({shown.length})</th><th>{money(sum(shown, 'takhmeen'))}</th><th>{money(sum(shown, 'paid'))}</th><th>{money(sum(shown, 'balance'))}</th></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Statement() {
  var f = useFmb();
  var [picked, setPicked] = useState(null);
  var [bal, setBal] = useState([]);
  var [recs, setRecs] = useState([]);

  async function load(m) {
    setPicked(m);
    if (!m) { setBal([]); setRecs([]); return; }
    try {
      setBal(await dbGet('fmb_takhmeen_balance?mumin_id=eq.' + m.id + '&order=year_label.desc'));
      setRecs(await dbGet('fmb_receipt?mumin_id=eq.' + m.id + '&order=receipt_date.desc,id.desc&select=*,mumin:mumin_data(name,its_number),year:fmb_takhmeen_year(label)'));
    } catch (e) { f.setMsg(e.message); }
  }

  var live = recs.filter(function (r) { return !r.cancelled_at; });
  function print() {
    var h = '<html><head><meta charset="utf-8"><title>Statement</title><style>' + PRINT_CSS + '</style></head><body><h2>FMB account statement</h2><p><b>' +
      esc(picked.name) + '</b> (ITS ' + esc(picked.its_number) + ')</p><h3>Takhmeen</h3><table><tr><th>Year</th><th>Takhmeen</th><th>Paid</th><th>Balance</th></tr>';
    bal.forEach(function (b) { h += '<tr><td>' + esc(b.year_label) + '</td><td class="r">' + money(b.takhmeen) + '</td><td class="r">' + money(b.paid) + '</td><td class="r">' + money(b.balance) + '</td></tr>'; });
    h += '<tr><th>Total</th><th class="r">' + money(sum(bal, 'takhmeen')) + '</th><th class="r">' + money(sum(bal, 'paid')) + '</th><th class="r">' + money(sum(bal, 'balance')) +
      '</th></tr></table><h3>Receipts</h3><table><tr><th>Receipt</th><th>Date</th><th>Towards</th><th>Mode</th><th>Amount</th></tr>';
    live.forEach(function (r) { h += '<tr><td>' + esc(r.receipt_no) + '</td><td>' + esc(r.receipt_date) + '</td><td>' + esc(typeLabel(r)) + '</td><td>' + esc(modeLabel(r.payment_mode)) + '</td><td class="r">' + money(r.amount) + '</td></tr>'; });
    openPrint(h + '</table></body></html>');
  }

  return (
    <div className="fmb-card">
      <h3>Account statement</h3>
      <MemberPicker picked={picked} onPick={load} />
      {picked && (
        <div>
          <div className="fmb-row"><button onClick={print}>Print statement</button></div>
          <table>
            <thead><tr><th>Year</th><th>Takhmeen</th><th>Paid</th><th>Balance</th></tr></thead>
            <tbody>
              {bal.map(function (b) { return <tr key={b.id}><td>{b.year_label}</td><td>{money(b.takhmeen)}</td><td>{money(b.paid)}</td><td>{money(b.balance)}</td></tr>; })}
              <tr><th>Total</th><th>{money(sum(bal, 'takhmeen'))}</th><th>{money(sum(bal, 'paid'))}</th><th>{money(sum(bal, 'balance'))}</th></tr>
            </tbody>
          </table>
          <h3>Receipts</h3>
          <table>
            <thead><tr><th>Receipt</th><th>Date</th><th>Towards</th><th>Mode</th><th>Amount</th><th></th></tr></thead>
            <tbody>
              {recs.map(function (r) {
                return <tr key={r.id} className={r.cancelled_at ? 'off' : ''}><td>{r.receipt_no}{r.cancelled_at ? ' (cancelled)' : ''}</td><td>{r.receipt_date}</td>
                  <td>{typeLabel(r)}</td><td>{modeLabel(r.payment_mode)}</td><td>{money(r.amount)}</td><td><button onClick={function () { printReceipt(r); }}>Print</button></td></tr>;
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
