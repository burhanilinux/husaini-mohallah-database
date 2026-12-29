/** Parsed pieces of an HTML document used by the in-app print preview. */
export interface ParsedPrintDocument {
  pages: string;
  css: string;
  body: string;
}

/**
 * Split a full HTML document into page-level rules, shadow-root CSS, and body
 * markup. Scripts are removed before the markup is handed to the preview.
 */
export function parsePrintDocument(html: unknown): ParsedPrintDocument {
  const doc = new DOMParser().parseFromString(String(html), "text/html");
  let css = "";
  Array.prototype.slice.call(doc.querySelectorAll("style")).forEach((style: HTMLStyleElement) => {
    css += style.textContent + "\n";
    style.parentNode?.removeChild(style);
  });
  Array.prototype.slice.call(doc.querySelectorAll("script")).forEach((script: HTMLScriptElement) => {
    script.parentNode?.removeChild(script);
  });
  const pages: string[] = [];
  let rest = css.replace(/@page\s*[^{]*\{[^}]*\}/g, (match) => {
    pages.push(match);
    return "";
  });
  rest = rest.replace(/(^|[{},\s])(html|body)(?=[\s,{])/g, "$1:host");
  return { pages: pages.join("\n"), css: rest, body: doc.body ? doc.body.innerHTML : "" };
}
