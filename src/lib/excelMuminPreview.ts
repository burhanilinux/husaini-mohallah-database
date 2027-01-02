import { SOURCE_COLUMNS } from "./excelMuminSync.js";
import { buildMuminPayload } from "./excelMuminPayload";
import type {
  ExcelMuminRow,
  MuminExcelAnalysis,
  MuminExcelAnalysisCounts,
  MuminExcelAnalysisDetail,
  MuminExcelAnalysisDetails,
  MuminExcelExistingRecord,
  MuminExcelSelfHeadedFamilyMember,
} from "../types/excel";

export type {
  ExcelMuminRow,
  MuminExcelAnalysis,
  MuminExcelAnalysisCounts,
  MuminExcelAnalysisDetail,
  MuminExcelAnalysisDetails,
  MuminExcelExistingRecord,
  MuminExcelSelfHeadedFamilyMember,
} from "../types/excel";

function text(value: unknown): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

function intOrNull(value: unknown): number | null {
  const raw = text(value);
  const number = Number(raw);
  return raw !== "" && Number.isFinite(number) && number !== 0
    ? Math.trunc(number)
    : null;
}

function clean(value: unknown): string {
  return text(value);
}

// Normalizes relationship IDs so Excel sentinel 0 and blanks compare equal
// to a stored NULL.
function relId(value: unknown): string {
  const number = intOrNull(value);
  return number === null ? "" : String(number);
}

export function checkColumnDrift(rows: readonly ExcelMuminRow[] | null | undefined) {
  const uploaded = rows && rows.length ? Object.keys(rows[0]) : [];
  const missing = SOURCE_COLUMNS.filter((column) => uploaded.indexOf(column) === -1);
  // Ignore parser-generated placeholder headers for blank Excel header cells.
  const extra = uploaded.filter(
    (column) => SOURCE_COLUMNS.indexOf(column) === -1 && !/^__EMPTY/.test(column),
  );
  return {
    uploadedCount: uploaded.length,
    expectedCount: SOURCE_COLUMNS.length,
    missing,
    extra,
    ok: missing.length === 0,
  };
}

// Every dedicated column the sync overwrites, so the preview matches the write.
const COMPARED: [string, string][] = [
  ["name", "Name"], ["age", "Age"], ["dob", "DOB"], ["gender", "Gender"], ["phone", "Mobile"],
  ["email", "Email"], ["address", "Address"], ["area_sector", "Sector"], ["status", "Status"],
  ["family_id", "Family"], ["ashara_mubaraka", "Ashara"], ["occupation", "Occupation"],
  ["sub_occupation", "Sub-occupation"], ["qualification", "Qualification"], ["languages", "Languages"],
  ["hunars", "Hunars"], ["marital_status", "Marital status"], ["blood_group", "Blood group"],
  ["misaq", "Misaq"], ["city", "City"], ["vatan", "Vatan"], ["nationality", "Nationality"],
  ["whatsapp_no", "WhatsApp"], ["housing", "Housing"], ["type_of_house", "Type of house"],
  ["data_verification_status", "Data verification"], ["photo_verification_status", "Photo verification"],
  ["quran_sanad", "Quran Sanad"], ["qadambosi_sharaf", "Qadambosi"],
  ["raudat_tahera_ziyarat", "Raudat Tahera"], ["karbala_ziyarat", "Karbala"],
  ["warakatul_tarkhis", "Warakatul Tarkhis"], ["last_scanned_event", "Last event"],
  ["last_scanned_place", "Last place"],
];

export function analyzeMuminExcel(
  rows: readonly ExcelMuminRow[] | null | undefined,
  existingRows: readonly MuminExcelExistingRecord[] | null | undefined,
  existingSectorNames: readonly unknown[] | null | undefined,
  subSectorNameById: Record<string, string> = {},
): MuminExcelAnalysis {
  const source = Array.isArray(rows) ? rows : [];
  const existing = Array.isArray(existingRows) ? existingRows : [];
  const knownSectors: Record<string, boolean> = {};
  (existingSectorNames || []).forEach((sector) => {
    if (sector) knownSectors[text(sector)] = true;
  });

  const existingByIts: Record<string, MuminExcelExistingRecord> = {};
  existing.forEach((member) => {
    const its = intOrNull(
      member.its_id !== undefined ? member.its_id : member.its_number,
    );
    if (its !== null) existingByIts[its] = member;
  });

  // Every ITS present in the workbook, so HOF lookups are O(1).
  const sourceIts: Record<string, boolean> = {};
  source.forEach((row) => {
    const its = intOrNull(row.ITS_ID);
    if (its !== null) sourceIts[its] = true;
  });

  const counts: MuminExcelAnalysisCounts = {
    new: 0,
    updated: 0,
    unchanged: 0,
    conflicts: 0,
    invalid: 0,
  };
  const details: MuminExcelAnalysisDetails = {
    new: [],
    updated: [],
    unchanged: [],
    conflicts: [],
    invalid: [],
  };
  const seen: Record<string, number[]> = {};
  const incomingSectors: Record<string, boolean> = {};
  const selfHeadedFM: MuminExcelSelfHeadedFamilyMember[] = [];

  source.forEach((rowData, index) => {
    const row = index + 2;
    const its = intOrNull(rowData.ITS_ID);
    const name = text(rowData.Full_Name);
    if (its === null) {
      counts.invalid++;
      details.invalid.push({
        row,
        its: "—",
        name,
        reason: "Missing or invalid ITS_ID",
      });
      return;
    }
    if (!name) {
      counts.invalid++;
      details.invalid.push({ row, its, name, reason: "Full_Name is blank" });
      return;
    }
    seen[its] = seen[its] || [];
    seen[its].push(row);

    const sector = text(rowData.Sector);
    if (sector) incomingSectors[sector] = true;

    const family = intOrNull(rowData.Family_ID);
    const hofId = intOrNull(rowData.HOF_ID);

    if (text(rowData.HOF_FM_TYPE) === "FM" && hofId === null && family === its) {
      selfHeadedFM.push({ row, its, name: name || "Unnamed" });
    }

    // HOF reference check applies to every valid row; a self-reference is valid.
    if (
      hofId !== null &&
      hofId !== its &&
      !sourceIts[hofId] &&
      !existingByIts[hofId]
    ) {
      counts.conflicts++;
      details.conflicts.push({
        row,
        its,
        name,
        reason:
          "HOF_ID " +
          hofId +
          " is not present in the workbook or current database",
      });
    }

    const current = existingByIts[its];
    if (!current) {
      counts.new++;
      details.new.push({ row, its, name: name || "Unnamed" });
      return;
    }

    const changes: string[] = [];
    const stored = current as unknown as Record<string, unknown>;
    const next = buildMuminPayload(rowData, {}, {});
    COMPARED.forEach(([key, label]) => {
      // A blank DOB in the export keeps the stored one.
      if (key === "dob" && !next.dob) return;
      const before = key === "dob" ? text(stored.dob).slice(0, 10) : clean(stored[key]);
      if (clean(next[key]) !== before) changes.push(label);
    });
    const sub = sector ? text(rowData.Sub_Sector) : "";
    if (sub !== text(subSectorNameById[text(stored.sub_sector_id)])) changes.push("Sub-sector");
    const spouse = intOrNull(rowData.Spouse_ITS_ID);
    if (relId(spouse === its ? null : spouse) !== relId(current.spouse_its_id)) changes.push("Spouse");
    if (current.deleted_at) changes.push("Restore from Trash");

    if (changes.length) {
      counts.updated++;
      details.updated.push({
        row,
        its,
        name: name || text(current.name) || "Unnamed",
        changes,
      });
    } else {
      counts.unchanged++;
      details.unchanged.push({
        row,
        its,
        name: name || text(current.name) || "Unnamed",
      });
    }
  });

  Object.keys(seen).forEach((its) => {
    if (seen[its].length > 1) {
      counts.conflicts++;
      details.conflicts.push({
        row: seen[its].join(", "),
        its: Number(its),
        name: "",
        reason:
          "Duplicate ITS_ID appears " +
          seen[its].length +
          " times (rows " +
          seen[its].join(", ") +
          ")",
      });
    }
  });

  const newSectors = Object.keys(incomingSectors)
    .filter((sector) => !knownSectors[sector])
    .sort();

  return {
    counts,
    details,
    blocking:
      counts.invalid > 0 ||
      details.conflicts.some(
        (item) => String(item.reason).indexOf("Duplicate ITS_ID") === 0,
      ),
    newSectors,
    selfHeadedFM,
  };
}
