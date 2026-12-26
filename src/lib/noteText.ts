const STAMP_RE = /\\s*\\[(\\d{1,2} [A-Za-z]{3,4} \\d{4}, \\d{2}:\\d{2})\\]\\s*$/;

export interface StampedLine {
  text: string;
  stamp: string;
}

export interface PrintableNote {
  is_printable?: boolean;
  created_at?: string | null;
  note?: string | null;
}

export function nowStamp(): string {
  const parts = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const fields: Record<string, string> = {};
  parts.forEach((part) => {
    fields[part.type] = part.value;
  });
  return fields.day + " " + fields.month + " " + fields.year + ", " + fields.hour + ":" + fields.minute;
}

export function splitStamp(line: unknown): StampedLine {
  const value = String(line == null ? "" : line);
  const match = STAMP_RE.exec(value);
  return match
    ? { text: value.slice(0, match.index).trim(), stamp: match[1] }
    : { text: value.trim(), stamp: "" };
}

// Preserve unchanged lines, including unstamped lines in older notes.
export function stampNote(text: unknown, previous: unknown): string {
  const previousLines = new Set(
    String(previous == null ? "" : previous)
      .split(/\\r?\\n/)
      .map((line) => line.trim()),
  );
  const stamp = nowStamp();
  return String(text == null ? "" : text)
    .split(/\\r?\\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed || previousLines.has(trimmed)) return trimmed;
      const parts = splitStamp(trimmed);
      return parts.text ? parts.text + " [" + stamp + "]" : "";
    })
    .filter(Boolean)
    .join("\\n");
}

// Each non-empty line of a note is one bullet. Leading markers are stripped.
export function noteLines(note: unknown): string[] {
  return String(note == null ? "" : note)
    .split(/\\r?\\n/)
    .map((line) => line.replace(/^\\s*[-*•–]+\\s*/, "").trim())
    .filter(Boolean);
}
