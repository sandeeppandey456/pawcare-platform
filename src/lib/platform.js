// ==========================================
// PAWCARE - Runtime platform detection
// ==========================================
// The same Vite bundle powers the website and the Android app. Inside the
// Capacitor WebView the assets are bundled locally, so API calls are sent to
// the hosted backend with bearer-token auth; on the website they stay
// same-origin with the HttpOnly session cookie.

export const APP_VERSION = '1.2.0';

const DEFAULT_API_BASE = 'https://pawcare-update.vercel.app';

export function isNativeApp() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
      return true;
    }
  } catch {
    // ignore
  }
  try {
    const flag = new URLSearchParams(window.location.search).get('native');
    if (flag === '1') return true;
    if (flag === '0') return false;
  } catch {
    // ignore
  }
  return false;
}

/**
 * Base URL for API requests. Empty on the website (same-origin); the hosted
 * backend in the app. `?apiBase=` / window.__PAWCARE_API_BASE exist for local
 * testing of the native shell.
 */
export function apiBase() {
  if (!isNativeApp()) return '';
  try {
    const fromQuery = new URLSearchParams(window.location.search).get('apiBase');
    if (fromQuery) return String(fromQuery).replace(/\/+$/, '');
  } catch {
    // ignore
  }
  if (typeof window !== 'undefined' && window.__PAWCARE_API_BASE) {
    return String(window.__PAWCARE_API_BASE).replace(/\/+$/, '');
  }
  return DEFAULT_API_BASE;
}
