import type { SectorId, SubSectorId } from "./mumin";

/** Sector row fields used by the Masool and sector lookup workflows. */
export interface SectorRecord {
  id: SectorId;
  name?: string | null;
  masool_its?: string | number | null;
  masool_name?: string | null;
}

/** Sub-sector row fields used by the Musaid and sector lookup workflows. */
export interface SubSectorRecord {
  id: SubSectorId;
  sector_id?: SectorId | null;
  name?: string | null;
  musaid_its?: string | number | null;
  musaid_name?: string | null;
}

/** Minimal Mumin fields needed to resolve sector assignments. */
export interface MuminSectorAssignment {
  area_sector?: string | null;
  sub_sector_id?: SubSectorId | null;
}

/** Minimal member identity fields used to resolve a Masool or Musaid. */
export interface SectorLookupMember extends MuminSectorAssignment {
  its_number?: string | number | null;
  its_id?: string | number | null;
  name?: string | null;
}

/** Resolved sector and leadership labels returned to existing screens. */
export interface SectorInfo {
  sectorName: string;
  masoolName: string;
  subSectorName: string;
  musaidName: string;
}
