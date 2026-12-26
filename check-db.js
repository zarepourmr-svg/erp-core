const postgres = require('postgres');

async function checkDb() {
  const sql = postgres('postgres://erp_user:change_me_in_prod@localhost:5432/erp_db');
  
  try {
    console.log('🔍 در حال بررسی دیتابیس...');
    const accounts = await sql`SELECT code, name, level, tenant_id FROM accounts`;
    console.log('✅ تعداد حساب‌ها:', accounts.length);
    console.log(accounts);
  } catch (error) {
    console.error('❌ خطا در خواندن دیتابیس:', error.message);
  } finally {
    await sql.end();
  }
}

checkDb();