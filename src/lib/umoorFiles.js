// Umoor file attachments stored in the private "umoor-files" bucket.
// Metadata lives in public.umoor_documents. Files are only exposed through
// short-lived signed URLs; access is enforced by the Supabase RLS/storage policies.

import {
  SUPABASE_URL,
  SUPABASE_ANON,
  getToken,
  refreshSession,
  sbGet,
  sbInsert,
  sbDelete,
  logActivity,
} from "./supabase.js";

export var ACCEPT_ATTR = ".jpg,.jpeg,.png,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx";
var BUCKET = "umoor-files";
var MAX_FILE_BYTES = 5 * 1024 * 1024;
var ALLOWED_EXT = /\.(jpe?g|png|webp|pdf|docx?|xlsx?|pptx?)$/i;

function safeName(name) {
  var cleaned = String(name || "file")
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return (cleaned || "file").slice(-100);
}

function encodePath(path) {
  return path.split("/").map(encodeURIComponent).join("/");
}

async function storageFetch(path, options) {
  async function send(token) {
    var headers = Object.assign({
      apikey: SUPABASE_ANON,
      Authorization: "Bearer " + token,
    }, options.headers || {});
    return fetch(SUPABASE_URL + "/storage/v1/" + path, Object.assign({}, options, { headers: headers }));
  }

  var response = await send(getToken());
  if (response.status === 401) {
    var session = await refreshSession();
    if (session && session.access_token) response = await send(session.access_token);
  }
  return response;
}

async function responseError(response, fallback) {
  var message = fallback + " (" + response.status + ").";
  try {
    var body = await response.json();
    if (body && (body.message || body.error)) message += " " + (body.message || body.error);
  } catch (_e) {}
  return new Error(message);
}

export async function listUmoorFiles() {
  var rows = await sbGet("umoor_documents", "select=*&order=created_at.desc");
  return Array.isArray(rows) ? rows : [];
}

export async function uploadUmoorFile(options) {
  var file = options && options.file;
  var umoorId = options && options.umoorId;

  if (!file) throw new Error("Choose a file to upload.");
  if (umoorId == null || umoorId === "") throw new Error("Umoor is required.");
  if (!ALLOWED_EXT.test(file.name || "")) {
    throw new Error("Choose a JPG, PNG, WebP, PDF, Word, Excel or PowerPoint file.");
  }
  if (file.size > MAX_FILE_BYTES) throw new Error("File is larger than 5 MB.");

  var fileName = safeName(file.name);
  var storagePath = String(umoorId) + "/" + Date.now() + "-" +
    Math.random().toString(36).slice(2, 8) + "-" + fileName;

  var upload = await storageFetch(
    "object/" + BUCKET + "/" + encodePath(storagePath),
    {
      method: "POST",
      headers: {
        "Content-Type": file.type || "application/octet-stream",
        "Cache-Control": "max-age=3600",
        "x-upsert": "false",
      },
      body: file,
    }
  );

  if (!upload.ok) throw await responseError(upload, "File upload failed");

  try {
    var rows = await sbInsert("umoor_documents", {
      umoor_id: umoorId,
      title: String(options.title || "").trim(),
      file_name: fileName,
      storage_path: storagePath,
      mime_type: file.type || null,
      size_bytes: file.size,
      uploaded_by: options.userEmail || "Unknown",
    });
    await logActivity(
      "create",
      "umoor_document",
      (options.umoorName || "Umoor") + " · " + fileName,
      options.userEmail
    );
    return Array.isArray(rows) ? rows[0] : rows;
  } catch (error) {
    // Avoid leaving an orphaned object if metadata insertion fails.
    try {
      await storageFetch("object/" + BUCKET + "/" + encodePath(storagePath), { method: "DELETE" });
    } catch (_cleanupError) {}
    throw error;
  }
}

export async function getUmoorFileUrl(file, expiresIn) {
  if (!file || !file.storage_path) throw new Error("File storage path is missing.");

  var response = await storageFetch(
    "object/sign/" + BUCKET + "/" + encodePath(file.storage_path),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: expiresIn || 900 }),
    }
  );

  if (!response.ok) throw await responseError(response, "Could not create a secure file link");
  var data = await response.json();
  if (!data || !data.signedURL) throw new Error("Supabase did not return a signed file link.");

  return data.signedURL.indexOf("http") === 0
    ? data.signedURL
    : SUPABASE_URL + "/storage/v1" + data.signedURL;
}

export async function downloadUmoorFile(file) {
  var url = await getUmoorFileUrl(file, 300);
  var response = await fetch(url);
  if (!response.ok) throw await responseError(response, "File download failed");

  var blob = await response.blob();
  var objectUrl = URL.createObjectURL(blob);
  var anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = file.file_name || "umoor-file";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 5000);
}

export async function deleteUmoorFile(file, umoorName, userEmail) {
  if (!file || !file.id || !file.storage_path) throw new Error("File record is incomplete.");

  // Delete the private object first. Keep the metadata row if storage deletion fails.
  var response = await storageFetch(
    "object/" + BUCKET + "/" + encodePath(file.storage_path),
    { method: "DELETE" }
  );
  if (!response.ok && response.status !== 404) {
    throw await responseError(response, "Could not delete the stored file");
  }

  await sbDelete("umoor_documents", file.id);
  await logActivity(
    "delete",
    "umoor_document",
    (umoorName || "Umoor") + " · " + (file.title || file.file_name || "file"),
    userEmail
  );
}
