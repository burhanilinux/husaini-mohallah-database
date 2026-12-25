export interface MuminAgeRecord {
  dob?: string | null;
  age?: number | string | null;
  its_id?: string | number | null;
  its_number?: string | number | null;
  source_data?: Record<string, unknown> | null;
}

export function calcAge(dob: string | null | undefined): number | null {
  if (!dob) return null;
  const date = new Date(dob);
  if (Number.isNaN(date.getTime())) return null;

  const today = new Date();
  let age = today.getFullYear() - date.getFullYear();
  const monthDifference = today.getMonth() - date.getMonth();
  if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < date.getDate())) {
    age--;
  }
  return age >= 0 ? age : null;
}

export function getMuminAge(member: MuminAgeRecord | null | undefined): number | null {
  if (!member) return null;
  const fromDob = calcAge(member.dob);
  return fromDob !== null
    ? fromDob
    : (member.age === 0 || member.age ? Number(member.age) : null);
}

// Oldest first; members with no known age go last; ties fall back to ITS.
export function compareMuminByAge(a: MuminAgeRecord, b: MuminAgeRecord): number {
  const ageA = getMuminAge(a);
  const ageB = getMuminAge(b);
  const hasA = ageA !== null && ageA !== undefined && !Number.isNaN(ageA);
  const hasB = ageB !== null && ageB !== undefined && !Number.isNaN(ageB);
  if (hasA && hasB && ageA !== ageB) return ageB - ageA;
  if (hasA !== hasB) return hasA ? -1 : 1;
  return String(a.its_id || a.its_number || "").localeCompare(
    String(b.its_id || b.its_number || ""),
  );
}

// HOF always first, then everyone else by age. Pass the family's HOF ITS if
// known; otherwise the HOF is detected from source_data.HOF_FM_TYPE.
export function sortFamilyMembers(
  members: MuminAgeRecord[] | null | undefined,
  hofIts?: string | number | null,
): MuminAgeRecord[] {
  const hof = hofIts === null || hofIts === undefined ? "" : String(hofIts).trim();

  function isHead(member: MuminAgeRecord): boolean {
    if (hof) {
      return String(member.its_id) === hof || String(member.its_number) === hof;
    }
    return String(member.source_data?.HOF_FM_TYPE || "").toUpperCase() === "HOF";
  }

  return (members || []).slice().sort((a, b) => {
    const headA = isHead(a);
    const headB = isHead(b);
    if (headA !== headB) return headA ? -1 : 1;
    return compareMuminByAge(a, b);
  });
}
