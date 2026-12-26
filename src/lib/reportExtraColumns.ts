const NUMBER_WORDS: Record<string, number> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
};

function titleCase(value: string): string {
  const text = String(value).trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : "";
}

export function parseExtraCols(text: string): string[] {
  const out: string[] = [];

  function add(label: string): void {
    label = titleCase(label);
    if (!label) return;
    if (out.some((item) => item.toLowerCase() === label.toLowerCase())) return;
    out.push(label);
  }

  // "blank columns for signature and remarks", "extra column named Sign-off"
  const list = text.match(/\b(?:blank|extra|empty)\s+columns?\s+(?:for|named|called|:)?\s*([a-z][a-z ,&\/-]*)/);
  if (list) {
    const chunk = list[1].split(/\b(?:with|in|of|on|landscape|portrait|sorted|sector|sheet|and\s+(?:photo|its|phone|name))\b/)[0];
    chunk.split(/,|&|\/|\band\b/).forEach((part) => add(part.trim()));
  }

  if (!out.length) {
    const countMatch = text.match(/\b(\d|one|two|three|four|five|six)\s+(?:blank|empty|extra)\s+columns?\b/);
    if (countMatch) {
      const count = Math.min(6, NUMBER_WORDS[countMatch[1]] || +countMatch[1] || 0);
      for (let i = 1; i <= count; i++) add("Blank " + i);
    }
  }

  if (/\bsignatures?\b|\bsign\s+column\b/.test(text)) add("Signature");
  if (/\bremarks?\b|\bcomments?\b|\bnotes?\s+column\b/.test(text)) add("Remarks");
  if (/\battendance\b|\bpresent\b|\btick\b/.test(text)) add("Present");
  if (/\bamount\b|\bcollection\b|\breceived\b/.test(text)) add("Amount");
  if (/\breceipt\b/.test(text)) add("Receipt No");

  return out.slice(0, 6);
}
