import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as dotenv from 'dotenv';
import * as schema from './schema'; // ایمپورت صحیح تمام فایل‌های schema

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';

// برای استفاده در اپلیکیشن می‌توانیم max را بیشتر کنیم (مثلاً 10)
const client = postgres(connectionString, { max: 10 });

export const db = drizzle(client, { schema });