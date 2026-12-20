// ==========================================
// PAWCARE - Pet-friendly places page
// ==========================================
import { renderStars } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, jsArg, safeUrl, num, safeArray, encodeParam } from '../lib/escape.js';

export function renderPlaces(params = {}) {
  const places = db.getPlaces();
  const type = params.type || 'All';
  const types = ['All', ...new Set(places.map(p => p.type).filter(Boolean))];
  const filtered = type === 'All' ? places : places.filter(p => p.type === type);

  return `
    <div class="page-header">
      <h1>Pet-Friendly Places</h1>
      <p>Discover dog-friendly restaurants, resorts, cafés, and exciting pet festivals near you.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div class="tabs">
        ${types.map(t => `
          <button type="button" class="tab ${t === type ? 'active' : ''}" onclick="window.location.hash='/places?type=${encodeParam(t)}'">${t === 'All' ? 'All Places' : `${escapeHtml(t)}s`}</button>
        `).join('')}
      </div>

      <div class="grid-3">
        ${filtered.map(place => `
          <div class="place-card">
            <img class="place-image" src="${safeUrl(place.image)}" alt="${escapeHtml(place.name)}" loading="lazy">
            <div class="place-body">
              <span class="card-badge badge-${place.type === 'Event' ? 'new' : 'verified'}">${escapeHtml(place.type)}</span>
              <div class="place-name">${escapeHtml(place.name)}</div>
              <div class="place-location"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(place.area)}, ${escapeHtml(place.city)}</div>
              ${renderStars(place.rating)}
              <span style="font-size: 12px; color: var(--text-muted);">(${num(place.reviews)} reviews)</span>
              <p style="font-size: 13px; color: var(--text-secondary); margin-top: 8px; line-height: 1.5;">${escapeHtml(place.description)}</p>
              <div class="place-features">
                ${safeArray(place.features).map(f => `<span class="place-feature">${escapeHtml(f)}</span>`).join('')}
              </div>
              <div class="place-footer">
                <div class="place-price" style="font-size: 16px;">${escapeHtml(place.priceRange)}</div>
                <div style="display: flex; gap: 6px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="window.openGoogleReviewsModal(${jsArg(place.id)}, ${jsArg(place.name)}, ${num(place.rating, 4.8)}, ${num(place.reviews, 50)})" title="Google Reviews" style="padding: 6px 10px;">
                    <i class="fab fa-google" style="color: #EA4335;" aria-hidden="true"></i> Reviews
                  </button>
                  <button type="button" class="btn btn-outline btn-sm" onclick="window.openGoogleMapModal(${jsArg(place.name)}, ${jsArg(`${place.area}, ${place.city}`)})" style="padding: 6px 10px;">
                    <i class="fas fa-directions" style="color: #4285F4;" aria-hidden="true"></i> Map
                  </button>
                </div>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}
