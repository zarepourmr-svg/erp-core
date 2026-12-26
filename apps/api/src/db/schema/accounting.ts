import { pgTable, uuid, varchar, timestamp, numeric, index, pgEnum, unique, boolean } from 'drizzle-orm/pg-core';
import { tenants } from './tenancy';

export const accountTypeEnum = pgEnum('account_type', ['ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE']);
export const accountLevelEnum = pgEnum('account_level', ['GROUP', 'GENERAL', 'SUBSIDIARY', 'DETAIL']);
export const journalStatusEnum = pgEnum('journal_status', ['DRAFT', 'POSTED', 'VOID']);
export const detailTypeEnum = pgEnum('detail_type', ['PERSON_REAL', 'PERSON_LEGAL', 'PROJECT', 'COST_CENTER', 'OTHER']);

export const currencies = pgTable('currencies', {
  code: varchar('code', { length: 3 }).primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  symbol: varchar('symbol', { length: 10 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const accounts = pgTable('accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  type: accountTypeEnum('type').notNull(),
  level: accountLevelEnum('level').notNull(),
  parentId: uuid('parent_id').references((): any => accounts.id, { onDelete: 'set null' }),
  currencyCode: varchar('currency_code', { length: 3 }).notNull().references(() => currencies.code),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  unique('accounts_tenant_code_unq').on(t.tenantId, t.code),
  index('accounts_tenant_idx').on(t.tenantId),
]);

export const detailAccounts = pgTable('detail_accounts', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 20 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  type: detailTypeEnum('type').notNull(),
  nationalCode: varchar('national_code', { length: 20 }),
  phone: varchar('phone', { length: 20 }),
  address: varchar('address', { length: 500 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  unique('detail_accounts_tenant_code_unq').on(t.tenantId, t.code),
  index('detail_accounts_tenant_idx').on(t.tenantId),
]);

export const accountDetailMapping = pgTable('account_detail_mapping', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  accountId: uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  detailAccountId: uuid('detail_account_id').notNull().references(() => detailAccounts.id, { onDelete: 'cascade' }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  unique('mapping_account_detail_unq').on(t.accountId, t.detailAccountId),
  index('mapping_account_idx').on(t.accountId),
  index('mapping_detail_idx').on(t.detailAccountId),
]);

export const journalEntries = pgTable('journal_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  reference: varchar('reference', { length: 255 }).notNull(),
  description: varchar('description', { length: 500 }),
  status: journalStatusEnum('status').default('DRAFT').notNull(),
  postedAt: timestamp('posted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('journal_entries_tenant_ref_idx').on(t.tenantId, t.reference),
]);

export const journalLines = pgTable('journal_lines', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  journalEntryId: uuid('journal_entry_id').notNull().references(() => journalEntries.id, { onDelete: 'cascade' }),
  accountId: uuid('account_id').notNull().references(() => accounts.id, { onDelete: 'cascade' }),
  detailAccountId: uuid('detail_account_id').references(() => detailAccounts.id, { onDelete: 'set null' }),
  debit: numeric('debit', { precision: 12, scale: 4 }).default('0').notNull(),
  credit: numeric('credit', { precision: 12, scale: 4 }).default('0').notNull(),
  description: varchar('description', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  index('journal_lines_tenant_entry_idx').on(t.tenantId, t.journalEntryId),
]);