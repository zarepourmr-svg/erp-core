import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import { accounts } from '../db/schema/accounting';
import { eq } from 'drizzle-orm';
import * as dotenv from 'dotenv';

dotenv.config();

const connectionString = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
const client = postgres(connectionString, { max: 1 });
const db = drizzle(client);

const TENANT_ID = '550e8400-e29b-41d4-a716-446655440000';

// ==================== گروه‌ها ====================
const groups = [
  { code: '1', name: 'دارایی‌های جاری', type: 'ASSET' as const, level: 'GROUP' as const },
  { code: '2', name: 'دارایی‌های غیرجاری', type: 'ASSET' as const, level: 'GROUP' as const },
  { code: '3', name: 'بدهی‌های جاری', type: 'LIABILITY' as const, level: 'GROUP' as const },
  { code: '4', name: 'بدهی‌های غیرجاری', type: 'LIABILITY' as const, level: 'GROUP' as const },
  { code: '5', name: 'حقوق صاحبان سهام', type: 'EQUITY' as const, level: 'GROUP' as const },
  { code: '6', name: 'درآمد', type: 'REVENUE' as const, level: 'GROUP' as const },
  { code: '7', name: 'هزینه', type: 'EXPENSE' as const, level: 'GROUP' as const },
];

// ==================== حساب‌های کل ====================
const generals = [
  // زیر گروه 1: دارایی‌های جاری
  { code: '11', name: 'موجودی نقد و بانک', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '1' },
  { code: '12', name: 'حساب‌ها و اسناد دریافتنی', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '1' },
  { code: '13', name: 'موجودی مواد و کالا', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '1' },
  { code: '14', name: 'پیش‌پرداخت‌ها', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '1' },
  { code: '15', name: 'سرمایه‌گذاری‌های کوتاه‌مدت', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '1' },
  // زیر گروه 2: دارایی‌های غیرجاری
  { code: '21', name: 'دارایی‌های ثابت مشهود', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '2' },
  { code: '22', name: 'دارایی‌های نامشهود', type: 'ASSET' as const, level: 'GENERAL' as const, parentCode: '2' },
  // زیر گروه 3: بدهی‌های جاری
  { code: '31', name: 'حساب‌ها و اسناد پرداختنی', type: 'LIABILITY' as const, level: 'GENERAL' as const, parentCode: '3' },
  { code: '32', name: 'پیش‌دریافت‌ها', type: 'LIABILITY' as const, level: 'GENERAL' as const, parentCode: '3' },
  // زیر گروه 4: بدهی‌های غیرجاری
  { code: '41', name: 'وام‌ها و تسهیلات بلندمدت', type: 'LIABILITY' as const, level: 'GENERAL' as const, parentCode: '4' },
  // زیر گروه 5: حقوق صاحبان سهام
  { code: '51', name: 'سرمایه و اندوخته‌ها', type: 'EQUITY' as const, level: 'GENERAL' as const, parentCode: '5' },
  { code: '52', name: 'سود (زیان) انباشته', type: 'EQUITY' as const, level: 'GENERAL' as const, parentCode: '5' },
  // زیر گروه 6: درآمد
  { code: '61', name: 'درآمد عملیاتی', type: 'REVENUE' as const, level: 'GENERAL' as const, parentCode: '6' },
  { code: '62', name: 'سایر درآمدها', type: 'REVENUE' as const, level: 'GENERAL' as const, parentCode: '6' },
  // زیر گروه 7: هزینه
  { code: '71', name: 'بهای تمام‌شده کالای فروش‌رفته', type: 'EXPENSE' as const, level: 'GENERAL' as const, parentCode: '7' },
  { code: '72', name: 'هزینه‌های عملیاتی', type: 'EXPENSE' as const, level: 'GENERAL' as const, parentCode: '7' },
  { code: '73', name: 'سایر هزینه‌ها', type: 'EXPENSE' as const, level: 'GENERAL' as const, parentCode: '7' },
];

// ==================== حساب‌های معین ====================
const subsidiaries = [
  // زیر 11: موجودی نقد و بانک
  { code: '1101', name: 'صندوق', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '11' },
  { code: '1102', name: 'بانک', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '11' },
  { code: '1103', name: 'تنخواه‌گردان', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '11' },
  // زیر 12: حساب‌ها و اسناد دریافتنی
  { code: '1201', name: 'حساب‌های دریافتنی تجاری', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '12' },
  { code: '1202', name: 'اسناد دریافتنی', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '12' },
  { code: '1203', name: 'سایر حساب‌های دریافتنی', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '12' },
  { code: '1204', name: 'ذخیره مطالبات مشکوک‌الوصول', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '12' },
  // زیر 13: موجودی مواد و کالا
  { code: '1301', name: 'موجودی کالا', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '13' },
  { code: '1302', name: 'موجودی مواد اولیه', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '13' },
  { code: '1303', name: 'کالای در جریان ساخت', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '13' },
  // زیر 14: پیش‌پرداخت‌ها
  { code: '1401', name: 'پیش‌پرداخت خرید', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '14' },
  { code: '1402', name: 'پیش‌پرداخت هزینه', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '14' },
  // زیر 15: سرمایه‌گذاری‌های کوتاه‌مدت
  { code: '1501', name: 'سهام', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '15' },
  { code: '1502', name: 'اوراق مشارکت', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '15' },
  // زیر 21: دارایی‌های ثابت مشهود
  { code: '2101', name: 'زمین', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '21' },
  { code: '2102', name: 'ساختمان', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '21' },
  { code: '2103', name: 'ماشین‌آلات', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '21' },
  { code: '2104', name: 'اثاثیه و تجهیزات', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '21' },
  { code: '2105', name: 'وسایل نقلیه', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '21' },
  { code: '2106', name: 'استهلاک انباشته دارایی‌های ثابت', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '21' },
  // زیر 22: دارایی‌های نامشهود
  { code: '2201', name: 'سرقفلی', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '22' },
  { code: '2202', name: 'نرم‌افزار', type: 'ASSET' as const, level: 'SUBSIDIARY' as const, parentCode: '22' },
  // زیر 31: حساب‌ها و اسناد پرداختنی
  { code: '3101', name: 'حساب‌های پرداختنی تجاری', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '31' },
  { code: '3102', name: 'اسناد پرداختنی', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '31' },
  { code: '3103', name: 'مالیات پرداختنی', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '31' },
  { code: '3104', name: 'حقوق و دستمزد پرداختنی', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '31' },
  { code: '3105', name: 'بیمه پرداختنی', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '31' },
  // زیر 32: پیش‌دریافت‌ها
  { code: '3201', name: 'پیش‌دریافت فروش', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '32' },
  // زیر 41: وام‌ها و تسهیلات بلندمدت
  { code: '4101', name: 'وام بانکی بلندمدت', type: 'LIABILITY' as const, level: 'SUBSIDIARY' as const, parentCode: '41' },
  // زیر 51: سرمایه و اندوخته‌ها
  { code: '5101', name: 'سرمایه ثبت‌شده', type: 'EQUITY' as const, level: 'SUBSIDIARY' as const, parentCode: '51' },
  { code: '5102', name: 'اندوخته قانونی', type: 'EQUITY' as const, level: 'SUBSIDIARY' as const, parentCode: '51' },
  { code: '5103', name: 'اندوخته احتیاطی', type: 'EQUITY' as const, level: 'SUBSIDIARY' as const, parentCode: '51' },
  // زیر 52: سود (زیان) انباشته
  { code: '5201', name: 'سود انباشته', type: 'EQUITY' as const, level: 'SUBSIDIARY' as const, parentCode: '52' },
  { code: '5202', name: 'زیان انباشته', type: 'EQUITY' as const, level: 'SUBSIDIARY' as const, parentCode: '52' },
  // زیر 61: درآمد عملیاتی
  { code: '6101', name: 'فروش کالا', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '61' },
  { code: '6102', name: 'ارائه خدمات', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '61' },
  { code: '6103', name: 'تخفیفات فروش', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '61' },
  { code: '6104', name: 'برگشت از فروش', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '61' },
  // زیر 62: سایر درآمدها
  { code: '6201', name: 'درآمد بهره', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '62' },
  { code: '6202', name: 'درآمد اجاره', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '62' },
  { code: '6203', name: 'سود فروش دارایی', type: 'REVENUE' as const, level: 'SUBSIDIARY' as const, parentCode: '62' },
  // زیر 71: بهای تمام‌شده
  { code: '7101', name: 'بهای تمام‌شده کالای فروش‌رفته', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '71' },
  // زیر 72: هزینه‌های عملیاتی
  { code: '7201', name: 'هزینه حقوق و دستمزد', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  { code: '7202', name: 'هزینه اجاره', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  { code: '7203', name: 'هزینه آب، برق و گاز', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  { code: '7204', name: 'هزینه استهلاک', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  { code: '7205', name: 'هزینه تبلیغات', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  { code: '7206', name: 'هزینه حمل و نقل', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  { code: '7207', name: 'هزینه بیمه', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '72' },
  // زیر 73: سایر هزینه‌ها
  { code: '7301', name: 'هزینه بهره', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '73' },
  { code: '7302', name: 'زیان فروش دارایی', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '73' },
  { code: '7303', name: 'هزینه‌های متفرقه', type: 'EXPENSE' as const, level: 'SUBSIDIARY' as const, parentCode: '73' },
];

async function seed() {
  console.log('🌱 شروع seed حساب‌ها...');

  // 1. درج گروه‌ها
  console.log('📦 درج گروه‌ها...');
  for (const g of groups) {
    try {
      await db.insert(accounts).values({
        tenantId: TENANT_ID,
        code: g.code,
        name: g.name,
        type: g.type,
        level: g.level,
        currencyCode: 'IRR',
      });
      console.log(`  ✅ گروه ${g.code} - ${g.name}`);
    } catch (e: any) {
      if (e.message?.includes('duplicate')) {
        console.log(`  ⏭️  گروه ${g.code} قبلاً وجود دارد`);
      } else {
        throw e;
      }
    }
  }

  // 2. درج حساب‌های کل (نیاز به parentId داریم)
  console.log('📊 درج حساب‌های کل...');
  const allAccounts = await db.select().from(accounts).where(eq(accounts.tenantId, TENANT_ID));

  for (const g of generals) {
    const parent = allAccounts.find(a => a.code === g.parentCode && a.level === 'GROUP');
    if (!parent) {
      console.log(`  ❌ والد ${g.parentCode} برای ${g.code} یافت نشد`);
      continue;
    }
    try {
      await db.insert(accounts).values({
        tenantId: TENANT_ID,
        code: g.code,
        name: g.name,
        type: g.type,
        level: g.level,
        parentId: parent.id,
        currencyCode: 'IRR',
      });
      console.log(`  ✅ کل ${g.code} - ${g.name}`);
    } catch (e: any) {
      if (e.message?.includes('duplicate')) {
        console.log(`  ⏭️  کل ${g.code} قبلاً وجود دارد`);
      } else {
        throw e;
      }
    }
  }

  // 3. درج حساب‌های معین (نیاز به parentId داریم)
  console.log('📋 درج حساب‌های معین...');
  const allAccounts2 = await db.select().from(accounts).where(eq(accounts.tenantId, TENANT_ID));

  for (const s of subsidiaries) {
const parent = allAccounts2.find(a => a.code === s.parentCode && a.level === 'GENERAL');
    if (!parent) {
      console.log(`  ❌ والد ${s.parentCode} برای ${s.code} یافت نشد`);
      continue;
    }
    try {
      await db.insert(accounts).values({
        tenantId: TENANT_ID,
        code: s.code,
        name: s.name,
        type: s.type,
        level: s.level,
        parentId: parent.id,
        currencyCode: 'IRR',
      });
      console.log(`  ✅ معین ${s.code} - ${s.name}`);
    } catch (e: any) {
      if (e.message?.includes('duplicate')) {
        console.log(`  ⏭️  معین ${s.code} قبلاً وجود دارد`);
      } else {
        throw e;
      }
    }
  }

  console.log('✅ Seed حساب‌ها با موفقیت انجام شد!');
  await client.end();
}

seed().catch((err) => {
  console.error('❌ خطا در seed:', err);
  process.exit(1);
});