// ==========================================
// PAWCARE - LocalStorage & Cloud Database Layer
// Supports Multi-Role (Admin, Vendor, User),
// Subcategories, Google Reviews, and Cloud Sync
// ==========================================
//
// Security model
// --------------
// * Real authentication + persistence happens on the server (/api/auth,
//   /api/data) using scrypt password hashes and an HttpOnly session cookie.
// * localStorage is a local cache so the app keeps working offline and as a
//   static demo. Local demo accounts only ever store password *hashes*.
// * User rows are never synced from the cloud into the browser.

import * as seed from '../api/lib/seed-data.js';
import { DEMO_USERS } from './data/demo-users.js';
import { hashPassword } from './lib/hash.js';
import { apiBase, isNativeApp } from './lib/platform.js';

const DB_PREFIX = 'pawcare_';
const SCHEMA_VERSION = 'v3';

// ---------------------------------------------------------------------------
// Demo mode flag
// ---------------------------------------------------------------------------
export function isDemoMode() {
  try {
    if (import.meta.env?.DEV) return true;
    if (import.meta.env?.VITE_DEMO_MODE === 'true') return true;
  } catch {
    // ignore
  }
  return dbGet('demoEnabled') === true;
}

// ---------------------------------------------------------------------------
// Storage primitives
// ---------------------------------------------------------------------------
export function dbGet(key) {
  try {
    const data = localStorage.getItem(DB_PREFIX + key);
    return data ? JSON.parse(data) : null;
  } catch {
    return null;
  }
}

export function dbSet(key, value) {
  try {
    localStorage.setItem(DB_PREFIX + key, JSON.stringify(value));
    return true;
  } catch (err) {
    console.warn('PawCare: could not persist', key, err);
    return false;
  }
}

export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function nowIso() {
  return new Date().toISOString();
}

function stamp(record) {
  return { ...record, updatedAt: nowIso() };
}

// Re-export seed constants for easy reference
export const SEED_DOCTORS = seed.SEED_DOCTORS;
export const SEED_HOSPITALS = seed.SEED_HOSPITALS;
export const SEED_PRODUCTS = seed.SEED_PRODUCTS;
export const SEED_ADOPTION = seed.SEED_ADOPTION;
export const SEED_BOARDING = seed.SEED_BOARDING;
export const SEED_PLACES = seed.SEED_PLACES;
export const SEED_FOOD_SUPPLIERS = seed.SEED_FOOD_SUPPLIERS;
export const SEED_CREMATION = seed.SEED_CREMATION;
export const SEED_VACCINATIONS = seed.SEED_VACCINATIONS;
export const SEED_VET_VISITS = seed.SEED_VET_VISITS;
export const SEED_ORDERS = seed.SEED_ORDERS || [];
export const SEED_REVIEWS = seed.SEED_REVIEWS || [];

export const SEED_LOST_FOUND = [
  { id: 'lf1', type: 'lost', petType: 'Dog', breed: 'Golden Retriever', name: 'Buddy', description: 'Lost near MG Road, Bangalore. Golden Retriever, male, wearing a red collar with name tag. Very friendly.', location: 'MG Road, Bangalore', date: '2024-10-20', contactName: 'Rahul Mehta', contactPhone: '9876501234', image: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=400&h=300&fit=crop', status: 'active', userId: 'user1' },
  { id: 'lf2', type: 'found', petType: 'Cat', breed: 'Persian', name: 'Unknown', description: 'Found a white Persian cat near Indiranagar park. Well-groomed, seems domesticated. Has a blue collar.', location: 'Indiranagar, Bangalore', date: '2024-10-22', contactName: 'Sneha Patil', contactPhone: '9876501235', image: 'https://images.unsplash.com/photo-1574158622682-e40e69881006?w=400&h=300&fit=crop', status: 'active', userId: 'user2' },
  { id: 'lf3', type: 'lost', petType: 'Dog', breed: 'Labrador', name: 'Rocky', description: 'Black Labrador lost near Central Park during morning walk. Has a microchip. Reward offered.', location: 'Central Park, Delhi', date: '2024-10-18', contactName: 'Amit Joshi', contactPhone: '9876501236', image: 'https://images.unsplash.com/photo-1605568427561-40dd23c2acea?w=400&h=300&fit=crop', status: 'active' },
  { id: 'lf4', type: 'found', petType: 'Dog', breed: 'Indian Spitz', name: 'Unknown', description: 'Found a white Spitz puppy wandering near bus stand. Looks about 3-4 months old. No collar.', location: 'Majestic, Bangalore', date: '2024-10-24', contactName: 'Deepa Rao', contactPhone: '9876501237', image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=300&fit=crop', status: 'active' },
];

export const SEED_STRAY_REPORTS = [
  { id: 'str1', animalType: 'Dog', description: 'Pack of 5-6 stray dogs near the school area. Need shelter assistance.', location: 'HSR Layout, Bangalore', area: 'HSR Layout Sector 2', date: '2024-10-22', reportedBy: 'Kiran Kumar', status: 'reported', urgency: 'high', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop' },
  { id: 'str2', animalType: 'Cow', description: 'Injured cow lying on the main road. Leg wound needs vet treatment.', location: 'Jayanagar, Bangalore', area: 'Jayanagar 4th Block', date: '2024-10-23', reportedBy: 'Lakshmi Devi', status: 'in_progress', urgency: 'critical', image: 'https://images.unsplash.com/photo-1570042225831-d98fa7577f1e?w=400&h=300&fit=crop' },
  { id: 'str3', animalType: 'Cat', description: 'Abandoned stray kittens found in box near park. Looking for foster.', location: 'Whitefield, Bangalore', area: 'Whitefield Main Road', date: '2024-10-24', reportedBy: 'Ananya Singh', status: 'reported', urgency: 'medium', image: 'https://images.unsplash.com/photo-1526336024174-e58f5cdd8e13?w=400&h=300&fit=crop' },
];

export const CITIES = ['Bangalore', 'Mumbai', 'Delhi', 'Hyderabad', 'Chennai', 'Pune', 'Kolkata', 'Coorg', 'Ooty'];

// ===========================================================================
// INITIALIZATION & MIGRATIONS
// ===========================================================================

function seedIfMissing(key, data) {
  if (dbGet(key) === null) dbSet(key, data);
}

/**
 * Bring a legacy browser's plaintext passwords into the hashed format.
 */
function migrateLocalPasswords() {
  const users = dbGet('users');
  if (!Array.isArray(users)) return;
  let changed = false;
  for (const user of users) {
    if (user && user.password !== undefined) {
      if (!user.passwordHash && user.password) {
        user.passwordHash = hashPassword(user.password);
      }
      delete user.password;
      changed = true;
    }
  }
  if (changed) dbSet('users', users);
}

export async function initDB() {
  // 1. Seed only tables that do not exist yet. Existing data is never wiped.
  seedIfMissing('users', DEMO_USERS);
  seedIfMissing('doctors', seed.SEED_DOCTORS);
  seedIfMissing('hospitals', seed.SEED_HOSPITALS);
  seedIfMissing('products', seed.SEED_PRODUCTS);
  seedIfMissing('lostFound', SEED_LOST_FOUND);
  seedIfMissing('strayReports', SEED_STRAY_REPORTS);
  seedIfMissing('adoption', seed.SEED_ADOPTION);
  seedIfMissing('boarding', seed.SEED_BOARDING);
  seedIfMissing('places', seed.SEED_PLACES);
  seedIfMissing('foodSuppliers', seed.SEED_FOOD_SUPPLIERS);
  seedIfMissing('cremation', seed.SEED_CREMATION);
  seedIfMissing('vaccinations', seed.SEED_VACCINATIONS);
  seedIfMissing('vetVisits', seed.SEED_VET_VISITS);
  seedIfMissing('bookings', []);
  seedIfMissing('orders', SEED_ORDERS);
  seedIfMissing('reviews', SEED_REVIEWS);
  seedIfMissing('cities', CITIES);
  seedIfMissing('selectedCity', 'Bangalore');
  seedIfMissing('blocked_list', []);

  // 2. Migrations (run on every boot; each one is idempotent).
  migrateLocalPasswords();

  // Move the legacy shared cart to the guest cart.
  const legacyCart = dbGet('cart');
  if (dbGet('cart:guest') === null && Array.isArray(legacyCart)) {
    dbSet('cart:guest', legacyCart);
  }
  if (legacyCart !== null) {
    try { localStorage.removeItem(DB_PREFIX + 'cart'); } catch { /* ignore */ }
  }

  dbSet('db_version', SCHEMA_VERSION);

  // 3. Restore the server session before the first render, then sync data in
  //    the background. Failures are swallowed (offline/demo mode).
  try {
    await hydrateSession();
  } catch {
    // offline — keep the cached session
  }
  syncWithCloud();
  flushOutbox();

  if (typeof window !== 'undefined') {
    window.addEventListener('online', () => { flushOutbox(); });
  }
}

// ===========================================================================
// API TRANSPORT (website: same-origin cookies, app: bearer token)
// ===========================================================================
const SESSION_TOKEN_KEY = 'sessionToken';
const DEMO_TOKEN_KEY = 'demoToken';

function readToken(key) {
  const value = dbGet(key);
  return typeof value === 'string' && value ? value : null;
}

function storeToken(key, value) {
  try {
    if (value) dbSet(key, value);
    else localStorage.removeItem(DB_PREFIX + key);
  } catch {
    // ignore storage failures
  }
}

function apiFetch(path, options = {}) {
  const native = isNativeApp();
  const headers = { ...(options.headers || {}) };
  if (native) {
    headers['X-PawCare-Client'] = 'native';
    const sessionToken = readToken(SESSION_TOKEN_KEY);
    if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
    const demoToken = readToken(DEMO_TOKEN_KEY);
    if (demoToken) headers['X-PawCare-Demo'] = demoToken;
  }
  let signal = options.signal;
  if (!signal && typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    signal = AbortSignal.timeout(12000);
  }
  return fetch(`${apiBase()}${path}`, {
    ...options,
    headers,
    signal,
    credentials: native ? 'omit' : 'include'
  });
}

// ===========================================================================
// API TRANSPORT + OFFLINE OUTBOX
// ===========================================================================

const OUTBOX_KEY = 'outbox';

function readOutbox() {
  const list = dbGet(OUTBOX_KEY);
  return Array.isArray(list) ? list : [];
}

function writeOutbox(list) {
  dbSet(OUTBOX_KEY, list.slice(-200));
}

function enqueueOutbox(op) {
  const list = readOutbox().filter((x) => !(x.table === op.table && x.id === op.id));
  list.push(op);
  writeOutbox(list);
}

/**
 * Send a row to the server. Returns true when the operation should not be
 * retried (success, or a permanent 4xx rejection), false on transient failure.
 */
async function sendSave(table, data) {
  try {
    const res = await apiFetch(`/api/data?table=${encodeURIComponent(table)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return res.ok || (res.status >= 400 && res.status < 500);
  } catch {
    return false;
  }
}

async function sendDelete(table, id) {
  try {
    const res = await apiFetch(`/api/data?table=${encodeURIComponent(table)}&id=${encodeURIComponent(id)}`, {
      method: 'DELETE'
    });
    return res.ok || (res.status >= 400 && res.status < 500);
  } catch {
    return false;
  }
}

let flushing = false;

/**
 * Retry queued writes that failed while offline. Called on boot and when the
 * browser comes back online.
 */
export async function flushOutbox() {
  if (flushing) return;
  flushing = true;
  try {
    const pending = readOutbox();
    if (pending.length === 0) return;
    const remaining = [];
    for (const op of pending) {
      const ok = op.action === 'delete'
        ? await sendDelete(op.table, op.id)
        : await sendSave(op.table, op.data);
      if (!ok) remaining.push(op);
    }
    writeOutbox(remaining);
  } finally {
    flushing = false;
  }
}

export async function cloudSave(table, data) {
  const record = data.updatedAt ? data : stamp(data);
  const ok = await sendSave(table, record);
  if (!ok) enqueueOutbox({ action: 'save', table, id: record.id, data: record, at: Date.now() });
  return ok;
}

export async function cloudDelete(table, id) {
  const ok = await sendDelete(table, id);
  if (!ok) enqueueOutbox({ action: 'delete', table, id, at: Date.now() });
  return ok;
}

/**
 * Merge cloud rows into a local list. The copy with the newer `updatedAt`
 * wins; ties favour the cloud copy.
 */
export function mergeById(local, remote) {
  const map = new Map();
  for (const item of local || []) {
    if (item && item.id) map.set(item.id, item);
  }
  for (const item of remote || []) {
    if (!item || !item.id) continue;
    const existing = map.get(item.id);
    if (!existing) {
      map.set(item.id, item);
      continue;
    }
    const localTime = Date.parse(existing.updatedAt || '') || 0;
    const remoteTime = Date.parse(item.updatedAt || '') || 0;
    if (remoteTime >= localTime) map.set(item.id, item);
  }
  return Array.from(map.values());
}

// Tables that may be pulled into the browser cache. `users` is intentionally
// absent: account rows (even without hashes) are never bulk-synced.
const SYNC_TABLES = {
  doctors: 'doctors',
  hospitals: 'hospitals',
  products: 'products',
  adoption: 'adoption',
  boarding: 'boarding',
  places: 'places',
  food_suppliers: 'foodSuppliers',
  cremation: 'cremation',
  lost_found: 'lostFound',
  stray_reports: 'strayReports',
  reviews: 'reviews'
};

const USER_SCOPED_SYNC = {
  vaccinations: 'vaccinations',
  vet_visits: 'vetVisits',
  bookings: 'bookings',
  orders: 'orders'
};

async function fetchTableRows(table) {
  try {
    const res = await apiFetch(`/api/data?table=${encodeURIComponent(table)}`);
    if (!res.ok) return null;
    const rows = await res.json();
    return Array.isArray(rows) ? rows : null;
  } catch {
    // offline - keep local cache
    return null;
  }
}

async function pullTables(pairs) {
  let changed = false;
  await Promise.all(pairs.map(async ([table, storageKey]) => {
    const rows = await fetchTableRows(table);
    if (!rows) return;
    const current = dbGet(storageKey) || [];
    const merged = mergeById(current, rows);
    if (JSON.stringify(merged) !== JSON.stringify(current)) {
      dbSet(storageKey, merged);
      changed = true;
    }
  }));
  return changed;
}

/**
 * Pull the signed-in user's private rows (bookings, orders, health records)
 * from the server. Called after login so the UI has fresh data immediately.
 */
export async function syncUserData() {
  if (!getCurrentUser()) return false;
  const changed = await pullTables(Object.entries(USER_SCOPED_SYNC));
  if (changed && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pawcare:datasync', { detail: { changed: true } }));
  }
  return changed;
}

/**
 * After login, refresh the user's rows. The website waits so the next screen
 * is already populated; the native app navigates immediately and lets the
 * background sync update the screen when rows arrive.
 */
function refreshUserDataAfterLogin() {
  if (isNativeApp()) {
    syncUserData();
    return Promise.resolve();
  }
  return syncUserData();
}

/**
 * Pull the full user directory and blocklist for administrators. Only admins
 * can read these tables; the server never returns password hashes.
 */
export async function refreshAdminData() {
  const user = getCurrentUser();
  if (!user || user.role !== 'admin') return false;
  let changed = false;
  for (const [table, storageKey] of [['users', 'users'], ['blocked_list', 'blocked_list']]) {
    const rows = await fetchTableRows(table);
    if (!rows) continue;
    const current = dbGet(storageKey) || [];
    const merged = mergeById(current, rows);
    if (table === 'users') {
      // Keep local demo password hashes so offline sign-in keeps working.
      const localById = new Map(current.map((u) => [u.id, u]));
      for (const row of merged) {
        const local = localById.get(row.id);
        if (!row.passwordHash && local?.passwordHash) row.passwordHash = local.passwordHash;
      }
    }
    if (JSON.stringify(merged) !== JSON.stringify(current)) {
      dbSet(storageKey, merged);
      changed = true;
    }
  }
  return changed;
}

/**
 * Pull fresh catalog + user rows from the backend. Used by pull-to-refresh,
 * app resume and the periodic background sync. Dispatches `pawcare:datasync`
 * when anything changed so the active screen can re-render with new entries.
 */
export async function refreshAllData() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { changed: false, offline: true };
  }
  await flushOutbox();
  let changed = await pullTables(Object.entries(SYNC_TABLES));
  if (getCurrentUser()) {
    if (await pullTables(Object.entries(USER_SCOPED_SYNC))) changed = true;
    if (getCurrentUser()?.role === 'admin' && (await refreshAdminData())) changed = true;
  }
  if (changed && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pawcare:datasync', { detail: { changed: true } }));
  }
  return { changed, offline: false };
}

async function syncWithCloud() {
  // Never bootstrap the schema from a page load. Setup is an explicit,
  // admin/token-gated operation (npm run db:setup or POST /api/setup).
  const pairs = Object.entries(SYNC_TABLES);
  if (getCurrentUser()) pairs.push(...Object.entries(USER_SCOPED_SYNC));
  const changed = await pullTables(pairs);
  if (changed && typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('pawcare:datasync', { detail: { changed: true } }));
  }
  return changed;
}

// ===========================================================================
// SECURITY & BLOCKLIST (EMAILS & PHONES)
// ===========================================================================

export function getBlockedList() {
  return dbGet('blocked_list') || [];
}

export function isBlocked(email = '', phone = '') {
  const list = getBlockedList();
  const cleanEmail = (email || '').trim().toLowerCase();
  const cleanPhone = (phone || '').replace(/[^0-9]/g, '');

  return list.some((item) => {
    if (item.type === 'email' && cleanEmail && item.value.trim().toLowerCase() === cleanEmail) {
      return true;
    }
    if (item.type === 'phone' && cleanPhone) {
      const itemPhone = (item.value || '').replace(/[^0-9]/g, '');
      if (itemPhone && (cleanPhone.endsWith(itemPhone) || itemPhone.endsWith(cleanPhone))) {
        return true;
      }
    }
    return false;
  });
}

export function addBlockedEntry({ type, value, reason = 'Administrative restriction', blockedBy = 'Admin' }) {
  const list = getBlockedList();
  const cleanVal = (value || '').trim();
  if (!cleanVal) return { success: false, error: 'Value is required' };

  const exists = list.find((b) => b.type === type && b.value.toLowerCase() === cleanVal.toLowerCase());
  if (exists) {
    return { success: false, error: `This ${type} is already blocked.` };
  }

  const newEntry = {
    id: 'blk_' + generateId(),
    type,
    value: cleanVal,
    reason,
    blockedBy,
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  list.unshift(newEntry);
  dbSet('blocked_list', list);
  cloudSave('blocked_list', newEntry);
  return { success: true, entry: newEntry };
}

export function removeBlockedEntry(id) {
  let list = getBlockedList();
  list = list.filter((b) => b.id !== id);
  dbSet('blocked_list', list);
  cloudDelete('blocked_list', id);
  return { success: true };
}

// ===========================================================================
// AUTHENTICATION & MULTI-ROLE
// ===========================================================================

export function getCurrentUser() {
  return dbGet('currentUser');
}

function stripSecrets(user) {
  if (!user) return null;
  const { password: _p, passwordHash: _h, ...safe } = user;
  return safe;
}

/**
 * Keep a local copy of a server-authenticated account so the same browser can
 * still sign in while offline (using the local hash, never plaintext).
 */
function cacheUserForOffline(user, password) {
  if (!user?.id) return;
  const users = dbGet('users') || [];
  const email = String(user.email || '').toLowerCase();
  const index = users.findIndex((u) => u.id === user.id || (email && String(u.email || '').toLowerCase() === email));
  const cached = { ...user, ...(password ? { passwordHash: hashPassword(password) } : {}) };
  if (index === -1) {
    users.push(cached);
  } else {
    users[index] = { ...users[index], ...cached };
  }
  dbSet('users', users);
}

function matchesIdentifier(user, cleanId) {
  return [user.email, user.id, user.vendorId, user.storeName]
    .some((v) => typeof v === 'string' && v.toLowerCase() === cleanId);
}

/**
 * Call a /api/auth action. Distinguishes "no backend" (unreachable) from
 * "backend rejected the request".
 */
async function apiAuth(action, body) {
  try {
    const res = await apiFetch(`/api/auth?action=${encodeURIComponent(action)}`, {
      method: body === undefined ? 'GET' : 'POST',
      headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });

    let data = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (res.ok && data) {
      if (typeof data.token === 'string' && data.token) storeToken(SESSION_TOKEN_KEY, data.token);
      if (typeof data.demoToken === 'string' && data.demoToken) storeToken(DEMO_TOKEN_KEY, data.demoToken);
      if (action === 'logout') storeToken(SESSION_TOKEN_KEY, null);
      if (action === 'demo-deactivate') storeToken(DEMO_TOKEN_KEY, null);
    }

    const noBackend = res.status === 404 || res.status === 405 || res.status === 501 || res.status === 503 || data === null;
    return { reachable: !noBackend, ok: res.ok, status: res.status, data };
  } catch {
    return { reachable: false, ok: false, status: 0, data: null };
  }
}

function suspendedError(user) {
  return `This account has been suspended by an administrator.${user.blockedReason ? ' Reason: ' + user.blockedReason : ' Please contact support.'}`;
}

// --- Cart is per user ------------------------------------------------------
function cartKey() {
  const user = getCurrentUser();
  return 'cart:' + (user?.id || 'guest');
}

function mergeGuestCart(userId) {
  const guest = dbGet('cart:guest');
  if (!Array.isArray(guest) || guest.length === 0) return;
  const key = 'cart:' + userId;
  if (!Array.isArray(dbGet(key)) || dbGet(key).length === 0) {
    dbSet(key, guest);
  }
  dbSet('cart:guest', []);
}

/**
 * Sign in. When the backend is available it is authoritative (scrypt hash +
 * HttpOnly session cookie). Without a backend, the hashed local demo accounts
 * are used.
 */
export async function login(identifier, password) {
  const cleanId = String(identifier || '').trim().toLowerCase();
  if (!cleanId || !password) {
    return { success: false, error: 'Email and password are required' };
  }

  const api = await apiAuth('login', { identifier: cleanId, password });
  if (api.reachable) {
    if (api.ok && api.data?.success) {
      cacheUserForOffline(api.data.user, password);
      dbSet('currentUser', api.data.user);
      mergeGuestCart(api.data.user.id);
      await refreshUserDataAfterLogin();
      return { success: true, user: api.data.user };
    }
    return { success: false, error: api.data?.error || 'Invalid email, Vendor ID, or password' };
  }

  // Offline / demo mode
  const users = dbGet('users') || [];
  const user = users.find((u) => matchesIdentifier(u, cleanId));
  if (!user || user.passwordHash !== hashPassword(password)) {
    return { success: false, error: 'Invalid email, Vendor ID, or password' };
  }
  if (user.isBlocked || user.status === 'blocked' || isBlocked(user.email, user.phone)) {
    return { success: false, error: suspendedError(user) };
  }

  const safe = stripSecrets(user);
  dbSet('currentUser', safe);
  mergeGuestCart(user.id);
  return { success: true, user: safe };
}

export function updateCurrentUser(updates) {
  const currentUser = getCurrentUser();
  if (!currentUser) return null;
  const users = dbGet('users') || [];
  const user = users.find((u) => u.id === currentUser.id);
  if (user) {
    Object.assign(user, updates);
    dbSet('users', users);
  }
  const updatedCurrent = { ...currentUser, ...updates };
  dbSet('currentUser', updatedCurrent);
  // Prefer sending only the changed fields (the API upserts per column).
  cloudSave('users', { id: currentUser.id, ...updates });
  return updatedCurrent;
}

/**
 * Demo account switcher. Only enabled when DEMO_MODE is on (dev server or
 * VITE_DEMO_MODE=true). It is not real Google OAuth.
 */
export async function googleLogin(account) {
  if (!isDemoMode()) {
    return { success: false, error: 'Demo sign-in is disabled on this deployment.' };
  }
  if (!account?.email) return { success: false, error: 'Missing account' };

  const api = await apiAuth('demo-login', { email: account.email });
  if (api.reachable) {
    if (api.ok && api.data?.success) {
      dbSet('currentUser', api.data.user);
      mergeGuestCart(api.data.user.id);
      await refreshUserDataAfterLogin();
      return { success: true, user: api.data.user };
    }
    return { success: false, error: api.data?.error || 'Demo account unavailable' };
  }

  // Offline demo fallback
  if (isBlocked(account.email)) {
    return { success: false, error: 'Access restricted: This account has been blocked by administrators.' };
  }
  const users = dbGet('users') || [];
  let user = users.find((u) => u.email?.toLowerCase() === account.email.toLowerCase());
  if (user) {
    if (user.isBlocked || user.status === 'blocked') {
      return { success: false, error: 'This account has been suspended by an administrator.' };
    }
  } else {
    user = {
      id: generateId(),
      name: account.name,
      email: account.email,
      role: account.role || 'user',
      avatar: account.avatar || account.name.split(' ').map((n) => n[0]).join('').slice(0, 2),
      city: account.city || 'Bangalore',
      googleAuth: true,
      storeName: account.storeName || null,
      businessType: account.businessType || null,
      isBlocked: 0,
      status: 'active'
    };
    users.push(user);
    dbSet('users', users);
  }

  const safe = stripSecrets(user);
  dbSet('currentUser', safe);
  return { success: true, user: safe };
}

export async function signup(userData) {
  const name = String(userData.name || '').trim();
  const email = String(userData.email || '').trim().toLowerCase();
  const password = String(userData.password || '');
  if (!name || !email || password.length < 6) {
    return { success: false, error: 'Name, email and a 6+ character password are required' };
  }

  const api = await apiAuth('signup', {
    name, email, password,
    phone: userData.phone || '',
    city: userData.city || 'Bangalore'
  });
  if (api.reachable) {
    if (api.ok && api.data?.success) {
      cacheUserForOffline(api.data.user, password);
      dbSet('currentUser', api.data.user);
      await refreshUserDataAfterLogin();
      return { success: true, user: api.data.user };
    }
    return { success: false, error: api.data?.error || 'Could not create account' };
  }

  // Offline / demo mode
  if (isBlocked(email, userData.phone)) {
    return {
      success: false,
      error: 'Registration blocked: This email address or phone number has been restricted by administrators.'
    };
  }
  const users = dbGet('users') || [];
  if (users.find((u) => u.email?.toLowerCase() === email)) {
    return { success: false, error: 'Email already registered' };
  }
  const newUser = {
    id: generateId(),
    name,
    email,
    phone: userData.phone || '',
    city: userData.city || 'Bangalore',
    passwordHash: hashPassword(password),
    avatar: name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2),
    role: userData.role || 'user',
    isBlocked: 0,
    status: 'active',
    updatedAt: nowIso()
  };
  users.push(newUser);
  dbSet('users', users);
  const safe = stripSecrets(newUser);
  dbSet('currentUser', safe);
  return { success: true, user: safe };
}

export async function vendorSignup(vendorData) {
  const storeName = String(vendorData.storeName || '').trim();
  const email = String(vendorData.email || '').trim().toLowerCase();
  const password = String(vendorData.password || '');
  if (!storeName || !email || password.length < 6) {
    return { success: false, error: 'Store name, email and a 6+ character password are required' };
  }

  const api = await apiAuth('vendor-signup', {
    storeName,
    businessType: vendorData.businessType || 'Wearables & Clothes',
    gstin: vendorData.gstin || '',
    city: vendorData.city || 'Bangalore',
    storeDescription: vendorData.storeDescription || '',
    contactName: vendorData.contactName || storeName,
    email,
    phone: vendorData.phone || '',
    payoutUpi: vendorData.payoutUpi || '',
    password
  });
  if (api.reachable) {
    if (api.ok && api.data?.success) {
      cacheUserForOffline(api.data.user, password);
      dbSet('currentUser', api.data.user);
      await refreshUserDataAfterLogin();
      return { success: true, user: api.data.user };
    }
    return { success: false, error: api.data?.error || 'Could not create vendor account' };
  }

  // Offline / demo mode
  if (isBlocked(email, vendorData.phone)) {
    return {
      success: false,
      error: 'Registration blocked: This email address or phone number has been restricted by administrators.'
    };
  }
  const users = dbGet('users') || [];
  if (users.find((u) => u.email?.toLowerCase() === email)) {
    return { success: false, error: 'Email already registered' };
  }

  const vendorNum = Math.floor(100000 + Math.random() * 900000);
  const vendorCode = 'VND-' + vendorNum;
  const newVendor = {
    id: 'vnd_' + generateId(),
    vendorId: vendorCode,
    name: vendorData.contactName || vendorData.name || storeName,
    email,
    passwordHash: hashPassword(password),
    phone: vendorData.phone || '',
    city: vendorData.city || 'Bangalore',
    role: 'vendor',
    storeName,
    businessType: vendorData.businessType || 'Wearables & Clothes',
    gstin: vendorData.gstin || '',
    payoutUpi: vendorData.payoutUpi || '',
    storeDescription: vendorData.storeDescription || '',
    avatar: storeName.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2) || 'VN',
    isBlocked: 0,
    status: 'active',
    createdAt: nowIso(),
    updatedAt: nowIso()
  };

  users.push(newVendor);
  dbSet('users', users);

  const safe = stripSecrets(newVendor);
  dbSet('currentUser', safe);
  return { success: true, user: safe };
}

export async function logout() {
  try {
    await apiAuth('logout', {});
  } catch {
    // offline - just clear local session
  }
  storeToken(SESSION_TOKEN_KEY, null);
  try {
    localStorage.removeItem(DB_PREFIX + 'currentUser');
  } catch { /* ignore */ }
}

/**
 * Enable demo sign-in for this browser. The server verifies the access key
 * against DEMO_ACCESS_KEY and stores an HttpOnly cookie; the local flag lets
 * the UI show the demo buttons.
 */
export async function activateDemo(key) {
  const clean = String(key || '').trim();
  if (!clean) return { success: false, error: 'Missing demo access key' };
  const api = await apiAuth('demo-activate', { key: clean });
  if (!api.reachable) {
    return { success: false, error: 'Demo activation needs a connection to the PawCare server.' };
  }
  if (api.ok && api.data?.success) {
    dbSet('demoEnabled', true);
    return { success: true };
  }
  return { success: false, error: api.data?.error || 'Could not enable demo mode on this browser.' };
}

export async function deactivateDemo() {
  const api = await apiAuth('demo-deactivate', {});
  if (api.reachable) {
    if (api.ok && api.data?.success) {
      dbSet('demoEnabled', Boolean(api.data.demoEnabled));
      storeToken(DEMO_TOKEN_KEY, null);
      return { success: true };
    }
    return { success: false, error: api.data?.error || 'Could not disable demo mode.' };
  }
  dbSet('demoEnabled', false);
  storeToken(DEMO_TOKEN_KEY, null);
  return { success: true };
}

/**
 * Restore a server session (if any) and the per-browser demo flag.
 */
export async function hydrateSession() {
  const api = await apiAuth('me');
  if (!api.reachable) return;
  if (api.ok) {
    dbSet('demoEnabled', Boolean(api.data?.demoEnabled));
    if (!api.data?.demoEnabled) storeToken(DEMO_TOKEN_KEY, null);
  }
  if (api.ok && api.data?.user) {
    dbSet('currentUser', api.data.user);
  } else if (api.ok && !api.data?.user) {
    storeToken(SESSION_TOKEN_KEY, null);
    if (dbGet('currentUser')) {
      // Server is authoritative and the session is gone/expired.
      try { localStorage.removeItem(DB_PREFIX + 'currentUser'); } catch { /* ignore */ }
    }
  }
}

// ===========================================================================
// GETTERS
// ===========================================================================

export function getDoctors() { return dbGet('doctors') || []; }
export function getHospitals() { return dbGet('hospitals') || []; }
export function getProducts() { return dbGet('products') || []; }
export function getLostFound() { return dbGet('lostFound') || []; }
export function getStrayReports() { return dbGet('strayReports') || []; }
export function getAdoption() { return dbGet('adoption') || []; }
export function getBoarding() { return dbGet('boarding') || []; }
export function getPlaces() { return dbGet('places') || []; }
export function getFoodSuppliers() { return dbGet('foodSuppliers') || []; }
export function getCremation() { return dbGet('cremation') || []; }
export function getVaccinations() { return dbGet('vaccinations') || []; }
export function getVetVisits() { return dbGet('vetVisits') || []; }
export function getCities() { return dbGet('cities') || CITIES; }
export function getSelectedCity() { return dbGet('selectedCity') || 'Bangalore'; }
export function setSelectedCity(city) { dbSet('selectedCity', city); }
export function getReviews() { return dbGet('reviews') || []; }

// ===========================================================================
// GOOGLE REVIEWS
// ===========================================================================

export function getGoogleReviews(entityId = null) {
  const reviews = dbGet('reviews') || [];
  if (!entityId) return reviews;
  return reviews.filter((r) => r.entityId === entityId);
}

export function addGoogleReview(review) {
  const reviews = getReviews();
  const user = getCurrentUser();
  const newReview = {
    id: 'rev_' + generateId(),
    ...review,
    userId: user?.id || null,
    date: 'Just now',
    likes: 0,
    reviewerLevel: 'Google Verified Reviewer',
    updatedAt: nowIso()
  };
  reviews.unshift(newReview);
  dbSet('reviews', reviews);
  cloudSave('reviews', newReview);
  return newReview;
}

// ===========================================================================
// VENDOR OPERATIONS
// ===========================================================================

export function getVendorProducts(vendorId) {
  const products = getProducts();
  if (!vendorId) return [];
  return products.filter((p) => p.vendorId === vendorId || p.seller === vendorId);
}

export function addVendorProduct(product) {
  const products = getProducts();
  const user = getCurrentUser();
  const newProduct = {
    id: 'prod_' + generateId(),
    inStock: true,
    originalPrice: product.originalPrice || Math.round((Number(product.price) || 500) * 1.25),
    stockCount: Number(product.stockCount) || 50,
    rating: 5.0,
    reviews: 1,
    tag: 'New Arrival',
    ...product,
    vendorId: product.vendorId || user?.id,
    vendorCode: product.vendorCode || user?.vendorId || user?.id,
    updatedAt: nowIso()
  };
  products.unshift(newProduct);
  dbSet('products', products);
  cloudSave('products', newProduct);
  return newProduct;
}

export function updateVendorProduct(productId, updates) {
  const products = getProducts();
  const index = products.findIndex((p) => p.id === productId);
  if (index !== -1) {
    products[index] = { ...products[index], ...updates, updatedAt: nowIso() };
    dbSet('products', products);
    cloudSave('products', products[index]);
    return products[index];
  }
  return null;
}

export function deleteVendorProduct(productId) {
  let products = getProducts();
  products = products.filter((p) => p.id !== productId);
  dbSet('products', products);
  cloudDelete('products', productId);
}

export function getVendorOrders(vendorId) {
  const orders = getOrders();
  if (!vendorId) return orders;
  return orders.filter((o) => o.items && o.items.some((item) => item.vendorId === vendorId));
}

export function updateOrderStatus(orderId, status) {
  const orders = getOrders();
  const order = orders.find((o) => o.id === orderId);
  if (order) {
    order.status = status;
    order.updatedAt = nowIso();
    dbSet('orders', orders);
    // Only the changed columns are sent; the API upserts per column.
    cloudSave('orders', { id: order.id, status, updatedAt: order.updatedAt });
    return order;
  }
  return null;
}

// ===========================================================================
// ADMIN FULL CONTROL OPERATIONS
// ===========================================================================

export function adminGetAllUsers() {
  return dbGet('users') || [];
}

export async function adminCreateUser(userData) {
  const name = String(userData.name || '').trim();
  const email = String(userData.email || '').trim().toLowerCase();
  const password = String(userData.password || '');
  const role = ['user', 'vendor', 'admin'].includes(userData.role) ? userData.role : 'user';
  if (!name) return { success: false, error: 'Name is required' };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { success: false, error: 'Please enter a valid email address' };
  }
  if (password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters' };
  }

  const users = adminGetAllUsers();
  if (users.find((u) => u.email?.toLowerCase() === email)) {
    return { success: false, error: 'Email already registered' };
  }

  const api = await apiAuth('admin-create-user', {
    name,
    email,
    phone: String(userData.phone || '').trim(),
    city: String(userData.city || 'Bangalore').trim() || 'Bangalore',
    role,
    password
  });

  if (api.reachable) {
    if (!(api.ok && api.data?.success)) {
      return { success: false, error: api.data?.error || 'Could not create account' };
    }
    const created = api.data.user;
    // Cache the account locally (with a local hash) so offline login works too.
    users.push({ ...created, passwordHash: hashPassword(password) });
    dbSet('users', users);
    return { success: true, user: stripSecrets(created) };
  }

  // Offline / demo mode
  if (isBlocked(email, userData.phone)) {
    return {
      success: false,
      error: 'Registration blocked: This email address or phone number has been restricted by administrators.'
    };
  }
  const newUser = {
    id: generateId(),
    name,
    email,
    phone: String(userData.phone || '').trim(),
    city: String(userData.city || 'Bangalore').trim() || 'Bangalore',
    passwordHash: hashPassword(password),
    avatar: name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2),
    role,
    vendorId: role === 'vendor' ? 'VND-' + Math.floor(100000 + Math.random() * 900000) : undefined,
    storeName: userData.storeName || undefined,
    isBlocked: 0,
    status: 'active',
    createdAt: nowIso(),
    updatedAt: nowIso()
  };
  users.push(newUser);
  dbSet('users', users);
  return { success: true, user: stripSecrets(newUser) };
}

export function adminDeleteUser(userId) {
  let users = adminGetAllUsers();
  users = users.filter((u) => u.id !== userId);
  dbSet('users', users);
  cloudDelete('users', userId);
}

export function adminToggleBlockUser(userId, reason = 'Account suspended by administrator') {
  const users = adminGetAllUsers();
  const user = users.find((u) => u.id === userId);
  if (!user) return null;

  user.isBlocked = user.isBlocked ? 0 : 1;
  user.status = user.isBlocked ? 'blocked' : 'active';
  user.blockedReason = user.isBlocked ? reason : null;
  user.updatedAt = nowIso();

  dbSet('users', users);
  cloudSave('users', user);

  if (user.isBlocked) {
    if (user.email) {
      addBlockedEntry({
        type: 'email',
        value: user.email,
        reason: `Auto-blocked with user: ${user.name} (${reason})`,
        blockedBy: 'Master Admin'
      });
    }
    if (user.phone) {
      addBlockedEntry({
        type: 'phone',
        value: user.phone,
        reason: `Auto-blocked with user: ${user.name} (${reason})`,
        blockedBy: 'Master Admin'
      });
    }
  }

  const current = getCurrentUser();
  if (current && current.id === userId && user.isBlocked) {
    logout();
  }

  return user;
}

export function adminUpdateUserRole(userId, newRole) {
  return adminUpdateUser(userId, { role: newRole });
}

export function adminUpdateUser(userId, updates) {
  const users = adminGetAllUsers();
  const user = users.find((u) => u.id === userId);
  if (user) {
    Object.assign(user, updates, { updatedAt: nowIso() });
    dbSet('users', users);
    cloudSave('users', user);
    return stripSecrets(user);
  }
  return null;
}

export function adminAddUserItem(userId, customItem) {
  const users = adminGetAllUsers();
  const user = users.find((u) => u.id === userId);
  if (user) {
    if (!Array.isArray(user.customItems)) user.customItems = [];
    user.customItems.push({
      id: 'item_' + generateId(),
      date: nowIso(),
      ...customItem
    });
    user.updatedAt = nowIso();
    dbSet('users', users);
    cloudSave('users', { id: user.id, customItems: user.customItems, updatedAt: user.updatedAt });
    return stripSecrets(user);
  }
  return null;
}

export function adminAddProduct(productData) {
  return addVendorProduct(productData);
}

export function adminDeleteProduct(productId) {
  let products = getProducts();
  products = products.filter((p) => p.id !== productId);
  dbSet('products', products);
  cloudDelete('products', productId);
}

export function adminUpdateProduct(productId, updates) {
  return updateVendorProduct(productId, updates);
}

export function adminDeleteDoctor(docId) {
  let docs = getDoctors();
  docs = docs.filter((d) => d.id !== docId);
  dbSet('doctors', docs);
  cloudDelete('doctors', docId);
}

export function adminAddDoctor(doctor) {
  const docs = getDoctors();
  const newDoc = { id: 'doc_' + generateId(), rating: 5.0, reviews: 1, ...doctor, updatedAt: nowIso() };
  docs.unshift(newDoc);
  dbSet('doctors', docs);
  cloudSave('doctors', newDoc);
  return newDoc;
}

export function adminDeleteBooking(bookingId) {
  let bookings = getBookings();
  bookings = bookings.filter((b) => b.id !== bookingId);
  dbSet('bookings', bookings);
  cloudDelete('bookings', bookingId);
}

export function adminDeleteOrder(orderId) {
  let orders = getOrders();
  orders = orders.filter((o) => o.id !== orderId);
  dbSet('orders', orders);
  cloudDelete('orders', orderId);
}

export function adminDeleteLostFound(id) {
  let items = getLostFound();
  items = items.filter((i) => i.id !== id);
  dbSet('lostFound', items);
  cloudDelete('lost_found', id);
}

export function adminUpdateStrayStatus(id, status) {
  const items = getStrayReports();
  const item = items.find((i) => i.id === id);
  if (item) {
    item.status = status;
    item.updatedAt = nowIso();
    dbSet('strayReports', items);
    cloudSave('stray_reports', { id: item.id, status, updatedAt: item.updatedAt });
    return item;
  }
  return null;
}

// ===========================================================================
// CART & SHOPPING
// ===========================================================================

export function getCart() {
  return dbGet(cartKey()) || [];
}

export function addToCart(product, qty = 1) {
  const cart = getCart();
  const existing = cart.find((i) => i.id === product.id);
  if (existing) {
    existing.quantity += qty;
  } else {
    cart.push({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image,
      seller: product.seller,
      vendorId: product.vendorId || 'vendor1',
      quantity: qty
    });
  }
  dbSet(cartKey(), cart);
  return cart;
}

export function updateCartQty(productId, qty) {
  const cart = getCart();
  const item = cart.find((i) => i.id === productId);
  if (item) {
    item.quantity = Math.max(1, qty);
    dbSet(cartKey(), cart);
  }
  return cart;
}

export function removeFromCart(productId) {
  let cart = getCart();
  cart = cart.filter((i) => i.id !== productId);
  dbSet(cartKey(), cart);
  return cart;
}

export function clearCart() {
  dbSet(cartKey(), []);
}

export function getCartTotal() {
  return getCart().reduce((sum, item) => sum + (item.price * item.quantity), 0);
}

export function getCartCount() {
  return getCart().reduce((sum, item) => sum + item.quantity, 0);
}

/** The single source of truth for order pricing (10% checkout discount). */
export function calculateOrderTotals(items = getCart()) {
  const subtotal = items.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0);
  const discount = Math.round(subtotal * 0.1);
  const total = subtotal - discount;
  return { subtotal, discount, total };
}

// ===========================================================================
// USER BOOKINGS & ORDERS
// ===========================================================================

export function getBookings() { return dbGet('bookings') || []; }

export function getUserBookings(userId) {
  if (!userId) return [];
  return getBookings().filter((b) => b.userId === userId);
}

export function addBooking(booking) {
  const bookings = getBookings();
  const newBooking = {
    id: 'bk_' + generateId(),
    ...booking,
    date: booking.date || nowIso().split('T')[0],
    createdAt: nowIso(),
    status: 'confirmed',
    updatedAt: nowIso()
  };
  bookings.push(newBooking);
  dbSet('bookings', bookings);
  cloudSave('bookings', newBooking);
  return newBooking;
}

export function getOrders() { return dbGet('orders') || []; }

export function getUserOrders(userId) {
  if (!userId) return [];
  return getOrders().filter((o) => o.userId === userId);
}

export function placeOrder(orderData) {
  const orders = getOrders();
  const user = getCurrentUser();
  const items = getCart();
  const { subtotal, discount, total } = calculateOrderTotals(items);
  const newOrder = {
    id: 'ord_' + generateId(),
    ...orderData,
    userId: user?.id || null,
    name: orderData.name || user?.name || '',
    items,
    subtotal,
    discount,
    total,
    date: nowIso(),
    status: 'Processing',
    updatedAt: nowIso()
  };
  orders.unshift(newOrder);
  dbSet('orders', orders);
  cloudSave('orders', newOrder);
  clearCart();
  return newOrder;
}

// Lost & Found
export function addLostFound(report) {
  const reports = getLostFound();
  const newReport = {
    id: 'lf_' + generateId(),
    ...report,
    date: nowIso().split('T')[0],
    status: 'active',
    updatedAt: nowIso()
  };
  reports.unshift(newReport);
  dbSet('lostFound', reports);
  cloudSave('lost_found', newReport);
  return newReport;
}

// Stray Reports
export function addStrayReport(report) {
  const reports = getStrayReports();
  const newReport = {
    id: 'str_' + generateId(),
    ...report,
    date: nowIso().split('T')[0],
    status: 'reported',
    updatedAt: nowIso()
  };
  reports.unshift(newReport);
  dbSet('strayReports', reports);
  cloudSave('stray_reports', newReport);
  return newReport;
}

// Vaccinations & Vet Visits
export function addVaccination(record) {
  const records = getVaccinations();
  const newRecord = { id: 'vac_' + generateId(), ...record, updatedAt: nowIso() };
  records.unshift(newRecord);
  dbSet('vaccinations', records);
  cloudSave('vaccinations', newRecord);
  return newRecord;
}

export function addVetVisit(visit) {
  const visits = getVetVisits();
  const newVisit = { id: 'vis_' + generateId(), ...visit, updatedAt: nowIso() };
  visits.unshift(newVisit);
  dbSet('vetVisits', visits);
  cloudSave('vet_visits', newVisit);
  return newVisit;
}

// Adoption listing
export function addAdoptionListing(pet) {
  const listings = getAdoption();
  const user = getCurrentUser();
  const newListing = {
    id: 'adopt_' + generateId(),
    ...pet,
    userId: pet.userId || user?.id || null,
    status: 'available',
    updatedAt: nowIso()
  };
  listings.unshift(newListing);
  dbSet('adoption', listings);
  cloudSave('adoption', newListing);
  return newListing;
}
