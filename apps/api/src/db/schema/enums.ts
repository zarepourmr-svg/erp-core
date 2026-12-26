import { pgEnum } from 'drizzle-orm/pg-core';

/** How a variant's on-hand quantity is identified. */
export const trackingModeEnum = pgEnum('tracking_mode', ['NONE', 'LOT', 'SERIAL']);

/** Kind of code stored in lots_or_serials. SERIAL codes are unique units. */
export const trackingTypeEnum = pgEnum('tracking_type', ['LOT', 'SERIAL']);

export const accountTypeEnum = pgEnum('account_type', [
  'ASSET',
  'LIABILITY',
  'EQUITY',
  'REVENUE',
  'EXPENSE',
]);
