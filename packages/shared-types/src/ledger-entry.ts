/** One side of a double-entry journal line. Amounts are decimal strings. */
export interface LedgerLine {
  accountId: string;
  debit: string;
  credit: string;
}

/** A journal entry. The sum of line debits must equal the sum of line credits. */
export interface LedgerEntry {
  id: string;
  tenantId: string;
  /** ISO date (YYYY-MM-DD). */
  entryDate: string;
  memo?: string;
  lines: LedgerLine[];
}
