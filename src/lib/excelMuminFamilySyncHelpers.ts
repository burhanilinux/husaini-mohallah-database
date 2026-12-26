import type { ExcelFamilyPayload } from "./excelMuminSyncHelpers";

export interface ExcelExistingFamilyRecord {
  family_id: unknown;
  hof_its_id: unknown;
}

export interface ExcelFamilySyncPlan {
  newFamilies: ExcelFamilyPayload[];
  hofUpdates: ExcelFamilyPayload[];
}

/** Separate new-family inserts from HOF corrections without performing database operations. */
export function buildFamilySyncPlan(
  families: readonly ExcelFamilyPayload[],
  existingFamilyRows: readonly ExcelExistingFamilyRecord[],
): ExcelFamilySyncPlan {
  const existingFamilyById: Record<string, ExcelExistingFamilyRecord> = {};
  existingFamilyRows.forEach((family) => {
    existingFamilyById[String(family.family_id)] = family;
  });

  const newFamilies = families.filter(
    (family) => !existingFamilyById[String(family.family_id)],
  );
  const hofUpdates = families.filter((family) => {
    const existing = existingFamilyById[String(family.family_id)];
    return (
      !!existing &&
      family.hof_its_id !== null &&
      String(existing.hof_its_id) !== String(family.hof_its_id)
    );
  });

  return { newFamilies, hofUpdates };
}
