// ==========================================
// PAWCARE - Pet adoption page
// ==========================================
import { navigate } from '../router.js';
import { showToast, showModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml, safeUrl, safePhone, rupees, num, encodeParam } from '../lib/escape.js';

export function renderAdoption(params = {}) {
  const pets = db.getAdoption();
  const type = params.type || 'All';
  const types = ['All', ...new Set(pets.map(p => p.type).filter(Boolean))];

  const filtered = type === 'All' ? pets : pets.filter(p => p.type === type);

  return `
    <div class="page-header">
      <h1>Pet Adoption &amp; Selling</h1>
      <p>Find your new best friend. Dogs, cats, rabbits, birds — all domestic animals looking for loving homes.</p>
    </div>

    <div style="max-width: 1280px; margin: 0 auto; padding: 0 var(--space-xl) var(--space-3xl);">
      <div class="tabs">
        ${types.map(t => `
          <button type="button" class="tab ${t === type ? 'active' : ''}" onclick="window.location.hash='/adoption?type=${encodeParam(t)}'">${escapeHtml(t)}</button>
        `).join('')}
      </div>

      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-xl);">
        <p style="color: var(--text-muted); font-size: 14px;">${filtered.length} pets available</p>
        <button type="button" class="btn btn-primary" id="list-pet-btn">
          <i class="fas fa-plus" aria-hidden="true"></i> List a Pet
        </button>
      </div>

      <div class="grid-4">
        ${filtered.map(pet => `
          <div class="pet-card">
            <div class="pet-image-wrap">
              <img src="${safeUrl(pet.image)}" alt="${escapeHtml(pet.name)}" loading="lazy">
              <span class="pet-status badge-available">${num(pet.fee) === 0 ? 'Free Adoption' : rupees(pet.fee)}</span>
            </div>
            <div class="pet-body">
              <div class="pet-name">${escapeHtml(pet.name)}</div>
              <div class="pet-breed">${escapeHtml(pet.breed)}</div>
              <div class="pet-details">
                <span class="pet-detail"><i class="fas fa-birthday-cake" aria-hidden="true"></i> ${escapeHtml(pet.age)}</span>
                <span class="pet-detail"><i class="fas fa-venus-mars" aria-hidden="true"></i> ${escapeHtml(pet.gender)}</span>
                <span class="pet-detail"><i class="fas fa-ruler" aria-hidden="true"></i> ${escapeHtml(pet.size)}</span>
              </div>
              <div class="pet-details">
                <span class="pet-detail"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(pet.city)}</span>
                <span class="pet-detail">${pet.vaccinated ? '✅ Vaccinated' : '❌ Not Vaccinated'}</span>
              </div>
              <p style="font-size: 13px; color: var(--text-secondary); margin-top: 8px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden;">${escapeHtml(pet.description)}</p>
              <div style="display: flex; gap: 8px; margin-top: 12px;">
                <button type="button" class="btn btn-primary btn-sm adopt-btn" data-id="${escapeHtml(pet.id)}" style="flex: 1;">
                  <i class="fas fa-heart" aria-hidden="true"></i> ${num(pet.fee) === 0 ? 'Adopt' : 'Contact'}
                </button>
                <a class="btn btn-outline btn-sm" href="tel:${safePhone(pet.contactPhone)}" aria-label="Call ${escapeHtml(pet.contactName || 'contact')}">
                  <i class="fas fa-phone" aria-hidden="true"></i>
                </a>
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export function initAdoptionEvents() {
  document.querySelectorAll('.adopt-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { showToast('Please login to adopt', 'error'); navigate('/login'); return; }

      const pet = db.getAdoption().find(p => p.id === btn.dataset.id);
      if (!pet) return;

      const phone = safePhone(pet.contactPhone);
      const waNumber = phone.length === 10 ? `91${phone}` : phone;

      showModal(`Adopt ${pet.name}`, `
        <div style="text-align: center; margin-bottom: 20px;">
          <img src="${safeUrl(pet.image)}" alt="${escapeHtml(pet.name)}" style="width: 200px; height: 200px; object-fit: cover; border-radius: 16px; margin: 0 auto;">
          <h3 style="margin-top: 12px; font-family: var(--font-heading);">${escapeHtml(pet.name)}</h3>
          <p style="color: var(--secondary);">${escapeHtml(pet.breed)} · ${escapeHtml(pet.age)} · ${escapeHtml(pet.gender)}</p>
        </div>
        <div style="background: var(--bg-surface); border-radius: var(--radius-md); padding: 16px; margin-bottom: 16px;">
          <p style="font-size: 14px; color: var(--text-secondary); line-height: 1.6;">${escapeHtml(pet.description)}</p>
        </div>
        <div style="display: flex; gap: 12px; font-size: 14px; color: var(--text-muted); margin-bottom: 16px; flex-wrap: wrap;">
          <span><i class="fas fa-user" aria-hidden="true"></i> ${escapeHtml(pet.contactName)}</span>
          <span><i class="fas fa-phone" aria-hidden="true"></i> ${escapeHtml(pet.contactPhone)}</span>
        </div>
        <div style="display: flex; gap: 12px;">
          <a class="btn btn-primary" style="flex: 1;" href="tel:${phone}">
            <i class="fas fa-phone" aria-hidden="true"></i> Call ${escapeHtml(pet.contactName)}
          </a>
          <a class="btn btn-secondary" style="flex: 1;" href="https://wa.me/${waNumber}" target="_blank" rel="noopener noreferrer">
            <i class="fab fa-whatsapp" aria-hidden="true"></i> WhatsApp
          </a>
        </div>
      `);
    });
  });

  // List pet button
  const listBtn = document.getElementById('list-pet-btn');
  if (listBtn) {
    listBtn.addEventListener('click', () => {
      const user = db.getCurrentUser();
      if (!user) { showToast('Please login to list a pet', 'error'); navigate('/login'); return; }

      const modal = showModal('List a Pet for Adoption', `
        <form id="list-pet-form">
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pet-name">Pet Name</label>
              <input type="text" class="form-input" id="pet-name" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="pet-type">Animal Type</label>
              <select class="form-input" id="pet-type">
                <option>Dog</option><option>Cat</option><option>Rabbit</option><option>Bird</option><option>Other</option>
              </select>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pet-breed">Breed</label>
              <input type="text" class="form-input" id="pet-breed" required>
            </div>
            <div class="form-group">
              <label class="form-label" for="pet-age">Age</label>
              <input type="text" class="form-input" id="pet-age" placeholder="e.g., 2 years" required>
            </div>
          </div>
          <div class="form-row">
            <div class="form-group">
              <label class="form-label" for="pet-gender">Gender</label>
              <select class="form-input" id="pet-gender"><option>Male</option><option>Female</option></select>
            </div>
            <div class="form-group">
              <label class="form-label" for="pet-fee">Price (₹0 for free adoption)</label>
              <input type="number" class="form-input" id="pet-fee" value="0" min="0">
            </div>
          </div>
          <div class="form-group">
            <label class="form-label" for="pet-desc">Description</label>
            <textarea class="form-input" id="pet-desc" required placeholder="Describe your pet's personality, habits, etc."></textarea>
          </div>
          <button type="submit" class="btn btn-primary" style="width: 100%;">
            <i class="fas fa-plus" aria-hidden="true"></i> List Pet
          </button>
        </form>
      `);

      document.getElementById('list-pet-form').addEventListener('submit', (e) => {
        e.preventDefault();
        db.addAdoptionListing({
          name: document.getElementById('pet-name').value,
          type: document.getElementById('pet-type').value,
          breed: document.getElementById('pet-breed').value,
          age: document.getElementById('pet-age').value,
          gender: document.getElementById('pet-gender').value,
          fee: Math.max(0, parseInt(document.getElementById('pet-fee').value, 10) || 0),
          description: document.getElementById('pet-desc').value,
          city: user.city || 'Bangalore',
          contactName: user.name,
          contactPhone: user.phone || '',
          image: 'https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=400&h=400&fit=crop',
          vaccinated: false, neutered: false, size: 'Medium', listedBy: 'Owner',
        });
        modal.close();
        showToast('Pet listed successfully! 🐾', 'success');
        navigate('/adoption');
      });
    });
  }
}
