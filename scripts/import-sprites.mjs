// Importiert KI-generierte Bilder aus art/raw/ als Spiel-Sprites nach public/sprites/.
//
// Pro Bild: einfarbigen Hintergrund entfernen (Flutfüllung von den Rändern), auf den Inhalt zuschneiden,
// auf Zielgröße verkleinern, Farben auf eine kleine Palette reduzieren. Danach wird
// public/sprites/manifest.json geschrieben, das das Spiel beim Start lädt.
//
// Aufruf: npm run sprites            (alle Bilder)
//         npm run sprites -- --force (auch schon importierte neu erzeugen)
//
// Dateinamen in art/raw/ (siehe Grafik-Leitfaden):
//   fighters/<nr>_front.png, fighters/<nr>_back.png   -> 64x64, Kampf-Sprites
//   people/<figur>_<richtung>.png                      -> 16x16, Figuren auf der Karte (down, up, left, right)
//   tiles/<name>.png                                   -> 16x16, Kacheln (ohne Freistellen)
//   logos/<name>.png                                   -> 64x64, Logos

import { existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const RAW = join(ROOT, 'art', 'raw');
const OUT = join(ROOT, 'public', 'sprites');
const FORCE = process.argv.includes('--force');

const TILE_NAMES = {
  grass: '.', path: ',', turf: 'g', tree: 'T', water: 'W', flowers: 'f', fence: 'F', roof: 'R', wall: 'H',
  door_physio: 'P', door_shop: 'S', door_home: 'D', stadium_wall: 'A', stadium_gate: 'G', sign: 'B',
};
const PEOPLE = { coach: 0, elsbeth: 1, kid: 2, fan: 3, lasse: 4, mira: 5, henrik: 6, bjarne: 7 };

// Hintergrund entfernen: alle Pixel, die von einem Rand aus erreichbar sind und der Randfarbe ähneln.
function removeBackground(data, w, h, tolerance = 40) {
  const idx = (x, y) => (y * w + x) * 4;
  const corners = [idx(0, 0), idx(w - 1, 0), idx(0, h - 1), idx(w - 1, h - 1)];
  const bg = corners.map((i) => [data[i], data[i + 1], data[i + 2], data[i + 3]]);
  const near = (i) => {
    if (data[i + 3] < 20) return true;
    return bg.some(([r, g, b]) => Math.abs(data[i] - r) + Math.abs(data[i + 1] - g) + Math.abs(data[i + 2] - b) <= tolerance);
  };
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push([x, 0], [x, h - 1]);
  for (let y = 0; y < h; y++) stack.push([0, y], [w - 1, y]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const k = y * w + x;
    if (seen[k]) continue;
    seen[k] = 1;
    const i = k * 4;
    if (!near(i)) continue;
    data[i + 3] = 0;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}

async function convert(src, dest, size, { keepBg = false, mirror = false, shiftDown = 0 } = {}) {
  let img = sharp(src).ensureAlpha();
  if (mirror) img = img.flop();
  let { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  if (!keepBg) removeBackground(data, info.width, info.height);
  let pipeline = sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } });
  if (!keepBg) pipeline = sharp(await pipeline.png().toBuffer()).trim({ threshold: 1 });
  const resized = await pipeline
    .resize(size, size, { fit: keepBg ? 'cover' : 'contain', position: 'bottom', background: { r: 0, g: 0, b: 0, alpha: 0 }, kernel: 'lanczos3' })
    .raw()
    .toBuffer({ resolveWithObject: true });
  // harte Kanten: Alpha nur 0 oder 255, wie bei echter Pixel-Art
  const px = resized.data;
  for (let i = 3; i < px.length; i += 4) px[i] = px[i] < 128 ? 0 : 255;
  let out = px;
  if (shiftDown) {
    // zweites Laufbild: Figur um 1 Pixel nach unten versetzt (einfacher Wipp-Effekt)
    out = Buffer.alloc(px.length);
    const row = size * 4;
    px.copy(out, row * shiftDown, 0, px.length - row * shiftDown);
  }
  mkdirSync(dirname(dest), { recursive: true });
  await sharp(out, { raw: { width: size, height: size, channels: 4 } })
    .png({ palette: true, colors: 32, dither: 0 })
    .toFile(dest);
}

const list = (dir) => (existsSync(dir) ? readdirSync(dir).filter((f) => /\.(png|jpe?g|webp)$/i.test(f)) : []);
const manifest = {};
const jobs = [];
const skipped = [];

function job(key, src, rel, size, opts) {
  const dest = join(OUT, rel);
  manifest[key] = rel;
  if (!FORCE && existsSync(dest) && statSync(dest).mtimeMs > statSync(src).mtimeMs) return;
  jobs.push(convert(src, dest, size, opts).then(() => console.log(`  ${rel}`)));
}

for (const f of list(join(RAW, 'fighters'))) {
  const m = basename(f).match(/^(\d+)_(front|back)\./i);
  if (!m) { skipped.push(`fighters/${f}`); continue; }
  const no = Number(m[1]);
  job(`fighter_${no}_${m[2].toLowerCase()}`, join(RAW, 'fighters', f), `fighters/${no}_${m[2].toLowerCase()}.png`, 96);
}

const peopleFiles = list(join(RAW, 'people'));
for (const f of peopleFiles) {
  const m = basename(f).match(/^([a-z]+)_(down|up|left|right)\./i);
  const look = m ? PEOPLE[m[1].toLowerCase()] : undefined;
  if (!m || look === undefined) { skipped.push(`people/${f}`); continue; }
  const dir = m[2].toLowerCase();
  const src = join(RAW, 'people', f);
  job(`person_${look}_${dir}_0`, src, `people/${look}_${dir}_0.png`, 16);
  job(`person_${look}_${dir}_1`, src, `people/${look}_${dir}_1.png`, 16, { shiftDown: 1 });
  // fehlt „right“, wird „left“ gespiegelt (und umgekehrt)
  const other = dir === 'left' ? 'right' : dir === 'right' ? 'left' : null;
  if (other && !peopleFiles.some((g) => g.toLowerCase().startsWith(`${m[1].toLowerCase()}_${other}.`))) {
    job(`person_${look}_${other}_0`, src, `people/${look}_${other}_0.png`, 16, { mirror: true });
    job(`person_${look}_${other}_1`, src, `people/${look}_${other}_1.png`, 16, { mirror: true, shiftDown: 1 });
  }
}

for (const f of list(join(RAW, 'tiles'))) {
  const name = basename(f).replace(/\.[^.]+$/, '').toLowerCase();
  const ch = TILE_NAMES[name];
  if (!ch) { skipped.push(`tiles/${f}`); continue; }
  // Bäume, Blumen, Zaun und Schild werden freigestellt und im Spiel auf Gras gelegt
  const overlay = ['tree', 'flowers', 'fence', 'sign'].includes(name);
  job(`tile_${ch}`, join(RAW, 'tiles', f), `tiles/${name}.png`, 16, { keepBg: !overlay });
}

for (const f of list(join(RAW, 'logos'))) {
  const name = basename(f).replace(/\.[^.]+$/, '').toLowerCase();
  job(name === 'underdogs' ? 'logo' : `logo_${name}`, join(RAW, 'logos', f), `logos/${name}.png`, 64);
}

await Promise.all(jobs);
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 1) + '\n');
console.log(`${jobs.length} Bild(er) erzeugt, ${Object.keys(manifest).length} Einträge im Manifest.`);
if (skipped.length) console.log(`Übersprungen (Dateiname passt nicht zum Schema): ${skipped.join(', ')}`);
