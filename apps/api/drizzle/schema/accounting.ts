import { randomUUID } from 'node:crypto';
import { relations, sql } from 'drizzle-orm';
import {
  AnyPgColumn,
  boolean,
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';
import { contacts } from './contacts';

/** ماهیت حساب */
export const accountTypeEnum = pgEnum('account_type', [
  'asset', // دارایی
  'liability', // بدهی
  'equity', // حقوق صاحبان سهام
  'revenue', // درآمد
  'expense', // هزینه
]);

/** وضعیت دوره مالی */
export const fiscalPeriodStatusEnum = pgEnum('fiscal_period_status', ['open', 'closed']);

/** وضعیت سند حسابداری */
export const journalEntryStatusEnum = pgEnum('journal_entry_status', [
  'draft', // پیش‌نویس
  'posted', // ثبت قطعی
  'void', // ابطال‌شده
]);

// ───────────── سرفصل حساب‌ها (ساختار درختی) ─────────────
export const chartOfAccounts = pgTable(
  'chart_of_accounts',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    code: varchar('code', { length: 20 }).notNull(),
    name: varchar('name', { length: 255 }).notNull(),
    type: accountTypeEnum('type').notNull(),
    // حساب والد؛ برای حساب‌های ریشه خالی است
    parentId: varchar('parent_id', { length: 36 }).references(
      (): AnyPgColumn => chartOfAccounts.id,
      { onDelete: 'restrict' },
    ),
    // فقط حساب‌های قابل ثبت (معین/آخرین سطح) در سطر سند استفاده می‌شوند
    isPostable: boolean('is_postable').notNull().default(true),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    // کد حساب در سطح هر مستأجر یکتاست
    unique('coa_tenant_code_uq').on(t.tenantId, t.code),
    index('coa_parent_idx').on(t.parentId),
  ],
);

// ───────────── دوره‌های مالی ─────────────
export const fiscalPeriods = pgTable(
  'fiscal_periods',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    startDate: timestamp('start_date', { withTimezone: true }).notNull(),
    endDate: timestamp('end_date', { withTimezone: true }).notNull(),
    status: fiscalPeriodStatusEnum('status').notNull().default('open'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('fiscal_periods_tenant_name_uq').on(t.tenantId, t.name),
    check('fiscal_periods_dates_chk', sql`${t.endDate} > ${t.startDate}`),
  ],
);

// ───────────── سربرگ اسناد حسابداری ─────────────
export const journalEntries = pgTable(
  'journal_entries',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    entryNumber: integer('entry_number').notNull(),
    fiscalPeriodId: varchar('fiscal_period_id', { length: 36 })
      .notNull()
      .references(() => fiscalPeriods.id, { onDelete: 'restrict' }),
    entryDate: timestamp('entry_date', { withTimezone: true }).notNull(),
    description: text('description'),
    status: journalEntryStatusEnum('status').notNull().default('draft'),
    // ثبت‌کننده سند؛ فعلاً بدون کلید خارجی
    userId: varchar('user_id', { length: 36 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    // شماره سند در سطح هر مستأجر یکتاست
    unique('journal_entries_tenant_number_uq').on(t.tenantId, t.entryNumber),
    index('journal_entries_tenant_date_idx').on(t.tenantId, t.entryDate),
    index('journal_entries_period_idx').on(t.fiscalPeriodId),
  ],
);

// ───────────── سطرهای سند ─────────────
export const journalEntryLines = pgTable(
  'journal_entry_lines',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    journalEntryId: varchar('journal_entry_id', { length: 36 })
      .notNull()
      .references(() => journalEntries.id, { onDelete: 'cascade' }),
    accountId: varchar('account_id', { length: 36 })
      .notNull()
      .references(() => chartOfAccounts.id, { onDelete: 'restrict' }),
    // طرف حساب (برای گردش حساب اشخاص)
    contactId: varchar('contact_id', { length: 36 }).references(() => contacts.id, {
      onDelete: 'restrict',
    }),
    lineNumber: integer('line_number').notNull(),
    description: text('description'),
    // مبالغ به ریال
    debit: numeric('debit', { precision: 18, scale: 2 }).notNull().default('0'),
    credit: numeric('credit', { precision: 18, scale: 2 }).notNull().default('0'),
    // اطلاعات ارزی (اختیاری)
    currencyId: varchar('currency_id', { length: 36 }),
    exchangeRate: numeric('exchange_rate', { precision: 18, scale: 6 }),
    foreignAmount: numeric('foreign_amount', { precision: 18, scale: 2 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('journal_lines_entry_line_uq').on(t.journalEntryId, t.lineNumber),
    // هر سطر دقیقاً یا بدهکار است یا بستانکار
    check(
      'journal_lines_debit_credit_chk',
      sql`(${t.debit} > 0 AND ${t.credit} = 0) OR (${t.credit} > 0 AND ${t.debit} = 0)`,
    ),
    index('journal_lines_tenant_account_idx').on(t.tenantId, t.accountId),
    index('journal_lines_tenant_contact_idx').on(t.tenantId, t.contactId),
  ],
);

// ───────────── روابط ─────────────
export const chartOfAccountsRelations = relations(chartOfAccounts, ({ one, many }) => ({
  parent: one(chartOfAccounts, {
    fields: [chartOfAccounts.parentId],
    references: [chartOfAccounts.id],
    relationName: 'accountTree',
  }),
  children: many(chartOfAccounts, { relationName: 'accountTree' }),
  lines: many(journalEntryLines),
}));

export const fiscalPeriodsRelations = relations(fiscalPeriods, ({ many }) => ({
  journalEntries: many(journalEntries),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one, many }) => ({
  fiscalPeriod: one(fiscalPeriods, {
    fields: [journalEntries.fiscalPeriodId],
    references: [fiscalPeriods.id],
  }),
  lines: many(journalEntryLines),
}));

export const journalEntryLinesRelations = relations(journalEntryLines, ({ one }) => ({
  journalEntry: one(journalEntries, {
    fields: [journalEntryLines.journalEntryId],
    references: [journalEntries.id],
  }),
  account: one(chartOfAccounts, {
    fields: [journalEntryLines.accountId],
    references: [chartOfAccounts.id],
  }),
  contact: one(contacts, {
    fields: [journalEntryLines.contactId],
    references: [contacts.id],
  }),
}));
