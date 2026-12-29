/** Encode each segment of a Supabase Storage path without encoding its separators. */
export function encodeStoragePath(path: string): string {
  return path.split("/").map((segment) => encodeURIComponent(segment)).join("/");
}
