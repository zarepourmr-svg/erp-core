import postgres = require('postgres');
import * as dotenv from 'dotenv';

dotenv.config();

async function checkTables() {
  const url = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
  const sql = postgres(url);

  try {
    const tables = await sql`
      SELECT tablename 
      FROM pg_tables 
      WHERE schemaname = 'public' 
      ORDER BY tablename
    `;
    
    console.log('📊 جداول موجود در دیتابیس:');
    tables.forEach((t: any) => console.log('  -', t.tablename));
  } catch (error) {
    console.error('❌ خطا:', error);
  } finally {
    await sql.end();
  }
}

checkTables();