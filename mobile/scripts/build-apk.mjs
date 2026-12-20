// Builds a signed release APK for PawCare.
// Usage: npm run apk   (from the mobile/ folder)
//
// The web app (Vite bundle, fonts, icons and bundled images) is built from
// the repository root and copied into mobile/www, so the APK is self-contained
// and only fetches live data from the backend API.
//
// Requires a JDK 21+ and the Android SDK. If JAVA_HOME / ANDROID_HOME are not
// set, the script falls back to the portable toolchain in
// %USERPROFILE%\.local\share\opencode\android-tools.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const here = path.resolve(import.meta.dirname, '..');
const repoRoot = path.resolve(here, '..');
const toolsRoot = path.join(os.homedir(), '.local', 'share', 'opencode', 'android-tools');

function firstDir(dir) {
  if (!fs.existsSync(dir)) return null;
  const entries = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory());
  return entries.length ? path.join(dir, entries[0].name) : null;
}

const javaHome =
  process.env.JAVA_HOME || firstDir(path.join(toolsRoot, 'jdk')) || process.env.JAVA_HOME;
const androidHome = process.env.ANDROID_HOME || path.join(toolsRoot, 'sdk');

if (!javaHome || !fs.existsSync(path.join(javaHome, 'bin', 'java.exe'))) {
  console.error('No JDK found. Install JDK 21 or set JAVA_HOME.');
  process.exit(1);
}
if (!fs.existsSync(androidHome)) {
  console.error(`Android SDK not found at ${androidHome}. Set ANDROID_HOME.`);
  process.exit(1);
}

const env = {
  ...process.env,
  JAVA_HOME: javaHome,
  ANDROID_HOME: androidHome,
  ANDROID_SDK_ROOT: androidHome,
  PATH: `${path.join(javaHome, 'bin')};${path.join(androidHome, 'platform-tools')};${process.env.PATH}`
};

const androidDir = path.join(here, 'android');
if (!fs.existsSync(path.join(androidDir, 'local.properties'))) {
  fs.writeFileSync(
    path.join(androidDir, 'local.properties'),
    `sdk.dir=${androidHome.replace(/\\/g, '\\\\')}\n`
  );
}

function run(cmd, args, cwd) {
  console.log(`\n> ${cmd} ${args.join(' ')}`);
  const res = spawnSync(cmd, args, { cwd, env, stdio: 'inherit', shell: process.platform === 'win32' });
  if (res.status !== 0) process.exit(res.status ?? 1);
}

// 1. Build the web bundle from the repo root, then copy it into mobile/www so
//    the APK serves the UI, fonts, icons and bundled images from its own assets.
console.log('\n> Building web app bundle');
run(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], repoRoot);

const distDir = path.join(repoRoot, 'dist');
const wwwDir = path.join(here, 'www');
if (!fs.existsSync(path.join(distDir, 'index.html'))) {
  console.error(`Web build output not found at ${distDir}`);
  process.exit(1);
}
fs.rmSync(wwwDir, { recursive: true, force: true });
fs.mkdirSync(wwwDir, { recursive: true });
fs.cpSync(distDir, wwwDir, { recursive: true });
console.log(`Copied ${distDir} -> ${wwwDir}`);

// 2. Sync Capacitor and build the signed release APK.
run(process.platform === 'win32' ? 'npx.cmd' : 'npx', ['cap', 'sync', 'android'], here);
run(
  process.platform === 'win32' ? 'gradlew.bat' : './gradlew',
  ['assembleRelease', '--no-daemon', '--console=plain'],
  androidDir
);

const built = path.join(androidDir, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk');
if (!fs.existsSync(built)) {
  console.error(`APK not found at ${built}`);
  process.exit(1);
}

const version = JSON.parse(fs.readFileSync(path.join(here, 'package.json'), 'utf8')).version;
const target = path.join(here, `PawCare-${version}.apk`);
fs.copyFileSync(built, target);
console.log(`\nAPK ready: ${target}`);
