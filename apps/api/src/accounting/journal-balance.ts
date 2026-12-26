// تعریف محلی برای جلوگیری از خطای ایمپورت از shared-types
export interface LedgerLine {
  accountId: string;
  debit: number;
  credit: number;
  description?: string;
}

// اینجا می‌توانید توابع مربوط به محاسبه تراز دفتر کل را اضافه کنید
export function calculateBalance(lines: LedgerLine[]): { totalDebit: number; totalCredit: number; balance: number } {
  const totalDebit = lines.reduce((sum, line) => sum + line.debit, 0);
  const totalCredit = lines.reduce((sum, line) => sum + line.credit, 0);
  return {
    totalDebit,
    totalCredit,
    balance: totalDebit - totalCredit,
  };
}