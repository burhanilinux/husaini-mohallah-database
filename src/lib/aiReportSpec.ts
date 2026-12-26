export type ReportAge = number | "";

export interface SanitizedReportSpec {
  search: string;
  startAge: ReportAge;
  endAge: ReportAge;
  sector: string;
  gender: "" | "Male" | "Female";
  status: "" | "Active" | "Inactive";
  hofOnly: boolean;
  hasPhone: boolean;
  template: "detailed" | "compact" | "hof";
  columns: string[];
  extraCols: string[];
  layout: "" | "portrait" | "landscape";
  explanation: string;
}

function ageOrEmpty(value: unknown): ReportAge {
  if (value === null || value === undefined || value === "") return "";
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 && number <= 120
    ? Math.trunc(number)
    : "";
}

// Treat AI/parser output as untrusted and constrain it to the Report Builder's
// available fields, sectors, and supported option values.
export function sanitizeSpec(
  raw: unknown,
  fieldKeys: readonly string[],
  sectors: readonly string[],
): SanitizedReportSpec {
  const record =
    raw !== null && typeof raw === "object"
      ? (raw as Record<string, unknown>)
      : {};
  const seen = new Set<string>();
  const columns = (Array.isArray(record.columns) ? record.columns : []).filter(
    (value): value is string => {
      if (typeof value !== "string" || !fieldKeys.includes(value) || seen.has(value)) {
        return false;
      }
      seen.add(value);
      return true;
    },
  );
  if (!columns.length) columns.push("its", "name");

  const extraCols = (Array.isArray(record.extraCols) ? record.extraCols : [])
    .map((value) => String(value == null ? "" : value).trim().slice(0, 30))
    .filter(Boolean)
    .slice(0, 6);

  const template =
    record.template === "detailed" ||
    record.template === "compact" ||
    record.template === "hof"
      ? record.template
      : "detailed";
  const layout =
    record.layout === "portrait" || record.layout === "landscape"
      ? record.layout
      : "";

  return {
    search:
      typeof record.search === "string" ? record.search.trim().slice(0, 300) : "",
    startAge: ageOrEmpty(record.startAge),
    endAge: ageOrEmpty(record.endAge),
    sector:
      typeof record.sector === "string" && sectors.includes(record.sector)
        ? record.sector
        : "",
    gender:
      record.gender === "Male" || record.gender === "Female"
        ? record.gender
        : "",
    status:
      record.status === "Active" || record.status === "Inactive"
        ? record.status
        : "",
    hofOnly: record.hofOnly === true,
    hasPhone: record.hasPhone === true,
    template,
    columns,
    extraCols,
    layout,
    explanation:
      typeof record.explanation === "string"
        ? record.explanation.slice(0, 300)
        : "",
  };
}
