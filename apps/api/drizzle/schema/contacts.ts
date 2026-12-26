import { randomUUID } from 'node:crypto';
import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  varchar,
} from 'drizzle-orm/pg-core';
import { journalEntryLines } from './accounting';

/** نوع طرف حساب */
export const contactTypeEnum = pgEnum('contact_type', [
  'person', // حقیقی
  'company', // حقوقی
]);

// ───────────── طرف حساب‌ها ─────────────
export const contacts = pgTable(
  'contacts',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    type: contactTypeEnum('type').notNull().default('person'),
    name: varchar('name', { length: 255 }).notNull(),
    phone: varchar('phone', { length: 20 }),
    email: varchar('email', { length: 255 }),
    nationalId: varchar('national_id', { length: 20 }), // کد ملی / شناسه ملی
    economicCode: varchar('economic_code', { length: 20 }), // کد اقتصادی
    address: text('address'),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('contacts_tenant_name_idx').on(t.tenantId, t.name)],
);

// ───────────── معرف‌ها ─────────────
export const contactIntroducers = pgTable(
  'contact_introducers',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    // طرف حسابی که معرفی شده
    contactId: varchar('contact_id', { length: 36 })
      .notNull()
      .references(() => contacts.id, { onDelete: 'cascade' }),
    // معرف (خودش یک طرف حساب است)
    introducerId: varchar('introducer_id', { length: 36 })
      .notNull()
      .references(() => contacts.id, { onDelete: 'restrict' }),
    // درصد پورسانت (اختیاری)
    commissionRate: numeric('commission_rate', { precision: 5, scale: 2 }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique('contact_introducers_uq').on(t.tenantId, t.contactId, t.introducerId),
    check('contact_introducers_not_self_chk', sql`${t.contactId} <> ${t.introducerId}`),
    check('contact_introducers_rate_chk', sql`${t.commissionRate} BETWEEN 0 AND 100`),
    index('contact_introducers_introducer_idx').on(t.introducerId),
  ],
);

// ───────────── روابط ─────────────
export const contactsRelations = relations(contacts, ({ many }) => ({
  // معرف‌های این طرف حساب
  introducers: many(contactIntroducers, { relationName: 'introducedContact' }),
  // کسانی که این طرف حساب معرفی کرده
  introductions: many(contactIntroducers, { relationName: 'introducer' }),
  journalLines: many(journalEntryLines),
}));

export const contactIntroducersRelations = relations(contactIntroducers, ({ one }) => ({
  contact: one(contacts, {
    fields: [contactIntroducers.contactId],
    references: [contacts.id],
    relationName: 'introducedContact',
  }),
  introducer: one(contacts, {
    fields: [contactIntroducers.introducerId],
    references: [contacts.id],
    relationName: 'introducer',
  }),
}));
