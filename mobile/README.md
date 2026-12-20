# PawCare Android app

A native Android app (Capacitor) around the PawCare web bundle.

- The UI, fonts, icons, styles and seed images are **bundled inside the APK**
  (`mobile/www`, generated from the root `dist/` build), so the app opens
  instantly and works offline for cached content.
- It only talks to the hosted backend (`https://pawcare-update.vercel.app`)
  for live data, so it uses the **same serverless API, the same Turso database
  and the same accounts** as the website. New products, vets, services and
  listings added on the backend appear in the app on the next refresh
  (launch, pull-to-refresh, returning to the app, or every ~30 s).
- Sign up on the web -> sign in on the phone with the same email/password and
  see the same orders, bookings, pets and history (and the other way round).
- Inside the app the interface switches to an app shell: top app bar, bottom
  tabs (Home, Shop, Services, Activity, Account), sheets, toasts, pull to
  refresh and offline banner — no website navbar/footer.

## Build an APK

```powershell
cd mobile
npm install
npm run apk
```

`npm run apk` builds the web app from the repository root, copies `dist/` into
`mobile/www/`, runs `cap sync`, builds a signed release APK with Gradle and
copies it to `mobile/PawCare-1.2.0.apk`.

The build needs a JDK 21+ and the Android SDK. If `JAVA_HOME` / `ANDROID_HOME`
are not set, the script uses the portable toolchain in
`%USERPROFILE%\.local\share\opencode\android-tools` (JDK + cmdline-tools +
`platforms;android-35` + `build-tools;35.0.0`).

Regenerate the launcher icon / splash screens (pure JS, no extra tooling):

```powershell
node scripts/make-assets.mjs
```

Regenerate the bundled seed images / media map (writes `public/media/` and
`src/lib/media-map.js`):

```powershell
node scripts/fetch-media.mjs
```

## Install on a phone

1. Copy `mobile/PawCare-1.2.0.apk` to the phone (USB, Google Drive, WhatsApp to
   yourself, etc.).
2. Open the file. Android asks to allow installs from that app once — allow it.
3. Launch **PawCare** and sign in with the account you use on the website.

The APK is signed with a local release key, so it installs fine over USB or by
sideloading. It is not published to the Play Store.

## Demo accounts inside the app

Demo sign-in is locked on public deployments. To unlock the demo accounts on
one phone without exposing them to everyone:

1. Open the app and **press and hold the PawCare logo** (the paw icon / wordmark
   in the top app bar, or the logo on the Login page) for about 0.75 seconds.
2. A hidden **Demo Access** dialog opens. Enter the `DEMO_ACCESS_KEY` configured
   on the Vercel deployment and tap **Unlock Demo**.
3. The app navigates to Login, where **Continue with a Demo Account** and the
   Admin / Vendor / Pet Parent quick-login buttons are now visible.
4. Holding the logo again lets you turn demo mode off on that device.

The key is verified by the server (`POST /api/auth?action=demo-activate`) and
the server returns a short-lived demo token only to native clients (sent as
`X-PawCare-Demo` on demo login). Nothing is hard-coded in the APK.

## Signing key

`android/keystore.properties` and `android/pawcare-release.jks` are gitignored.
Keep them: Android only accepts an update if it is signed with the **same** key.

Backups are stored outside the repo at:

```
%USERPROFILE%\.local\share\opencode\pawcare-keystore.properties
%USERPROFILE%\.local\share\opencode\pawcare-release-backup.jks
```

## Configuration

`capacitor.config.json`:

| Setting | Meaning |
| --- | --- |
| `webDir` | `www` — bundled UI copied from the root `dist/` build by `npm run apk`. |
| `server.androidScheme` | `https` — Capacitor serves bundled files from `https://localhost`. |
| `server.cleartext` | `false` — no plain HTTP traffic. |
| `android.backgroundColor` | Splash/background colour (`#5B21B6`). |
| `android.allowMixedContent` | `false` — HTTPS only. |
| `android.webContentsDebuggingEnabled` | `false` in release builds. |

The backend URL is compiled into the bundle (`DEFAULT_API_BASE` in
`src/lib/platform.js`). `?apiBase=` / `window.__PAWCARE_API_BASE` exist only as
localhost testing aids.

`targetSdkVersion` is pinned to 34 in `android/variables.gradle` so Android 15+
does not force edge-to-edge layout under the status bar.
