import React, { useState } from 'react';
import { FmbProvider, useFmb } from './FmbContext';
import { dbPost, dbPatch } from './fmbApi';
import EnrollmentTab from './EnrollmentTab';
import MenuTab from './MenuTab';
import StopTab from './StopTab';
import DailyTab from './DailyTab';

var CSS = '' +
  '.fmb{font-family:Roboto,sans-serif;font-size:14px;max-width:1100px;margin:0 auto;padding:12px}' +
  '.fmb-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}' +
  '.fmb-tabs button{padding:8px 14px;border:1px solid #bbb;background:#fff;border-radius:6px;cursor:pointer}' +
  '.fmb-tabs button.on{background:#1f4e78;color:#fff;border-color:#1f4e78}' +
  '.fmb-card{background:#fff;border:1px solid #ddd;border-radius:8px;padding:12px;margin-bottom:12px;overflow-x:auto}' +
  '.fmb-card h3{margin:0 0 8px}.fmb-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}' +
  '.fmb input,.fmb select{padding:6px;border:1px solid #bbb;border-radius:4px;font-size:13px}' +
  '.fmb button{padding:6px 10px;border:1px solid #bbb;background:#f6f6f6;border-radius:4px;cursor:pointer}' +
  '.fmb button.pri{background:#1f4e78;color:#fff;border-color:#1f4e78}' +
  '.fmb table{border-collapse:collapse;width:100%;margin-top:8px}.fmb th,.fmb td{border-bottom:1px solid #eee;padding:5px 6px;text-align:left}' +
  '.fmb th{background:#f3f6fa}.fmb tr.off{opacity:.5}.fmb-pick{padding:6px;border:1px solid #ddd;border-radius:4px;margin:3px 0;cursor:pointer}' +
  '.fmb-pick.on{background:#e8f0fa;border-color:#1f4e78}.chip{background:#eef3f8;border-radius:10px;padding:2px 8px}' +
  '.fmb-hint{color:#777;font-size:12px}.fmb-msg{background:#fff3cd;border:1px solid #e6d28a;padding:8px;border-radius:6px;margin-bottom:10px}';

function SetupTab() {
  var f = useFmb();
  var [name, setName] = useState('');
  var [phone, setPhone] = useState('');
  async function add() {
    if (!name.trim()) return;
    try { await dbPost('fmb_distributor', [{ name: name.trim(), phone: phone || null }]); setName(''); setPhone(''); f.reload(); } catch (e) { f.setMsg(e.message); }
  }
  async function toggle(d) {
    try { await dbPatch('fmb_distributor?id=eq.' + d.id, { active: !d.active }); f.reload(); } catch (e) { f.setMsg(e.message); }
  }
  return (
    <div className="fmb-card">
      <h3>Distributors</h3>
      <div className="fmb-row">
        <input placeholder="Name" value={name} onChange={function (e) { setName(e.target.value); }} />
        <input placeholder="Phone" value={phone} onChange={function (e) { setPhone(e.target.value); }} />
        <button className="pri" onClick={add}>Add distributor</button>
      </div>
      <table>
        <thead><tr><th>Name</th><th>Phone</th><th>Active</th></tr></thead>
        <tbody>
          {f.distributors.map(function (d) {
            return <tr key={d.id}><td>{d.name}</td><td>{d.phone}</td><td><input type="checkbox" checked={d.active} onChange={function () { toggle(d); }} /></td></tr>;
          })}
        </tbody>
      </table>
      <p className="fmb-hint">Thali sizes: {f.types.map(function (t) { return t.name; }).join(', ')}</p>
    </div>
  );
}

function Inner() {
  var f = useFmb();
  var [tab, setTab] = useState('daily');
  var tabs = [['daily', 'Daily & Delivery'], ['menu', 'Menu'], ['enroll', 'Enrollment'], ['stop', 'Stop Thali'], ['setup', 'Setup']];
  return (
    <div className="fmb">
      <style>{CSS}</style>
      <div className="fmb-tabs">
        {tabs.map(function (t) {
          return <button key={t[0]} className={tab === t[0] ? 'on' : ''} onClick={function () { setTab(t[0]); }}>{t[1]}</button>;
        })}
      </div>
      {f.msg && <div className="fmb-msg">{f.msg} <button onClick={function () { f.setMsg(''); }}>x</button></div>}
      {tab === 'daily' && <DailyTab />}
      {tab === 'menu' && <MenuTab />}
      {tab === 'enroll' && <EnrollmentTab />}
      {tab === 'stop' && <StopTab />}
      {tab === 'setup' && <SetupTab />}
    </div>
  );
}

export default function FmbPage() {
  return <FmbProvider><Inner /></FmbProvider>;
}
