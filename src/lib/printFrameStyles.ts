/** Shared stylesheet used when printing existing page elements. */
export const PRINT_ELEMENTS_CSS: string =
  "@page{margin:10mm}*{box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}" +
  "body{font-family:Arial,Helvetica,sans-serif;color:#111;background:#fff;margin:0;padding:14px;font-size:12px}" +
  "table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #aaa;padding:4px 6px;text-align:left;color:#111;background:#fff;vertical-align:top}th{background:#eee}" +
  ".print-header{display:block;text-align:center;border-bottom:2px solid #c9a84c;padding-bottom:10px;margin-bottom:12px}.print-header h2{font-size:20px;margin:0 0 4px}.print-header p{margin:0;color:#555;font-size:12px}" +
  ".card-hdr{font-weight:700;margin:8px 0}.no-print,button,.survey-report-filters,.survey-report-actions,.survey-section-head p{display:none!important}" +
  ".survey-report-table-wrap,div[style*='overflow']{overflow:visible!important;max-height:none!important}img{max-width:100%}";
