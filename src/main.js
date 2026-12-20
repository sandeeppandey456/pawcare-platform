import './style.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import '@fontsource/inter/300.css';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/inter/800.css';
import '@fontsource/inter/900.css';
import '@fontsource/outfit/400.css';
import '@fontsource/outfit/500.css';
import '@fontsource/outfit/600.css';
import '@fontsource/outfit/700.css';
import '@fontsource/outfit/800.css';

import { initDB, setSelectedCity, getCurrentUser, refreshAdminData } from './db.js';
import { renderNavbar, renderFooter, initNavbarEvents, initToast, updateCartBadge, showToast } from './components.js';
import { registerRoute, registerNotFound, startRouter, navigate } from './router.js';
import {
  renderHome,
  renderLogin, initLoginEvents,
  renderSignup, initSignupEvents,
  renderVendorSignup, initVendorSignupEvents,
  renderVendorDashboard, initVendorEvents,
  renderAdminDashboard, initAdminEvents,
  renderShop, initShopEvents,
  renderCart, initCartEvents,
  renderCheckout, initCheckoutEvents,
  renderOrderSuccess,
  renderVets, initVetsEvents,
  renderAdoption, initAdoptionEvents,
  renderLostFound, initLostFoundEvents,
  renderBoarding, initBoardingEvents,
  renderPlaces,
  renderHealth, initHealthEvents,
  renderStrayReports, initStrayEvents,
  renderFoodSuppliers,
  renderCremation,
  renderBookings,
  renderOrders,
  renderNotFound
} from './pages.js';

const app = document.getElementById('app');

const ROUTE_TITLES = {
  '/': 'Home',
  '/login': 'Login',
  '/signup': 'Create Account',
  '/vendor-signup': 'Become a Vendor',
  '/vendor': 'Vendor Hub',
  '/admin': 'Admin Portal',
  '/shop': 'Shop',
  '/cart': 'Shopping Cart',
  '/checkout': 'Checkout',
  '/order-success': 'Order Confirmed',
  '/vets': 'Find a Vet',
  '/adoption': 'Adopt a Pet',
  '/lost-found': 'Lost & Found',
  '/boarding': 'Pet Boarding',
  '/places': 'Pet-Friendly Places',
  '/health': 'Pet Health Tracker',
  '/stray-reports': 'Stray Reports',
  '/food-suppliers': 'Pet Food Suppliers',
  '/cremation': 'Pet Memorials',
  '/bookings': 'My Bookings',
  '/orders': 'My Orders'
};

function renderPage(contentHtml, initEventsFn, title) {
  document.title = title ? `${title} | PawCare` : 'PawCare - Your Complete Pet Care Platform';
  window.scrollTo({ top: 0, behavior: 'smooth' });
  app.innerHTML = `
    <a class="skip-link" href="#main-content">Skip to main content</a>
    ${renderNavbar()}
    <main id="main-content" tabindex="-1">
      ${contentHtml}
    </main>
    ${renderFooter()}
  `;
  initNavbarEvents();
  if (typeof initEventsFn === 'function') {
    initEventsFn();
  }
  updateCartBadge();

  // Move focus to the main landmark so keyboard and screen reader users land
  // on the new page content after navigation.
  const main = document.getElementById('main-content');
  if (main) main.focus({ preventScroll: true });
}

function page(routePath, renderFn, initFn) {
  registerRoute(routePath, (params) => {
    renderPage(renderFn(params), initFn, ROUTE_TITLES[routePath]);
  });
}

async function bootstrap() {
  // Restore the session before the first render so guards and the navbar see
  // the correct account on a hard refresh.
  await initDB();
  initToast();

  // Register all application routes
  page('/', renderHome);
  page('/login', renderLogin, initLoginEvents);
  page('/signup', renderSignup, initSignupEvents);
  page('/vendor-signup', renderVendorSignup, initVendorSignupEvents);

  registerRoute('/vendor', (params) => {
    const user = getCurrentUser();
    if (!user || (user.role !== 'vendor' && user.role !== 'admin')) {
      showToast('Vendor access required. Please sign in or register as a partner.', 'warning');
      navigate('/vendor-signup');
      return;
    }
    renderPage(renderVendorDashboard(params), initVendorEvents, ROUTE_TITLES['/vendor']);
  });

  registerRoute('/admin', (params) => {
    const user = getCurrentUser();
    if (!user || user.role !== 'admin') {
      showToast('Administrator privileges required.', 'error');
      navigate('/login');
      return;
    }
    renderPage(renderAdminDashboard(params), () => {
      initAdminEvents();
      // Admin uses the vendor product editor modal ("Add Product" / edit listing).
      initVendorEvents();
    }, ROUTE_TITLES['/admin']);

    // Refresh the cloud user directory / blocklist for admins, then re-render
    // once if anything changed (the second pass finds no changes and stops).
    refreshAdminData().then((changed) => {
      if (changed && window.location.hash.startsWith('#/admin')) {
        window.dispatchEvent(new Event('hashchange'));
      }
    });
  });

  page('/shop', renderShop, initShopEvents);
  page('/cart', renderCart, initCartEvents);
  page('/checkout', renderCheckout, initCheckoutEvents);
  page('/order-success', renderOrderSuccess);
  page('/vets', renderVets, initVetsEvents);
  page('/adoption', renderAdoption, initAdoptionEvents);
  page('/lost-found', renderLostFound, initLostFoundEvents);
  page('/boarding', renderBoarding, initBoardingEvents);
  page('/places', renderPlaces);
  page('/health', renderHealth, initHealthEvents);
  page('/stray-reports', renderStrayReports, initStrayEvents);
  page('/food-suppliers', renderFoodSuppliers);
  page('/cremation', renderCremation);
  page('/bookings', renderBookings);
  page('/orders', renderOrders);

  registerNotFound(() => {
    renderPage(renderNotFound(), null, 'Page Not Found');
  });

  // Re-render when selected city changes
  window.addEventListener('cityChange', (e) => {
    setSelectedCity(e.detail);
    window.dispatchEvent(new Event('hashchange'));
  });

  // Start router
  startRouter();
}

bootstrap();
