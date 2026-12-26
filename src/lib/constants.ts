// Legacy compatibility exports retained only so older backup/context code can load safely.
// Umoor features and records are no longer part of the application UI.
export const UMOOR_TYPES: unknown[] = [];
export const UMOOR_PREFIX: Record<string, string> = {};

export const currentYear: number = new Date().getFullYear();
export const YEARS: number[] = Array.from(
  { length: currentYear - 2022 + 1 },
  function (_, i) { return 2022 + i; }
);

export const MUMIN_COLS: string[] = [
  "its_number","name","dob","age","gender",
  "phone","email","address","area_sector","sabil_no","status","school_institute",
];
