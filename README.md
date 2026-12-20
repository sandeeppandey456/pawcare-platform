# 🐾 PawCare - Complete All-in-One Pet Care Platform

A full-featured modern pet care web application built from real-world brainstorming notes and user scribbles. Featuring an offline-first localStorage cache, instant reactive hash routing, a glassmorphic UI, and comprehensive features for every pet parent.

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fsandeeppandey456%2Fpawcare-platform&env=TURSO_DATABASE_URL,TURSO_AUTH_TOKEN&envDescription=Add%20your%20Turso%20Database%20Credentials&project-name=pawcare-platform)

---

## 🌟 Key Features

1. **🩺 Vet Care & Directory (`#/vets`)**
   - Verified veterinarian listings with doctor photo, specialty, experience, rating, consultation fees.
   - Filter by **24/7 availability**, **Video consultation**, and **Specialty**.
   - Interactive appointment booking modal with pet name, date, time slot, and reason.
   - Hospital & emergency clinics directory with 24/7 emergency tags and amenities.

2. **🛍️ Pet Accessories & Essentials Shop (`#/shop`)**
   - Filter by categories, subcategories, **Homemade / Small Businesses** vs **Big Brands**, price range, and stock.
   - Live search by product title.
   - Instant "Add to Cart" with quantity management and badge counters.

3. **❤️ Pet Adoption & Rehoming (`#/adoption`)**
   - Adoptable pets (Dogs, Cats, Rabbits, Birds) with breed, age, size, gender, vaccination, and neutered status.
   - Tagged as **Free Adoption** or rehoming fee.
   - Direct shelter or owner contact phone and details.
   - "List a Pet for Adoption" modal with instant database persistence.

4. **🏡 Pet Boarding & Day Care (`#/boarding`)**
   - Day care facilities, luxury pet resorts, and homely stays run by individual caretakers.
   - Filter by **Resort / Facility** vs **Home Stay / Pet Sitter**.
   - Book boarding with check-in, check-out dates, and special pet needs.

5. **🔍 Lost & Found Animals (`#/lost-found`)**
   - Community board for lost and found pets with photos, last seen location, date, description, and reward.

6. **🚨 Stray Animal Reports (`#/stray-reports`)**
   - Community-powered reporting for injured or stray animals with status tracking.

7. **📍 Pet-Friendly Places & Events (`#/places`)**
   - Dog-friendly restaurants, cafés, resorts, weekend trails, and annual pet festivals across India.

8. **🥗 Fresh Food Suppliers (`#/food-suppliers`)**
   - Directory of home-cooked meal providers and organic raw food delivery services.

9. **🕊️ Dignified Pet Cremation & Memorials (`#/cremation`)**
   - Respectful farewell services, private cremation, urn keepsakes, and helpline numbers.

10. **📋 Pet Health & Vaccination Tracker (`#/health`)**
    - Vaccine history with next due date alerts and past vet visits with diagnoses, prescriptions, weight, and notes.

11. **🛒 Cart & Multi-Step Checkout (`#/cart`, `#/checkout`)**
    - Per-user cart with quantity controls and removal.
    - 10% instant checkout discount (computed in one place and stored on the order).
    - Delivery address form and payment choices (**demo only** — no real payment is processed).
    - Order confirmation screen and order history page (`#/orders`).

12. **🔐 User Authentication & Profiles (`#/login`, `#/signup`, `#/vendor-signup`)**
    - Sign in, registration, vendor onboarding, and logout.
    - Real authentication runs on `/api/auth` (scrypt password hashes + HttpOnly session cookie) when the backend is available; otherwise the app falls back to local hashed demo accounts so the static build keeps working offline.
    - **Demo accounts** (for local/offline mode and the "Demo Sign-In" modal):

      | Role | Email | Password |
      | --- | --- | --- |
      | Administrator | `admin@pawcare.com` | `admin123` |
      | Vendor | `vendor@pawstyle.com` | `vendor123` |
      | Vendor | `meera@kitchen.com` | `vendor123` |
      | Pet parent | `sandeep@example.com` | `password123` |
      | Pet parent | `priya@example.com` | `password123` |

    - The "Continue with a Demo Account" button and quick role switcher are **not real Google OAuth** — they only sign in to the local demo accounts. Quick role switcher is hidden outside dev mode unless `VITE_DEMO_MODE=true`.

13. **🏙️ Multi-City Location Selector**
    - Instant city switcher in the header to filter services.

14. **🛠️ Admin & Vendor Portals (`#/admin`, `#/vendor`)**
    - Role-guarded dashboards for user management, blocklist, catalog/stock control, orders, bookings, stray reports, and vendor store settings.
    - Admin account creation does not switch the admin's own session.

---

## 🚀 Running Locally

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your browser.

   The Vite dev server serves the static app only. Without `/api` functions it runs in offline/demo mode using localStorage.

3. Build the production bundle:
   ```bash
   npm run build
   ```
   Output is generated in the `dist/` folder.

---

## 🔒 Cloud Sync, Security & Environment Variables

The app can run as a pure static SPA (localStorage) or with the optional Vercel serverless API + Turso database:

- `api/auth.js` — signup, vendor signup, login, logout, session restore, admin user creation, optional demo login.
- `api/data.js` — table API with session auth, role checks, and row-ownership checks. Users are read/written by admins only (or the signed-in user updating their own non-privileged profile fields); password hashes are never returned.
- `api/setup.js` — one-off schema/seed bootstrap. It is **not** called on page load and only runs when `SETUP_TOKEN` is supplied or while the `users` table is still empty.

Required environment variables for cloud mode (see `.env.example`):

```bash
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
SETUP_TOKEN=...          # optional; protects re-running POST /api/setup
DEMO_MODE=false          # optional; set true to enable POST /api/auth?action=demo-login for everyone
DEMO_ACCESS_KEY=...      # optional; secret that unlocks demo login for one browser via /#/login?demoKey=...
VITE_DEMO_MODE=false     # optional; shows client demo quick-login buttons in builds
```

Per-browser demo access on a public deployment:
- Leave `DEMO_MODE` unset/false and set a long random `DEMO_ACCESS_KEY`.
- Open `https://your-app.vercel.app/#/login?demoKey=<DEMO_ACCESS_KEY>` once in the browser where you want demo login. The server sets an HttpOnly `pawcare_demo` cookie and the demo buttons appear only in that browser.
- Other visitors do not see demo buttons and cannot sign in with the published demo accounts; they sign up normally.
- **Hidden unlock (works in the Android app and any browser):** press and hold the **PawCare logo** (navbar or login card) for about 0.75 s. A **Demo Access** dialog opens where you can type the `DEMO_ACCESS_KEY`. After unlocking, the login page shows the demo account buttons on that device only. Long-press the logo again to turn demo mode off.
- To disable demo mode on a browser, call `POST /api/auth?action=demo-deactivate` or clear the site's cookies.

Initialize or migrate the database explicitly:

```bash
npm run db:setup
# or, for a deployed instance:
curl -X POST -H "x-setup-token: $SETUP_TOKEN" https://your-app.vercel.app/api/setup
```

Notes:
- Client-side sync keeps a localStorage cache and an offline outbox for failed writes. `users` rows are never bulk-synced to non-admin browsers.
- Passwords are hashed with scrypt on the server and SHA-256 in local demo mode; plaintext passwords are never stored in the browser.

---

## ✅ Quality Checks

```bash
npm run lint     # ESLint
npm test         # Vitest unit tests
npm run build    # Production build
npm run check    # lint + test + build
```

CI runs the same checks on pushes and pull requests (`.github/workflows/ci.yml`).

---

## 📱 Android App (APK)

The `mobile/` folder contains a Capacitor Android app. The UI, fonts, icons and
seed images are bundled inside the APK, while live data comes from the hosted
backend — so the APK shares the same database and accounts as the website: an
account created on the web works in the app with all its history, and the other
way round. In the app the interface uses a native-style shell (app bar, bottom
tabs, sheets, pull-to-refresh) instead of the website navbar/footer.

```bash
cd mobile
npm install
npm run apk        # builds the web bundle and mobile/PawCare-1.2.0.apk
```

Copy the APK to a phone and open it to install (allow "install unknown apps"
once). See [`mobile/README.md`](mobile/README.md) for the signing key location
and configuration details.

---

## 🌐 How to Host for Free & Share Link

The project uses relative asset paths (`base: './'`) in `vite.config.js`, meaning the `dist/` folder can be hosted for free on any static platform without breaking routes or images. Fonts and icons are bundled locally (no CDN links).

### Option 1: Netlify Drop (Easiest - Drag & Drop, No Code Needed!)
1. Run `npm run build` to generate the latest `dist/` folder.
2. Go to [app.netlify.com/drop](https://app.netlify.com/drop) in your browser.
3. Drag and drop the `dist` folder onto the page.
4. Netlify will instantly provide a live URL.

### Option 2: Vercel CLI (1-Command Instant Deploy)
1. Open PowerShell in the project folder and run:
   ```bash
   npx vercel
   ```
2. Follow the prompts (hit Enter for defaults). Add `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, and optionally `SETUP_TOKEN` in the Vercel project settings to enable cloud sync.
3. Vercel will give you a live production URL.

### Option 3: GitHub Pages
1. Push this repository to your GitHub account.
2. In GitHub repository settings -> **Pages** -> **Source** -> Select **GitHub Actions** and use a Vite/static deployment workflow.
3. Because GitHub Pages is static-only, the app runs in offline/demo mode there (cloud sync requires a serverless host such as Vercel).
