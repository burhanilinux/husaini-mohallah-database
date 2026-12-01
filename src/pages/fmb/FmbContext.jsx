import React, { createContext, useContext, useState, useEffect } from 'react';
import { dbGet } from './fmbApi';

var Ctx = createContext(null);
export function useFmb() { return useContext(Ctx); }

export function FmbProvider(props) {
  var [types, setTypes] = useState([]);
  var [dishes, setDishes] = useState([]);
  var [distributors, setDistributors] = useState([]);
  var [msg, setMsg] = useState('');

  async function load() {
    try {
      var r = await Promise.all([
        dbGet('fmb_thali_type?order=sort_order'),
        dbGet('fmb_dish?deleted_at=is.null&order=name'),
        dbGet('fmb_distributor?deleted_at=is.null&order=name')
      ]);
      setTypes(r[0]); setDishes(r[1]); setDistributors(r[2]);
    } catch (e) { setMsg(e.message); }
  }
  useEffect(function () { load(); }, []);

  var value = { types: types, dishes: dishes, distributors: distributors, reload: load, msg: msg, setMsg: setMsg };
  return <Ctx.Provider value={value}>{props.children}</Ctx.Provider>;
}
