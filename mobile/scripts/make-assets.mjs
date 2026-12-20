// Generates PawCare launcher icons and splash screens (pure JS, no native deps).
// Usage: node scripts/make-assets.mjs
import fs from 'node:fs';
import path from 'node:path';
import { PNG } from 'pngjs';

const RES = path.resolve('android/app/src/main/res');

const PURPLE = [124, 58, 237];
const PURPLE_DARK = [91, 33, 182];
const PURPLE_LIGHT = [139, 92, 246];
const WHITE = [255, 255, 255];

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const lerp = (a, b, t) => a + (b - a) * t;

/** True when point (x, y) is inside the rotated ellipse. */
function inEllipse(x, y, cx, cy, rx, ry, rotDeg = 0) {
  const r = (rotDeg * Math.PI) / 180;
  const dx = x - cx;
  const dy = y - cy;
  const px = dx * Math.cos(r) + dy * Math.sin(r);
  const py = -dx * Math.sin(r) + dy * Math.cos(r);
  return (px * px) / (rx * rx) + (py * py) / (ry * ry) <= 1;
}

/** Paw print in normalized units (roughly -0.6..0.6). */
function inPaw(x, y) {
  if (inEllipse(x, y, 0, 0.2, 0.33, 0.27)) return true;
  if (inEllipse(x, y, -0.37, -0.33, 0.155, 0.2, -25)) return true;
  if (inEllipse(x, y, -0.125, -0.47, 0.15, 0.21, -8)) return true;
  if (inEllipse(x, y, 0.125, -0.47, 0.15, 0.21, 8)) return true;
  if (inEllipse(x, y, 0.37, -0.33, 0.155, 0.2, 25)) return true;
  return false;
}

function inRoundedRect(x, y, w, h, radius) {
  const r = Math.min(radius, w / 2, h / 2);
  const cx = Math.min(Math.max(x, r), w - r);
  const cy = Math.min(Math.max(y, r), h - r);
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

/**
 * Render an image. `shade(nx, ny)` returns [r,g,b,a] for normalized coords.
 * 3x3 supersampling keeps edges smooth at small icon sizes.
 */
function render(width, height, shade) {
  const png = new PNG({ width, height });
  const SS = 3;
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SS; sy++) {
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS) / width;
          const y = (py + (sy + 0.5) / SS) / height;
          const c = shade(x, y);
          const alpha = c[3] / 255;
          r += c[0] * alpha;
          g += c[1] * alpha;
          b += c[2] * alpha;
          a += alpha;
        }
      }
      const n = SS * SS;
      const idx = (width * py + px) << 2;
      if (a > 0) {
        png.data[idx] = Math.round(r / a);
        png.data[idx + 1] = Math.round(g / a);
        png.data[idx + 2] = Math.round(b / a);
      }
      png.data[idx + 3] = Math.round((a / n) * 255);
    }
  }
  return png;
}

function write(png, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, PNG.sync.write(png));
  console.log('wrote', path.relative(process.cwd(), file), `${png.width}x${png.height}`);
}

/** Purple rounded-square tile with a white paw. */
function launcherIcon(size, round = false) {
  const pawScale = 0.34; // normalized half-size of the paw
  return render(size, size, (x, y) => {
    let inside;
    if (round) {
      const dx = x - 0.5;
      const dy = y - 0.5;
      inside = dx * dx + dy * dy <= 0.25;
    } else {
      inside = inRoundedRect(x * size, y * size, size, size, size * 0.22);
    }
    if (!inside) return [0, 0, 0, 0];

    const t = clamp01((x + y) / 2);
    const bg = [
      lerp(PURPLE_DARK[0], PURPLE_LIGHT[0], t),
      lerp(PURPLE_DARK[1], PURPLE_LIGHT[1], t),
      lerp(PURPLE_DARK[2], PURPLE_LIGHT[2], t)
    ];

    const px = (x - 0.5) / (pawScale * 2);
    const py = (y - 0.47) / (pawScale * 2);
    if (inPaw(px, py)) return [...WHITE, 255];
    return [...bg.map(Math.round), 255];
  });
}

/** Adaptive-icon foreground: transparent, paw inside the 72dp safe zone. */
function foreground(size) {
  return render(size, size, (x, y) => {
    const px = (x - 0.5) / 0.72;
    const py = (y - 0.5) / 0.72;
    return inPaw(px, py) ? [...WHITE, 255] : [0, 0, 0, 0];
  });
}

/** Splash: purple gradient with a centred paw. */
function splash(width, height) {
  const min = Math.min(width, height);
  const pawPx = min * 0.34;
  return render(width, height, (x, y) => {
    const t = clamp01(y);
    const bg = [
      lerp(PURPLE_DARK[0], PURPLE[0], t),
      lerp(PURPLE_DARK[1], PURPLE[1], t),
      lerp(PURPLE_DARK[2], PURPLE[2], t)
    ];
    const px = (x * width - width / 2) / (pawPx * 2);
    const py = (y * height - height / 2) / (pawPx * 2);
    if (inPaw(px, py)) return [...WHITE, 255];
    return [...bg.map(Math.round), 255];
  });
}

const densities = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
for (const [density, factor] of Object.entries(densities)) {
  write(launcherIcon(Math.round(48 * factor)), path.join(RES, `mipmap-${density}`, 'ic_launcher.png'));
  write(launcherIcon(Math.round(48 * factor), true), path.join(RES, `mipmap-${density}`, 'ic_launcher_round.png'));
  write(foreground(Math.round(108 * factor)), path.join(RES, `mipmap-${density}`, 'ic_launcher_foreground.png'));
}

const splashes = fs
  .readdirSync(RES, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name.startsWith('drawable'))
  .map((d) => path.join(RES, d.name, 'splash.png'))
  .filter((f) => fs.existsSync(f));

for (const file of splashes) {
  const buf = fs.readFileSync(file);
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  write(splash(width, height), file);
}

// Master artwork for the README / store listing.
write(launcherIcon(512), path.resolve('assets/icon-512.png'));
console.log('done');
