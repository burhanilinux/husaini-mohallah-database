// Import/sync safety helpers.
// These functions validate and classify rows before any Supabase write occurs.

export type ImportValue = unknown;
export type MuminImportRecord = Record<string, unknown>;

export interface NormalizedMuminImportRow {
  its_id: number | null;
  its_number: string | null;
  name: string;
  dob: string | null;
  age: number | null;
  gender: string;
  phone: string;
  email: string;
  address: string;
  area_sector: string;
  sub_sector_id: number | null;
  sabil_no: string;
  family_id: number | null;
  spouse_its_id: number | null;
  status: string;
  source_data: Record<string, unknown> | null;
}

export interface MuminImportValidationError {
  row: number;
  key: string | null;
  errors: string[];
  data: NormalizedMuminImportRow;
}

export interface ValidatedMuminImportRow {
  row: number;
  key: string;
  data: NormalizedMuminImportRow;
  existing: MuminImportRecord | null;
}

export interface MuminImportValidationResult {
  total: number;
  valid: number;
  invalid: number;
  newRows: ValidatedMuminImportRow[];
  updateRows: ValidatedMuminImportRow[];
  errors: MuminImportValidationError[];
}

export interface MuminImportPlan {
  total: number;
  newCount: number;
  updatedCount: number;
  unchangedCount: number;
  invalidCount: number;
  conflictCount: number;
  errors: MuminImportValidationError[];
  newRows: ValidatedMuminImportRow[];
  updateRows: ValidatedMuminImportRow[];
}

function text(value: ImportValue): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

function numberOrNull(value: ImportValue): number | null {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function keyFor(row: MuminImportRecord | NormalizedMuminImportRow): string {
  const itsId = numberOrNull(row.its_id);
  if (itsId !== null) return "its_id:" + itsId;
  const itsNumber = text(row.its_number);
  if (itsNumber) return "its_number:" + itsNumber;
  return "";
}

export function normalizeMuminImportRow(
  row: MuminImportRecord | null | undefined,
): NormalizedMuminImportRow {
  const record = row || {};
  const sourceData = record.source_data;
  return {
    its_id: numberOrNull(record.its_id),
    its_number: text(record.its_number) || null,
    name: text(record.name),
    dob: text(record.dob) || null,
    age: numberOrNull(record.age),
    gender: text(record.gender) || "Male",
    phone: text(record.phone),
    email: text(record.email),
    address: text(record.address),
    area_sector: text(record.area_sector),
    sub_sector_id: numberOrNull(record.sub_sector_id),
    sabil_no: text(record.sabil_no),
    family_id: numberOrNull(record.family_id),
    spouse_its_id: numberOrNull(record.spouse_its_id),
    status: text(record.status) || "Active",
    source_data:
      sourceData && typeof sourceData === "object"
        ? (sourceData as Record<string, unknown>)
        : null,
  };
}

export function validateMuminImportRows(
  rows: readonly MuminImportRecord[] | null | undefined,
  existingRows: readonly MuminImportRecord[] | null | undefined,
): MuminImportValidationResult {
  const incoming = Array.isArray(rows) ? rows : [];
  const existing = Array.isArray(existingRows) ? existingRows : [];
  const existingByKey = new Map<string, MuminImportRecord>();
  const seen = new Map<string, number>();
  const errors: MuminImportValidationError[] = [];
  const valid: ValidatedMuminImportRow[] = [];

  existing.forEach((row) => {
    const key = keyFor(row);
    if (key) existingByKey.set(key, row);
  });

  incoming.forEach((raw, index) => {
    const row = normalizeMuminImportRow(raw);
    const rowNumber = index + 2;
    const rowErrors: string[] = [];
    const key = keyFor(row);

    if (!key) rowErrors.push("ITS_ID or ITS_NUMBER is required");
    if (!row.name) rowErrors.push("Name is required");
    if (row.age !== null && (row.age < 0 || row.age > 130)) {
      rowErrors.push("Age must be between 0 and 130");
    }

    if (key) {
      if (seen.has(key)) {
        rowErrors.push(
          "Duplicate identity key in this import; first seen on row " + seen.get(key),
        );
      } else {
        seen.set(key, rowNumber);
      }
    }

    if (
      row.spouse_its_id !== null &&
      row.its_id !== null &&
      row.spouse_its_id === row.its_id
    ) {
      rowErrors.push("Spouse ITS_ID cannot equal the member's own ITS_ID");
    }

    if (rowErrors.length) {
      errors.push({ row: rowNumber, key: key || null, errors: rowErrors, data: row });
    } else {
      valid.push({
        row: rowNumber,
        key,
        data: row,
        existing: existingByKey.get(key) || null,
      });
    }
  });

  const newRows = valid.filter((item) => !item.existing);
  const updateRows = valid.filter((item) => !!item.existing);

  return {
    total: incoming.length,
    valid: valid.length,
    invalid: errors.length,
    newRows,
    updateRows,
    errors,
  };
}

export function buildImportPlan(
  rows: readonly MuminImportRecord[] | null | undefined,
  existingRows: readonly MuminImportRecord[] | null | undefined,
): MuminImportPlan {
  const validation = validateMuminImportRows(rows, existingRows);
  let updates = 0;
  let unchanged = 0;

  validation.updateRows.forEach((item) => {
    const before = item.existing || {};
    const after = item.data;
    const keys = Object.keys(after).filter((key) => key !== "source_data");
    const changed = keys.some((key) => {
      const beforeValue = before[key] === undefined ? null : before[key];
      const afterValue = (after as unknown as Record<string, unknown>)[key] === undefined
        ? null
        : (after as unknown as Record<string, unknown>)[key];
      return String(beforeValue === null ? "" : beforeValue) !==
        String(afterValue === null ? "" : afterValue);
    });
    if (changed) updates++;
    else unchanged++;
  });

  return {
    total: validation.total,
    newCount: validation.newRows.length,
    updatedCount: updates,
    unchangedCount: unchanged,
    invalidCount: validation.invalid,
    conflictCount: validation.errors.filter((error) =>
      error.errors.some((message) => message.indexOf("Duplicate identity") >= 0),
    ).length,
    errors: validation.errors,
    newRows: validation.newRows,
    updateRows: validation.updateRows,
  };
}

export function formatImportSafetySummary(plan: MuminImportPlan): string {
  return [
    plan.total + " rows scanned",
    plan.newCount + " new",
    plan.updatedCount + " changed",
    plan.unchangedCount + " unchanged",
    plan.invalidCount + " rejected",
  ].join(" · ");
}
