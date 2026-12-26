import type { MuminListRow, MuminListSourceData } from "../types/mumin";

/**
 * Raw row returned by the slim AppContext query.
 * Keep the selected core columns tied to MuminListRow while allowing the
 * additional mirrored profile columns selected by AppContext to pass through.
 */
export type MuminListQueryRow = Pick<
  MuminListRow,
  | "id"
  | "its_id"
  | "its_number"
  | "name"
  | "dob"
  | "age"
  | "gender"
  | "phone"
  | "email"
  | "address"
  | "area_sector"
  | "sub_sector_id"
  | "sabil_no"
  | "family_id"
  | "spouse_its_id"
  | "status"
  | "photo_url"
  | "deleted_at"
> & Record<string, unknown> & {
  /** PostgREST aliases the two projected source_data keys. */
  hof_id?: string | null;
  hof_fm_type?: string | null;
};

/** Same row after restoring the two projected JSON keys under source_data. */
export type NormalizedMuminListQueryRow = MuminListQueryRow & {
  source_data: MuminListSourceData;
};

/**
 * Restore the source_data shape expected by existing screens without
 * loading the full JSON payload. Keep the raw aliases on the row for
 * backwards compatibility with the current query result shape.
 */
export function normalizeMuminListRows(
  rows: MuminListQueryRow[] | null | undefined,
): NormalizedMuminListQueryRow[] {
  return (rows || []).map((m) => ({
    ...m,
    source_data: {
      HOF_ID: m.hof_id || null,
      HOF_FM_TYPE: m.hof_fm_type || null,
    },
  }));
}
