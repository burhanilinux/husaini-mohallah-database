/** Normalize stored photo URLs to a Supabase Storage object path. */
export function photoPath(value: unknown): string | null {
  if (!value) return null;
  const input = String(value);
  const publicMark = "/storage/v1/object/public/uploads/";
  const signedMark = "/storage/v1/object/sign/uploads/";

  let index = input.indexOf(publicMark);
  let markerLength = publicMark.length;
  if (index < 0) {
    index = input.indexOf(signedMark);
    markerLength = signedMark.length;
  }

  if (index >= 0) {
    const rest = input.slice(index + markerLength).split("?")[0];
    try {
      return decodeURIComponent(rest);
    } catch {
      return rest;
    }
  }

  if (/^https?:/i.test(input)) return null;
  return input.replace(/^\\/+/, "");
}
