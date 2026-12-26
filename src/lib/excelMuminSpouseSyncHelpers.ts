export interface ExcelSpouseSyncUpdate {
  personIts: number;
  spouseIts: number;
}

export interface ExcelSpouseSyncPlan {
  updates: ExcelSpouseSyncUpdate[];
  toClear: number[];
}

/** Plan valid spouse links and missing-link clears after existing members are known. */
export function buildSpouseSyncPlan(
  spouseIds: readonly number[],
  spouseLinks: Readonly<Record<string, number>>,
  presentIts: Readonly<Record<number, boolean>>,
  sourceItsIds: readonly (number | null)[],
): ExcelSpouseSyncPlan {
  const updates: ExcelSpouseSyncUpdate[] = [];
  const linked: Record<number, boolean> = {};

  spouseIds.forEach((personIts) => {
    const spouseIts = spouseLinks[personIts];
    if (presentIts[personIts] && presentIts[spouseIts]) {
      updates.push({ personIts, spouseIts });
      linked[personIts] = true;
    }
  });

  const toClear = sourceItsIds.filter(
    (its): its is number => its !== null && !linked[its],
  );

  return { updates, toClear };
}
