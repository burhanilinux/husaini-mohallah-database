import type { SabilMemberRecord } from "../types/mumin";

export type { SabilMemberRecord } from "../types/mumin";

/**
 * Find members assigned to a Sabil number while tolerating numeric/string
 * representations returned by imported or database records.
 */
export function findMumineenBySabil<T extends SabilMemberRecord>(
  members: readonly T[],
  sabilNo: string | number | null | undefined,
): T[] {
  return members.filter((member) =>
    Boolean(member.sabil_no) && String(member.sabil_no).trim() === String(sabilNo).trim(),
  );
}
