import {
  pgTable,
  uuid,
  varchar,
  timestamp,
  numeric,
  text,
  jsonb,
  index,
  pgEnum,
  boolean,
  unique,
} from 'drizzle-orm/pg-core';
import { tenants } from './tenancy';

export const trackingModeEnum = pgEnum('tracking_mode', ['NONE', 'LOT', 'SERIAL']);
export const productTypeEnum = pgEnum('product_type', ['GOOD', 'SERVICE']);

export const itemCategories = pgTable(
  'item_categories',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    parentId: uuid('parent_id'),
    code: varchar('code', { length: 50 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [unique('item_categories_tenant_code_unq').on(t.tenantId, t.code)],
);

export const brands = pgTable(
  'brands',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    code: varchar('code', { length: 50 }).notNull(),
    name: varchar('name', { length: 100 }).notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [unique('brands_tenant_code_unq').on(t.tenantId, t.code)],
);

export const attributes = pgTable(
  'attributes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    code: varchar('code', { length: 100 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('attributes_tenant_code_idx').on(t.tenantId, t.code)],
);

export const attributeValues = pgTable(
  'attribute_values',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    attributeId: uuid('attribute_id')
      .notNull()
      .references(() => attributes.id, { onDelete: 'cascade' }),
    value: varchar('value', { length: 255 }).notNull(),
    code: varchar('code', { length: 100 }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('attr_vals_tenant_attr_idx').on(t.tenantId, t.attributeId)],
);

export const products = pgTable(
  'products',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 255 }).notNull(),
    sku: varchar('sku', { length: 100 }).notNull(),
    productType: productTypeEnum('product_type').default('GOOD').notNull(),
    categoryId: uuid('category_id').references(() => itemCategories.id, {
      onDelete: 'set null',
    }),
    brandId: uuid('brand_id').references(() => brands.id, {
      onDelete: 'set null',
    }),
    isActive: boolean('is_active').default(true).notNull(),
    description: text('description'),
    trackingMode: trackingModeEnum('tracking_mode').default('NONE').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [index('products_tenant_sku_idx').on(t.tenantId, t.sku)],
);

export const productAttributes = pgTable(
  'product_attributes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    attributeId: uuid('attribute_id')
      .notNull()
      .references(() => attributes.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('prod_attrs_tenant_prod_idx').on(t.tenantId, t.productId)],
);

export const productVariants = pgTable(
  'product_variants',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id, { onDelete: 'cascade' }),
    sku: varchar('sku', { length: 100 }).notNull(),
    price: numeric('price', { precision: 12, scale: 4 }).default('0').notNull(),
    cost: numeric('cost', { precision: 12, scale: 4 }).default('0').notNull(),
    trackingMode: trackingModeEnum('tracking_mode').default('NONE').notNull(),
    attributesSnapshot: jsonb('attributes_snapshot').default({}).notNull(),
    barcode: varchar('barcode', { length: 100 }),
    minStock: numeric('min_stock', { precision: 15, scale: 4 }).default('0').notNull(),
    maxStock: numeric('max_stock', { precision: 15, scale: 4 }).default('0').notNull(),
    isActive: boolean('is_active').default(true).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (t) => [
    index('product_variants_tenant_sku_idx').on(t.tenantId, t.sku),
    index('product_variants_snapshot_gin_idx').using('gin', t.attributesSnapshot),
  ],
);

export const productVariantUnits = pgTable(
  'product_variant_units',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 50 }).notNull(),
    isDefault: boolean('is_default').default(false).notNull(),
    conversionFactor: numeric('conversion_factor', {
      precision: 15,
      scale: 4,
    })
      .default('1')
      .notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [
    unique('product_variant_units_variant_name_unq').on(t.variantId, t.name),
    index('product_variant_units_tenant_variant_idx').on(t.tenantId, t.variantId),
  ],
);

export const variantAttributeValues = pgTable(
  'variant_attribute_values',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    tenantId: uuid('tenant_id')
      .notNull()
      .references(() => tenants.id, { onDelete: 'cascade' }),
    variantId: uuid('variant_id')
      .notNull()
      .references(() => productVariants.id, { onDelete: 'cascade' }),
    attributeValueId: uuid('attribute_value_id')
      .notNull()
      .references(() => attributeValues.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (t) => [index('var_attr_vals_tenant_var_idx').on(t.tenantId, t.variantId)],
);