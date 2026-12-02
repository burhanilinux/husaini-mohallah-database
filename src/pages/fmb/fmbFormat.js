import { esc, openPrint } from './fmbApi';

var ORG = 'Faizul Mawaid Burhaniyah';
var SUB = 'Husaini Mohallah';
var MODES = { cash: 'Cash', cheque: 'Cheque', online_transfer: 'Online transfer', upi: 'UPI', card: 'Card' };
export var MODE_LIST = ['cash', 'cheque', 'online_transfer', 'upi', 'card'];
export function modeLabel(m) { return MODES[m] || m; }

export function money(n) {
  return Number(n || 0).toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

var ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
var TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
function below100(n) { return n < 20 ? ONES[n] : TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : ''); }
function below1000(n) {
  var h = Math.floor(n / 100), r = n % 100, s = '';
  if (h) s = ONES[h] + ' Hundred';
  if (r) s += (s ? ' ' : '') + below100(r);
  return s;
}
export function amountWords(amount) {
  var total = Math.round((Number(amount) || 0) * 100);
  var n = Math.floor(total / 100), paise = total % 100;
  var parts = [];
  var cr = Math.floor(n / 10000000); n = n % 10000000;
  var lk = Math.floor(n / 100000); n = n % 100000;
  var th = Math.floor(n / 1000); n = n % 1000;
  if (cr) parts.push(below1000(cr) + ' Crore');
  if (lk) parts.push(below100(lk) + ' Lakh');
  if (th) parts.push(below100(th) + ' Thousand');
  if (n) parts.push(below1000(n));
  var words = parts.length ? parts.join(' ') : 'Zero';
  var out = words + ' Rupees';
  if (paise) out += ' and ' + below100(paise) + ' Paise';
  return out + ' Only';
}

export function downloadCsv(filename, rows) {
  var text = rows.map(function (r) {
    return r.map(function (v) { return '"' + String(v == null ? '' : v).split('"').join('""') + '"'; }).join(',');
  }).join('\r\n');
  var blob = new Blob(['\ufeff' + text], { type: 'text/csv;charset=utf-8' });
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

export var PRINT_CSS = 'body{font-family:Arial,sans-serif;font-size:12px;margin:16px;color:#000}' +
  'table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #444;padding:4px 6px;text-align:left}' +
  'th{background:#eee}.r{text-align:right}.rc{position:relative;border:2px solid #000;padding:12px;margin:10px 0}' +
  '.hd{text-align:center;font-size:15px;margin-bottom:6px}.cp{font-size:11px;color:#555}.sg{margin-top:26px;display:flex;justify-content:space-between}' +
  '.cx{position:absolute;top:40%;left:25%;font-size:48px;color:rgba(200,0,0,.35);transform:rotate(-15deg);font-weight:bold}';

export function typeLabel(r) {
  if (r.receipt_type === 'takhmeen') return 'FMB Takhmeen ' + (r.year && r.year.label ? r.year.label : '');
  return r.receipt_type === 'niyaz' ? 'Niyaz' : 'Voluntary contribution';
}

export function printReceipt(r) {
  var m = r.mumin || {};
  function block(copy) {
    return '<div class="rc"><div class="hd"><b>' + ORG + '</b><br>' + SUB + '<div class="cp">' + copy + '</div></div>' +
      '<table><tr><td>Receipt No.</td><td><b>' + esc(r.receipt_no) + '</b></td><td>Date</td><td>' + esc(r.receipt_date) + '</td></tr>' +
      '<tr><td>Received from</td><td colspan="3">' + esc(m.name) + ' (ITS ' + esc(m.its_number) + ')</td></tr>' +
      '<tr><td>Towards</td><td colspan="3">' + esc(typeLabel(r)) + '</td></tr>' +
      '<tr><td>Amount</td><td colspan="3"><b>Rs. ' + money(r.amount) + '</b> (' + esc(amountWords(r.amount)) + ')</td></tr>' +
      '<tr><td>Payment mode</td><td>' + esc(modeLabel(r.payment_mode)) + '</td><td>Ref / Bank</td><td>' +
      esc([r.reference_no, r.bank_name].filter(Boolean).join(' / ')) + '</td></tr>' +
      (r.narration ? '<tr><td>Narration</td><td colspan="3">' + esc(r.narration) + '</td></tr>' : '') +
      '</table><div class="sg"><span>Received by: ' + esc(r.received_by || '') + '</span><span>Signature</span></div>' +
      (r.cancelled_at ? '<div class="cx">CANCELLED</div>' : '') + '</div>';
  }
  openPrint('<html><head><meta charset="utf-8"><title>Receipt ' + esc(r.receipt_no) + '</title><style>' + PRINT_CSS + '</style></head><body>' +
    block('Member copy') + '<div style="border-top:1px dashed #666;margin:14px 0"></div>' + block('Office copy') + '</body></html>');
}
