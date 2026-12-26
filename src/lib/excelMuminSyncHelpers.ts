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
    const key = sector + "\u0000" + subSector;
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


export interface ExcelExistingOrganisation {
  org_id: unknown;
  name: unknown;
}

export interface ExcelOrganisationMembership {
  its_id: number;
  org_id: number | undefined;
  role: string | null;
}

export interface ExcelOrganisationSyncPlan {
  entries: ExcelOrganisationEntry[];
  newOrganisations: Array<{ org_id: number; name: string }>;
  memberships: ExcelOrganisationMembership[];
}

/** Build organisation inserts and membership payloads without performing database operations. */
export function buildOrganisationSyncPlan(
  rows: readonly ExcelMuminSyncRow[],
  existingOrganisations: readonly ExcelExistingOrganisation[],
): ExcelOrganisationSyncPlan {
  const entries = organisationEntries(rows);
  const orgByName: Record<string, number> = {};
  existingOrganisations.forEach((organisation) => {
    orgByName[text(organisation.name)] = Number(organisation.org_id);
  });
  let nextOrgId = existingOrganisations.reduce(
    (maximum, organisation) => Math.max(maximum, Number(organisation.org_id) || 0),
    0,
  ) + 1;
  const newOrganisations = entries
    .filter((entry) => !orgByName[entry.name])
    .map((entry) => {
      const item = { org_id: nextOrgId++, name: entry.name };
      orgByName[entry.name] = item.org_id;
      return item;
    });
  const memberships: ExcelOrganisationMembership[] = [];
  entries.forEach((entry) => {
    const orgId = orgByName[entry.name];
    Object.keys(entry.roleByIts).forEach((its) => {
      memberships.push({
        its_id: Number(its),
        org_id: orgId,
        role: entry.roleByIts[its] || null,
      });
    });
  });
  return { entries, newOrganisations, memberships };
}


export interface ExcelSectorInchargeRecord {
  id: unknown;
  masool_its?: unknown;
  masool_name?: unknown;
  incharge_its_id?: unknown;
}

export interface ExcelSubSectorInchargeRecord {
  id: unknown;
  musaid_its?: unknown;
  musaid_name?: unknown;
  incharge_its_id?: unknown;
}

export interface ExcelInchargeUpdate {
  id: unknown;
  patch: Record<string, unknown>;
}

/** Build sector update payloads, preserving existing app-side Masool assignments. */
export function buildSectorInchargeUpdates(
  assignments: Readonly<Record<string, ExcelInchargeAssignment>>,
  sectorIdByName: Readonly<Record<string, number>>,
  sectors: readonly ExcelSectorInchargeRecord[],
): ExcelInchargeUpdate[] {
  return Object.keys(assignments).flatMap((sector) => {
    const id = sectorIdByName[sector];
    if (!id) return [];
    const data = assignments[sector];
    const currentSector = sectors.find((item) => Number(item.id) === Number(id)) || ({} as ExcelSectorInchargeRecord);
    const hasMasool = !!(
      text(currentSector.masool_its) ||
      text(currentSector.masool_name) ||
      currentSector.incharge_its_id
    );
    const patch: Record<string, unknown> = {};
    if (!hasMasool) {
      if (data.its) {
        patch.incharge_its_id = data.its;
        patch.masool_its = String(data.its);
      }
      if (data.name) patch.masool_name = data.name;
    }
    return Object.keys(patch).length ? [{ id, patch }] : [];
  });
}

/** Build sub-sector update payloads, preserving existing app-side Musaid assignments. */
export function buildSubSectorInchargeUpdates(
  assignments: Readonly<Record<string, ExcelInchargeAssignment>>,
  subSectorIdByKey: Readonly<Record<string, number>>,
  subSectors: readonly ExcelSubSectorInchargeRecord[],
): ExcelInchargeUpdate[] {
  return Object.keys(assignments).flatMap((key) => {
    const id = subSectorIdByKey[key];
    if (!id) return [];
    const data = assignments[key];
    const currentSub = subSectors.find((item) => Number(item.id) === Number(id)) || ({} as ExcelSubSectorInchargeRecord);
    const hasMusaid = !!(
      text(currentSub.musaid_its) ||
      text(currentSub.musaid_name) ||
      currentSub.incharge_its_id
    );
    const patch: Record<string, unknown> = {};
    if (!hasMusaid) {
      if (data.its) {
        patch.incharge_its_id = data.its;
        patch.musaid_its = String(data.its);
      }
      if (data.name) patch.musaid_name = data.name;
    }
    return Object.keys(patch).length ? [{ id, patch }] : [];
  });
}


export interface ExcelSectorRecordForCreation {
  id: unknown;
  name: unknown;
}

export interface ExcelSubSectorRecordForCreation {
  id: unknown;
  name: unknown;
  sector_id: unknown;
}

export interface ExcelSectorCreationPlan {
  sectorIdByName: Record<string, number>;
  newSectorNames: string[];
  newSectors: Array<{
    name: string;
    masool_its: null;
    masool_name: null;
    masool_phone: string;
    incharge_its_id: null;
  }>;
}

/** Plan missing sector inserts while preserving the writer's sorted key order. */
export function buildSectorCreationPlan(
  sectorNames: Readonly<Record<string, true>>,
  sectors: readonly ExcelSectorRecordForCreation[],
): ExcelSectorCreationPlan {
  const sectorIdByName: Record<string, number> = {};
  sectors.forEach((sector) => {
    sectorIdByName[text(sector.name)] = Number(sector.id);
  });
  const newSectorNames = Object.keys(sectorNames)
    .sort()
    .filter((name) => !sectorIdByName[name]);
  const newSectors = newSectorNames.map((name) => ({
    name,
    masool_its: null,
    masool_name: null,
    masool_phone: "",
    incharge_its_id: null,
  }));
  return { sectorIdByName, newSectorNames, newSectors };
}

export interface ExcelSubSectorCreationPlan {
  subSectorIdByKey: Record<string, number>;
  newSubKeys: string[];
  newSubSectors: Array<{
    sector_id: number | undefined;
    name: string;
    musaid_its: null;
    musaid_name: null;
    musaid_phone: string;
    incharge_its_id: null;
  }>;
}

/** Plan missing sub-sector inserts without changing key construction or sort order. */
export function buildSubSectorCreationPlan(
  subKeySet: Readonly<Record<string, true>>,
  sectorIdByName: Readonly<Record<string, number>>,
  sectors: readonly ExcelSectorRecordForCreation[],
  subSectors: readonly ExcelSubSectorRecordForCreation[],
): ExcelSubSectorCreationPlan {
  const subSectorIdByKey: Record<string, number> = {};
  subSectors.forEach((subSector) => {
    const sector = sectors.find(
      (item) => Number(item.id) === Number(subSector.sector_id),
    );
    if (sector) {
      subSectorIdByKey[
        text(sector.name) + "\u0000" + text(subSector.name)
      ] = Number(subSector.id);
    }
  });
  const newSubKeys = Object.keys(subKeySet)
    .sort()
    .filter((key) => !subSectorIdByKey[key]);
  const newSubSectors = newSubKeys.map((key) => {
    const parts = key.split("\u0000");
    return {
      sector_id: sectorIdByName[parts[0]],
      name: parts[1],
      musaid_its: null,
      musaid_name: null,
      musaid_phone: "",
      incharge_its_id: null,
    };
  });
  return { subSectorIdByKey, newSubKeys, newSubSectors };
}
