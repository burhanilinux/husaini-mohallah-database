import { PRINT_CSS } from "./printStyles.ts";
import { getMuminAge } from "./utils.js";
import { printHtml } from "./printFrame.js";
import { esc, makeBarcode } from "./printHelpers.ts";
import { formatPrintDate } from "./printDate.js";

// ── Popup opener (Blob URL — avoids the document.write CSS-as-text bug) ──
/** @param {string} title @param {string} bodyHtml @returns {void} */
function openPrint(title, bodyHtml) {
  var fullHtml = "<!DOCTYPE html><html><head><meta charset='UTF-8'><title>" + esc(title) +
    "</title><style>" + PRINT_CSS + "</style></head><body>" + bodyHtml + "</body></html>";
  printHtml(title, fullHtml);
}

// ── Individual Mumin record ────────────────────────────────────────
/** @returns {void} */
export function printMumin(m, sabilFamily, sectorInfo) {
  var sc = (m.status || "active").toLowerCase();
  var today = formatPrintDate(new Date());
  var h = "";
  h += "<div class='print-header'>";
  h += "<div><div class='print-logo'>Husaini Mohallah</div><div class='print-logo-sub'>Husaini Mohallah &bull; Database</div></div>";
  h += "<div class='print-date'><strong>Mumin Record</strong><br/>" + today + "</div>";
  h += "</div>";
  h += "<div class='print-title'>" + esc(m.name || "") + "</div>";
  h += "<div class='print-subtitle'>ITS: " + esc(m.its_number || "") + " &nbsp;&nbsp; <span class='print-badge print-badge-" + esc(sc) + "'>" + esc(m.status || "") + "</span></div>";
  h += "<div class='print-section-title'>Personal Details</div>";
  h += "<div class='print-grid'>";
  h += "<div class='print-field'><div class='print-field-label'>Age</div><div class='print-field-val'>" + esc(getMuminAge(m) || "\u2014") + "</div></div>";
  h += "<div class='print-field'><div class='print-field-label'>Gender</div><div class='print-field-val'>" + esc(m.gender || "\u2014") + "</div></div>";
  h += "<div class='print-field'><div class='print-field-label'>Phone</div><div class='print-field-val'>" + esc(m.phone || "\u2014") + "</div></div>";
  h += "<div class='print-field'><div class='print-field-label'>Email</div><div class='print-field-val'>" + esc(m.email || "\u2014") + "</div></div>";
  h += "<div class='print-field full'><div class='print-field-label'>Address</div><div class='print-field-val'>" + esc(m.address || "\u2014") + "</div></div>";
  h += "<div class='print-field full'><div class='print-field-label'>Area Sector</div><div class='print-field-val'>" + esc(m.area_sector || "\u2014") + "</div></div>";
  h += "<div class='print-field full'><div class='print-field-label'>Sabil No.</div><div class='print-field-val'>" + esc(m.sabil_no || "\u2014") + "</div></div>";
  h += "</div>";
  if (sectorInfo && (sectorInfo.sectorName || sectorInfo.subSectorName)) {
    h += "<div class='print-section-title'>Sector &amp; Leadership</div>";
    h += "<div class='print-grid'>";
    h += "<div class='print-field'><div class='print-field-label'>Sector</div><div class='print-field-val'>" + esc(sectorInfo.sectorName || "\u2014") + "</div></div>";
    h += "<div class='print-field'><div class='print-field-label'>Masool</div><div class='print-field-val'>" + esc(sectorInfo.masoolName || "\u2014") + "</div></div>";
    if (sectorInfo.subSectorName) {
      h += "<div class='print-field'><div class='print-field-label'>Sub-Sector</div><div class='print-field-val'>" + esc(sectorInfo.subSectorName) + "</div></div>";
      h += "<div class='print-field'><div class='print-field-label'>Musaid</div><div class='print-field-val'>" + esc(sectorInfo.musaidName || "\u2014") + "</div></div>";
    }
    h += "</div>";
  }
  if (m.sabil_no && sabilFamily && sabilFamily.length > 0) {
    h += "<div class='print-section-title'>Family \u2014 Sabil No. " + esc(m.sabil_no) + "</div>";
    h += "<div class='print-family-box'>";
    sabilFamily.forEach(function (o) {
      h += "<div class='print-family-name' style='margin-bottom:4px'>" + esc(o.name) + " <span class='print-family-role'>(" + esc(o.its_number || "") + ")</span></div>";
    });
    h += "</div>";
  }
  h += "<div class='print-footer'><span>Husaini Mohallah Database</span><span>Printed: " + new Date().toLocaleString() + "</span></div>";
  openPrint("Mumin - " + (m.name || ""), h);
}

// ── ID Card ───────────────────────────────────────────────────────
/** @returns {void} */
export function printIdCard(m, sabilFamily, sectorInfo) {
  var initial = esc((m.name || "?").trim().charAt(0).toUpperCase());
  var photoHtml = m.photo_url
    ? "<img src='" + esc(m.photo_url) + "' alt='' />"
    : "<div class='idcard-photo-initial'>" + initial + "</div>";
  var h = "";
  h += "<div class='idcard-page'>";
  h += "<div class='idcard'>";
  h += "<div class='idcard-top'>";
  h += "<div class='idcard-diag1'></div>";
  h += "<div class='idcard-diag2'></div>";
  h += "<div class='idcard-brand'>";
  h += "<div class='idcard-brand-name'>Husaini Mohallah</div>";
  h += "<div class='idcard-brand-sub'>Mumin Identity Card</div>";
  h += "</div>";
  h += "<div class='idcard-photo-wrap'>" + photoHtml + "</div>";
  h += "</div>";
  h += "<div class='idcard-body'>";
  h += "<div class='idcard-name'>" + esc(m.name || "") + "</div>";
  h += "<div class='idcard-info'>";
  h += "<div class='idcard-info-row'><span class='idcard-info-label'>ITS No.</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(m.its_number || "\u2014") + "</span></div>";
  h += "<div class='idcard-info-row'><span class='idcard-info-label'>Phone</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(m.phone || "\u2014") + "</span></div>";
  if (m.email) h += "<div class='idcard-info-row'><span class='idcard-info-label'>E-mail</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(m.email) + "</span></div>";
  h += "<div class='idcard-info-row'><span class='idcard-info-label'>Age/Sex</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(getMuminAge(m) || "\u2014") + " / " + esc(m.gender || "\u2014") + "</span></div>";
  if (m.area_sector) h += "<div class='idcard-info-row'><span class='idcard-info-label'>Sector</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(m.area_sector) + "</span></div>";
  if (m.sabil_no) h += "<div class='idcard-info-row'><span class='idcard-info-label'>Sabil No.</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(m.sabil_no) + "</span></div>";
  if (sectorInfo && sectorInfo.masoolName) h += "<div class='idcard-info-row'><span class='idcard-info-label'>Masool</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(sectorInfo.masoolName) + "</span></div>";
  if (sectorInfo && sectorInfo.subSectorName) h += "<div class='idcard-info-row'><span class='idcard-info-label'>Sub-Sector</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(sectorInfo.subSectorName) + "</span></div>";
  if (sectorInfo && sectorInfo.musaidName) h += "<div class='idcard-info-row'><span class='idcard-info-label'>Musaid</span><span class='idcard-info-colon'>:</span><span class='idcard-info-val'>" + esc(sectorInfo.musaidName) + "</span></div>";
  h += "</div>";
  h += "<div class='idcard-barcode-wrap'>";
  h += "<div class='idcard-barcode'>" + makeBarcode(m.its_number) + "</div>";
  h += "<div class='idcard-barcode-id'>" + esc(m.its_number || "") + "</div>";
  h += "</div>";
  h += "</div>";
  h += "</div>";
  h += "</div>";
  openPrint("ID Card - " + (m.name || ""), h);
}

// ── Umoor File record ─────────────────────────────────────────────
/** @returns {void} */
export function printFile(f, atts) {
  var sc = (f.status || "active").toLowerCase();
  var today = formatPrintDate(new Date());
  var h = "";
  h += "<div class='print-header'>";
  h += "<div><div class='print-logo'>Husaini Mohallah</div><div class='print-logo-sub'>Husaini Mohallah &bull; Database</div></div>";
  h += "<div class='print-date'><strong>Umoor File</strong><br/>" + today + "</div>";
  h += "</div>";
  h += "<div class='print-type'>" + esc(f.umoor_type || "") + "</div>";
  h += "<div class='print-title'>" + esc(f.title || "") + "</div>";
  h += "<div class='print-subtitle'><span class='print-badge print-badge-" + esc(sc) + "'>" + esc(f.status || "") + "</span></div>";
  h += "<div class='print-section-title'>File Details</div>";
  h += "<div class='print-grid'>";
  h += "<div class='print-field'><div class='print-field-label'>File No.</div><div class='print-field-val' style='font-family:monospace;color:#8a6a1a'>" + esc(f.file_no || "\u2014") + "</div></div>";
  h += "<div class='print-field'><div class='print-field-label'>Year</div><div class='print-field-val'>" + esc(f.year || "\u2014") + "</div></div>";
  h += "<div class='print-field'><div class='print-field-label'>Date</div><div class='print-field-val'>" + esc(f.date || "\u2014") + "</div></div>";
  h += "<div class='print-field'><div class='print-field-label'>Status</div><div class='print-field-val'>" + esc(f.status || "\u2014") + "</div></div>";
  h += "</div>";
  if (f.description) {
    h += "<div class='print-section-title'>Description</div>";
    h += "<div class='print-desc'>" + esc(f.description) + "</div>";
  }
  if (f.due_date) {
    h += "<div class='print-section-title'>Due Date</div>";
    h += "<div class='print-due'>Due: " + esc(f.due_date) + "</div>";
  }
  if (atts && atts.length > 0) {
    h += "<div class='print-section-title'>Attachments (" + atts.length + ")</div>";
    h += "<div class='print-att-list'>";
    atts.forEach(function (att) {
      var icon = att.type && att.type.startsWith("image/") ? "[IMG]" : att.type === "application/pdf" ? "[PDF]" : "[FILE]";
      h += "<div class='print-att-item'>" + icon + " " + esc(att.name) + "</div>";
    });
    h += "</div>";
  }
  h += "<div class='print-footer'><span>Husaini Mohallah Database</span><span>Printed: " + new Date().toLocaleString() + "</span></div>";
  openPrint("File - " + (f.title || ""), h);
}
// ── Sector details (Masool / Musaid) ──────────────────────────────
// sectors: [{ name, masoolName, masoolPhone, memberCount, subs: [{ name, musaidName, musaidPhone, memberCount }] }]
/** @returns {void} */
export function printSectorDetails(sectors, title) {
  var today = formatPrintDate(new Date());
  var extra = "<style>table{width:100%;border-collapse:collapse;margin-top:8px}th,td{border:1px solid #ddd;padding:7px 10px;text-align:left;font-size:12px}th{background:#faf7ef;font-size:10px;text-transform:uppercase;letter-spacing:1px;color:#777}.sector-block{page-break-after:always;margin-bottom:30px}.sector-block:last-of-type{page-break-after:auto}</style>";
  var h = extra;
  sectors.forEach(function (s) {
    h += "<div class='sector-block'>";
    h += "<div class='print-header'><div><div class='print-logo'>Husaini Mohallah</div><div class='print-logo-sub'>Sector Details</div></div><div class='print-date'><strong>" + esc(title || "Sector Report") + "</strong><br/>" + today + "</div></div>";
    h += "<div class='print-title'>" + esc(s.name) + "</div>";
    h += "<div class='print-subtitle'>" + s.memberCount + " member" + (s.memberCount !== 1 ? "s" : "") + " · " + s.subs.length + " sub-sector" + (s.subs.length !== 1 ? "s" : "") + "</div>";
    h += "<div class='print-section-title'>Masool</div><div class='print-grid'>";
    h += "<div class='print-field'><div class='print-field-label'>Masool</div><div class='print-field-val'>" + esc(s.masoolName || "Not assigned") + "</div></div>";
    h += "<div class='print-field'><div class='print-field-label'>Phone</div><div class='print-field-val'>" + esc(s.masoolPhone || "\u2014") + "</div></div></div>";
    h += "<div class='print-section-title'>Sub-Sectors & Musaid</div>";
    if (!s.subs.length) {
      h += "<div class='print-desc'>No sub-sectors under this sector.</div>";
    } else {
      h += "<table><thead><tr><th>Sub-Sector</th><th>Musaid</th><th>Phone</th><th>Members</th></tr></thead><tbody>";
      s.subs.forEach(function (sub) {
        h += "<tr><td>" + esc(sub.name) + "</td><td>" + esc(sub.musaidName || "Not assigned") + "</td><td>" + esc(sub.musaidPhone || "\u2014") + "</td><td>" + sub.memberCount + "</td></tr>";
      });
      h += "</tbody></table>";
    }
    h += "<div class='print-footer'><span>Husaini Mohallah Database</span><span>Printed: " + new Date().toLocaleString() + "</span></div></div>";
  });
  openPrint(title || "Sector Details", h);
}
