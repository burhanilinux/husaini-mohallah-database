const MODES: Record<string, string> = {
  cash: "Cash",
  cheque: "Cheque",
  online_transfer: "Online transfer",
  upi: "UPI",
  card: "Card",
};

export const MODE_LIST: string[] = ["cash", "cheque", "online_transfer", "upi", "card"];

export function modeLabel(mode: string): string {
  return MODES[mode] || mode;
}

export function money(value: unknown): string {
  return Number(value || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  });
}

const ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
];

const TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
];

function below100(value: number): string {
  return value < 20
    ? ONES[value]
    : TENS[Math.floor(value / 10)] + (value % 10 ? " " + ONES[value % 10] : "");
}

function below1000(value: number): string {
  const hundreds = Math.floor(value / 100);
  const remainder = value % 100;
  let result = "";

  if (hundreds) result = ONES[hundreds] + " Hundred";
  if (remainder) result += (result ? " " : "") + below100(remainder);
  return result;
}

export function amountWords(amount: unknown): string {
  const total = Math.round((Number(amount) || 0) * 100);
  let rupees = Math.floor(total / 100);
  const paise = total % 100;
  const parts: string[] = [];

  const crore = Math.floor(rupees / 10000000);
  rupees %= 10000000;
  const lakh = Math.floor(rupees / 100000);
  rupees %= 100000;
  const thousand = Math.floor(rupees / 1000);
  rupees %= 1000;

  if (crore) parts.push(below1000(crore) + " Crore");
  if (lakh) parts.push(below100(lakh) + " Lakh");
  if (thousand) parts.push(below100(thousand) + " Thousand");
  if (rupees) parts.push(below1000(rupees));

  const words = parts.length ? parts.join(" ") : "Zero";
  let result = words + " Rupees";
  if (paise) result += " and " + below100(paise) + " Paise";
  return result + " Only";
}

export interface FmbReceiptLabelInput {
  receipt_type?: string | null;
  year?: { label?: string | number | null } | null;
}

export function typeLabel(receipt: FmbReceiptLabelInput): string {
  if (receipt.receipt_type === "takhmeen") {
    return "FMB Takhmeen " + (receipt.year && receipt.year.label ? receipt.year.label : "");
  }
  return receipt.receipt_type === "niyaz" ? "Niyaz" : "Voluntary contribution";
}

/** Stylesheet shared by FMB receipt and Takhmeen print documents. */
export const FMB_PRINT_CSS: string =
  'body{font-family:Arial,sans-serif;font-size:12px;margin:16px;color:#000}' +
  'table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #444;padding:4px 6px;text-align:left}' +
  'th{background:#eee}.r{text-align:right}.rc{position:relative;border:2px solid #000;padding:12px;margin:10px 0}' +
  '.hd{text-align:center;font-size:15px;margin-bottom:6px}.cp{font-size:11px;color:#555}.sg{margin-top:26px;display:flex;justify-content:space-between}' +
  '.cx{position:absolute;top:40%;left:25%;font-size:48px;color:rgba(200,0,0,.35);transform:rotate(-15deg);font-weight:bold}';
