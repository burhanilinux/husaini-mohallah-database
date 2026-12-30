/**
 * Trigger a browser download for the supplied content.
 *
 * The delayed object-URL cleanup preserves the existing Safari/iOS hand-off
 * behavior used by the application.
 */
export function downloadBlob(
  content: BlobPart,
  filename: string,
  mime: string,
): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 60000);
}
