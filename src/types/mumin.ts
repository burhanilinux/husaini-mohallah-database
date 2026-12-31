/**
 * Domain types for the two Mumin payload shapes used by the application.
 *
 * The normal application list deliberately selects a slim set of columns.
 * The Advanced Report Builder separately fetches full rows. Keep these
 * shapes distinct so a slim list row is not accidentally treated as a full
 * source_data record.
 */

/** Database identifiers may be returned as numbers or strings by different data paths. */
export type DatabaseId = string | number;

/** IDs used by sector and sub-sector relationships. */
export type SectorId = DatabaseId;
export type SubSectorId = DatabaseId;

/** ITS is kept as text for matching and display so leading zeroes are preserved. */
export type ItsNumber = string;

/** Numeric database mirror of ITS; nullable when the value is not numeric. */
export type ItsId = number | null;

/** Only the two source_data keys projected into the normal list query. */
export interface MuminListSourceData {
  HOF_ID: string | null;
  HOF_FM_TYPE: string | null;
}

/** Slim row loaded by AppContext for everyday screens. */
export interface MuminListRow {
  id: number;
  its_id: ItsId;
  its_number: ItsNumber;
  name: string;
  dob: string | null;
  age: number | null;
  gender: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  area_sector: string | null;
  sub_sector_id: SubSectorId | null;
  sabil_no: string | null;
  family_id: string | number | null;
  spouse_its_id: ItsId;
  status: string | null;
  photo_url: string | null;
  deleted_at: string | null;
  source_data: MuminListSourceData;
  [key: string]: unknown;
}

/** Full row returned only by the report-builder full-data query. */
export interface MuminFullRecord extends Omit<MuminListRow, "source_data"> {
  source_data: Record<string, unknown> & {
    HOF_ID?: string | number | null;
    HOF_FM_TYPE?: string | null;
  };
}

/** Shared identity helper: database values may arrive as strings or numbers. */
export function normalizeIts(value: ItsNumber | ItsId | null | undefined): string {
  return value === null || value === undefined ? "" : String(value).trim();
}

/** Mumin fields inspected by the A4 profile data-quality warning helper. */
export interface MuminA4WarningRecord {
  its_number?: unknown;
  phone?: unknown;
  dob?: unknown;
  age?: unknown;
  area_sector?: unknown;
}

/** Family fields inspected by the A4 profile data-quality warning helper. */
export interface MuminA4FamilyWarningRecord {
  hof_its_id?: unknown;
}


/** Fields used by the Mumin age and family-ordering helpers. */
export interface MuminAgeRecord {
  dob?: string | null;
  age?: number | string | null;
  its_id?: string | number | null;
  its_number?: string | number | null;
  source_data?: Record<string, unknown> | null;
}

/** Form fields checked by the Mumin duplicate-warning helper. */
export interface MuminDuplicateWarningForm {
  phone?: string | null;
  name?: string | null;
  dob?: string | null;
}

/** Existing Mumin fields inspected by the duplicate-warning helper. */
export interface MuminDuplicateWarningRecord {
  id?: number | null;
  deleted_at?: unknown;
  phone?: string | null;
  name?: string | null;
  dob?: string | null;
  its_number?: string | null;
}

/** Minimal member shape inspected by the Sabil lookup helper. */
export interface SabilMemberRecord {
  sabil_no?: string | number | null;
}
