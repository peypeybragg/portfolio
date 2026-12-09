// Generates abstract placeholder "artworks" so the site looks finished
// before you've added your own images. Deterministic per index.

const PALETTES = [
  ['#1b1f3b', '#e94f37', '#f6f7eb', '#3f88c5', '#ffba08'],
  ['#0b132b', '#5bc0be', '#6fffe9', '#3a506b', '#f25f5c'],
  ['#2b193d', '#ff7b9c', '#ffc15e', '#607196', '#babfd1'],
  ['#10002b', '#c77dff', '#e0aaff', '#7b2cbf', '#ff9e00'],
  ['#081c15', '#95d5b2', '#d8f3dc', '#40916c', '#ffb703'],
  ['#1a1423', '#ee6c4d', '#f7b267', '#3d5a80', '#e0fbfc'],
];
const ASPECTS = [4 / 3, 4 / 5, 1, 3 / 2, 2 / 3, 16 / 9, 5 / 4];
const cache = new Map();

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function makePlaceholder(seed) {
  if (cache.has(seed)) return cache.get(seed);

  const rand = mulberry32(seed * 9301 + 49297);
  const aspect = ASPECTS[seed % ASPECTS.length];
  const long = 1024;
  const w = Math.round(aspect >= 1 ? long : long * aspect);
  const h = Math.round(aspect >= 1 ? long / aspect : long);
  const pal = PALETTES[seed % PALETTES.length];

  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');

  const bg = g.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, pal[0]);
  bg.addColorStop(1, pal[3]);
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);

  // Soft glowing blobs
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 7; i++) {
    const x = rand() * w, y = rand() * h;
    const r = (0.15 + rand() * 0.45) * Math.max(w, h);
    const col = pal[1 + Math.floor(rand() * 4)];
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, col + 'bb');
    rg.addColorStop(1, col + '00');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  }
  g.globalCompositeOperation = 'source-over';

  // A few different compositions
  const style = seed % 3;
  if (style === 0) {
    const cx = w * (0.3 + rand() * 0.4), cy = h * (0.3 + rand() * 0.4);
    g.strokeStyle = pal[2] + '99';
    for (let r = 20; r < Math.max(w, h); r += 18 + rand() * 20) {
      g.lineWidth = 1 + rand() * 3;
      g.beginPath();
      g.arc(cx, cy, r, rand() * Math.PI * 2, rand() * Math.PI * 2 + Math.PI);
      g.stroke();
    }
  } else if (style === 1) {
    for (let i = 0; i < 6; i++) {
      g.fillStyle = pal[1 + Math.floor(rand() * 4)] + 'dd';
      const s = (0.1 + rand() * 0.3) * Math.min(w, h);
      const x = rand() * w, y = rand() * h;
      g.beginPath();
      if (rand() > 0.5) g.arc(x, y, s / 2, 0, Math.PI * 2);
      else g.rect(x - s / 2, y - s / 2, s, s);
      g.fill();
    }
  } else {
    g.lineWidth = 2;
    for (let i = 0; i < 26; i++) {
      g.strokeStyle = pal[1 + (i % 4)] + '88';
      const amp = 20 + rand() * 60, freq = 0.004 + rand() * 0.01, off = rand() * 100;
      const y0 = (i / 26) * h;
      g.beginPath();
      for (let x = 0; x <= w; x += 8) {
        const y = y0 + Math.sin(x * freq + off) * amp;
        x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
  }

  // Film grain
  const img = g.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 22;
    d[i] += n; d[i + 1] += n; d[i + 2] += n;
  }
  g.putImageData(img, 0, 0);

  cache.set(seed, c);
  return c;
}

// ── Garment mockups (tee / hoodie / longsleeve on a hanger) ─────────────
// `print` is an optional loaded <img> or canvas for the design on the chest.
const TEE = [
  [0.38, 0.12], [0.2, 0.155], [0.02, 0.33], [0.12, 0.42], [0.22, 0.36], [0.22, 0.97],
  [0.78, 0.97], [0.78, 0.36], [0.88, 0.42], [0.98, 0.33], [0.8, 0.155], [0.62, 0.12],
];
const LONG = [
  [0.38, 0.12], [0.2, 0.155], [0.03, 0.86], [0.14, 0.88], [0.23, 0.4], [0.22, 0.97],
  [0.78, 0.97], [0.77, 0.4], [0.86, 0.88], [0.97, 0.86], [0.8, 0.155], [0.62, 0.12],
];

export function makeGarment(item, seed, print) {
  const W = 600, H = 720;
  const c = document.createElement('canvas');
  const k = item.cutout ? 2 : 1;   // photo cutouts get a sharper texture
  c.width = W * k; c.height = H * k;
  const g = c.getContext('2d');
  g.scale(k, k);
  const style = item.style || 'tee';
  const color = item.color || '#222222';
  const rand = mulberry32(seed * 7919 + 17);

  // Hanger
  g.strokeStyle = '#c9c4bc';
  g.lineWidth = 7;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(W / 2, 30, 18, Math.PI * 1.05, Math.PI * 2.1);
  g.moveTo(W / 2, 48);
  g.lineTo(W / 2, 70);
  g.lineTo(W * 0.17, H * 0.16);
  g.lineTo(W * 0.83, H * 0.16);
  g.closePath();
  g.stroke();

  // A photo of the real garment (background already cut out): hang it as-is,
  // so its own outline is the shape on the rail.
  if (item.cutout && print) {
    const top = H * 0.085, maxW = W * 0.96, maxH = H - top - 6;
    const s = Math.min(maxW / print.width, maxH / print.height);
    const pw = print.width * s, ph = print.height * s;
    g.drawImage(print, W / 2 - pw / 2, top, pw, ph);
    return c;
  }

  const shape = new Path2D();
  const pts = style === 'tee' ? TEE : LONG;
  shape.moveTo(pts[0][0] * W, pts[0][1] * H);
  for (const [x, y] of pts.slice(1)) shape.lineTo(x * W, y * H);
  shape.quadraticCurveTo(W * 0.5, H * 0.21, pts[0][0] * W, pts[0][1] * H);

  if (style === 'hoodie') {
    g.fillStyle = color;
    g.beginPath();
    g.ellipse(W / 2, H * 0.13, W * 0.17, H * 0.085, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.fill();
  }

  g.save();
  g.clip(shape);
  g.fillStyle = color;
  g.fillRect(0, 0, W, H);
  const shade = g.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(255,255,255,0.10)');
  shade.addColorStop(1, 'rgba(0,0,0,0.28)');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);
  // Soft folds
  g.strokeStyle = 'rgba(0,0,0,0.05)';
  g.lineWidth = 22;
  g.filter = 'blur(6px)';
  for (let i = 0; i < 3; i++) {
    const x = W * (0.3 + rand() * 0.4);
    g.beginPath();
    g.moveTo(x, H * 0.6);
    g.quadraticCurveTo(x + (rand() - 0.5) * 60, H * 0.8, x + (rand() - 0.5) * 40, H);
    g.stroke();
  }
  g.filter = 'none';

  // Print
  const src = print || makePlaceholder(seed + 40);
  const box = W * (style === 'hoodie' ? 0.3 : 0.34);
  const cy = H * (style === 'hoodie' ? 0.38 : 0.43);
  const s = Math.min(box / src.width, box / src.height);
  const pw = src.width * s, ph = src.height * s;
  g.globalAlpha = 0.95;
  g.drawImage(src, W / 2 - pw / 2, cy - ph / 2, pw, ph);
  g.globalAlpha = 1;

  if (style === 'hoodie') {
    g.fillStyle = 'rgba(0,0,0,0.18)';
    g.beginPath();
    g.roundRect(W * 0.32, H * 0.7, W * 0.36, H * 0.17, 24);
    g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 4;
    for (const x of [0.46, 0.54]) {
      g.beginPath();
      g.moveTo(W * x, H * 0.17);
      g.lineTo(W * x + (x < 0.5 ? -4 : 4), H * 0.3);
      g.stroke();
    }
  }

  // Fabric grain
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(${rand() < 0.5 ? '0,0,0' : '255,255,255'},${rand() * 0.06})`;
    g.fillRect(rand() * W, rand() * H, 2, 2);
  }
  g.restore();

  // Collar rib
  g.strokeStyle = 'rgba(0,0,0,0.3)';
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(pts[0][0] * W, pts[0][1] * H);
  g.quadraticCurveTo(W * 0.5, H * 0.21, pts[pts.length - 1][0] * W, pts[pts.length - 1][1] * H);
  g.stroke();

  return c;
}
