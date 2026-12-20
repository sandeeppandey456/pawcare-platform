// ==========================================
// PAWCARE - Pet boarding page
// ==========================================
import { navigate } from '../router.js';
import { renderStars, showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, jsArg, safeUrl, rupees, num, safeArray } from '../lib/escape.js';

export function renderBoarding() {
  const facilities = db.getBoarding();

  return `
    <div class="page-header">
      <h1>Day Boarding &amp; Pet Sitting</h1>
      <p>From premium resorts to home-stays by pet-loving college students and IT professionals. Your pet deserves the best!</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div class="tabs">
        <button type="button" class="tab active" data-filter="all">All</button>
        <button type="button" class="tab" data-filter="big">🏢 Premium Facilities</button>
        <button type="button" class="tab" data-filter="individual">🏠 Home Stays</button>
      </div>

      <div class="grid-2" id="boarding-grid">
        ${facilities.map(place => `
          <div class="place-card" data-type="${escapeHtml(place.ownerType)}">
            <img class="place-image" src="${safeUrl(place.image)}" alt="${escapeHtml(place.name)}" loading="lazy">
            <div class="place-body">
              <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px;">
                <span class="card-badge ${place.ownerType === 'big' ? 'badge-verified' : 'badge-new'}">
                  ${place.ownerType === 'big' ? '🏢 Premium' : '🏠 Home Stay'}
                </span>
              </div>
              <div class="place-name">${escapeHtml(place.name)}</div>
              <div class="place-location"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(place.area)}, ${escapeHtml(place.city)}</div>
              ${renderStars(place.rating)}
              <span style="font-size: 12px; color: var(--text-muted);">(${num(place.reviews)} reviews)</span>
              <p style="font-size: 13px; color: var(--text-secondary); margin-top: 8px; line-height: 1.5;">${escapeHtml(place.description)}</p>
              <div class="place-features">
                ${safeArray(place.features).map(f => `<span class="place-feature">${escapeHtml(f)}</span>`).join('')}
              </div>
              <div class="place-footer">
                <div class="place-price">${rupees(place.pricePerDay)} <span>/day</span></div>
                <div style="display: flex; gap: 6px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="window.openGoogleReviewsModal(${jsArg(place.id)}, ${jsArg(place.name)}, ${num(place.rating, 4.9)}, ${num(place.reviews, 40)})" title="Google Reviews" style="padding: 6px 10px;">
                    <i class="fab fa-google" style="color: #EA4335;" aria-hidden="true"></i> Reviews
                  </button>
                  <button type="button" class="btn btn-outline btn-sm" onclick="window.openGoogleMapModal(${jsArg(place.name)}, ${jsArg(`${place.area}, ${place.city}`)})" title="Google Map" style="padding: 6px 10px;">
                    <i class="fas fa-map-marker-alt" style="color: #4285F4;" aria-hidden="true"></i> Map
                  </button>
                  <button type="button" class="btn btn-primary btn-sm book-boarding-btn" data-id="${escapeHtml(place.id)}">
                    <i class="fas fa-calendar-check" aria-hidden="true"></i> Book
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

export function initBoardingEvents() {
  // Filter tabs
  const filterTabs = document.querySelectorAll('.tabs .tab[data-filter]');
  filterTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const type = tab.dataset.filter;
      document.querySelectorAll('.place-card').forEach(card => {
        card.style.display = (type === 'all' || card.dataset.type === type) ? '' : 'none';
      });
      filterTabs.forEach(t => t.classList.toggle('active', t === tab));
    });
  });

  // Book boarding
  document.querySelectorAll('.book-boarding-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { showToast('Please login to book', 'error'); navigate('/login'); return; }

      const place = db.getBoarding().find(b => b.id === btn.dataset.id);
      if (!place) return;

      const modal = showModal(`Book ${place.name}`, `
        <form id="book-boarding-form">
          <div style="padding: 16px; background: var(--bg-surface); border-radius: var(--radius-md); margin-bottom: 16px;">
            <div style="font-weight: 700;">${escapeHtml(place.name)}</div>
            <div style="font-size: 13px; color: var(--text-muted);">${escapeHtml(place.area)}, ${escapeHtml(place.city)}</div>
            <div style="font-size: 18px; font-weight: 700; color: var(--primary); margin-top: 4px;">${rupees(place.pricePerDay)}/day</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="board-pet-name">Pet Name</label>
            <input type="text" class="form-input" id="board-pet-name" required>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="board-checkin">Check-in Date</label>
              <input type="date" class="form-input" id="board-checkin" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="board-checkout">Check-out Date</label>
              <input type="date" class="form-input" id="board-checkout" required>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="board-notes">Special Requirements</label>
            <textarea class="form-input" id="board-notes" placeholder="Diet restrictions, medication, etc." style="min-height: 60px;"></textarea>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
            <i class="fas fa-check" aria-hidden="true"></i> Confirm Booking
          </button>
        </form>
      `);

      document.getElementById('book-boarding-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const checkIn = document.getElementById('board-checkin').value;
        const checkOut = document.getElementById('board-checkout').value;
        if (checkOut && checkIn && checkOut < checkIn) {
          showToast('Check-out date cannot be before check-in date', 'error');
          return;
        }
        db.addBooking({
          type: 'boarding',
          boardingId: place.id,
          boardingName: place.name,
          petName: document.getElementById('board-pet-name').value,
          checkIn,
          checkOut,
          reason: document.getElementById('board-notes').value,
          fee: num(place.pricePerDay),
          userId: user.id,
        });
        modal.close();
        showToast('Boarding booked successfully! 🏠', 'success');
      });
    });
  });
}
