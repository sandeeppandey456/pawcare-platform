// ==========================================
// PAWCARE - Vercel Web Analytics
// ==========================================
// The site is a hash-routed single-page app, so Vercel's automatic history
// tracking cannot see route changes. We inject the script once and report
// page views ourselves from the router. Analytics only runs on the website:
// the bundled Android app has no /_vercel endpoint and does not need traffic
// tracking.

import { inject, pageview } from '@vercel/analytics';
import { isNativeApp } from './platform.js';

let lastPath = null;

/** Strip query strings/hashes (search terms, demo keys) from tracked paths. */
function cleanPath(path) {
  const base = String(path || '/')
    .split('?')[0]
    .split('#')[0]
    .replace(/\/+$/, '');
  const normalized = base || '/';
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

export function initAnalytics() {
  if (typeof window === 'undefined' || isNativeApp()) return;
  inject({
    disableAutoTrack: true,
    beforeSend(event) {
      if (!event || typeof event.url !== 'string') return event;
      try {
        // The app's routes live in the hash; never send the hash or query
        // string (search terms, demo access keys) to analytics.
        const url = new URL(event.url);
        url.hash = '';
        url.search = '';
        return { ...event, url: url.href };
      } catch {
        return event;
      }
    }
  });
}

export function trackPageView(path) {
  if (typeof window === 'undefined' || isNativeApp()) return;
  const clean = cleanPath(path);
  if (clean === lastPath) return;
  lastPath = clean;
  pageview({ route: clean, path: clean });
}
