/** Minimal member identity displayed on an FMB receipt. */
export interface FmbReceiptMember {
  name?: string | null;
  its_number?: string | number | null;
}

/** Receipt fields consumed by the FMB receipt-printing helper. */
export interface FmbReceiptRecord {
  receipt_no?: string | number | null;
  receipt_date?: string | null;
  mumin?: FmbReceiptMember | null;
  amount?: number | string | null;
  payment_mode?: string | null;
  reference_no?: string | null;
  bank_name?: string | null;
  narration?: string | null;
  received_by?: string | null;
  cancelled_at?: string | null;
}
