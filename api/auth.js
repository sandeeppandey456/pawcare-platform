import { getTursoClient } from './lib/turso.js';
import { ensureSchema } from './lib/schema.js';
import {
  hashPassword,
  verifyPassword,
  verifyLegacyPassword,
  createSession,
  destroySession,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  publicUser,
  isRateLimited,
  recordFailedAttempt,
  clearAttempts,
  isDemoEnabled,
  verifyDemoAccessKey,
  setDemoCookie,
  clearDemoCookie,
  wantsAppToken,
  currentDemoToken
} from './lib/auth.js';
import { applyCors } from './lib/cors.js';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;
// Public demo accounts (documented in the README). Their email/password login
// is only accepted on browsers where demo mode is enabled, so regular visitors
// cannot sign in with the published demo credentials.
const DEMO_ACCOUNT_EMAILS = new Set([
  'admin@pawcare.com',
  'vendor@pawstyle.com',
  'meera@kitchen.com',
  'sandeep@example.com',
  'priya@example.com'
]);

function badRequest(res, error) {
  return res.status(400).json({ success: false, error });
}

async function isBlocked(client, email, phone) {
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').replace(/\D/g, '');
  if (!cleanEmail && !cleanPhone) return false;

  const { rows } = await client.execute('SELECT type, value FROM blocked_list');
  return rows.some((row) => {
    const value = String(row.value || '').trim();
    if (row.type === 'email' && cleanEmail) return value.toLowerCase() === cleanEmail;
    if (row.type === 'phone' && cleanPhone) {
      const digits = value.replace(/\D/g, '');
      return digits.length > 0 && (cleanPhone.endsWith(digits) || digits.endsWith(cleanPhone));
    }
    return false;
  });
}

function newId(prefix) {
  return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

function initials(name) {
  return String(name || '')
    .trim()
    .split(/\s+/)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'U';
}

export default async function handler(req, res) {
  // Website requests are same-origin (cookie auth). The native app WebView is
  // allow-listed for bearer-token auth.
  res.setHeader('Cache-Control', 'no-store');
  applyCors(req, res);

  if (req.method === 'OPTIONS') return res.status(204).end();

  const client = getTursoClient();
  if (!client) {
    return res.status(503).json({ success: false, error: 'Database not configured' });
  }

  try {
    await ensureSchema(client);
    const action = req.query?.action;

    // -----------------------------------------------------------------------
    // GET /api/auth?action=me
    // -----------------------------------------------------------------------
    if (req.method === 'GET') {
      if (action !== 'me') return badRequest(res, 'Unsupported action');
      const user = await getSessionUser(client, req);
      return res.status(200).json({ success: true, user, demoEnabled: isDemoEnabled(req) });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ success: false, error: 'Method not allowed' });
    }

    const body = req.body || {};

    // -----------------------------------------------------------------------
    // POST /api/auth?action=logout
    // -----------------------------------------------------------------------
    if (action === 'logout') {
      await destroySession(client, req);
      clearSessionCookie(req, res);
      return res.status(200).json({ success: true });
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=login
    // -----------------------------------------------------------------------
    if (action === 'login') {
      const identifier = String(body.identifier ?? body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      if (!identifier || !password) return badRequest(res, 'Email and password are required');

      const rateKey = `${req.headers?.['x-forwarded-for'] || 'local'}:${identifier}`;
      if (isRateLimited(rateKey)) {
        return res.status(429).json({ success: false, error: 'Too many attempts. Please try again later.' });
      }

      const { rows } = await client.execute({
        sql: `SELECT * FROM users
              WHERE lower(email) = ? OR lower(vendorId) = ? OR lower(storeName) = ? OR lower(id) = ?
              LIMIT 1`,
        args: [identifier, identifier, identifier, identifier]
      });
      const user = rows[0];

      // Always run a hash comparison so response time does not reveal whether
      // the account exists.
      const storedHash = user?.password_hash || 'scrypt$0000$00';
      let valid = verifyPassword(password, storedHash);
      let needsPasswordUpgrade = false;
      if (user && !user.password_hash && user.password) {
        valid = verifyLegacyPassword(password, user.password);
        needsPasswordUpgrade = valid;
      }

      if (!user || !valid) {
        recordFailedAttempt(rateKey);
        return res.status(401).json({ success: false, error: 'Invalid email, Vendor ID, or password' });
      }
      if (DEMO_ACCOUNT_EMAILS.has(String(user.email || '').toLowerCase()) && !isDemoEnabled(req)) {
        recordFailedAttempt(rateKey);
        return res.status(401).json({ success: false, error: 'Invalid email, Vendor ID, or password' });
      }
      clearAttempts(rateKey);

      if (needsPasswordUpgrade) {
        // Upgrade legacy plaintext accounts in place and remove the plaintext.
        await client.execute({
          sql: 'UPDATE users SET password_hash = ?, password = NULL WHERE id = ?',
          args: [hashPassword(password), user.id]
        });
      }

      if (Number(user.isBlocked) === 1 || user.status === 'blocked') {
        return res.status(403).json({
          success: false,
          error: `This account has been suspended by an administrator.${user.blockedReason ? ' Reason: ' + user.blockedReason : ''}`
        });
      }
      if (await isBlocked(client, user.email, user.phone)) {
        return res.status(403).json({ success: false, error: 'This account has been suspended by an administrator.' });
      }

      const token = await createSession(client, user);
      setSessionCookie(req, res, token);
      const payload = { success: true, user: publicUser(user) };
      if (wantsAppToken(req)) payload.token = token;
      return res.status(200).json(payload);
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=signup  (pet parent accounts)
    // -----------------------------------------------------------------------
    if (action === 'signup') {
      const name = String(body.name ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      const phone = String(body.phone ?? '').trim();
      const city = String(body.city ?? 'Bangalore').trim() || 'Bangalore';

      if (!name) return badRequest(res, 'Name is required');
      if (!EMAIL_RE.test(email)) return badRequest(res, 'Please enter a valid email address');
      if (password.length < MIN_PASSWORD_LENGTH) {
        return badRequest(res, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      }
      if (await isBlocked(client, email, phone)) {
        return res.status(403).json({
          success: false,
          error: 'Registration blocked: This email address or phone number has been restricted by administrators.'
        });
      }

      const existing = await client.execute({
        sql: 'SELECT id FROM users WHERE lower(email) = ?',
        args: [email]
      });
      if (existing.rows.length > 0) {
        return res.status(409).json({ success: false, error: 'Email already registered' });
      }

      const id = newId('user_');
      const now = new Date().toISOString();
      const record = {
        id,
        name,
        email,
        password_hash: hashPassword(password),
        phone,
        city,
        avatar: initials(name),
        role: 'user',
        isBlocked: 0,
        status: 'active',
        createdAt: now,
        updatedAt: now
      };

      await client.execute({
        sql: `INSERT INTO users (id, name, email, password_hash, phone, city, avatar, role, isBlocked, status, createdAt, updatedAt)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [record.id, record.name, record.email, record.password_hash, record.phone, record.city,
          record.avatar, record.role, record.isBlocked, record.status, record.createdAt, record.updatedAt]
      });

      const token = await createSession(client, record);
      setSessionCookie(req, res, token);
      const payload = { success: true, user: publicUser(record) };
      if (wantsAppToken(req)) payload.token = token;
      return res.status(201).json(payload);
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=vendor-signup
    // -----------------------------------------------------------------------
    if (action === 'vendor-signup') {
      const storeName = String(body.storeName ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      const phone = String(body.phone ?? '').trim();
      const contactName = String(body.contactName ?? '').trim() || storeName;

      if (!storeName) return badRequest(res, 'Store name is required');
      if (!EMAIL_RE.test(email)) return badRequest(res, 'Please enter a valid business email');
      if (password.length < MIN_PASSWORD_LENGTH) {
        return badRequest(res, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      }
      if (await isBlocked(client, email, phone)) {
        return res.status(403).json({
          success: false,
          error: 'Registration blocked: This email address or phone number has been restricted by administrators.'
        });
      }

      const existing = await client.execute({
        sql: 'SELECT id FROM users WHERE lower(email) = ?',
        args: [email]
      });
      if (existing.rows.length > 0) {
        return res.status(409).json({ success: false, error: 'Email already registered' });
      }

      const id = newId('vnd_');
      const vendorId = 'VND-' + Math.floor(100000 + Math.random() * 900000);
      const now = new Date().toISOString();
      const record = {
        id,
        vendorId,
        name: contactName,
        email,
        password_hash: hashPassword(password),
        phone,
        city: String(body.city ?? 'Bangalore').trim() || 'Bangalore',
        role: 'vendor',
        storeName,
        businessType: String(body.businessType ?? 'Wearables & Clothes'),
        gstin: String(body.gstin ?? '').trim(),
        payoutUpi: String(body.payoutUpi ?? '').trim(),
        storeDescription: String(body.storeDescription ?? '').trim(),
        avatar: initials(storeName),
        isBlocked: 0,
        status: 'active',
        createdAt: now,
        updatedAt: now
      };

      await client.execute({
        sql: `INSERT INTO users
              (id, vendorId, name, email, password_hash, phone, city, role, storeName, businessType, gstin, payoutUpi, storeDescription, avatar, isBlocked, status, createdAt, updatedAt)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [record.id, record.vendorId, record.name, record.email, record.password_hash, record.phone,
          record.city, record.role, record.storeName, record.businessType, record.gstin, record.payoutUpi,
          record.storeDescription, record.avatar, record.isBlocked, record.status, record.createdAt, record.updatedAt]
      });

      const token = await createSession(client, record);
      setSessionCookie(req, res, token);
      const payload = { success: true, user: publicUser(record) };
      if (wantsAppToken(req)) payload.token = token;
      return res.status(201).json(payload);
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=admin-create-user  (admin only, no session switch)
    // -----------------------------------------------------------------------
    if (action === 'admin-create-user') {
      const admin = await getSessionUser(client, req);
      if (!admin || admin.role !== 'admin') {
        return res.status(403).json({ success: false, error: 'Administrator access required' });
      }

      const name = String(body.name ?? '').trim();
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      const phone = String(body.phone ?? '').trim();
      const city = String(body.city ?? 'Bangalore').trim() || 'Bangalore';
      const role = ['user', 'vendor', 'admin'].includes(body.role) ? body.role : 'user';
      const storeName = String(body.storeName ?? '').trim();

      if (!name) return badRequest(res, 'Name is required');
      if (!EMAIL_RE.test(email)) return badRequest(res, 'Please enter a valid email address');
      if (password.length < MIN_PASSWORD_LENGTH) {
        return badRequest(res, `Password must be at least ${MIN_PASSWORD_LENGTH} characters`);
      }
      if (await isBlocked(client, email, phone)) {
        return res.status(403).json({
          success: false,
          error: 'Registration blocked: This email address or phone number has been restricted by administrators.'
        });
      }

      const existing = await client.execute({
        sql: 'SELECT id FROM users WHERE lower(email) = ?',
        args: [email]
      });
      if (existing.rows.length > 0) {
        return res.status(409).json({ success: false, error: 'Email already registered' });
      }

      const id = newId(role === 'vendor' ? 'vnd_' : 'user_');
      const vendorId = role === 'vendor' ? 'VND-' + Math.floor(100000 + Math.random() * 900000) : null;
      const now = new Date().toISOString();
      const record = {
        id,
        vendorId,
        name,
        email,
        password_hash: hashPassword(password),
        phone,
        city,
        avatar: initials(storeName || name),
        role,
        storeName: storeName || null,
        isBlocked: 0,
        status: 'active',
        createdAt: now,
        updatedAt: now
      };

      await client.execute({
        sql: `INSERT INTO users
              (id, vendorId, name, email, password_hash, phone, city, avatar, role, storeName, isBlocked, status, createdAt, updatedAt)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [record.id, record.vendorId, record.name, record.email, record.password_hash, record.phone,
          record.city, record.avatar, record.role, record.storeName, record.isBlocked, record.status,
          record.createdAt, record.updatedAt]
      });

      return res.status(201).json({ success: true, user: publicUser(record) });
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=demo-activate  (unlock demo mode for this browser)
    // -----------------------------------------------------------------------
    if (action === 'demo-activate') {
      if (!process.env.DEMO_ACCESS_KEY && process.env.DEMO_MODE !== 'true') {
        return res.status(403).json({ success: false, error: 'Demo access is not configured on this deployment' });
      }
      if (process.env.DEMO_MODE === 'true') {
        const payload = { success: true, demoEnabled: true };
        if (wantsAppToken(req)) payload.demoToken = null;
        return res.status(200).json(payload);
      }
      const rateKey = `demo-activate:${req.headers?.['x-forwarded-for'] || 'local'}`;
      if (isRateLimited(rateKey)) {
        return res.status(429).json({ success: false, error: 'Too many attempts. Please try again later.' });
      }
      if (!verifyDemoAccessKey(String(body.key ?? ''))) {
        recordFailedAttempt(rateKey);
        return res.status(403).json({ success: false, error: 'Invalid demo access key' });
      }
      clearAttempts(rateKey);
      setDemoCookie(req, res);
      const payload = { success: true, demoEnabled: true };
      if (wantsAppToken(req)) payload.demoToken = currentDemoToken();
      return res.status(200).json(payload);
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=demo-deactivate  (disable demo mode on this browser)
    // -----------------------------------------------------------------------
    if (action === 'demo-deactivate') {
      clearDemoCookie(req, res);
      return res.status(200).json({ success: true, demoEnabled: process.env.DEMO_MODE === 'true' });
    }

    // -----------------------------------------------------------------------
    // POST /api/auth?action=demo-login  (DEMO_MODE=true or activated browser)
    // -----------------------------------------------------------------------
    if (action === 'demo-login') {
      if (!isDemoEnabled(req)) {
        return res.status(403).json({ success: false, error: 'Demo login is disabled on this deployment.' });
      }
      const email = String(body.email ?? '').trim().toLowerCase();
      const { rows } = await client.execute({
        sql: 'SELECT * FROM users WHERE lower(email) = ? LIMIT 1',
        args: [email]
      });
      const user = rows[0];
      if (!user || Number(user.isBlocked) === 1 || user.status === 'blocked') {
        return res.status(401).json({ success: false, error: 'Demo account unavailable' });
      }
      if (await isBlocked(client, user.email, user.phone)) {
        return res.status(403).json({ success: false, error: 'This account has been suspended by an administrator.' });
      }
      const token = await createSession(client, user);
      setSessionCookie(req, res, token);
      const payload = { success: true, user: publicUser(user) };
      if (wantsAppToken(req)) payload.token = token;
      return res.status(200).json(payload);
    }

    return badRequest(res, 'Invalid auth action');
  } catch (error) {
    console.error('Auth error:', error);
    return res.status(500).json({ success: false, error: 'Internal server error' });
  }
}
