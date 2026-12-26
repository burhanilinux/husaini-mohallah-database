import type { MuminListRow, MuminListSourceData } from "../types/mumin";

/**
 * Raw row returned by the slim AppContext query.
 * Its selected database columns follow MuminListRow; PostgREST aliases the
 * two projected JSON keys as hof_id and hof_fm_type.
 */
export type MuminListQueryRow = Omit<MuminListRow, "source_data"> & {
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
