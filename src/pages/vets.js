// ==========================================
// PAWCARE - Veterinary directory page
// ==========================================
import { navigate } from '../router.js';
import { renderStars, showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, jsArg, safeUrl, safePhone, rupees, num, safeArray } from '../lib/escape.js';

export function renderVets(params = {}) {
  const doctors = db.getDoctors();
  const hospitals = db.getHospitals();
  const tab = params.tab === 'hospitals' ? 'hospitals' : 'doctors';

  return `
    <div class="page-header">
      <h1>Veterinary Services</h1>
      <p>Find the best vets and hospitals for your pet. Book appointments, read reviews, and access 24/7 care.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div class="tabs">
        <button type="button" class="tab ${tab === 'doctors' ? 'active' : ''}" onclick="window.location.hash='/vets?tab=doctors'">
          <i class="fas fa-user-doctor" aria-hidden="true"></i> Doctors
        </button>
        <button type="button" class="tab ${tab === 'hospitals' ? 'active' : ''}" onclick="window.location.hash='/vets?tab=hospitals'">
          <i class="fas fa-hospital" aria-hidden="true"></i> Hospitals
        </button>
      </div>

      <div class="search-bar">
        <div class="search-input-wrap">
          <i class="fas fa-search" aria-hidden="true"></i>
          <label class="sr-only" for="vet-search">Search ${tab === 'doctors' ? 'doctors' : 'hospitals'}</label>
          <input type="text" class="search-input" id="vet-search" placeholder="Search ${tab === 'doctors' ? 'doctors' : 'hospitals'}...">
        </div>
      </div>

      ${tab === 'doctors' ? `
        <div style="display: flex; flex-direction: column; gap: var(--space-lg);" id="doctors-list">
          ${doctors.map(doc => `
            <div class="doctor-card">
              <img class="doctor-avatar" src="${safeUrl(doc.image)}" alt="${escapeHtml(doc.name)}" loading="lazy">
              <div class="doctor-info" style="flex: 1;">
                <h3>${escapeHtml(doc.name)}</h3>
                <div class="doctor-specialty">${escapeHtml(doc.specialty)}</div>
                <div class="doctor-details">
                  <span><i class="fas fa-hospital" aria-hidden="true"></i> ${escapeHtml(doc.hospital)}</span>
                  <span><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(doc.city)}</span>
                  <span><i class="fas fa-clock" aria-hidden="true"></i> ${escapeHtml(doc.experience)}</span>
                </div>
                ${renderStars(doc.rating)}
                <span style="font-size: 12px; color: var(--text-muted);">(${num(doc.reviews)} reviews)</span>

                <div style="display: flex; gap: 8px; margin: 8px 0; flex-wrap: wrap;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="window.openGoogleReviewsModal(${jsArg(doc.id)}, ${jsArg(doc.name)}, ${num(doc.rating, 4.9)}, ${num(doc.reviews, 24)})" style="padding: 4px 8px; font-size: 11px; border: 1px solid rgba(66,133,244,0.3); background: rgba(66,133,244,0.08); color: #60A5FA;">
                    <i class="fab fa-google" aria-hidden="true"></i> Google Reviews (${num(doc.reviews, 24)})
                  </button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="window.openGoogleMapModal(${jsArg(doc.name)}, ${jsArg(`${doc.hospital}, ${doc.city}`)})" style="padding: 4px 8px; font-size: 11px; border: 1px solid var(--border-color); background: var(--bg-surface);">
                    <i class="fas fa-map-location-dot" style="color: #34A853;" aria-hidden="true"></i> Map Location
                  </button>
                </div>

                <div class="doctor-tags">
                  ${safeArray(doc.tags).map(tag => `<span class="doctor-tag">${escapeHtml(tag)}</span>`).join('')}
                  ${doc.available24x7 ? '<span class="doctor-tag available">24/7 Available</span>' : ''}
                  ${doc.videoCall ? '<span class="doctor-tag" style="background: rgba(99,102,241,0.1); color: #6366F1; border-color: rgba(99,102,241,0.2);"><i class="fas fa-video" aria-hidden="true"></i> Video Call</span>' : ''}
                </div>
              </div>
              <div style="text-align: right; display: flex; flex-direction: column; gap: 8px; align-items: flex-end;">
                <div style="font-family: var(--font-heading); font-size: 22px; font-weight: 700; color: var(--primary);">${rupees(doc.fee)}</div>
                <div style="font-size: 12px; color: var(--text-muted);">Consultation fee</div>
                <button type="button" class="btn btn-primary btn-sm book-doctor-btn" data-id="${escapeHtml(doc.id)}">
                  <i class="fas fa-calendar-check" aria-hidden="true"></i> Book Now
                </button>
                <a class="btn btn-outline btn-sm" href="tel:${safePhone(doc.phone)}">
                  <i class="fas fa-phone" aria-hidden="true"></i> Call
                </a>
              </div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="grid-2" id="hospitals-list">
          ${hospitals.map(hosp => `
            <div class="place-card">
              <img class="place-image" src="${safeUrl(hosp.image)}" alt="${escapeHtml(hosp.name)}" loading="lazy">
              <div class="place-body">
                <div class="place-name">${escapeHtml(hosp.name)}</div>
                <div class="place-location"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(hosp.area)}, ${escapeHtml(hosp.city)}</div>
                ${renderStars(hosp.rating)}
                <span style="font-size: 12px; color: var(--text-muted);">(${num(hosp.reviews)} reviews)</span>

                <div style="display: flex; gap: 8px; margin: 8px 0; flex-wrap: wrap;">
                  <button type="button" class="btn btn-outline btn-xs" onclick="window.openGoogleReviewsModal(${jsArg(hosp.id)}, ${jsArg(hosp.name)}, ${num(hosp.rating, 4.8)}, ${num(hosp.reviews, 45)})" style="padding: 4px 8px; font-size: 11px; border: 1px solid rgba(66,133,244,0.3); background: rgba(66,133,244,0.08); color: #60A5FA;">
                    <i class="fab fa-google" aria-hidden="true"></i> Google Reviews (${num(hosp.reviews, 45)})
                  </button>
                  <button type="button" class="btn btn-outline btn-xs" onclick="window.openGoogleMapModal(${jsArg(hosp.name)}, ${jsArg(`${hosp.area}, ${hosp.city}`)})" style="padding: 4px 8px; font-size: 11px; border: 1px solid var(--border-color); background: var(--bg-surface);">
                    <i class="fas fa-map-location-dot" style="color: #34A853;" aria-hidden="true"></i> Map
                  </button>
                </div>

                <div class="place-features">
                  ${safeArray(hosp.features).map(f => `<span class="place-feature">${escapeHtml(f)}</span>`).join('')}
                </div>
                <div class="place-footer">
                  <div class="place-price">${escapeHtml(hosp.priceRange)}</div>
                  <div style="display: flex; gap: 8px;">
                    <button type="button" class="btn btn-primary btn-sm book-hospital-btn" data-id="${escapeHtml(hosp.id)}">
                      <i class="fas fa-calendar-check" aria-hidden="true"></i> Book
                    </button>
                    <a class="btn btn-outline btn-sm" href="tel:${safePhone(hosp.phone)}" aria-label="Call ${escapeHtml(hosp.name)}">
                      <i class="fas fa-phone" aria-hidden="true"></i>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `}
    </div>
  `;
}

export function initVetsEvents() {
  // Book doctor buttons
  document.querySelectorAll('.book-doctor-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { showToast('Please login to book', 'error'); navigate('/login'); return; }

      const docId = btn.dataset.id;
      const doc = db.getDoctors().find(d => d.id === docId);
      if (!doc) return;

      const modal = showModal('Book Appointment', `
        <form id="book-doctor-form">
          <div style="display: flex; gap: 12px; align-items: center; margin-bottom: 20px; padding: 16px; background: var(--bg-surface); border-radius: var(--radius-md);">
            <img src="${safeUrl(doc.image)}" alt="" style="width: 56px; height: 56px; border-radius: 12px; object-fit: cover;">
            <div>
              <div style="font-weight: 700;">${escapeHtml(doc.name)}</div>
              <div style="font-size: 13px; color: var(--secondary);">${escapeHtml(doc.specialty)}</div>
              <div style="font-size: 13px; color: var(--text-muted);">${escapeHtml(doc.hospital)}</div>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="book-pet-name">Pet Name</label>
            <input type="text" class="form-input" id="book-pet-name" placeholder="Enter your pet's name" required>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="book-date">Date</label>
              <input type="date" class="form-input" id="book-date" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="book-time">Time</label>
              <select class="form-input" id="book-time">
                <option>10:00 AM</option>
                <option>11:00 AM</option>
                <option>12:00 PM</option>
                <option>02:00 PM</option>
                <option>03:00 PM</option>
                <option>04:00 PM</option>
                <option>05:00 PM</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="book-reason">Reason for Visit</label>
            <textarea class="form-input" id="book-reason" placeholder="Brief description of the issue" style="min-height: 80px;"></textarea>
          </div>
          <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px;">
            <div style="font-size: 18px; font-weight: 700; color: var(--primary);">Fee: ${rupees(doc.fee)}</div>
            <button type="submit" class="btn btn-primary">
              <i class="fas fa-check" aria-hidden="true"></i> Confirm Booking
            </button>
          </div>
        </form>
      `);

      document.getElementById('book-doctor-form').addEventListener('submit', (e) => {
        e.preventDefault();
        db.addBooking({
          type: 'doctor',
          doctorId: doc.id,
          doctorName: doc.name,
          hospital: doc.hospital,
          petName: document.getElementById('book-pet-name').value,
          date: document.getElementById('book-date').value,
          time: document.getElementById('book-time').value,
          reason: document.getElementById('book-reason').value,
          fee: num(doc.fee),
          userId: user.id,
        });
        modal.close();
        showToast('Appointment booked successfully! 🎉', 'success');
      });
    });
  });

  // Book hospital
  document.querySelectorAll('.book-hospital-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { showToast('Please login to book', 'error'); navigate('/login'); return; }

      const hospId = btn.dataset.id;
      const hosp = db.getHospitals().find(h => h.id === hospId);
      if (!hosp) return;

      const modal = showModal('Book Hospital Visit', `
        <form id="book-hospital-form">
          <div style="margin-bottom: 20px; padding: 16px; background: var(--bg-surface); border-radius: var(--radius-md);">
            <div style="font-weight: 700; font-size: 16px;">${escapeHtml(hosp.name)}</div>
            <div style="font-size: 13px; color: var(--text-muted);">${escapeHtml(hosp.area)}, ${escapeHtml(hosp.city)}</div>
          </div>
          <div class="form-group">
            <label class="form-label" for="book-hosp-pet-name">Pet Name</label>
            <input type="text" class="form-input" id="book-hosp-pet-name" required>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="book-hosp-date">Date</label>
              <input type="date" class="form-input" id="book-hosp-date" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="book-hosp-time">Time</label>
              <select class="form-input" id="book-hosp-time">
                <option>Morning (9-12)</option>
                <option>Afternoon (12-4)</option>
                <option>Evening (4-8)</option>
              </select>
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="book-hosp-service">Service Needed</label>
            <select class="form-input" id="book-hosp-service">
              <option>General Checkup</option>
              <option>Vaccination</option>
              <option>Surgery Consultation</option>
              <option>Emergency</option>
              <option>Dental</option>
              <option>Grooming</option>
            </select>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
            <i class="fas fa-check" aria-hidden="true"></i> Book Appointment
          </button>
        </form>
      `);

      document.getElementById('book-hospital-form').addEventListener('submit', (e) => {
        e.preventDefault();
        db.addBooking({
          type: 'hospital',
          hospitalId: hosp.id,
          hospital: hosp.name,
          petName: document.getElementById('book-hosp-pet-name').value,
          date: document.getElementById('book-hosp-date').value,
          time: document.getElementById('book-hosp-time').value,
          reason: document.getElementById('book-hosp-service').value,
          userId: user.id,
        });
        modal.close();
        showToast('Hospital appointment booked! 🏥', 'success');
      });
    });
  });

  // Search
  const searchInput = document.getElementById('vet-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase();
      document.querySelectorAll('.doctor-card, .place-card').forEach(card => {
        const text = card.textContent.toLowerCase();
        card.style.display = text.includes(query) ? '' : 'none';
      });
    });
  }
}
