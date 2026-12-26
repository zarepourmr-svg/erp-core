const postgres = require('postgres');

async function checkInv() {
  const sql = postgres('postgres://erp_user:change_me_in_prod@localhost:5432/erp_db');
  
  try {
    console.log('🔍 در حال بررسی جدول انبارها...');
    const warehouses = await sql`SELECT code, name, tenant_id FROM warehouses`;
    console.log('✅ تعداد انبارها:', warehouses.length);
    console.log(warehouses);
  } catch (error) {
    console.error('❌ خطا:', error.message);
  } finally {
    await sql.end();
  }
}

checkInv();