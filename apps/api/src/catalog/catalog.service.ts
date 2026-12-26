import { Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { DatabaseService } from '../db/database.service';
import { productVariants, products } from '../db/schema';
import { TenantContext } from '../tenancy/tenant-context';

// تعریف محلی SkuMatrix
interface SkuMatrix {
  productId: string;
  productCode: string;
  attributeCodes: string[];
  variants: Array<{
    variantId: string;
    sku: string;
    trackingMode: string;
    attributes: any;
  }>;
}

@Injectable()
export class CatalogService {
  constructor(
    private readonly database: DatabaseService,
  ) {}

  async getSkuMatrix(productId: string): Promise<SkuMatrix | null> {
    // استفاده از متد static
    const tenantId = TenantContext.requireTenantId();
    
    const product = await this.database.db.query.products.findFirst({
      where: and(eq(products.id, productId), eq(products.tenantId, tenantId)),
    });
    
    if (!product) {
      return null;
    }

    const variants = await this.database.db.query.productVariants.findMany({
      where: and(eq(productVariants.productId, productId), eq(productVariants.tenantId, tenantId)),
    });

    // استخراج attribute codes از attributesSnapshot
    const attributeCodes = [
      ...new Set(
        variants.flatMap((variant) => 
          variant.attributesSnapshot ? Object.keys(variant.attributesSnapshot as Record<string, any>) : []
        )
      ),
    ];

    return {
      productId: product.id,
      productCode: product.sku, // در schema ما sku داریم، نه code
      attributeCodes,
      variants: variants.map((variant) => ({
        variantId: variant.id,
        sku: variant.sku,
        trackingMode: variant.trackingMode,
        attributes: variant.attributesSnapshot, // استفاده از نام صحیح فیلد
      })),
    };
  }
}