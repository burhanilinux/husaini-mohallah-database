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

/** Parsed organisation name and member-role mapping from Excel rows. */
export interface ExcelOrganisationEntry {
  name: string;
  roleByIts: Record<string, string | null>;
}

/** Existing organisation row shape consumed by the sync planner. */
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

/** Existing sector row fields read by the Excel incharge planner. */
export interface ExcelSectorInchargeRecord {
  id: unknown;
  masool_its?: unknown;
  masool_name?: unknown;
  incharge_its_id?: unknown;
}

/** Existing sub-sector row fields read by the Excel incharge planner. */
export interface ExcelSubSectorInchargeRecord {
  id: unknown;
  musaid_its?: unknown;
  musaid_name?: unknown;
  incharge_its_id?: unknown;
}

/** Sector or sub-sector update payload produced by the Excel planner. */
export interface ExcelInchargeUpdate {
  id: unknown;
  patch: Record<string, unknown>;
}

/** Existing sector row fields used while planning missing sector inserts. */
export interface ExcelSectorRecordForCreation {
  id: unknown;
  name: unknown;
}

/** Existing sub-sector row fields used while planning missing sub-sector inserts. */
export interface ExcelSubSectorRecordForCreation {
  id: unknown;
  name: unknown;
  sector_id: unknown;
}

/** Planned sector inserts and the resolved sector-name lookup. */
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

/** Planned sub-sector inserts and the resolved sector/sub-sector lookup. */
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

/** Row shape accepted by the Excel Mumin preview and import validation. */
export type ExcelMuminRow = Record<string, unknown>;

/** Existing Mumin fields compared by the Excel preview analysis. */
export interface MuminExcelExistingRecord {
  its_id?: unknown;
  its_number?: unknown;
  name?: unknown;
  age?: unknown;
  gender?: unknown;
  phone?: unknown;
  email?: unknown;
  address?: unknown;
  area_sector?: unknown;
  family_id?: unknown;
  spouse_its_id?: unknown;
  status?: unknown;
  deleted_at?: unknown;
}

/** Counts produced by the Excel Mumin preview analysis. */
export interface MuminExcelAnalysisCounts {
  new: number;
  updated: number;
  unchanged: number;
  conflicts: number;
  invalid: number;
}

/** One row-level finding in the Excel Mumin preview. */
export interface MuminExcelAnalysisDetail {
  row: number | string;
  its: number | string;
  name: string;
  reason?: string;
  changes?: string[];
}

/** Grouped row-level findings produced by the Excel Mumin preview. */
export interface MuminExcelAnalysisDetails {
  new: MuminExcelAnalysisDetail[];
  updated: MuminExcelAnalysisDetail[];
  unchanged: MuminExcelAnalysisDetail[];
  conflicts: MuminExcelAnalysisDetail[];
  invalid: MuminExcelAnalysisDetail[];
}

/** Self-headed family member detected during Excel preview validation. */
export interface MuminExcelSelfHeadedFamilyMember {
  row: number;
  its: number;
  name: string;
}

/** Complete analysis returned by the Excel Mumin preview. */
export interface MuminExcelAnalysis {
  counts: MuminExcelAnalysisCounts;
  details: MuminExcelAnalysisDetails;
  blocking: boolean;
  newSectors: string[];
  selfHeadedFM: MuminExcelSelfHeadedFamilyMember[];
}

/** Import-history counts derived from an Excel Mumin preview. */
export interface MuminImportLogCounts {
  new?: number | null;
  updated?: number | null;
  unchanged?: number | null;
  conflicts?: number | null;
  invalid?: number | null;
}

/** Metadata supplied when recording an Excel Mumin import. */
export interface MuminImportLogMeta {
  fileName?: unknown;
  importedBy?: unknown;
}

/** Database payload written to the Mumin import-history log. */
export interface MuminImportLogPayload {
  file_name: unknown;
  imported_by: unknown;
  total_rows: number | null;
  new_count: number | null | undefined;
  updated_count: number | null | undefined;
  unchanged_count: number | null | undefined;
  conflict_count: number | null | undefined;
  invalid_count: number | null | undefined;
}
