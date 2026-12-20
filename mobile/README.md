# PawCare Android app

A thin native Android shell (Capacitor) around the deployed PawCare web app.

- It loads `https://pawcare-update.vercel.app` directly, so it uses the **same
  serverless API, the same Turso database and the same accounts** as the website.
- Sign up on the web → sign in on the phone with the same email/password and see
  the same orders, bookings, pets and history (and the other way round).
- There is no second database and no separate login system to maintain.

## Build an APK

```powershell
cd mobile
npm install
npm run apk
```

`npm run apk` runs `cap sync`, builds a signed release APK with Gradle and copies
it to `mobile/PawCare-1.0.0.apk`.

The build needs a JDK 21+ and the Android SDK. If `JAVA_HOME` / `ANDROID_HOME`
are not set, the script uses the portable toolchain in
`%USERPROFILE%\.local\share\opencode\android-tools` (JDK + cmdline-tools +
`platforms;android-35` + `build-tools;35.0.0`).

Regenerate the launcher icon / splash screens (pure JS, no extra tooling):

```powershell
node scripts/make-assets.mjs
```

## Install on a phone

1. Copy `mobile/PawCare-1.0.0.apk` to the phone (USB, Google Drive, WhatsApp to
   yourself, etc.).
2. Open the file. Android asks to allow installs from that app once — allow it.
3. Launch **PawCare** and sign in with the account you use on the website.

The APK is signed with a local release key, so it installs fine over USB or by
sideloading. It is not published to the Play Store.

## Demo accounts inside the app

Demo sign-in is locked on public deployments. To unlock the demo accounts on
one phone without exposing them to everyone:

1. Open the app and **press and hold the PawCare logo** (the paw icon / wordmark
   in the top bar, or the logo on the Login page) for about 0.75 seconds.
2. A hidden **Demo Access** dialog opens. Enter the `DEMO_ACCESS_KEY` configured
   on the Vercel deployment and tap **Unlock Demo**.
3. The app navigates to Login, where **Continue with a Demo Account** and the
   Admin / Vendor / Pet Parent quick-login buttons are now visible.
4. Holding the logo again lets you turn demo mode off on that device.

The key is verified by the server (`POST /api/auth?action=demo-activate`) and
stored as an HttpOnly `pawcare_demo` cookie in the app's WebView; nothing is
hard-coded in the APK.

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
| `server.url` | Deployed app the APK loads. Change it if you move to another domain. |
| `server.errorPath` | Offline screen shown when the server cannot be reached. |
| `server.allowNavigation` | Keeps the app domain inside the WebView (retry after offline). |
| `android.backgroundColor` | Splash/background colour. |

`targetSdkVersion` is pinned to 34 in `android/variables.gradle` so Android 15+
does not force edge-to-edge layout under the status bar.
