import { analyzeMuminExcel } from "./excelMuminPreview.js";
import { syncMuminExcel } from "./excelMuminSync.js";
import { sbGet } from "./supabase.js";
import { buildMuminImportBlockingMessage } from "./excelMuminImportGuard.ts";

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

  var blockingMessage = buildMuminImportBlockingMessage(analysis);
  if (blockingMessage) throw new Error(blockingMessage);

  var syncResult = await syncMuminExcel(source, {
    fileName: opts.fileName || null,
    importedBy: opts.importedBy || null,
    analysisCounts: analysis.counts,
  }, opts.progress);

  return { analysis: analysis, syncResult: syncResult };
}
