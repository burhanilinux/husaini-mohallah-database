/** Minimal identity fields shared by Mumin lookup workflows. */
export interface MuminIdentityRecord {
  its_number?: string | number | null;
  its_id?: string | number | null;
}

/** A deferred spouse relationship written after both Mumin rows exist. */
export interface RestorableSpouseLinkRecord {
  its_id: string | number | null;
  spouse_its_id: string | number | null;
}

/** Minimal restored identity shape used to validate spouse links. */
export interface RestoredMuminIdentity {
  its_id?: string | number | null;
}

/** One validated spouse-link update produced by the Excel sync planner. */
export interface ExcelSpouseSyncUpdate {
  personIts: number;
  spouseIts: number;
}

/** Planned spouse-link updates and ITS records whose links should be cleared. */
export interface ExcelSpouseSyncPlan {
  updates: ExcelSpouseSyncUpdate[];
  toClear: number[];
}
