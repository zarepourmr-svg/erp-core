const dotenv = require('dotenv');
const postgres = require('postgres');
const path = require('path');

// خواندن تنظیمات دیتابیس از فایل .env
const envPath = path.resolve(__dirname, 'apps/api/.env');
dotenv.config({ path: envPath });

async function updateSchema() {
  const dbUrl = process.env.DATABASE_URL;
  console.log('🔌 در حال اتصال به دیتابیس...');
  console.log('   ', dbUrl);
  
  const sql = postgres(dbUrl);
  const tenantId = '550e8400-e29b-41d4-a716-446655440000';

  try {
    console.log('\n⏳ شروع آپدیت ساختار دیتابیس...\n');

    // استفاده از تراکنش برای اطمینان از یکپارچگی
    await sql.begin(async (tx) => {
      
      // ۱. ساخت جدول دسته‌بندی‌ها
      console.log('📁 ساخت جدول item_categories...');
      await tx`
        CREATE TABLE IF NOT EXISTS item_categories (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL,
          parent_id UUID REFERENCES item_categories(id) ON DELETE SET NULL,
          code VARCHAR(50) NOT NULL,
          name VARCHAR(100) NOT NULL,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW(),
          UNIQUE(tenant_id, code)
        )
      `;

      // ۲. ساخت جدول برندها
      console.log('🏷️  ساخت جدول brands...');
      await tx`
        CREATE TABLE IF NOT EXISTS brands (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          tenant_id UUID NOT NULL,
          code VARCHAR(50) NOT NULL,
          name VARCHAR(100) NOT NULL,
          is_active BOOLEAN DEFAULT true,
          created_at TIMESTAMP DEFAULT NOW(),
          updated_at TIMESTAMP DEFAULT NOW(),
          UNIQUE(tenant_id, code)
        )
      `;

      // ۳. ساخت جدول واحدهای کالا
      console.log('📏 ساخت جدول item_units...');
      await tx`
        CREATE TABLE IF NOT EXISTS item_units (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
          item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE,
          name VARCHAR(50) NOT NULL,
          is_default BOOLEAN DEFAULT false,
          conversion_factor NUMERIC(15,4) DEFAULT 1,
          created_at TIMESTAMP DEFAULT NOW(),
          UNIQUE(item_id, name)
        )
      `;

      // ۴. آپدیت جدول items (اضافه کردن فیلدهای جدید)
      console.log('🔄 آپدیت جدول items...');
      
      // اضافه کردن فیلد category_id
      await tx`
        ALTER TABLE items 
        ADD COLUMN IF NOT EXISTS category_id UUID REFERENCES item_categories(id) ON DELETE SET NULL
      `;
      
      // اضافه کردن فیلد brand_id
      await tx`
        ALTER TABLE items 
        ADD COLUMN IF NOT EXISTS brand_id UUID REFERENCES brands(id) ON DELETE SET NULL
      `;
      
      // اضافه کردن فیلد barcode
      await tx`
        ALTER TABLE items 
        ADD COLUMN IF NOT EXISTS barcode VARCHAR(100)
      `;
      
      // اضافه کردن فیلد min_stock
      await tx`
        ALTER TABLE items 
        ADD COLUMN IF NOT EXISTS min_stock NUMERIC(15,4) DEFAULT 0
      `;
      
      // اضافه کردن فیلد max_stock
      await tx`
        ALTER TABLE items 
        ADD COLUMN IF NOT EXISTS max_stock NUMERIC(15,4) DEFAULT 0
      `;
      
      // اضافه کردن فیلد description
      await tx`
        ALTER TABLE items 
        ADD COLUMN IF NOT EXISTS description TEXT
      `;

      // ۵. درج داده‌های نمونه برای دسته‌بندی‌ها
      console.log('📦 درج داده‌های نمونه برای دسته‌بندی‌ها...');
      await tx`
        INSERT INTO item_categories (tenant_id, code, name) 
        VALUES 
          (${tenantId}, 'CAT-ELEC', 'الکترونیک'),
          (${tenantId}, 'CAT-STAT', 'لوازم‌التحریر'),
          (${tenantId}, 'CAT-SERV', 'خدمات')
        ON CONFLICT (tenant_id, code) DO NOTHING
      `;

      // ۶. درج داده‌های نمونه برای برندها
      console.log('🏷️  درج داده‌های نمونه برای برندها...');
      await tx`
        INSERT INTO brands (tenant_id, code, name) 
        VALUES 
          (${tenantId}, 'BR-ASUS', 'ایسوس'),
          (${tenantId}, 'BR-LENOVO', 'لنوو'),
          (${tenantId}, 'BR-HP', 'اچ‌پی')
        ON CONFLICT (tenant_id, code) DO NOTHING
      `;

      // ۷. دریافت IDهای دسته‌بندی و برند برای آپدیت کالاها
      const categories = await tx`
        SELECT id, code FROM item_categories WHERE tenant_id = ${tenantId}
      `;
      const brands = await tx`
        SELECT id, code FROM brands WHERE tenant_id = ${tenantId}
      `;

      const catElecId = categories.find(c => c.code === 'CAT-ELEC')?.id;
      const catStatId = categories.find(c => c.code === 'CAT-STAT')?.id;
      const brandAsusId = brands.find(b => b.code === 'BR-ASUS')?.id;
      const brandLenovoId = brands.find(b => b.code === 'BR-LENOVO')?.id;

      // ۸. آپدیت کالاهای موجود با دسته‌بندی و برند
      console.log('🔄 آپدیت کالاهای موجود...');
      
      if (catElecId && brandAsusId) {
        await tx`
          UPDATE items 
          SET category_id = ${catElecId}, 
              brand_id = ${brandAsusId},
              barcode = '6260001234567',
              min_stock = 5,
              max_stock = 100,
              description = 'لپ‌تاپ حرفه‌ای ایسوس مدل X550'
          WHERE code = 'ITM-001' AND tenant_id = ${tenantId}
        `;
      }

      if (catStatId) {
        await tx`
          UPDATE items 
          SET category_id = ${catStatId},
              barcode = '6260009876543',
              min_stock = 10,
              max_stock = 500,
              description = 'کاغذ A4 بسته 500 برگ'
          WHERE code = 'ITM-002' AND tenant_id = ${tenantId}
        `;
      }

      // ۹. درج واحدهای نمونه برای کالاها
      console.log('📏 درج واحدهای نمونه برای کالاها...');
      
      const items = await tx`SELECT id, code FROM items WHERE tenant_id = ${tenantId}`;
      
      for (const item of items) {
        if (item.code === 'ITM-001') {
          // لپ‌تاپ: واحد پیش‌فرض "عدد"
          await tx`
            INSERT INTO item_units (item_id, name, is_default, conversion_factor)
            VALUES (${item.id}, 'عدد', true, 1)
            ON CONFLICT (item_id, name) DO NOTHING
          `;
        } else if (item.code === 'ITM-002') {
          // کاغذ: واحد پیش‌فرض "بسته"، واحد ثانویه "کارتن"
          await tx`
            INSERT INTO item_units (item_id, name, is_default, conversion_factor)
            VALUES 
              (${item.id}, 'بسته', true, 1),
              (${item.id}, 'کارتن', false, 10)
            ON CONFLICT (item_id, name) DO NOTHING
          `;
        }
      }

      // ۱۰. حذف فیلد unit قدیمی از جدول items (بعد از انتقال داده‌ها)
      console.log('🗑️  حذف فیلد unit قدیمی از جدول items...');
      await tx`
        ALTER TABLE items 
        DROP COLUMN IF EXISTS unit
      `;

      console.log('\n✅ ساختار دیتابیس با موفقیت آپدیت شد!\n');
    });

    // ۱۱. نمایش نتایج نهایی
    console.log('📊 نتایج نهایی:');
    
    const categories = await sql`SELECT code, name FROM item_categories WHERE tenant_id = ${tenantId}`;
    console.log('\n📁 دسته‌بندی‌ها:');
    console.table(categories);

    const brands = await sql`SELECT code, name FROM brands WHERE tenant_id = ${tenantId}`;
    console.log('\n🏷️  برندها:');
    console.table(brands);

    const items = await sql`
      SELECT i.code, i.name, i.barcode, c.name as category, b.name as brand
      FROM items i
      LEFT JOIN item_categories c ON i.category_id = c.id
      LEFT JOIN brands b ON i.brand_id = b.id
      WHERE i.tenant_id = ${tenantId}
    `;
    console.log('\n📦 کالاها (با دسته‌بندی و برند):');
    console.table(items);

    const units = await sql`
      SELECT i.code as item_code, iu.name as unit_name, iu.is_default, iu.conversion_factor
      FROM item_units iu
      JOIN items i ON iu.item_id = i.id
      WHERE i.tenant_id = ${tenantId}
      ORDER BY i.code, iu.is_default DESC
    `;
    console.log('\n📏 واحدهای کالاها:');
    console.table(units);

  } catch (err) {
    console.error('\n❌ خطا در آپدیت ساختار:', err.message);
    console.error('جزئیات:', err);
  } finally {
    await sql.end();
  }
}

updateSchema();