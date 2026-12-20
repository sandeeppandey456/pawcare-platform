// ==========================================
// PAWCARE - Lost & found page
// ==========================================
import { navigate } from '../router.js';
import { showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, safeUrl, safePhone } from '../lib/escape.js';

export function renderLostFound(params = {}) {
  const reports = db.getLostFound();
  const filter = ['lost', 'found'].includes(params.filter) ? params.filter : 'all';
  const filtered = filter === 'all' ? reports : reports.filter(r => r.type === filter);

  return `
    <div class="page-header">
      <h1>Lost &amp; Found Pets</h1>
      <p>Lost your pet? Found one? Post here with photos and location to help reunite pets with their families.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-xl); flex-wrap: wrap; gap: 12px;">
        <div class="tabs" style="margin-bottom: 0;">
          <button type="button" class="tab ${filter === 'all' ? 'active' : ''}" onclick="window.location.hash='/lost-found?filter=all'">All</button>
          <button type="button" class="tab ${filter === 'lost' ? 'active' : ''}" onclick="window.location.hash='/lost-found?filter=lost'">🔴 Lost</button>
          <button type="button" class="tab ${filter === 'found' ? 'active' : ''}" onclick="window.location.hash='/lost-found?filter=found'">🟢 Found</button>
        </div>
        <button type="button" class="btn btn-primary" id="report-pet-btn">
          <i class="fas fa-plus" aria-hidden="true"></i> Report Lost/Found
        </button>
      </div>

      <div class="grid-3">
        ${filtered.map(report => {
          const phone = safePhone(report.contactPhone);
          const waNumber = phone.length === 10 ? `91${phone}` : phone;
          return `
          <div class="lost-found-card ${report.type === 'found' ? 'found' : 'lost'}">
            <img class="lost-found-image" src="${safeUrl(report.image)}" alt="${escapeHtml(report.petType)}" loading="lazy">
            <div class="lost-found-body">
              <span class="lost-found-type ${report.type === 'lost' ? 'badge-urgent' : 'badge-found'}">
                ${report.type === 'lost' ? '🔴 LOST' : '🟢 FOUND'}
              </span>
              <h3 style="font-family: var(--font-heading); font-size: 18px; font-weight: 700;">
                ${escapeHtml(report.type === 'lost' ? report.name : report.petType)} ${report.breed ? `(${escapeHtml(report.breed)})` : ''}
              </h3>
              <p style="font-size: 14px; color: var(--text-secondary); margin: 8px 0; line-height: 1.5;">${escapeHtml(report.description)}</p>
              <div style="font-size: 13px; color: var(--text-muted); display: flex; flex-direction: column; gap: 4px; margin-top: 12px;">
                <span><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(report.location)}</span>
                <span><i class="fas fa-calendar" aria-hidden="true"></i> ${escapeHtml(report.date)}</span>
                <span><i class="fas fa-user" aria-hidden="true"></i> ${escapeHtml(report.contactName)}</span>
              </div>
              <div style="display: flex; gap: 8px; margin-top: 12px;">
                <a class="btn btn-primary btn-sm" style="flex: 1;" href="tel:${phone}">
                  <i class="fas fa-phone" aria-hidden="true"></i> Contact
                </a>
                <a class="btn btn-outline btn-sm" style="flex: 1;" href="https://wa.me/${waNumber}" target="_blank" rel="noopener noreferrer">
                  <i class="fab fa-whatsapp" aria-hidden="true"></i> WhatsApp
                </a>
              </div>
            </div>
          </div>
        `;
        }).join('')}
      </div>
    </div>
  `;
}

export function initLostFoundEvents() {
  const reportBtn = document.getElementById('report-pet-btn');
  if (reportBtn) {
    reportBtn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { showToast('Please login to report', 'error'); navigate('/login'); return; }

      const modal = showModal('Report Lost/Found Pet', `
        <form id="report-pet-form">
          <div class="form-group">
            <label class="form-label" for="report-type">Report Type</label>
            <select class="form-input" id="report-type">
              <option value="lost">Lost Pet</option>
              <option value="found">Found Pet</option>
            </select>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="report-animal">Animal Type</label>
              <select class="form-input" id="report-animal">
                <option>Dog</option><option>Cat</option><option>Bird</option><option>Other</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="report-breed">Breed (if known)</label>
              <input type="text" class="form-input" id="report-breed" placeholder="e.g., Golden Retriever">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="report-name">Pet Name (if known)</label>
            <input type="text" class="form-input" id="report-name" placeholder="Pet's name">
          </div>
          <div class="form-group">
            <label class="form-label" for="report-location">Location</label>
            <input type="text" class="form-input" id="report-location" placeholder="Where was the pet last seen/found?" required>
          </div>
          <div class="form-group">
            <label class="form-label" for="report-desc">Description</label>
            <textarea class="form-input" id="report-desc" required placeholder="Color, size, collar, any identifying marks..."></textarea>
          </div>
          <div class="form-group">
            <label class="form-label" for="report-phone">Your Contact Number</label>
            <input type="tel" class="form-input" id="report-phone" value="${escapeHtml(user.phone || '')}" required>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i class="fas fa-paper-plane" aria-hidden="true"></i> Submit Report
          </button>
        </form>
      `);

      document.getElementById('report-pet-form').addEventListener('submit', (e) => {
        e.preventDefault();
        db.addLostFound({
          type: document.getElementById('report-type').value,
          petType: document.getElementById('report-animal').value,
          breed: document.getElementById('report-breed').value,
          name: document.getElementById('report-name').value || 'Unknown',
          location: document.getElementById('report-location').value,
          description: document.getElementById('report-desc').value,
          contactName: user.name,
          contactPhone: document.getElementById('report-phone').value,
          image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=300&fit=crop',
          userId: user.id,
        });
        modal.close();
        showToast('Report submitted successfully! 🐾', 'success');
        navigate('/lost-found');
      });
    });
  }
}
