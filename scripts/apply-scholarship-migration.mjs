import pg from 'pg';
import fs from 'fs';

// Load DATABASE_URL from .env.local
const env = fs.readFileSync('.env.local', 'utf8');
const match = env.match(/DATABASE_URL=(.+)/);
const connectionString = match ? match[1].trim().replace(/^"|"$/g, '') : process.env.DATABASE_URL;
if (!connectionString) { console.error('DATABASE_URL introuvable'); process.exit(1); }

const sql = fs.readFileSync('drizzle/0004_scholarship_and_fees.sql', 'utf8');
const client = new pg.Client({ connectionString });

async function main() {
  await client.connect();
  console.log('Connected. Applying scholarship migration...');
  await client.query(sql);
  console.log('Migration applied.');

  const fees = await client.query('SELECT slug, duration, duration_months, registration_fee FROM formations ORDER BY id');
  console.table(fees.rows);

  const cols = await client.query(`SELECT column_name FROM information_schema.columns WHERE table_name='students' AND column_name LIKE 'scholarship%' OR (table_name='students' AND column_name='is_scholarship_candidate')`);
  console.log('students columns:', cols.rows.map(r => r.column_name).join(', '));
  await client.end();
}
main().catch(err => { console.error(err); process.exit(1); });
