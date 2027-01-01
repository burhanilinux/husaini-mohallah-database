// Private-bucket photo access.
// photo_url may hold a legacy public URL (".../object/public/uploads/<path>") or a bare
// storage path. Either way we extract the path and ask Storage for a short-lived signed
// URL. Requests made in the same tick are batched into ONE call, so a list with hundreds
// of avatars costs a single round-trip.
import { SUPABASE_URL, SUPABASE_ANON, getToken } from "./supabase.js";
import { photoPath } from "./photoPath.js";
export { photoPath } from "./photoPath.js";

var BUCKET = "uploads";
var TTL_SECONDS = 900;
var STORAGE_CACHE_KEY = "hm_photo_url_cache";
/** @type {Map<string, { url: string, exp: number }>} */
var cache = new Map();   // path -> { url, exp }
try { var saved = JSON.parse(localStorage.getItem(STORAGE_CACHE_KEY) || "{}"); Object.keys(saved).forEach(function (p) { if (saved[p] && saved[p].url && saved[p].exp > Date.now()) cache.set(p, saved[p]); }); } catch (_e) {}
/** @returns {void} */
function persistCache() { try {
  /** @type {Record<string, { url: string, exp: number }>} */
  var saved = {};
  cache.forEach(function (v, p) { if (v.exp > Date.now()) saved[p] = v; });
  localStorage.setItem(STORAGE_CACHE_KEY, JSON.stringify(saved));
} catch (_e) {} }
/** @type {Map<string, Array<(url: string | null) => void>>} */
var queue = new Map();   // path -> [resolve, ...]
/** @type {ReturnType<typeof setTimeout> | null} */
var timer = null;

/** @returns {Promise<void>} */
async function flush() {
  timer = null;
  var batch = queue;
  queue = new Map();
  var paths = Array.from(batch.keys());
  /** @type {Record<string, string>} */
  var signed = {};
  try {
    var res = await fetch(SUPABASE_URL + "/storage/v1/object/sign/" + BUCKET, {
      method: "POST",
      headers: { "Content-Type": "application/json", "apikey": SUPABASE_ANON, "Authorization": "Bearer " + getToken() },
      body: JSON.stringify({ expiresIn: TTL_SECONDS, paths: paths }),
    });
    if (res.ok) {
      var rows = await res.json();
      (Array.isArray(rows) ? rows : []).forEach(function (r) {
        if (r && r.path && r.signedURL) signed[r.path] = SUPABASE_URL + "/storage/v1" + r.signedURL;
      });
    }
  } catch { /* network error: callers fall back to the stored value */ }
  paths.forEach(function (p) {
    var url = signed[p] || null;
    if (url) cache.set(p, { url: url, exp: Date.now() + (TTL_SECONDS - 300) * 1000 });
    batch.get(p).forEach(function (done) { done(url); });
  });
  if (Object.keys(signed).length) persistCache();
}

// Resolves to a displayable URL, or null when signing failed.
// Signed URLs are bearer links: discard both memory and persisted cache on sign-out.
/** @returns {void} */
export function clearPhotoUrlCache() {
  if (timer) { clearTimeout(timer); timer = null; }
  queue.forEach(function (callbacks) { callbacks.forEach(function (done) { done(null); }); });
  queue.clear();
  cache.clear();
  try { localStorage.removeItem(STORAGE_CACHE_KEY); } catch (_e) {}
}

/**
 * @param {string | null | undefined} value
 * @returns {Promise<string | null>}
 */
export function getPhotoUrl(value) {
  var path = photoPath(value);
  if (!path) return Promise.resolve(value || null);
  var hit = cache.get(path);
  if (hit && hit.exp > Date.now()) return Promise.resolve(hit.url);
  return new Promise(function (resolve) {
    if (!queue.has(path)) queue.set(path, []);
    queue.get(path).push(resolve);
    if (!timer) timer = setTimeout(flush, 20);
  });
}
