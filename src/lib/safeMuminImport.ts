import { analyzeMuminExcel } from "./excelMuminPreview.js";
import type {
  ExcelMuminRow,
  MuminExcelExistingRecord,
} from "./excelMuminPreview";
import { syncMuminExcel } from "./excelMuminSync.js";
import { sbGet } from "./supabase.js";
import { buildMuminImportBlockingMessage } from "./excelMuminImportGuard";

import type {
  SafeMuminImportOptions,
  SafeMuminImportProgress,
  SafeMuminImportResult,
} from "../types/import";

export type {
  SafeMuminImportOptions,
  SafeMuminImportProgress,
  SafeMuminImportResult,
} from "../types/import";

const COMPARE_COLUMNS =
  "id,its_id,its_number,name,dob,age,gender,phone,email,address,area_sector,sub_sector_id,family_id," +
  "spouse_its_id,status,deleted_at,ashara_mubaraka,occupation,sub_occupation,qualification,languages," +
  "hunars,marital_status,blood_group,misaq,city,vatan,nationality,whatsapp_no,housing,type_of_house," +
  "data_verification_status,photo_verification_status,quran_sanad,qadambosi_sharaf," +
  "raudat_tahera_ziyarat,karbala_ziyarat,warakatul_tarkhis,last_scanned_event,last_scanned_place";

// Compares the workbook with fresh database rows, including trashed ones.
export async function previewMuminImport(
  rows: readonly ExcelMuminRow[],
  existingSectorNames: readonly unknown[],
) {
  const [existing, subSectors] = await Promise.all([
    sbGet("mumin_data", "select=" + COMPARE_COLUMNS + "&order=id.asc"),
    sbGet("sub_sectors", "select=id,name&order=id.asc"),
  ]);
  const names: Record<string, string> = {};
  ((subSectors || []) as { id: unknown; name: string }[]).forEach((s) => { names[String(s.id)] = s.name; });
  return analyzeMuminExcel(rows, (existing || []) as MuminExcelExistingRecord[], existingSectorNames, names);
}

// Correctness must not depend on the UI state, so the checks run again before any write.
export async function safeSyncMuminExcel(
  rows: readonly ExcelMuminRow[] | null | undefined,
  options?: SafeMuminImportOptions | null,
): Promise<SafeMuminImportResult> {
  const source = Array.isArray(rows) ? rows : [];
  const opts = options || {};
  const analysis = await previewMuminImport(source, opts.existingSectorNames || []);

  const blockingMessage = buildMuminImportBlockingMessage(analysis);
  if (blockingMessage) throw new Error(blockingMessage);

  const syncResult = await syncMuminExcel(source, {
    fileName: opts.fileName || null,
    importedBy: opts.importedBy || null,
    analysisCounts: analysis.counts,
  }, opts.progress);

  return { analysis, syncResult };
}
