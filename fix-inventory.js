const postgres = require('postgres');

async function fixInventory() {
  const url = 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
  console.log('🔌 در حال اتصال به دیتابیس...');
  const sql = postgres(url);
  const tenantId = '550e8400-e29b-41d4-a716-446655440000';

  try {
    console.log('🔧 شروع آپدیت ماژول انبارداری...');
    
    // ۱. حذف جداول قدیمی
    await sql.unsafe('DROP TABLE IF EXISTS stock_moves CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS items CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS warehouses CASCADE');
    
    // ۲. حذف Enumهای قدیمی برای جلوگیری از تداخل مقادیر (خیلی مهم!)
    await sql.unsafe('DROP TYPE IF EXISTS item_type CASCADE');
    await sql.unsafe('DROP TYPE IF EXISTS stock_move_type CASCADE');
    await sql.unsafe('DROP TYPE IF EXISTS stock_move_status CASCADE');
    await sql.unsafe('DROP TYPE IF EXISTS tracking_type CASCADE');

    // ۳. ساخت Enumهای جدید و تمیز
    await sql.unsafe("CREATE TYPE item_type AS ENUM ('GOOD', 'SERVICE')");
    await sql.unsafe("CREATE TYPE stock_move_type AS ENUM ('IN', 'OUT', 'TRANSFER', 'ADJUSTMENT')");
    await sql.unsafe("CREATE TYPE stock_move_status AS ENUM ('DRAFT', 'DONE', 'CANCELLED')");
    await sql.unsafe("CREATE TYPE tracking_type AS ENUM ('NONE', 'LOT', 'SERIAL')");

    // ۴. ساخت جداول
    await sql.unsafe(`CREATE TABLE warehouses (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, code VARCHAR(50) NOT NULL, name VARCHAR(255) NOT NULL, address VARCHAR(500), is_active BOOLEAN DEFAULT true NOT NULL, created_at TIMESTAMP DEFAULT NOW() NOT NULL, updated_at TIMESTAMP DEFAULT NOW() NOT NULL, UNIQUE(tenant_id, code))`);
    
    await sql.unsafe(`CREATE TABLE items (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, code VARCHAR(50) NOT NULL, name VARCHAR(255) NOT NULL, type item_type NOT NULL, unit VARCHAR(50) NOT NULL, tracking_type tracking_type DEFAULT 'NONE' NOT NULL, is_active BOOLEAN DEFAULT true NOT NULL, created_at TIMESTAMP DEFAULT NOW() NOT NULL, updated_at TIMESTAMP DEFAULT NOW() NOT NULL, UNIQUE(tenant_id, code))`);
    
    await sql.unsafe(`CREATE TABLE stock_moves (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, warehouse_id UUID NOT NULL REFERENCES warehouses(id) ON DELETE CASCADE, item_id UUID NOT NULL REFERENCES items(id) ON DELETE CASCADE, move_type stock_move_type NOT NULL, quantity NUMERIC(12,4) NOT NULL, reference VARCHAR(255) NOT NULL, description VARCHAR(500), status stock_move_status NOT NULL DEFAULT 'DRAFT', created_at TIMESTAMP DEFAULT NOW() NOT NULL, updated_at TIMESTAMP DEFAULT NOW() NOT NULL)`);

    // ۵. تزریق داده‌های نمونه (Seed)
    await sql.unsafe(`INSERT INTO warehouses (tenant_id, code, name, address) VALUES ('${tenantId}', 'WH-01', 'انبار مرکزی', 'تهران، خیابان آزادی') ON CONFLICT DO NOTHING`);
    await sql.unsafe(`INSERT INTO warehouses (tenant_id, code, name, address) VALUES ('${tenantId}', 'WH-02', 'انبار ضایعات', 'تهران، شهرک صنعتی') ON CONFLICT DO NOTHING`);
    
    await sql.unsafe(`INSERT INTO items (tenant_id, code, name, type, unit) VALUES ('${tenantId}', 'ITM-001', 'لپ‌تاپ ایسوس', 'GOOD', 'عدد') ON CONFLICT DO NOTHING`);
    await sql.unsafe(`INSERT INTO items (tenant_id, code, name, type, unit) VALUES ('${tenantId}', 'ITM-002', 'کاغذ A4', 'GOOD', 'بسته') ON CONFLICT DO NOTHING`);
    await sql.unsafe(`INSERT INTO items (tenant_id, code, name, type, unit) VALUES ('${tenantId}', 'SRV-001', 'خدمات نصب و راه‌اندازی', 'SERVICE', 'ساعت') ON CONFLICT DO NOTHING`);

    console.log('✅ ماژول انبارداری با موفقیت در دیتابیس ساخته و سید شد!');
    
    // بررسی نهایی
    const wh = await sql`SELECT code, name FROM warehouses WHERE tenant_id = ${tenantId}`;
    console.log('📦 انبارهای ایجاد شده:', wh);
  } catch (error) {
    console.error('❌ خطا در اجرای اسکریپت:', error);
  } finally {
    await sql.end();
  }
}

fixInventory();