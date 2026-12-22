// Free, offline "describe your report" parser. No AI, no API key, nothing is sent anywhere.
// parseReportRequest(text, fieldOptions, sectors) -> { recognized, spec, understood[], notes[] }
// The spec uses the same field names as the Report Builder (search, startAge, ... columns,
// extraCols, layout) and should still be passed through sanitizeSpec() before use.

function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
function titleCase(s) { s = String(s).trim(); return s ? s.charAt(0).toUpperCase() + s.slice(1) : ""; }
var NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6 };

// Phrase -> field key. Checked on the lower-cased sentence.
var SYNONYMS = [
  ["photo", /\b(photos?|pictures?|pics?|images?)\b/],
  ["mobile", /\b(phones?|mobiles?|contacts?|cell)\b/],
  ["whatsappNo", /\bwhats\s?app\b/],
  ["email", /\be-?mails?\b/],
  ["age", /\bages?\b/],
  ["gender", /\b(gender|sex)\b/],
  ["bloodGroup", /\bblood(?:\s*group)?\b/],
  ["address", /\baddress(?:es)?\b/],
  ["city", /\bcity\b/],
  ["subSector", /\bsub[\s-]?sectors?\b/],
  ["sector", /\bsectors?\b/],
  ["familyId", /\bfamily\s*id\b/],
  ["hofId", /\bhof\s*id\b/],
  ["occupation", /\b(occupations?|profession|job)\b/],
  ["schoolInstitute", /\b(schools?|institutes?|colleges?)\b/],
  ["qualification", /\b(qualifications?|education)\b/],
  ["languages", /\blanguages?\b/],
  ["hunars", /\b(hunars?|skills?)\b/],
  ["maritalStatus", /\b(marital|married)\b/],
  ["misaq", /\bmisaq\b/],
  ["vatan", /\bvatan\b/],
  ["nationality", /\bnationality\b/],
  ["organisation", /\borgani[sz]ations?\b/],
  ["dateOfNikah", /\bnikah\b/],
  ["quranSanad", /\bsanad\b/],
  ["raudatTaheraZiyarat", /\braudat\b/],
  ["karbalaZiyarat", /\bkarbala\b/],
  ["asharaMubaraka", /\bashara\b/],
  ["spouseItsId", /\bspouse\b/],
  ["fatherName", /\bfather(?:'s)?\s*name\b/],
  ["fullNameArabic", /\barabic\b/],
  ["dataVerificationStatus", /\bverif/],
  ["tanzeemFileNo", /\btanzeem\b/],
  ["pincode", /\b(pin\s?code|zip)\b/],
  ["housing", /\bhousing\b/],
  ["idara", /\bidara\b/],
];

function findSector(t, sectors) {
  var best = null;
  (sectors || []).forEach(function (s) {
    var name = String(s).toLowerCase().trim();
    if (!name) return;
    var body = escRe(name).replace(/\s+/g, "[\\s-]+");
    // Very short names ("A") only match as "sector a", never as a stray letter.
    if (name.length <= 2 && !/^sector/.test(name)) body = "sector[\\s-]+" + body;
    var m = new RegExp("(^|[^a-z0-9])" + body + "(?![a-z0-9])").exec(t);
    if (m && (!best || name.length > best.len)) {
      var start = m.index + m[1].length;
      best = { name: s, len: name.length, start: start, end: m.index + m[0].length };
    }
  });
  return best;
}

function parseAge(t) {
  var m, lo = "", hi = "";
  function range(a, b) { a = +a; b = +b; return a <= b ? { lo: a, hi: b } : { lo: b, hi: a }; }
  if ((m = t.match(/\b(?:aged?|between|from)\s+(\d{1,3})\s*(?:-|–|to|and)\s*(\d{1,3})\b/)) ||
      (m = t.match(/\b(\d{1,3})\s*(?:-|–|to)\s*(\d{1,3})\s*(?:years?|yrs?)\b/))) {
    var r = range(m[1], m[2]); lo = r.lo; hi = r.hi;
  } else if ((m = t.match(/\b(?:over|above|older than|more than|greater than)\s+(\d{1,3})\b/))) {
    lo = +m[1] + 1;
  } else if ((m = t.match(/\b(\d{1,3})\s*(?:\+|plus\b|and\s+(?:above|over|older)|or\s+(?:above|over|older))/))) {
    lo = +m[1];
  } else if ((m = t.match(/\b(?:under|below|younger than|less than)\s+(\d{1,3})\b/))) {
    hi = Math.max(0, +m[1] - 1);
  } else if ((m = t.match(/\bup\s*to\s+(\d{1,3})\b/))) {
    hi = +m[1];
  } else if (/\b(children|child|kids?)\b/.test(t)) { lo = 0; hi = 15; }
  else if (/\byouth\b/.test(t)) { lo = 16; hi = 30; }
  else if (/\badults\b/.test(t)) { lo = 31; hi = 60; }
  else if (/\b(seniors?|senior citizens?|elderly)\b/.test(t)) { lo = 61; }
  if (lo !== "" && (lo < 0 || lo > 120)) lo = "";
  if (hi !== "" && (hi < 0 || hi > 120)) hi = "";
  return { lo: lo, hi: hi };
}

function parseExtraCols(t) {
  var out = [];
  function add(label) {
    label = titleCase(label);
    if (!label) return;
    if (out.some(function (x) { return x.toLowerCase() === label.toLowerCase(); })) return;
    out.push(label);
  }
  // "blank columns for signature and remarks", "extra column named Sign-off"
  var list = t.match(/\b(?:blank|extra|empty)\s+columns?\s+(?:for|named|called|:)?\s*([a-z][a-z ,&\/-]*)/);
  if (list) {
    var chunk = list[1].split(/\b(?:with|in|of|on|landscape|portrait|sorted|sector|sheet|and\s+(?:photo|its|phone|name))\b/)[0];
    chunk.split(/,|&|\/|\band\b/).forEach(function (p) { add(p.trim()); });
  }
  if (!out.length) {
    var n = t.match(/\b(\d|one|two|three|four|five|six)\s+(?:blank|empty|extra)\s+columns?\b/);
    if (n) {
      var count = Math.min(6, NUMBER_WORDS[n[1]] || +n[1] || 0);
      for (var i = 1; i <= count; i++) add("Blank " + i);
    }
  }
  if (/\bsignatures?\b|\bsign\s+column\b/.test(t)) add("Signature");
  if (/\bremarks?\b|\bcomments?\b|\bnotes?\s+column\b/.test(t)) add("Remarks");
  if (/\battendance\b|\bpresent\b|\btick\b/.test(t)) add("Present");
  if (/\bamount\b|\bcollection\b|\breceived\b/.test(t)) add("Amount");
  if (/\breceipt\b/.test(t)) add("Receipt No");
  return out.slice(0, 6);
}

export function parseReportRequest(text, fieldOptions, sectors) {
  var original = String(text || "");
  var t = original.toLowerCase().replace(/_/g, " ");
  var understood = [], notes = [];
  var fields = fieldOptions || [];

  // ITS numbers (8 digits) and name search
  var search = "";
  var its = t.match(/\b\d{8}\b/g);
  if (its && its.length) { search = its.filter(function (v, i) { return its.indexOf(v) === i; }).join(", "); understood.push("ITS: " + search); }
  else {
    var nm = original.match(/\b(?:named|called|name\s+(?:contains|is|like))\s+"?([A-Za-z][A-Za-z' ]{1,40}?)"?(?=\s+(?:with|in|of|who|aged|having|and|from|sector)\b|[,.;]|$)/i);
    if (nm) { search = nm[1].trim(); understood.push('Name contains "' + search + '"'); }
  }

  // Sector
  var sec = findSector(t, sectors);
  var tCols = t;
  if (sec) { tCols = t.slice(0, sec.start) + " " + t.slice(sec.end); understood.push(sec.name); }

  // HOF ("hof id" is a column, not a filter)
  var tHof = tCols.replace(/\bhof\s*id\b/g, " ");
  var hofOnly = /\b(hofs?|heads?\s+of\s+(?:the\s+)?famil(?:y|ies))\b/.test(tHof);
  if (hofOnly) understood.push("Heads of family only");

  // Gender / status
  var gender = "";
  if (/\b(women|woman|female|females|ladies|girls?)\b/.test(t)) gender = "Female";
  else if (/\b(men|man|male|males|gents|boys?)\b/.test(t)) gender = "Male";
  if (gender) understood.push(gender);
  var status = /\binactive\b/.test(t) ? "Inactive" : /\bactive\b/.test(t) ? "Active" : "";
  if (status) understood.push(status);

  // Age
  var age = parseAge(t);
  if (age.lo !== "" || age.hi !== "") {
    understood.push("Age " + (age.lo !== "" ? age.lo : 0) + (age.hi !== "" ? "–" + age.hi : "+"));
  }

  // Phone filter only when asked explicitly ("who have phone"); "with photo, ITS, phone" is a column list.
  var hasPhone = /\b(?:who\s+)?(?:has|have|having)\s+(?:a\s+)?(?:phone|mobile)|\bonly\s+(?:with\s+)?(?:phone|mobile)|\bphone\s+available\b/.test(t);
  if (hasPhone) understood.push("Has phone");

  // Layout / template
  var layout = /\blandscape\b/.test(t) ? "landscape" : /\bportrait\b/.test(t) ? "portrait" : "";
  if (layout) understood.push(layout);
  var template = hofOnly ? "hof" : /\bcompact\b/.test(t) ? "compact" : "detailed";

  // Columns
  var columns = ["its", "name"];
  if (/\b(all\s+(?:fields|columns|details)|everything|complete\s+data)\b/.test(t)) {
    columns = fields.map(function (f) { return f.key; });
    understood.push("All fields");
  } else {
    var found = [];
    SYNONYMS.forEach(function (pair) {
      var idx = tCols.search(pair[1]);
      if (idx >= 0) found.push({ key: pair[0], idx: idx });
    });
    fields.forEach(function (f) {
      var label = String(f.label || "").toLowerCase();
      if (label.length < 6 && label.indexOf(" ") < 0) return;
      var idx = tCols.indexOf(label);
      if (idx >= 0) found.push({ key: f.key, idx: idx });
    });
    found.sort(function (a, b) { return a.idx - b.idx; });
    found.forEach(function (f) {
      if (columns.indexOf(f.key) < 0) columns.push(f.key);
    });
    if (columns.length > 2) {
      var labels = columns.slice(2).map(function (k) {
        var f = fields.filter(function (x) { return x.key === k; })[0];
        return f ? f.label : k;
      });
      understood.push("Columns: " + labels.join(", "));
    }
  }

  // Blank write-in columns
  var extraCols = parseExtraCols(t);
  if (extraCols.length) understood.push("Blank columns: " + extraCols.join(", "));

  // Things this parser cannot do yet
  if (/\b(missing|without|no)\s+(phone|mobile)\b/.test(t)) notes.push('"Missing phone" filtering is not supported; use Advanced Search for that.');
  if (/\b(sabil)\b/.test(t)) notes.push("Sabil number is not a report field yet.");
  if (/\b(sort(?:ed)?|group(?:ed)?)\s+by\b/.test(t)) notes.push("Sorting is automatic: the PDF groups by sector. Custom sorting is not supported yet.");
  if (/\b(labels?|certificates?|letters?|cards?|invitations?)\b/.test(t)) notes.push("Labels, letters and certificates are not available yet; this builds tables only.");

  var spec = {
    search: search,
    startAge: age.lo,
    endAge: age.hi,
    sector: sec ? sec.name : "",
    gender: gender,
    status: status,
    hofOnly: hofOnly,
    hasPhone: hasPhone,
    template: template,
    columns: columns,
    extraCols: extraCols,
    layout: layout,
    explanation: understood.join(" · "),
  };

  var recognized = understood.length > 0;
  return { recognized: recognized, spec: spec, understood: understood, notes: notes };
}
