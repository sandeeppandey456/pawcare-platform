// ==========================================
// PAWCARE - Stray reports, food suppliers and cremation pages
// ==========================================
import { navigate } from '../router.js';
import { renderStars, showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, safeUrl, safePhone, num, safeArray } from '../lib/escape.js';

export function renderStrayReports() {
  const reports = db.getStrayReports();

  return `
    <div class="page-header">
      <h1>Stray Animal Reports</h1>
      <p>Report stray or injured animals in your area. Help connect them with animal shelters and government authorities for care.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-xl); flex-wrap: wrap; gap: 12px;">
        <p style="color: var(--text-muted);">${reports.length} reports in your area</p>
        <button type="button" class="btn btn-primary" id="report-stray-btn">
          <i class="fas fa-plus" aria-hidden="true"></i> Report Stray Animal
        </button>
      </div>

      <div style="background: rgba(20,184,166,0.05); border: 1px solid rgba(20,184,166,0.15); border-radius: var(--radius-lg); padding: var(--space-lg); margin-bottom: var(--space-xl);">
        <h4 style="color: var(--secondary); margin-bottom: 8px;">🏛️ Can we involve the government?</h4>
        <p style="font-size: 14px; color: var(--text-secondary);">Yes. For immediate help you can call the Animal Welfare Board of India helpline at <strong>1962</strong> or your local municipal animal welfare department. Your report is saved here so volunteers and rescuers can see it.</p>
      </div>

      <div class="grid-3">
        ${reports.map(report => {
          const urgency = ['low', 'medium', 'high', 'critical'].includes(report.urgency) ? report.urgency : 'low';
          const status = report.status === 'in_progress' ? 'in_progress' : 'reported';
          return `
          <div class="lost-found-card ${urgency === 'critical' ? 'lost' : ''}">
            <img class="lost-found-image" src="${safeUrl(report.image)}" alt="${escapeHtml(report.animalType)}" loading="lazy">
            <div class="lost-found-body">
              <div style="display: flex; gap: 8px; margin-bottom: 8px;">
                <span class="card-badge badge-${urgency === 'critical' ? 'urgent' : urgency === 'high' ? 'lost' : 'new'}">
                  ${urgency.toUpperCase()} URGENCY
                </span>
                <span class="card-badge badge-${status === 'in_progress' ? 'verified' : 'new'}">
                  ${status === 'in_progress' ? '🔄 In Progress' : '📋 Reported'}
                </span>
              </div>
              <h3 style="font-family: var(--font-heading); font-size: 18px;">${escapeHtml(report.animalType)}</h3>
              <p style="font-size: 14px; color: var(--text-secondary); margin: 8px 0; line-height: 1.5;">${escapeHtml(report.description)}</p>
              <div style="font-size: 13px; color: var(--text-muted); display: flex; flex-direction: column; gap: 4px;">
                <span><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(report.location)}</span>
                <span><i class="fas fa-map" aria-hidden="true"></i> ${escapeHtml(report.area)}</span>
                <span><i class="fas fa-calendar" aria-hidden="true"></i> ${escapeHtml(report.date)}</span>
                <span><i class="fas fa-user" aria-hidden="true"></i> Reported by: ${escapeHtml(report.reportedBy)}</span>
              </div>
            </div>
          </div>
        `;
        }).join('')}
      </div>
    </div>
  `;
}

export function initStrayEvents() {
  const reportBtn = document.getElementById('report-stray-btn');
  if (reportBtn) {
    reportBtn.addEventListener('click', () => {
      const modal = showModal('Report Stray Animal', `
        <form id="stray-report-form">
          <div class="form-group">
            <label class="form-label" for="stray-type">Animal Type</label>
            <select class="form-input" id="stray-type">
              <option>Dog</option><option>Cat</option><option>Cow</option><option>Other</option>
            </select>
          </div>
          <div class="form-group">
            <label class="form-label" for="stray-location">Location</label>
            <input type="text" class="form-input" id="stray-location" placeholder="Area/street name" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="stray-area">Area/Locality</label>
            <input type="text" class="form-input" id="stray-area" placeholder="Specific area or landmark" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="stray-desc">Description</label>
            <textarea class="form-input" id="stray-desc" required placeholder="Describe the situation, number of animals, condition..."></textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="stray-urgency">Urgency</label>
            <select class="form-input" id="stray-urgency">
              <option value="low">Low - General sighting</option>
              <option value="medium">Medium - Needs attention</option>
              <option value="high">High - Aggressive/Dangerous</option>
              <option value="critical">Critical - Injured/Emergency</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i class="fas fa-paper-plane" aria-hidden="true"></i> Submit Report
          </button>
        </form>
      `);

      document.getElementById('stray-report-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const user = db.getCurrentUser();
        db.addStrayReport({
          animalType: document.getElementById('stray-type').value,
          location: document.getElementById('stray-location').value,
          area: document.getElementById('stray-area').value,
          description: document.getElementById('stray-desc').value,
          urgency: document.getElementById('stray-urgency').value,
          reportedBy: user?.name || 'Anonymous',
          userId: user?.id || null,
          image: 'https://images.unsplash.com/photo-1558618666-fcd25c85f82e?w=400&h=300&fit=crop',
        });
        modal.close();
        showToast('Stray report submitted! Thank you for helping. 🐾', 'success');
        navigate('/stray-reports');
      });
    });
  }
}

// ==========================================
// FOOD SUPPLIERS
// ==========================================

export function renderFoodSuppliers() {
  const suppliers = db.getFoodSuppliers();

  return `
    <div class="page-header">
      <h1>Fresh Food Suppliers</h1>
      <p>Home-cooked meals, raw food diets, and natural treats — from people who prepare with love, right at home.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div class="grid-3">
        ${suppliers.map(supplier => `
          <div class="place-card">
            <img class="place-image" src="${safeUrl(supplier.image)}" alt="${escapeHtml(supplier.name)}" loading="lazy">
            <div class="place-body">
              <span class="card-badge ${supplier.type === 'Home Cook' ? 'badge-new' : 'badge-verified'}">
                ${supplier.type === 'Home Cook' ? '🏠 Home Cook' : '🏢 Company'}
              </span>
              <div class="place-name">${escapeHtml(supplier.name)}</div>
              <div class="place-location"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(supplier.city)}</div>
              ${renderStars(supplier.rating)}
              <span style="font-size: 12px; color: var(--text-muted);">(${num(supplier.reviews)} reviews)</span>
              <p style="font-size: 13px; color: var(--text-secondary); margin-top: 8px; line-height: 1.5;">${escapeHtml(supplier.description)}</p>
              <div class="place-footer">
                <div class="place-price" style="font-size: 16px;">${escapeHtml(supplier.priceRange)}</div>
                <div style="display: flex; gap: 8px; align-items: center;">
                  ${supplier.delivery ? '<span style="font-size: 12px; color: #22C55E;"><i class="fas fa-truck" aria-hidden="true"></i> Delivery</span>' : ''}
                  <a class="btn btn-primary btn-sm" href="tel:${safePhone(supplier.phone)}">
                    <i class="fas fa-phone" aria-hidden="true"></i> Order
                  </a>
                </div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// ==========================================
// PET CREMATION
// ==========================================

export function renderCremation() {
  const services = db.getCremation();

  return `
    <div class="page-header">
      <h1>Pet Cremation &amp; Memorial</h1>
      <p>Dignified farewell services for your beloved companion. We help you say goodbye with love and respect.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div class="grid-2">
        ${services.map(service => `
          <div style="background: var(--bg-card); border: 1px solid var(--border-color); border-radius: var(--radius-lg); overflow: hidden;">
            <img src="${safeUrl(service.image)}" alt="${escapeHtml(service.name)}" style="width: 100%; height: 200px; object-fit: cover; filter: grayscale(30%);" loading="lazy">
            <div style="padding: var(--space-xl);">
              <h3 style="font-family: var(--font-heading); font-size: 22px; font-weight: 700; margin-bottom: 4px;">${escapeHtml(service.name)}</h3>
              <div style="font-size: 13px; color: var(--text-muted); margin-bottom: 12px;"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(service.city)}</div>
              ${renderStars(service.rating)}
              <p style="font-size: 14px; color: var(--text-secondary); margin: 12px 0; line-height: 1.6;">${escapeHtml(service.description)}</p>
              <div style="display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0;">
                ${safeArray(service.services).map(s => `<span class="place-feature">${escapeHtml(s)}</span>`).join('')}
              </div>
              <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 16px; border-top: 1px solid var(--border-color);">
                <div style="font-family: var(--font-heading); font-size: 18px; font-weight: 700; color: var(--primary);">${escapeHtml(service.priceRange)}</div>
                <a class="btn btn-outline btn-sm" href="tel:${safePhone(service.phone)}">
                  <i class="fas fa-phone" aria-hidden="true"></i> Contact
                </a>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}
