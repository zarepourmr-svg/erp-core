import { pgTable, uuid, varchar, timestamp, jsonb, integer, index, unique } from 'drizzle-orm/pg-core';
import { tenants } from './tenancy';

export const idempotencyKeys = pgTable('idempotency_keys', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  key: varchar('key', { length: 255 }).notNull(),
  path: varchar('path', { length: 255 }).notNull(),
  responseBody: jsonb('response_body'),
  statusCode: integer('status_code'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  unique('idempotency_keys_tenant_key_unq').on(t.tenantId, t.key),
  index('idempotency_keys_tenant_idx').on(t.tenantId),
]);
