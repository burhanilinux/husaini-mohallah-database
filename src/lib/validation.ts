import { getMuminDuplicateWarnings } from "./muminDuplicates";

// ── Form shapes ───────────────────────────────────────────────────

export interface MuminValidationForm {
  name?: string | null;
  its_number?: string | null;
  phone?: string | null;
  email?: string | null;
  dob?: string | null;
}

export interface ExistingMuminValidationRecord {
  id: number;
  its_number?: string | null;
  name?: string | null;
  deleted_at?: string | null;
}

export interface UmoorFileValidationForm {
  title?: string | null;
  umoor_type?: string | null;
  year?: string | number | null;
}

// ── Field validators ──────────────────────────────────────────────
export function validatePhone(phone: string | null | undefined): boolean {
  if (!phone) return true; // optional
  const cleaned = phone.replace(/[^0-9+]/g, "");
  return cleaned.length >= 7 && cleaned.length <= 15;
}

export function validateEmail(email: string | null | undefined): boolean {
  if (!email) return true; // optional
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validateITS(its: string | null | undefined): boolean {
  if (!its) return false;
  return /^[0-9]{8}$/.test(its.trim());
}

// ── Duplicate warning detectors (non-blocking) ───────────────────
export { getMuminDuplicateWarnings };

// ── Form-level validators ─────────────────────────────────────────
/**
 * Validates the Mumin add/edit form.
 * Returns an empty array when the form is valid.
 */
export function validateMuminForm(
  form: MuminValidationForm,
  existingMumin: readonly ExistingMuminValidationRecord[] | null | undefined,
  editId: number | null,
): string[] {
  const errors: string[] = [];

  if (!form.name || !form.name.trim()) {
    errors.push("Name is required.");
  }

  if (!form.its_number || !form.its_number.trim()) {
    errors.push("ITS Number is required.");
  } else if (!validateITS(form.its_number)) {
    errors.push("ITS Number must be exactly 8 digits.");
  } else {
    const dup = (existingMumin || []).find(
      (m) =>
        m.its_number === form.its_number!.trim() &&
        m.id !== editId &&
        !m.deleted_at,
    );
    if (dup) {
      errors.push(
        "ITS Number " +
          form.its_number +
          " is already used by " +
          (dup.name || "") +
          ".",
      );
    }
  }

  if (form.phone && !validatePhone(form.phone)) {
    errors.push("Phone number looks invalid.");
  }

  if (form.email && !validateEmail(form.email)) {
    errors.push("Email address looks invalid.");
  }

  if (form.dob) {
    const d = new Date(form.dob);
    if (Number.isNaN(d.getTime()) || d > new Date()) {
      errors.push("Date of Birth cannot be in the future.");
    }
  }

  return errors;
}

/**
 * Validates the Umoor File add/edit form.
 * Returns an empty array when the form is valid.
 */
export function validateFileForm(form: UmoorFileValidationForm): string[] {
  const errors: string[] = [];
  if (!form.title || !form.title.trim()) errors.push("File title is required.");
  if (!form.umoor_type) errors.push("Please select an Umoor type.");
  if (!form.year) errors.push("Please select a year.");
  return errors;
}
