// ==========================================
// PAWCARE - Native app screens
// ==========================================
// App-style Home, Services, Activity and Account screens used inside the
// Android app shell. They read from the local cache (bundled seed data +
// rows synced from the backend) and never render the marketing website chrome.

import * as db from '../db.js';
import { navigate, getCurrentRoute } from '../router.js';
import { escapeHtml, safeUrl, rupees, num, encodeParam } from '../lib/escape.js';
import { showModal, showToast, updateCartBadge } from '../components.js';
import { APP_VERSION } from '../lib/platform.js';
import { baseRoute } from './shell.js';

const PLACEHOLDER = '/media/placeholder.svg';

const QUICK_ACTIONS = [
  { href: '/vets', icon: 'fa-user-doctor', color: 'amber', label: 'Vets' },
  { href: '/shop', icon: 'fa-bag-shopping', color: 'purple', label: 'Shop' },
  { href: '/adoption', icon: 'fa-heart', color: 'rose', label: 'Adopt' },
  { href: '/boarding', icon: 'fa-house-user', color: 'blue', label: 'Boarding' },
  { href: '/lost-found', icon: 'fa-search-location', color: 'teal', label: 'Lost & Found' },
  { href: '/health', icon: 'fa-heartbeat', color: 'green', label: 'Health' }
];

const SHOP_CATEGORIES = [
  { key: 'Food', label: 'Food & Treats', icon: 'fa-bowl-food' },
  { key: 'Clothing', label: 'Wearables', icon: 'fa-shirt' },
  { key: 'Medicine', label: 'Medicine', icon: 'fa-pills' },
  { key: 'Accessories', label: 'Toys & Gear', icon: 'fa-baseball' }
];

const SERVICES = [
  {
    title: 'Health & Care',
    items: [
      { href: '/vets', icon: 'fa-user-doctor', color: 'amber', title: 'Vets & Hospitals', desc: '24/7 emergency, video consults and clinic bookings' },
      { href: '/health', icon: 'fa-heartbeat', color: 'green', title: 'Pet Health Tracker', desc: 'Vaccinations, vet visits and reminders' },
      { href: '/boarding', icon: 'fa-house-user', color: 'blue', title: 'Boarding & Pet Sitting', desc: 'Premium resorts and loving home stays' },
      { href: '/food-suppliers', icon: 'fa-utensils', color: 'pink', title: 'Fresh Food Suppliers', desc: 'Home-cooked meals from local kitchens' },
      { href: '/shop?category=Medicine', icon: 'fa-pills', color: 'indigo', title: 'Pet Medicine', desc: 'Flea & tick, joint care, calming and first aid' }
    ]
  },
  {
    title: 'Love & Community',
    items: [
      { href: '/adoption', icon: 'fa-heart', color: 'rose', title: 'Adopt or Rehome', desc: 'Give a rescue pet a forever home' },
      { href: '/lost-found', icon: 'fa-search-location', color: 'purple', title: 'Lost & Found', desc: 'Help reunite pets with their families' },
      { href: '/stray-reports', icon: 'fa-paw', color: 'cyan', title: 'Stray Reports', desc: 'Report stray or injured animals nearby' },
      { href: '/cremation', icon: 'fa-dove', color: 'sky', title: 'Pet Cremation & Memorial', desc: 'Dignified farewell services' }
    ]
  },
  {
    title: 'Out & About',
    items: [
      { href: '/places', icon: 'fa-map-marked-alt', color: 'orange', title: 'Pet-Friendly Places', desc: 'Cafes, resorts and pet festivals' },
      { href: '/shop', icon: 'fa-bag-shopping', color: 'amber', title: 'Pet Marketplace', desc: 'Clothes, food, toys and accessories' }
    ]
  }
];

function greetingWord() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function screenHead(title, subtitle) {
  return `
    <div class="app-screen-head">
      <h1>${escapeHtml(title)}</h1>
      <p>${escapeHtml(subtitle)}</p>
    </div>
  `;
}

function openCityPicker() {
  const cities = db.getCities();
  const current = db.getSelectedCity();
  const modal = showModal('Choose your city', `
    <p class="app-sheet-hint">We will show vets, boarding, adoption pets and places near you.</p>
    <div class="app-city-list">
      <button type="button" class="app-city-option ${current === 'All' ? 'active' : ''}" data-city="All">
        <span><i class="fas fa-globe" aria-hidden="true"></i> All Cities</span>
        ${current === 'All' ? '<i class="fas fa-circle-check" aria-hidden="true"></i>' : ''}
      </button>
      ${cities.map((city) => `
        <button type="button" class="app-city-option ${city === current ? 'active' : ''}" data-city="${escapeHtml(city)}">
          <span><i class="fas fa-location-dot" aria-hidden="true"></i> ${escapeHtml(city)}</span>
          ${city === current ? '<i class="fas fa-circle-check" aria-hidden="true"></i>' : ''}
        </button>
      `).join('')}
    </div>
  `);

  modal.overlay.querySelectorAll('.app-city-option').forEach((btn) => {
    btn.addEventListener('click', () => {
      const city = btn.dataset.city || 'All';
      modal.close();
      window.dispatchEvent(new CustomEvent('cityChange', { detail: city }));
      showToast(city === 'All' ? 'Showing all cities' : `Showing results for ${city}`, 'info');
    });
  });
}

// ===========================================================================
// HOME
// ===========================================================================

export function renderAppHome() {
  const user = db.getCurrentUser();
  const city = db.getSelectedCity();
  const products = db.getProducts();
  const adoption = db.getAdoption();
  const doctors = db.getDoctors();
  const orders = user ? db.getUserOrders(user.id) : [];
  const bookings = user ? db.getUserBookings(user.id) : [];
  const firstName = user ? String(user.name || 'Pet Parent').trim().split(/\s+/)[0] : 'Pet Parent';
  const selectedCity = city === 'All' ? 'All cities' : city;

  const categories = SHOP_CATEGORIES.map((cat) => {
    const items = products.filter((p) => p.category === cat.key);
    return { ...cat, count: items.length, image: items[0]?.image || PLACEHOLDER };
  });

  const featured = [...products]
    .sort((a, b) => (num(b.rating, 0) * 100 + num(b.reviews, 0) / 100) - (num(a.rating, 0) * 100 + num(a.reviews, 0) / 100))
    .slice(0, 8);

  return `
    <div class="app-home">
      <section class="app-home-top">
        <div class="app-home-top-row">
          <div class="app-home-greeting">
            <p class="app-greeting">${greetingWord()}, ${escapeHtml(firstName)}</p>
            <p class="app-greeting-sub">${user ? 'What does your pet need today?' : 'Everything your pet needs, in one app'}</p>
          </div>
          <button type="button" class="app-city-btn" id="app-city-btn" aria-label="Change city">
            <i class="fas fa-location-dot" aria-hidden="true"></i>
            <span>${escapeHtml(selectedCity)}</span>
            <i class="fas fa-chevron-down" aria-hidden="true"></i>
          </button>
        </div>

        <form class="app-search" id="app-search-form" role="search">
          <i class="fas fa-magnifying-glass" aria-hidden="true"></i>
          <input type="search" id="app-search-input" placeholder="Search food, toys, medicine..." autocomplete="off" enterkeyhint="search" aria-label="Search products">
          <button type="submit" class="app-search-go" aria-label="Search"><i class="fas fa-arrow-right" aria-hidden="true"></i></button>
        </form>
      </section>

      <section class="app-section app-quick-section">
        <div class="app-quick-grid">
          ${QUICK_ACTIONS.map((a) => `
            <a class="app-quick" href="#${a.href}">
              <span class="app-quick-icon ${a.color}"><i class="fas ${a.icon}" aria-hidden="true"></i></span>
              <span class="app-quick-label">${a.label}</span>
            </a>
          `).join('')}
        </div>
      </section>

      ${!user ? `
        <section class="app-section">
          <div class="app-signin-card">
            <div class="app-signin-icon"><i class="fas fa-paw" aria-hidden="true"></i></div>
            <div class="app-signin-text">
              <h3>Save your pet's world</h3>
              <p>Sign in to sync orders, bookings and health records across the app and website.</p>
            </div>
            <div class="app-signin-actions">
              <a class="btn btn-primary btn-sm" href="#/login">Sign in</a>
              <a class="btn btn-outline btn-sm" href="#/signup">Create account</a>
            </div>
          </div>
        </section>
      ` : `
        <section class="app-section">
          <div class="app-section-head">
            <h2>My pet care</h2>
            <a href="#/activity">Activity <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
          </div>
          <div class="app-stat-row">
            <a class="app-stat-card" href="#/orders">
              <span class="app-stat-icon purple"><i class="fas fa-box" aria-hidden="true"></i></span>
              <strong>${orders.length}</strong>
              <span>Orders</span>
            </a>
            <a class="app-stat-card" href="#/bookings">
              <span class="app-stat-icon blue"><i class="fas fa-calendar-check" aria-hidden="true"></i></span>
              <strong>${bookings.length}</strong>
              <span>Bookings</span>
            </a>
            <a class="app-stat-card" href="#/health">
              <span class="app-stat-icon green"><i class="fas fa-heart-pulse" aria-hidden="true"></i></span>
              <strong>${db.getCartCount()}</strong>
              <span>In cart</span>
            </a>
          </div>
        </section>
      `}

      <section class="app-section">
        <div class="app-section-head">
          <h2>Shop by category</h2>
          <a href="#/shop">See all <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
        </div>
        <div class="app-hscroll">
          ${categories.map((cat) => `
            <a class="app-cat-card" href="#/shop?category=${encodeParam(cat.key)}">
              <img src="${safeUrl(cat.image)}" alt="" loading="lazy">
              <span class="app-cat-shade"></span>
              <span class="app-cat-body">
                <span class="app-cat-title"><i class="fas ${cat.icon}" aria-hidden="true"></i> ${escapeHtml(cat.label)}</span>
                <span class="app-cat-count">${cat.count} items</span>
              </span>
            </a>
          `).join('')}
        </div>
      </section>

      <section class="app-section">
        <div class="app-section-head">
          <h2>Popular right now</h2>
          <a href="#/shop">View shop <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
        </div>
        <div class="app-hscroll app-prod-scroll">
          ${featured.map((p) => `
            <div class="app-prod-card">
              <a class="app-prod-link" href="#/shop?category=${encodeParam(p.category || 'All')}">
                <div class="app-prod-img">
                  <img src="${safeUrl(p.image, PLACEHOLDER)}" alt="${escapeHtml(p.name)}" loading="lazy">
                  ${p.tag ? `<span class="app-prod-tag">${escapeHtml(p.tag)}</span>` : ''}
                </div>
                <div class="app-prod-body">
                  <div class="app-prod-name">${escapeHtml(p.name)}</div>
                  <div class="app-prod-meta"><i class="fas fa-star" aria-hidden="true"></i> ${num(p.rating, 4.8)} &middot; ${escapeHtml(p.seller || 'PawCare')}</div>
                  <div class="app-prod-price">${rupees(p.price)} ${p.originalPrice ? `<s>${rupees(p.originalPrice)}</s>` : ''}</div>
                </div>
              </a>
              <button type="button" class="app-prod-add" data-add-product="${escapeHtml(p.id)}" aria-label="Add ${escapeHtml(p.name)} to cart">
                <i class="fas fa-plus" aria-hidden="true"></i>
              </button>
            </div>
          `).join('')}
        </div>
      </section>

      ${adoption.length ? `
        <section class="app-section">
          <div class="app-section-head">
            <h2>Looking for a home</h2>
            <a href="#/adoption">Adopt <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
          </div>
          <div class="app-hscroll">
            ${adoption.slice(0, 6).map((pet) => `
              <a class="app-pet-card" href="#/adoption">
                <div class="app-pet-img">
                  <img src="${safeUrl(pet.image, PLACEHOLDER)}" alt="${escapeHtml(pet.name)}" loading="lazy">
                  <span class="app-pet-badge">${num(pet.fee) === 0 ? 'Free' : rupees(pet.fee)}</span>
                </div>
                <div class="app-pet-body">
                  <strong>${escapeHtml(pet.name || 'Pet')}</strong>
                  <span>${escapeHtml(pet.breed || pet.type || '')}</span>
                  <small><i class="fas fa-location-dot" aria-hidden="true"></i> ${escapeHtml(pet.city || '')}</small>
                </div>
              </a>
            `).join('')}
          </div>
        </section>
      ` : ''}

      ${doctors.length ? `
        <section class="app-section">
          <div class="app-section-head">
            <h2>Vets near you</h2>
            <a href="#/vets">All vets <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
          </div>
          <div class="app-hscroll">
            ${doctors.slice(0, 6).map((doc) => `
              <a class="app-vet-card" href="#/vets">
                <img src="${safeUrl(doc.image, PLACEHOLDER)}" alt="${escapeHtml(doc.name)}" loading="lazy">
                <div class="app-vet-body">
                  <strong>${escapeHtml(doc.name || 'Veterinarian')}</strong>
                  <span>${escapeHtml(doc.specialty || 'Veterinary')}</span>
                  <small><i class="fas fa-star" aria-hidden="true"></i> ${num(doc.rating, 4.8)} &middot; ${escapeHtml(doc.city || '')}${doc.fee ? ` &middot; ${rupees(doc.fee)}` : ''}</small>
                </div>
              </a>
            `).join('')}
          </div>
        </section>
      ` : ''}

      <section class="app-section">
        <a class="app-cta-card" href="#/services">
          <div>
            <h3>Explore all services</h3>
            <p>Adoption, boarding, lost &amp; found, places, cremation and more</p>
          </div>
          <span class="app-cta-arrow"><i class="fas fa-arrow-right" aria-hidden="true"></i></span>
        </a>
      </section>
    </div>
  `;
}

export function initAppHomeEvents() {
  document.getElementById('app-city-btn')?.addEventListener('click', openCityPicker);

  const form = document.getElementById('app-search-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = (document.getElementById('app-search-input')?.value || '').trim();
    navigate(q ? `/shop?q=${encodeParam(q)}` : '/shop');
  });

  document.querySelectorAll('[data-add-product]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const user = db.getCurrentUser();
      if (!user) {
        showToast('Please sign in to add items to your cart', 'error');
        navigate('/login');
        return;
      }
      const product = db.getProducts().find((p) => p.id === btn.dataset.addProduct);
      if (!product) return;
      db.addToCart(product);
      updateCartBadge();
      showToast(`${product.name} added to cart`, 'success');
    });
  });
}

// ===========================================================================
// SERVICES
// ===========================================================================

export function renderAppServices() {
  const city = db.getSelectedCity();
  const cityLabel = city === 'All' ? 'All cities' : city;
  const adoptionCount = db.getAdoption().length;
  const doctorsCount = db.getDoctors().length;

  return `
    <div class="app-screen">
      ${screenHead('Services', `Pet care around ${cityLabel} - all in one place`)}
      ${SERVICES.map((group) => `
        <section class="app-section">
          <div class="app-section-head"><h2>${escapeHtml(group.title)}</h2></div>
          <div class="app-menu-card">
            ${group.items.map((item) => {
              let desc = item.desc;
              if (item.href === '/adoption') desc = `${adoptionCount} pets waiting for a home`;
              if (item.href === '/vets') desc = `${doctorsCount} vets - 24/7 emergency, video consults`;
              return `
                <a class="app-menu-row" href="#${item.href}">
                  <span class="app-menu-icon ${item.color}"><i class="fas ${item.icon}" aria-hidden="true"></i></span>
                  <span class="app-menu-text">
                    <strong>${escapeHtml(item.title)}</strong>
                    <small>${escapeHtml(desc)}</small>
                  </span>
                  <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
                </a>
              `;
            }).join('')}
          </div>
        </section>
      `).join('')}
    </div>
  `;
}

// ===========================================================================
// ACTIVITY
// ===========================================================================

export function renderAppActivity() {
  const user = db.getCurrentUser();

  if (!user) {
    return `
      <div class="app-screen">
        ${screenHead('Activity', 'Your orders, bookings and pet records')}
        <div class="app-empty-card">
          <span class="app-empty-icon"><i class="fas fa-clipboard-list" aria-hidden="true"></i></span>
          <h3>Sign in to see your activity</h3>
          <p>Track orders, vet visits, boarding bookings and vaccination records synced from your PawCare account.</p>
          <div class="app-empty-actions">
            <a class="btn btn-primary" href="#/login"><i class="fas fa-sign-in-alt" aria-hidden="true"></i> Sign in</a>
            <a class="btn btn-outline" href="#/signup">Create account</a>
          </div>
        </div>
      </div>
    `;
  }

  const orders = db.getUserOrders(user.id);
  const bookings = db.getUserBookings(user.id);
  const vaccinations = db.getVaccinations().filter((v) => v.userId === user.id);
  const visits = db.getVetVisits().filter((v) => v.userId === user.id);

  return `
    <div class="app-screen">
      ${screenHead('Activity', `Recent updates for ${user.name || 'your account'}`)}

      <section class="app-section">
        <div class="app-stat-row app-stat-row-3">
          <a class="app-stat-card" href="#/orders">
            <span class="app-stat-icon purple"><i class="fas fa-box" aria-hidden="true"></i></span>
            <strong>${orders.length}</strong>
            <span>Orders</span>
          </a>
          <a class="app-stat-card" href="#/bookings">
            <span class="app-stat-icon blue"><i class="fas fa-calendar-check" aria-hidden="true"></i></span>
            <strong>${bookings.length}</strong>
            <span>Bookings</span>
          </a>
          <a class="app-stat-card" href="#/health">
            <span class="app-stat-icon green"><i class="fas fa-syringe" aria-hidden="true"></i></span>
            <strong>${vaccinations.length + visits.length}</strong>
            <span>Health records</span>
          </a>
        </div>
      </section>

      ${user.role === 'admin' || user.role === 'vendor' ? `
        <section class="app-section">
          <div class="app-menu-card">
            ${user.role === 'admin' ? `
              <a class="app-menu-row" href="#/admin">
                <span class="app-menu-icon rose"><i class="fas fa-shield-halved" aria-hidden="true"></i></span>
                <span class="app-menu-text"><strong>Admin Console</strong><small>Users, catalog, orders and reports</small></span>
                <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
              </a>
            ` : ''}
            ${user.role === 'vendor' ? `
              <a class="app-menu-row" href="#/vendor">
                <span class="app-menu-icon teal"><i class="fas fa-store" aria-hidden="true"></i></span>
                <span class="app-menu-text"><strong>Vendor Hub</strong><small>Products, stock and orders</small></span>
                <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
              </a>
            ` : ''}
          </div>
        </section>
      ` : ''}

      <section class="app-section">
        <div class="app-section-head">
          <h2>Recent orders</h2>
          <a href="#/orders">View all <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
        </div>
        ${orders.length === 0 ? `
          <div class="app-inline-empty">
            <i class="fas fa-box-open" aria-hidden="true"></i>
            <div><strong>No orders yet</strong><span>Items you order will appear here.</span></div>
            <a class="btn btn-primary btn-sm" href="#/shop">Shop</a>
          </div>
        ` : `
          <div class="app-list">
            ${orders.slice(0, 3).map((order) => {
              const totals = db.calculateOrderTotals(order.items || []);
              const total = Number.isFinite(Number(order.total)) ? num(order.total) : totals.total;
              const items = Array.isArray(order.items) ? order.items : [];
              return `
                <a class="app-order-card" href="#/orders">
                  <div class="app-order-top">
                    <span class="app-status-pill">${escapeHtml(order.status || 'Processing')}</span>
                    <strong>${rupees(total)}</strong>
                  </div>
                  <div class="app-order-name">${escapeHtml(items[0]?.name || 'Pet order')}${items.length > 1 ? ` + ${items.length - 1} more` : ''}</div>
                  <div class="app-order-meta">Order #${escapeHtml(order.id)}${order.date ? ` &middot; ${escapeHtml(new Date(order.date).toLocaleDateString())}` : ''}</div>
                </a>
              `;
            }).join('')}
          </div>
        `}
      </section>

      <section class="app-section">
        <div class="app-section-head">
          <h2>Upcoming bookings</h2>
          <a href="#/bookings">View all <i class="fas fa-chevron-right" aria-hidden="true"></i></a>
        </div>
        ${bookings.length === 0 ? `
          <div class="app-inline-empty">
            <i class="fas fa-calendar-plus" aria-hidden="true"></i>
            <div><strong>No bookings yet</strong><span>Book a vet visit or boarding stay.</span></div>
            <a class="btn btn-primary btn-sm" href="#/vets">Book</a>
          </div>
        ` : `
          <div class="app-list">
            ${bookings.slice(0, 3).map((booking) => `
              <a class="app-order-card" href="#/bookings">
                <div class="app-order-top">
                  <span class="app-status-pill blue">${escapeHtml(booking.status || 'confirmed')}</span>
                  ${booking.fee ? `<strong>${rupees(booking.fee)}</strong>` : ''}
                </div>
                <div class="app-order-name">${escapeHtml(booking.doctorName || booking.boardingName || booking.type || 'Booking')}</div>
                <div class="app-order-meta">${escapeHtml(String(booking.date || '').split('T')[0])}${booking.time ? ` &middot; ${escapeHtml(booking.time)}` : ''}${booking.petName ? ` &middot; ${escapeHtml(booking.petName)}` : ''}</div>
              </a>
            `).join('')}
          </div>
        `}
      </section>
    </div>
  `;
}

// ===========================================================================
// ACCOUNT
// ===========================================================================

export function renderAppAccount() {
  const user = db.getCurrentUser();
  const city = db.getSelectedCity();
  const cityLabel = city === 'All' ? 'All cities' : city;

  if (!user) {
    return `
      <div class="app-screen">
        ${screenHead('Account', 'Your PawCare profile')}
        <div class="app-account-hero">
          <span class="app-account-logo" aria-hidden="true"><i class="fas fa-paw"></i></span>
          <h2>Welcome to PawCare</h2>
          <p>Sign in with your website account - your orders, bookings and pet history stay in sync everywhere.</p>
          <div class="app-empty-actions">
            <a class="btn btn-primary" href="#/login"><i class="fas fa-sign-in-alt" aria-hidden="true"></i> Sign in</a>
            <a class="btn btn-outline" href="#/signup">Create account</a>
          </div>
        </div>

        <section class="app-section">
          <div class="app-menu-card">
            <button type="button" class="app-menu-row" id="app-account-city-btn">
              <span class="app-menu-icon purple"><i class="fas fa-location-dot" aria-hidden="true"></i></span>
              <span class="app-menu-text"><strong>City</strong><small>${escapeHtml(cityLabel)}</small></span>
              <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
            </button>
            <a class="app-menu-row" href="#/vendor-signup">
              <span class="app-menu-icon amber"><i class="fas fa-store" aria-hidden="true"></i></span>
              <span class="app-menu-text"><strong>Sell on PawCare</strong><small>Register your pet business</small></span>
              <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
            </a>
            <button type="button" class="app-menu-row" id="app-refresh-btn">
              <span class="app-menu-icon teal"><i class="fas fa-arrows-rotate" aria-hidden="true"></i></span>
              <span class="app-menu-text"><strong>Refresh data</strong><small>Sync latest entries from PawCare</small></span>
              <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
            </button>
          </div>
        </section>

        <p class="app-version">PawCare v${APP_VERSION} &middot; bundled app</p>
      </div>
    `;
  }

  const initials = (user.avatar || String(user.name || 'U').trim().split(/\s+/).map((p) => p[0]).join('')).toUpperCase().slice(0, 2);
  const avatar = String(user.avatar || '');
  const avatarHtml = /^https?:\/\//i.test(avatar)
    ? `<img src="${safeUrl(avatar)}" alt="">`
    : escapeHtml(initials || 'U');
  const roleLabel = user.role === 'admin' ? 'Administrator' : user.role === 'vendor' ? 'Verified Vendor' : 'Pet Parent';
  const orders = db.getUserOrders(user.id);
  const bookings = db.getUserBookings(user.id);

  return `
    <div class="app-screen">
      ${screenHead('Account', 'Manage your profile and preferences')}

      <div class="app-profile-card">
        <div class="app-profile-avatar role-${escapeHtml(user.role || 'user')}">${avatarHtml}</div>
        <div class="app-profile-info">
          <h2>${escapeHtml(user.name || 'PawCare user')}</h2>
          <p>${escapeHtml(user.email || '')}</p>
          <span class="app-role-badge role-${escapeHtml(user.role || 'user')}">${roleLabel}</span>
        </div>
      </div>

      <section class="app-section">
        <div class="app-stat-row app-stat-row-3">
          <a class="app-stat-card" href="#/orders"><strong>${orders.length}</strong><span>Orders</span></a>
          <a class="app-stat-card" href="#/bookings"><strong>${bookings.length}</strong><span>Bookings</span></a>
          <a class="app-stat-card" href="#/cart"><strong>${db.getCartCount()}</strong><span>In cart</span></a>
        </div>
      </section>

      <section class="app-section">
        <div class="app-section-head"><h2>My account</h2></div>
        <div class="app-menu-card">
          <a class="app-menu-row" href="#/orders">
            <span class="app-menu-icon purple"><i class="fas fa-box" aria-hidden="true"></i></span>
            <span class="app-menu-text"><strong>My Orders</strong><small>Track and review purchases</small></span>
            <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
          </a>
          <a class="app-menu-row" href="#/bookings">
            <span class="app-menu-icon blue"><i class="fas fa-calendar-check" aria-hidden="true"></i></span>
            <span class="app-menu-text"><strong>My Bookings</strong><small>Vet visits and boarding stays</small></span>
            <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
          </a>
          <a class="app-menu-row" href="#/health">
            <span class="app-menu-icon green"><i class="fas fa-heart-pulse" aria-hidden="true"></i></span>
            <span class="app-menu-text"><strong>Pet Health</strong><small>Vaccinations and vet visit history</small></span>
            <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
          </a>
          <a class="app-menu-row" href="#/cart">
            <span class="app-menu-icon amber"><i class="fas fa-bag-shopping" aria-hidden="true"></i></span>
            <span class="app-menu-text"><strong>Shopping Cart</strong><small>${db.getCartCount()} item(s) ready to checkout</small></span>
            <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
          </a>
          ${user.role === 'admin' ? `
            <a class="app-menu-row" href="#/admin">
              <span class="app-menu-icon rose"><i class="fas fa-shield-halved" aria-hidden="true"></i></span>
              <span class="app-menu-text"><strong>Admin Console</strong><small>Manage users, catalog and orders</small></span>
              <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
            </a>
          ` : ''}
          ${user.role === 'vendor' ? `
            <a class="app-menu-row" href="#/vendor">
              <span class="app-menu-icon teal"><i class="fas fa-store" aria-hidden="true"></i></span>
              <span class="app-menu-text"><strong>Vendor Hub</strong><small>${escapeHtml(user.storeName || 'Your store')} &middot; products and orders</small></span>
              <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
            </a>
          ` : ''}
          ${user.role === 'user' ? `
            <a class="app-menu-row" href="#/vendor-signup">
              <span class="app-menu-icon amber"><i class="fas fa-store" aria-hidden="true"></i></span>
              <span class="app-menu-text"><strong>Become a Vendor</strong><small>Sell your pet products on PawCare</small></span>
              <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
            </a>
          ` : ''}
        </div>
      </section>

      <section class="app-section">
        <div class="app-section-head"><h2>Preferences</h2></div>
        <div class="app-menu-card">
          <button type="button" class="app-menu-row" id="app-account-city-btn">
            <span class="app-menu-icon purple"><i class="fas fa-location-dot" aria-hidden="true"></i></span>
            <span class="app-menu-text"><strong>City</strong><small>${escapeHtml(cityLabel)}</small></span>
            <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
          </button>
          <button type="button" class="app-menu-row" id="app-refresh-btn">
            <span class="app-menu-icon teal"><i class="fas fa-arrows-rotate" aria-hidden="true"></i></span>
            <span class="app-menu-text"><strong>Refresh data</strong><small>Sync latest entries from PawCare</small></span>
            <i class="fas fa-chevron-right app-menu-chevron" aria-hidden="true"></i>
          </button>
        </div>
      </section>

      <section class="app-section">
        <button type="button" class="btn btn-danger app-logout-btn" id="logout-btn">
          <i class="fas fa-sign-out-alt" aria-hidden="true"></i> Log out
        </button>
        <p class="app-version">PawCare v${APP_VERSION} &middot; synced with pawcare-update.vercel.app</p>
      </section>
    </div>
  `;
}

export function initAppAccountEvents() {
  document.getElementById('app-account-city-btn')?.addEventListener('click', openCityPicker);

  const refreshBtn = document.getElementById('app-refresh-btn');
  refreshBtn?.addEventListener('click', async () => {
    if (refreshBtn.dataset.busy === '1') return;
    refreshBtn.dataset.busy = '1';
    const icon = refreshBtn.querySelector('.app-menu-icon i');
    icon?.classList.add('fa-spin');
    const result = await db.refreshAllData();
    icon?.classList.remove('fa-spin');
    delete refreshBtn.dataset.busy;
    if (result.offline) showToast('You are offline. Showing saved data.', 'warning');
    else if (result.changed) showToast('Updated with the latest from PawCare', 'success');
    else showToast('You are all caught up', 'info');
  });
}

// Exposed so other modules can check the active native screen if needed.
export function currentNativeRoute() {
  return baseRoute(getCurrentRoute());
}
