// ==========================================
// PAWCARE - Shared UI Components
// Includes Role-based Navbar, Google Maps,
// Google Reviews, and Demo Sign-In Modals
// ==========================================

import {
  getCurrentUser,
  logout,
  getCartCount,
  getCities,
  getSelectedCity,
  getGoogleReviews,
  addGoogleReview,
  googleLogin,
  isDemoMode,
  activateDemo,
  deactivateDemo
} from './db.js';
import { navigate, getCurrentRoute } from './router.js';
import { escapeHtml, jsArg, safeUrl, cssToken } from './lib/escape.js';

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================

let toastContainer = null;

export function initToast() {
  if (!document.querySelector('.toast-container')) {
    toastContainer = document.createElement('div');
    toastContainer.className = 'toast-container';
    toastContainer.setAttribute('aria-live', 'polite');
    toastContainer.setAttribute('aria-atomic', 'false');
    document.body.appendChild(toastContainer);
  } else {
    toastContainer = document.querySelector('.toast-container');
  }
}

export function showToast(message, type = 'success') {
  if (!toastContainer) initToast();

  const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', info: 'fa-info-circle', warning: 'fa-triangle-exclamation' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.setAttribute('role', type === 'error' ? 'alert' : 'status');

  const icon = document.createElement('i');
  icon.className = `fas ${icons[type] || 'fa-info-circle'} toast-icon`;
  icon.setAttribute('aria-hidden', 'true');

  const text = document.createElement('span');
  text.className = 'toast-message';
  text.textContent = String(message ?? '');

  toast.append(icon, text);
  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 3200);
}

// ==========================================
// NAVBAR (ROLE-AWARE)
// ==========================================

export function renderNavbar() {
  const user = getCurrentUser();
  const cartCount = getCartCount();
  const route = getCurrentRoute();
  const role = cssToken(user?.role || 'user');

  const navLinks = [
    { path: '/', label: 'Home', icon: 'fa-home' },
    { path: '/shop', label: 'Shop', icon: 'fa-shopping-bag' },
    { path: '/vets', label: 'Vets', icon: 'fa-user-doctor' },
    { path: '/adoption', label: 'Adopt', icon: 'fa-heart' },
    { path: '/boarding', label: 'Boarding', icon: 'fa-house' },
    { path: '/lost-found', label: 'Lost & Found', icon: 'fa-search' },
    { path: '/places', label: 'Places', icon: 'fa-map-marker-alt' },
    { path: '/health', label: 'Health', icon: 'fa-heartbeat' },
  ];

  const isActive = (linkPath) =>
    route === linkPath || (linkPath !== '/' && route.startsWith(linkPath));

  // Custom role-based portal button in navbar
  let rolePortalHtml = '';
  if (user && user.role === 'admin') {
    rolePortalHtml = `
      <a class="nav-portal-badge admin-badge-btn ${route.startsWith('/admin') ? 'active' : ''}" href="#/admin">
        <i class="fas fa-shield-halved" aria-hidden="true"></i> Admin Portal
      </a>
    `;
  } else if (user && user.role === 'vendor') {
    rolePortalHtml = `
      <a class="nav-portal-badge vendor-badge-btn ${route.startsWith('/vendor') ? 'active' : ''}" href="#/vendor">
        <i class="fas fa-store" aria-hidden="true"></i> Vendor Hub
      </a>
    `;
  }

  const avatarHtml = user
    ? (String(user.avatar || '').startsWith('http')
        ? `<img src="${safeUrl(user.avatar)}" class="avatar-img-circle" alt="">`
        : escapeHtml(user.avatar || 'U'))
    : '';

  return `
    <nav class="navbar" id="main-navbar" aria-label="Main navigation">
      <a class="nav-brand" href="#/" aria-label="PawCare home">
        <div class="nav-brand-icon" aria-hidden="true">🐾</div>
        <span class="nav-brand-text">PawCare</span>
      </a>

      <div class="nav-links" id="nav-links">
        ${navLinks.map(link => `
          <a class="nav-link ${isActive(link.path) ? 'active' : ''}"
             href="#${link.path}" ${isActive(link.path) ? 'aria-current="page"' : ''}>${link.label}</a>
        `).join('')}
      </div>

      <div class="nav-actions">
        ${rolePortalHtml}

        <button type="button" class="nav-cart" onclick="window.location.hash='/cart'" id="nav-cart-btn" title="View Cart" aria-label="View shopping cart">
          <i class="fas fa-shopping-cart" aria-hidden="true"></i>
          <span class="cart-badge" id="cart-badge" data-count="${cartCount}">${cartCount > 0 ? cartCount : ''}</span>
        </button>

        ${user ? `
          <div class="nav-user-container">
            <button type="button" class="nav-user-avatar role-${role}" id="user-avatar-btn"
                    title="${escapeHtml(user.name)} (${escapeHtml((user.role || 'user').toUpperCase())})"
                    aria-label="Account menu for ${escapeHtml(user.name)}" aria-haspopup="true" aria-expanded="false">
              ${avatarHtml}
            </button>
            <div class="user-dropdown" id="user-dropdown" role="menu">
              <div class="dropdown-header">
                <div class="dropdown-name">${escapeHtml(user.name)}</div>
                <div class="dropdown-email">${escapeHtml(user.email)}</div>
                <div class="dropdown-role-tag role-tag-${role}">
                  ${user.role === 'admin' ? '<i class="fas fa-shield-alt" aria-hidden="true"></i> ADMINISTRATOR' : user.role === 'vendor' ? '<i class="fas fa-store" aria-hidden="true"></i> VERIFIED VENDOR' : '<i class="fas fa-paw" aria-hidden="true"></i> PET PARENT'}
                </div>
              </div>

              ${user.role === 'admin' ? `
                <a class="dropdown-item highlight" href="#/admin" role="menuitem">
                  <i class="fas fa-gauge-high" aria-hidden="true"></i> Admin Control Center
                </a>
              ` : ''}

              ${user.role === 'vendor' ? `
                <a class="dropdown-item highlight" href="#/vendor" role="menuitem">
                  <i class="fas fa-boxes-stacked" aria-hidden="true"></i> Vendor Dashboard &amp; Stock
                </a>
              ` : ''}

              <a class="dropdown-item" href="#/health" role="menuitem">
                <i class="fas fa-heartbeat" aria-hidden="true"></i> My Pet Health
              </a>
              <a class="dropdown-item" href="#/bookings" role="menuitem">
                <i class="fas fa-calendar" aria-hidden="true"></i> My Bookings
              </a>
              <a class="dropdown-item" href="#/orders" role="menuitem">
                <i class="fas fa-box" aria-hidden="true"></i> My Orders
              </a>

              ${user.role !== 'vendor' && user.role !== 'admin' ? `
                <a class="dropdown-item" href="#/vendor-signup" role="menuitem">
                  <i class="fas fa-store" aria-hidden="true"></i> Become a Vendor
                </a>
              ` : ''}

              <div class="dropdown-divider"></div>
              <button type="button" class="dropdown-item danger" id="logout-btn" role="menuitem">
                <i class="fas fa-sign-out-alt" aria-hidden="true"></i> Logout
              </button>
            </div>
          </div>
        ` : `
          <button type="button" class="nav-user-btn btn-login" onclick="window.location.hash='/login'">Login</button>
          <button type="button" class="nav-user-btn btn-signup" onclick="window.location.hash='/signup'">Sign Up</button>
          <a class="nav-vendor-link" href="#/vendor-signup" title="Sell on PawCare">Sell</a>
        `}

        <button type="button" class="nav-mobile-toggle" id="mobile-toggle" aria-label="Open navigation menu" aria-expanded="false" aria-controls="mobile-nav">
          <i class="fas fa-bars" aria-hidden="true"></i>
        </button>
      </div>
    </nav>

    <!-- Mobile Navigation Drawer -->
    <div class="mobile-nav" id="mobile-nav">
      <div class="mobile-nav-content" role="dialog" aria-modal="true" aria-label="Navigation menu">
        <button type="button" class="mobile-nav-close" id="mobile-nav-close" aria-label="Close navigation menu">
          <i class="fas fa-times" aria-hidden="true"></i>
        </button>

        ${user ? `
          <div style="padding: 16px; background: var(--bg-surface); border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="font-weight: 700;">${escapeHtml(user.name)}</div>
            <div style="font-size: 12px; color: var(--text-muted);">${escapeHtml(user.email)}</div>
            <span class="dropdown-role-tag role-tag-${role}" style="display: inline-block; margin-top: 6px;">
              ${escapeHtml((user.role || 'user').toUpperCase())}
            </span>
          </div>
        ` : ''}

        ${user && user.role === 'admin' ? `
          <a class="nav-link" href="#/admin" onclick="document.getElementById('mobile-nav').classList.remove('show')">
            <i class="fas fa-shield-alt" aria-hidden="true"></i> Admin Dashboard
          </a>
        ` : ''}

        ${user && user.role === 'vendor' ? `
          <a class="nav-link" href="#/vendor" onclick="document.getElementById('mobile-nav').classList.remove('show')">
            <i class="fas fa-store" aria-hidden="true"></i> Vendor Hub
          </a>
        ` : ''}

        ${navLinks.map(link => `
          <a class="nav-link ${route === link.path ? 'active' : ''}"
             href="#${link.path}" onclick="document.getElementById('mobile-nav').classList.remove('show')">
            <i class="fas ${link.icon}" aria-hidden="true"></i> ${link.label}
          </a>
        `).join('')}

        ${!user ? `
          <div style="margin-top: 24px; display: flex; flex-direction: column; gap: 8px;">
            <button type="button" class="btn btn-primary" onclick="window.location.hash='/login'; document.getElementById('mobile-nav').classList.remove('show')">Login</button>
            <button type="button" class="btn btn-outline" onclick="window.location.hash='/signup'; document.getElementById('mobile-nav').classList.remove('show')">Sign Up</button>
            <button type="button" class="btn btn-secondary" onclick="window.location.hash='/vendor-signup'; document.getElementById('mobile-nav').classList.remove('show')">
              <i class="fas fa-store" aria-hidden="true"></i> Register as Vendor
            </button>
          </div>
        ` : `
          <div style="margin-top: 24px;">
            <button type="button" class="btn btn-danger" id="mobile-logout-btn" style="width: 100%;">
              <i class="fas fa-sign-out-alt" aria-hidden="true"></i> Logout
            </button>
          </div>
        `}
      </div>
    </div>
  `;
}

let navbarAbort = null;

export function initNavbarEvents() {
  // Abort listeners from the previous render so they do not accumulate.
  if (navbarAbort) navbarAbort.abort();
  navbarAbort = new AbortController();
  const { signal } = navbarAbort;

  const navbar = document.getElementById('main-navbar');
  if (navbar) {
    const onScroll = () => navbar.classList.toggle('scrolled', window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true, signal });
  }

  const avatarBtn = document.getElementById('user-avatar-btn');
  const dropdown = document.getElementById('user-dropdown');
  if (avatarBtn && dropdown) {
    const setOpen = (open) => {
      dropdown.classList.toggle('show', open);
      avatarBtn.setAttribute('aria-expanded', String(open));
    };
    avatarBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setOpen(!dropdown.classList.contains('show'));
    }, { signal });
    document.addEventListener('click', () => setOpen(false), { signal });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && dropdown.classList.contains('show')) {
        setOpen(false);
        avatarBtn.focus();
      }
    }, { signal });
  }

  const doLogout = async (closeMobile = false) => {
    await logout();
    if (closeMobile) document.getElementById('mobile-nav')?.classList.remove('show');
    showToast('Logged out successfully', 'info');
    navigate('/');
  };

  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => { doLogout(); }, { signal });
  }

  const mobileLogoutBtn = document.getElementById('mobile-logout-btn');
  if (mobileLogoutBtn) {
    mobileLogoutBtn.addEventListener('click', () => { doLogout(true); }, { signal });
  }

  const mobileToggle = document.getElementById('mobile-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const mobileClose = document.getElementById('mobile-nav-close');
  if (mobileToggle && mobileNav) {
    const setMobileOpen = (open) => {
      mobileNav.classList.toggle('show', open);
      mobileToggle.setAttribute('aria-expanded', String(open));
    };
    mobileToggle.addEventListener('click', () => setMobileOpen(true), { signal });
    if (mobileClose) mobileClose.addEventListener('click', () => setMobileOpen(false), { signal });
    mobileNav.addEventListener('click', (e) => {
      if (e.target === mobileNav) setMobileOpen(false);
    }, { signal });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && mobileNav.classList.contains('show')) {
        setMobileOpen(false);
        mobileToggle.focus();
      }
    }, { signal });
  }

  // Hidden demo unlock: long-press the PawCare logo (navbar or auth card) for
  // ~0.75s to open the demo access key dialog. A normal tap still navigates.
  const brandSelector = '.nav-brand';
  const LONG_PRESS_MS = 750;
  let pressTimer = null;
  let pressStart = null;
  let suppressBrandClickUntil = 0;

  const cancelPress = () => {
    if (pressTimer) clearTimeout(pressTimer);
    pressTimer = null;
    pressStart = null;
  };

  document.addEventListener('pointerdown', (e) => {
    if (e.button !== undefined && e.button !== 0) return;
    const brand = e.target instanceof Element ? e.target.closest(brandSelector) : null;
    if (!brand) return;
    cancelPress();
    pressStart = { x: e.clientX, y: e.clientY };
    pressTimer = setTimeout(() => {
      pressTimer = null;
      pressStart = null;
      suppressBrandClickUntil = Date.now() + 700;
      openDemoKeyModal();
    }, LONG_PRESS_MS);
  }, { signal });

  document.addEventListener('pointermove', (e) => {
    if (!pressStart) return;
    if (Math.hypot(e.clientX - pressStart.x, e.clientY - pressStart.y) > 14) cancelPress();
  }, { signal });

  document.addEventListener('pointerup', cancelPress, { signal });
  document.addEventListener('pointercancel', cancelPress, { signal });

  // Swallow the click that follows a long press so the logo does not navigate.
  document.addEventListener('click', (e) => {
    if (Date.now() >= suppressBrandClickUntil) return;
    const brand = e.target instanceof Element ? e.target.closest(brandSelector) : null;
    if (!brand) return;
    e.preventDefault();
    e.stopPropagation();
    suppressBrandClickUntil = 0;
  }, { capture: true, signal });

  // Suppress the mobile link context menu while holding the logo.
  document.addEventListener('contextmenu', (e) => {
    const brand = e.target instanceof Element ? e.target.closest(brandSelector) : null;
    if (brand) e.preventDefault();
  }, { signal });
}

// ==========================================
// GOOGLE MAPS COMPONENT
// ==========================================

export function renderGoogleMap({ title, address, city }) {
  const query = address || `${title}, ${city}`;
  const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(query)}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`;

  return `
    <div class="google-map-card">
      <div class="google-map-header">
        <div class="google-map-title">
          <i class="fas fa-map-location-dot" style="color: #4285F4;" aria-hidden="true"></i>
          <span>${escapeHtml(title)}</span>
        </div>
        <a href="${directionsUrl}" target="_blank" rel="noopener noreferrer" class="google-map-directions-btn">
          <i class="fas fa-diamond-turn-right" aria-hidden="true"></i> Directions in Google Maps
        </a>
      </div>
      <div class="google-map-frame-wrap">
        <iframe
          title="Google Map location of ${escapeHtml(title)}"
          class="google-map-iframe"
          src="${mapEmbedUrl}"
          loading="lazy"
          referrerpolicy="no-referrer-when-downgrade">
        </iframe>
      </div>
      <div class="google-map-footer">
        <div class="google-map-address">
          <i class="fas fa-location-dot" aria-hidden="true"></i> ${escapeHtml(address || query)}
        </div>
        <div class="google-map-badge">
          <img src="https://upload.wikimedia.org/wikipedia/commons/2/2f/Google_2015_logo.svg" alt="Google" style="height: 14px; vertical-align: middle;"> Maps Verified
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// GOOGLE REVIEWS COMPONENT
// ==========================================

const DEFAULT_AVATAR = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=60&h=60&fit=crop';

export function renderGoogleReviews({ entityId, entityName, rating = 4.9, count = 230 }) {
  const reviews = getGoogleReviews(entityId);
  const safeRating = Number(rating) || 4.9;
  const displayRating = safeRating.toFixed(1);
  const safeCount = Math.max(0, Number(count) || 0);

  return `
    <div class="google-reviews-section">
      <div class="google-reviews-header">
        <div class="google-rating-score-block">
          <div class="google-g-logo">
            <svg viewBox="0 0 48 48" width="28" height="28" aria-hidden="true">
              <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
              <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
              <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
              <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
            </svg>
          </div>
          <div>
            <div class="google-score-number">${displayRating} <span class="google-stars" aria-hidden="true">★★★★★</span></div>
            <div class="google-score-label">Based on ${safeCount}+ verified Google Reviews</div>
          </div>
        </div>

        <button type="button" class="btn btn-outline btn-sm write-review-btn" onclick="window.openGoogleReviewModal(${jsArg(entityId)}, ${jsArg(entityName)})">
          <i class="fas fa-pen" aria-hidden="true"></i> Write a Google Review
        </button>
      </div>

      <div class="google-reviews-grid">
        ${reviews.length > 0 ? reviews.map(r => {
          const stars = Math.max(0, Math.min(5, Math.round(Number(r.rating) || 0)));
          return `
          <div class="google-review-card">
            <div class="google-review-top">
              <img src="${safeUrl(r.authorAvatar, DEFAULT_AVATAR)}" class="google-review-avatar" alt="">
              <div class="google-review-author-info">
                <div class="google-review-author">${escapeHtml(r.authorName || 'Anonymous')}</div>
                <div class="google-review-level"><i class="fas fa-shield-cat" aria-hidden="true"></i> ${escapeHtml(r.reviewerLevel || 'Verified Pet Parent')} · ${escapeHtml(r.date || '')}</div>
              </div>
              <div class="google-mini-logo">
                <i class="fab fa-google" style="color: #4285F4;" aria-hidden="true"></i>
              </div>
            </div>
            <div class="google-review-rating" aria-label="${stars} out of 5 stars">
              ${'★'.repeat(stars)}${'☆'.repeat(5 - stars)}
            </div>
            <p class="google-review-text">${escapeHtml(r.text || '')}</p>
            <div class="google-review-footer">
              <span class="review-helpful"><i class="far fa-thumbs-up" aria-hidden="true"></i> Helpful (${Number(r.likes) || 4})</span>
            </div>
          </div>
        `;
        }).join('') : `
          <div class="empty-reviews-hint">
            <i class="fab fa-google" aria-hidden="true"></i>
            <span>Be the first to leave a Google Review for ${escapeHtml(entityName)}!</span>
          </div>
        `}
      </div>
    </div>
  `;
}

// Attach review modal opener to window
window.openGoogleReviewModal = function(entityId, entityName) {
  const modal = showModal(`Write a Google Review for ${entityName}`, `
    <form id="submit-google-review-form">
      <div style="text-align: center; margin-bottom: 20px;">
        <div id="star-rating-label" style="font-size: 13px; color: var(--text-muted); margin-bottom: 8px;">Select Star Rating</div>
        <div class="star-rating-select" id="star-rating-select" role="group" aria-labelledby="star-rating-label">
          ${[1, 2, 3, 4, 5].map(n => `
            <button type="button" class="star-pick ${n === 5 ? 'active' : ''}" data-val="${n}" aria-label="${n} star${n > 1 ? 's' : ''}">
              <i class="fas fa-star" aria-hidden="true"></i>
            </button>
          `).join('')}
        </div>
      </div>
      <div class="form-group">
        <label class="form-label" for="rev-name">Your Name</label>
        <input type="text" class="form-input" id="rev-name" placeholder="E.g. Priya Sharma" required value="${escapeHtml(getCurrentUser()?.name || '')}">
      </div>
      <div class="form-group">
        <label class="form-label" for="rev-text">Review Details</label>
        <textarea class="form-input" id="rev-text" placeholder="Share your experience with this service / product to help other pet parents..." required rows="4"></textarea>
      </div>
      <div style="display: flex; justify-content: flex-end; gap: 10px; margin-top: 20px;">
        <button type="button" class="btn btn-outline" onclick="window.closeActiveModal()">Cancel</button>
        <button type="submit" class="btn btn-primary"><i class="fab fa-google" aria-hidden="true"></i> Post Review</button>
      </div>
    </form>
  `);

  let currentStars = 5;
  document.querySelectorAll('.star-pick').forEach(star => {
    star.addEventListener('click', () => {
      currentStars = Number(star.dataset.val);
      document.querySelectorAll('.star-pick').forEach(s => {
        const active = Number(s.dataset.val) <= currentStars;
        s.classList.toggle('active', active);
        s.setAttribute('aria-pressed', String(Number(s.dataset.val) === currentStars));
      });
    });
  });

  document.getElementById('submit-google-review-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rev-name').value;
    const text = document.getElementById('rev-text').value;
    addGoogleReview({
      entityId,
      entityName,
      authorName: name,
      rating: currentStars,
      text,
      authorAvatar: getCurrentUser()?.avatar || DEFAULT_AVATAR
    });
    modal.close();
    showToast('Your Google review was posted successfully! ⭐', 'success');
    window.dispatchEvent(new Event('hashchange'));
  });
};

window.openGoogleMapModal = function(title, address) {
  showModal(`${title} - Map & Location`, `
    <div style="min-width: 300px; max-width: 620px;">
      ${renderGoogleMap({ title, address })}
    </div>
  `);
};

window.openGoogleReviewsModal = function(entityId, entityName, rating = 4.9, count = 25) {
  showModal(`${entityName} - Google Reviews`, `
    <div style="min-width: 300px; max-width: 650px;">
      ${renderGoogleReviews({ entityId, entityName, rating: Number(rating) || 4.9, count: Number(count) || 25 })}
    </div>
  `);
};

// ==========================================
// DEMO SIGN-IN MODAL (not real Google OAuth)
// ==========================================

export function openGoogleLoginModal() {
  const modal = showModal('Demo Sign-In', `
    <div class="google-auth-chooser">
      <div style="text-align: center; margin-bottom: 20px;">
        <svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>
        <h3 style="margin-top: 10px; font-family: var(--font-heading);">Choose a demo account</h3>
        <p style="font-size: 13px; color: var(--text-muted);">Demo sign-in only — this is not real Google OAuth and no Google account is contacted.</p>
      </div>

      <div class="google-accounts-list">
        <!-- Option 1: Pet Parent -->
        <button type="button" class="google-account-item" id="google-acc-user">
          <img src="https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop" class="google-acc-avatar" alt="">
          <div class="google-acc-details">
            <div class="google-acc-name">Sandeep Kumar</div>
            <div class="google-acc-email">sandeep@example.com</div>
            <span class="badge-role-pill user">Pet Parent</span>
          </div>
          <i class="fas fa-chevron-right" style="color: var(--text-muted);" aria-hidden="true"></i>
        </button>

        <!-- Option 2: Vendor Partner -->
        <button type="button" class="google-account-item" id="google-acc-vendor">
          <img src="https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=80&h=80&fit=crop" class="google-acc-avatar" alt="">
          <div class="google-acc-details">
            <div class="google-acc-name">PawStyle Studio (Vendor)</div>
            <div class="google-acc-email">vendor@pawstyle.com</div>
            <span class="badge-role-pill vendor">Verified Vendor</span>
          </div>
          <i class="fas fa-chevron-right" style="color: var(--text-muted);" aria-hidden="true"></i>
        </button>

        <!-- Option 3: Super Admin -->
        <button type="button" class="google-account-item" id="google-acc-admin">
          <img src="https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop" class="google-acc-avatar" alt="">
          <div class="google-acc-details">
            <div class="google-acc-name">PawCare Admin</div>
            <div class="google-acc-email">admin@pawcare.com</div>
            <span class="badge-role-pill admin">Administrator</span>
          </div>
          <i class="fas fa-chevron-right" style="color: var(--text-muted);" aria-hidden="true"></i>
        </button>
      </div>

      <div style="text-align: center; margin-top: 16px; font-size: 12px; color: var(--text-muted);">
        Local demo accounts · No external sign-in provider is used
      </div>
    </div>
  `);

  const attachAccountClick = (id, accountData) => {
    document.getElementById(id)?.addEventListener('click', async () => {
      const res = await googleLogin(accountData);
      if (!res || !res.success) {
        showToast(res?.error || 'Account suspended or blocked by administrator.', 'error');
        return;
      }
      modal.close();
      showToast(`Welcome back, ${res.user.name}! 🎉`, 'success');

      // Auto-route based on role
      if (res.user.role === 'admin') {
        navigate('/admin');
      } else if (res.user.role === 'vendor') {
        navigate('/vendor');
      } else {
        navigate('/');
      }
    });
  };

  attachAccountClick('google-acc-user', {
    name: 'Sandeep Kumar',
    email: 'sandeep@example.com',
    role: 'user',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=80&h=80&fit=crop'
  });

  attachAccountClick('google-acc-vendor', {
    name: 'PawStyle Studio',
    email: 'vendor@pawstyle.com',
    role: 'vendor',
    storeName: 'PawStyle Wearables & Gear',
    avatar: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=80&h=80&fit=crop'
  });

  attachAccountClick('google-acc-admin', {
    name: 'Super Admin',
    email: 'admin@pawcare.com',
    role: 'admin',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=80&h=80&fit=crop'
  });
}

// ==========================================
// HIDDEN DEMO ACCESS DIALOG (long-press the PawCare logo)
// ==========================================

export function openDemoKeyModal() {
  if (document.getElementById('demo-key-form')) return;
  const alreadyEnabled = isDemoMode();

  const modal = showModal('Demo Access', `
    <form id="demo-key-form" novalidate>
      <p style="font-size: 14px; color: var(--text-secondary); margin-bottom: 16px;">
        Enter the demo access key to unlock the demo accounts on this device only.
        Everyone else still has to sign up normally.
      </p>

      ${alreadyEnabled ? `
        <div style="display: flex; align-items: center; gap: 8px; padding: 10px 12px; border-radius: var(--radius-md); background: rgba(20, 184, 166, 0.12); border: 1px solid rgba(20, 184, 166, 0.3); color: #2DD4BF; font-size: 13px; font-weight: 600; margin-bottom: 16px;">
          <i class="fas fa-circle-check" aria-hidden="true"></i>
          Demo sign-in is already enabled on this device.
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label" for="demo-key-input">Demo access key</label>
        <input type="password" class="form-input" id="demo-key-input" placeholder="Enter demo access key"
               autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" required>
      </div>

      <div id="demo-key-error" role="alert" style="display: none; color: #FB7185; font-size: 13px; margin-bottom: 12px;"></div>

      <div style="display: flex; flex-wrap: wrap; gap: 10px; justify-content: flex-end; align-items: center; margin-top: 8px;">
        ${alreadyEnabled ? `
          <button type="button" class="btn btn-outline btn-sm" id="demo-key-disable-btn" style="margin-right: auto;">
            <i class="fas fa-lock" aria-hidden="true"></i> Turn off demo mode
          </button>
        ` : ''}
        <button type="button" class="btn btn-outline" onclick="window.closeActiveModal()">Cancel</button>
        <button type="submit" class="btn btn-primary" id="demo-key-submit">
          <i class="fas fa-unlock" aria-hidden="true"></i> Unlock Demo
        </button>
      </div>
    </form>
  `);

  const form = modal.overlay.querySelector('#demo-key-form');
  const input = modal.overlay.querySelector('#demo-key-input');
  const errorBox = modal.overlay.querySelector('#demo-key-error');
  const submitBtn = modal.overlay.querySelector('#demo-key-submit');

  const showError = (message) => {
    errorBox.textContent = message || '';
    errorBox.style.display = message ? 'block' : 'none';
  };

  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const key = input.value.trim();
    if (!key) {
      showError('Please enter the demo access key.');
      input.focus();
      return;
    }
    showError('');
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin" aria-hidden="true"></i> Checking…';
    const res = await activateDemo(key);
    submitBtn.disabled = false;
    submitBtn.innerHTML = '<i class="fas fa-unlock" aria-hidden="true"></i> Unlock Demo';

    if (!res.success) {
      showError(res.error || 'Could not enable demo mode.');
      input.select?.();
      return;
    }

    modal.close();
    showToast('Demo accounts unlocked on this device. 🎉', 'success');
    if (!getCurrentUser() && getCurrentRoute() !== '/login') {
      navigate('/login');
    } else {
      window.dispatchEvent(new Event('hashchange'));
    }
  });

  modal.overlay.querySelector('#demo-key-disable-btn')?.addEventListener('click', async () => {
    const res = await deactivateDemo();
    if (!res.success) {
      showError(res.error || 'Could not turn off demo mode.');
      return;
    }
    modal.close();
    showToast('Demo mode turned off on this device.', 'info');
    window.dispatchEvent(new Event('hashchange'));
  });

  input?.focus();
}

// ==========================================
// LOCATION BAR
// ==========================================

export function renderLocationBar() {
  const cities = getCities();
  const selected = getSelectedCity();

  return `
    <div class="location-bar" id="location-bar">
      <i class="fas fa-map-marker-alt" aria-hidden="true"></i>
      <label for="city-selector">Showing results for</label>
      <select id="city-selector" onchange="window.dispatchEvent(new CustomEvent('cityChange', {detail: this.value}))">
        <option value="All" ${selected === 'All' ? 'selected' : ''}>All Cities</option>
        ${cities.map(city => `<option value="${escapeHtml(city)}" ${city === selected ? 'selected' : ''}>${escapeHtml(city)}</option>`).join('')}
      </select>
    </div>
  `;
}

// ==========================================
// FOOTER
// ==========================================

export function renderFooter() {
  return `
    <footer class="footer">
      <div class="footer-content">
        <div class="footer-brand">
          <div class="nav-brand">
            <div class="nav-brand-icon" aria-hidden="true">🐾</div>
            <span class="nav-brand-text">PawCare</span>
          </div>
          <p>Your complete pet care platform. From vet visits to pet shopping, adoption to boarding — everything your pet needs, in one place.</p>
          <div class="footer-socials">
            <div class="footer-social" aria-hidden="true"><i class="fab fa-facebook-f"></i></div>
            <div class="footer-social" aria-hidden="true"><i class="fab fa-instagram"></i></div>
            <div class="footer-social" aria-hidden="true"><i class="fab fa-twitter"></i></div>
            <div class="footer-social" aria-hidden="true"><i class="fab fa-youtube"></i></div>
          </div>
        </div>

        <div class="footer-col">
          <h4>Services</h4>
          <div class="footer-links">
            <a class="footer-link" href="#/vets">Find a Vet</a>
            <a class="footer-link" href="#/boarding">Pet Boarding</a>
            <a class="footer-link" href="#/adoption">Adopt a Pet</a>
            <a class="footer-link" href="#/lost-found">Lost &amp; Found</a>
            <a class="footer-link" href="#/health">Health Tracker</a>
          </div>
        </div>

        <div class="footer-col">
          <h4>Marketplace</h4>
          <div class="footer-links">
            <a class="footer-link" href="#/shop?category=Clothing">Pet Wearables &amp; Clothes</a>
            <a class="footer-link" href="#/shop?category=Food">Pet Food &amp; Nutrition</a>
            <a class="footer-link" href="#/shop?category=Medicine">Pharmacy &amp; First Aid</a>
            <a class="footer-link" href="#/shop?category=Accessories">Toys &amp; Accessories</a>
            <a class="footer-link" href="#/vendor-signup" style="color: var(--primary); font-weight: 600;">Become a Vendor Partner</a>
          </div>
        </div>

        <div class="footer-col">
          <h4>Portals &amp; Support</h4>
          <div class="footer-links">
            <a class="footer-link" href="#/vendor">Vendor Hub</a>
            <a class="footer-link" href="#/admin">Admin Portal</a>
            <a class="footer-link" href="#/places">Pet-Friendly Places</a>
            <a class="footer-link" href="#/stray-reports">Report Stray Animal</a>
            <a class="footer-link" href="#/cremation">Pet Memorials</a>
          </div>
        </div>
      </div>

      <div class="footer-bottom">
        <span>© 2024-2026 PawCare Platform. All rights reserved. Made with ❤️ for pets.</span>
        <span><i class="fab fa-google" aria-hidden="true"></i> Google Maps &amp; Reviews Integrated · Trusted by 10,000+ pet parents</span>
      </div>
    </footer>
  `;
}

// ==========================================
// STAR RATING
// ==========================================

export function renderStars(rating) {
  const value = Number(rating) || 0;
  const full = Math.floor(value);
  const half = value % 1 >= 0.5;
  let html = '';
  for (let i = 0; i < 5; i++) {
    if (i < full) html += '<i class="fas fa-star"></i>';
    else if (i === full && half) html += '<i class="fas fa-star-half-alt"></i>';
    else html += '<i class="far fa-star empty"></i>';
  }
  return `<div class="stars" aria-label="${value} out of 5 stars">${html}<span class="rating-text">${value}</span></div>`;
}

// ==========================================
// MODAL HELPER
// ==========================================

let activeModal = null;

export function showModal(title, content, onClose) {
  if (activeModal) activeModal.close();

  const previouslyFocused = document.activeElement;

  const overlay = document.createElement('div');
  overlay.className = 'modal-overlay';
  overlay.id = 'active-modal';
  overlay.innerHTML = `
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div class="modal-header">
        <h2 id="modal-title">${escapeHtml(title)}</h2>
        <button type="button" class="modal-close" id="modal-close-btn" aria-label="Close dialog">
          <i class="fas fa-times" aria-hidden="true"></i>
        </button>
      </div>
      <div class="modal-body">
        ${content}
      </div>
    </div>
  `;

  document.body.appendChild(overlay);
  document.body.style.overflow = 'hidden';

  const focusableSelector = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const onKeyDown = (e) => {
    if (!overlay.isConnected) {
      document.removeEventListener('keydown', onKeyDown);
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      closeModal();
      return;
    }
    if (e.key === 'Tab') {
      const items = Array.from(overlay.querySelectorAll(focusableSelector)).filter(el => el.offsetParent !== null || el === document.activeElement);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  };
  document.addEventListener('keydown', onKeyDown);

  // Clean up even if the overlay is removed directly (e.g. legacy inline onclick).
  const observer = new MutationObserver(() => {
    if (!overlay.isConnected) {
      observer.disconnect();
      document.removeEventListener('keydown', onKeyDown);
      if (!document.querySelector('.modal-overlay')) {
        document.body.style.overflow = '';
      }
    }
  });
  observer.observe(document.body, { childList: true });

  let closed = false;
  const closeModal = () => {
    if (closed) return;
    closed = true;
    observer.disconnect();
    document.removeEventListener('keydown', onKeyDown);
    overlay.remove();
    if (!document.querySelector('.modal-overlay')) {
      document.body.style.overflow = '';
    }
    if (activeModal && activeModal.overlay === overlay) activeModal = null;
    if (previouslyFocused && typeof previouslyFocused.focus === 'function') {
      previouslyFocused.focus({ preventScroll: true });
    }
    if (onClose) onClose();
  };

  overlay.querySelector('#modal-close-btn').addEventListener('click', closeModal);
  overlay.addEventListener('click', (e) => {
    if (e.target === overlay) closeModal();
  });

  // Move focus into the dialog.
  const firstFocusable = overlay.querySelector(focusableSelector);
  if (firstFocusable) firstFocusable.focus({ preventScroll: true });

  activeModal = { close: closeModal, overlay };
  return activeModal;
}

window.closeActiveModal = function() {
  if (activeModal) activeModal.close();
};

// ==========================================
// UPDATE CART BADGE
// ==========================================

export function updateCartBadge() {
  const badge = document.getElementById('cart-badge');
  const count = getCartCount();
  if (badge) {
    badge.textContent = count > 0 ? count : '';
    badge.dataset.count = count;
  }
}
