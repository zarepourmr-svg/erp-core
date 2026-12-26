export type TrackingType = 'LOT' | 'SERIAL';

/** Quantity applied to one lot or serial by an append-only stock move. */
export interface StockMoveAllocation {
  lotOrSerialId: string;
  trackingType: TrackingType;
  /**
   * Signed quantity. SERIAL allocations must be "1" or "-1".
   * Positive receives, negative issues.
   */
  delta: string;
}

/** Append-only inventory ledger line. Quantity is a signed delta, never a balance. */
export interface StockMove {
  id: string;
  tenantId: string;
  warehouseId: string;
  variantId: string;
  /** Signed quantity. Positive receives stock, negative issues it. */
  quantityDelta: string;
  occurredAt: string;
  sourceType?: string;
  sourceId?: string;
  allocations?: StockMoveAllocation[];
}
