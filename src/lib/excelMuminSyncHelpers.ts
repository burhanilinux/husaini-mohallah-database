import { cleanRow } from "./excelMuminRow";

export interface ExcelMuminSyncRow {
  [key: string]: unknown;
  ITS_ID?: unknown;
  Sector?: unknown;
  Sub_Sector?: unknown;
  Organisation?: unknown;
  Organisation_CSV?: unknown;
  Family_ID?: unknown;
  HOF_ID?: unknown;
  HOF_FM_TYPE?: unknown;
  Spouse_ITS_ID?: unknown;
}

export interface ExcelSectorReferenceKeys {
  sectorNames: Record<string, true>;
  subKeySet: Record<string, true>;
}

export function collectSectorReferenceKeys(
  rows: readonly ExcelMuminSyncRow[],
): ExcelSectorReferenceKeys {
  const sectorNames: Record<string, true> = {};
  const subKeySet: Record<string, true> = {};
  rows.forEach((row) => {
    const sector = text(row.Sector);
    const subSector = text(row.Sub_Sector);
    if (sector) sectorNames[sector] = true;
    if (sector && subSector) subKeySet[sector + "\u0000" + subSector] = true;
  });
  return { sectorNames, subKeySet };
}





export interface ExcelOrganisationEntry {
  name: string;
  roleByIts: Record<string, string | null>;
}

export interface ExcelIncharge {
  its: number | null;
  name: string;
}

function text(value: unknown): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

function intOrNull(value: unknown): number | null {
  const raw = text(value);
  if (!raw) return null;
  const number = Number(raw);
  return Number.isFinite(number) && number !== 0 ? Math.trunc(number) : null;
}

export function organisationEntries(
  rows: readonly ExcelMuminSyncRow[],
): ExcelOrganisationEntry[] {
  const map: Record<string, ExcelOrganisationEntry> = {};
  rows.forEach((row) => {
    let values: string[] = [];
    if (text(row.Organisation)) values.push(text(row.Organisation));
    if (text(row.Organisation_CSV)) {
      values = values.concat(text(row.Organisation_CSV).split(","));
    }
    values.forEach((raw) => {
      const value = text(raw);
      if (!value) return;
      const bits = value.split(/\s+-\s+/);
      const name = text(bits[0]);
      if (!name) return;
      const role = bits.length > 1 ? text(bits.slice(1).join(" - ")) : null;
      map[name] = map[name] || { name, roleByIts: {} };
      const its = intOrNull(row.ITS_ID);
      if (its) map[name].roleByIts[its] = role || null;
    });
  });
  return Object.keys(map).sort().map((key) => map[key]);
}

export function incharge(row: ExcelMuminSyncRow, prefix: string): ExcelIncharge {
  return {
    its: intOrNull(row[prefix + "_ITSID"]),
    name: text(row[prefix + "_Name"]),
  };
}

export interface ExcelFamilyPayload {
  family_id: number;
  hof_its_id: number | null;
  sabil_no: null;
}

export function familyPayloads(
  rows: readonly ExcelMuminSyncRow[],
): ExcelFamilyPayload[] {
  const familyMap: Record<string, ExcelFamilyPayload> = {};
  rows.forEach((row) => {
    const family = intOrNull(row.Family_ID);
    if (family === null) return;
    const its = intOrNull(row.ITS_ID);
    let hof = intOrNull(row.HOF_ID);
    // A row typed HOF with no HOF_ID heads its own family.
    if (hof === null && text(row.HOF_FM_TYPE).toUpperCase() === "HOF") {
      hof = its;
    }
    if (!familyMap[family]) {
      familyMap[family] = { family_id: family, hof_its_id: null, sabil_no: null };
    }
    if (hof !== null && !familyMap[family].hof_its_id) {
      familyMap[family].hof_its_id = hof;
    }
  });
  return Object.keys(familyMap).map((key) => familyMap[key]);
}

export interface ExcelSpouseLinkPlan {
  spouseLinks: Record<string, number>;
  spouseIds: number[];
  neededIds: string[];
}

export function spouseLinkPlan(
  rows: readonly ExcelMuminSyncRow[],
): ExcelSpouseLinkPlan {
  const spouseLinks: Record<string, number> = {};
  rows.forEach((row) => {
    const its = intOrNull(row.ITS_ID);
    const spouse = intOrNull(row.Spouse_ITS_ID);
    if (its !== null && spouse !== null && spouse !== its) {
      spouseLinks[its] = spouse;
    }
  });
  const spouseIds = Object.keys(spouseLinks).map(Number);
  const neededIds: Record<string, boolean> = {};
  spouseIds.forEach((id) => {
    neededIds[id] = true;
    neededIds[spouseLinks[id]] = true;
  });
  return { spouseLinks, spouseIds, neededIds: Object.keys(neededIds) };
}

/**
 * Normalize Excel rows, discard rows without a valid ITS_ID, and keep the
 * final row for each ITS_ID. Object-key iteration order is intentionally
 * preserved to match the existing sync implementation.
 */
export function prepareMuminSyncRows(
  rows: readonly ExcelMuminSyncRow[],
): ExcelMuminSyncRow[] {
  const source = rows.map(cleanRow).filter((row) => intOrNull(row.ITS_ID) !== null);
  const unique: Record<string, ExcelMuminSyncRow> = {};
  source.forEach((row) => {
    unique[intOrNull(row.ITS_ID)!] = row;
  });
  return Object.keys(unique).map((key) => unique[key]);
}


/** Collect valid ITS IDs referenced by the four Excel incharge columns. */
export function collectInchargeIds(
  rows: readonly ExcelMuminSyncRow[],
): Record<string, true> {
  const inchargeIds: Record<string, true> = {};
  rows.forEach((row) => {
    ["Sector_Incharge", "Sector_Incharge_Female", "Sub_Sector_Incharge", "Sub_Sector_Incharge_Female"].forEach((prefix) => {
      const its = intOrNull(row[prefix + "_ITSID"]);
      if (its !== null) inchargeIds[its] = true;
    });
  });
  return inchargeIds;
}


export interface ExcelInchargeAssignment {
  its: number | null;
  name: string;
}

/** Collect the first valid incharge assignment for each sector. */
export function collectSectorInchargeAssignments(
  rows: readonly ExcelMuminSyncRow[],
  existingInchargeIds: Readonly<Record<string, true>>,
): Record<string, ExcelInchargeAssignment> {
  const assignments: Record<string, ExcelInchargeAssignment> = {};
  rows.forEach((row) => {
    const sector = text(row.Sector);
    if (!sector) return;
    const current = assignments[sector] || { its: null, name: "" };
    const candidate = incharge(row, "Sector_Incharge");
    if (!current.its && candidate.its && existingInchargeIds[candidate.its]) {
      current.its = candidate.its;
    }
    if (!current.name && candidate.name) current.name = candidate.name;
    assignments[sector] = current;
  });
  return assignments;
}

/** Collect the first valid incharge assignment for each sector/sub-sector. */
export function collectSubSectorInchargeAssignments(
  rows: readonly ExcelMuminSyncRow[],
  existingInchargeIds: Readonly<Record<string, true>>,
): Record<string, ExcelInchargeAssignment> {
  const assignments: Record<string, ExcelInchargeAssignment> = {};
  rows.forEach((row) => {
    const sector = text(row.Sector);
    const subSector = text(row.Sub_Sector);
    if (!sector || !subSector) return;
    const key = sector + "\\u0000" + subSector;
    const current = assignments[key] || { its: null, name: "" };
    const candidate = incharge(row, "Sub_Sector_Incharge");
    if (!current.its && candidate.its && existingInchargeIds[candidate.its]) {
      current.its = candidate.its;
    }
    if (!current.name && candidate.name) current.name = candidate.name;
    assignments[key] = current;
  });
  return assignments;
}
