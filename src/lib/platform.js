// ==========================================
// PAWCARE - Runtime platform detection
// ==========================================
// The same Vite bundle powers the website and the Android app. Inside the
// Capacitor WebView the assets are bundled locally, so API calls are sent to
// the hosted backend with bearer-token auth; on the website they stay
// same-origin with the HttpOnly session cookie.

export const APP_VERSION = '1.2.0';

const DEFAULT_API_BASE = 'https://pawcare-update.vercel.app';

function isLocalHost() {
  try {
    const host = window.location.hostname;
    return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  } catch {
    return false;
  }
}

export function isNativeApp() {
  if (typeof window === 'undefined') return false;
  try {
    if (window.Capacitor && typeof window.Capacitor.isNativePlatform === 'function' && window.Capacitor.isNativePlatform()) {
      return true;
    }
  } catch {
    // ignore
  }
  // `?native=1` is a local testing aid only; never let a crafted link switch
  // the public website into app mode.
  if (!isLocalHost()) return false;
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
 * testing of the native shell (localhost only).
 */
export function apiBase() {
  if (!isNativeApp()) return '';
  if (isLocalHost()) {
    try {
      const fromQuery = new URLSearchParams(window.location.search).get('apiBase');
      if (fromQuery) return String(fromQuery).replace(/\/+$/, '');
    } catch {
      // ignore
    }
    if (typeof window !== 'undefined' && window.__PAWCARE_API_BASE) {
      return String(window.__PAWCARE_API_BASE).replace(/\/+$/, '');
    }
  }
  return DEFAULT_API_BASE;
}
