// Read-only access to migrated Marafiq attachments in the private marafiq-files bucket.
// Files are exposed only through short-lived signed URLs; never make this bucket public.
import {
  SUPABASE_URL,
  SUPABASE_ANON,
  getToken,
  refreshSession,
} from "./supabase.js";
import { encodeStoragePath } from "./umoorStoragePath.js";

var BUCKET = "marafiq-files";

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

export async function getMarafiqFileUrl(file, expiresIn) {
  if (!file || !file.storage_path) throw new Error("This file has no migrated storage path yet.");
  var response = await storageFetch(
    "object/sign/" + BUCKET + "/" + encodeStoragePath(file.storage_path),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ expiresIn: expiresIn || 900 }),
    }
  );
  if (!response.ok) throw await responseError(response, "Could not create a secure Marafiq file link");
  var data = await response.json();
  if (!data || !data.signedURL) throw new Error("Supabase did not return a signed file link.");
  return data.signedURL.indexOf("http") === 0
    ? data.signedURL
    : SUPABASE_URL + "/storage/v1" + data.signedURL;
}

export async function downloadMarafiqFile(file) {
  var url = await getMarafiqFileUrl(file, 300);
  var response = await fetch(url);
  if (!response.ok) throw await responseError(response, "Marafiq file download failed");
  var blob = await response.blob();
  var objectUrl = URL.createObjectURL(blob);
  var anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = file.file_name || "marafiq-file";
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 5000);
}
