import { parsePrintDocument } from "./printDocumentHelpers.js";
import { escapePrintFrameHtml } from "./printFrameEscape.js";
import "../printFrame.css";

// In-app print preview. The document is rendered inside a shadow root in the app
// page itself (no popup, no iframe), and the Print button calls window.print() on
// the page. Print CSS (printFrame.css) hides everything except the preview.
// This works in browsers and installed PWAs (iOS + Android), where
// iframe.contentWindow.print() is unreliable.
/** @type {(HTMLDivElement & { __printHtml?: string, __printTitle?: string }) | null} */
var overlayEl = null;
/** @type {((event: KeyboardEvent) => void) | null} */
var keyHandler = null;
/** @type {HTMLStyleElement | null} */
var pageStyleEl = null;


/** @returns {boolean} */
function isDesktopPointer() {
  try { return window.matchMedia("(hover: hover) and (pointer: fine)").matches; } catch (_e) { return false; }
}

// Split a full HTML document string into: @page rules (must live at document level),
// stylesheet text rewritten for a shadow root (html/body -> :host), and body markup.

/** @returns {void} */
export function closePrintFrame() {
  if (overlayEl && overlayEl.parentNode) overlayEl.parentNode.removeChild(overlayEl);
  overlayEl = null;
  if (pageStyleEl && pageStyleEl.parentNode) pageStyleEl.parentNode.removeChild(pageStyleEl);
  pageStyleEl = null;
  document.body.classList.remove("pf-open");
  document.body.style.overflow = "";
  if (keyHandler) { document.removeEventListener("keydown", keyHandler); keyHandler = null; }
}

// iOS standalone PWAs do not reliably expose the native print sheet from
// window.print(). Open the same report as a normal Safari document instead.
/** @returns {boolean} */
function isIOSStandalone() {
  var ua = navigator.userAgent || "";
  var ios = /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var standalone = navigator.standalone === true;
  try { standalone = standalone || window.matchMedia("(display-mode: standalone)").matches; } catch (_e) {}
  return ios && standalone;
}

/** @returns {void} */
function openIOSPrintDocument() {
  if (!overlayEl || !overlayEl.__printHtml) {
    alert("The print document is no longer available. Close this preview and try again.");
    return;
  }
  var source = new DOMParser().parseFromString(overlayEl.__printHtml, "text/html");
  Array.prototype.slice.call(source.querySelectorAll("script")).forEach(function (script) {
    script.parentNode.removeChild(script);
  });
  source.title = overlayEl.__printTitle || "Husaini Mohallah Print";
  var toolbar = source.createElement("div");
  toolbar.className = "ios-print-toolbar";
  toolbar.innerHTML = "<button type='button' onclick='window.print()'>Print / Save PDF</button>" +
    "<span>Use this page's Print button, or Safari Share → Print.</span>";
  source.body.insertBefore(toolbar, source.body.firstChild);
  var style = source.createElement("style");
  style.textContent = ".ios-print-toolbar{position:sticky;top:0;z-index:99999;display:flex;align-items:center;gap:12px;padding:12px 14px;background:#17212b;color:#fff;font:14px -apple-system,BlinkMacSystemFont,sans-serif;box-shadow:0 2px 8px #0002}.ios-print-toolbar button{border:0;border-radius:8px;background:#c9a84c;color:#171717;font-weight:700;padding:11px 15px;font-size:14px}.ios-print-toolbar span{font-size:12px;line-height:1.35}@media print{.ios-print-toolbar{display:none!important}}";
  source.head.appendChild(style);
  var blob = new Blob(["<!doctype html>\n" + source.documentElement.outerHTML], { type: "text/html;charset=utf-8" });
  var url = URL.createObjectURL(blob);
  var opened = window.open(url, "_blank");
  if (!opened) window.location.href = url;
  setTimeout(function () { URL.revokeObjectURL(url); }, 10 * 60 * 1000);
}

/** @returns {void} */
function printNow() {
  if (isIOSStandalone()) {
    openIOSPrintDocument();
    return;
  }
  try { window.focus(); window.print(); }
  catch (_e) { alert("Printing isn't available here. Open this report in Safari and use Share → Print."); }
}

/** @param {string | undefined} title @param {string} html @param {{ manual?: boolean } | undefined} [options] */
export function printHtml(title, html, options) {
  closePrintFrame();
  var opts = options || {};
  var parsed = parsePrintDocument(html);

  var overlay = document.createElement("div");
  overlay.className = "pf-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");

  var bar = document.createElement("div"); bar.className = "pf-bar";
  var t = document.createElement("div"); t.className = "pf-title"; t.textContent = title || "Print preview";
  var actions = document.createElement("div"); actions.className = "pf-actions";
  var printBtn = document.createElement("button"); printBtn.type = "button"; printBtn.className = "btn btn-primary"; printBtn.textContent = "🖨 Print / Save PDF";
  var closeBtn = document.createElement("button"); closeBtn.type = "button"; closeBtn.className = "btn btn-ghost"; closeBtn.textContent = "✕ Close";
  printBtn.onclick = printNow;
  closeBtn.onclick = closePrintFrame;
  actions.appendChild(printBtn); actions.appendChild(closeBtn);
  bar.appendChild(t); bar.appendChild(actions);

  var host = document.createElement("div");
  host.className = "pf-host";
  var root = host.attachShadow({ mode: "open" });
  root.innerHTML = "<style>:host{display:block;margin:0}\n" + parsed.css + "</style><div class='pf-doc'>" + parsed.body + "</div>";

  // @page rules are ignored inside shadow DOM, so they go in the document head.
  if (parsed.pages) {
    pageStyleEl = document.createElement("style");
    pageStyleEl.textContent = parsed.pages;
    document.head.appendChild(pageStyleEl);
  }

  overlay.appendChild(bar); overlay.appendChild(host);
  document.body.appendChild(overlay);
  document.body.classList.add("pf-open");
  document.body.style.overflow = "hidden";
  keyHandler = function (e) { if (e.key === "Escape") closePrintFrame(); };
  document.addEventListener("keydown", keyHandler);
  overlayEl = overlay;
  // Keep the original, complete document for the iOS Safari print fallback.
  overlay.__printHtml = String(html);
  overlay.__printTitle = title || "Husaini Mohallah Print";

  if (!opts.manual && isDesktopPointer()) setTimeout(printNow, 350);
}


import { PRINT_ELEMENTS_CSS } from "./printFrameStyles.ts";


// Print the HTML of existing page elements (used by in-app report tables).
/** @param {Element | Element[] | null | undefined} nodes @param {string | undefined} title */
export function printElements(nodes, title) {
  var list = (Array.isArray(nodes) ? nodes : [nodes]).filter(Boolean);
  if (!list.length) { alert("Nothing to print."); return; }
  var body = list.map(function (n) { return n.outerHTML; }).join("");
  printHtml(title, "<!doctype html><html><head><meta charset='utf-8'><title>" + escapePrintFrameHtml(title) + "</title><style>" + PRINT_ELEMENTS_CSS + "</style></head><body>" + body + "</body></html>");
}
