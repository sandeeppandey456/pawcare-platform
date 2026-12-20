// ==========================================
// PAWCARE - Vendor dashboard
// ==========================================
import { navigate } from '../router.js';
import { showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, jsArg, safeUrl, rupees, num, cssToken } from '../lib/escape.js';

export function renderVendorDashboard(params = {}) {
  const user = db.getCurrentUser();
  if (!user || (user.role !== 'vendor' && user.role !== 'admin')) {
    showToast('Vendor access required. Please sign in or register as a partner.', 'warning');
    navigate('/vendor-signup');
    return '';
  }

  const currentTab = ['inventory', 'orders', 'settings'].includes(params.tab) ? params.tab : 'inventory';
  const allProducts = db.getProducts();
  const storeName = user.storeName || (user.name + ' Studio');
  const vendorCode = user.vendorId || user.id;

  // STRICT PER-VENDOR ISOLATION:
  // For new vendors: initial state is 100% empty (clean slate).
  // Demo vendor retains PawStyle Studio products for testing.
  const isDemoVendor = user.email === 'vendor@pawstyle.com' || user.id === 'vendor1';

  const myProducts = allProducts.filter(p => {
    if (p.vendorId && (p.vendorId === user.id || p.vendorId === user.vendorId)) return true;
    if (isDemoVendor && (p.vendorId === 'vendor1' || p.seller === 'PawStyle Studio')) return true;
    return false;
  });

  const allOrders = db.getOrders();
  const myOrders = allOrders.filter(o => {
    if (!o.items || !Array.isArray(o.items)) return false;
    return o.items.some(item => {
      if (item.vendorId && (item.vendorId === user.id || item.vendorId === user.vendorId)) return true;
      if (isDemoVendor && (item.vendorId === 'vendor1' || item.seller === 'PawStyle Studio')) return true;
      return myProducts.some(mp => mp.id === item.id);
    });
  });

  // order.total is already the final discounted amount (see db.placeOrder).
  const storeRevenue = myOrders.reduce((sum, o) => sum + num(o.total), 0);
  const totalStockUnits = myProducts.reduce((sum, p) => sum + num(p.stockCount, 10), 0);
  const pendingOrdersCount = myOrders.filter(o => o.status === 'Processing').length;

  return `
    <div class="page-header vendor-hero" style="background: linear-gradient(135deg, rgba(20, 184, 166, 0.15), rgba(245, 158, 11, 0.08));">
      <div style="display: flex; justify-content: space-between; align-items: center; max-width: 1280px; margin: 0 auto; flex-wrap: wrap; gap: 16px;">
        <div>
          <div style="display: flex; align-items: center; gap: 10px; margin-bottom: 6px; flex-wrap: wrap;">
            <span class="card-badge badge-verified" style="background: #2DD4BF; color: #042F2E; font-weight: 800;">
              <i class="fas fa-store" aria-hidden="true"></i> VERIFIED VENDOR
            </span>
            <span style="background: rgba(20, 184, 166, 0.15); color: #0D9488; padding: 4px 12px; border-radius: 20px; font-size: 13px; font-weight: 700; border: 1px solid rgba(20, 184, 166, 0.3);">
              <i class="fas fa-id-card" aria-hidden="true"></i> Vendor ID: <strong>${escapeHtml(vendorCode)}</strong>
            </span>
            <span style="font-size: 13px; color: var(--text-muted);"><i class="fab fa-google" style="color: #4285F4;" aria-hidden="true"></i> Google 4.9 Rating</span>
          </div>
          <h1 style="margin: 0; font-size: 30px;">${escapeHtml(storeName)}</h1>
          <p style="margin: 4px 0 0; color: var(--text-secondary); font-size: 14px;">
            ${escapeHtml(user.businessType || 'Wearables & Pet Care')} · ${escapeHtml(user.city || 'Bangalore')} · Payout UPI: <strong>${escapeHtml(user.payoutUpi || 'pay@upi')}</strong>
          </p>
        </div>
        <div style="display: flex; gap: 10px;">
          <button type="button" class="btn btn-secondary" onclick="window.vendorOpenAddProduct()">
            <i class="fas fa-plus" aria-hidden="true"></i> Add New Product
          </button>
          <button type="button" class="btn btn-outline" onclick="window.location.hash='/shop'">
            <i class="fas fa-eye" aria-hidden="true"></i> View Live Store
          </button>
        </div>
      </div>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <!-- Vendor Metric Overview -->
      <div class="portal-stats-grid" style="margin-bottom: var(--space-xl);">
        <div class="portal-stat-card">
          <div class="portal-stat-icon teal"><i class="fas fa-indian-rupee-sign" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${rupees(storeRevenue)}</div>
            <div class="portal-stat-lbl">Store Earnings</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon gold"><i class="fas fa-boxes-stacked" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${myProducts.length}</div>
            <div class="portal-stat-lbl">Active Listings</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon blue"><i class="fas fa-warehouse" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${totalStockUnits}</div>
            <div class="portal-stat-lbl">Units in Stock</div>
          </div>
        </div>
        <div class="portal-stat-card">
          <div class="portal-stat-icon rose"><i class="fas fa-truck-fast" aria-hidden="true"></i></div>
          <div>
            <div class="portal-stat-val">${pendingOrdersCount}</div>
            <div class="portal-stat-lbl">Pending Dispatch</div>
          </div>
        </div>
      </div>

      <!-- Navigation Tabs -->
      <div class="portal-tabs">
        <button type="button" class="portal-tab-btn ${currentTab === 'inventory' ? 'active' : ''}" onclick="window.location.hash='/vendor?tab=inventory'">
          <i class="fas fa-boxes-stacked" aria-hidden="true"></i> Inventory &amp; Stock Control (${myProducts.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'orders' ? 'active' : ''}" onclick="window.location.hash='/vendor?tab=orders'">
          <i class="fas fa-receipt" aria-hidden="true"></i> Orders &amp; Delivery (${myOrders.length})
        </button>
        <button type="button" class="portal-tab-btn ${currentTab === 'settings' ? 'active' : ''}" onclick="window.location.hash='/vendor?tab=settings'">
          <i class="fas fa-sliders" aria-hidden="true"></i> Store Profile &amp; UPI Payouts
        </button>
      </div>

      <!-- TAB 1: Inventory & Stock Control -->
      ${currentTab === 'inventory' ? `
        ${myProducts.length === 0 ? `
          <div class="clean-slate-card" style="padding: 60px 24px; text-align: center; background: var(--bg-card); border-radius: var(--radius-xl); border: 2px dashed var(--border-color); margin-top: 16px;">
            <div style="width: 80px; height: 80px; margin: 0 auto 18px; background: rgba(20, 184, 166, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; color: #2DD4BF;">
              <i class="fas fa-boxes-stacked" aria-hidden="true"></i>
            </div>
            <h3 style="font-size: 22px; font-weight: 700; margin-bottom: 8px;">Your Inventory is Clean &amp; Ready</h3>
            <p style="color: var(--text-secondary); max-width: 480px; margin: 0 auto 24px; font-size: 15px; line-height: 1.6;">
              You have a fresh, separate vendor inventory. No products have been added yet. Click below to add your first product listing with pricing, category, and initial stock!
            </p>
            <button type="button" class="btn btn-secondary" onclick="window.vendorOpenAddProduct()" style="font-weight: 700; padding: 14px 28px; font-size: 15px;">
              <i class="fas fa-plus" aria-hidden="true"></i> Add Your First Product
            </button>
          </div>
        ` : `
          <div class="data-table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Product</th>
                  <th scope="col">Category / Subcategory</th>
                  <th scope="col">Price</th>
                  <th scope="col">Stock Quantity</th>
                  <th scope="col">Status</th>
                  <th scope="col">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${myProducts.map(p => `
                  <tr>
                    <td>
                      <div style="display: flex; align-items: center; gap: 12px;">
                        <img src="${safeUrl(p.image)}" alt="" style="width: 44px; height: 44px; object-fit: cover; border-radius: 8px;">
                        <div>
                          <div style="font-weight: 700; color: var(--text-primary); font-size: 14px;">${escapeHtml(p.name)}</div>
                          <div style="font-size: 11px; color: var(--text-muted);">${escapeHtml(p.seller)}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div><span class="table-badge ${cssToken(p.category)}">${escapeHtml(p.category)}</span></div>
                      <div style="font-size: 12px; color: var(--secondary); margin-top: 4px; font-weight: 600;">${escapeHtml(p.subcategory || 'General')}</div>
                    </td>
                    <td style="font-weight: 700; color: var(--primary); font-size: 15px;">${rupees(p.price)}</td>
                    <td>
                      <div style="display: flex; align-items: center; gap: 8px;">
                        <button type="button" class="qty-btn" aria-label="Decrease stock for ${escapeHtml(p.name)}" onclick="window.vendorAdjustStock(${jsArg(p.id)}, -1)">−</button>
                        <span style="font-weight: 700; min-width: 24px; text-align: center;">${num(p.stockCount, 10)}</span>
                        <button type="button" class="qty-btn" aria-label="Increase stock for ${escapeHtml(p.name)}" onclick="window.vendorAdjustStock(${jsArg(p.id)}, 1)">+</button>
                      </div>
                    </td>
                    <td>
                      <button type="button" class="stock-badge-live ${p.inStock ? 'in-stock' : 'out-stock'}" style="cursor: pointer; border: none;" onclick="window.vendorToggleStock(${jsArg(p.id)})">
                        <i class="fas ${p.inStock ? 'fa-check-circle' : 'fa-times-circle'}" aria-hidden="true"></i> ${p.inStock ? 'In Stock' : 'Out of Stock'}
                      </button>
                    </td>
                    <td>
                      <div class="table-actions">
                        <button type="button" class="btn-table-action" onclick="window.vendorEditProductModal(${jsArg(p.id)})" title="Edit Listing" aria-label="Edit ${escapeHtml(p.name)}">
                          <i class="fas fa-edit" aria-hidden="true"></i>
                        </button>
                        <button type="button" class="btn-table-action danger" onclick="window.vendorDeleteProductAction(${jsArg(p.id)}, ${jsArg(p.name)})" title="Delete Listing" aria-label="Delete ${escapeHtml(p.name)}">
                          <i class="fas fa-trash" aria-hidden="true"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      ` : ''}

      <!-- TAB 2: Orders & Fulfillment -->
      ${currentTab === 'orders' ? `
        ${myOrders.length === 0 ? `
          <div class="clean-slate-card" style="padding: 60px 24px; text-align: center; background: var(--bg-card); border-radius: var(--radius-xl); border: 2px dashed var(--border-color); margin-top: 16px;">
            <div style="width: 80px; height: 80px; margin: 0 auto 18px; background: rgba(59, 130, 246, 0.1); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 36px; color: #3B82F6;">
              <i class="fas fa-receipt" aria-hidden="true"></i>
            </div>
            <h3 style="font-size: 22px; font-weight: 700; margin-bottom: 8px;">No Customer Orders Yet</h3>
            <p style="color: var(--text-secondary); max-width: 480px; margin: 0 auto 24px; font-size: 15px; line-height: 1.6;">
              Orders placed for your store products will appear here with customer delivery address, order items, and dispatch controls.
            </p>
            <button type="button" class="btn btn-outline" onclick="window.location.hash='/shop'">
              <i class="fas fa-eye" aria-hidden="true"></i> View Live Marketplace
            </button>
          </div>
        ` : `
          <div class="data-table-container">
            <table class="data-table">
              <thead>
                <tr>
                  <th scope="col">Order ID &amp; Date</th>
                  <th scope="col">Customer &amp; Address</th>
                  <th scope="col">Purchased Items</th>
                  <th scope="col">Order Total</th>
                  <th scope="col">Fulfillment Status</th>
                </tr>
              </thead>
              <tbody>
                ${myOrders.map(order => `
                  <tr>
                    <td>
                      <div style="font-weight: 700; color: var(--primary);">#${escapeHtml(order.id)}</div>
                      <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">${escapeHtml(new Date(order.date).toLocaleDateString())}</div>
                    </td>
                    <td>
                      <div style="font-weight: 600; color: var(--text-primary);">${escapeHtml(order.name || 'Pet Parent')}</div>
                      <div style="font-size: 12px; color: var(--text-secondary); max-width: 240px; margin-top: 2px;">
                        ${escapeHtml(order.address || 'HSR Layout Sector 2')}, ${escapeHtml(order.city || 'Bangalore')}
                      </div>
                      <div style="font-size: 12px; color: var(--text-muted); margin-top: 2px;"><i class="fas fa-phone" aria-hidden="true"></i> ${escapeHtml(order.phone || '9876543210')}</div>
                    </td>
                    <td>
                      <div style="display: flex; flex-direction: column; gap: 4px;">
                        ${(order.items || []).map(i => `
                          <div style="font-size: 12px; color: var(--text-secondary); display: flex; align-items: center; gap: 6px;">
                            <span aria-hidden="true">•</span> <span>${escapeHtml(i.name)}</span> <span style="color: var(--text-muted); font-weight: 600;">x${num(i.quantity, 1)}</span>
                          </div>
                        `).join('')}
                      </div>
                    </td>
                    <td style="font-weight: 700; color: var(--primary); font-size: 15px;">
                      ${rupees(order.total)}
                    </td>
                    <td>
                      <label class="sr-only" for="vendor-order-status-${escapeHtml(order.id)}">Status for order ${escapeHtml(order.id)}</label>
                      <select class="form-input btn-sm" id="vendor-order-status-${escapeHtml(order.id)}" style="padding: 6px 10px; font-weight: 700; width: auto;" onchange="window.vendorChangeOrderStatus(${jsArg(order.id)}, this.value)">
                        <option value="Processing" ${order.status === 'Processing' ? 'selected' : ''}>⏳ Processing</option>
                        <option value="Shipped" ${order.status === 'Shipped' ? 'selected' : ''}>🚚 Shipped</option>
                        <option value="Delivered" ${order.status === 'Delivered' ? 'selected' : ''}>✅ Delivered</option>
                      </select>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `}
      ` : ''}

      <!-- TAB 3: Store Settings -->
      ${currentTab === 'settings' ? `
        <div style="max-width: 700px; background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-xl); padding: var(--space-2xl);">
          <h3 style="font-family: var(--font-heading); font-size: 20px; margin-bottom: var(--space-lg);"><i class="fas fa-store" aria-hidden="true"></i> Store &amp; Payout Configuration</h3>
          <form id="vendor-settings-form">
            <div class="form-group">
              <label class="form-label" for="v-set-vendor-id">Vendor ID (Use to Login)</label>
              <div style="display: flex; gap: 8px;">
                <input type="text" class="form-input" id="v-set-vendor-id" value="${escapeHtml(vendorCode)}" readonly style="background: var(--bg-secondary); font-family: monospace; font-weight: 700; color: #2DD4BF;">
                <button type="button" class="btn btn-outline btn-sm" id="vendor-copy-id-btn">Copy</button>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="v-set-name">Store / Brand Name</label>
              <input type="text" class="form-input" id="v-set-name" value="${escapeHtml(storeName)}" required>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-set-cat">Business Category</label>
                <input type="text" class="form-input" id="v-set-cat" value="${escapeHtml(user.businessType || 'Wearables & Pet Fashion')}" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="v-set-city">Operating City</label>
                <select class="form-input" id="v-set-city">
                  ${db.getCities().map(c => `<option value="${escapeHtml(c)}" ${c === user.city ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="v-set-upi">UPI ID for Automated Weekly Payouts</label>
              <input type="text" class="form-input" id="v-set-upi" value="${escapeHtml(user.payoutUpi || '')}" placeholder="e.g. storename@okaxis" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="v-set-desc">Store Bio / Description</label>
              <textarea class="form-input" id="v-set-desc" rows="3" placeholder="Tell pet parents about your specialty, fabrics, craftsmanship, or organic recipes...">${escapeHtml(user.storeDescription || '')}</textarea>
            </div>
            <button type="submit" class="btn btn-secondary" style="padding: 12px 24px; font-weight: 700;">
              <i class="fas fa-save" aria-hidden="true"></i> Save Store Settings
            </button>
          </form>
        </div>
      ` : ''}
    </div>
  `;
}

export function initVendorEvents() {
  window.vendorAdjustStock = function(productId, delta) {
    const products = db.getProducts();
    const prod = products.find(p => p.id === productId);
    if (prod) {
      const current = num(prod.stockCount, 10);
      const next = Math.max(0, current + delta);
      db.updateVendorProduct(productId, { stockCount: next, inStock: next > 0 });
      showToast(`Stock updated to ${next} units! 📦`, 'success');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.vendorToggleStock = function(productId) {
    const products = db.getProducts();
    const prod = products.find(p => p.id === productId);
    if (prod) {
      const next = !prod.inStock;
      db.updateVendorProduct(productId, { inStock: next });
      showToast(`Product is now ${next ? 'In Stock' : 'Out of Stock'}!`, 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.vendorDeleteProductAction = function(productId, name) {
    if (confirm(`Are you sure you want to delete listing "${name}"?`)) {
      db.deleteVendorProduct(productId);
      showToast(`Listing "${name}" removed.`, 'info');
      window.dispatchEvent(new Event('hashchange'));
    }
  };

  window.vendorChangeOrderStatus = function(orderId, newStatus) {
    db.updateOrderStatus(orderId, newStatus);
    showToast(`Order #${orderId} marked as ${newStatus}! 🚚`, 'success');
  };

  window.vendorOpenAddProduct = function() {
    const user = db.getCurrentUser();
    const modal = showModal('Add New Listing to Store', `
      <form id="vendor-add-prod-form">
        <div class="form-group">
          <label class="form-label" for="vp-name">Product Title</label>
          <input type="text" class="form-input" id="vp-name" placeholder="e.g. Silk Brocade Festive Sherwani for Dogs" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="vp-cat">Category</label>
            <select class="form-input" id="vp-cat" required>
              <option value="Clothing">Clothing &amp; Wearables</option>
              <option value="Food">Food &amp; Nutrition</option>
              <option value="Medicine">Pharmacy &amp; First Aid</option>
              <option value="Accessories">Toys &amp; Accessories</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="vp-sub">Subcategory</label>
            <select class="form-input" id="vp-sub" required>
              <option value="Festive &amp; Ethnic">Festive &amp; Ethnic Wear</option>
              <option value="Raincoats &amp; Jackets">Raincoats &amp; Waterproof Jackets</option>
              <option value="Scarfs &amp; Bandanas">Scarfs &amp; Printed Bandanas</option>
              <option value="Harnesses &amp; Leashes">Designer Harnesses &amp; Leashes</option>
              <option value="Fresh &amp; Home-Cooked">Fresh Chef &amp; Home-Cooked Meals</option>
              <option value="Treats &amp; Jerky">Natural Treats &amp; Jerky</option>
              <option value="Beds &amp; Furniture">Comfort Beds &amp; Cushions</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="vp-price">Price (₹)</label>
            <input type="number" class="form-input" id="vp-price" placeholder="799" required min="1">
          </div>
          <div class="form-group">
            <label class="form-label" for="vp-stock">Initial Stock Units</label>
            <input type="number" class="form-input" id="vp-stock" value="20" required min="1">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="vp-image">Image URL</label>
          <input type="url" class="form-input" id="vp-image" value="https://images.unsplash.com/photo-1576201836106-db1758fd1c97?w=400&h=400&fit=crop" required>
        </div>
        <div class="form-group">
          <label class="form-label" for="vp-desc">Product Description</label>
          <textarea class="form-input" id="vp-desc" rows="2" placeholder="Hand-stitched breathable festive wear with soft cotton lining..."></textarea>
        </div>
        <button type="submit" class="btn btn-secondary" style="width: 100%; padding: 14px; font-weight: 700;">
          <i class="fas fa-plus" aria-hidden="true"></i> Publish Listing
        </button>
      </form>
    `);

    document.getElementById('vendor-add-prod-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const newProd = {
        name: document.getElementById('vp-name').value,
        category: document.getElementById('vp-cat').value,
        subcategory: document.getElementById('vp-sub').value,
        price: Number(document.getElementById('vp-price').value),
        stockCount: Number(document.getElementById('vp-stock').value),
        inStock: true,
        image: document.getElementById('vp-image').value,
        description: document.getElementById('vp-desc').value,
        seller: user?.storeName || user?.name || 'My Store',
        sellerType: 'small',
        vendorId: user?.id,
        vendorCode: user?.vendorId || user?.id,
        rating: 5.0,
        reviews: 0
      };

      db.addVendorProduct(newProd);
      modal.close();
      showToast(`Listing "${newProd.name}" published successfully! 🚀`, 'success');
      window.dispatchEvent(new Event('hashchange'));
    });
  };

  window.vendorEditProductModal = function(productId) {
    const prod = db.getProducts().find(p => p.id === productId);
    if (!prod) return;

    const modal = showModal(`Edit Listing: ${prod.name}`, `
      <form id="vendor-edit-prod-form">
        <div class="form-group">
          <label class="form-label" for="vep-name">Product Name</label>
          <input type="text" class="form-input" id="vep-name" value="${escapeHtml(prod.name)}" required>
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label" for="vep-price">Price (₹)</label>
            <input type="number" class="form-input" id="vep-price" value="${num(prod.price)}" required min="1">
          </div>
          <div class="form-group">
            <label class="form-label" for="vep-stock">Stock Units</label>
            <input type="number" class="form-input" id="vep-stock" value="${num(prod.stockCount, 10)}" required min="0">
          </div>
        </div>
        <div class="form-group">
          <label class="form-label" for="vep-sub">Subcategory</label>
          <input type="text" class="form-input" id="vep-sub" value="${escapeHtml(prod.subcategory || 'Festive & Ethnic')}" required>
        </div>
        <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
          <i class="fas fa-save" aria-hidden="true"></i> Save Changes
        </button>
      </form>
    `);

    document.getElementById('vendor-edit-prod-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      db.updateVendorProduct(productId, {
        name: document.getElementById('vep-name').value,
        price: Number(document.getElementById('vep-price').value),
        stockCount: Number(document.getElementById('vep-stock').value),
        subcategory: document.getElementById('vep-sub').value,
        inStock: Number(document.getElementById('vep-stock').value) > 0
      });
      modal.close();
      showToast('Product updated successfully! ⭐', 'success');
      window.dispatchEvent(new Event('hashchange'));
    });
  };

  // Copy vendor ID
  document.getElementById('vendor-copy-id-btn')?.addEventListener('click', async () => {
    const input = document.getElementById('v-set-vendor-id');
    if (!input) return;
    try {
      await navigator.clipboard.writeText(input.value);
      showToast('Vendor ID copied to clipboard! 📋', 'success');
    } catch {
      input.select();
      showToast('Press Ctrl+C to copy the Vendor ID', 'info');
    }
  });

  // Vendor settings save
  document.getElementById('vendor-settings-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const updates = {
      storeName: document.getElementById('v-set-name').value,
      businessType: document.getElementById('v-set-cat').value,
      city: document.getElementById('v-set-city').value,
      payoutUpi: document.getElementById('v-set-upi').value,
      storeDescription: document.getElementById('v-set-desc').value,
    };
    db.updateCurrentUser(updates);
    showToast('Store settings and UPI payout details updated! 💾', 'success');
    window.dispatchEvent(new Event('hashchange'));
  });
}
