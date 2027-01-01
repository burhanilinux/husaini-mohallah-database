// PRIVATE REMARKS — data access + print helpers.
// Notes must NEVER be added to MUMIN_LIST_COLS, MUMIN_COLS, FIELD_OPTIONS,
// FULL_PROFILE_SECTIONS, liveMap, backups or Excel exports. They reach a print
// only through printableNotes() (flagged + user ticked the print checkbox).
import { useCallback, useEffect, useRef, useState } from "react";
import { sbGet, sbInsert, sbUpdate, sbDelete } from "./supabase.js";

export { nowStamp, splitStamp, stampNote, noteLines } from "./noteText.ts";

// kind: "mumin" (id = mumin_data.id) or "family" (id = families.family_id)
/**
 * @param {"mumin" | "family"} kind
 * @param {string | number | null | undefined} id
 * @param {boolean} enabled
 */
export function useRecordNotes(kind, id, enabled) {
  var [notes, setNotes] = useState([]);
  var [loading, setLoading] = useState(false);
  var [error, setError] = useState("");
  var latest = useRef(0);
  var column = kind === "family" ? "family_id" : "mumin_id";
  var active = !!enabled && id !== null && id !== undefined && id !== "";

  var reload = useCallback(async function () {
    var ticket = ++latest.current;
    if (!active) { setNotes([]); setError(""); return; }
    setLoading(true); setError("");
    try {
      var rows = await sbGet("record_notes", "select=*&" + column + "=eq." + encodeURIComponent(id) + "&order=created_at.desc");
      if (ticket === latest.current) setNotes(Array.isArray(rows) ? rows : []);
    } catch (e) {
      if (ticket === latest.current) { setNotes([]); setError(e.message || "Could not load notes."); }
    } finally {
      if (ticket === latest.current) setLoading(false);
    }
  }, [active, column, id]);

  useEffect(function () { reload(); }, [reload]);

  async function add(text, printable, email) {
    var body = { note: String(text).trim(), is_printable: !!printable, created_by: email || "Unknown" };
    body[column] = id;
    await sbInsert("record_notes", body, false);
    await reload();
  }
  async function update(noteId, text, printable) {
    await sbUpdate("record_notes", noteId, { note: String(text).trim(), is_printable: !!printable, updated_at: new Date().toISOString() });
    await reload();
  }
  async function remove(noteId) {
    await sbDelete("record_notes", noteId);
    await reload();
  }

  return { notes: notes, loading: loading, error: error, reload: reload, add: add, update: update, remove: remove };
}

// Pure print helpers live in TypeScript; the React/Supabase hook stays here.
export {
  printableNotes,
  REMARKS_CSS,
  remarksSectionHtml,
} from "./notesPrintHelpers.ts";
