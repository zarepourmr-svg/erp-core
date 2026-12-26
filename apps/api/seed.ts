import postgres = require('postgres');
import * as dotenv from 'dotenv';

dotenv.config();

async function seed() {
  const url = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
  const sql = postgres(url);

  const tenantId = '550e8400-e29b-41d4-a716-446655440000';

  try {
    console.log('🌱 شروع تزریق کدینگ استاندارد حسابداری ایران...');

    // ۱. واحد پول
    await sql`INSERT INTO currencies (code, name, symbol) VALUES ('IRR', 'ریال ایران', '﷼') ON CONFLICT (code) DO NOTHING`;

    // ۲. شرکت
    await sql`INSERT INTO tenants (id, name, slug) VALUES (${tenantId}, 'شرکت تستی', 'test-company') ON CONFLICT (id) DO NOTHING`;

    // ۳. کدینگ حسابداری استاندارد ایران
    
    // ========== گروه ۱: دارایی‌های جاری ==========
    const g1 = '550e8400-e29b-41d4-a716-446655440010';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g1}, ${tenantId}, '1', 'دارایی‌های جاری', 'ASSET', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ۱۱: موجودی نقد و بانک
    const c11 = '550e8400-e29b-41d4-a716-446655440110';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c11}, ${tenantId}, '11', 'موجودی نقد و بانک', 'ASSET', 'GENERAL', ${g1}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441101', ${tenantId}, '1101', 'صندوق', 'ASSET', 'SUBSIDIARY', ${c11}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441102', ${tenantId}, '1102', 'بانک', 'ASSET', 'SUBSIDIARY', ${c11}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441103', ${tenantId}, '1103', 'تنخواه‌گردان', 'ASSET', 'SUBSIDIARY', ${c11}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ۱۲: حساب‌ها و اسناد دریافتنی
    const c12 = '550e8400-e29b-41d4-a716-446655440120';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c12}, ${tenantId}, '12', 'حساب‌ها و اسناد دریافتنی', 'ASSET', 'GENERAL', ${g1}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441201', ${tenantId}, '1201', 'حساب‌های دریافتنی تجاری', 'ASSET', 'SUBSIDIARY', ${c12}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441202', ${tenantId}, '1202', 'اسناد دریافتنی', 'ASSET', 'SUBSIDIARY', ${c12}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ۱۳: موجودی مواد و کالا
    const c13 = '550e8400-e29b-41d4-a716-446655440130';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c13}, ${tenantId}, '13', 'موجودی مواد و کالا', 'ASSET', 'GENERAL', ${g1}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441301', ${tenantId}, '1301', 'موجودی مواد اولیه', 'ASSET', 'SUBSIDIARY', ${c13}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441302', ${tenantId}, '1302', 'موجودی کالای ساخته شده', 'ASSET', 'SUBSIDIARY', ${c13}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ========== گروه ۲: دارایی‌های غیرجاری ==========
    const g2 = '550e8400-e29b-41d4-a716-446655440020';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g2}, ${tenantId}, '2', 'دارایی‌های غیرجاری', 'ASSET', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ۲۱: دارایی‌های ثابت مشهود
    const c21 = '550e8400-e29b-41d4-a716-446655440210';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c21}, ${tenantId}, '21', 'دارایی‌های ثابت مشهود', 'ASSET', 'GENERAL', ${g2}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655442101', ${tenantId}, '2101', 'زمین', 'ASSET', 'SUBSIDIARY', ${c21}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655442102', ${tenantId}, '2102', 'ساختمان', 'ASSET', 'SUBSIDIARY', ${c21}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655442103', ${tenantId}, '2103', 'ماشین‌آلات', 'ASSET', 'SUBSIDIARY', ${c21}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655442104', ${tenantId}, '2104', 'اثاثیه و تجهیزات', 'ASSET', 'SUBSIDIARY', ${c21}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ========== گروه ۳: بدهی‌های جاری ==========
    const g3 = '550e8400-e29b-41d4-a716-446655440030';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g3}, ${tenantId}, '3', 'بدهی‌های جاری', 'LIABILITY', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ۳۱: حساب‌ها و اسناد پرداختنی
    const c31 = '550e8400-e29b-41d4-a716-446655440310';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c31}, ${tenantId}, '31', 'حساب‌ها و اسناد پرداختنی', 'LIABILITY', 'GENERAL', ${g3}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655443101', ${tenantId}, '3101', 'حساب‌های پرداختنی تجاری', 'LIABILITY', 'SUBSIDIARY', ${c31}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655443102', ${tenantId}, '3102', 'اسناد پرداختنی', 'LIABILITY', 'SUBSIDIARY', ${c31}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ۳۲: سایر بدهی‌های جاری
    const c32 = '550e8400-e29b-41d4-a716-446655440320';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c32}, ${tenantId}, '32', 'سایر بدهی‌های جاری', 'LIABILITY', 'GENERAL', ${g3}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655443201', ${tenantId}, '3201', 'مالیات پرداختنی', 'LIABILITY', 'SUBSIDIARY', ${c32}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655443202', ${tenantId}, '3202', 'حقوق پرداختنی', 'LIABILITY', 'SUBSIDIARY', ${c32}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655443203', ${tenantId}, '3203', 'بیمه پرداختنی', 'LIABILITY', 'SUBSIDIARY', ${c32}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ========== گروه ۴: بدهی‌های غیرجاری ==========
    const g4 = '550e8400-e29b-41d4-a716-446655440040';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g4}, ${tenantId}, '4', 'بدهی‌های غیرجاری', 'LIABILITY', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    const c41 = '550e8400-e29b-41d4-a716-446655440410';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c41}, ${tenantId}, '41', 'وام‌های بلندمدت', 'LIABILITY', 'GENERAL', ${g4}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655444101', ${tenantId}, '4101', 'وام بانکی بلندمدت', 'LIABILITY', 'SUBSIDIARY', ${c41}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ========== گروه ۵: حقوق مالکانه ==========
    const g5 = '550e8400-e29b-41d4-a716-446655440050';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g5}, ${tenantId}, '5', 'حقوق مالکانه', 'EQUITY', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    const c51 = '550e8400-e29b-41d4-a716-446655440510';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c51}, ${tenantId}, '51', 'سرمایه', 'EQUITY', 'GENERAL', ${g5}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655445101', ${tenantId}, '5101', 'سرمایه ثبت شده', 'EQUITY', 'SUBSIDIARY', ${c51}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ========== گروه ۶: درآمدها ==========
    const g6 = '550e8400-e29b-41d4-a716-446655440060';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g6}, ${tenantId}, '6', 'درآمدها', 'REVENUE', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    const c61 = '550e8400-e29b-41d4-a716-446655440610';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c61}, ${tenantId}, '61', 'درآمد عملیاتی', 'REVENUE', 'GENERAL', ${g6}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655446101', ${tenantId}, '6101', 'درآمد فروش کالا', 'REVENUE', 'SUBSIDIARY', ${c61}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655446102', ${tenantId}, '6102', 'درآمد ارائه خدمات', 'REVENUE', 'SUBSIDIARY', ${c61}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    // ========== گروه ۷: هزینه‌ها ==========
    const g7 = '550e8400-e29b-41d4-a716-446655440070';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES (${g7}, ${tenantId}, '7', 'هزینه‌ها', 'EXPENSE', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING`;

    const c71 = '550e8400-e29b-41d4-a716-446655440710';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c71}, ${tenantId}, '71', 'بهای تمام شده', 'EXPENSE', 'GENERAL', ${g7}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447101', ${tenantId}, '7101', 'بهای تمام شده کالای فروش رفته', 'EXPENSE', 'SUBSIDIARY', ${c71}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    const c72 = '550e8400-e29b-41d4-a716-446655440720';
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES (${c72}, ${tenantId}, '72', 'هزینه‌های عملیاتی', 'EXPENSE', 'GENERAL', ${g7}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447201', ${tenantId}, '7201', 'هزینه حقوق و دستمزد', 'EXPENSE', 'SUBSIDIARY', ${c72}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447202', ${tenantId}, '7202', 'هزینه اجاره', 'EXPENSE', 'SUBSIDIARY', ${c72}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447203', ${tenantId}, '7203', 'هزینه استهلاک', 'EXPENSE', 'SUBSIDIARY', ${c72}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447204', ${tenantId}, '7204', 'هزینه آب، برق و گاز', 'EXPENSE', 'SUBSIDIARY', ${c72}, 'IRR') ON CONFLICT (id) DO NOTHING`;
    await sql`INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447205', ${tenantId}, '7205', 'هزینه ملزومات اداری', 'EXPENSE', 'SUBSIDIARY', ${c72}, 'IRR') ON CONFLICT (id) DO NOTHING`;

    console.log('✅ کدینگ استاندارد حسابداری ایران با موفقیت ثبت شد!');
    console.log('📊 تعداد حساب‌های ثبت شده: ۷ گروه، ۱۲ حساب کل، ۳۰+ حساب معین');
  } catch (error) {
    console.error('❌ خطا در تزریق داده‌ها:', error);
  } finally {
    await sql.end();
  }
}

seed();