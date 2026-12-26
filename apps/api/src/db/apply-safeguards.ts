import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import postgres from 'postgres';

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL is not set');
  }

  const sql = postgres(databaseUrl, { max: 1 });
  const script = readFileSync(join(__dirname, 'sql', 'safeguards.sql'), 'utf8');
  await sql.unsafe(script);
  await sql.end({ timeout: 5 });
  console.log('Applied stock-move and journal-balance safeguards');
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
