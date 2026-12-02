import React, { useState } from 'react';
import { dbGet } from './fmbApi';
import { useFmb } from './FmbContext';

export default function MemberPicker(props) {
  var f = useFmb();
  var [q, setQ] = useState('');
  var [found, setFound] = useState([]);

  async function search() {
    var t = q.trim();
    if (!t) return;
    var cond = isNaN(Number(t)) ? 'name=ilike.*' + encodeURIComponent(t) + '*' : 'its_number=eq.' + t;
    try {
      setFound(await dbGet('mumin_data?deleted_at=is.null&' + cond + '&limit=10&select=id,name,its_number,area_sector'));
    } catch (e) { f.setMsg(e.message); }
  }

  if (props.picked) {
    return (
      <div className="fmb-row">
        <span className="chip">{props.picked.name} - {props.picked.its_number}</span>
        <button onClick={function () { props.onPick(null); setFound([]); setQ(''); }}>Change</button>
      </div>
    );
  }
  return (
    <div>
      <div className="fmb-row">
        <input placeholder="Search member by name or ITS no." value={q} onChange={function (e) { setQ(e.target.value); }}
          onKeyDown={function (e) { if (e.key === 'Enter') search(); }} />
        <button onClick={search}>Search</button>
      </div>
      {found.map(function (m) {
        return <div key={m.id} className="fmb-pick" onClick={function () { props.onPick(m); }}>
          {m.name} - {m.its_number} {m.area_sector ? '(' + m.area_sector + ')' : ''}
        </div>;
      })}
    </div>
  );
}
