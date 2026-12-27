import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { detailAccounts, accountDetailMapping, accounts } from '../db/schema/accounting';
import { eq } from 'drizzle-orm';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
const client = postgres(connectionString, { max: 1 });
const db = drizzle(client);

const TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';

// ==================== تفصیلی‌های نمونه ====================
const details = [
  // مشتریان (برای حساب‌های دریافتنی)
  { code: 'CUST-001', name: 'شرکت فولاد مبارکه', type: 'PERSON_LEGAL' as const, nationalCode: '10101234567', phone: '03133333333' },
  { code: 'CUST-002', name: 'شرکت ایران خودرو', type: 'PERSON_LEGAL' as const, nationalCode: '10109876543', phone: '02144444444' },
  { code: 'CUST-003', name: 'محمد رضایی', type: 'PERSON_REAL' as const, nationalCode: '0011223344', phone: '09121111111' },
  
  // تامین‌کنندگان (برای حساب‌های پرداختنی)
  { code: 'SUP-001', name: 'شرکت پتروشیمی بوعلی', type: 'PERSON_LEGAL' as const, nationalCode: '10105555555', phone: '06155555555' },
  { code: 'SUP-002', name: 'علی احمدی', type: 'PERSON_REAL' as const, nationalCode: '0022334455', phone: '09132222222' },
  
  // کارکنان (برای حقوق و دستمزد)
  { code: 'EMP-001', name: 'رضا کریمی', type: 'PERSON_REAL' as const, nationalCode: '0033445566', phone: '09143333333' },
  { code: 'EMP-002', name: 'فاطمه محمدی', type: 'PERSON_REAL' as const, nationalCode: '0044556677', phone: '09154444444' },
  { code: 'EMP-003', name: 'حسن رضایی', type: 'PERSON_REAL' as const, nationalCode: '0055667788', phone: '09165555555' },
  
  // پروژه‌ها
  { code: 'PRJ-001', name: 'پروژه توسعه نرم‌افزار ERP', type: 'PROJECT' as const },
  { code: 'PRJ-002', name: 'پروژه راه‌اندازی خط تولید', type: 'PROJECT' as const },
];

// ==================== نگاشت تفصیلی به معین ====================
const mappings = [
  // حساب‌های دریافتنی تجاری (1201) -> مشتریان
  { accountCode: '1201', detailCode: 'CUST-001' },
  { accountCode: '1201', detailCode: 'CUST-002' },
  { accountCode: '1201', detailCode: 'CUST-003' },
  
  // حساب‌های پرداختنی تجاری (3101) -> تامین‌کنندگان
  { accountCode: '3101', detailCode: 'SUP-001' },
  { accountCode: '3101', detailCode: 'SUP-002' },
  
  // هزینه حقوق و دستمزد (7201) -> کارکنان
  { accountCode: '7201', detailCode: 'EMP-001' },
  { accountCode: '7201', detailCode: 'EMP-002' },
  { accountCode: '7201', detailCode: 'EMP-003' },
  
  // پروژه‌ها -> همه معین‌های مرتبط
  { accountCode: '7201', detailCode: 'PRJ-001' },
  { accountCode: '7201', detailCode: 'PRJ-002' },
];

async function seed() {
  console.log('🌱 شروع seed تفصیلی‌ها...');

  // 1. درج تفصیلی‌ها
  console.log('📦 درج تفصیلی‌ها...');
  for (const d of details) {
    try {
      await db.insert(detailAccounts).values({
        tenantId: TENANT_ID,
        code: d.code,
        name: d.name,
        type: d.type,
        nationalCode: d.nationalCode || null,
        phone: d.phone || null,
        isActive: true,
      });
      console.log(`  ✅ تفصیلی ${d.code} - ${d.name}`);
    } catch (e: any) {
      if (e.message?.includes('duplicate')) {
        console.log(`  ⏭️  تفصیلی ${d.code} قبلاً وجود دارد`);
      } else {
        throw e;
      }
    }
  }

  // 2. دریافت همه حساب‌ها و تفصیلی‌ها
  const allAccounts = await db.select().from(accounts).where(eq(accounts.tenantId, TENANT_ID));
  const allDetails = await db.select().from(detailAccounts).where(eq(detailAccounts.tenantId, TENANT_ID));

  // 3. ایجاد نگاشت‌ها
  console.log('🔗 ایجاد نگاشت تفصیلی به معین...');
  for (const m of mappings) {
    const account = allAccounts.find(a => a.code === m.accountCode && a.level === 'SUBSIDIARY');
    const detail = allDetails.find(d => d.code === m.detailCode);
    
    if (!account) {
      console.log(`  ❌ معین ${m.accountCode} یافت نشد`);
      continue;
    }
    if (!detail) {
      console.log(`  ❌ تفصیلی ${m.detailCode} یافت نشد`);
      continue;
    }

    try {
      await db.insert(accountDetailMapping).values({
        tenantId: TENANT_ID,
        accountId: account.id,
        detailAccountId: detail.id,
        isActive: true,
      });
      console.log(`  ✅ ${account.name} -> ${detail.name}`);
    } catch (e: any) {
      if (e.message?.includes('duplicate')) {
        console.log(`  ⏭️  این نگاشت قبلاً وجود دارد`);
      } else {
        throw e;
      }
    }
  }

  console.log('✅ Seed تفصیلی‌ها با موفقیت انجام شد!');
  await client.end();
}

seed().catch((err) => {
  console.error('❌ خطا در seed:', err);
  process.exit(1);
});