export interface MuminA4WarningRecord {
  its_number?: unknown;
  phone?: unknown;
  dob?: unknown;
  age?: unknown;
  area_sector?: unknown;
}

export interface MuminA4FamilyWarningRecord {
  hof_its_id?: unknown;
}

/** Return the existing data-quality warnings shown on the Mumin A4 profile. */
export function getMuminA4DataQualityWarnings(
  mumin: MuminA4WarningRecord,
  familyRecord: MuminA4FamilyWarningRecord | null | undefined,
): string[] {
  const warnings: string[] = [];
  if (!mumin.its_number) warnings.push("Missing ITS number");
  if (!mumin.phone) warnings.push("Missing phone number");
  if (!mumin.dob && !mumin.age) warnings.push("Missing DOB / age");
  if (!mumin.area_sector) warnings.push("Area Sector not assigned");
  if (!familyRecord) warnings.push("Family record not assigned");
  if (familyRecord && !familyRecord.hof_its_id) warnings.push("Family has no HOF assigned");
  return warnings;
}
