// ==========================================
// PAWCARE - Native app shell
// ==========================================
// App bar, bottom tab bar, pull-to-refresh, offline banner and background
// sync. Rendered only when isNativeApp() is true (the Android Capacitor app);
// the website keeps its own navbar/footer.

import { getCurrentUser, getCartCount, refreshAllData } from '../db.js';
import { navigate, getCurrentRoute } from '../router.js';
import { escapeHtml, safeUrl, cssToken } from '../lib/escape.js';
import { showToast } from '../components.js';

const PAW_SVG = `
  <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
    <ellipse cx="12" cy="16.2" rx="4.7" ry="3.7"/>
    <ellipse cx="5.3" cy="10.6" rx="2.1" ry="2.7" transform="rotate(-22 5.3 10.6)"/>
    <ellipse cx="9.2" cy="6.3" rx="2" ry="2.7"/>
    <ellipse cx="14.8" cy="6.3" rx="2" ry="2.7"/>
    <ellipse cx="18.7" cy="10.6" rx="2.1" ry="2.7" transform="rotate(22 18.7 10.6)"/>
  </svg>
`;

export const APP_TABS = [
  { path: '/', label: 'Home', icon: 'fa-house' },
  { path: '/shop', label: 'Shop', icon: 'fa-bag-shopping' },
  { path: '/services', label: 'Services', icon: 'fa-table-cells-large' },
  { path: '/activity', label: 'Activity', icon: 'fa-clipboard-list' },
  { path: '/account', label: 'Account', icon: 'fa-user' }
];

const TAB_ROOTS = new Set(APP_TABS.map((t) => t.path));

const ROUTE_TAB = {
  '/': '/',
  '/shop': '/shop',
  '/cart': '/shop',
  '/checkout': '/shop',
  '/order-success': '/shop',
  '/services': '/services',
  '/vets': '/services',
  '/adoption': '/services',
  '/boarding': '/services',
  '/lost-found': '/services',
  '/places': '/services',
  '/health': '/services',
  '/stray-reports': '/services',
  '/food-suppliers': '/services',
  '/cremation': '/services',
  '/activity': '/activity',
  '/orders': '/activity',
  '/bookings': '/activity',
  '/account': '/account',
  '/login': '/account',
  '/signup': '/account',
  '/vendor-signup': '/account',
  '/vendor': '/account',
  '/admin': '/account'
};

export function baseRoute(route = getCurrentRoute()) {
  return (String(route).split('?')[0] || '/').replace(/\/+$/, '') || '/';
}

export function tabForRoute(route = getCurrentRoute()) {
  return ROUTE_TAB[baseRoute(route)] || '/';
}

export function isTabRoot(route = getCurrentRoute()) {
  return TAB_ROOTS.has(baseRoute(route));
}

function avatarMarkup(user) {
  if (!user) return '<i class="fas fa-user" aria-hidden="true"></i>';
  const avatar = String(user.avatar || '');
  if (/^https?:\/\//i.test(avatar)) {
    return `<img src="${safeUrl(avatar)}" alt="">`;
  }
  const initials = (avatar || String(user.name || 'U').trim().split(/\s+/).map((p) => p[0]).join(''))
    .toUpperCase()
    .slice(0, 2);
  return escapeHtml(initials || 'U');
}

export function renderAppBar(route, title) {
  const root = isTabRoot(route);
  const user = getCurrentUser();
  const cartCount = getCartCount();
  const role = cssToken(user?.role || 'user');

  return `
    <header class="app-bar" id="app-bar">
      <div class="app-bar-left">
        ${root ? `
          <a class="nav-brand app-brand" href="#/" aria-label="PawCare home">
            <span class="app-brand-mark" aria-hidden="true">${PAW_SVG}</span>
            <span class="app-brand-name">PawCare</span>
          </a>
        ` : `
          <button type="button" class="app-bar-btn" id="app-back-btn" aria-label="Go back">
            <i class="fas fa-chevron-left" aria-hidden="true"></i>
          </button>
          <h1 class="app-bar-title">${escapeHtml(title || 'PawCare')}</h1>
        `}
      </div>
      <div class="app-bar-right">
        <a class="app-bar-btn app-bar-cart" href="#/cart" aria-label="Shopping cart">
          <i class="fas fa-bag-shopping" aria-hidden="true"></i>
          <span class="cart-badge" id="cart-badge" data-count="${cartCount}">${cartCount > 0 ? cartCount : ''}</span>
        </a>
        <a class="app-bar-btn app-bar-avatar role-${role}" href="#/account" aria-label="${user ? `Account for ${escapeHtml(user.name)}` : 'Account'}">
          ${avatarMarkup(user)}
        </a>
      </div>
    </header>
  `;
}

export function renderTabBar(route) {
  const activeTab = tabForRoute(route);
  const cartCount = getCartCount();
  return `
    <nav class="app-tabbar" aria-label="App navigation">
      ${APP_TABS.map((tab) => {
        const active = tab.path === activeTab;
        const badge = tab.path === '/shop' && cartCount > 0
          ? `<span class="app-tab-dot">${cartCount > 99 ? '99+' : cartCount}</span>`
          : '';
        return `
          <a class="app-tab ${active ? 'active' : ''}" href="#${tab.path}" data-tab="${tab.path}" ${active ? 'aria-current="page"' : ''}>
            <span class="app-tab-icon"><i class="fas ${tab.icon}" aria-hidden="true"></i>${badge}</span>
            <span class="app-tab-label">${tab.label}</span>
          </a>
        `;
      }).join('')}
    </nav>
  `;
}

export function renderAppShell({ contentHtml, route, title }) {
  return `
    <div class="app-shell">
      ${renderAppBar(route, title)}
      <div class="app-offline-banner" id="app-offline-banner" role="status">
        <i class="fas fa-cloud-arrow-down" aria-hidden="true"></i> Offline &middot; showing saved data
      </div>
      <main id="main-content" class="app-content" tabindex="-1">
        ${contentHtml}
      </main>
      ${renderTabBar(route)}
      <div class="app-ptr" id="app-ptr" aria-hidden="true"><i class="fas fa-arrows-rotate"></i></div>
    </div>
  `;
}

// ---------------------------------------------------------------------------
// Native runtime (attached once)
// ---------------------------------------------------------------------------

let runtimeReady = false;
let lastAutoRefresh = 0;
let refreshing = false;

function updateOnlineBanner() {
  const banner = document.getElementById('app-offline-banner');
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  document.documentElement.classList.toggle('native-offline', offline);
  if (!banner) return;
  banner.classList.toggle('show', offline);
}

export function syncNativeOnlineBanner() {
  updateOnlineBanner();
}

async function autoRefresh() {
  if (refreshing) return;
  if (document.querySelector('.modal-overlay')) return;
  const active = document.activeElement;
  if (active && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName)) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  refreshing = true;
  lastAutoRefresh = Date.now();
  try {
    await refreshAllData();
  } finally {
    refreshing = false;
  }
}

async function manualRefresh() {
  if (refreshing) return;
  refreshing = true;
  lastAutoRefresh = Date.now();
  const ptr = document.getElementById('app-ptr');
  ptr?.classList.add('visible', 'spinning');
  if (ptr) ptr.style.transform = 'translate(-50%, 10px)';
  let result;
  try {
    result = await refreshAllData();
  } finally {
    refreshing = false;
    ptr?.classList.remove('spinning');
    ptr?.classList.remove('visible');
    if (ptr) ptr.style.transform = '';
  }
  if (result.offline) {
    showToast('You are offline. Showing saved data.', 'warning');
  } else if (result.changed) {
    showToast('Updated with the latest from PawCare', 'success');
  } else {
    showToast('You are all caught up', 'info');
  }
}

export function initNativeRuntime() {
  if (runtimeReady) return;
  runtimeReady = true;

  updateOnlineBanner();

  // If a remote product/pet image (added later by a vendor or admin) cannot be
  // loaded while offline, show the bundled paw placeholder instead of a
  // broken-image icon.
  document.addEventListener('error', (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    if (img.dataset.fallback === '1') return;
    const src = img.getAttribute('src') || '';
    if (!src || src.startsWith('/media/')) return;
    img.dataset.fallback = '1';
    img.src = '/media/placeholder.svg';
  }, true);

  window.addEventListener('online', () => {
    updateOnlineBanner();
    autoRefresh();
  });
  window.addEventListener('offline', updateOnlineBanner);

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      updateOnlineBanner();
      if (Date.now() - lastAutoRefresh > 15000) autoRefresh();
    }
  });

  window.addEventListener('focus', () => {
    if (Date.now() - lastAutoRefresh > 20000) autoRefresh();
  });

  // Background refresh so newly added backend entries show up without a
  // manual reload. Skipped while a modal or text field is active.
  window.setInterval(() => {
    if (document.visibilityState === 'visible' && Date.now() - lastAutoRefresh > 55000) {
      autoRefresh();
    }
  }, 30000);

  // Tab bar: switch tabs without stacking history, tap active tab to scroll up.
  document.addEventListener('click', (e) => {
    const tab = e.target instanceof Element ? e.target.closest('.app-tab') : null;
    if (!tab) return;
    e.preventDefault();
    const target = tab.dataset.tab;
    const current = baseRoute();
    if (current === target) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    try {
      history.replaceState(null, '', '#' + target);
    } catch {
      window.location.hash = target;
      return;
    }
    window.dispatchEvent(new Event('hashchange'));
  });

  // Back button in the app bar.
  document.addEventListener('click', (e) => {
    const back = e.target instanceof Element ? e.target.closest('#app-back-btn') : null;
    if (!back) return;
    if (window.history.length > 1) {
      window.history.back();
    } else {
      navigate(tabForRoute());
    }
  });

  // Pull-to-refresh.
  let startY = 0;
  let pulling = false;
  let distance = 0;

  document.addEventListener('touchstart', (e) => {
    if (refreshing || e.touches.length !== 1) return;
    if ((window.scrollY || document.documentElement.scrollTop || 0) > 0) return;
    const target = e.target instanceof Element ? e.target : null;
    if (target && target.closest('input, textarea, select, .modal-overlay, .app-tabbar, .app-bar, .app-hscroll')) return;
    startY = e.touches[0].clientY;
    pulling = true;
    distance = 0;
  }, { passive: true });

  document.addEventListener('touchmove', (e) => {
    if (!pulling || refreshing) return;
    const dy = e.touches[0].clientY - startY;
    if (dy <= 0) {
      distance = 0;
      return;
    }
    distance = Math.min(110, dy * 0.5);
    const ptr = document.getElementById('app-ptr');
    if (ptr) {
      ptr.classList.toggle('visible', distance > 10);
      ptr.style.transform = `translate(-50%, ${Math.max(-10, distance - 42)}px) rotate(${distance * 2.5}deg)`;
    }
  }, { passive: true });

  document.addEventListener('touchend', () => {
    if (!pulling) return;
    pulling = false;
    if (distance >= 64) {
      manualRefresh();
    } else {
      const ptr = document.getElementById('app-ptr');
      ptr?.classList.remove('visible');
      if (ptr) ptr.style.transform = '';
    }
    distance = 0;
  });
}
