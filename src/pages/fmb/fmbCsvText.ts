/**
 * Serialize FMB CSV rows using the existing quoted-cell and CRLF format.
 * Keep nullish values empty and escape embedded double quotes exactly as before.
 */
export function buildFmbCsvText(rows: readonly (readonly unknown[])[]): string {
  return rows
    .map((row) =>
      row
        .map((value) => '"' + String(value == null ? "" : value).split('"').join('""') + '"')
        .join(","),
    )
    .join("\r\n");
}
