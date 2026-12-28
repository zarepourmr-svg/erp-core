CREATE TYPE "public"."product_type" AS ENUM('GOOD', 'SERVICE');--> statement-breakpoint
CREATE TABLE "product_variant_units" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "tenant_id" uuid NOT NULL,
        "variant_id" uuid NOT NULL,
        "name" varchar(50) NOT NULL,
        "is_default" boolean DEFAULT false NOT NULL,
        "conversion_factor" numeric(15, 4) DEFAULT '1' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "product_variant_units_variant_name_unq" UNIQUE("variant_id","name")
);
--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "barcode" varchar(100);--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "min_stock" numeric(15, 4) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "max_stock" numeric(15, 4) DEFAULT '0' NOT NULL;--> statement-breakpoint
ALTER TABLE "product_variants" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "product_type" "product_type" DEFAULT 'GOOD' NOT NULL;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "category_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "brand_id" uuid;--> statement-breakpoint
ALTER TABLE "products" ADD COLUMN "is_active" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "stock_moves" ADD COLUMN "variant_id" uuid;--> statement-breakpoint
ALTER TABLE "product_variant_units" ADD CONSTRAINT "product_variant_units_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_variant_units" ADD CONSTRAINT "product_variant_units_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "product_variant_units_tenant_variant_idx" ON "product_variant_units" USING btree ("tenant_id","variant_id");--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_category_id_item_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."item_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "products" ADD CONSTRAINT "products_brand_id_brands_id_fk" FOREIGN KEY ("brand_id") REFERENCES "public"."brands"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "stock_moves" ADD CONSTRAINT "stock_moves_variant_id_product_variants_id_fk" FOREIGN KEY ("variant_id") REFERENCES "public"."product_variants"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "stock_moves_tenant_warehouse_variant_idx" ON "stock_moves" USING btree ("tenant_id","warehouse_id","variant_id");--> statement-breakpoint
INSERT INTO "products" (
        "id", "tenant_id", "name", "sku", "product_type",
        "category_id", "brand_id", "is_active", "description",
        "tracking_mode", "created_at", "updated_at"
)
SELECT
        i."id", i."tenant_id", i."name", i."code",
        i."type"::text::"public"."product_type",
        i."category_id", i."brand_id", i."is_active", i."description",
        i."tracking_type"::text::"public"."tracking_mode",
        i."created_at", i."updated_at"
FROM "items" AS i
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "product_variants" (
        "id", "tenant_id", "product_id", "sku",
        "tracking_mode", "barcode", "min_stock", "max_stock",
        "is_active", "created_at", "updated_at"
)
SELECT
        i."id", i."tenant_id", i."id", i."code",
        i."tracking_type"::text::"public"."tracking_mode",
        i."barcode", i."min_stock", i."max_stock",
        i."is_active", i."created_at", i."updated_at"
FROM "items" AS i
ON CONFLICT ("id") DO NOTHING;
--> statement-breakpoint
INSERT INTO "product_variant_units" (
        "id", "tenant_id", "variant_id", "name",
        "is_default", "conversion_factor", "created_at"
)
SELECT
        u."id", i."tenant_id", i."id", u."name",
        u."is_default", u."conversion_factor", u."created_at"
FROM "item_units" AS u
JOIN "items" AS i ON i."id" = u."item_id"
ON CONFLICT DO NOTHING;
--> statement-breakpoint
UPDATE "stock_moves" AS sm
SET "variant_id" = i."id"
FROM "items" AS i
WHERE sm."item_id" = i."id"
  AND sm."variant_id" IS NULL;