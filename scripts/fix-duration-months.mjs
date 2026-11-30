import pg from 'pg';
import fs from 'fs';

const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
const connectionString = match ? match[1].trim().replace(/^"|"$/g, '') : process.env.DATABASE_URL;
const client = new pg.Client({ connectionString });

async function main() {
  await client.connect();
  console.log('Fixing duration_months...');
  await client.query(`
    UPDATE "formations" SET "duration_months" = CASE
      WHEN lower("duration") ~ '(^|\\D)(\\d+)\\s*an' THEN (substring("duration" from '(\\d+)\\s*an'))::int * 12
      WHEN lower("duration") ~ '\\d+\\s*mois' THEN (substring("duration" from '(\\d+)\\s*mois'))::int
      ELSE NULL
    END;
  `);
  console.log('Fixed.');
  const fees = await client.query('SELECT slug, duration, duration_months, registration_fee FROM formations ORDER BY id');
  console.table(fees.rows);
  await client.end();
}
main().catch(err => { console.error(err); process.exit(1); });
