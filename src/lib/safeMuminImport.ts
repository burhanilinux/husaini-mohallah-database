import { analyzeMuminExcel } from "./excelMuminPreview.js";
import type {
  ExcelMuminRow,
  MuminExcelAnalysis,
  MuminExcelExistingRecord,
} from "./excelMuminPreview";
import { syncMuminExcel } from "./excelMuminSync.js";
import { sbGet } from "./supabase.js";
import { buildMuminImportBlockingMessage } from "./excelMuminImportGuard.ts";

export interface SafeMuminImportProgress {
  stage: string;
  done: number;
  total: number;
}

export interface SafeMuminImportOptions {
  fileName?: string | null;
  importedBy?: string | null;
  existingSectorNames?: readonly unknown[];
  progress?: (progress: SafeMuminImportProgress) => void;
}

export interface SafeMuminImportResult {
  analysis: MuminExcelAnalysis;
  syncResult: unknown;
}

// The UI preview is helpful, but correctness must not depend on the UI state.
// Re-run the blocking checks immediately before any database writes.
export async function safeSyncMuminExcel(
  rows: readonly ExcelMuminRow[] | null | undefined,
  existingRows: readonly MuminExcelExistingRecord[] | null | undefined,
  options?: SafeMuminImportOptions | null,
): Promise<SafeMuminImportResult> {
  const source = Array.isArray(rows) ? rows : [];
  const existing = Array.isArray(existingRows) ? existingRows : [];
  const opts = options || {};
  // Include soft-deleted identities in validation so an Excel row restores
  // the existing unique ITS record instead of being treated as a new person.
  const deletedRows = await sbGet(
    "mumin_data",
    "deleted_at=not.is.null&select=id,its_id,its_number,name,dob,age,gender,phone,email,address,area_sector,family_id,spouse_its_id,status,deleted_at",
  );
  const analysis = analyzeMuminExcel(
    source,
    existing.concat(deletedRows || []),
    opts.existingSectorNames || [],
  );

  const blockingMessage = buildMuminImportBlockingMessage(analysis);
  if (blockingMessage) throw new Error(blockingMessage);

  const syncResult = await syncMuminExcel(source, {
    fileName: opts.fileName || null,
    importedBy: opts.importedBy || null,
    analysisCounts: analysis.counts,
  }, opts.progress);

  return { analysis, syncResult };
}
