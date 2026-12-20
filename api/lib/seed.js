// ==========================================
// PAWCARE - Database seeding & migration helpers
// ==========================================
import * as seed from './seed-data.js';
import { SEED_USERS } from './seed-users.js';
import { ensureSchema, JSON_FIELDS, BOOL_FIELDS } from './schema.js';
import { hashPassword } from './auth.js';

const CATALOG = [
  ['doctors', seed.SEED_DOCTORS],
  ['hospitals', seed.SEED_HOSPITALS],
  ['products', seed.SEED_PRODUCTS],
  ['reviews', seed.SEED_REVIEWS],
  ['adoption', seed.SEED_ADOPTION],
  ['boarding', seed.SEED_BOARDING],
  ['places', seed.SEED_PLACES],
  ['food_suppliers', seed.SEED_FOOD_SUPPLIERS],
  ['cremation', seed.SEED_CREMATION],
  ['vaccinations', seed.SEED_VACCINATIONS],
  ['vet_visits', seed.SEED_VET_VISITS],
  ['orders', seed.SEED_ORDERS]
];

function prepareRow(row) {
  const out = { ...row };
  if (!out.updatedAt) out.updatedAt = new Date().toISOString();
  for (const f of JSON_FIELDS) {
    if (out[f] !== undefined && out[f] !== null && typeof out[f] !== 'string') {
      out[f] = JSON.stringify(out[f]);
    }
  }
  for (const f of BOOL_FIELDS) {
    if (out[f] !== undefined) out[f] = out[f] ? 1 : 0;
  }
  return out;
}

async function insertIgnore(client, table, row, validCols) {
  const prepared = prepareRow(row);
  const cols = Object.keys(prepared).filter((c) => validCols.has(c) && c !== 'password');
  if (cols.length === 0) return;
  await client.execute({
    sql: `INSERT OR IGNORE INTO ${table} (${cols.join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`,
    args: cols.map((c) => prepared[c])
  });
}

/**
 * Create/upgrade the schema and seed demo data.
 * Existing rows are never overwritten (INSERT OR IGNORE).
 */
export async function seedDatabase(client) {
  await ensureSchema(client);

  const validColsCache = {};
  async function colsFor(table) {
    if (!validColsCache[table]) {
      const info = await client.execute(`PRAGMA table_info(${table})`);
      validColsCache[table] = new Set(info.rows.map((r) => r.name));
    }
    return validColsCache[table];
  }

  // --- Users: hash any legacy plaintext passwords, then insert demo accounts
  const usersCols = await colsFor('users');
  if (usersCols.has('password')) {
    const legacy = await client.execute(
      'SELECT id, password FROM users WHERE password IS NOT NULL AND password != \'\' AND (password_hash IS NULL OR password_hash = \'\')'
    );
    for (const row of legacy.rows) {
      await client.execute({
        sql: 'UPDATE users SET password_hash = ? WHERE id = ?',
        args: [hashPassword(row.password), row.id]
      });
    }
    // Drop plaintext passwords once they are hashed.
    await client.execute("UPDATE users SET password = NULL WHERE password IS NOT NULL");
  }

  for (const user of SEED_USERS) {
    const { password, ...rest } = user;
    await insertIgnore(client, 'users', {
      ...rest,
      password_hash: hashPassword(password),
      isBlocked: 0,
      status: 'active',
      createdAt: new Date().toISOString()
    }, usersCols);
  }

  // --- Catalog tables
  for (const [table, rows] of CATALOG) {
    if (!Array.isArray(rows) || rows.length === 0) continue;
    const validCols = await colsFor(table);
    for (const row of rows) {
      const prepared = { ...row };
      if (table === 'products' && !prepared.vendorId) prepared.vendorId = 'vendor1';
      if (table === 'orders' && Array.isArray(prepared.items)) {
        prepared.subtotal = prepared.subtotal ?? prepared.total;
        prepared.discount = prepared.discount ?? 0;
      }
      await insertIgnore(client, table, prepared, validCols);
    }
  }

  return { success: true };
}
