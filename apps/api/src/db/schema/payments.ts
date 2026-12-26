import { pgTable, uuid, varchar, timestamp, numeric, index, pgEnum, text } from 'drizzle-orm/pg-core';
import { tenants } from './tenancy';
import { accounts } from './accounting';
import { customers } from './commercial';
import { suppliers } from './commercial';
import { invoices } from './commercial';

// --- ENUM ها ---
export const paymentTypeEnum = pgEnum('payment_type', ['RECEIPT', 'PAYMENT']); // دریافت از مشتری / پرداخت به تامین‌کننده
export const paymentMethodEnum = pgEnum('payment_method', ['CASH', 'BANK', 'CHEQUE', 'CARD', 'OTHER']);
export const paymentStatusEnum = pgEnum('payment_status', ['DRAFT', 'POSTED', 'CANCELLED']);

// --- جدول پرداخت‌ها/دریافت‌ها ---
export const payments = pgTable('payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  paymentNumber: varchar('payment_number', { length: 50 }).notNull(),
  type: paymentTypeEnum('type').notNull(), // RECEIPT یا PAYMENT
  customerId: uuid('customer_id').references(() => customers.id), // برای دریافت از مشتری
  supplierId: uuid('supplier_id').references(() => suppliers.id), // برای پرداخت به تامین‌کننده
  invoiceId: uuid('invoice_id').references(() => invoices.id), // اتصال به فاکتور (اختیاری)
  paymentDate: timestamp('payment_date').notNull(),
  amount: numeric('amount', { precision: 15, scale: 4 }).notNull(),
  method: paymentMethodEnum('method').notNull(), // نقد، بانک، چک، کارت
  reference: varchar('reference', { length: 255 }), // شماره چک، شماره تراکنش بانکی
  bankAccount: varchar('bank_account', { length: 100 }), // حساب بانکی
  description: text('description'),
  accountId: uuid('account_id').references(() => accounts.id), // حساب بانکی/صندوق
  journalEntryId: uuid('journal_entry_id'), // اتصال به سند حسابداری
  status: paymentStatusEnum('status').default('DRAFT').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('payments_tenant_number_idx').on(t.tenantId, t.paymentNumber),
  index('payments_tenant_date_idx').on(t.tenantId, t.paymentDate),
  index('payments_tenant_customer_idx').on(t.tenantId, t.customerId),
  index('payments_tenant_supplier_idx').on(t.tenantId, t.supplierId),
]);