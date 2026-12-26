const dotenv = require('dotenv');
const postgres = require('postgres');
const path = require('path');

// خواندن دقیقاً همان فایل .env که سرور NestJS استفاده می‌کند
// ابتدا پوشه apps/api را چک می‌کند، اگر نبود ریشه پروژه را چک می‌کند
const envPath = path.resolve(__dirname, 'apps/api/.env') || path.resolve(__dirname, '.env');
dotenv.config({ path: envPath });

async function seed() {
  const dbUrl = process.env.DATABASE_URL;
  console.log('🔌 در حال اتصال به دیتابیس اصلی (از روی .env):');
  console.log('   ', dbUrl);
  
  const sql = postgres(dbUrl);
  const tenantId = '550e8400-e29b-41d4-a716-446655440000';

  try {
    console.log('\n⏳ در حال تزریق داده‌های نمونه...');
    
    // درج انبارها
    await sql`
      INSERT INTO warehouses (tenant_id, code, name, address) 
      VALUES 
        (${tenantId}, 'WH-01', 'انبار مرکزی', 'تهران، خیابان آزادی'),
        (${tenantId}, 'WH-02', 'انبار ضایعات', 'تهران، شهرک صنعتی')
      ON CONFLICT (tenant_id, code) DO NOTHING
    `;

    // درج کالاها
    await sql`
      INSERT INTO items (tenant_id, code, name, type, unit) 
      VALUES 
        (${tenantId}, 'ITM-001', 'لپ‌تاپ ایسوس', 'GOOD', 'عدد'),
        (${tenantId}, 'ITM-002', 'کاغذ A4', 'GOOD', 'بسته')
      ON CONFLICT (tenant_id, code) DO NOTHING
    `;

    // خواندن فوری داده‌ها برای اثبات قطعی صحت عملیات
    const result = await sql`
      SELECT code, name, tenant_id 
      FROM warehouses 
      WHERE tenant_id = ${tenantId}
    `;
    
    console.log('\n✅ عملیات با موفقیت و به صورت قطعی انجام شد!');
    console.log('📦 داده‌های موجود در دیتابیس اصلی NestJS:');
    console.table(result);
    
  } catch (err) {
    console.error('\n❌ خطای قطعی:', err.message);
  } finally {
    await sql.end();
  }
}

seed();