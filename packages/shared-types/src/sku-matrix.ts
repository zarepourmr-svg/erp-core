export type TrackingMode = 'NONE' | 'LOT' | 'SERIAL';

/** One sellable coordinate in a product's attribute matrix. */
export interface SkuMatrixVariant {
  variantId: string;
  sku: string;
  trackingMode: TrackingMode;
  /**
   * Attribute code to selected value.
   * Persisted on the variant as attributes_snapshot.
   */
  attributes: Record<string, string>;
}

/** Sellable SKUs generated from a product and its attribute axes. */
export interface SkuMatrix {
  productId: string;
  productCode: string;
  /** Attribute codes that define the matrix axes. */
  attributeCodes: string[];
  variants: SkuMatrixVariant[];
}
