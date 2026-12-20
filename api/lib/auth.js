// ==========================================
// PAWCARE - Server-side authentication helpers
// ==========================================
import crypto from 'node:crypto';

const SESSION_COOKIE = 'pawcare_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days
const DEMO_COOKIE = 'pawcare_demo';
const DEMO_TTL_MS = 1000 * 60 * 60 * 24 * 365; // 1 year

// ---------------------------------------------------------------------------
// Password hashing (scrypt, per-user random salt, constant-time compare)
// ---------------------------------------------------------------------------

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hash] = parts;
  let expected;
  try {
    expected = Buffer.from(hash, 'hex');
  } catch {
    return false;
  }
  if (expected.length === 0) return false;
  const actual = crypto.scryptSync(String(password), salt, expected.length);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

/**
 * Constant-time check against a legacy plaintext password column. Only used
 * once to upgrade old accounts to scrypt hashes on their next successful login.
 */
export function verifyLegacyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const actual = Buffer.from(String(password));
  const expected = Buffer.from(stored);
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

// ---------------------------------------------------------------------------
// Session tokens
// ---------------------------------------------------------------------------

export function generateToken() {
  return crypto.randomBytes(32).toString('hex');
}

export function parseCookies(req) {
  const header = req.headers?.cookie || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) out[key] = decodeURIComponent(val);
  }
  return out;
}

/**
 * The native app authenticates with `Authorization: Bearer <token>` because
 * cross-origin cookies are unreliable inside a WebView. The website keeps
 * using the HttpOnly cookie. Bearer wins when both are present.
 */
export function getRequestToken(req) {
  const header = String(req.headers?.authorization || '').trim();
  const match = /^Bearer\s+([A-Za-z0-9_-]{16,128})$/i.exec(header);
  if (match) return match[1];
  return parseCookies(req)[SESSION_COOKIE] || null;
}

/**
 * The native app asks for the raw session token in the JSON response by
 * sending this header. Websites never receive it, keeping the cookie HttpOnly.
 */
export function wantsAppToken(req) {
  return String(req.headers?.['x-pawcare-client'] || '').toLowerCase() === 'native';
}

function isHttps(req) {
  return (
    req.headers?.['x-forwarded-proto'] === 'https' ||
    process.env.VERCEL_ENV === 'production'
  );
}

export function setSessionCookie(req, res, token) {
  const parts = [
    `${SESSION_COOKIE}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function clearSessionCookie(req, res) {
  const parts = [`${SESSION_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

// ---------------------------------------------------------------------------
// Per-browser demo access
// ---------------------------------------------------------------------------
// DEMO_MODE=true enables demo sign-in for every visitor (dev/demo servers).
// On a public deployment, leave DEMO_MODE unset and configure a secret
// DEMO_ACCESS_KEY. Visiting the activation link once stores an HttpOnly cookie
// in that one browser; everyone else still has to sign up normally.

function demoCookieValue(key) {
  return crypto.createHash('sha256').update('pawcare-demo:' + key).digest('hex');
}

export function isDemoEnabled(req) {
  if (process.env.DEMO_MODE === 'true') return true;
  const key = process.env.DEMO_ACCESS_KEY;
  if (!key || key.length < 16) return false;
  const headerValue = req.headers?.['x-pawcare-demo'];
  const supplied = (typeof headerValue === 'string' && headerValue.trim()) || parseCookies(req)[DEMO_COOKIE];
  if (!supplied) return false;
  const expected = demoCookieValue(key);
  return (
    supplied.length === expected.length &&
    crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))
  );
}

/**
 * Token the native app can store and send as `X-PawCare-Demo`. It is the same
 * value as the HttpOnly demo cookie (derived from the secret key), so it can
 * only be obtained by activating with DEMO_ACCESS_KEY first.
 */
export function currentDemoToken() {
  const key = process.env.DEMO_ACCESS_KEY;
  if (!key || key.length < 16) return null;
  return demoCookieValue(key);
}

export function verifyDemoAccessKey(key) {
  const expected = process.env.DEMO_ACCESS_KEY;
  if (!expected || expected.length < 16) return false;
  if (typeof key !== 'string' || key.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(key), Buffer.from(expected));
}

export function setDemoCookie(req, res) {
  const key = process.env.DEMO_ACCESS_KEY;
  if (!key) return false;
  const parts = [
    `${DEMO_COOKIE}=${encodeURIComponent(demoCookieValue(key))}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${Math.floor(DEMO_TTL_MS / 1000)}`
  ];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
  return true;
}

export function clearDemoCookie(req, res) {
  const parts = [`${DEMO_COOKIE}=`, 'Path=/', 'HttpOnly', 'SameSite=Lax', 'Max-Age=0'];
  if (isHttps(req)) parts.push('Secure');
  res.setHeader('Set-Cookie', parts.join('; '));
}

export async function createSession(client, user) {
  const token = generateToken();
  const now = Date.now();
  await client.execute({
    sql: 'INSERT INTO sessions (token, userId, role, createdAt, expiresAt) VALUES (?, ?, ?, ?, ?)',
    args: [
      token,
      user.id,
      user.role || 'user',
      new Date(now).toISOString(),
      new Date(now + SESSION_TTL_MS).toISOString()
    ]
  });
  return token;
}

export async function destroySession(client, req) {
  const token = getRequestToken(req);
  if (!token) return;
  await client.execute({ sql: 'DELETE FROM sessions WHERE token = ?', args: [token] });
}

/**
 * Returns { token, userId, role } for a valid, unexpired session, or null.
 */
export async function getSession(client, req) {
  const token = getRequestToken(req);
  if (!token) return null;

  const result = await client.execute({
    sql: 'SELECT token, userId, role, expiresAt FROM sessions WHERE token = ?',
    args: [token]
  });
  const row = result.rows[0];
  if (!row) return null;

  if (Date.parse(row.expiresAt) < Date.now()) {
    await client.execute({ sql: 'DELETE FROM sessions WHERE token = ?', args: [token] });
    return null;
  }

  return { token: row.token, userId: row.userId, role: row.role };
}

/**
 * Load the account for a session and confirm it has not been suspended.
 */
export async function getSessionUser(client, req) {
  const session = await getSession(client, req);
  if (!session) return null;

  const result = await client.execute({
    sql: 'SELECT * FROM users WHERE id = ?',
    args: [session.userId]
  });
  const user = result.rows[0];
  if (!user) return null;
  if (Number(user.isBlocked) === 1 || user.status === 'blocked') return null;

  return publicUser(user);
}

/**
 * Shape a users row for the client: never include password_hash.
 */
export function publicUser(row) {
  if (!row) return null;
  const { password_hash: _hash, password: _legacy, ...safe } = row;
  if (typeof safe.customItems === 'string') {
    try {
      safe.customItems = JSON.parse(safe.customItems);
    } catch {
      safe.customItems = [];
    }
  }
  if (safe.isBlocked !== undefined) safe.isBlocked = Boolean(Number(safe.isBlocked));
  return safe;
}

// ---------------------------------------------------------------------------
// Best-effort login throttling (per warm serverless instance)
// ---------------------------------------------------------------------------

const attempts = new Map();
const MAX_ATTEMPTS = 10;
const WINDOW_MS = 1000 * 60 * 10;

export function isRateLimited(key) {
  const entry = attempts.get(key);
  if (!entry) return false;
  if (Date.now() - entry.first > WINDOW_MS) {
    attempts.delete(key);
    return false;
  }
  return entry.count >= MAX_ATTEMPTS;
}

export function recordFailedAttempt(key) {
  const entry = attempts.get(key);
  if (!entry || Date.now() - entry.first > WINDOW_MS) {
    attempts.set(key, { count: 1, first: Date.now() });
  } else {
    entry.count += 1;
  }
}

export function clearAttempts(key) {
  attempts.delete(key);
}
