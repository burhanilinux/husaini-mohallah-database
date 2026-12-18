import React, { useState } from 'react';
import './fmb.css';
import { FmbProvider, useFmb } from './FmbContext';
import { dbPost, dbPatch } from './fmbApi';
import EnrollmentTab from './EnrollmentTab';
import MenuTab from './MenuTab';
import StopTab from './StopTab';
import DailyTab from './DailyTab';
import TakhmeenTab from './TakhmeenTab';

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
      <header className="page-hdr">
        <h1 className="page-title">FMB</h1>
        <p className="page-sub">Thali, delivery and Takhmeen management</p>
      </header>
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
