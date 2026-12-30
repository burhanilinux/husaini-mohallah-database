/** Minimal Excel source row shape consumed by the Mumin sync planners. */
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

/** Lookup sets collected from Excel sector and sub-sector columns. */
export interface ExcelSectorReferenceKeys {
  sectorNames: Record<string, true>;
  subKeySet: Record<string, true>;
}

/** Normalized Excel incharge identity. */
export interface ExcelIncharge {
  its: number | null;
  name: string;
}

/** Resolved incharge assignment used by sector and sub-sector sync planners. */
export interface ExcelInchargeAssignment {
  its: number | null;
  name: string;
}

/** Spouse relationship lookup and required identity IDs derived from Excel rows. */
export interface ExcelSpouseLinkPlan {
  spouseLinks: Record<string, number>;
  spouseIds: number[];
  neededIds: string[];
}
