import { analyzeMuminExcel } from "./excelMuminPreview.js";
import { syncMuminExcel } from "./excelMuminSync.js";
import { sbGet } from "./supabase.js";

// The UI preview is helpful, but correctness must not depend on the UI state.
// Re-run the blocking checks immediately before any database writes.
export async function safeSyncMuminExcel(rows, existingRows, options) {
  var source = Array.isArray(rows) ? rows : [];
  var existing = Array.isArray(existingRows) ? existingRows : [];
  var opts = options || {};
  // Include soft-deleted identities in validation so an Excel row restores
  // the existing unique ITS record instead of being treated as a new person.
  var deletedRows = await sbGet("mumin_data", "deleted_at=not.is.null&select=id,its_id,its_number,name,dob,age,gender,phone,email,address,area_sector,family_id,spouse_its_id,status,deleted_at");
  var analysis = analyzeMuminExcel(source, existing.concat(deletedRows || []), opts.existingSectorNames || []);

  if (analysis.blocking) {
    var duplicateCount = (analysis.details.conflicts || []).filter(function (item) {
      return String(item.reason || "").indexOf("Duplicate ITS_ID") === 0;
    }).length;
    var invalidCount = analysis.counts.invalid || 0;
    var reasons = [];
    if (invalidCount) reasons.push(invalidCount + " invalid row(s)");
    if (duplicateCount) reasons.push(duplicateCount + " duplicate ITS_ID conflict(s)");
    throw new Error("Synchronization blocked: " + reasons.join(" and ") + ". Resolve the preview errors before importing.");
  }

  var syncResult = await syncMuminExcel(source, {
    fileName: opts.fileName || null,
    importedBy: opts.importedBy || null,
    analysisCounts: analysis.counts,
  }, opts.progress);

  return { analysis: analysis, syncResult: syncResult };
}
