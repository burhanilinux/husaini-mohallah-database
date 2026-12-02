import React, { useState } from 'react';
import { FmbProvider, useFmb } from './FmbContext';
import { dbPost, dbPatch } from './fmbApi';
import EnrollmentTab from './EnrollmentTab';
import MenuTab from './MenuTab';
import StopTab from './StopTab';
import DailyTab from './DailyTab';
import TakhmeenTab from './TakhmeenTab';

var CSS = '' +
  '.fmb{font-family:Roboto,sans-serif;font-size:14px;max-width:1100px;margin:0 auto;padding:12px;color:#e6e9ef;color-scheme:dark}' +
  '.fmb-tabs{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px}' +
  '.fmb-tabs button{padding:8px 14px;border:1px solid #2b374b;background:#151c27;color:#cfd6e2;border-radius:6px;cursor:pointer}' +
  '.fmb-tabs button.on{background:#c9a227;color:#1a1405;border-color:#c9a227;font-weight:600}' +
  '.fmb-card{background:#151c27;border:1px solid #263042;border-radius:8px;padding:12px;margin-bottom:12px;overflow-x:auto;color:#e6e9ef}' +
  '.fmb-card h3{margin:0 0 8px;color:#f2f4f8}.fmb-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0}' +
  '.fmb label{color:#cfd6e2}' +
  '.fmb input,.fmb select{padding:6px 8px;border:1px solid #33405a;background:#0f1520;color:#e6e9ef;border-radius:4px;font-size:13px}' +
  '.fmb input::placeholder{color:#6f7a8c}.fmb input:focus,.fmb select:focus{outline:none;border-color:#c9a227}' +
  '.fmb input[type=checkbox]{accent-color:#c9a227}' +
  '.fmb button{padding:6px 10px;border:1px solid #33405a;background:#1c2535;color:#e6e9ef;border-radius:4px;cursor:pointer}' +
  '.fmb button:hover{border-color:#c9a227}' +
  '.fmb button.pri{background:#c9a227;color:#1a1405;border-color:#c9a227;font-weight:600}' +
  '.fmb table{border-collapse:collapse;width:100%;margin-top:8px}.fmb th,.fmb td{border-bottom:1px solid #263042;padding:5px 6px;text-align:left;color:#e6e9ef}' +
  '.fmb th{background:#1c2535;color:#aab4c5;font-size:12px;text-transform:uppercase;letter-spacing:.04em}.fmb tr.off{opacity:.5}' +
  '.fmb-pick{padding:6px 8px;border:1px solid #2b374b;border-radius:4px;margin:3px 0;cursor:pointer}' +
  '.fmb-pick.on{background:#1d2736;border-color:#c9a227}.chip{background:#1f2a3c;border:1px solid #2b374b;border-radius:10px;padding:2px 8px;color:#e6e9ef}' +
  '.fmb-hint{color:#8b95a7;font-size:12px}.fmb-msg{background:#3a2f12;border:1px solid #7a6320;color:#f3e3b0;padding:8px;border-radius:6px;margin-bottom:10px}';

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
  var tabs = [['daily', 'Daily & Delivery'], ['menu', 'Menu'], ['enroll', 'Enrollment'], ['stop', 'Stop Thali'], ['takhmeen', 'Takhmeen'], ['setup', 'Setup']];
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
      {tab === 'takhmeen' && <TakhmeenTab />}
      {tab === 'setup' && <SetupTab />}
    </div>
  );
}

export default function FmbPage() {
  return <FmbProvider><Inner /></FmbProvider>;
}
