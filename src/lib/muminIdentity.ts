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


/** A deferred spouse relationship written after both Mumin rows exist. */
export interface RestorableSpouseLinkRecord {
  its_id: string | number | null;
  spouse_its_id: string | number | null;
}

/**
 * Keep only spouse links whose two ITS identities are present in the database.
 * String-key lookup intentionally mirrors the backup restore's prior behavior.
 */
export function filterRestorableSpouseLinks<T extends RestorableSpouseLinkRecord>(
  links: readonly T[],
  restoredIdentities: readonly { its_id?: string | number | null }[] | null | undefined,
): T[] {
  const restoredSet: Record<string, boolean> = {};
  (restoredIdentities || []).forEach((member) => {
    restoredSet[String(member.its_id)] = true;
  });
  return links.filter((link) =>
    restoredSet[String(link.its_id)] && restoredSet[String(link.spouse_its_id)],
  );
}
