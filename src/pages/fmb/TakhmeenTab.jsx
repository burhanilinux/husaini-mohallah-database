import React, { useState, useEffect } from 'react';
import { dbGet, dbPost, dbPatch, dbGetAll, today } from './fmbApi';
import { useFmb } from './FmbContext';
import MemberPicker from './MemberPicker';
import { money, printReceipt, modeLabel, MODE_LIST, typeLabel, downloadCsv } from './fmbFormat';
import { Outstanding, Statement } from './TakhmeenReports';
import { getSession, logActivity } from '../../lib/supabase';

function auditFmb(action, entityType, entityName) {
  var session = getSession();
  var email = session && session.user ? session.user.email : 'Unknown';
  return logActivity(action, entityType, entityName, email);
}

var SEL = 'select=*,mumin:mumin_data(name,its_number),year:fmb_takhmeen_year(label)';

function YearSelect(props) {
  return (
    <select value={props.value} onChange={function (e) { props.onChange(e.target.value); }}>
      <option value="">{props.blank || 'Year...'}</option>
      {props.years.map(function (y) { return <option key={y.id} value={y.id}>{y.label}</option>; })}
    </select>
  );
}

function ReceiptEntry(props) {
  var f = useFmb();
  var blank = { receipt_type: 'takhmeen', year_id: '', amount: '', payment_mode: 'cash', bank_name: '', reference_no: '', narration: '', received_by: '', receipt_date: today() };
  var [picked, setPicked] = useState(null);
  var [form, setForm] = useState(blank);
  var [bal, setBal] = useState(null);
  var [saved, setSaved] = useState(null);

  function upd(k, v) { var n = Object.assign({}, form); n[k] = v; setForm(n); }

  async function loadBal() {
    setBal(null);
    if (!picked || form.receipt_type !== 'takhmeen' || !form.year_id) return;
    try {
      var r = await dbGet('fmb_takhmeen_balance?mumin_id=eq.' + picked.id + '&year_id=eq.' + form.year_id);
      setBal(r[0] || 'none');
    } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { loadBal(); }, [picked, form.receipt_type, form.year_id]);

  async function save() {
    if (!picked) { f.setMsg('Pick a member'); return; }
    var amt = Number(form.amount);
    if (!amt || amt <= 0) { f.setMsg('Enter a valid amount'); return; }
    if (form.receipt_type === 'takhmeen') {
      if (!form.year_id) { f.setMsg('Choose the Takhmeen year'); return; }
      if (bal === 'none') { f.setMsg('No Takhmeen set for this member and year. Set it under Setup first.'); return; }
      if (bal && amt > Number(bal.balance) && !window.confirm('Amount is more than the balance (Rs. ' + money(bal.balance) + '). Save anyway?')) return;
    }
    if (form.payment_mode !== 'cash' && !form.reference_no.trim() && !window.confirm('No cheque / transaction number entered. Save anyway?')) return;
    try {
      var res = await dbPost('fmb_receipt?' + SEL, [{
        receipt_date: form.receipt_date, mumin_id: picked.id, receipt_type: form.receipt_type,
        year_id: form.receipt_type === 'takhmeen' ? Number(form.year_id) : null,
        amount: amt, payment_mode: form.payment_mode, bank_name: form.bank_name || null,
        reference_no: form.reference_no || null, narration: form.narration || null, received_by: form.received_by || null
      }]);
      setSaved(res[0]);
      await auditFmb('Created FMB receipt', 'fmb_receipt', res[0].receipt_no || String(res[0].id));
      f.setMsg('');
      setForm(Object.assign({}, form, { amount: '', reference_no: '', narration: '' }));
      loadBal(); props.onSaved();
    } catch (e) { f.setMsg(e.message); }
  }

  return (
    <div className="fmb-card">
      <h3>New receipt</h3>
      <MemberPicker picked={picked} onPick={function (m) { setPicked(m); setSaved(null); }} />
      <div className="fmb-row">
        <select value={form.receipt_type} onChange={function (e) { upd('receipt_type', e.target.value); }}>
          <option value="takhmeen">Takhmeen</option><option value="niyaz">Niyaz</option><option value="voluntary">Voluntary</option>
        </select>
        {form.receipt_type === 'takhmeen' && <YearSelect years={props.years} value={form.year_id} onChange={function (v) { upd('year_id', v); }} />}
        <label>Date <input type="date" value={form.receipt_date} onChange={function (e) { upd('receipt_date', e.target.value); }} /></label>
      </div>
      {bal === 'none' && <p className="fmb-hint">No Takhmeen set for this member in this year.</p>}
      {bal && bal !== 'none' && <p className="fmb-hint">Takhmeen Rs. {money(bal.takhmeen)} | Paid Rs. {money(bal.paid)} | Balance Rs. {money(bal.balance)}</p>}
      <div className="fmb-row">
        <input type="number" placeholder="Amount (Rs.)" value={form.amount} onChange={function (e) { upd('amount', e.target.value); }} />
        <select value={form.payment_mode} onChange={function (e) { upd('payment_mode', e.target.value); }}>
          {MODE_LIST.map(function (m) { return <option key={m} value={m}>{modeLabel(m)}</option>; })}
        </select>
        {form.payment_mode !== 'cash' && <input placeholder="Cheque / transaction no." value={form.reference_no} onChange={function (e) { upd('reference_no', e.target.value); }} />}
        {form.payment_mode !== 'cash' && <input placeholder="Bank name" value={form.bank_name} onChange={function (e) { upd('bank_name', e.target.value); }} />}
      </div>
      <div className="fmb-row">
        <input placeholder="Narration (optional)" value={form.narration} onChange={function (e) { upd('narration', e.target.value); }} />
        <input placeholder="Received by" value={form.received_by} onChange={function (e) { upd('received_by', e.target.value); }} />
        <button className="pri" onClick={save}>Save receipt</button>
      </div>
      {saved && <div className="fmb-row"><span className="chip">Saved {saved.receipt_no} - Rs. {money(saved.amount)}</span>
        <button onClick={function () { printReceipt(saved); }}>Print receipt</button></div>}
    </div>
  );
}

function ReceiptList(props) {
  var f = useFmb();
  var [rows, setRows] = useState([]);
  var [q, setQ] = useState('');
  var [type, setType] = useState('');

  async function load() {
    try { setRows(await dbGet('fmb_receipt?order=id.desc&limit=200&' + SEL)); } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { load(); }, [props.refresh]);

  async function exportAll() {
    try {
      var all = await dbGetAll('fmb_receipt?order=id.desc&' + SEL);
      var filtered = all.filter(function (r) {
        if (type && r.receipt_type !== type) return false;
        var t = q.trim().toLowerCase();
        if (!t) return true;
        var m = r.mumin || {};
        return String(r.receipt_no || '').toLowerCase().indexOf(t) >= 0 ||
          String(m.name || '').toLowerCase().indexOf(t) >= 0 ||
          String(m.its_number || '').indexOf(t) >= 0;
      });
      var data = [['Receipt No', 'Date', 'ITS', 'Name', 'Type', 'Year', 'Amount', 'Payment Mode', 'Bank', 'Reference', 'Narration', 'Received By', 'Cancelled At', 'Cancellation Reason']];
      filtered.forEach(function (r) {
        var m = r.mumin || {};
        data.push([r.receipt_no, r.receipt_date, m.its_number, m.name, r.receipt_type,
          r.year && r.year.label, r.amount, modeLabel(r.payment_mode), r.bank_name,
          r.reference_no, r.narration, r.received_by, r.cancelled_at, r.cancel_reason]);
      });
      downloadCsv('fmb-all-receipts.csv', data);
      f.setMsg('Exported ' + filtered.length + ' receipt records');
    } catch (e) { f.setMsg(e.message); }
  }

  async function cancel(r) {
    var why = window.prompt('Reason for cancelling receipt ' + r.receipt_no + '?');
    if (!why) return;
    try { await dbPatch('fmb_receipt?id=eq.' + r.id, { cancelled_at: new Date().toISOString(), cancel_reason: why }); await auditFmb('Cancelled FMB receipt: ' + why, 'fmb_receipt', r.receipt_no || String(r.id)); load(); } catch (e) { f.setMsg(e.message); }
  }

  var shown = rows.filter(function (r) {
    if (type && r.receipt_type !== type) return false;
    var t = q.trim().toLowerCase();
    if (!t) return true;
    var m = r.mumin || {};
    return String(r.receipt_no).toLowerCase().indexOf(t) >= 0 || String(m.name || '').toLowerCase().indexOf(t) >= 0 || String(m.its_number || '').indexOf(t) >= 0;
  });

  return (
    <div className="fmb-card">
      <h3>Recent receipts</h3>
      <div className="fmb-row">
        <input placeholder="Filter by receipt no., name or ITS" value={q} onChange={function (e) { setQ(e.target.value); }} />
        <select value={type} onChange={function (e) { setType(e.target.value); }}>
          <option value="">All types</option><option value="takhmeen">Takhmeen</option><option value="niyaz">Niyaz</option><option value="voluntary">Voluntary</option>
        </select>
        <button onClick={exportAll}>Export all receipts CSV</button>
      </div>
      <table>
        <thead><tr><th>Receipt</th><th>Date</th><th>Name</th><th>Towards</th><th>Amount</th><th>Mode</th><th></th></tr></thead>
        <tbody>
          {shown.map(function (r) {
            var m = r.mumin || {};
            return (
              <tr key={r.id} className={r.cancelled_at ? 'off' : ''}>
                <td>{r.receipt_no}{r.cancelled_at ? ' (cancelled)' : ''}</td><td>{r.receipt_date}</td><td>{m.name}</td>
                <td>{typeLabel(r)}</td><td>{money(r.amount)}</td><td>{modeLabel(r.payment_mode)}</td>
                <td><button onClick={function () { printReceipt(r); }}>Print</button>
                  {!r.cancelled_at && <button onClick={function () { cancel(r); }}>Cancel</button>}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Setup(props) {
  var f = useFmb();
  var [label, setLabel] = useState('');
  var [year, setYear] = useState('');
  var [amount, setAmount] = useState('');
  var [picked, setPicked] = useState(null);

  async function addYear() {
    if (!label.trim()) return;
    try { await dbPost('fmb_takhmeen_year', [{ label: label.trim() }], 'return=minimal'); setLabel(''); props.reload(); } catch (e) { f.setMsg(e.message); }
  }
  async function setOne() {
    if (!picked || !year || amount === '') { f.setMsg('Pick a member, a year and an amount'); return; }
    try {
      await dbPost('fmb_takhmeen?on_conflict=year_id,mumin_id', [{ year_id: Number(year), mumin_id: picked.id, amount: Number(amount) }], 'return=minimal,resolution=merge-duplicates');
      await auditFmb('Updated FMB Takhmeen amount to Rs. ' + amount, 'fmb_takhmeen', picked.name + ' / ' + picked.its_number);
      f.setMsg('Takhmeen saved for ' + picked.name); setPicked(null);
    } catch (e) { f.setMsg(e.message); }
  }
  async function applyAll() {
    if (!year || amount === '') { f.setMsg('Choose a year and an amount first'); return; }
    if (!window.confirm('Set Rs. ' + amount + ' for every active enrolled family who has no Takhmeen for this year yet?')) return;
    try {
      var enr = await dbGetAll('fmb_enrollment?deleted_at=is.null&active=is.true&select=mumin_id');
      var seen = {}, rows = [];
      enr.forEach(function (e) {
        if (!seen[e.mumin_id]) { seen[e.mumin_id] = 1; rows.push({ year_id: Number(year), mumin_id: e.mumin_id, amount: Number(amount) }); }
      });
      var done = await dbPost('fmb_takhmeen?on_conflict=year_id,mumin_id', rows, 'return=representation,resolution=ignore-duplicates');
      await auditFmb('Applied FMB Takhmeen to ' + done.length + ' families', 'fmb_takhmeen', 'Year ID ' + year);
      f.setMsg(done.length + ' families added; ' + (rows.length - done.length) + ' already had Takhmeen for this year');
    } catch (e) { f.setMsg(e.message); }
  }

  return (
    <div>
      <div className="fmb-card">
        <h3>Takhmeen years</h3>
        <div className="fmb-row">
          <input placeholder="Year label, e.g. 1447-1448" value={label} onChange={function (e) { setLabel(e.target.value); }} />
          <button className="pri" onClick={addYear}>Add year</button>
          <span>{props.years.map(function (y) { return y.label; }).join(', ')}</span>
        </div>
      </div>
      <div className="fmb-card">
        <h3>Set Takhmeen</h3>
        <div className="fmb-row">
          <YearSelect years={props.years} value={year} onChange={setYear} />
          <input type="number" placeholder="Amount (Rs.)" value={amount} onChange={function (e) { setAmount(e.target.value); }} />
          <button onClick={applyAll}>Apply to all enrolled families</button>
        </div>
        <p className="fmb-hint">Or set it for one family (this overwrites an existing amount for that year):</p>
        <MemberPicker picked={picked} onPick={setPicked} />
        <button className="pri" onClick={setOne}>Save for this member</button>
      </div>
    </div>
  );
}

export default function TakhmeenTab() {
  var f = useFmb();
  var [years, setYears] = useState([]);
  var [sub, setSub] = useState('receipt');
  var [refresh, setRefresh] = useState(0);

  async function loadYears() {
    try { setYears(await dbGet('fmb_takhmeen_year?order=sort_order.desc,label.desc')); } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { loadYears(); }, []);

  var subs = [['receipt', 'Receipts'], ['outstanding', 'Outstanding'], ['statement', 'Statement'], ['setup', 'Setup']];
  return (
    <div>
      <div className="fmb-tabs">
        {subs.map(function (s) {
          return <button key={s[0]} className={sub === s[0] ? 'on' : ''} onClick={function () { setSub(s[0]); }}>{s[1]}</button>;
        })}
      </div>
      {sub === 'receipt' && <div><ReceiptEntry years={years} onSaved={function () { setRefresh(refresh + 1); }} /><ReceiptList refresh={refresh} /></div>}
      {sub === 'outstanding' && <Outstanding />}
      {sub === 'statement' && <Statement />}
      {sub === 'setup' && <Setup years={years} reload={loadYears} />}
    </div>
  );
}
