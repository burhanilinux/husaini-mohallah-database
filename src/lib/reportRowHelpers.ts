export interface ReportMuminRecord {
  [key: string]: unknown;
  source_data?: Record<string, unknown> | null;
  dob?: unknown;
  age?: unknown;
}

export function reportSourceData(
  m: ReportMuminRecord | null | undefined,
): Record<string, unknown> {
  return ((m && m.source_data) || {}) as Record<string, unknown>;
}

export function getReportValue(
  m: ReportMuminRecord | null | undefined,
  column: string,
  sourceKey: string,
): unknown {
  return (m && (m[column] || reportSourceData(m)[sourceKey])) || "";
}

export function getReportMuminAge(
  m: ReportMuminRecord | null | undefined,
  calcAge: (dob: unknown) => number | null,
): number | null {
  if (!m) return null;
  const fromDob = calcAge(m.dob);
  return fromDob !== null ? fromDob : (m.age === 0 || m.age ? Number(m.age) : null);
}
