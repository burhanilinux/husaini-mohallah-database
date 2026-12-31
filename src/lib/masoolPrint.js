import { getPhotoUrl } from "./storage.js";
import { printHtml } from "./printFrame.js";
import { formatPrintDate } from "./printDate.js";
import { MASOOL_PRINT_CSS as CSS } from "./masoolPrintStyles.ts";
import { esc, leadHtml, hofTable } from "./masoolPrintHelpers.ts";
import { collectMasoolPrintPhotoUrls } from "./masoolPrintPhotoHelpers.ts";

// sectors: [{ name, hideMasool?, masoolName, masoolIts, masoolPhone, masoolPhoto,
//             hofs:[{name,its,phone,photo_url}], unassignedHofs:[...],
//             subs:[{ name, musaidName, musaidIts, musaidPhone, musaidPhoto, hofs:[...] }] }]
// When hideMasool is true (single Musaid print) the Masool block and the
// "directly under Masool" table are omitted.
// Must be called directly from a click handler (opens the window synchronously).
/** @returns {void} */
export function printMasoolHofDirectory(sectors, title) {
  var keys = collectMasoolPrintPhotoUrls(sectors);

  Promise.all(keys.map(function (k) { return getPhotoUrl(k).catch(function () { return null; }); }))
    .then(function (resolved) {
      var photoMap = {};
      keys.forEach(function (k, i) { photoMap[k] = resolved[i]; });
      var today = formatPrintDate(new Date());
      var body = "";
      sectors.forEach(function (s) {
        body += "<div class='sector'>";
        body += "<div class='head'><div><div class='brand'>Husaini Mohallah</div><div class='sub'>HOF Directory by Masool &amp; Musaid</div></div><div class='date'><strong>" + esc(title || "Sector Report") + "</strong><br>Printed " + esc(today) + "</div></div>";
        body += "<div class='sec-name'>" + esc(s.name) + "</div>";
        body += "<div class='sec-meta'>" + (s.hofs || []).length + " HOF" + ((s.hofs || []).length === 1 ? "" : "s") + " · " + (s.subs || []).length + " sub-sector" + ((s.subs || []).length === 1 ? "" : "s") + "</div>";
        if (!s.hideMasool) {
          body += leadHtml("Masool", s.masoolName, s.masoolIts, s.masoolPhone, s.masoolPhoto, photoMap, "Sector: <strong>" + esc(s.name) + "</strong>");
          if ((s.unassignedHofs || []).length) {
            body += "<div class='blk-title'>HOFs directly under Masool (no sub-sector)</div>" + hofTable(s.unassignedHofs, photoMap);
          }
        }
        (s.subs || []).forEach(function (sub) {
          body += leadHtml("Musaid", sub.musaidName, sub.musaidIts, sub.musaidPhone, sub.musaidPhoto, photoMap, "Sub-Sector: <strong>" + esc(sub.name) + "</strong>", s.hideMasool ? "" : "margin-top:16px");
          body += hofTable(sub.hofs || [], photoMap);
        });
        body += "<div class='footer'><span>Husaini Mohallah Database</span><span>Confidential community record · Not to be shared with anyone without permission from an authorised person</span><span>Printed: " + esc(new Date().toLocaleString()) + "</span></div></div>";
      });
      var doc = "<!doctype html><html><head><meta charset='utf-8'><title>" + esc(title || "Sector HOF Directory") + "</title><style>" + CSS + "</style></head><body>" + body +
        "<script>window.onload=function(){var imgs=Array.prototype.slice.call(document.images);Promise.all(imgs.map(function(i){if(i.complete)return Promise.resolve();return new Promise(function(r){i.onload=r;i.onerror=r;});})).then(function(){setTimeout(function(){window.print();},250);});};<\\/script></body></html>";
      printHtml(title || "Sector HOF Directory", doc);
    })
    .catch(function () {
      alert("Unable to prepare photos for printing. Please try again.");
    });
}
