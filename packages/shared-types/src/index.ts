export type TrackingMode = 'NONE' | 'LOT' | 'SERIAL';
export type TrackingType = 'LOT' | 'SERIAL';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface User {
  id: string;
  tenantId: string;
  email: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Attribute {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface AttributeValue {
  id: string;
  tenantId: string;
  attributeId: string;
  value: string;
  code: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Product {
  id: string;
  tenantId: string;
  name: string;
  sku: string;
  description?: string;
  trackingMode: TrackingMode;
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariant {
  id: string;
  tenantId: string;
  productId: string;
  sku: string;
  price: string;
  cost: string;
  trackingMode: TrackingMode;
  attributesSnapshot: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

export interface Warehouse {
  id: string;
  tenantId: string;
  name: string;
  code: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockMove {
  id: string;
  tenantId: string;
  warehouseId: string;
  variantId: string;
  quantity: string;
  reference: string;
  status: 'DRAFT' | 'DONE' | 'CANCELLED';
  createdAt: Date;
  updatedAt: Date;
}

export interface LotOrSerial {
  id: string;
  tenantId: string;
  variantId: string;
  trackingType: TrackingType;
  code: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockMoveLot {
  id: string;
  tenantId: string;
  stockMoveId: string;
  lotOrSerialId: string;
  quantity: string;
  createdAt: Date;
}

export interface Currency {
  code: string;
  name: string;
  symbol: string;
  createdAt: Date;
}

export interface Account {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  currencyCode: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface JournalEntry {
  id: string;
  tenantId: string;
  reference: string;
  description?: string;
  status: 'DRAFT' | 'POSTED' | 'VOID';
  postedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface JournalLine {
  id: string;
  tenantId: string;
  journalEntryId: string;
  accountId: string;
  debit: string;
  credit: string;
  createdAt: Date;
}

export interface IdempotencyKey {
  id: string;
  tenantId: string;
  key: string;
  path: string;
  responseBody?: Record<string, any>;
  statusCode?: number;
  createdAt: Date;
}
