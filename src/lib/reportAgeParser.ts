export interface ParsedAgeRange {
  lo: number | "";
  hi: number | "";
}

export function parseAge(t: string): ParsedAgeRange {
  let m: RegExpMatchArray | null;
  let lo: number | "" = "";
  let hi: number | "" = "";

  function range(a: string, b: string): { lo: number; hi: number } {
    const first = Number(a);
    const second = Number(b);
    return first <= second
      ? { lo: first, hi: second }
      : { lo: second, hi: first };
  }

  if (
    (m = t.match(/\b(?:aged?|between|from)\s+(\d{1,3})\s*(?:-|–|to|and)\s*(\d{1,3})\b/)) ||
    (m = t.match(/\b(\d{1,3})\s*(?:-|–|to)\s*(\d{1,3})\s*(?:years?|yrs?)\b/))
  ) {
    const parsed = range(m[1], m[2]);
    lo = parsed.lo;
    hi = parsed.hi;
  } else if (
    (m = t.match(/\b(?:over|above|older than|more than|greater than)\s+(\d{1,3})\b/))
  ) {
    lo = Number(m[1]) + 1;
  } else if (
    (m = t.match(/\b(\d{1,3})\s*(?:\+|plus\b|and\s+(?:above|over|older)|or\s+(?:above|over|older))/))
  ) {
    lo = Number(m[1]);
  } else if (
    (m = t.match(/\b(?:under|below|younger than|less than)\s+(\d{1,3})\b/))
  ) {
    hi = Math.max(0, Number(m[1]) - 1);
  } else if ((m = t.match(/\bup\s*to\s+(\d{1,3})\b/))) {
    hi = Number(m[1]);
  } else if (/\b(children|child|kids?)\b/.test(t)) {
    lo = 0;
    hi = 15;
  } else if (/\byouth\b/.test(t)) {
    lo = 16;
    hi = 30;
  } else if (/\badults\b/.test(t)) {
    lo = 31;
    hi = 60;
  } else if (/\b(seniors?|senior citizens?|elderly)\b/.test(t)) {
    lo = 61;
  }

  if (typeof lo === "number" && (lo < 0 || lo > 120)) lo = "";
  if (typeof hi === "number" && (hi < 0 || hi > 120)) hi = "";

  return { lo, hi };
}
