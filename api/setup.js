import { getTursoClient } from './lib/turso.js';
import { seedDatabase } from './lib/seed.js';

/**
 * One-off database bootstrap.
 *
 * This endpoint is NOT called on page load. It only runs when:
 *   - the request supplies the SETUP_TOKEN secret (header x-setup-token or
 *     ?token=...), or
 *   - the database has no accounts yet (first-run bootstrap).
 *
 * After the first account exists, unauthenticated calls are rejected.
 */
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Use POST to initialise the database' });
  }

  const client = getTursoClient();
  if (!client) {
    return res.status(503).json({
      error: 'Database not configured. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.'
    });
  }

  try {
    const configuredToken = process.env.SETUP_TOKEN;
    const suppliedToken = req.headers['x-setup-token'] || req.query?.token;

    if (configuredToken) {
      if (suppliedToken !== configuredToken) {
        return res.status(403).json({ error: 'Invalid setup token' });
      }
    } else {
      // Bootstrap is only allowed while the users table is empty.
      const countRes = await client.execute('SELECT COUNT(*) AS n FROM sqlite_master WHERE type = \'table\' AND name = \'users\'');
      const hasUsersTable = Number(countRes.rows[0]?.n) > 0;
      if (hasUsersTable) {
        const usersRes = await client.execute('SELECT COUNT(*) AS n FROM users');
        if (Number(usersRes.rows[0]?.n) > 0) {
          return res.status(403).json({ error: 'Database already initialised. Set SETUP_TOKEN to re-run.' });
        }
      }
    }

    await seedDatabase(client);
    return res.status(200).json({ success: true, message: 'Database schema verified and seeded.' });
  } catch (error) {
    console.error('Setup error:', error);
    return res.status(500).json({ error: 'Setup failed' });
  }
}
