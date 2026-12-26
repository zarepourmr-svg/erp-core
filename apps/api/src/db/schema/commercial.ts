import { pgTable, uuid, varchar, timestamp, numeric, index, pgEnum, text, check } from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';
import { tenants } from './tenancy';
import { accounts } from './accounting';
import { products, productVariants } from './catalog';

// --- ENUM ها ---
export const invoiceTypeEnum = pgEnum('invoice_type', ['SALES', 'PURCHASE']);
export const invoiceStatusEnum = pgEnum('invoice_status', ['DRAFT', 'POSTED', 'PAID', 'CANCELLED']);

// --- جدول مشتریان ---
export const customers = pgTable('customers', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 100 }).notNull(),
  nationalId: varchar('national_id', { length: 20 }), // کد ملی یا شناسه ملی
  phone: varchar('phone', { length: 20 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  accountId: uuid('account_id').references(() => accounts.id), // حساب بدهکاری مشتری
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('customers_tenant_code_idx').on(t.tenantId, t.code),
]);

// --- جدول تامین‌کنندگان ---
export const suppliers = pgTable('suppliers', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  code: varchar('code', { length: 100 }).notNull(),
  nationalId: varchar('national_id', { length: 20 }),
  phone: varchar('phone', { length: 20 }),
  email: varchar('email', { length: 255 }),
  address: text('address'),
  accountId: uuid('account_id').references(() => accounts.id), // حساب بدهکاری تامین‌کننده
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('suppliers_tenant_code_idx').on(t.tenantId, t.code),
]);

// --- جدول فاکتورها ---
export const invoices = pgTable('invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull(),
  type: invoiceTypeEnum('type').notNull(), // SALES یا PURCHASE
  customerId: uuid('customer_id').references(() => customers.id), // برای فاکتور فروش
  supplierId: uuid('supplier_id').references(() => suppliers.id), // برای فاکتور خرید
  invoiceDate: timestamp('invoice_date').notNull(),
  dueDate: timestamp('due_date'), // سررسید پرداخت
  subtotal: numeric('subtotal', { precision: 15, scale: 4 }).default('0').notNull(),
  taxAmount: numeric('tax_amount', { precision: 15, scale: 4 }).default('0').notNull(),
  discountAmount: numeric('discount_amount', { precision: 15, scale: 4 }).default('0').notNull(),
  totalAmount: numeric('total_amount', { precision: 15, scale: 4 }).default('0').notNull(),
  status: invoiceStatusEnum('status').default('DRAFT').notNull(),
  description: text('description'),
  journalEntryId: uuid('journal_entry_id'), // اتصال به سند حسابداری (بعداً اضافه می‌کنیم)
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('invoices_tenant_number_idx').on(t.tenantId, t.invoiceNumber),
  index('invoices_tenant_date_idx').on(t.tenantId, t.invoiceDate),
]);

// --- جدول سطرهای فاکتور ---
export const invoiceLines = pgTable('invoice_lines', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  invoiceId: uuid('invoice_id').notNull().references(() => invoices.id, { onDelete: 'cascade' }),
  variantId: uuid('variant_id').references(() => productVariants.id), // اگر کالا واریانت دارد
  description: varchar('description', { length: 500 }).notNull(),
  quantity: numeric('quantity', { precision: 12, scale: 4 }).notNull(),
  unitPrice: numeric('unit_price', { precision: 15, scale: 4 }).notNull(),
  discountPercent: numeric('discount_percent', { precision: 5, scale: 2 }).default('0').notNull(),
  taxPercent: numeric('tax_percent', { precision: 5, scale: 2 }).default('9').notNull(), // 9% پیش‌فرض
  lineTotal: numeric('line_total', { precision: 15, scale: 4 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('invoice_lines_tenant_invoice_idx').on(t.tenantId, t.invoiceId),
]);