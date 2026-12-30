import type {
  ExcelMuminRow,
  MuminExcelAnalysis,
} from "./excel";

/** Progress callback payload emitted during a guarded Mumin import. */
export interface SafeMuminImportProgress {
  stage: string;
  done: number;
  total: number;
}

/** Options accepted by the guarded Mumin import workflow. */
export interface SafeMuminImportOptions {
  fileName?: string | null;
  importedBy?: string | null;
  existingSectorNames?: readonly unknown[];
  progress?: (progress: SafeMuminImportProgress) => void;
}

/** Result returned after validation and synchronization complete. */
export interface SafeMuminImportResult {
  analysis: MuminExcelAnalysis;
  syncResult: unknown;
}
