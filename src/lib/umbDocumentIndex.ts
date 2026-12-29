/** Pure indexing helpers for Umoor Marafiq Burhaniyah document completeness. */

export type DocumentId = string | number;

export interface UmoorDocumentIndexRow {
  mumin_id: DocumentId;
  document_type_id: DocumentId;
}

export interface UmoorDocumentType {
  id: DocumentId;
}

export interface UmoorPerson {
  id: DocumentId;
}

export type UmoorDocumentIndex = Record<string, Record<string, number>>;

/** Count uploaded documents by member ID and document type ID. */
export function indexDocuments(
  docs: readonly UmoorDocumentIndexRow[] | null | undefined,
): UmoorDocumentIndex {
  const byMumin: UmoorDocumentIndex = {};
  (docs || []).forEach((document) => {
    const muminKey = String(document.mumin_id);
    const typeKey = String(document.document_type_id);
    if (!byMumin[muminKey]) byMumin[muminKey] = {};
    byMumin[muminKey][typeKey] = (byMumin[muminKey][typeKey] || 0) + 1;
  });
  return byMumin;
}

/** Return required document types that have no uploaded document for a member. */
export function missingTypes(
  person: UmoorPerson,
  index: UmoorDocumentIndex,
  requiredTypes: readonly UmoorDocumentType[],
): UmoorDocumentType[] {
  const have = index[String(person.id)] || {};
  return requiredTypes.filter((type) => !have[String(type.id)]);
}
