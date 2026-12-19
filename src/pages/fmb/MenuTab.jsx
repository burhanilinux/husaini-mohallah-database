import React, { useState, useEffect } from 'react';
import { dbGet, dbPost, dbDelete, today, dateRange } from './fmbApi';
import { useFmb } from './FmbContext';

export default function MenuTab() {
  var f = useFmb();
  var [start, setStart] = useState(today());
  var [end, setEnd] = useState(today());
  var [kName, setKName] = useState('');
  var [kIts, setKIts] = useState('');
  var [notes, setNotes] = useState('');
  var [items, setItems] = useState([{ name: '', khidmat: '', q: {} }]);
  var [upcoming, setUpcoming] = useState([]);
  var [copyDate, setCopyDate] = useState('');

  async function loadUpcoming() {
    try {
      setUpcoming(await dbGet('fmb_menu?menu_date=gte.' + today() + '&order=menu_date&limit=14&select=*,dishes:fmb_menu_dish(sort_order,dish:fmb_dish(name))'));
    } catch (e) { f.setMsg(e.message); }
  }
  useEffect(function () { loadUpcoming(); }, []);

  async function copyMenu() {
    if (!copyDate) { f.setMsg('Choose the menu date to copy'); return; }
    try {
      var found = await dbGet('fmb_menu?menu_date=eq.' + copyDate +
        '&select=id,khidmat_by_name,khidmat_by_its,notes,dishes:fmb_menu_dish(sort_order,khidmat_by_name,dish:fmb_dish(name),quantities:fmb_dish_quantity(thali_type_id,quantity))');
      if (!found.length) { f.setMsg('No menu found for ' + copyDate); return; }
      var source = found[0];
      var copied = (source.dishes || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; }).map(function (md) {
        var q = {};
        (md.quantities || []).forEach(function (item) { q[item.thali_type_id] = String(item.quantity); });
        return { name: md.dish && md.dish.name ? md.dish.name : '', khidmat: md.khidmat_by_name || '', q: q };
      });
      setItems(copied.length ? copied : [{ name: '', khidmat: '', q: {} }]);
      setKName(source.khidmat_by_name || '');
      setKIts(source.khidmat_by_its || '');
      setNotes(source.notes || '');
      f.setMsg('Copied menu from ' + copyDate + '. Choose the new date and save.');
    } catch (e) { f.setMsg(e.message); }
  }

  function setItem(i, key, val) {
    setItems(items.map(function (it, idx) {
      if (idx !== i) return it;
      var n = Object.assign({}, it); n[key] = val; return n;
    }));
  }
  function setQty(i, typeId, val) {
    setItems(items.map(function (it, idx) {
      if (idx !== i) return it;
      var q = Object.assign({}, it.q); q[typeId] = val;
      return Object.assign({}, it, { q: q });
    }));
  }

  async function save() {
    try {
      var list = items.filter(function (i) { return i.name.trim(); });
      if (!list.length) throw new Error('Add at least one dish');
      if (end < start) throw new Error('End date is before start date');

      var dishMap = {};
      f.dishes.forEach(function (d) { dishMap[d.name.toLowerCase()] = d.id; });
      var newNames = {};
      list.forEach(function (i) {
        var k = i.name.trim().toLowerCase();
        if (!dishMap[k]) newNames[k] = i.name.trim();
      });
      var missing = Object.keys(newNames).map(function (k) { return { name: newNames[k] }; });
      if (missing.length) {
        var made = await dbPost('fmb_dish?on_conflict=name', missing, 'return=representation,resolution=merge-duplicates');
        made.forEach(function (d) { dishMap[d.name.toLowerCase()] = d.id; });
      }

      var dates = dateRange(start, end);
      for (var di = 0; di < dates.length; di++) {
        var menu = await dbPost('fmb_menu?on_conflict=menu_date',
          [{ menu_date: dates[di], khidmat_by_name: kName || null, khidmat_by_its: kIts || null, notes: notes || null }],
          'return=representation,resolution=merge-duplicates');
        var menuId = menu[0].id;
        // Stage the replacement before removing the current menu. If any insert
        // fails, the old menu remains intact and only the staged rows are cleaned.
        var oldRows = await dbGet('fmb_menu_dish?menu_id=eq.' + menuId + '&select=id,quantities:fmb_dish_quantity(thali_type_id,quantity)');
        var oldQuantitiesRemoved = false;
        var md = [];
        var qrows = [];
        try {
          md = await dbPost('fmb_menu_dish', list.map(function (i, idx) {
            return { menu_id: menuId, dish_id: dishMap[i.name.trim().toLowerCase()], sort_order: idx, khidmat_by_name: i.khidmat || null };
          }));
          md.forEach(function (row, idx) {
            f.types.forEach(function (t) {
              var v = list[idx].q[t.id];
              qrows.push({ menu_dish_id: row.id, thali_type_id: t.id, quantity: v === undefined || v === '' ? 1 : Number(v) });
            });
          });
          if (qrows.length) await dbPost('fmb_dish_quantity', qrows, 'return=minimal');

          // Delete dependent quantity rows explicitly; the FK does not cascade.
          var oldIds = (oldRows || []).map(function (row) { return row.id; });
          if (oldIds.length) {
            await dbDelete('fmb_dish_quantity?menu_dish_id=in.(' + oldIds.join(',') + ')');
            oldQuantitiesRemoved = true;
            await dbDelete('fmb_menu_dish?id=in.(' + oldIds.join(',') + ')');
          }
        } catch (replaceError) {
          // Best-effort rollback of staged rows; never delete the previous menu
          // until both replacement inserts have succeeded.
          var newIds = (md || []).map(function (row) { return row.id; });
          if (oldQuantitiesRemoved && oldRows && oldRows.length) {
            var restoreRows = [];
            oldRows.forEach(function (oldRow) {
              (oldRow.quantities || []).forEach(function (q) {
                restoreRows.push({ menu_dish_id: oldRow.id, thali_type_id: q.thali_type_id, quantity: q.quantity });
              });
            });
            if (restoreRows.length) {
              try { await dbPost('fmb_dish_quantity', restoreRows, 'return=minimal'); } catch (_restoreError) {}
            }
          }
          if (newIds.length) {
            try { await dbDelete('fmb_dish_quantity?menu_dish_id=in.(' + newIds.join(',') + ')'); } catch (_cleanupQuantityError) {}
            try { await dbDelete('fmb_menu_dish?id=in.(' + newIds.join(',') + ')'); } catch (_cleanupDishError) {}
          }
          throw replaceError;
        }
      }
      f.setMsg('Saved menu for ' + dates.length + ' day(s)');
      setItems([{ name: '', khidmat: '', q: {} }]);
      f.reload(); loadUpcoming();
    } catch (e) { f.setMsg(e.message); }
  }

  return (
    <div>
      <div className="fmb-card">
        <h3>Create menu for a date range</h3>
        <div className="fmb-row">
          <label>Copy existing menu <input type="date" value={copyDate} onChange={function (e) { setCopyDate(e.target.value); }} /></label>
          <button onClick={copyMenu}>Copy menu</button>
        </div>
        <div className="fmb-row">
          <label>From <input type="date" value={start} onChange={function (e) { setStart(e.target.value); if (e.target.value > end) setEnd(e.target.value); }} /></label>
          <label>To <input type="date" value={end} onChange={function (e) { setEnd(e.target.value); }} /></label>
        </div>
        <div className="fmb-row">
          <input placeholder="Thali khidmat by (name)" value={kName} onChange={function (e) { setKName(e.target.value); }} />
          <input placeholder="Khidmat by ITS no." value={kIts} onChange={function (e) { setKIts(e.target.value); }} />
        </div>
        <datalist id="fmb-dishes">
          {f.dishes.map(function (d) { return <option key={d.id} value={d.name} />; })}
        </datalist>
        <table>
          <thead>
            <tr><th>Dish</th><th>Khidmat by</th>{f.types.map(function (t) { return <th key={t.id}>Qty {t.name}</th>; })}<th></th></tr>
          </thead>
          <tbody>
            {items.map(function (it, i) {
              return (
                <tr key={i}>
                  <td><input list="fmb-dishes" placeholder="Dish name" value={it.name} onChange={function (e) { setItem(i, 'name', e.target.value); }} /></td>
                  <td><input value={it.khidmat} onChange={function (e) { setItem(i, 'khidmat', e.target.value); }} /></td>
                  {f.types.map(function (t) {
                    return <td key={t.id}><input type="number" step="0.5" style={{ width: 70 }} placeholder="1" value={it.q[t.id] === undefined ? '' : it.q[t.id]} onChange={function (e) { setQty(i, t.id, e.target.value); }} /></td>;
                  })}
                  <td><button onClick={function () { setItems(items.filter(function (x, idx) { return idx !== i; })); }}>x</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <div className="fmb-row">
          <button onClick={function () { setItems(items.concat([{ name: '', khidmat: '', q: {} }])); }}>+ Add dish</button>
          <input placeholder="Notes (optional)" value={notes} onChange={function (e) { setNotes(e.target.value); }} />
          <button className="pri" onClick={save}>Save menu</button>
        </div>
        <p className="fmb-hint">New dish names are added to the dish list automatically. Saving a date that already has a menu replaces it.</p>
      </div>

      <div className="fmb-card">
        <h3>Upcoming menus</h3>
        <table>
          <thead><tr><th>Date</th><th>Dishes</th><th>Khidmat by</th></tr></thead>
          <tbody>
            {upcoming.map(function (m) {
              var names = (m.dishes || []).slice().sort(function (a, b) { return a.sort_order - b.sort_order; })
                .map(function (d) { return d.dish && d.dish.name; }).join(', ');
              return <tr key={m.id}><td>{m.menu_date}</td><td>{names}</td><td>{m.khidmat_by_name}</td></tr>;
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
