import { randomUUID } from 'node:crypto';
import { index, jsonb, pgEnum, pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';

/** نوع عملیات */
export const auditActionEnum = pgEnum('audit_action', ['CREATE', 'UPDATE', 'DELETE']);

// ───────────── لاگ تغییرات ─────────────
// عمداً کلید خارجی و relations ندارد تا لاگ پس از حذف رکورد اصلی باقی بماند
export const auditLogs = pgTable(
  'audit_logs',
  {
    id: varchar('id', { length: 36 }).primaryKey().$defaultFn(() => randomUUID()),
    tenantId: varchar('tenant_id', { length: 36 }).notNull(),
    userId: varchar('user_id', { length: 36 }),
    action: auditActionEnum('action').notNull(),
    tableName: varchar('table_name', { length: 100 }).notNull(),
    recordId: varchar('record_id', { length: 36 }).notNull(),
    oldValues: jsonb('old_values').$type<Record<string, unknown>>(), // در CREATE خالی است
    newValues: jsonb('new_values').$type<Record<string, unknown>>(), // در DELETE خالی است
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index('audit_logs_record_idx').on(t.tenantId, t.tableName, t.recordId),
    index('audit_logs_tenant_date_idx').on(t.tenantId, t.createdAt),
  ],
);
