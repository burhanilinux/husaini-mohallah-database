import type {
  MuminImportLogCounts,
  MuminImportLogMeta,
  MuminImportLogPayload,
} from "../types/excel";

export type {
  MuminImportLogCounts,
  MuminImportLogMeta,
  MuminImportLogPayload,
} from "../types/excel";

export function buildMuminImportLogPayload(
  meta: MuminImportLogMeta | null | undefined,
  counts: MuminImportLogCounts | null | undefined,
): MuminImportLogPayload {
  const total = counts
    ? (counts.new || 0) +
      (counts.updated || 0) +
      (counts.unchanged || 0) +
      (counts.conflicts || 0) +
      (counts.invalid || 0)
    : null;

  return {
    file_name: (meta && meta.fileName) || null,
    imported_by: (meta && meta.importedBy) || null,
    total_rows: total,
    new_count: counts ? counts.new : null,
    updated_count: counts ? counts.updated : null,
    unchanged_count: counts ? counts.unchanged : null,
    conflict_count: counts ? counts.conflicts : null,
    invalid_count: counts ? counts.invalid : null,
  };
}
