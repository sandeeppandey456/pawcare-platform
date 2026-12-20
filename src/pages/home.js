// ==========================================
// PAWCARE - Home page
// ==========================================
import * as db from '../db.js';
import { escapeHtml, safeUrl, rupees, num } from '../lib/escape.js';

const SERVICES = [
  ['/vets', 'amber', 'fa-user-doctor', 'Find Vets & Hospitals', '24/7 vet access, video consultations, hospital bookings, and reviews from other pet parents.'],
  ['/shop', 'teal', 'fa-shopping-bag', 'Pet Accessories & Shop', 'From homemade to big brands — collars, toys, beds, grooming kits, and more on one platform.'],
  ['/adoption', 'rose', 'fa-heart', 'Adopt or Rehome', 'Find your perfect companion. Dogs, cats, rabbits, birds — all domestic animals looking for a loving home.'],
  ['/boarding', 'blue', 'fa-house-user', 'Day Boarding', 'Premium facilities to home stays by college students and IT pros. Safe and fun stays for your pet.'],
  ['/lost-found', 'purple', 'fa-search-location', 'Lost & Found', 'Lost your pet? Found one? Post with photos and location. Help reunite pets with their families.'],
  ['/health', 'green', 'fa-heartbeat', 'Pet Health Tracker', 'Track vaccinations, deworming, vet visits with full history. Get reminders for upcoming appointments.'],
  ['/places', 'orange', 'fa-map-marked-alt', 'Pet-Friendly Places', 'Discover dog-friendly restaurants, resorts, cafés, and pet festivals happening near you.'],
  ['/food-suppliers', 'pink', 'fa-utensils', 'Fresh Food Suppliers', 'Home-cooked meals and fresh food from local suppliers. Healthy, preservative-free nutrition.'],
  ['/stray-reports', 'cyan', 'fa-paw', 'Stray Animal Reports', 'Report stray or injured animals in your area. Help connect them with shelters and government care.'],
  ['/shop?category=Medicine', 'indigo', 'fa-pills', 'Pet Medicine', 'Order medicines from local stores with optional delivery. Flea treatments, supplements, and first aid.'],
  ['/cremation', 'sky', 'fa-dove', 'Pet Cremation', 'Dignified farewell services for your beloved companion. Private cremation and memorial options.'],
  ['/shop?category=Food', 'lime', 'fa-bone', 'Pet Food & Treats', 'Premium dry food, wet food, treats, and supplements. Organic and grain-free options available.']
];

export function renderHome() {
  return `
    <!-- Hero Section -->
    <section class="hero">
      <div class="hero-orb hero-orb-1"></div>
      <div class="hero-orb hero-orb-2"></div>
      <div class="hero-orb hero-orb-3"></div>

      <div class="hero-content">
        <div class="hero-text">
          <div class="hero-badge">
            <i class="fas fa-sparkles" aria-hidden="true"></i>
            India's #1 Pet Care Platform
          </div>
          <h1 class="hero-title">
            Everything Your <span>Pet Needs</span>, One Platform
          </h1>
          <p class="hero-subtitle">
            From finding the best vets to adopting your new best friend, shopping pet essentials to booking day care — PawCare is the all-in-one platform for every pet parent.
          </p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#/shop">
              <i class="fas fa-shopping-bag" aria-hidden="true"></i> Explore Shop
            </a>
            <a class="btn btn-outline btn-lg" href="#/adoption">
              <i class="fas fa-heart" aria-hidden="true"></i> Adopt a Pet
            </a>
          </div>
          <div class="hero-stats">
            <div class="hero-stat">
              <span class="hero-stat-value">10K+</span>
              <span class="hero-stat-label">Happy Pet Parents</span>
            </div>
            <div class="hero-stat">
              <span class="hero-stat-value">500+</span>
              <span class="hero-stat-label">Verified Vets</span>
            </div>
            <div class="hero-stat">
              <span class="hero-stat-value">2K+</span>
              <span class="hero-stat-label">Pets Adopted</span>
            </div>
          </div>
        </div>

        <div class="hero-visual">
          <div class="hero-image-grid">
            <div class="hero-image-card">
              <img src="https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=300&h=200&fit=crop" alt="Happy dog" loading="lazy">
            </div>
            <div class="hero-image-card">
              <img src="https://images.unsplash.com/photo-1574158622682-e40e69881006?w=300&h=200&fit=crop" alt="Cute cat" loading="lazy">
            </div>
            <div class="hero-image-card">
              <img src="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?w=300&h=200&fit=crop" alt="Dogs playing" loading="lazy">
            </div>
            <div class="hero-image-card">
              <img src="https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?w=300&h=200&fit=crop" alt="Pet care" loading="lazy">
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Services Section -->
    <section class="section">
      <div class="section-header">
        <div class="section-label"><i class="fas fa-th-large" aria-hidden="true"></i> Our Services</div>
        <h2 class="section-title">Everything for Your Pet</h2>
        <p class="section-subtitle">A complete ecosystem of pet care services designed to make life easier for pet parents and better for pets.</p>
      </div>

      <div class="services-grid">
        ${SERVICES.map(([href, color, icon, title, description]) => `
          <a class="service-card" href="#${href}">
            <div class="service-icon ${color}"><i class="fas ${icon}" aria-hidden="true"></i></div>
            <h3>${title}</h3>
            <p>${description}</p>
            <span class="service-arrow" aria-hidden="true"><i class="fas fa-arrow-right"></i></span>
          </a>
        `).join('')}
      </div>
    </section>

    <!-- Featured Pets Section -->
    <section class="section" style="background: var(--bg-dark); margin: 0 calc(-1 * var(--space-xl)); padding: var(--space-3xl) var(--space-xl);">
      <div style="max-width: 1280px; margin: 0 auto;">
        <div class="section-header">
          <div class="section-label"><i class="fas fa-heart" aria-hidden="true"></i> Adopt Don't Shop</div>
          <h2 class="section-title">Pets Looking for a Home</h2>
          <p class="section-subtitle">These adorable animals are waiting for their forever families. Give them the love they deserve.</p>
        </div>

        <div class="grid-4">
          ${db.getAdoption().slice(0, 4).map(pet => `
            <a class="pet-card" href="#/adoption">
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
                  <span class="pet-detail"><i class="fas fa-map-pin" aria-hidden="true"></i> ${escapeHtml(pet.city)}</span>
                </div>
              </div>
            </a>
          `).join('')}
        </div>

        <div style="text-align: center; margin-top: var(--space-xl);">
          <a class="btn btn-primary btn-lg" href="#/adoption">
            View All Pets <i class="fas fa-arrow-right" aria-hidden="true"></i>
          </a>
        </div>
      </div>
    </section>

    <!-- CTA Section -->
    <section class="section" style="text-align: center;">
      <div style="max-width: 700px; margin: 0 auto; padding: var(--space-2xl); background: var(--gradient-glass); border: 1px solid var(--border-color); border-radius: var(--radius-xl);">
        <h2 style="font-family: var(--font-heading); font-size: 36px; font-weight: 800; margin-bottom: var(--space-md);">
          Ready to give your pet the <span style="color: var(--primary);">best care</span>?
        </h2>
        <p style="color: var(--text-secondary); margin-bottom: var(--space-xl); font-size: 16px;">
          Join thousands of pet parents who trust PawCare for their pet's health, happiness, and everything in between.
        </p>
        <div style="display: flex; gap: var(--space-md); justify-content: center; flex-wrap: wrap;">
          <a class="btn btn-primary btn-lg" href="#/signup">
            <i class="fas fa-user-plus" aria-hidden="true"></i> Get Started Free
          </a>
          <a class="btn btn-outline btn-lg" href="#/vets">
            <i class="fas fa-stethoscope" aria-hidden="true"></i> Find a Vet
          </a>
        </div>
      </div>
    </section>
  `;
}
