import postgres = require('postgres');
import * as dotenv from 'dotenv';

dotenv.config();

async function fixSchema() {
  const url = process.env.DATABASE_URL || 'postgres://erp_user:change_me_in_prod@localhost:5432/erp_db';
  const sql = postgres(url);

  try {
    console.log('🔧 شروع تعمیر Schema...');

    // حذف جداول به ترتیب درست (ابتدا جداول وابسته)
    await sql`DROP TABLE IF EXISTS account_detail_mapping CASCADE`;
    await sql`DROP TABLE IF EXISTS detail_accounts CASCADE`;
    await sql`DROP TABLE IF EXISTS journal_lines CASCADE`;
    await sql`DROP TABLE IF EXISTS journal_entries CASCADE`;
    await sql`DROP TABLE IF EXISTS accounts CASCADE`;
    await sql`DROP TABLE IF EXISTS currencies CASCADE`;
    await sql`DROP TABLE IF EXISTS tenants CASCADE`;
    console.log('✅ جداول قدیمی حذف شدند');

    // ساخت Enumها
    await sql`
      DO $$ BEGIN
        CREATE TYPE account_type AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `;
    await sql`
      DO $$ BEGIN
        CREATE TYPE account_level AS ENUM ('GROUP', 'GENERAL', 'SUBSIDIARY', 'DETAIL');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `;
    await sql`
      DO $$ BEGIN
        CREATE TYPE journal_status AS ENUM ('DRAFT', 'POSTED', 'VOID');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `;
    await sql`
      DO $$ BEGIN
        CREATE TYPE detail_type AS ENUM ('PERSON_REAL', 'PERSON_LEGAL', 'PROJECT', 'COST_CENTER', 'OTHER');
      EXCEPTION WHEN duplicate_object THEN null; END $$;
    `;
    console.log('✅ Enumها ساخته شدند');

    // ساخت جداول
    await sql`
      CREATE TABLE tenants (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(255) NOT NULL,
        slug VARCHAR(100) NOT NULL UNIQUE,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE currencies (
        code VARCHAR(3) PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        symbol VARCHAR(10) NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        code VARCHAR(20) NOT NULL,
        name VARCHAR(255) NOT NULL,
        type account_type NOT NULL,
        level account_level NOT NULL,
        parent_id UUID REFERENCES accounts(id) ON DELETE SET NULL,
        currency_code VARCHAR(3) NOT NULL REFERENCES currencies(code),
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
        UNIQUE(tenant_id, code)
      )
    `;

    await sql`
      CREATE TABLE detail_accounts (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        code VARCHAR(20) NOT NULL,
        name VARCHAR(255) NOT NULL,
        type detail_type NOT NULL,
        national_code VARCHAR(20),
        phone VARCHAR(20),
        address VARCHAR(500),
        is_active BOOLEAN DEFAULT true NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL,
        UNIQUE(tenant_id, code)
      )
    `;

    await sql`
      CREATE TABLE journal_entries (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        reference VARCHAR(50) NOT NULL,
        description TEXT,
        status journal_status NOT NULL DEFAULT 'DRAFT',
        posted_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE journal_lines (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        journal_entry_id UUID NOT NULL REFERENCES journal_entries(id) ON DELETE CASCADE,
        account_id UUID NOT NULL REFERENCES accounts(id),
        detail_account_id UUID REFERENCES detail_accounts(id),
        debit NUMERIC(18,4) DEFAULT 0 NOT NULL,
        credit NUMERIC(18,4) DEFAULT 0 NOT NULL,
        description TEXT,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      )
    `;

    await sql`
      CREATE TABLE account_detail_mapping (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
        detail_account_id UUID NOT NULL REFERENCES detail_accounts(id) ON DELETE CASCADE,
        is_active BOOLEAN DEFAULT true NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        UNIQUE(account_id, detail_account_id)
      )
    `;

    console.log('✅ تمام جداول جدید ساخته شدند');
    console.log('🎉 تعمیر Schema با موفقیت انجام شد!');
  } catch (error) {
    console.error('❌ خطا در تعمیر Schema:', error);
  } finally {
    await sql.end();
  }
}

fixSchema();