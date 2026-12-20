// ==========================================
// PAWCARE - Output encoding helpers
// Every value that originates from a user (form input, database row,
// query string) must pass through one of these before it is placed in HTML.
// ==========================================

import { MEDIA_MAP } from './media-map.js';

const HTML_ESCAPES = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
};

/**
 * Escape text for use in HTML element content or a quoted attribute.
 */
export function escapeHtml(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[&<>"']/g, (ch) => HTML_ESCAPES[ch]);
}

/**
 * Escape a value that will be embedded inside a JavaScript expression held in
 * an HTML attribute, e.g. onclick="removeUser(${jsArg(user.id)})".
 *
 * The value is JSON encoded first (which quotes and escapes it as a valid JS
 * string literal) and then HTML escaped so the attribute cannot be broken out
 * of. The HTML parser decodes it back into a safe, quoted JS string.
 */
export function jsArg(value) {
  const str = value === null || value === undefined ? '' : String(value);
  return escapeHtml(JSON.stringify(str));
}

/**
 * Only allow http(s), protocol-relative and site-relative URLs.
 * Blocks javascript:, data:, vbscript: and friends.
 */
export function safeUrl(url, fallback = '') {
  if (!url) return escapeHtml(fallback);
  const trimmed = String(url).trim();
  // Seed/demo images are bundled with the app so they render offline.
  if (MEDIA_MAP[trimmed]) return escapeHtml(MEDIA_MAP[trimmed]);
  if (/^(https?:\/\/|\/\/|\/|\.{1,2}\/|#)/i.test(trimmed)) {
    return escapeHtml(trimmed);
  }
  return escapeHtml(fallback);
}

/**
 * Strip everything except digits so a value can be used in tel:/wa.me links.
 */
export function digitsOnly(value) {
  return String(value ?? '').replace(/\D/g, '');
}

/**
 * Normalise a phone number for a tel: or wa.me link.
 */
export function safePhone(value) {
  return digitsOnly(value).slice(0, 15);
}

/**
 * Coerce anything to a finite number, defaulting to 0.
 */
export function num(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/**
 * Format a number as an Indian Rupee amount without throwing on bad input.
 */
export function rupees(value) {
  return `₹${Math.round(num(value)).toLocaleString('en-IN')}`;
}

/**
 * Escape a value for a CSS class name fragment (used in table badges).
 */
export function cssToken(value) {
  return String(value ?? '').replace(/[^a-zA-Z0-9_-]/g, '');
}

export const attr = escapeHtml;

/**
 * Encode a value for use inside a URL / hash route that is embedded in an
 * HTML attribute. encodeURIComponent leaves apostrophes untouched, so we
 * encode them explicitly to prevent breaking out of single-quoted JS strings.
 */
export function encodeParam(value) {
  return encodeURIComponent(String(value ?? '')).replace(/'/g, '%27');
}

/**
 * Normalise an array-ish value that may have been stored as JSON or a
 * comma-separated string in SQLite.
 */
export function safeArray(val) {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string') {
    try {
      const parsed = JSON.parse(val);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      return val.split(',').map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}
