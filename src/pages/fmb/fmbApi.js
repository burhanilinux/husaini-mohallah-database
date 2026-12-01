import { getToken } from '../../lib/supabase';

// ADJUST to your mumin_data column names
export var MUMIN = { name: 'full_name', its: 'its_no', sector: 'area_sector' };

var BASE = import.meta.env.VITE_SUPABASE_URL + '/rest/v1/';
var KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

export async function api(method, path, body, prefer) {
  var tok = await getToken();
  var h = { apikey: KEY, Authorization: 'Bearer ' + (tok || KEY), 'Content-Type': 'application/json' };
  if (prefer) h.Prefer = prefer;
  var res = await fetch(BASE + path, { method: method, headers: h, body: body === undefined ? undefined : JSON.stringify(body) });
  var text = await res.text();
  if (!res.ok) throw new Error(text || res.statusText);
  return text ? JSON.parse(text) : null;
}
export function dbGet(path) { return api('GET', path); }
export function dbPost(path, rows, prefer) { return api('POST', path, rows, prefer || 'return=representation'); }
export function dbPatch(path, body) { return api('PATCH', path, body, 'return=representation'); }
export function dbDelete(path) { return api('DELETE', path); }
export function dbRpc(fn, args) { return api('POST', 'rpc/' + fn, args || {}); }

export function mSelect() {
  return 'mumin:mumin_data(' + MUMIN.name + ',' + MUMIN.its + ',' + MUMIN.sector + ')';
}
export function toISO(d) {
  var m = d.getMonth() + 1, day = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (day < 10 ? '0' : '') + day;
}
export function today() { return toISO(new Date()); }
export function dateRange(a, b) {
  var out = [], d = new Date(a + 'T00:00:00'), e = new Date(b + 'T00:00:00');
  while (d <= e) { out.push(toISO(d)); d.setDate(d.getDate() + 1); }
  return out;
}
export function esc(s) {
  return String(s == null ? '' : s).split('&').join('&amp;').split('<').join('&lt;').split('>').join('&gt;');
}
export function openPrint(html) {
  var blob = new Blob([html], { type: 'text/html' });
  window.open(URL.createObjectURL(blob), '_blank');
}
