import { getTursoClient } from './lib/turso.js';
import {
  ALL_TABLES,
  USER_SCOPED_TABLES,
  ADMIN_ONLY_TABLES,
  JSON_FIELDS,
  BOOL_FIELDS,
  ensureSchema
} from './lib/schema.js';
import { getSessionUser, publicUser, hashPassword } from './lib/auth.js';
import { applyCors } from './lib/cors.js';

// Tables that only administrators may modify through this endpoint.
const ADMIN_WRITE_TABLES = ['doctors', 'hospitals', 'places', 'food_suppliers', 'cremation', 'boarding', 'users', 'blocked_list'];
// Tables where a logged-in user may create rows and manage their own rows.
const COMMUNITY_TABLES = ['lost_found', 'stray_reports', 'reviews', 'adoption'];

function parseRow(row) {
  if (!row) return row;
  const parsed = { ...row };
  for (const field of JSON_FIELDS) {
    if (parsed[field] && typeof parsed[field] === 'string') {
      try {
        parsed[field] = JSON.parse(parsed[field]);
      } catch {
        // leave as-is
      }
    }
  }
  for (const field of BOOL_FIELDS) {
    if (parsed[field] !== undefined) parsed[field] = Boolean(Number(parsed[field]));
  }
  return parsed;
}

function serializeRow(record) {
  for (const f of JSON_FIELDS) {
    if (record[f] !== undefined && record[f] !== null && typeof record[f] !== 'string') {
      record[f] = JSON.stringify(record[f]);
    }
  }
  for (const f of BOOL_FIELDS) {
    if (record[f] !== undefined) record[f] = record[f] ? 1 : 0;
  }
  return record;
}

function parseOrderItems(row) {
  try {
    const raw = row?.items;
    if (Array.isArray(raw)) return raw;
    if (typeof raw === 'string') {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    }
  } catch {
    // ignore malformed items
  }
  return [];
}

function orderHasVendorItem(row, user) {
  if (!row || !user) return false;
  const vendorIds = new Set([user.id, user.vendorId].filter(Boolean));
  return parseOrderItems(row).some((item) => {
    if (!item || typeof item !== 'object') return false;
    return (
      (item.vendorId && vendorIds.has(item.vendorId)) ||
      (item.vendorCode && vendorIds.has(item.vendorCode))
    );
  });
}

function canRead(table, user) {
  if (ADMIN_ONLY_TABLES.includes(table)) return user?.role === 'admin';
  return true;
}

function canCreate(table, user) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (USER_SCOPED_TABLES.includes(table)) return true;
  if (COMMUNITY_TABLES.includes(table)) return true;
  if (table === 'products') return user.role === 'vendor';
  return false;
}

function canModifyRow(table, user, existingRow) {
  if (!user) return false;
  if (user.role === 'admin') return true;
  if (ADMIN_WRITE_TABLES.includes(table)) return false;

  if (table === 'products') {
    if (user.role !== 'vendor') return false;
    return existingRow?.vendorId === user.id || existingRow?.vendorId === user.vendorId;
  }

  if (USER_SCOPED_TABLES.includes(table) || COMMUNITY_TABLES.includes(table)) {
    // A row with no owner can be managed by any signed-in user (legacy seeds).
    if (!existingRow?.userId) return true;
    return existingRow.userId === user.id;
  }

  return false;
}

export default async function handler(req, res) {
  // Same-origin cookie auth for the website; bearer-token auth for the
  // allow-listed Capacitor app origin.
  res.setHeader('Cache-Control', 'no-store');
  applyCors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();

  const client = getTursoClient();
  if (!client) {
    return res.status(503).json({ error: 'Database not configured' });
  }

  const { table, id, city } = req.query || {};
  if (!ALL_TABLES.includes(table)) {
    return res.status(400).json({ error: 'Invalid or unauthorized table' });
  }

  try {
    await ensureSchema(client);
    const user = await getSessionUser(client, req);

    // -----------------------------------------------------------------------
    // GET
    // -----------------------------------------------------------------------
    if (req.method === 'GET') {
      if (!canRead(table, user)) {
        return res.status(403).json({ error: 'Administrator access required' });
      }

      if (id) {
        const result = await client.execute({ sql: `SELECT * FROM ${table} WHERE id = ?`, args: [id] });
        if (result.rows.length === 0) return res.status(404).json({ error: 'Record not found' });

        if (USER_SCOPED_TABLES.includes(table) && user?.role !== 'admin') {
          const row = result.rows[0];
          if (table === 'orders' && user?.role === 'vendor') {
            if (!orderHasVendorItem(row, user)) {
              return res.status(403).json({ error: 'Forbidden' });
            }
          } else if (!user || (row.userId && row.userId !== user.id)) {
            return res.status(403).json({ error: 'Forbidden' });
          }
        }
        const row = result.rows[0];
        return res.status(200).json(table === 'users' ? publicUser(row) : parseRow(row));
      }

      const where = [];
      const args = [];

      if (USER_SCOPED_TABLES.includes(table)) {
        const vendorOrderView = table === 'orders' && user?.role === 'vendor';
        if (user?.role !== 'admin' && !vendorOrderView) {
          if (!user) return res.status(401).json({ error: 'Login required' });
          where.push('userId = ?');
          args.push(user.id);
        }
      }

      if (city && city !== 'All' &&
          ['doctors', 'hospitals', 'adoption', 'boarding', 'places', 'food_suppliers', 'cremation'].includes(table)) {
        where.push('city = ?');
        args.push(city);
      }

      let sql = `SELECT * FROM ${table}`;
      if (where.length > 0) sql += ' WHERE ' + where.join(' AND ');
      if (['bookings', 'orders', 'stray_reports', 'lost_found'].includes(table)) {
        sql += ' ORDER BY rowid DESC';
      }

      const result = await client.execute({ sql, args });
      let rows = result.rows;
      if (table === 'orders' && user?.role === 'vendor') {
        // Vendors only see orders that contain one of their products.
        rows = rows.filter((row) => orderHasVendorItem(row, user));
      }
      rows = rows.map((row) => (table === 'users' ? publicUser(row) : parseRow(row)));
      return res.status(200).json(rows);
    }

    // -----------------------------------------------------------------------
    // POST (create or update)
    // -----------------------------------------------------------------------
    if (req.method === 'POST') {
      const body = req.body;
      if (!body || typeof body !== 'object' || Array.isArray(body)) {
        return res.status(400).json({ error: 'Missing or invalid request body' });
      }

      const rowId = typeof body.id === 'string' && body.id.trim()
        ? body.id.trim()
        : 'id_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

      // Load the existing row (if any) for authorisation checks.
      const existingRes = await client.execute({ sql: `SELECT * FROM ${table} WHERE id = ?`, args: [rowId] });
      const existing = existingRes.rows[0] || null;

      const isVendorOrderUpdate = table === 'orders' && user?.role === 'vendor' &&
        existing && orderHasVendorItem(existing, user);

      if (!existing) {
        if (!canCreate(table, user)) {
          return res.status(403).json({ error: user ? 'Forbidden' : 'Login required' });
        }
      } else {
        const isSelfProfileUpdate = table === 'users' && user && user.role !== 'admin' && existing.id === user.id;
        if (!isSelfProfileUpdate && !isVendorOrderUpdate && !canModifyRow(table, user, existing)) {
          return res.status(403).json({ error: 'Forbidden' });
        }
      }

      const now = new Date().toISOString();
      const record = { ...body, id: rowId, updatedAt: now };

      // Vendors may only advance the status of orders that include their items.
      if (isVendorOrderUpdate) {
        const status = String(body.status ?? '');
        if (!['Processing', 'Shipped', 'Delivered', 'Cancelled'].includes(status)) {
          return res.status(400).json({ error: 'Invalid order status' });
        }
        for (const key of Object.keys(record)) {
          if (!['id', 'status', 'updatedAt'].includes(key)) delete record[key];
        }
        record.status = status;
      }

      // Never let a client write password hashes directly. An admin-supplied
      // `password` is hashed; everything else is discarded.
      delete record.password;
      if (table === 'users') {
        const isAdmin = user?.role === 'admin';
        const isSelf = existing && user && existing.id === user.id;
        if (!isAdmin && !isSelf) return res.status(403).json({ error: 'Forbidden' });

        if (isAdmin) {
          if (typeof body.password === 'string' && body.password.length >= 6) {
            record.password_hash = hashPassword(body.password);
          } else if (body.password !== undefined) {
            delete record.password_hash;
          }
          delete record.passwordHash;
        } else {
          // Non-admins may only update their own non-privileged profile fields.
          const SELF_FIELDS = ['name', 'phone', 'city', 'avatar', 'storeName', 'businessType', 'gstin', 'payoutUpi', 'storeDescription'];
          for (const key of Object.keys(record)) {
            if (key !== 'id' && key !== 'updatedAt' && !SELF_FIELDS.includes(key)) {
              delete record[key];
            }
          }
        }
      }

      // Rows belonging to a user are always attached to the session user.
      if ((USER_SCOPED_TABLES.includes(table) || COMMUNITY_TABLES.includes(table)) && user?.role !== 'admin') {
        if (!existing) record.userId = user.id;
      }

      // Restrict privileged fields on products to the owning vendor.
      if (table === 'products' && user?.role === 'vendor') {
        if (!existing) {
          record.vendorId = user.id;
          record.vendorCode = user.vendorId || user.id;
        } else {
          delete record.vendorId;
          delete record.vendorCode;
        }
      }

      if (!existing && !record.createdAt) record.createdAt = now;

      const colInfo = await client.execute(`PRAGMA table_info(${table})`);
      const validCols = new Set(colInfo.rows.map((r) => r.name));

      const safeRecord = {};
      for (const [key, value] of Object.entries(serializeRow(record))) {
        if (validCols.has(key) && key !== 'password') safeRecord[key] = value;
      }

      const columns = Object.keys(safeRecord);
      if (columns.length === 0) {
        return res.status(400).json({ error: 'No valid table columns in payload' });
      }

      // Real upsert: only the supplied columns are overwritten. Unlike
      // INSERT OR REPLACE this preserves fields the client did not send.
      const updateCols = columns.filter((c) => c !== 'id');
      const placeholders = columns.map(() => '?').join(', ');
      const conflictClause = updateCols.length > 0
        ? `ON CONFLICT(id) DO UPDATE SET ${updateCols.map((c) => `${c} = excluded.${c}`).join(', ')}`
        : 'ON CONFLICT(id) DO NOTHING';

      await client.execute({
        sql: `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) ${conflictClause}`,
        args: Object.values(safeRecord)
      });

      const saved = table === 'users' ? publicUser(safeRecord) : parseRow(safeRecord);
      return res.status(200).json({ success: true, record: saved });
    }

    // -----------------------------------------------------------------------
    // DELETE
    // -----------------------------------------------------------------------
    if (req.method === 'DELETE') {
      if (!id) return res.status(400).json({ error: 'Missing id query parameter for deletion' });

      const existingRes = await client.execute({ sql: `SELECT * FROM ${table} WHERE id = ?`, args: [id] });
      const existing = existingRes.rows[0] || null;
      if (!existing) return res.status(404).json({ error: 'Record not found' });

      if (!canModifyRow(table, user, existing)) {
        return res.status(403).json({ error: user ? 'Forbidden' : 'Login required' });
      }

      await client.execute({ sql: `DELETE FROM ${table} WHERE id = ?`, args: [id] });
      return res.status(200).json({ success: true, deleted: id });
    }

    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error(`Error querying ${table}:`, error);
    return res.status(500).json({ error: 'Database query error' });
  }
}
