/** Attachment row lookup shape used by the file modal. */
export interface FileAttachmentLookupRecord {
  file_id?: unknown;
}

/**
 * Return attachments belonging to a file, preserving strict ID equality.
 * IDs are intentionally not coerced because the existing lookup used ===.
 */
export function findFileAttachments<T extends FileAttachmentLookupRecord>(
  attachments: readonly T[],
  fileId: unknown,
): T[] {
  return attachments.filter((attachment) => attachment.file_id === fileId);
}
