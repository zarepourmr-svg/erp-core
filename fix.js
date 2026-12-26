const fs = require('fs');

const code = `import postgres from 'postgres';
import * as dotenv from 'dotenv';

dotenv.config();

async function megaSetup() {
  const url = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
  const sql = postgres(url);
  const tenantId = '550e8400-e29b-41d4-a716-446655440000';

  try {
    console.log('🔧 شروع setup کامل...');
    
    await sql.unsafe('DROP TABLE IF EXISTS account_detail_mapping CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS detail_accounts CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS journal_lines CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS journal_entries CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS accounts CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS currencies CASCADE');
    await sql.unsafe('DROP TABLE IF EXISTS tenants CASCADE');
    
    await sql.unsafe("DO $$ BEGIN CREATE TYPE account_type AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE'); EXCEPTION WHEN duplicate_object THEN null; END $$;");
    await sql.unsafe("DO $$ BEGIN CREATE TYPE account_level AS ENUM ('GROUP', 'GENERAL', 'SUBSIDIARY', 'DETAIL'); EXCEPTION WHEN duplicate_object THEN null; END $$;");
    await sql.unsafe("DO $$ BEGIN CREATE TYPE journal_status AS ENUM ('DRAFT', 'POSTED', 'VOID'); EXCEPTION WHEN duplicate_object THEN null; END $$;");
    await sql.unsafe("DO $$ BEGIN CREATE TYPE detail_type AS ENUM ('PERSON_REAL', 'PERSON_LEGAL', 'PROJECT', 'COST_CENTER', 'OTHER'); EXCEPTION WHEN duplicate_object THEN null; END $$;");

    await sql.unsafe('CREATE TABLE tenants (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), name VARCHAR(255) NOT NULL, slug VARCHAR(100) NOT NULL UNIQUE, created_at TIMESTAMP DEFAULT NOW() NOT NULL)');
    await sql.unsafe('CREATE TABLE currencies (code VARCHAR(3) PRIMARY KEY, name VARCHAR(100) NOT NULL, symbol VARCHAR(10) NOT NULL, created_at TIMESTAMP DEFAULT NOW() NOT NULL)');
    await sql.unsafe('CREATE TABLE accounts (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, code VARCHAR(50) NOT NULL, name VARCHAR(255) NOT NULL, type account_type NOT NULL, level account_level NOT NULL, parent_id UUID REFERENCES accounts(id) ON DELETE SET NULL, currency_code VARCHAR(3) NOT NULL REFERENCES currencies(code), created_at TIMESTAMP DEFAULT NOW() NOT NULL, updated_at TIMESTAMP DEFAULT NOW() NOT NULL, UNIQUE(tenant_id, code))');
    await sql.unsafe('CREATE TABLE detail_accounts (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, code VARCHAR(20) NOT NULL, name VARCHAR(255) NOT NULL, type detail_type NOT NULL, national_code VARCHAR(20), phone VARCHAR(20), address VARCHAR(500), is_active BOOLEAN DEFAULT true NOT NULL, created_at TIMESTAMP DEFAULT NOW() NOT NULL, updated_at TIMESTAMP DEFAULT NOW() NOT NULL, UNIQUE(tenant_id, code))');
    await sql.unsafe('CREATE TABLE journal_entries (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, reference VARCHAR(255) NOT NULL, description VARCHAR(500), status journal_status NOT NULL DEFAULT \\'DRAFT\\', posted_at TIMESTAMP, created_at TIMESTAMP DEFAULT NOW() NOT NULL, updated_at TIMESTAMP DEFAULT NOW() NOT NULL)');
    await sql.unsafe('CREATE TABLE journal_lines (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE, account_id UUID NOT NULL REFERENCES accounts(id), detail_account_id UUID REFERENCES detail_accounts(id) ON DELETE SET NULL, debit NUMERIC(12,4) DEFAULT 0 NOT NULL, credit NUMERIC(12,4) DEFAULT 0 NOT NULL, description VARCHAR(500), created_at TIMESTAMP DEFAULT NOW() NOT NULL)');
    await sql.unsafe('CREATE TABLE account_detail_mapping (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE, account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, detail_account_id UUID NOT NULL REFERENCES detail_accounts(id) ON DELETE CASCADE, is_active BOOLEAN DEFAULT true NOT NULL, created_at TIMESTAMP DEFAULT NOW() NOT NULL, UNIQUE(account_id, detail_account_id))');

    await sql.unsafe("INSERT INTO currencies (code, name, symbol) VALUES ('IRR', 'ریال ایران', '﷼') ON CONFLICT (code) DO NOTHING");
    
    const g1 = '550e8400-e29b-41d4-a716-446655440010';
    const c11 = '550e8400-e29b-41d4-a716-446655440110';
    const c12 = '550e8400-e29b-41d4-a716-446655440120';
    const g7 = '550e8400-e29b-41d4-a716-446655440070';
    const c72 = '550e8400-e29b-41d4-a716-446655440720';

    await sql.unsafe("INSERT INTO tenants (id, name, slug) VALUES ('" + tenantId + "', 'شرکت تستی', 'test-company') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES ('" + g1 + "', '" + tenantId + "', '1', 'دارایی‌های جاری', 'ASSET', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('" + c11 + "', '" + tenantId + "', '11', 'موجودی نقد و بانک', 'ASSET', 'GENERAL', '" + g1 + "', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441101', '" + tenantId + "', '1101', 'صندوق', 'ASSET', 'SUBSIDIARY', '" + c11 + "', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('" + c12 + "', '" + tenantId + "', '12', 'حساب‌ها و اسناد دریافتنی', 'ASSET', 'GENERAL', '" + g1 + "', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655441201', '" + tenantId + "', '1201', 'حساب‌های دریافتنی تجاری', 'ASSET', 'SUBSIDIARY', '" + c12 + "', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, currency_code) VALUES ('" + g7 + "', '" + tenantId + "', '7', 'هزینه‌ها', 'EXPENSE', 'GROUP', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('" + c72 + "', '" + tenantId + "', '72', 'هزینه‌های عملیاتی', 'EXPENSE', 'GENERAL', '" + g7 + "', 'IRR') ON CONFLICT (id) DO NOTHING");
    await sql.unsafe("INSERT INTO accounts (id, tenant_id, code, name, type, level, parent_id, currency_code) VALUES ('550e8400-e29b-41d4-a716-446655447201', '" + tenantId + "', '7201', 'هزینه حقوق و دستمزد', 'EXPENSE', 'SUBSIDIARY', '" + c72 + "', 'IRR') ON CONFLICT (id) DO NOTHING");

    await sql.unsafe("INSERT INTO detail_accounts (tenant_id, code, name, type, national_code, phone) VALUES ('" + tenantId + "', 'P-001', 'علی محمدی', 'PERSON_REAL', '0012345678', '09121234567') ON CONFLICT DO NOTHING");
    await sql.unsafe("INSERT INTO detail_accounts (tenant_id, code, name, type, national_code, phone) VALUES ('" + tenantId + "', 'C-001', 'شرکت پارس تکنولوژی', 'PERSON_LEGAL', '10101234567', '02188888888') ON CONFLICT DO NOTHING");

    console.log('🎉 Setup کامل با موفقیت انجام شد!');
  } catch (error) {
    console.error('❌ خطا:', error);
  } finally {
    await sql.end();
  }
}

megaSetup();
`;

fs.writeFileSync('D:\\erp-core\\apps\\api\\mega-setup.ts', code, 'utf8');
console.log('✅ فایل mega-setup.ts با موفقیت و بدون خرابی ساخته شد!');