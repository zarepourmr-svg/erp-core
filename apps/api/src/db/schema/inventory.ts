import { pgTable, uuid, varchar, timestamp, numeric, index, pgEnum, unique, boolean, text } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { tenants } from './tenancy';

export const itemTypeEnum = pgEnum('item_type', ['GOOD', 'SERVICE']);
export const stockMoveTypeEnum = pgEnum('stock_move_type', ['IN', 'OUT', 'TRANSFER', 'ADJUSTMENT']);
export const stockMoveStatusEnum = pgEnum('stock_move_status', ['DRAFT', 'DONE', 'CANCELLED']);
export const trackingTypeEnum = pgEnum('tracking_type', ['NONE', 'LOT', 'SERIAL']);

export const warehouses = pgTable('warehouses', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  address: varchar('address', { length: 500 }),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  unique('warehouses_tenant_code_unq').on(t.tenantId, t.code),
  index('warehouses_tenant_idx').on(t.tenantId),
]);

// --- جداول جدید ---

export const itemCategories = pgTable('item_categories', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  parentId: uuid('parent_id'),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  unique('item_categories_tenant_code_unq').on(t.tenantId, t.code),
]);

export const brands = pgTable('brands', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  unique('brands_tenant_code_unq').on(t.tenantId, t.code),
]);

export const items = pgTable('items', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  type: itemTypeEnum('type').notNull(),
  
  // فیلدهای جدید (جایگزین unit قدیمی)
  categoryId: uuid('category_id').references(() => itemCategories.id, { onDelete: 'set null' }),
  brandId: uuid('brand_id').references(() => brands.id, { onDelete: 'set null' }),
  barcode: varchar('barcode', { length: 100 }),
  minStock: numeric('min_stock', { precision: 15, scale: 4 }).default('0'),
  maxStock: numeric('max_stock', { precision: 15, scale: 4 }).default('0'),
  description: text('description'),
  
  trackingType: trackingTypeEnum('tracking_type').default('NONE').notNull(),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  unique('items_tenant_code_unq').on(t.tenantId, t.code),
  index('items_tenant_idx').on(t.tenantId),
]);

export const itemUnits = pgTable('item_units', {
  id: uuid('id').defaultRandom().primaryKey(),
  itemId: uuid('item_id').notNull().references(() => items.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 50 }).notNull(),
  isDefault: boolean('is_default').default(false).notNull(),
  conversionFactor: numeric('conversion_factor', { precision: 15, scale: 4 }).default('1'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (t) => [
  unique('item_units_item_name_unq').on(t.itemId, t.name),
]);

export const stockMoves = pgTable('stock_moves', {
  id: uuid('id').defaultRandom().primaryKey(),
  tenantId: uuid('tenant_id').notNull().references(() => tenants.id, { onDelete: 'cascade' }),
  warehouseId: uuid('warehouse_id').notNull().references(() => warehouses.id, { onDelete: 'cascade' }),
  itemId: uuid('item_id').notNull().references(() => items.id, { onDelete: 'cascade' }),
  moveType: stockMoveTypeEnum('move_type').notNull(),
  quantity: numeric('quantity', { precision: 12, scale: 4 }).notNull(),
  reference: varchar('reference', { length: 255 }).notNull(),
  description: varchar('description', { length: 500 }),
  status: stockMoveStatusEnum('status').default('DRAFT').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (t) => [
  index('stock_moves_tenant_warehouse_item_idx').on(t.tenantId, t.warehouseId, t.itemId),
]);

// --- روابط (Relations) برای Drizzle ---

export const itemsRelations = relations(items, ({ one, many }) => ({
  category: one(itemCategories, { fields: [items.categoryId], references: [itemCategories.id] }),
  brand: one(brands, { fields: [items.brandId], references: [brands.id] }),
  units: many(itemUnits),
}));

export const itemCategoriesRelations = relations(itemCategories, ({ one, many }) => ({
  parent: one(itemCategories, { fields: [itemCategories.parentId], references: [itemCategories.id] }),
  items: many(items),
}));

export const brandsRelations = relations(brands, ({ many }) => ({
  items: many(items),
}));

export const itemUnitsRelations = relations(itemUnits, ({ one }) => ({
  item: one(items, { fields: [itemUnits.itemId], references: [items.id] }),
}));