export interface MuminDuplicateWarningForm {
  phone?: string | null;
  name?: string | null;
  dob?: string | null;
}

export interface MuminDuplicateWarningRecord {
  id?: number | null;
  deleted_at?: unknown;
  phone?: string | null;
  name?: string | null;
  dob?: string | null;
  its_number?: string | null;
}

/**
 * Detect likely duplicate Mumin records without blocking legitimate shared
 * family phone numbers or name/date-of-birth coincidences.
 * Preserve the existing warning text and comparison rules.
 */
export function getMuminDuplicateWarnings<
  T extends MuminDuplicateWarningRecord,
>(
  form: MuminDuplicateWarningForm,
  existingMumin: readonly T[] | null | undefined,
  editId: number | null,
): string[] {
  const warnings: string[] = [];
  const list = (existingMumin || []).filter(
    (member) => member.id !== editId && !member.deleted_at,
  );

  if (form.phone && form.phone.trim()) {
    const cleanedPhone = form.phone.replace(/[^0-9]/g, "");
    if (cleanedPhone.length >= 7) {
      const phoneDupes = list.filter(
        (member) =>
          member.phone &&
          member.phone.replace(/[^0-9]/g, "") === cleanedPhone,
      );
      if (phoneDupes.length > 0) {
        const names = phoneDupes.map((member) => member.name).join(", ");
        warnings.push(
          "This phone number is already used by: " +
            names +
            ". This may be intentional (e.g. a shared family number).",
        );
      }
    }
  }

  if (form.name && form.name.trim() && form.dob) {
    const nameNorm = form.name.trim().toLowerCase();
    const nameDobDupe = list.find(
      (member) =>
        member.name &&
        member.name.trim().toLowerCase() === nameNorm &&
        member.dob === form.dob,
    );
    if (nameDobDupe) {
      warnings.push(
        "A record with the same name and date of birth already exists (ITS: " +
          nameDobDupe.its_number +
          "). Please confirm this isn't a duplicate entry.",
      );
    }
  }

  return warnings;
}
