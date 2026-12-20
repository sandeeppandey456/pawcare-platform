// ==========================================
// PAWCARE - Shop, cart, checkout and order success pages
// ==========================================
import { navigate } from '../router.js';
import { showToast, updateCartBadge } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, safeUrl, rupees, num, encodeParam } from '../lib/escape.js';

export function renderShop(params = {}) {
  const products = db.getProducts();
  const currentCategory = params.category || 'All';
  const currentSub = params.sub || 'All';
  const currentSellerType = params.sellerType || 'All';
  const currentPriceRange = params.price || 'All';
  const inStockOnly = params.stock === '1';
  const searchQuery = String(params.q || '').trim();

  // Subsections mapping
  const CATEGORY_MAP = {
    'Clothing': {
      title: 'Wearables & Clothes',
      icon: 'fa-shirt',
      subs: ['Festive & Ethnic', 'Raincoats & Jackets', 'Scarfs & Bandanas', 'Harnesses & Leashes', 'Booties & Shoes']
    },
    'Food': {
      title: 'Food & Nutrition',
      icon: 'fa-bowl-food',
      subs: ['Fresh & Home-Cooked', 'Dry Food', 'Treats & Jerky', 'Dental Chews']
    },
    'Medicine': {
      title: 'Pharmacy & Health',
      icon: 'fa-pills',
      subs: ['Flea & Tick', 'Joint & Mobility', 'Calming & Anxiety', 'First Aid']
    },
    'Accessories': {
      title: 'Toys & Gear',
      icon: 'fa-baseball',
      subs: ['Interactive Toys', 'Beds & Furniture', 'Grooming']
    }
  };

  // Filter products
  let filtered = [...products];

  if (currentCategory !== 'All') {
    filtered = filtered.filter(p => p.category === currentCategory);
  }
  if (currentSub !== 'All') {
    filtered = filtered.filter(p => p.subcategory === currentSub);
  }
  if (currentSellerType !== 'All') {
    filtered = filtered.filter(p => p.sellerType === currentSellerType);
  }
  if (inStockOnly) {
    filtered = filtered.filter(p => p.inStock);
  }
  if (currentPriceRange === 'under500') {
    filtered = filtered.filter(p => p.price < 500);
  } else if (currentPriceRange === '500-1500') {
    filtered = filtered.filter(p => p.price >= 500 && p.price <= 1500);
  } else if (currentPriceRange === '1500-3000') {
    filtered = filtered.filter(p => p.price > 1500 && p.price <= 3000);
  } else if (currentPriceRange === 'above3000') {
    filtered = filtered.filter(p => p.price > 3000);
  }
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(p =>
      [p.name, p.category, p.subcategory, p.seller, p.description, p.tag]
        .some(v => String(v || '').toLowerCase().includes(q))
    );
  }

  // Helper to build URL with query params
  const buildShopUrl = (updates) => {
    const next = {
      category: currentCategory,
      sub: currentSub,
      sellerType: currentSellerType,
      price: currentPriceRange,
      stock: inStockOnly ? '1' : '0',
      q: searchQuery,
      ...updates
    };
    const parts = [];
    if (next.category && next.category !== 'All') parts.push(`category=${encodeParam(next.category)}`);
    if (next.sub && next.sub !== 'All') parts.push(`sub=${encodeParam(next.sub)}`);
    if (next.sellerType && next.sellerType !== 'All') parts.push(`sellerType=${encodeParam(next.sellerType)}`);
    if (next.price && next.price !== 'All') parts.push(`price=${encodeParam(next.price)}`);
    if (next.stock === '1') parts.push(`stock=1`);
    if (next.q) parts.push(`q=${encodeParam(next.q)}`);
    return `/shop${parts.length > 0 ? '?' + parts.join('&') : ''}`;
  };

  return `
    <div class="page-header">
      <h1>PawCare Pet Marketplace</h1>
      <p>Handmade indie designer clothes, raincoats, festive ethnic wear, fresh chef meals, and essential medicine.</p>
    </div>

    <div class="shop-layout">
      <!-- Creative Subsections Sidebar -->
      <aside class="shop-sidebar">
        <!-- Category & Subsections -->
        <div class="sidebar-block">
          <div class="sidebar-title"><i class="fas fa-layer-group"></i> Categories</div>
          
          <button type="button" class="sidebar-category-header ${currentCategory === 'All' ? 'active' : ''}" onclick="window.location.hash='/shop'">
            <span><i class="fas fa-border-all" aria-hidden="true"></i> All Products</span>
            <span class="sub-count-badge">${products.length}</span>
          </button>

          ${Object.entries(CATEGORY_MAP).map(([catKey, catInfo]) => {
            const catProds = products.filter(p => p.category === catKey);
            const isCatActive = currentCategory === catKey;

            return `
              <div class="sidebar-category-group">
                <button type="button" class="sidebar-category-header ${isCatActive ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ category: catKey, sub: 'All' })}'">
                  <span><i class="fas ${catInfo.icon}" aria-hidden="true"></i> ${catInfo.title}</span>
                  <span class="sub-count-badge">${catProds.length}</span>
                </button>

                <div class="sidebar-subcategories">
                  ${catInfo.subs.map(subName => {
                    const subCount = catProds.filter(p => p.subcategory === subName).length;
                    const isSubActive = isCatActive && currentSub === subName;

                    return `
                      <button type="button" class="sidebar-sub-item ${isSubActive ? 'active' : ''}"
                           onclick="window.location.hash='${buildShopUrl({ category: catKey, sub: subName })}'">
                        <span>${subName}</span>
                        <span class="sub-count-badge">${subCount}</span>
                      </button>
                    `;
                  }).join('')}
                </div>
              </div>
            `;
          }).join('')}
        </div>

        <!-- Seller Origin Filter -->
        <div class="sidebar-block">
          <div class="sidebar-title"><i class="fas fa-store"></i> Seller Origin</div>
          <div class="filter-pills-row">
            <button type="button" class="filter-pill ${currentSellerType === 'All' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ sellerType: 'All' })}'">All</button>
            <button type="button" class="filter-pill ${currentSellerType === 'small' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ sellerType: 'small' })}'">🏠 Indie / Handmade</button>
            <button type="button" class="filter-pill ${currentSellerType === 'big' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ sellerType: 'big' })}'">🏢 Big Brands</button>
          </div>
        </div>

        <!-- Price Range -->
        <div class="sidebar-block">
          <div class="sidebar-title"><i class="fas fa-indian-rupee-sign"></i> Price Range</div>
          <div class="filter-pills-row">
            <button type="button" class="filter-pill ${currentPriceRange === 'All' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ price: 'All' })}'">All</button>
            <button type="button" class="filter-pill ${currentPriceRange === 'under500' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ price: 'under500' })}'">Under ₹500</button>
            <button type="button" class="filter-pill ${currentPriceRange === '500-1500' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ price: '500-1500' })}'">₹500 - ₹1500</button>
            <button type="button" class="filter-pill ${currentPriceRange === '1500-3000' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ price: '1500-3000' })}'">₹1500 - ₹3000</button>
            <button type="button" class="filter-pill ${currentPriceRange === 'above3000' ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ price: 'above3000' })}'">₹3000+</button>
          </div>
        </div>

        <!-- Availability Toggle -->
        <div class="sidebar-block">
          <label style="display: flex; align-items: center; gap: 8px; font-size: 13px; font-weight: 600; cursor: pointer;">
            <input type="checkbox" id="stock-filter-chk" ${inStockOnly ? 'checked' : ''} onclick="window.location.hash='${buildShopUrl({ stock: inStockOnly ? '0' : '1' })}'">
            <span>In Stock Only</span>
          </label>
        </div>

        <!-- Reset Button -->
        <button type="button" class="btn btn-outline btn-sm" onclick="window.location.hash='/shop'" style="width: 100%;">
          <i class="fas fa-rotate-left" aria-hidden="true"></i> Reset All Filters
        </button>
      </aside>

      <!-- Main Marketplace Listing Area -->
      <main class="shop-main">
        <!-- Phone-only quick category strip (sidebar moves below the products) -->
        <div class="mobile-filter-bar" role="group" aria-label="Shop categories">
          <button type="button" class="filter-pill ${currentCategory === 'All' ? 'active' : ''}" onclick="window.location.hash='/shop'">All</button>
          ${Object.entries(CATEGORY_MAP).map(([catKey, catInfo]) => `
            <button type="button" class="filter-pill ${currentCategory === catKey ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ category: catKey, sub: 'All' })}'">${escapeHtml(catInfo.title)}</button>
          `).join('')}
          ${currentCategory !== 'All' && CATEGORY_MAP[currentCategory] ? CATEGORY_MAP[currentCategory].subs.map(subName => `
            <button type="button" class="filter-pill ${currentSub === subName ? 'active' : ''}" onclick="window.location.hash='${buildShopUrl({ category: currentCategory, sub: subName })}'">${escapeHtml(subName)}</button>
          `).join('') : ''}
        </div>

        <div class="shop-top-controls" style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 20px;">
          <div class="search-input-wrap" style="flex: 1; max-width: 480px;">
            <i class="fas fa-search" aria-hidden="true"></i>
            <label class="sr-only" for="shop-search">Search products</label>
            <input type="text" class="search-input" id="shop-search" placeholder="Search clothes, food, medicine, toys..." value="${escapeHtml(searchQuery)}">
          </div>

          <div style="font-size: 13px; color: var(--text-muted);">
            Showing <strong style="color: var(--text-primary);">${filtered.length}</strong> pet products
          </div>
        </div>

        <!-- Active Filter Tags Display -->
        ${(currentCategory !== 'All' || currentSub !== 'All' || currentSellerType !== 'All' || currentPriceRange !== 'All') ? `
          <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; align-items: center;">
            <span style="font-size: 12px; color: var(--text-muted);">Active Filters:</span>
            ${currentCategory !== 'All' ? `<button type="button" class="filter-pill active" aria-label="Remove category filter ${escapeHtml(currentCategory)}" onclick="window.location.hash='${buildShopUrl({ category: 'All', sub: 'All' })}'">${escapeHtml(currentCategory)} <i class="fas fa-times" aria-hidden="true"></i></button>` : ''}
            ${currentSub !== 'All' ? `<button type="button" class="filter-pill active" aria-label="Remove subcategory filter ${escapeHtml(currentSub)}" onclick="window.location.hash='${buildShopUrl({ sub: 'All' })}'">${escapeHtml(currentSub)} <i class="fas fa-times" aria-hidden="true"></i></button>` : ''}
            ${currentSellerType !== 'All' ? `<button type="button" class="filter-pill active" aria-label="Remove seller filter" onclick="window.location.hash='${buildShopUrl({ sellerType: 'All' })}'">${currentSellerType === 'small' ? 'Indie Sellers' : 'Big Brands'} <i class="fas fa-times" aria-hidden="true"></i></button>` : ''}
            ${currentPriceRange !== 'All' ? `<button type="button" class="filter-pill active" aria-label="Remove price filter" onclick="window.location.hash='${buildShopUrl({ price: 'All' })}'">${escapeHtml(currentPriceRange)} <i class="fas fa-times" aria-hidden="true"></i></button>` : ''}
          </div>
        ` : ''}

        ${filtered.length === 0 ? `
          <div class="empty-state" style="padding: 48px 0; text-align: center;">
            <i class="fas fa-filter-circle-xmark" style="font-size: 48px; color: var(--text-muted); margin-bottom: 16px;"></i>
            <h3>No products found</h3>
            <p>Try resetting filters or searching for different keywords.</p>
            <button type="button" class="btn btn-primary" onclick="window.location.hash='/shop'" style="margin-top: 12px;">View All Products</button>
          </div>
        ` : `
          <div class="grid-3" id="products-grid">
            ${filtered.map(product => `
              <div class="product-card">
                <div class="product-image-wrap">
                  <img class="product-image" src="${safeUrl(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy">
                  ${product.tag ? `<span class="product-tag">${escapeHtml(product.tag)}</span>` : ''}
                  ${product.sellerType === 'small' ? `<span class="product-tag" style="top: auto; bottom: 8px; left: 8px; background: rgba(20,184,166,0.9);"><i class="fas fa-heart"></i> Handmade</span>` : ''}
                  <button type="button" class="product-wishlist" aria-label="Save ${escapeHtml(product.name)} to wishlist"><i class="far fa-heart" aria-hidden="true"></i></button>
                </div>
                <div class="product-body">
                  <div class="product-category">${escapeHtml(product.subcategory || product.category)}</div>
                  <div class="product-title">${escapeHtml(product.name)}</div>
                  
                  <div style="display: flex; justify-content: space-between; align-items: center; font-size: 12px; color: var(--text-muted); margin: 4px 0 8px;">
                    <span>by <strong>${escapeHtml(product.seller)}</strong></span>
                    ${product.stockCount ? `<span style="color: ${num(product.stockCount) < 15 ? '#FB7185' : 'var(--text-muted)'}; font-weight: 600;"><i class="fas fa-boxes-stacked"></i> ${num(product.stockCount)} left</span>` : ''}
                  </div>

                  <!-- Google Rating Snippet -->
                  <div style="display: flex; align-items: center; gap: 6px; margin-bottom: 8px; font-size: 12px;">
                    <i class="fab fa-google" style="color: #4285F4;"></i>
                    <span style="color: #FBBC04; font-weight: 700;">★ ${num(product.rating, 4.8)}</span>
                    <span style="color: var(--text-muted);">(${num(product.reviews, 89)} reviews)</span>
                  </div>

                  <div class="product-footer">
                    <div>
                      <span class="card-price">${rupees(product.price)}</span>
                      ${product.originalPrice ? `<span class="card-price-old">${rupees(product.originalPrice)}</span>` : ''}
                    </div>
                    <button type="button" class="btn btn-primary btn-sm add-to-cart-btn" data-id="${escapeHtml(product.id)}">
                      <i class="fas fa-cart-plus" aria-hidden="true"></i> Add
                    </button>
                  </div>
                </div>
              </div>
            `).join('')}
          </div>
        `}
      </main>
    </div>
  `;
}

export function initShopEvents() {
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) {
        showToast('Please login to add items to cart', 'error');
        navigate('/login');
        return;
      }
      const productId = btn.dataset.id;
      const product = db.getProducts().find(p => p.id === productId);
      if (product) {
        db.addToCart(product);
        updateCartBadge();
        showToast(`${product.name} added to cart! 🛒`, 'success');
      }
    });
  });

  const searchInput = document.getElementById('shop-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      document.querySelectorAll('.product-card').forEach(card => {
        const title = card.querySelector('.product-title')?.textContent.toLowerCase() || '';
        const cat = card.querySelector('.product-category')?.textContent.toLowerCase() || '';
        card.style.display = (title.includes(query) || cat.includes(query)) ? '' : 'none';
      });
    });
  }
}


// ==========================================
// CART PAGE
// ==========================================

export function renderCart() {
  const cart = db.getCart();
  const totals = db.calculateOrderTotals(cart);

  if (cart.length === 0) {
    return `
      <div class="page-header">
        <h1>Shopping Cart</h1>
      </div>
      <div class="empty-state">
        <i class="fas fa-shopping-cart"></i>
        <h3>Your cart is empty</h3>
        <p>Looks like you haven't added anything to your cart yet.</p>
        <button type="button" class="btn btn-primary" onclick="window.location.hash='/shop'">
          <i class="fas fa-shopping-bag"></i> Start Shopping
        </button>
      </div>
    `;
  }

  return `
    <div class="page-header">
      <h1>Shopping Cart</h1>
      <p>${cart.length} item${cart.length > 1 ? 's' : ''} in your cart</p>
    </div>

    <div class="cart-layout">
      <div class="cart-items">
        ${cart.map(item => `
          <div class="cart-item" data-id="${escapeHtml(item.id)}">
            <img class="cart-item-image" src="${safeUrl(item.image)}" alt="${escapeHtml(item.name)}">
            <div class="cart-item-info">
              <div class="cart-item-title">${escapeHtml(item.name)}</div>
              <div class="cart-item-price">${rupees(item.price)}</div>
              <div class="quantity-controls">
                <button type="button" class="qty-btn qty-minus" data-id="${escapeHtml(item.id)}" aria-label="Decrease quantity of ${escapeHtml(item.name)}">−</button>
                <span class="qty-value" aria-label="Quantity">${num(item.quantity, 1)}</span>
                <button type="button" class="qty-btn qty-plus" data-id="${escapeHtml(item.id)}" aria-label="Increase quantity of ${escapeHtml(item.name)}">+</button>
              </div>
            </div>
            <div style="text-align: right;">
              <div style="font-family: var(--font-heading); font-size: 18px; font-weight: 700; color: var(--primary);">
                ${rupees(num(item.price) * num(item.quantity, 1))}
              </div>
              <button type="button" class="btn btn-ghost btn-sm remove-item" data-id="${escapeHtml(item.id)}" style="margin-top: 8px; color: var(--accent);">
                <i class="fas fa-trash-alt" aria-hidden="true"></i> Remove
              </button>
            </div>
          </div>
        `).join('')}
      </div>

      <div class="cart-summary">
        <h3>Order Summary</h3>
        <div class="summary-row">
          <span>Subtotal</span>
          <span>${rupees(totals.subtotal)}</span>
        </div>
        <div class="summary-row">
          <span>Delivery</span>
          <span style="color: #22C55E;">FREE</span>
        </div>
        <div class="summary-row">
          <span>Discount (10% off)</span>
          <span style="color: #22C55E;">-${rupees(totals.discount)}</span>
        </div>
        <div class="summary-row total">
          <span>Total</span>
          <span>${rupees(totals.total)}</span>
        </div>

        <div class="form-group" style="margin-top: 20px;">
          <label class="sr-only" for="coupon-input">Coupon code</label>
          <input type="text" class="form-input" placeholder="Enter coupon code" id="coupon-input">
        </div>

        <button type="button" class="btn btn-primary" style="width: 100%; padding: 14px;" id="checkout-btn">
          <i class="fas fa-lock" aria-hidden="true"></i> Proceed to Checkout
        </button>

        <p style="font-size: 12px; color: var(--text-muted); text-align: center; margin-top: 12px;">
          <i class="fas fa-shield-alt" aria-hidden="true"></i> Secure checkout powered by PawCare
        </p>
      </div>
    </div>
  `;
}

export function initCartEvents() {
  // Quantity controls
  document.querySelectorAll('.qty-plus').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const cart = db.getCart();
      const item = cart.find(i => i.id === id);
      if (item) {
        db.updateCartQty(id, item.quantity + 1);
        navigate('/cart');
      }
    });
  });
  
  document.querySelectorAll('.qty-minus').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.id;
      const cart = db.getCart();
      const item = cart.find(i => i.id === id);
      if (item && item.quantity > 1) {
        db.updateCartQty(id, item.quantity - 1);
        navigate('/cart');
      }
    });
  });
  
  // Remove item
  document.querySelectorAll('.remove-item').forEach(btn => {
    btn.addEventListener('click', () => {
      db.removeFromCart(btn.dataset.id);
      updateCartBadge();
      showToast('Item removed from cart', 'info');
      navigate('/cart');
    });
  });
  
  // Checkout
  const checkoutBtn = document.getElementById('checkout-btn');
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) {
        showToast('Please login to checkout', 'error');
        navigate('/login');
        return;
      }
      navigate('/checkout');
    });
  }
}

// ==========================================
// CHECKOUT PAGE
// ==========================================

export function renderCheckout() {
  const cart = db.getCart();
  const totals = db.calculateOrderTotals(cart);
  const user = db.getCurrentUser();

  if (cart.length === 0) {
    navigate('/cart');
    return '';
  }

  return `
    <div class="page-header">
      <h1>Checkout</h1>
      <p>Complete your order</p>
    </div>

    <div class="cart-layout">
      <div>
        <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); padding: var(--space-xl);">
          <h3 style="font-family: var(--font-heading); font-size: 20px; font-weight: 700; margin-bottom: var(--space-lg);">Delivery Address</h3>
          <form id="checkout-form">
            <div class="form-group">
              <label class="form-label" for="checkout-name">Full Name</label>
              <input type="text" class="form-input" id="checkout-name" required value="${escapeHtml(user?.name || '')}" autocomplete="name">
            </div>
            <div class="form-group">
              <label class="form-label" for="checkout-address">Address</label>
              <textarea class="form-input" id="checkout-address" placeholder="Enter your full address" required style="min-height: 80px;" autocomplete="street-address"></textarea>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="checkout-city">City</label>
                <select class="form-input" id="checkout-city">
                  ${db.getCities().map(c => `<option value="${escapeHtml(c)}" ${c === user?.city ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="checkout-pin">PIN Code</label>
                <input type="text" class="form-input" id="checkout-pin" placeholder="Enter PIN code" required inputmode="numeric" autocomplete="postal-code">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="checkout-phone">Phone</label>
              <input type="tel" class="form-input" id="checkout-phone" required value="${escapeHtml(user?.phone || '')}" autocomplete="tel">
            </div>

            <h3 style="font-family: var(--font-heading); font-size: 20px; font-weight: 700; margin: var(--space-xl) 0 var(--space-sm);">Payment Method</h3>
            <p style="font-size: 12px; color: var(--text-muted); margin-bottom: var(--space-md);">
              <i class="fas fa-circle-info" aria-hidden="true"></i> Demo checkout: no real payment is processed or collected. Your selection is stored with the order for display only.
            </p>
            <div style="display: flex; flex-direction: column; gap: 12px;">
              <label class="filter-option" style="padding: 14px; background: var(--bg-surface); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                <input type="radio" name="payment" value="cod" checked> Cash on Delivery
              </label>
              <label class="filter-option" style="padding: 14px; background: var(--bg-surface); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                <input type="radio" name="payment" value="upi"> UPI Payment (demo only)
              </label>
              <label class="filter-option" style="padding: 14px; background: var(--bg-surface); border-radius: var(--radius-md); border: 1px solid var(--border-color);">
                <input type="radio" name="payment" value="card"> Credit/Debit Card (demo only)
              </label>
            </div>

            <button type="submit" class="btn btn-primary" style="width: 100%; padding: 16px; margin-top: var(--space-xl); font-size: 16px;">
              <i class="fas fa-check-circle" aria-hidden="true"></i> Place Order — ${rupees(totals.total)}
            </button>
          </form>
        </div>
      </div>

      <div class="cart-summary">
        <h3>Order Items (${cart.length})</h3>
        ${cart.map(item => `
          <div style="display: flex; gap: 12px; align-items: center; padding: 12px 0; border-bottom: 1px solid var(--border-color);">
            <img src="${safeUrl(item.image)}" alt="${escapeHtml(item.name)}" style="width: 50px; height: 50px; object-fit: cover; border-radius: 8px;">
            <div style="flex: 1;">
              <div style="font-size: 13px; font-weight: 600;">${escapeHtml(item.name)}</div>
              <div style="font-size: 12px; color: var(--text-muted);">Qty: ${num(item.quantity, 1)}</div>
            </div>
            <div style="font-weight: 600; color: var(--primary);">${rupees(num(item.price) * num(item.quantity, 1))}</div>
          </div>
        `).join('')}
        <div class="summary-row" style="margin-top: 12px;">
          <span>Subtotal</span>
          <span>${rupees(totals.subtotal)}</span>
        </div>
        <div class="summary-row">
          <span>Discount (10% off)</span>
          <span style="color: #22C55E;">-${rupees(totals.discount)}</span>
        </div>
        <div class="summary-row total">
          <span>Total</span>
          <span>${rupees(totals.total)}</span>
        </div>
      </div>
    </div>
  `;
}

export function initCheckoutEvents() {
  const form = document.getElementById('checkout-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const paymentInput = document.querySelector('input[name="payment"]:checked');
      if (!paymentInput) {
        showToast('Please choose a payment method', 'error');
        return;
      }
      const submitBtn = form.querySelector('button[type="submit"]');
      if (submitBtn) submitBtn.disabled = true;
      db.placeOrder({
        address: document.getElementById('checkout-address').value,
        city: document.getElementById('checkout-city').value,
        pin: document.getElementById('checkout-pin').value,
        phone: document.getElementById('checkout-phone').value,
        payment: paymentInput.value,
      });
      updateCartBadge();
      navigate('/order-success');
    });
  }
}

// ==========================================
// ORDER SUCCESS
// ==========================================

export function renderOrderSuccess() {
  return `
    <div class="success-page">
      <div class="success-icon">
        <i class="fas fa-check"></i>
      </div>
      <h1 style="font-family: var(--font-heading); font-size: 36px; font-weight: 800; margin-bottom: var(--space-md);">
        Order Placed Successfully! 🎉
      </h1>
      <p style="color: var(--text-secondary); font-size: 18px; margin-bottom: var(--space-xl); max-width: 500px; margin-left: auto; margin-right: auto;">
        Thank you for your order. You'll receive a confirmation shortly. Your pet is going to love their new goodies!
      </p>
      <div style="display: flex; gap: var(--space-md); justify-content: center;">
        <button type="button" class="btn btn-primary btn-lg" onclick="window.location.hash='/orders'">
          <i class="fas fa-box" aria-hidden="true"></i> View Orders
        </button>
        <button type="button" class="btn btn-outline btn-lg" onclick="window.location.hash='/shop'">
          <i class="fas fa-shopping-bag" aria-hidden="true"></i> Continue Shopping
        </button>
      </div>
    </div>
  `;
}
