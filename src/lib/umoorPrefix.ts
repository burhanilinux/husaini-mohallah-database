import { UMOOR_PREFIX } from "./constants.js";

/** Return the configured legacy Umoor prefix, or the existing GEN fallback. */
export function getUmoorPrefix(umoorType: string): string {
  return UMOOR_PREFIX[umoorType] || "GEN";
}
