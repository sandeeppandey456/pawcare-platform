// ==========================================
// PAWCARE - Admin dashboard
// ==========================================
import { navigate } from '../router.js';
import { showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, jsArg, safeUrl, rupees, num, cssToken } from '../lib/escape.js';

const ADMIN_TABS = ['users', 'products', 'vets', 'orders', 'bookings', 'strays', 'security'];
const ORDER_STATUSES = ['Processing', 'Shipped', 'Delivered', 'Cancelled'];
const STRAY_STATUSES = [
  ['reported', '📋 Reported'],
  ['in_progress', '🔄 Rescue In Progress'],
  ['rescued', '✅ Rescued & Sheltered']
];

export function renderAdminDashboard(params = {}) {
  const currentUser = db.getCurrentUser();
  if (!currentUser || currentUser.role !== 'admin') {
    showToast('Administrator privileges required.', 'error');
    navigate('/login');
    return '';
  }

  const currentTab = ADMIN_TABS.includes(params.tab) ? params.tab : 'users';
  const allUsers = db.adminGetAllUsers();
  const allProducts = db.getProducts();
  const allOrders = db.getOrders();
  const allDoctors = db.getDoctors();
  const allBookings = db.getBookings();
  const allStrays = db.getStrayReports();
  const blockedList = db.getBlockedList() || [];

  // order.total is already the final discounted amount (see db.placeOrder).
  const platformRevenue = allOrders.reduce((sum, o) => sum + num(o.total), 0);
  const vendorCount = allUsers.filter(u => u.role === 'vendor').length;

  return `
    <div class="page-header" style="background: linear-gradient(135deg, rgba(244, 63, 94, 0.15), rgba(245, 158, 11, 0.1));">
      <div style="display: flex; justify-content: space-between; align-items: center; max-width: 1280px; margin: 0 auto; flex-wrap: wrap; gap: 16px;">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px;">
            <span class="card-badge badge-urgent" style="background: #F43F5E; color: white; font-weight: 800;">
              <i class="fas fa-shield-halved" aria-hidden="true"></i> MASTER ADMIN PANEL
            </span>
            <span style="font-size: 13px; color: var(--text-muted);">Full Database &amp; User Control</span>
          </div>
          <h1 style="margin: 0; font-size: 32px;">PawCare Operations Control</h1>
          <p style="margin: 4px 0 0; color: var(--text-secondary); font-size: 14px;">
            Manage all user profiles, inject perks/credits, oversee vendor listings &amp; stock, override orders, and track strays.
          </p>
        </div>
        <div style="display: flex; gap: 10px;">
          <button type="button" class="btn btn-primary" onclick="window.adminOpenAddUserModal()">
            <i class="fas fa-user-plus" aria-hidden="true"></i> Add User / Vendor
          </button>
          <button type="button" class="btn btn-secondary" onclick="window.adminOpenAddProductModal()">
            <i class="fas fa-plus" aria-hidden="true"></i> Add Product
          </button>
        </div>
      </div>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <!-- Platform Macro Metrics -->
      <div class="portal-stats-grid" style="margin-bottom: var(--space-xl);">
        <div class="portal-stat-card">
          <div class="portal-stat-icon gold"><i class="fas fa-indian-rupee-sign" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${rupees(platformRevenue)}</div>
            <div class="portal-stat-lbl">Platform Gross Volume</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon rose"><i class="fas fa-users" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${allUsers.length}</div>
            <div class="portal-stat-lbl">Registered Accounts</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon teal"><i class="fas fa-store" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${vendorCount}</div>
            <div class="portal-stat-lbl">Verified Vendors</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon blue"><i class="fas fa-boxes-stacked" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${allProducts.length}</div>
            <div class="portal-stat-lbl">Marketplace Items</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon gold"><i class="fas fa-receipt" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${allOrders.length}</div>
            <div class="portal-stat-lbl">Orders Fulfilled</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon rose"><i class="fas fa-paw" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${allStrays.length}</div>
            <div class="portal-stat-lbl">Stray Animal Cases</div>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="portal-tabs">
        <button type="button" class="portal-tab-btn ${currentTab === 'users' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=users'">
          <i class="fas fa-users-gear" aria-hidden="true"></i> User Profiles &amp; Roles (${allUsers.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'products' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=products'">
          <i class="fas fa-boxes-stacked" aria-hidden="true"></i> Global Catalog &amp; Stock (${allProducts.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'vets' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=vets'">
          <i class="fas fa-user-doctor" aria-hidden="true"></i> Vets &amp; Clinics (${allDoctors.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'orders' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=orders'">
          <i class="fas fa-truck-ramp-box" aria-hidden="true"></i> Orders Override (${allOrders.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'bookings' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=bookings'">
          <i class="fas fa-calendar-check" aria-hidden="true"></i> Bookings (${allBookings.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'strays' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=strays'">
          <i class="fas fa-shield-dog" aria-hidden="true"></i> Stray Reports (${allStrays.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'security' ? 'active' : ''}" onclick="window.location.hash='/admin?tab=security'">
          <i class="fas fa-shield-halved" aria-hidden="true"></i> Security &amp; Blocklist (${blockedList.length})
        </button>
      </div>

      <!-- TAB 1: User Profiles Control -->
      ${currentTab === 'users' ? `
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">User / Store</th>
                <th scope="col">Contact Details</th>
                <th scope="col">Role &amp; Permissions</th>
                <th scope="col">Account Status</th>
                <th scope="col">City</th>
                <th scope="col">Injected Perks / Items</th>
                <th scope="col">Admin Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allUsers.map(u => `
                <tr style="${u.isBlocked ? 'background: rgba(239, 68, 68, 0.05);' : ''}">
                  <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <div class="nav-user-avatar role-${cssToken(u.role || 'user')}" style="width: 36px; height: 36px; font-size: 16px;">
                        ${String(u.avatar || '').startsWith('http') ? `<img src="${safeUrl(u.avatar)}" class="avatar-img-circle" alt="">` : escapeHtml(u.avatar || '🐾')}
                      </div>
                      <div>
                        <div style="font-weight: 700; color: var(--text-primary); font-size: 14px;">
                          ${escapeHtml(u.name)}
                          ${u.isBlocked ? `<span style="font-size: 10px; color: #EF4444; margin-left: 6px;"><i class="fas fa-ban" aria-hidden="true"></i> Suspended</span>` : ''}
                        </div>
                        ${u.storeName ? `<div style="font-size: 11px; color: var(--secondary); font-weight: 600;"><i class="fas fa-store" aria-hidden="true"></i> ${escapeHtml(u.storeName)}</div>` : ''}
                        ${u.vendorId ? `<div style="font-size: 10px; color: var(--text-muted); font-family: monospace;">ID: ${escapeHtml(u.vendorId)}</div>` : ''}
                      </div>
                    </div>
                  </td>
                  <td>
                    <div style="font-size: 13px; color: var(--text-secondary);">${escapeHtml(u.email)}</div>
                    <div style="font-size: 12px; color: var(--text-muted);">${escapeHtml(u.phone || 'No phone')}</div>
                  </td>
                  <td>
                    <label class="sr-only" for="admin-role-${escapeHtml(u.id)}">Role for ${escapeHtml(u.name)}</label>
                    <select class="form-input btn-sm" id="admin-role-${escapeHtml(u.id)}" style="padding: 4px 8px; font-weight: 700; width: auto;" onchange="window.adminChangeUserRole(${jsArg(u.id)}, this.value)">
                      <option value="user" ${u.role === 'user' ? 'selected' : ''}>Pet Parent (User)</option>
                      <option value="vendor" ${u.role === 'vendor' ? 'selected' : ''}>Vendor Partner</option>
                      <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Super Administrator</option>
                    </select>
                  </td>
                  <td>
                    ${u.isBlocked ? `
                      <span class="table-badge Cancelled" style="background: rgba(239, 68, 68, 0.15); color: #EF4444; border: 1px solid rgba(239, 68, 68, 0.3);">
                        <i class="fas fa-ban" aria-hidden="true"></i> Blocked
                      </span>
                      ${u.blockedReason ? `<div style="font-size: 10px; color: #EF4444; margin-top: 3px; max-width: 140px;">${escapeHtml(u.blockedReason)}</div>` : ''}
                    ` : `
                      <span class="table-badge active" style="background: rgba(16, 185, 129, 0.15); color: #10B981; border: 1px solid rgba(16, 185, 129, 0.3);">
                        <i class="fas fa-check-circle" aria-hidden="true"></i> Active
                      </span>
                    `}
                  </td>
                  <td>${escapeHtml(u.city || 'Bangalore')}</td>
                  <td>
                    ${(Array.isArray(u.customItems) && u.customItems.length > 0) ? `
                      <span class="table-badge active">${u.customItems.length} custom item(s)</span>
                    ` : `<span style="font-size: 12px; color: var(--text-muted);">Standard Profile</span>`}
                  </td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn-table-action" onclick="window.adminInjectItemModal(${jsArg(u.id)}, ${jsArg(u.name)})" title="Inject custom item or credit to user profile">
                        <i class="fas fa-gift" style="color: var(--primary);" aria-hidden="true"></i> Add Item
                      </button>
                      <button type="button" class="btn-table-action" onclick="window.adminEditUserModal(${jsArg(u.id)})" title="Edit Profile Details" aria-label="Edit ${escapeHtml(u.name)}">
                        <i class="fas fa-edit" aria-hidden="true"></i>
                      </button>
                      ${u.id !== currentUser.id ? `
                        <button type="button" class="btn-table-action ${u.isBlocked ? 'success' : 'danger'}" style="${u.isBlocked ? 'color: #10B981; border-color: rgba(16, 185, 129, 0.4);' : 'color: #EF4444; border-color: rgba(239, 68, 68, 0.4);'}" onclick="window.adminToggleBlockUserAction(${jsArg(u.id)}, ${jsArg(u.name)}, ${u.isBlocked ? 'false' : 'true'})" title="${u.isBlocked ? 'Unblock Account' : 'Block & Suspend Account'}">
                          <i class="fas ${u.isBlocked ? 'fa-unlock' : 'fa-ban'}" aria-hidden="true"></i> ${u.isBlocked ? 'Unblock' : 'Block'}
                        </button>
                        <button type="button" class="btn-table-action danger" onclick="window.adminDeleteUserAction(${jsArg(u.id)}, ${jsArg(u.name)})" title="Delete User" aria-label="Delete ${escapeHtml(u.name)}">
                          <i class="fas fa-trash" aria-hidden="true"></i>
                        </button>
                      ` : ''}
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <!-- TAB 2: Global Catalog & Stock Control -->
      ${currentTab === 'products' ? `
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Product</th>
                <th scope="col">Category / Subcategory</th>
                <th scope="col">Seller</th>
                <th scope="col">Price</th>
                <th scope="col">Stock Units</th>
                <th scope="col">In Stock Toggle</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allProducts.map(p => `
                <tr>
                  <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <img src="${safeUrl(p.image)}" alt="" style="width: 40px; height: 40px; object-fit: cover; border-radius: 8px;">
                      <div style="font-weight: 700; color: var(--text-primary); font-size: 13px; max-width: 220px;">${escapeHtml(p.name)}</div>
                    </div>
                  </td>
                  <td>
                    <span class="table-badge ${cssToken(p.category)}">${escapeHtml(p.category)}</span>
                    <div style="font-size: 11px; color: var(--secondary); margin-top: 2px;">${escapeHtml(p.subcategory || 'General')}</div>
                  </td>
                  <td>
                    <div style="font-size: 13px; font-weight: 600;">${escapeHtml(p.seller)}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">${p.sellerType === 'small' ? '🏠 Indie' : '🏢 Brand'}</div>
                  </td>
                  <td style="font-weight: 700; color: var(--primary);">${rupees(p.price)}</td>
                  <td>
                    <div style="display: flex; align-items: center; gap: 6px;">
                      <button type="button" class="qty-btn" aria-label="Decrease stock for ${escapeHtml(p.name)}" onclick="window.adminAdjustStock(${jsArg(p.id)}, -1)">−</button>
                      <span style="font-weight: 700; min-width: 20px; text-align: center;">${num(p.stockCount, 10)}</span>
                      <button type="button" class="qty-btn" aria-label="Increase stock for ${escapeHtml(p.name)}" onclick="window.adminAdjustStock(${jsArg(p.id)}, 1)">+</button>
                    </div>
                  </td>
                  <td>
                    <button type="button" class="stock-badge-live ${p.inStock ? 'in-stock' : 'out-stock'}" style="cursor: pointer; border: none;" onclick="window.adminToggleStock(${jsArg(p.id)})">
                      ${p.inStock ? '🟢 In Stock' : '🔴 Out'}
                    </button>
                  </td>
                  <td>
                    <div class="table-actions">
                      <button type="button" class="btn-table-action" onclick="window.vendorEditProductModal(${jsArg(p.id)})" aria-label="Edit ${escapeHtml(p.name)}">
                        <i class="fas fa-edit" aria-hidden="true"></i>
                      </button>
                      <button type="button" class="btn-table-action danger" onclick="window.adminDeleteProductAction(${jsArg(p.id)}, ${jsArg(p.name)})" aria-label="Delete ${escapeHtml(p.name)}">
                        <i class="fas fa-trash" aria-hidden="true"></i>
                      </button>
                    </div>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <!-- TAB 3: Doctors & Clinics -->
      ${currentTab === 'vets' ? `
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Doctor</th>
                <th scope="col">Specialty</th>
                <th scope="col">Hospital &amp; City</th>
                <th scope="col">Fee</th>
                <th scope="col">24x7 Available</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allDoctors.map(doc => `
                <tr>
                  <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <img src="${safeUrl(doc.image)}" alt="" style="width: 40px; height: 40px; border-radius: 50%; object-fit: cover;">
                      <div style="font-weight: 700;">${escapeHtml(doc.name)}</div>
                    </div>
                  </td>
                  <td>${escapeHtml(doc.specialty)}</td>
                  <td>${escapeHtml(doc.hospital)}, ${escapeHtml(doc.city)}</td>
                  <td style="font-weight: 700; color: var(--primary);">${rupees(doc.fee)}</td>
                  <td>
                    <span class="table-badge ${doc.available24x7 ? 'active' : 'Cancelled'}">
                      ${doc.available24x7 ? '24/7 Yes' : 'Scheduled'}
                    </span>
                  </td>
                  <td>
                    <button type="button" class="btn-table-action danger" onclick="window.adminDeleteDoctorAction(${jsArg(doc.id)}, ${jsArg(doc.name)})">
                      <i class="fas fa-trash" aria-hidden="true"></i> Delete
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <!-- TAB 4: Orders Override -->
      ${currentTab === 'orders' ? `
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Order ID</th>
                <th scope="col">Customer Info</th>
                <th scope="col">Items</th>
                <th scope="col">Total</th>
                <th scope="col">Status Override</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allOrders.map(order => `
                <tr>
                  <td>
                    <div style="font-weight: 700; color: var(--primary);">#${escapeHtml(order.id)}</div>
                    <div style="font-size: 11px; color: var(--text-muted);">${escapeHtml(new Date(order.date).toLocaleDateString())}</div>
                  </td>
                  <td>
                    <div style="font-weight: 600;">${escapeHtml(order.name || 'Customer')}</div>
                    <div style="font-size: 12px; color: var(--text-secondary);">${escapeHtml(order.address || 'Address')}, ${escapeHtml(order.city || 'Bangalore')}</div>
                  </td>
                  <td>
                    <div style="font-size: 12px;">
                      ${(order.items || []).map(i => `${escapeHtml(i.name)} (x${num(i.quantity, 1)})`).join(', ')}
                    </div>
                  </td>
                  <td style="font-weight: 700; color: var(--primary);">${rupees(order.total)}</td>
                  <td>
                    <label class="sr-only" for="admin-order-status-${escapeHtml(order.id)}">Status for order ${escapeHtml(order.id)}</label>
                    <select class="form-input btn-sm" id="admin-order-status-${escapeHtml(order.id)}" style="padding: 4px 8px; font-weight: 700; width: auto;" onchange="window.adminChangeOrderStatus(${jsArg(order.id)}, this.value)">
                      ${ORDER_STATUSES.map(status => {
                        const label = status === 'Processing' ? '⏳ Processing' : status === 'Shipped' ? '🚚 Shipped' : status === 'Delivered' ? '✅ Delivered' : '❌ Cancelled';
                        return `<option value="${status}" ${order.status === status ? 'selected' : ''}>${label}</option>`;
                      }).join('')}
                    </select>
                  </td>
                  <td>
                    <button type="button" class="btn-table-action danger" onclick="window.adminDeleteOrderAction(${jsArg(order.id)})" aria-label="Delete order ${escapeHtml(order.id)}">
                      <i class="fas fa-trash" aria-hidden="true"></i>
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <!-- TAB 5: Bookings -->
      ${currentTab === 'bookings' ? `
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Booking ID</th>
                <th scope="col">Service / Doctor</th>
                <th scope="col">Pet Name</th>
                <th scope="col">Date &amp; Time</th>
                <th scope="col">Fee</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${allBookings.map(b => `
                <tr>
                  <td>#${escapeHtml(b.id)}</td>
                  <td style="font-weight: 700;">${escapeHtml(b.doctorName || b.boardingName || b.type || 'Booking')}</td>
                  <td>${escapeHtml(b.petName || '')}</td>
                  <td>${escapeHtml(String(b.date || '').split('T')[0])} ${b.time ? '· ' + escapeHtml(b.time) : ''}</td>
                  <td style="color: var(--primary); font-weight: 700;">${rupees(b.fee || 500)}</td>
                  <td><span class="table-badge active">${escapeHtml(b.status || 'confirmed')}</span></td>
                  <td>
                    <button type="button" class="btn-table-action danger" onclick="window.adminDeleteBookingAction(${jsArg(b.id)})">
                      <i class="fas fa-trash" aria-hidden="true"></i> Cancel
                    </button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <!-- TAB 6: Stray Animal Reports -->
      ${currentTab === 'strays' ? `
        <div class="data-table-container">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Animal &amp; Image</th>
                <th scope="col">Location &amp; Area</th>
                <th scope="col">Reported By</th>
                <th scope="col">Urgency</th>
                <th scope="col">Status Update</th>
              </tr>
            </thead>
            <tbody>
              ${allStrays.map(s => {
                const urgency = String(s.urgency || 'low');
                return `
                <tr>
                  <td>
                    <div style="display: flex; align-items: center; gap: 10px;">
                      <img src="${safeUrl(s.image)}" alt="" style="width: 44px; height: 44px; object-fit: cover; border-radius: 8px;">
                      <div>
                        <div style="font-weight: 700;">${escapeHtml(s.animalType)}</div>
                        <div style="font-size: 11px; color: var(--text-muted); max-width: 200px;">${escapeHtml(s.description)}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <div>${escapeHtml(s.location)}</div>
                    <div style="font-size: 12px; color: var(--text-muted);">${escapeHtml(s.area)}</div>
                  </td>
                  <td>${escapeHtml(s.reportedBy)}</td>
                  <td>
                    <span class="table-badge ${urgency === 'critical' ? 'Cancelled' : 'Processing'}">
                      ${escapeHtml(urgency.toUpperCase())}
                    </span>
                  </td>
                  <td>
                    <label class="sr-only" for="admin-stray-status-${escapeHtml(s.id)}">Status for stray report ${escapeHtml(s.id)}</label>
                    <select class="form-input btn-sm" id="admin-stray-status-${escapeHtml(s.id)}" style="padding: 4px 8px; font-weight: 700; width: auto;" onchange="window.adminUpdateStrayStatusAction(${jsArg(s.id)}, this.value)">
                      ${STRAY_STATUSES.map(([value, label]) => `<option value="${value}" ${s.status === value ? 'selected' : ''}>${label}</option>`).join('')}
                    </select>
                  </td>
                </tr>
              `;
              }).join('')}
            </tbody>
          </table>
        </div>
      ` : ''}

      <!-- TAB 7: Security & Blocklist -->
      ${currentTab === 'security' ? `
        <div style="display: grid; grid-template-columns: minmax(320px, 380px) 1fr; gap: 24px; align-items: start;">
          <!-- Block Form Card -->
          <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 24px;">
            <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px;">
              <span class="card-badge badge-urgent" style="background: #EF4444; color: white;">
                <i class="fas fa-shield-halved" aria-hidden="true"></i> ACCESS RESTRICTION
              </span>
            </div>
            <h3 style="margin: 0 0 8px; font-size: 18px;">Block Email or Phone</h3>
            <p style="font-size: 13px; color: var(--text-secondary); margin-bottom: 20px;">
              Prevent suspicious individuals or bad actors from creating new user or vendor accounts on PawCare.
            </p>

            <form id="admin-add-block-form">
              <div class="form-group">
                <label class="form-label" for="blk-type">Restriction Type</label>
                <select class="form-input" id="blk-type" required>
                  <option value="email">Email Address</option>
                  <option value="phone">Phone Number</option>
                </select>
              </div>

              <div class="form-group">
                <label class="form-label" for="blk-val">Email or Phone to Block</label>
                <input type="text" class="form-input" id="blk-val" placeholder="e.g. spammer@domain.com or 9876543210" required>
              </div>

              <div class="form-group">
                <label class="form-label" for="blk-reason">Reason / Infraction Note</label>
                <textarea class="form-input" id="blk-reason" rows="3" placeholder="e.g. Payment fraud, fake vendor inventory, abusive behavior"></textarea>
              </div>

              <button type="submit" class="btn btn-primary" style="width: 100%; padding: 12px; font-weight: 700; background: #EF4444; border-color: #EF4444;">
                <i class="fas fa-ban" aria-hidden="true"></i> Restrict &amp; Block from Registration
              </button>
            </form>
          </div>

          <!-- Blocklist Registry Table -->
          <div class="data-table-container" style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: 0;">
            <div style="padding: 18px 24px; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
              <div>
                <h3 style="margin: 0; font-size: 16px;"><i class="fas fa-list-check" style="color: #EF4444;" aria-hidden="true"></i> Blocked Registry (${blockedList.length})</h3>
                <p style="margin: 2px 0 0; font-size: 12px; color: var(--text-muted);">Emails and phones restricted from creating any accounts</p>
              </div>
            </div>

            ${blockedList.length === 0 ? `
              <div style="text-align: center; padding: 48px 20px;">
                <i class="fas fa-shield-check" style="font-size: 40px; color: #10B981; margin-bottom: 12px;" aria-hidden="true"></i>
                <h4 style="margin: 0 0 6px;">No Blocked Emails or Phone Numbers</h4>
                <p style="color: var(--text-muted); font-size: 13px; max-width: 360px; margin: 0 auto;">
                  All clear! Use the form on the left to block any email or phone number if needed.
                </p>
              </div>
            ` : `
              <table class="data-table">
                <thead>
                  <tr>
                    <th scope="col">Type</th>
                    <th scope="col">Blocked Value</th>
                    <th scope="col">Reason</th>
                    <th scope="col">Restricted On</th>
                    <th scope="col">Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${blockedList.map(item => `
                    <tr>
                      <td>
                        <span class="card-badge" style="${item.type === 'email' ? 'background: rgba(59, 130, 246, 0.15); color: #3B82F6;' : 'background: rgba(245, 158, 11, 0.15); color: #F59E0B;'} font-weight: 700; font-size: 11px;">
                          <i class="fas ${item.type === 'email' ? 'fa-envelope' : 'fa-phone'}" aria-hidden="true"></i> ${escapeHtml(String(item.type || '').toUpperCase())}
                        </span>
                      </td>
                      <td style="font-weight: 700; font-family: monospace; color: var(--text-primary); font-size: 13px;">
                        ${escapeHtml(item.value)}
                      </td>
                      <td style="font-size: 12px; color: var(--text-secondary); max-width: 200px;">
                        ${escapeHtml(item.reason || 'Restricted by administrator')}
                      </td>
                      <td style="font-size: 11px; color: var(--text-muted);">
                        ${escapeHtml(item.createdAt ? String(item.createdAt).split('T')[0] : 'Recently')}
                      </td>
                      <td>
                        <button type="button" class="btn btn-outline btn-xs" style="color: #10B981; border-color: rgba(16, 185, 129, 0.4);" onclick="window.adminRemoveBlockedEntryAction(${jsArg(item.id)}, ${jsArg(item.value)})" title="Unblock">
                          <i class="fas fa-unlock" aria-hidden="true"></i> Unblock
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            `}
          </div>
        </div>
      ` : ''}
    </div>
  `;
}

export function initAdminEvents() {
  window.adminToggleBlockUserAction = function(userId, name, shouldBlock) {
    if (!shouldBlock) {
      const updated = db.adminToggleBlockUser(userId);
      if (updated) {
        showToast(`Account for "${name}" has been UNBLOCKED and restored! ✅`, 'success');
        window.dispatchEvent(new Event('hashchange'));
      }
      return;
    }

    const modal = showModal(`Suspend & Block Account: ${name}`, `
      <div style="padding: 4px 0;">
        <p style="color: var(--text-secondary); font-size: 14px; margin-bottom: 16px;">
          Suspending this account will immediately revoke access and prevent this user/vendor from logging in.
        </p>
        <form id="admin-block-confirm-form">
          <div class="form-group">
            <label class="form-label" for="suspend-reason">Suspension Reason</label>
            <input type="text" class="form-input" id="suspend-reason" value="Policy compliance violation / Suspicious activity" required>
          </div>
          <div style="display: flex; gap: 10px; margin-top: 20px;">
            <button type="button" class="btn btn-outline" onclick="window.closeActiveModal()" style="flex: 1;">Cancel</button>
            <button type="submit" class="btn btn-primary" style="flex: 1; background: #EF4444; border-color: #EF4444;">
              <i class="fas fa-ban" aria-hidden="true"></i> Confirm Suspension
            </button>
          </div>
        </form>
      </div>
    `);

    document.getElementById('admin-block-confirm-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const reason = document.getElementById('suspend-reason').value.trim() || 'Suspended by Master Administrator';
      const updated = db.adminToggleBlockUser(userId, reason);
      modal.close();
      if (updated) {
        showToast(`Account for "${name}" has been BLOCKED and suspended! 🚫`, 'warning');
        window.dispatchEvent(new Event('hashchange'));
      }
    });
  };

  const addBlockedHandler = (e) => {
    if (e) e.preventDefault();
    const type = document.getElementById('blk-type').value;
    const value = document.getElementById('blk-val').value.trim();
    const reason = document.getElementById('blk-reason').value.trim() || 'Administrative restriction';

    if (!value) {
      showToast('Please enter an email or phone number to block.', 'warning');
      return;
    }

    const result = db.addBlockedEntry({ type, value, reason, blockedBy: 'Master Admin' });
    if (!result.success) {
      showToast(result.error, 'error');
      return;
    }

    showToast(`Successfully blocked ${type}: "${value}" from registration! 🛡️`, 'success');
    window.dispatchEvent(new Event('hashchange'));
  };
  window.adminAddBlockedEntryAction = addBlockedHandler;
  document.getElementById('admin-add-block-form')?.addEventListener('submit', addBlockedHandler);

  window.adminRemoveBlockedEntryAction = function(id, value) {
    if (confirm(`Unblock and allow "${value}" to register accounts?`)) {
      db.removeBlockedEntry(id);
      showToast(`Unblocked "${value}".`, 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminChangeUserRole = function(userId, newRole) {
    db.adminUpdateUserRole(userId, newRole);
    showToast(`User role updated to ${newRole.toUpperCase()}! 🛡️`, 'success');
  };

  window.adminDeleteUserAction = function(userId, name) {
    if (confirm(`Are you sure you want to delete user account "${name}"? This action is permanent.`)) {
      db.adminDeleteUser(userId);
      showToast(`User account "${name}" deleted.`, 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminDeleteProductAction = function(productId, name) {
    if (confirm(`Delete product "${name}" from platform catalog?`)) {
      db.adminDeleteProduct(productId);
      showToast(`Product "${name}" deleted.`, 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminAdjustStock = function(productId, delta) {
    const products = db.getProducts();
    const prod = products.find(p => p.id === productId);
    if (prod) {
      const current = num(prod.stockCount, 10);
      const next = Math.max(0, current + delta);
      db.adminUpdateProduct(productId, { stockCount: next, inStock: next > 0 });
      showToast(`Stock updated to ${next} units!`, 'success');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminToggleStock = function(productId) {
    const products = db.getProducts();
    const prod = products.find(p => p.id === productId);
    if (prod) {
      const next = !prod.inStock;
      db.adminUpdateProduct(productId, { inStock: next });
      showToast(`Product is now ${next ? 'In Stock' : 'Out of Stock'}!`, 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminDeleteDoctorAction = function(docId, name) {
    if (confirm(`Remove vet doctor "${name}"?`)) {
      db.adminDeleteDoctor(docId);
      showToast('Doctor removed.', 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminChangeOrderStatus = function(orderId, status) {
    db.updateOrderStatus(orderId, status);
    showToast(`Order #${orderId} status set to ${status}! 📦`, 'success');
  };

  window.adminDeleteOrderAction = function(orderId) {
    if (confirm(`Delete order record #${orderId}?`)) {
      db.adminDeleteOrder(orderId);
      showToast('Order deleted.', 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminDeleteBookingAction = function(bookingId) {
    if (confirm(`Cancel and delete booking #${bookingId}?`)) {
      db.adminDeleteBooking(bookingId);
      showToast('Booking cancelled.', 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.adminUpdateStrayStatusAction = function(strayId, status) {
    db.adminUpdateStrayStatus(strayId, status);
    showToast(`Stray case status set to ${status}! 🐾`, 'success');
  };

  // Inject Item / Credit Modal for User
  window.adminInjectItemModal = function(userId, userName) {
    const modal = showModal(`Add Custom Item / Benefit to ${userName}`, `
      <form id="admin-inject-item-form">
        <div class="form-group">
          <label class="form-label" for="inj-type">Item / Perk Type</label>
          <select class="form-input" id="inj-type">
            <option value="Platform Credit">Wallet / Platform Credit (₹)</option>
            <option value="Free Vaccination Voucher">Free Vaccination Voucher</option>
            <option value="VIP Daycare Pass">VIP Pet Daycare Pass</option>
            <option value="Custom Gift Package">Festive Gift Package</option>
            <option value="Complimentary Consultation">Complimentary Vet Consult</option>
          </select>
        </div>
        <div class="form-group">
          <label class="form-label" for="inj-desc">Description / Code</label>
          <input type="text" class="form-input" id="inj-desc" placeholder="e.g. ₹500 Diwali festive gift credit" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="inj-val">Benefit Value</label>
          <input type="text" class="form-input" id="inj-val" placeholder="e.g. 500" required>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
          <i class="fas fa-gift" aria-hidden="true"></i> Inject into Profile
        </button>
      </form>
    `);

    document.getElementById('admin-inject-item-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      db.adminAddUserItem(userId, {
        type: document.getElementById('inj-type').value,
        description: document.getElementById('inj-desc').value,
        value: document.getElementById('inj-val').value,
      });
      modal.close();
      showToast(`Benefit successfully added to ${userName}'s profile! 🎁`, 'success');
      window.dispatchEvent(new Event('hashchange'));
    });
  };

  // Edit User Profile Modal
  window.adminEditUserModal = function(userId) {
    const user = db.adminGetAllUsers().find(u => u.id === userId);
    if (!user) return;

    const modal = showModal(`Edit Profile: ${user.name}`, `
      <form id="admin-edit-user-form">
        <div class="form-group">
          <label class="form-label" for="aeu-name">Full Name</label>
          <input type="text" class="form-input" id="aeu-name" value="${escapeHtml(user.name)}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="aeu-email">Email</label>
            <input type="email" class="form-input" id="aeu-email" value="${escapeHtml(user.email)}" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="aeu-phone">Phone</label>
            <input type="tel" class="form-input" id="aeu-phone" value="${escapeHtml(user.phone || '')}">
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="aeu-role">Role</label>
            <select class="form-input" id="aeu-role">
              <option value="user" ${user.role === 'user' ? 'selected' : ''}>Pet Parent</option>
              <option value="vendor" ${user.role === 'vendor' ? 'selected' : ''}>Vendor Partner</option>
              <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Administrator</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="aeu-city">City</label>
            <select class="form-input" id="aeu-city">
              ${db.getCities().map(c => `<option value="${escapeHtml(c)}" ${c === user.city ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="aeu-store">Store Name (For Vendors)</label>
          <input type="text" class="form-input" id="aeu-store" value="${escapeHtml(user.storeName || '')}">
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
          <i class="fas fa-save" aria-hidden="true"></i> Save Profile
        </button>
      </form>
    `);

    document.getElementById('admin-edit-user-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      db.adminUpdateUser(userId, {
        name: document.getElementById('aeu-name').value,
        email: document.getElementById('aeu-email').value,
        phone: document.getElementById('aeu-phone').value,
        role: document.getElementById('aeu-role').value,
        city: document.getElementById('aeu-city').value,
        storeName: document.getElementById('aeu-store').value
      });
      modal.close();
      showToast(`User profile "${user.name}" updated! 🛡️`, 'success');
      window.dispatchEvent(new Event('hashchange'));
    });
  };

  // Add Product Modal for Admin
  window.adminOpenAddProductModal = function() {
    window.vendorOpenAddProduct();
  };

  // Add User Modal for Admin
  window.adminOpenAddUserModal = function() {
    const modal = showModal('Create User / Vendor Account', `
      <form id="admin-add-user-form">
        <div class="form-group">
          <label class="form-label" for="aau-name">Full Name</label>
          <input type="text" class="form-input" id="aau-name" placeholder="Name" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="aau-email">Email</label>
            <input type="email" class="form-input" id="aau-email" placeholder="email@example.com" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="aau-phone">Phone</label>
            <input type="tel" class="form-input" id="aau-phone" placeholder="9876543210" required>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="aau-role">Role</label>
            <select class="form-input" id="aau-role">
              <option value="user">Pet Parent (User)</option>
              <option value="vendor">Vendor Partner</option>
              <option value="admin">Administrator</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="aau-city">City</label>
            <select class="form-input" id="aau-city">
              ${db.getCities().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="aau-password">Password</label>
          <input type="password" class="form-input" id="aau-password" value="password123" required minlength="6" autocomplete="new-password">
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
          <i class="fas fa-plus" aria-hidden="true"></i> Create Account
        </button>
      </form>
    `);

    document.getElementById('admin-add-user-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.target.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      try {
        const res = await db.adminCreateUser({
          name: document.getElementById('aau-name').value,
          email: document.getElementById('aau-email').value,
          phone: document.getElementById('aau-phone').value,
          role: document.getElementById('aau-role').value,
          city: document.getElementById('aau-city').value,
          password: document.getElementById('aau-password').value
        });

        if (res.success) {
          modal.close();
          showToast(`Account "${res.user.name}" created! 🎉`, 'success');
          window.dispatchEvent(new Event('hashchange'));
        } else {
          showToast(res.error, 'error');
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  };
}
