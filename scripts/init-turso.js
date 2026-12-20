import { createClient } from '@libsql/client';
import dotenv from 'dotenv';
import { seedDatabase } from '../api/lib/seed.js';

dotenv.config();

const url = process.env.TURSO_DATABASE_URL;
const authToken = process.env.TURSO_AUTH_TOKEN;

if (!url) {
  console.error('Error: TURSO_DATABASE_URL is not set.');
  process.exit(1);
}

const client = createClient({
  url,
  authToken: authToken || undefined,
});

async function main() {
  console.log(`Connecting to Turso: ${url}...`);
  await seedDatabase(client);
  console.log('Database schema is up to date and demo data is seeded.');
  console.log('Demo logins (see README): admin@pawcare.com / admin123, vendor@pawstyle.com / vendor123, sandeep@example.com / password123');
}

main().catch((err) => {
  console.error('Failed:', err);
  process.exit(1);
});
