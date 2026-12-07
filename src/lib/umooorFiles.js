// Umoor file attachments. Rows live in public.umoor_files; the files live in the private
// "umoor-files" bucket and are only ever opened through short-lived signed URLs.
// Images are compressed and PDFs are limited to 5 MB by prepareFile() in umb.js;
// Word / Excel / PowerPoint files are accepted up to the same 5 MB.
import {
  SUPABASE_URL, SUPABASE_ANON, getToken, refreshSession,
  sbGet, sbInsert, sbDelete, logActivity,
} from "./supabase.js";
import { prepareFile, MAX_PDF_BYTES } from "./umb.js";

export var UMOOR_BUCKET = "umoor-files";

var OFFICE_TYPES = {
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
};

export var ACCEPT_ATTR = "image/jpeg,image/png,image/webp,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx";

function safeName(name) {
  var s = String(name || "file").normalize("NFKD").replace(/[^\w.\-]+/g, "_").replace(/^_+|_+$/g, "");
  return (s || "file").slice(-80);
}
function encodePath(path) { return path.split("/").map(encodeURIComponent).join("/"); }

// Authenticated storage helper (retries once after a token refresh).
async function storageFetch(path, options) {
  async function go(token) {
    var headers = Object.assign({ apikey: SUPABASE_ANON, Authorization: "Bearer " + token }, options.headers || {});
    return fetch(SUPABASE_URL + "/storage/v1/" + path, Object.assign({}, options, { headers: headers }));
  }
  var res = await go(getToken());
  if (res.status === 401) {
    var fresh = await refreshSession();
    if (fresh && fresh.access_token) res = await go(fresh.access_token);
  }
  return res;
}

async function prepare(file) {
  if (!file) throw new Error("Choose a file first.");
  var ext = String(file.name || "").split(".").pop().toLowerCase();
  if (OFFICE_TYPES[ext]) {
    if (file.size > MAX_PDF_BYTES) throw new Error("File is " + (file.size / 1048576).toFixed(1) + " MB. Keep Word, Excel and PowerPoint files under 5 MB.");
    return { blob: file, name: safeName(file.name), type: OFFICE_TYPES[ext] };
  }
  try {
    return await prepareFile(file);
  } catch (e) {
    if (/Only JPG, PNG, WebP or PDF/.test(e.message || "")) throw new Error("Allowed files: JPG, PNG, WebP, PDF, Word, Excel or PowerPoint.");
    throw e;
  }
}

export function listUmoorFiles() {
  return sbGet("umoor_documents", "select=*&order=created_at.desc");
}

// File first, then the row; the file is removed again if the row cannot be saved.
export async function uploadUmoorFile(opts) {
  var umoorId = opts.umoorId, file = opts.file;
  if (!umoorId) throw new Error("Choose an Umoor first.");
  var prepared = await prepare(file);
  var path = "umoor-" + umoorId + "/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "-" + prepared.name;

  var up = await storageFetch("object/" + UMOOR_BUCKET + "/" + encodePath(path), {
    method: "POST",
    headers: { "Content-Type": prepared.type, "Cache-Control": "max-age=31536000" },
    body: prepared.blob,
  });
  if (!up.ok) {
    var msg = "Upload failed (" + up.status + ").";
    try { var j = await up.json(); if (j && j.message) msg += " " + j.message; } catch (_e) {}
    throw new Error(msg);
  }

  try {
    var rows = await sbInsert("umoor_documents", {
      umoor_id: umoorId, title: String(opts.title || "").trim(), file_name: prepared.name, storage_path: path,
      mime_type: prepared.type, size_bytes: prepared.blob.size, uploaded_by: opts.userEmail || "Unknown",
    });
    var row = Array.isArray(rows) ? rows[0] : rows;
    await logActivity("create", "umoor_file", (opts.umoorName || "Umoor") + " — " + (opts.title || prepared.name), opts.userEmail);
    return row;
  } catch (e) {
    try { await storageFetch("object/" + UMOOR_BUCKET + "/" + encodePath(path), { method: "DELETE" }); } catch (_e2) {}
    throw e;
  }
}

// Row first (so nothing visible points at a missing file), then the file.
export async function deleteUmoorFile(f, umoorName, userEmail) {
  await sbDelete("umoor_documents", f.id);
  try { await storageFetch("object/" + UMOOR_BUCKET + "/" + encodePath(f.storage_path), { method: "DELETE" }); } catch (_e) {}
  await logActivity("delete", "umoor_file", (umoorName || "Umoor") + " — " + (f.title || f.file_name), userEmail);
}

export async function getUmoorFileUrl(f, expiresIn) {
  var res = await storageFetch("object/sign/" + UMOOR_BUCKET + "/" + encodePath(f.storage_path), {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ expiresIn: expiresIn || 3600 }),
  });
  if (!res.ok) throw new Error("Could not open this file (" + res.status + ").");
  var data = await res.json();
  if (!data || !data.signedURL) throw new Error("Storage did not return a file link.");
  return data.signedURL.indexOf("http") === 0 ? data.signedURL : SUPABASE_URL + "/storage/v1" + data.signedURL;
}

export async function downloadUmoorFile(f) {
  var url = await getUmoorFileUrl(f, 300);
  var res = await fetch(url);
  if (!res.ok) throw new Error("Download failed (" + res.status + ").");
  var blob = await res.blob();
  var a = document.createElement("a");
  var objectUrl = URL.createObjectURL(blob);
  a.href = objectUrl; a.download = f.file_name || "file"; a.click();
  setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 5000);
}
