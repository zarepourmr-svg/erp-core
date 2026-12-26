import { drizzle } from 'drizzle-orm/postgres-js';
import { migrate } from 'drizzle-orm/postgres-js/migrator';
import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';

// برای اجرای Migration فقط به یک کانکشن نیاز داریم
const client = postgres(connectionString, { max: 1 });
const db = drizzle(client);

async function main() {
  console.log('⏳ در حال اجرای Migrationها...');
  await migrate(db, { migrationsFolder: './drizzle' });
  console.log('✅ Migrationها با موفقیت اعمال شدند!');
  process.exit(0);
}

main().catch((err) => {
  console.error('❌ اجرای Migration با خطا مواجه شد:', err);
  process.exit(1);
});