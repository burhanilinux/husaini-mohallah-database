import type { SectorId, SubSectorId } from "../types/mumin";
import { findMuminByIts } from "./muminIdentity";

export interface SectorLookupRecord {
  id: SectorId;
  name?: string | null;
  masool_its?: string | number | null;
  masool_name?: string | null;
}

export interface SubSectorLookupRecord {
  id: SubSectorId;
  sector_id?: SectorId | null;
  name?: string | null;
  musaid_its?: string | number | null;
  musaid_name?: string | null;
}

export interface MuminSectorAssignment {
  area_sector?: string | null;
  sub_sector_id?: SubSectorId | null;
}

export interface SectorLookupMember extends MuminSectorAssignment {
  its_number?: string | number | null;
  its_id?: string | number | null;
  name?: string | null;
}

export interface SectorInfo {
  sectorName: string;
  masoolName: string;
  subSectorName: string;
  musaidName: string;
}

/**
 * Resolve a Mumin's sector and sub-sector labels and their assigned
 * Masool/Musaid names. Preserve the existing lookup and fallback precedence.
 */
export function getMuminSectorInfo(
  member: MuminSectorAssignment | null | undefined,
  sectors: readonly SectorLookupRecord[],
  subSectors: readonly SubSectorLookupRecord[],
  mumineen: readonly SectorLookupMember[],
): SectorInfo | null {
  if (!member) return null;

  const sectorName = String(member.area_sector || "").trim();
  const sector = sectors.find(
    (item) => String(item.name || "").trim().toLowerCase() === sectorName.toLowerCase(),
  );
  const subSectorId = member.sub_sector_id;
  const subSector = subSectorId !== null && subSectorId !== undefined && String(subSectorId).trim() !== ""
    ? subSectors.find((item) => String(item.id) === String(subSectorId))
    : null;
  const masool = sector && sector.masool_its
    ? findMuminByIts(mumineen, sector.masool_its)
    : null;
  const musaid = subSector && subSector.musaid_its
    ? findMuminByIts(mumineen, subSector.musaid_its)
    : null;

  return {
    sectorName: sector ? (sector.name || "") : sectorName,
    masoolName: masool ? (masool.name || "") : (sector ? String(sector.masool_name || sector.masool_its || "") : ""),
    subSectorName: subSector ? (subSector.name || "") : "",
    musaidName: musaid ? (musaid.name || "") : (subSector ? String(subSector.musaid_name || subSector.musaid_its || "") : ""),
  };
}

/** Return sub-sectors assigned to a sector using the existing strict ID match. */
export function getSubSectorsForSector<T extends { sector_id?: SectorId | null }>(
  subSectors: readonly T[],
  sectorId: SectorId | null | undefined,
): T[] {
  return subSectors.filter((subSector) => subSector.sector_id === sectorId);
}

/** Count members whose sector label exactly matches the requested name. */
export function countMumineenInSector<T extends { area_sector?: string | null }>(
  members: readonly T[],
  sectorName: string | null | undefined,
): number {
  return members.filter((member) => member.area_sector === sectorName).length;
}

/** Count members whose sub-sector ID exactly matches the requested ID. */
export function countMumineenInSubSector<T extends { sub_sector_id?: SubSectorId | null }>(
  members: readonly T[],
  subSectorId: SubSectorId | null | undefined,
): number {
  return members.filter((member) => member.sub_sector_id === subSectorId).length;
}

/** Count members assigned to any of the supplied sub-sector IDs. */
export function countMembersAssignedToSubSectors<
  T extends { sub_sector_id?: string | number | null },
>(
  members: readonly T[],
  subSectorIds: readonly SubSectorId[],
): number {
  return members.filter((member) => {
    const subSectorId = member.sub_sector_id;
    return subSectorId !== null && subSectorId !== undefined &&
      Boolean(subSectorId) && subSectorIds.indexOf(subSectorId) >= 0;
  }).length;
}
