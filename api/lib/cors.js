// ==========================================
// PAWCARE - CORS for the native app WebView
// ==========================================
// The Android app serves its bundled UI from https://localhost (Capacitor)
// and calls the hosted API with bearer tokens (no cookies), so only the
// Capacitor/local origins are allowed. The website is same-origin and does
// not need CORS headers.

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (origin === 'https://localhost' || origin === 'http://localhost' || origin === 'capacitor://localhost') {
    return true;
  }
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
}

export function applyCors(req, res) {
  const origin = req.headers?.origin;
  if (!origin || !isAllowedOrigin(origin)) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization, X-PawCare-Client, X-PawCare-Demo'
  );
  res.setHeader('Access-Control-Max-Age', '86400');
  return true;
}
