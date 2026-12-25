import { normalizeIts } from "../types/mumin";

export interface MuminIdentityRecord {
  its_number?: string | number | null;
  its_id?: string | number | null;
}

/**
 * Find the first Mumin matching an ITS value.
 *
 * Keep its_number ahead of its_id to preserve the existing AppContext lookup
 * precedence and return the original record without reshaping it.
 */
export function findMuminByIts<T extends MuminIdentityRecord>(
  members: readonly T[] | null | undefined,
  its: string | number | null | undefined,
): T | null {
  if (its === null || its === undefined || String(its).trim() === "") return null;

  const wanted = normalizeIts(its);
  return members?.find((member) =>
    normalizeIts(member.its_number || member.its_id || "") === wanted,
  ) || null;
}
