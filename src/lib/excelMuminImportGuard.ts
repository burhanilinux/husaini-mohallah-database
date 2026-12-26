import type { MuminExcelAnalysis } from "./excelMuminPreview";

export function buildMuminImportBlockingMessage(
  analysis: MuminExcelAnalysis,
): string | null {
  if (!analysis.blocking) return null;

  const duplicateCount = (analysis.details.conflicts || []).filter(
    (item) => String(item.reason || "").indexOf("Duplicate ITS_ID") === 0,
  ).length;
  const invalidCount = analysis.counts.invalid || 0;
  const reasons: string[] = [];
  if (invalidCount) reasons.push(invalidCount + " invalid row(s)");
  if (duplicateCount) {
    reasons.push(duplicateCount + " duplicate ITS_ID conflict(s)");
  }

  return (
    "Synchronization blocked: " +
    reasons.join(" and ") +
    ". Resolve the preview errors before importing."
  );
}
