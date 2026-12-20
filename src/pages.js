// ==========================================
// PAWCARE - Page renderers (barrel)
// ==========================================
export { renderHome } from './pages/home.js';
export { renderLogin, initLoginEvents, renderSignup, initSignupEvents, renderVendorSignup, initVendorSignupEvents } from './pages/auth.js';
export { renderShop, initShopEvents, renderCart, initCartEvents, renderCheckout, initCheckoutEvents, renderOrderSuccess } from './pages/shop.js';
export { renderVets, initVetsEvents } from './pages/vets.js';
export { renderAdoption, initAdoptionEvents } from './pages/adoption.js';
export { renderLostFound, initLostFoundEvents } from './pages/lost-found.js';
export { renderBoarding, initBoardingEvents } from './pages/boarding.js';
export { renderPlaces } from './pages/places.js';
export { renderHealth, initHealthEvents } from './pages/health.js';
export { renderStrayReports, initStrayEvents, renderFoodSuppliers, renderCremation } from './pages/community.js';
export { renderBookings, renderOrders } from './pages/account.js';
export { renderVendorDashboard, initVendorEvents } from './pages/vendor.js';
export { renderAdminDashboard, initAdminEvents } from './pages/admin.js';
export { renderNotFound } from './pages/not-found.js';
