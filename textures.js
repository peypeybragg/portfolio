// Procedural textures for the studio: floor, brick, neon, stickers, decks, screens.
import * as THREE from 'three';

// One palette for the whole studio: cool teal/navy base, warm red/rust/mustard accents.
export const PALETTE = {
  red: '#e63946',
  rust: '#b4532a',
  mustard: '#e3a531',
  cream: '#f1e8d6',
  teal: '#1f5f5b',
  navy: '#1b2a41',
  ink: '#141214',
};
export const NEON = {
  red: '#ff2e3f',
  cyan: '#3ff3ff',
  amber: '#ffb347',
};
const STICKER_COLORS = ['#e63946', '#3ff3ff', '#e3a531', '#f1e8d6', '#1f5f5b', '#b4532a', '#8ecae6', '#ffe14d'];

export function whenFonts(...specs) {
  if (!document.fonts) return Promise.resolve();
  return Promise.all(specs.map((s) => document.fonts.load(s))).catch(() => {});
}

export function toTexture(canvas, repeat) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function grain(g, w, h, amount, count) {
  for (let i = 0; i < count; i++) {
    const dark = Math.random() < 0.5;
    g.fillStyle = `rgba(${dark ? '0,0,0' : '255,255,255'},${Math.random() * amount * (dark ? 1 : 0.5)})`;
    g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3);
  }
}

function smudges(g, w, h, n, alpha) {
  for (let i = 0; i < n; i++) {
    const x = Math.random() * w, y = Math.random() * h, r = 40 + Math.random() * 120;
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(0,0,0,${alpha})`);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  }
}

// Classic black & cream checkerboard. One canvas = 2m × 2m.
export function checkerFloor() {
  const [c, g] = makeCanvas(512, 512);
  const s = 128;
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#11151a' : '#e6dfcf';
      g.fillRect(x * s, y * s, s, s);
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 2;
      g.strokeRect(x * s, y * s, s, s);
    }
  }
  smudges(g, 512, 512, 6, 0.08);
  grain(g, 512, 512, 0.08, 6000);
  return c;
}

// Exposed brick. One canvas ≈ 0.96m × 0.9m.
export function brickWall() {
  const [c, g] = makeCanvas(512, 480);
  g.fillStyle = '#231c1a';
  g.fillRect(0, 0, 512, 480);
  const bw = 128, bh = 40, gap = 5;
  for (let r = 0; r < 12; r++) {
    const off = r % 2 ? bw / 2 : 0;
    for (let x = -off; x < 512; x += bw) {
      g.fillStyle = `hsl(${6 + Math.random() * 10}, ${28 + Math.random() * 16}%, ${16 + Math.random() * 12}%)`;
      g.fillRect(x + gap / 2, r * bh + gap / 2, bw - gap, bh - gap);
    }
  }
  smudges(g, 512, 480, 5, 0.18);
  grain(g, 512, 480, 0.15, 9000);
  return c;
}

// Deep teal wallpaper scattered with little lone stars. One tile ≈ 0.6m.
export function starWallpaper() {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = '#17332f';
  g.fillRect(0, 0, 256, 256);
  const stars = [[64, 64, '#24504a', 22], [192, 192, '#24504a', 22], [192, 64, '#c9463d', 9], [64, 192, '#d9b36a', 9]];
  for (const [x, y, col, r] of stars) {
    g.save();
    g.translate(x, y);
    star(g, r);
    g.fillStyle = col;
    g.fill();
    g.restore();
  }
  g.fillStyle = 'rgba(241,232,214,0.35)';
  for (const [x, y] of [[128, 20], [20, 128], [236, 128], [128, 236], [128, 128]]) {
    g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill();
  }
  grain(g, 256, 256, 0.05, 2500);
  return c;
}

// Dark pressed-tin ceiling tiles. One tile ≈ 0.6m.
export function tinCeiling() {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = '#141b26';
  g.fillRect(0, 0, 256, 256);
  const emboss = (draw) => {
    g.lineWidth = 3;
    g.strokeStyle = 'rgba(255,255,255,0.10)'; g.save(); g.translate(-1.5, -1.5); draw(); g.restore();
    g.strokeStyle = 'rgba(0,0,0,0.5)'; g.save(); g.translate(1.5, 1.5); draw(); g.restore();
  };
  emboss(() => { g.strokeRect(10, 10, 236, 236); g.strokeRect(34, 34, 188, 188); });
  emboss(() => { g.beginPath(); g.arc(128, 128, 60, 0, Math.PI * 2); g.stroke(); });
  emboss(() => {
    g.beginPath();
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2;
      g.moveTo(128 + Math.cos(a) * 20, 128 + Math.sin(a) * 20);
      g.lineTo(128 + Math.cos(a) * 52, 128 + Math.sin(a) * 52);
    }
    g.stroke();
  });
  grain(g, 256, 256, 0.08, 2000);
  return c;
}

export function paintedWall(base) {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = base;
  g.fillRect(0, 0, 256, 256);
  grain(g, 256, 256, 0.06, 3000);
  return c;
}

// Glowing neon text. Returns the canvas plus a redraw() to call once fonts load.
export function neonSign(text, { font = 'Yellowtail', color = NEON.red, w = 2048, h = 512, weight = '' } = {}) {
  const [c, g] = makeCanvas(w, h);
  const draw = () => {
    g.clearRect(0, 0, w, h);
    let size = h * 0.6;
    g.font = `${weight} ${size}px "${font}"`;
    const m = g.measureText(text).width;
    if (m > w * 0.86) {
      size *= (w * 0.86) / m;
      g.font = `${weight} ${size}px "${font}"`;
    }
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = color;
    g.fillStyle = color;
    for (const blur of [70, 36, 14]) {
      g.shadowBlur = blur;
      g.fillText(text, w / 2, h / 2);
    }
    g.shadowBlur = 4;
    g.globalAlpha = 0.65;
    g.fillStyle = '#ffffff';
    g.fillText(text, w / 2, h / 2);
    g.globalAlpha = 1;
  };
  draw();
  return { canvas: c, redraw: draw };
}

function star(g, r, points = 5) {
  g.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (i / (points * 2)) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * 0.48 : r;
    g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
  }
  g.closePath();
}

// Sticker-bombed panel for the front counter.
export function stickerBomb(words, w = 1024, h = 336) {
  const [c, g] = makeCanvas(w, h);
  const draw = () => {
    g.fillStyle = '#141214';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 75; i++) {
      const size = 34 + Math.random() * 70;
      const col = STICKER_COLORS[Math.floor(Math.random() * STICKER_COLORS.length)];
      const kind = Math.floor(Math.random() * 4);
      g.save();
      g.translate(Math.random() * w, Math.random() * h);
      g.rotate((Math.random() - 0.5) * 1.2);
      const shape = (pad) => {
        if (kind === 0) { g.beginPath(); g.arc(0, 0, size / 2 + pad, 0, Math.PI * 2); }
        else if (kind === 1) star(g, size / 2 + pad);
        else { g.beginPath(); g.roundRect(-size + -pad, -size / 3 - pad, size * 2 + pad * 2, size / 1.5 + pad * 2, size / 3); }
      };
      shape(5);
      g.fillStyle = '#f7f4ee';
      g.fill();
      shape(0);
      g.fillStyle = col;
      g.fill();
      if (kind >= 2) {
        const word = words[Math.floor(Math.random() * words.length)];
        g.fillStyle = ['#f1e8d6', '#ffe14d', '#8ecae6', '#3ff3ff', '#e3a531'].includes(col) ? '#141214' : '#f7f4ee';
        g.font = `${size * 0.36}px "Bungee", Impact, sans-serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(word, 0, 2, size * 1.8);
      }
      g.restore();
    }
    grain(g, w, h, 0.1, 3000);
  };
  draw();
  return { canvas: c, redraw: draw };
}

// Skateboard deck with a graphic on it.
export function skateDeck(art) {
  const [c, g] = makeCanvas(256, 1024);
  g.beginPath();
  g.roundRect(8, 8, 240, 1008, 120);
  g.save();
  g.clip();
  const s = Math.max(256 / art.width, 1024 / art.height);
  g.drawImage(art, 128 - (art.width * s) / 2, 512 - (art.height * s) / 2, art.width * s, art.height * s);
  g.fillStyle = '#d9d2c3';
  for (const y of [190, 250, 774, 834]) {
    for (const x of [100, 156]) { g.beginPath(); g.arc(x, y, 7, 0, Math.PI * 2); g.fill(); }
  }
  g.restore();
  g.lineWidth = 8;
  g.strokeStyle = '#1a1512';
  g.beginPath();
  g.roundRect(8, 8, 240, 1008, 120);
  g.stroke();
  return c;
}

export function rug() {
  const [c, g] = makeCanvas(512, 512);
  g.fillStyle = '#6b1f2a';
  g.fillRect(0, 0, 512, 512);
  const bands = [['#e6dfcc', 18], ['#141214', 34], ['#c98b2b', 44], ['#141214', 60]];
  for (const [col, inset] of bands) {
    g.strokeStyle = col;
    g.lineWidth = 8;
    g.strokeRect(inset, inset, 512 - inset * 2, 512 - inset * 2);
  }
  g.save();
  g.translate(256, 256);
  for (let r = 150; r > 20; r -= 32) {
    g.rotate(Math.PI / 4);
    g.fillStyle = r % 64 < 32 ? '#e6dfcc' : '#141214';
    g.fillRect(-r / 1.6, -r / 1.6, r * 1.25, r * 1.25);
  }
  g.restore();
  grain(g, 512, 512, 0.15, 8000);
  return c;
}

// A night-time street seen through the door/window glass.
export function nightGlass(w = 256, h = 256) {
  const [c, g] = makeCanvas(w, h);
  const bg = g.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#060912');
  bg.addColorStop(1, '#14203a');
  g.fillStyle = bg;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 14; i++) {
    const x = Math.random() * w, y = h * (0.35 + Math.random() * 0.5), r = 6 + Math.random() * 18;
    const col = ['255,190,110', '255,90,150', '110,200,255'][i % 3];
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(${col},0.55)`);
    rg.addColorStop(1, `rgba(${col},0)`);
    g.fillStyle = rg;
    g.fillRect(0, 0, w, h);
  }
  return c;
}

// Animated placeholder screens. Call update(dt) each frame.
export function animatedScreen(kind, label) {
  const W = 512, H = 384;
  const [c, g] = makeCanvas(W, H);
  const tex = toTexture(c);

  const [scan, sg] = makeCanvas(W, H);
  sg.fillStyle = 'rgba(0,0,0,0.22)';
  for (let y = 0; y < H; y += 3) sg.fillRect(0, y, W, 1);
  const vig = sg.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.7);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.6)');
  sg.fillStyle = vig;
  sg.fillRect(0, 0, W, H);

  let x = 60, y = 80, vx = 95, vy = 70, hue = 330, t = 0;

  function update(dt) {
    t += dt;
    if (kind === 'bounce' || kind === 'vhs') {
      // DVD-screensaver style bouncing logo
      g.fillStyle = '#07060a';
      g.fillRect(0, 0, W, H);
      g.font = '46px "Bungee", Impact, sans-serif';
      const lw = g.measureText(label).width + 40, lh = 80;
      x += vx * dt; y += vy * dt;
      if (x < 0 || x + lw > W) { vx *= -1; x = Math.max(0, Math.min(x, W - lw)); hue = (hue + 67) % 360; }
      if (y < 0 || y + lh > H) { vy *= -1; y = Math.max(0, Math.min(y, H - lh)); hue = (hue + 67) % 360; }
      const col = `hsl(${hue}, 100%, 62%)`;
      g.strokeStyle = col;
      g.lineWidth = 4;
      g.beginPath();
      g.roundRect(x, y, lw, lh, 14);
      g.stroke();
      g.fillStyle = col;
      g.textBaseline = 'middle';
      g.textAlign = 'center';
      g.fillText(label, x + lw / 2, y + lh / 2 + 2);
      if (kind === 'vhs') {
        // Blue-ish tape tint, on-screen display and a rolling tracking band
        g.fillStyle = 'rgba(40,70,200,0.10)';
        g.fillRect(0, 0, W, H);
        g.font = 'bold 26px ui-monospace, Menlo, monospace';
        g.textAlign = 'left';
        g.textBaseline = 'alphabetic';
        g.shadowColor = '#000'; g.shadowBlur = 4;
        g.fillStyle = '#f2f2f2';
        g.fillText('PLAY ►', 26, 44);
        g.textAlign = 'right';
        const secs = Math.floor(t);
        g.fillText(`SP  0:${String(Math.floor(secs / 60) % 60).padStart(2, '0')}:${String(secs % 60).padStart(2, '0')}`, W - 26, 44);
        g.shadowBlur = 0;
        const band = ((t * 50) % (H + 80)) - 40;
        for (let k = 0; k < 14; k++) {
          g.fillStyle = `rgba(255,255,255,${Math.random() * 0.35})`;
          g.fillRect(Math.random() * W, band + Math.random() * 26, 20 + Math.random() * 120, 2);
        }
      }
    } else {
      // Flowing colour waves, like a motion-design reel
      const bg = g.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, `hsl(${(t * 20) % 360}, 70%, 12%)`);
      bg.addColorStop(1, `hsl(${(t * 20 + 120) % 360}, 70%, 8%)`);
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.lineWidth = 3;
      for (let i = 0; i < 14; i++) {
        g.strokeStyle = `hsla(${(i * 25 + t * 40) % 360}, 100%, 65%, 0.8)`;
        g.beginPath();
        for (let px = 0; px <= W; px += 8) {
          const py = H * 0.5 + Math.sin(px * 0.012 + t * 1.6 + i * 0.4) * (40 + i * 6) * Math.sin(t * 0.5 + i);
          px === 0 ? g.moveTo(px, py) : g.lineTo(px, py);
        }
        g.stroke();
      }
      g.fillStyle = '#f2efe8';
      g.font = '26px "Bungee", Impact, sans-serif';
      g.textAlign = 'left';
      g.textBaseline = 'alphabetic';
      g.fillText(label, 24, H - 28);
      g.font = '16px ui-monospace, Menlo, monospace';
      const secs = Math.floor(t) % 60;
      g.fillText(`▶ PLAY  00:${String(secs).padStart(2, '0')}`, 24, 36);
      if (Math.floor(t * 2) % 2) {
        g.fillStyle = '#ff3b3b';
        g.beginPath();
        g.arc(W - 36, 30, 7, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.drawImage(scan, 0, 0);
    tex.needsUpdate = true;
  }
  update(0);
  return { texture: tex, update };
}
