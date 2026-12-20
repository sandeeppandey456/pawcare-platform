// ==========================================
// PAWCARE - Login, signup and vendor registration pages
// ==========================================
import { navigate, getQueryParams } from '../router.js';
import { showToast, openGoogleLoginModal } from '../components.js';
import * as db from '../db.js';
import { escapeHtml } from '../lib/escape.js';

const GOOGLE_LOGO = `
  <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
    <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
    <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
    <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
  </svg>
`;

function routeForRole(user) {
  if (user.role === 'admin') return '/admin';
  if (user.role === 'vendor') return '/vendor';
  return '/';
}

async function withBusy(button, task) {
  if (button) button.disabled = true;
  try {
    await task();
  } catch (err) {
    console.error(err);
    showToast('Something went wrong. Please try again.', 'error');
  } finally {
    if (button) button.disabled = false;
  }
}

export function renderLogin() {
  return `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-header">
            <a class="nav-brand" href="#/" style="justify-content: center; margin-bottom: 16px; text-decoration: none;">
              <div class="nav-brand-icon" aria-hidden="true">🐾</div>
              <span class="nav-brand-text">PawCare</span>
            </a>
            <h1>Welcome Back!</h1>
            <p>Login to access your pet care dashboard, vendor hub, or admin panel</p>
          </div>

          ${db.isDemoMode() ? `
          <!-- Demo account chooser (not real Google OAuth) -->
          <button type="button" class="btn-google" id="google-login-btn">
            ${GOOGLE_LOGO}
            Continue with a Demo Account
          </button>

          <div class="auth-divider">or sign in with email</div>` : ''}

          <form id="login-form">
            <div class="form-group">
              <label class="form-label" for="login-email">Email Address or Vendor ID</label>
              <input type="text" class="form-input" id="login-email" placeholder="e.g. you@example.com or VND-123456" required autocomplete="username">
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input type="password" class="form-input" id="login-password" placeholder="Enter your password" required autocomplete="current-password">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
              <i class="fas fa-sign-in-alt" aria-hidden="true"></i> Login
            </button>
          </form>

          ${db.isDemoMode() ? `
          <!-- Quick 1-Click Role Switcher Demo (only shown in demo mode) -->
          <div class="demo-logins-box">
            <div class="demo-logins-title"><i class="fas fa-bolt" style="color: var(--primary);" aria-hidden="true"></i> Quick Test Roles (Demo)</div>
            <div class="demo-buttons-group">
              <button type="button" class="btn-demo-quick" onclick="window.quickLoginDemo('admin')">
                <i class="fas fa-shield-alt" style="color: #FB7185;" aria-hidden="true"></i> Admin
              </button>
              <button type="button" class="btn-demo-quick" onclick="window.quickLoginDemo('vendor')">
                <i class="fas fa-store" style="color: #2DD4BF;" aria-hidden="true"></i> Vendor
              </button>
              <button type="button" class="btn-demo-quick" onclick="window.quickLoginDemo('user')">
                <i class="fas fa-paw" style="color: #FCD34D;" aria-hidden="true"></i> Pet Parent
              </button>
            </div>
          </div>` : ''}

          <div class="auth-footer" style="display: flex; flex-direction: column; gap: 8px; margin-top: 20px;">
            <div>Don't have an account? <a href="#/signup" style="cursor: pointer; color: var(--primary); font-weight: 600;">Sign Up as Pet Parent</a></div>
            <div style="font-size: 13px;">Are you a pet business or creator? <a href="#/vendor-signup" style="cursor: pointer; color: var(--secondary); font-weight: 700;">Register as Vendor →</a></div>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initLoginEvents() {
  // One-time activation link: #/login?demoKey=<DEMO_ACCESS_KEY>
  const params = getQueryParams();
  if (params.demoKey) {
    db.activateDemo(params.demoKey).then((res) => {
      showToast(
        res.success ? 'Demo sign-in is now enabled on this browser.' : res.error,
        res.success ? 'success' : 'error'
      );
      history.replaceState(null, '', '#/login');
      window.dispatchEvent(new Event('hashchange'));
    });
  }

  document.getElementById('google-login-btn')?.addEventListener('click', () => {
    openGoogleLoginModal();
  });

  window.quickLoginDemo = async function(role) {
    if (!db.isDemoMode()) {
      showToast('Quick demo login is disabled on this deployment.', 'warning');
      return;
    }
    const accounts = {
      admin: { name: 'Super Admin', email: 'admin@pawcare.com', role: 'admin', avatar: 'AD' },
      vendor: {
        name: 'PawStyle Studio',
        email: 'vendor@pawstyle.com',
        role: 'vendor',
        storeName: 'PawStyle Wearables & Gear',
        avatar: 'PS'
      },
      user: { name: 'Sandeep Kumar', email: 'sandeep@example.com', role: 'user', avatar: 'SK' }
    };
    const account = accounts[role] || accounts.user;

    const res = await db.googleLogin(account);
    if (res.success) {
      showToast(`Logged in as ${res.user.name} (${account.role.toUpperCase()}) 🚀`, 'success');
      navigate(routeForRole(res.user));
    } else {
      showToast(res.error, 'error');
    }
  };

  const form = document.getElementById('login-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      withBusy(submitBtn, async () => {
        const email = document.getElementById('login-email').value;
        const password = document.getElementById('login-password').value;
        const result = await db.login(email, password);
        if (result.success) {
          showToast(`Welcome back, ${result.user.name}! 🐾`, 'success');
          navigate(routeForRole(result.user));
        } else {
          showToast(result.error, 'error');
        }
      });
    });
  }
}

export function renderSignup() {
  return `
    <div class="auth-page">
      <div class="auth-container">
        <div class="auth-card">
          <div class="auth-header">
            <a class="nav-brand" href="#/" style="justify-content: center; margin-bottom: 16px; text-decoration: none;">
              <div class="nav-brand-icon" aria-hidden="true">🐾</div>
              <span class="nav-brand-text">PawCare</span>
            </a>
            <h1>Create Account</h1>
            <p>Join the community of caring pet parents</p>
          </div>

          ${db.isDemoMode() ? `
          <button type="button" class="btn-google" id="google-signup-btn">
            ${GOOGLE_LOGO}
            Continue with a Demo Account
          </button>

          <div class="auth-divider">or create with email</div>` : ''}

          <form id="signup-form">
            <div class="form-group">
              <label class="form-label" for="signup-name">Full Name</label>
              <input type="text" class="form-input" id="signup-name" placeholder="Enter your full name" required autocomplete="name">
            </div>
            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="signup-email">Email</label>
                <input type="email" class="form-input" id="signup-email" placeholder="Email address" required autocomplete="email">
              </div>
              <div class="form-group">
                <label class="form-label" for="signup-phone">Phone</label>
                <input type="tel" class="form-input" id="signup-phone" placeholder="Phone number" required autocomplete="tel">
              </div>
            </div>
            <div class="form-group">
              <label class="form-label" for="signup-city">City</label>
              <select class="form-input" id="signup-city">
                ${db.getCities().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="form-group">
              <label class="form-label" for="signup-password">Password</label>
              <input type="password" class="form-input" id="signup-password" placeholder="Create a password (min. 6 characters)" required minlength="6" autocomplete="new-password">
            </div>
            <button type="submit" class="btn btn-primary" style="width: 100%; padding: 14px;">
              <i class="fas fa-user-plus" aria-hidden="true"></i> Create Account
            </button>
          </form>

          <div style="margin-top: 16px; padding: 12px; background: rgba(20, 184, 166, 0.1); border: 1px solid rgba(20, 184, 166, 0.3); border-radius: var(--radius-md); text-align: center;">
            <div style="font-weight: 700; color: #2DD4BF; font-size: 13px;">Are you a Vendor / Pet Business?</div>
            <div style="font-size: 12px; color: var(--text-secondary); margin: 4px 0 8px;">Sell wearables, fresh food, or services to 10k+ pet parents</div>
            <button type="button" class="btn btn-secondary btn-sm" onclick="window.location.hash='/vendor-signup'">
              <i class="fas fa-store" aria-hidden="true"></i> Register as a Vendor Partner →
            </button>
          </div>

          <div class="auth-footer" style="margin-top: 16px;">
            Already have an account? <a href="#/login" style="cursor: pointer; color: var(--primary); font-weight: 600;">Login</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initSignupEvents() {
  document.getElementById('google-signup-btn')?.addEventListener('click', () => {
    openGoogleLoginModal();
  });

  const form = document.getElementById('signup-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      withBusy(submitBtn, async () => {
        const userData = {
          name: document.getElementById('signup-name').value,
          email: document.getElementById('signup-email').value,
          phone: document.getElementById('signup-phone').value,
          city: document.getElementById('signup-city').value,
          password: document.getElementById('signup-password').value,
          role: 'user'
        };
        const result = await db.signup(userData);
        if (result.success) {
          showToast(`Welcome to PawCare, ${result.user.name}! 🎉`, 'success');
          navigate('/');
        } else {
          showToast(result.error, 'error');
        }
      });
    });
  }
}

// ==========================================
// VENDOR REGISTRATION ONBOARDING
// ==========================================

export function renderVendorSignup() {
  return `
    <div class="auth-page" style="padding: 40px 16px;">
      <div style="max-width: 720px; margin: 0 auto; width: 100%;">
        <div class="auth-card" style="padding: 36px;">
          <div class="auth-header" style="text-align: center; margin-bottom: 24px;">
            <a class="nav-brand" href="#/" style="justify-content: center; margin-bottom: 12px; text-decoration: none;">
              <div class="nav-brand-icon" aria-hidden="true">🐾</div>
              <span class="nav-brand-text">PawCare Partner Hub</span>
            </a>
            <h1>Grow Your Pet Business on PawCare</h1>
            <p>Join India's premier pet platform. Sell wearables, fresh nutrition, accessories, or services with 0% commission for the first 60 days.</p>
          </div>

          <!-- Vendor Perks Banner -->
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px; margin-bottom: 24px;">
            <div style="background: var(--bg-surface); padding: 12px; border-radius: var(--radius-md); text-align: center; border: 1px solid var(--border-color);">
              <i class="fas fa-percent" style="color: var(--primary); font-size: 20px;" aria-hidden="true"></i>
              <div style="font-weight: 700; font-size: 13px; margin-top: 6px;">0% Commission</div>
              <div style="font-size: 11px; color: var(--text-muted);">First 60 days free</div>
            </div>
            <div style="background: var(--bg-surface); padding: 12px; border-radius: var(--radius-md); text-align: center; border: 1px solid var(--border-color);">
              <i class="fas fa-users" style="color: var(--secondary); font-size: 20px;" aria-hidden="true"></i>
              <div style="font-weight: 700; font-size: 13px; margin-top: 6px;">10K+ Pet Parents</div>
              <div style="font-size: 11px; color: var(--text-muted);">Direct buyers in your city</div>
            </div>
            <div style="background: var(--bg-surface); padding: 12px; border-radius: var(--radius-md); text-align: center; border: 1px solid var(--border-color);">
              <i class="fas fa-bolt" style="color: #60A5FA; font-size: 20px;" aria-hidden="true"></i>
              <div style="font-weight: 700; font-size: 13px; margin-top: 6px;">Instant UPI Payouts</div>
              <div style="font-size: 11px; color: var(--text-muted);">Fast weekly settlements</div>
            </div>
          </div>

          <form id="vendor-signup-form">
            <h3 style="font-size: 16px; margin-bottom: 12px; color: var(--primary); border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
              <i class="fas fa-store" aria-hidden="true"></i> 1. Store / Business Information
            </h3>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-store-name">Store / Brand Name</label>
                <input type="text" class="form-input" id="v-store-name" placeholder="e.g. PawStyle Creations" required>
              </div>
              <div class="form-group">
                <label class="form-label" for="v-business-type">Business Category</label>
                <select class="form-input" id="v-business-type" required>
                  <option value="Wearables &amp; Clothes">Wearables &amp; Pet Clothing (Festive, Raincoats, Scarfs)</option>
                  <option value="Pet Food &amp; Nutrition">Pet Food, Treats &amp; Fresh Kitchen</option>
                  <option value="Pharmacy &amp; Healthcare">Pharmacy, Supplements &amp; First Aid</option>
                  <option value="Toys &amp; Accessories">Toys, Beds &amp; Pet Accessories</option>
                  <option value="Boarding &amp; Services">Day Care, Boarding &amp; Grooming</option>
                </select>
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-gstin">GSTIN / Registration No. (Optional for Home Sellers)</label>
                <input type="text" class="form-input" id="v-gstin" placeholder="e.g. 29ABCDE1234F1Z5">
              </div>
              <div class="form-group">
                <label class="form-label" for="v-city">Operating City</label>
                <select class="form-input" id="v-city" required>
                  ${db.getCities().map(c => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                </select>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-description">Store Bio / Pitch</label>
              <textarea class="form-input" id="v-description" rows="2" placeholder="Tell customers about your handmade items, quality ingredients, or specialties..."></textarea>
            </div>

            <h3 style="font-size: 16px; margin: 20px 0 12px; color: var(--secondary); border-bottom: 1px solid var(--border-color); padding-bottom: 6px;">
              <i class="fas fa-user-tie" aria-hidden="true"></i> 2. Owner &amp; Payout Details
            </h3>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-contact-name">Contact Person Name</label>
                <input type="text" class="form-input" id="v-contact-name" placeholder="Full Name" required autocomplete="name">
              </div>
              <div class="form-group">
                <label class="form-label" for="v-email">Business Email</label>
                <input type="email" class="form-input" id="v-email" placeholder="vendor@example.com" required autocomplete="email">
              </div>
            </div>

            <div class="form-row">
              <div class="form-group">
                <label class="form-label" for="v-phone">Business Phone Number</label>
                <input type="tel" class="form-input" id="v-phone" placeholder="9876543210" required autocomplete="tel">
              </div>
              <div class="form-group">
                <label class="form-label" for="v-upi">UPI ID for Payouts</label>
                <input type="text" class="form-input" id="v-upi" placeholder="yourstore@okhdfcbank" required>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label" for="v-password">Create Portal Password</label>
              <input type="password" class="form-input" id="v-password" placeholder="At least 6 characters" required minlength="6" autocomplete="new-password">
            </div>

            <button type="submit" class="btn btn-secondary" style="width: 100%; padding: 15px; font-size: 16px; font-weight: 700; margin-top: 10px;">
              <i class="fas fa-store" aria-hidden="true"></i> Launch My Vendor Store &amp; Dashboard
            </button>
          </form>

          <div class="auth-footer" style="margin-top: 20px; text-align: center;">
            Already registered as a partner? <a href="#/login" style="cursor: pointer; color: var(--primary); font-weight: 600;">Login to Vendor Hub</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

export function initVendorSignupEvents() {
  const form = document.getElementById('vendor-signup-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const submitBtn = form.querySelector('button[type="submit"]');
      withBusy(submitBtn, async () => {
        const vendorData = {
          storeName: document.getElementById('v-store-name').value,
          businessType: document.getElementById('v-business-type').value,
          gstin: document.getElementById('v-gstin').value,
          city: document.getElementById('v-city').value,
          storeDescription: document.getElementById('v-description').value,
          contactName: document.getElementById('v-contact-name').value,
          email: document.getElementById('v-email').value,
          phone: document.getElementById('v-phone').value,
          payoutUpi: document.getElementById('v-upi').value,
          password: document.getElementById('v-password').value,
        };

        const result = await db.vendorSignup(vendorData);
        if (result.success) {
          showToast(`Vendor account created! Your Vendor ID is ${result.user.vendorId || result.user.id}. Welcome, ${result.user.storeName}! 🏪`, 'success');
          navigate('/vendor');
        } else {
          showToast(result.error, 'error');
        }
      });
    });
  }
}
