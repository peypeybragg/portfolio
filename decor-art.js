// Canvas-drawn art for the studio's decor: posters, western paintings, pinball
// art, pool balls, stained glass and plant leaves. All share one palette.
import { PALETTE } from './textures.js';

const { red: RED, rust: RUST, mustard: MUSTARD, cream: CREAM, teal: TEAL, navy: NAVY, ink: INK } = PALETTE;
const BUNGEE = '"Bungee", Impact, sans-serif';
const SERIF = '"Instrument Serif", Georgia, serif';

function mk(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function grain(g, w, h, a = 0.08, n = 5000) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},${Math.random() * a})`;
    g.fillRect(Math.random() * w, Math.random() * h, 2, 2);
  }
}
function fit(g, text, font, maxW, size) {
  g.font = `${size}px ${font}`;
  while (g.measureText(text).width > maxW && size > 8) {
    size -= 2;
    g.font = `${size}px ${font}`;
  }
  return size;
}
function poly(g, pts, fill) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function starPath(g, x, y, r, inner = 0.45) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const rr = i % 2 ? r * inner : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
}
function sunburst(g, cx, cy, n, r, a, b) {
  for (let k = 0; k < n; k++) {
    const a0 = (k / n) * Math.PI * 2, a1 = ((k + 1) / n) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, r, a0, a1);
    g.closePath();
    g.fillStyle = k % 2 ? a : b;
    g.fill();
  }
}
function saguaro(g, x, base, h, col) {
  g.fillStyle = col;
  g.strokeStyle = col;
  g.lineCap = 'round';
  const w = h * 0.12;
  g.lineWidth = w;
  g.beginPath(); g.moveTo(x, base); g.lineTo(x, base - h); g.stroke();
  g.lineWidth = w * 0.7;
  g.beginPath(); g.moveTo(x, base - h * 0.45); g.lineTo(x - h * 0.22, base - h * 0.45); g.lineTo(x - h * 0.22, base - h * 0.75); g.stroke();
  g.beginPath(); g.moveTo(x, base - h * 0.6); g.lineTo(x + h * 0.2, base - h * 0.6); g.lineTo(x + h * 0.2, base - h * 0.85); g.stroke();
}

// ── Retro "games" posters ───────────────────────────────────
export function gamesPoster(i, title) {
  const [c, g] = mk(600, 860);
  g.fillStyle = CREAM;
  g.fillRect(0, 0, 600, 860);
  g.save();
  g.beginPath();
  g.rect(40, 40, 520, 560);
  g.clip();
  const kind = i % 3;
  if (kind === 0) {
    g.fillStyle = NAVY; g.fillRect(40, 40, 520, 560);
    poly(g, [[20, 600], [220, 330], [420, 600]], TEAL);
    poly(g, [[250, 600], [430, 390], [600, 600]], '#2d7f79');
    poly(g, [[180, 384], [220, 330], [260, 384]], CREAM);
    g.save();
    g.translate(300, 200);
    g.strokeStyle = CREAM; g.lineWidth = 10; g.lineCap = 'round';
    for (let k = 0; k < 6; k++) {
      g.rotate(Math.PI / 3);
      g.beginPath();
      g.moveTo(0, 0); g.lineTo(0, -110);
      g.moveTo(0, -65); g.lineTo(-28, -92);
      g.moveTo(0, -65); g.lineTo(28, -92);
      g.stroke();
    }
    g.restore();
  } else if (kind === 1) {
    sunburst(g, 300, 330, 24, 600, RED, '#c62f3b');
    g.fillStyle = CREAM; g.beginPath(); g.arc(300, 300, 125, 0, Math.PI * 2); g.fill();
    g.fillStyle = MUSTARD; g.beginPath(); g.arc(300, 300, 108, 0, Math.PI * 2); g.fill();
    g.strokeStyle = CREAM; g.lineWidth = 7;
    for (let r = 330; r < 520; r += 30) { g.beginPath(); g.arc(300, 900, r, Math.PI, Math.PI * 2); g.stroke(); }
  } else {
    g.fillStyle = TEAL; g.fillRect(40, 40, 520, 560);
    g.strokeStyle = 'rgba(241,232,214,0.5)'; g.lineWidth = 6;
    g.beginPath(); g.arc(300, 320, 150, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(40, 320); g.lineTo(560, 320); g.stroke();
    for (const s of [-1, 1]) {
      g.save();
      g.translate(300, 300);
      g.rotate(s * 0.55);
      g.fillStyle = INK; g.fillRect(-9, -230, 18, 400);
      g.fillStyle = CREAM; g.fillRect(-9, -40, 18, 30);
      g.fillStyle = INK; g.beginPath(); g.roundRect(-9 + s * 0, 160, s * 110, 34, 10); g.fill();
      g.restore();
    }
    g.fillStyle = INK; g.beginPath(); g.ellipse(300, 540, 70, 22, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#2a2a2a'; g.fillRect(230, 518, 140, 22);
    g.fillStyle = INK; g.beginPath(); g.ellipse(300, 518, 70, 22, 0, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  const T = title.toUpperCase();
  g.fillStyle = kind === 1 ? NAVY : RED;
  g.textAlign = 'center';
  g.textBaseline = 'alphabetic';
  fit(g, T, BUNGEE, 520, 72);
  g.fillText(T, 300, 690);
  g.fillStyle = INK;
  g.font = `italic 36px ${SERIF}`;
  g.fillText(['Hockey · Skating · Ski', 'Track · Swim · Gymnastics', "Women's Tournament"][kind], 300, 745);
  g.font = `18px ${BUNGEE}`;
  g.fillStyle = kind === 1 ? RED : TEAL;
  g.fillText(['★ GAMES OF THE WORLD ★', '★ GO FOR GOLD ★', '★ FACE OFF ★'][kind], 300, 805);
  grain(g, 600, 860, 0.1, 9000);
  return c;
}

// ── Women's sports posters ──────────────────────────────────
export function sportsPoster(i, title) {
  const [c, g] = mk(600, 860);
  const words = title.toUpperCase().replace(/[,.!]/g, '').split(/\s+/);
  if (i % 2 === 0) {
    g.fillStyle = RED; g.fillRect(0, 0, 600, 860);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    for (let y = 0; y < 860; y += 22) for (let x = (y / 22) % 2 ? 11 : 0; x < 600; x += 22) {
      g.beginPath(); g.arc(x, y, 4 + (y / 860) * 5, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = CREAM;
    g.textAlign = 'left';
    let y = 70;
    for (const w of words) {
      const size = Math.min(170, fit(g, w, BUNGEE, 520, 170));
      y += size * 0.95;
      g.fillText(w, 40, y);
    }
    g.fillStyle = INK; g.beginPath(); g.ellipse(430, 770, 80, 26, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = CREAM; g.lineWidth = 6; g.lineCap = 'round';
    for (const dy of [-18, 0, 18]) { g.beginPath(); g.moveTo(170, 770 + dy); g.lineTo(320, 770 + dy); g.stroke(); }
  } else {
    g.fillStyle = NAVY; g.fillRect(0, 0, 600, 860);
    for (let k = 0; k < 40; k++) {
      starPath(g, Math.random() * 600, Math.random() * 500, 4 + Math.random() * 8);
      g.fillStyle = 'rgba(241,232,214,0.6)'; g.fill();
    }
    // basketball
    g.fillStyle = '#e2703a'; g.beginPath(); g.arc(200, 300, 120, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 6;
    g.beginPath(); g.arc(200, 300, 120, 0, Math.PI * 2); g.moveTo(80, 300); g.lineTo(320, 300); g.moveTo(200, 180); g.lineTo(200, 420); g.stroke();
    g.beginPath(); g.arc(90, 300, 90, -1, 1); g.stroke();
    g.beginPath(); g.arc(310, 300, 90, Math.PI - 1, Math.PI + 1); g.stroke();
    // soccer ball
    g.fillStyle = CREAM; g.beginPath(); g.arc(420, 400, 100, 0, Math.PI * 2); g.fill();
    starPath(g, 420, 400, 38, 0.8); g.fillStyle = INK; g.fill();
    // softball
    g.fillStyle = MUSTARD; g.beginPath(); g.arc(300, 150, 70, 0, Math.PI * 2); g.fill();
    g.strokeStyle = RED; g.lineWidth = 4;
    g.beginPath(); g.arc(230, 150, 50, -0.9, 0.9); g.stroke();
    g.beginPath(); g.arc(370, 150, 50, Math.PI - 0.9, Math.PI + 0.9); g.stroke();
    g.fillStyle = MUSTARD;
    g.textAlign = 'center';
    let y = 560;
    for (const w of words) {
      const size = fit(g, w, BUNGEE, 520, 110);
      y += size * 0.95;
      g.fillText(w, 300, y);
    }
  }
  grain(g, 600, 860, 0.1, 9000);
  return c;
}

// ── Western paintings ───────────────────────────────────────
export function westernPainting(i) {
  const [c, g] = mk(800, 600);
  if (i % 2 === 0) {
    const sky = g.createLinearGradient(0, 0, 0, 400);
    sky.addColorStop(0, '#2b2d5c'); sky.addColorStop(0.55, RUST); sky.addColorStop(1, MUSTARD);
    g.fillStyle = sky; g.fillRect(0, 0, 800, 600);
    g.fillStyle = '#f6d27a'; g.beginPath(); g.arc(560, 330, 70, 0, Math.PI * 2); g.fill();
    poly(g, [[0, 420], [60, 300], [250, 300], [300, 420]], '#6e2c1c');
    poly(g, [[380, 420], [430, 340], [620, 340], [700, 420]], '#7d3521');
    poly(g, [[0, 400], [800, 390], [800, 600], [0, 600]], '#3a1d14');
    saguaro(g, 140, 520, 180, INK);
    saguaro(g, 650, 480, 110, INK);
    for (let k = 0; k < 1400; k++) {
      const y = Math.random() * 390;
      g.strokeStyle = `rgba(${Math.random() < 0.5 ? '255,210,140' : '120,40,40'},0.06)`;
      g.lineWidth = 3;
      g.beginPath();
      const x = Math.random() * 800;
      g.moveTo(x, y); g.lineTo(x + 20 + Math.random() * 30, y + (Math.random() - 0.5) * 6);
      g.stroke();
    }
  } else {
    const sky = g.createLinearGradient(0, 0, 0, 460);
    sky.addColorStop(0, '#0d1426'); sky.addColorStop(1, '#1f3b5c');
    g.fillStyle = sky; g.fillRect(0, 0, 800, 600);
    for (let k = 0; k < 120; k++) {
      g.fillStyle = `rgba(241,232,214,${Math.random() * 0.8})`;
      g.fillRect(Math.random() * 800, Math.random() * 420, 2, 2);
    }
    g.shadowColor = CREAM; g.shadowBlur = 40;
    starPath(g, 560, 170, 70); g.fillStyle = CREAM; g.fill();
    g.shadowBlur = 0;
    g.fillStyle = '#2a1a12';
    g.beginPath(); g.moveTo(0, 470);
    for (let x = 0; x <= 800; x += 40) g.lineTo(x, 460 + Math.sin(x * 0.01) * 18);
    g.lineTo(800, 600); g.lineTo(0, 600); g.fill();
    // windmill
    g.strokeStyle = INK; g.lineWidth = 5;
    g.beginPath(); g.moveTo(170, 480); g.lineTo(215, 240); g.lineTo(260, 480); g.moveTo(185, 400); g.lineTo(245, 400); g.moveTo(198, 330); g.lineTo(232, 330); g.stroke();
    g.fillStyle = INK;
    for (let k = 0; k < 14; k++) {
      g.save(); g.translate(215, 230); g.rotate((k / 14) * Math.PI * 2); g.fillRect(4, -5, 60, 10); g.restore();
    }
    poly(g, [[215, 230], [300, 220], [300, 245]], INK);
    for (let x = 330; x < 800; x += 70) { g.fillRect(x, 470, 6, 45); }
    g.fillRect(330, 480, 470, 4);
  }
  grain(g, 800, 600, 0.12, 12000);
  return c;
}

// ── Pennants ────────────────────────────────────────────────
export function pennant(text, color, textColor = CREAM) {
  const [c, g] = mk(600, 220);
  poly(g, [[0, 0], [600, 110], [0, 220]], color);
  g.fillStyle = textColor; g.fillRect(0, 0, 44, 220);
  g.save();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(600, 110); g.lineTo(0, 220); g.clip();
  g.fillStyle = textColor;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, text, BUNGEE, 360, 62);
  g.fillText(text, 240, 114);
  grain(g, 600, 220, 0.08, 1500);
  g.restore();
  return c;
}

// ── Jerseys (back view, in a shadow box) ────────────────────
const JERSEY_SHAPES = {
  hockey: [[225, 40], [110, 70], [10, 170], [40, 340], [150, 300], [150, 600], [450, 600], [450, 300], [560, 340], [590, 170], [490, 70], [375, 40]],
  short: [[230, 40], [120, 70], [30, 150], [70, 250], [150, 215], [150, 600], [450, 600], [450, 215], [530, 250], [570, 150], [480, 70], [370, 40]],
  tank: [[215, 40], [175, 40], [168, 120], [140, 210], [150, 600], [450, 600], [460, 210], [432, 120], [425, 40], [385, 40]],
};
export function jersey({ style = 'hockey', number = '00', colors = [RED, NAVY, CREAM] }, name) {
  const [body, trim, letters] = colors;
  const [c, g] = mk(600, 640);
  g.fillStyle = '#0f1414'; g.fillRect(0, 0, 600, 640);
  const pts = JERSEY_SHAPES[style === 'hockey' ? 'hockey' : style === 'basketball' ? 'tank' : 'short'];
  const shape = new Path2D();
  pts.forEach(([x, y], k) => (k ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.quadraticCurveTo(300, style === 'basketball' ? 150 : 95, pts[0][0], pts[0][1]);
  g.save();
  g.clip(shape);
  g.fillStyle = body; g.fillRect(0, 0, 600, 640);
  if (style === 'hockey') {
    g.fillStyle = trim; g.fillRect(0, 515, 600, 40); g.fillRect(0, 250, 150, 40); g.fillRect(450, 250, 150, 40);
    g.fillStyle = letters; g.fillRect(0, 560, 600, 14); g.fillRect(0, 295, 150, 12); g.fillRect(450, 295, 150, 12);
  } else if (style === 'ultimate') {
    g.save(); g.globalAlpha = 0.35; g.fillStyle = trim;
    for (let x = -600; x < 600; x += 70) poly(g, [[x, 640], [x + 30, 640], [x + 670, 0], [x + 640, 0]], trim);
    g.restore();
    g.fillStyle = trim; g.fillRect(140, 0, 22, 640); g.fillRect(438, 0, 22, 640);
    g.strokeStyle = letters; g.lineWidth = 5;
    g.beginPath(); g.ellipse(300, 520, 46, 14, -0.2, 0, Math.PI * 2); g.stroke();   // flying disc
    for (const dx of [-80, -95, -110]) { g.beginPath(); g.moveTo(300 + dx + 30, 525); g.lineTo(300 + dx, 530); g.stroke(); }
  } else if (style === 'soccer') {
    g.fillStyle = trim;
    for (let x = 175; x < 450; x += 70) g.fillRect(x, 0, 28, 640);
    g.fillStyle = body; g.fillRect(200, 110, 200, 330);   // number panel
  } else if (style === 'basketball') {
    g.fillStyle = trim; g.fillRect(140, 200, 24, 440); g.fillRect(436, 200, 24, 440);
  }
  g.fillStyle = 'rgba(0,0,0,0.15)'; g.fillRect(150, 0, 6, 640); g.fillRect(444, 0, 6, 640);
  g.restore();
  if (style === 'basketball') { g.lineWidth = 12; g.strokeStyle = trim; g.stroke(shape); }
  g.fillStyle = letters; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  fit(g, name, BUNGEE, 260, 46);
  g.fillText(name, 300, 170);
  if (style === 'ultimate') { g.font = `22px ${BUNGEE}`; g.fillText('ULTIMATE', 300, 205); }
  g.font = `210px ${BUNGEE}`;
  g.lineWidth = 12; g.strokeStyle = trim;
  g.strokeText(number, 300, 410);
  g.fillText(number, 300, 410);
  return c;
}

// ── Pinball ─────────────────────────────────────────────────
function bat(g, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = INK;
  g.beginPath();
  g.moveTo(0, 0);
  g.quadraticCurveTo(-20, -18, -52, -10); g.quadraticCurveTo(-40, -2, -44, 10); g.quadraticCurveTo(-30, 2, -24, 12);
  g.quadraticCurveTo(-12, 4, 0, 14);
  g.quadraticCurveTo(12, 4, 24, 12); g.quadraticCurveTo(30, 2, 44, 10); g.quadraticCurveTo(40, -2, 52, -10); g.quadraticCurveTo(20, -18, 0, 0);
  g.fill();
  g.restore();
}
function pumpkin(g, x, y, r) {
  g.fillStyle = '#e07b2a';
  for (const dx of [-0.45, 0.45, 0]) { g.beginPath(); g.ellipse(x + dx * r, y, r * 0.62, r * 0.85, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = '#2f6b3a'; g.fillRect(x - r * 0.08, y - r * 1.05, r * 0.16, r * 0.3);
  g.fillStyle = '#ffd35a';
  poly(g, [[x - r * 0.45, y - r * 0.15], [x - r * 0.2, y - r * 0.15], [x - r * 0.32, y - r * 0.4]], '#ffd35a');
  poly(g, [[x + r * 0.45, y - r * 0.15], [x + r * 0.2, y - r * 0.15], [x + r * 0.32, y - r * 0.4]], '#ffd35a');
  g.beginPath(); g.moveTo(x - r * 0.5, y + r * 0.2);
  for (let k = 0; k <= 6; k++) g.lineTo(x - r * 0.5 + k * r / 6, y + r * (k % 2 ? 0.3 : 0.45));
  g.lineTo(x + r * 0.5, y + r * 0.2); g.closePath(); g.fill();
}
function laserSword(g, x1, y1, x2, y2, col) {
  g.lineCap = 'round';
  g.shadowColor = col; g.shadowBlur = 30;
  g.strokeStyle = col; g.lineWidth = 16;
  g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
  g.shadowBlur = 0; g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.stroke();
  const a = Math.atan2(y2 - y1, x2 - x1);
  g.save(); g.translate(x1, y1); g.rotate(a); g.fillStyle = '#9aa0a6'; g.fillRect(-60, -9, 60, 18); g.fillStyle = INK; g.fillRect(-45, -9, 8, 18); g.restore();
}
function stars(g, w, h, n) {
  for (let k = 0; k < n; k++) { g.fillStyle = `rgba(241,232,214,${Math.random()})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
}

export function pinballBackglass(theme) {
  const [c, g] = mk(512, 640);
  const spooky = theme === 'halloween';
  if (spooky) {
    sunburst(g, 256, 340, 28, 700, '#2a1a33', '#3b2448');
    g.shadowColor = CREAM; g.shadowBlur = 50;
    g.fillStyle = '#f3e7c4'; g.beginPath(); g.arc(380, 300, 70, 0, Math.PI * 2); g.fill();
    g.shadowBlur = 0;
    bat(g, 150, 280, 1.2); bat(g, 300, 330, 0.8); bat(g, 420, 400, 0.6);
    g.fillStyle = '#1a1220'; g.beginPath(); g.moveTo(0, 640); g.quadraticCurveTo(256, 450, 512, 640); g.fill();
    g.fillStyle = '#6b6470';
    for (const [x, h] of [[90, 70], [410, 60]]) { g.beginPath(); g.roundRect(x - 28, 560 - h, 56, h + 40, [28, 28, 0, 0]); g.fill(); }
    pumpkin(g, 256, 530, 60);
  } else {
    g.fillStyle = '#070a18'; g.fillRect(0, 0, 512, 640);
    stars(g, 512, 640, 260);
    g.fillStyle = TEAL; g.beginPath(); g.arc(110, 330, 58, 0, Math.PI * 2); g.fill();
    g.strokeStyle = MUSTARD; g.lineWidth = 7; g.beginPath(); g.ellipse(110, 330, 100, 22, -0.3, 0, Math.PI * 2); g.stroke();
    g.shadowBlur = 40;
    for (const [x, col] of [[330, MUSTARD], [410, RED]]) { g.shadowColor = col; g.fillStyle = col; g.beginPath(); g.arc(x, 470, 36, 0, Math.PI * 2); g.fill(); }
    g.shadowBlur = 0;
    g.fillStyle = '#7a3a22'; g.beginPath(); g.moveTo(0, 520); g.quadraticCurveTo(160, 470, 300, 520); g.quadraticCurveTo(420, 560, 512, 500); g.lineTo(512, 640); g.lineTo(0, 640); g.fill();
    laserSword(g, 130, 600, 390, 300, RED);
    laserSword(g, 390, 600, 130, 300, '#3ff3ff');
  }
  const lines = spooky ? ['HAUNTED', 'HOLLOW'] : ['STAR', 'DUEL'];
  g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  lines.forEach((line, k) => {
    const y = 120 + k * 92;
    fit(g, line, BUNGEE, 440, 92);
    g.fillStyle = INK; g.fillText(line, 262, y + 6);
    g.lineWidth = 8; g.strokeStyle = spooky ? RED : NAVY; g.strokeText(line, 256, y);
    g.fillStyle = spooky ? '#f08a2c' : CREAM; g.fillText(line, 256, y);
  });
  g.font = `18px ${BUNGEE}`;
  g.fillStyle = CREAM;
  g.fillText(spooky ? 'SPOOKY SEASON · 1-4 PLAYERS' : 'A GALAXY OF HIGH SCORES', 256, 250);
  g.fillStyle = MUSTARD;
  for (let k = 0; k < 20; k++) {
    for (const [x, y] of [[16 + k * 25, 14], [16 + k * 25, 626]]) { g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill(); }
  }
  return c;
}

export function pinballPlayfield(theme) {
  const [c, g] = mk(360, 720);
  const spooky = theme === 'halloween';
  g.fillStyle = spooky ? '#2a1a33' : '#0b1030';
  g.fillRect(0, 0, 360, 720);
  if (!spooky) stars(g, 360, 720, 150);
  g.strokeStyle = CREAM; g.lineWidth = 6;
  g.beginPath(); g.arc(180, 180, 160, Math.PI, Math.PI * 2); g.stroke();
  g.beginPath(); g.arc(180, 180, 120, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
  for (const [x, y] of [[120, 250], [240, 250], [180, 320]]) {
    if (spooky) pumpkin(g, x, y, 28);
    else {
      g.fillStyle = CREAM; g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fill();
      g.fillStyle = x === 180 ? RED : TEAL; g.beginPath(); g.arc(x, y, 22, 0, Math.PI * 2); g.fill();
    }
  }
  const cols = spooky ? ['#f08a2c', '#b57bff', CREAM, '#7cff6b'] : [MUSTARD, RED, CREAM, '#3ff3ff'];
  for (let k = 0; k < 9; k++) {
    g.save(); g.translate(60 + (k % 3) * 120, 420 + Math.floor(k / 3) * 40); g.rotate(Math.PI);
    poly(g, [[0, -12], [12, 10], [-12, 10]], cols[k % 4]); g.restore();
  }
  poly(g, [[40, 560], [40, 620], [100, 640]], CREAM);
  poly(g, [[320, 560], [320, 620], [260, 640]], CREAM);
  g.fillStyle = MUSTARD;
  for (const [x, a] of [[120, 0.4], [240, -0.4]]) {
    g.save(); g.translate(x, 660); g.rotate(a); g.beginPath(); g.roundRect(-45, -9, 90, 18, 9); g.fill(); g.restore();
  }
  g.fillStyle = 'rgba(241,232,214,0.85)';
  g.textAlign = 'center';
  g.font = `26px ${BUNGEE}`;
  g.fillText(spooky ? 'HAUNTED HOLLOW' : 'STAR DUEL', 180, 380);
  return c;
}

// ── Vintage signs ───────────────────────────────────────────
function aged(g, w, h) {
  for (let k = 0; k < 30; k++) {
    g.fillStyle = `rgba(110,60,30,${0.1 + Math.random() * 0.3})`;
    const x = Math.random() < 0.5 ? Math.random() * 40 : w - Math.random() * 40;
    g.beginPath(); g.arc(Math.random() < 0.5 ? x : Math.random() * w, Math.random() * h, 2 + Math.random() * 7, 0, Math.PI * 2); g.fill();
  }
  grain(g, w, h, 0.12, (w * h) / 60);
}
function eye(g, x, y, w, iris) {
  g.fillStyle = '#f4ecd8';
  g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x, y - w * 0.8, x + w, y); g.quadraticCurveTo(x, y + w * 0.8, x - w, y); g.fill();
  g.fillStyle = iris; g.beginPath(); g.arc(x, y, w * 0.38, 0, Math.PI * 2); g.fill();
  g.fillStyle = INK; g.beginPath(); g.arc(x, y, w * 0.16, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#3a2016'; g.lineWidth = 5;
  g.beginPath(); g.moveTo(x - w, y - w * 0.55); g.quadraticCurveTo(x, y - w * 1.05, x + w, y - w * 0.6); g.stroke();
}
export function eyeSign() {
  const [c, g] = mk(300, 1000);
  g.fillStyle = TEAL; g.fillRect(0, 0, 300, 1000);
  g.strokeStyle = CREAM; g.lineWidth = 6; g.strokeRect(14, 14, 272, 972); g.lineWidth = 2; g.strokeRect(26, 26, 248, 948);
  g.fillStyle = CREAM; g.textAlign = 'center';
  g.font = `italic 44px ${SERIF}`; g.fillText('Eyes', 150, 90);
  g.font = `22px ${BUNGEE}`; g.fillText('EXAMINED', 150, 125);
  const irises = ['#5b3a1f', '#2d6f8f', '#3f7a45', '#5b3a1f', '#7a5a2a', '#2d6f8f'];
  irises.forEach((col, k) => { const y = 200 + k * 115; eye(g, 95, y, 44, col); eye(g, 205, y, 44, col); });
  g.fillStyle = CREAM; g.font = `64px ${BUNGEE}`; g.fillText('EYES', 150, 940);
  aged(g, 300, 1000);
  return c;
}
export function baitSign() {
  const [c, g] = mk(512, 512);
  g.fillStyle = CREAM; g.beginPath(); g.arc(256, 256, 256, 0, Math.PI * 2); g.fill();
  g.fillStyle = RED; g.beginPath(); g.arc(256, 256, 222, 0, Math.PI * 2); g.fill();
  g.strokeStyle = CREAM; g.lineWidth = 5; g.beginPath(); g.arc(256, 256, 205, 0, Math.PI * 2); g.stroke();
  g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
  g.font = `96px ${BUNGEE}`; g.fillText('LIVE', 256, 200);
  g.fillText('BAIT', 256, 400);
  g.fillStyle = NAVY; g.beginPath(); g.ellipse(240, 270, 95, 36, 0, 0, Math.PI * 2); g.fill();
  poly(g, [[320, 270], [385, 225], [385, 315]], NAVY);
  g.fillStyle = CREAM; g.beginPath(); g.arc(180, 262, 7, 0, Math.PI * 2); g.fill();
  g.font = `22px ${BUNGEE}`; g.fillText('★ RIVER RAT ★', 256, 460);
  aged(g, 512, 512);
  return c;
}
export function marqueeSign(text, sub = '') {
  const [c, g] = mk(1024, 256);
  g.fillStyle = NAVY; g.fillRect(0, 0, 1024, 256);
  g.strokeStyle = MUSTARD; g.lineWidth = 10; g.strokeRect(30, 30, 964, 196);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, text, BUNGEE, 760, 110);
  g.fillStyle = RED; g.fillText(text, 518, sub ? 116 : 134);
  g.fillStyle = CREAM; g.fillText(text, 512, sub ? 110 : 128);
  if (sub) { g.font = `26px ${BUNGEE}`; g.fillStyle = MUSTARD; g.fillText(sub, 512, 190); }
  for (const x of [85, 939]) { starPath(g, x, 128, 34); g.fillStyle = MUSTARD; g.fill(); }
  aged(g, 1024, 256);
  return c;
}

// ── VHS corner ──────────────────────────────────────────────
const VHS_TITLES = ['RIVER RAT', 'HAT TRICK', 'LONE STAR', 'GOOD BOY', 'NIGHT SHIFT', 'BANK SHOT', 'PIT STOP', 'INK & THREAD', 'FULL TILT', 'HAUNTED HOLLOW',
  'STAR DUEL', 'OVERTIME', 'LAYOUT D', 'BIG SKY', 'SUDDEN DEATH', 'WALK-INS', 'THE BREAK', 'FETCH', 'TEXAS TWO-STEP', 'FACE OFF', 'SPIRIT GAME', 'HIGH SCORE'];
const SPINE_COLS = [RED, NAVY, TEAL, MUSTARD, CREAM, INK, RUST, '#f7f4ee', '#2f6b3a'];
// One shelf's worth of VHS spines side by side.
export function vhsRow(seed, count = 38) {
  const [c, g] = mk(Math.round(count * 27), 150);
  const rand = mulberryLocal(seed);
  const w = c.width / count;
  for (let k = 0; k < count; k++) {
    const bg = SPINE_COLS[Math.floor(rand() * SPINE_COLS.length)];
    const fg = [CREAM, '#f7f4ee', MUSTARD].includes(bg) ? INK : CREAM;
    const x = k * w;
    g.fillStyle = bg; g.fillRect(x, 0, w - 1.5, 150);
    g.fillStyle = fg; g.fillRect(x, 8, w - 1.5, 10);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w - 2.5, 0, 1, 150);
    g.save(); g.translate(x + w / 2, 80); g.rotate(-Math.PI / 2);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `${Math.floor(w * 0.5)}px ${BUNGEE}`;
    g.fillText(VHS_TITLES[Math.floor(rand() * VHS_TITLES.length)], 0, 0, 115);
    g.restore();
  }
  grain(g, c.width, 150, 0.1, 3000);
  return c;
}
function mulberryLocal(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function vhsSpine(i) {
  const [c, g] = mk(64, 256);
  const bg = SPINE_COLS[i % SPINE_COLS.length];
  const fg = [CREAM, '#f7f4ee', MUSTARD].includes(bg) ? INK : CREAM;
  g.fillStyle = bg; g.fillRect(0, 0, 64, 256);
  g.fillStyle = fg; g.fillRect(0, 14, 64, 16);
  g.save(); g.translate(32, 140); g.rotate(-Math.PI / 2);
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `26px ${BUNGEE}`;
  g.fillText(VHS_TITLES[i % VHS_TITLES.length], 0, 0, 200);
  g.restore();
  return c;
}
export function flipClock(h, m) {
  const [c, g] = mk(256, 128);
  g.fillStyle = '#e9e0cc'; g.fillRect(0, 0, 256, 128);
  [[h, 14], [m, 134]].forEach(([v, x]) => {
    g.fillStyle = '#141414'; g.beginPath(); g.roundRect(x, 14, 108, 100, 10); g.fill();
    g.fillStyle = '#f1ece0'; g.font = 'bold 76px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(v).padStart(2, '0'), x + 54, 68);
    g.fillStyle = '#e9e0cc'; g.fillRect(x, 62, 108, 3);
  });
  return c;
}
export function mushroomPrint() {
  const [c, g] = mk(600, 800);
  g.fillStyle = '#f2ebdb'; g.fillRect(0, 0, 600, 800);
  g.strokeStyle = '#2a2522'; g.fillStyle = '#2a2522'; g.lineWidth = 3;
  for (let k = 0; k < 9; k++) {
    const x = 110 + (k % 3) * 190, base = 250 + Math.floor(k / 3) * 220;
    const h = 90 + (k * 37) % 60, w = 40 + (k * 23) % 50;
    g.beginPath(); g.moveTo(x - 8, base); g.lineTo(x - 5, base - h); g.lineTo(x + 5, base - h); g.lineTo(x + 8, base); g.closePath(); g.stroke();
    g.beginPath();
    if (k % 3 === 1) { g.moveTo(x - w * 0.6, base - h); g.lineTo(x, base - h - w * 1.1); g.lineTo(x + w * 0.6, base - h); }
    else g.ellipse(x, base - h, w, w * (k % 2 ? 0.45 : 0.6), 0, Math.PI, Math.PI * 2);
    g.closePath(); g.stroke();
    for (let l = -w + 8; l < w - 4; l += 8) { g.beginPath(); g.moveTo(x + l * 0.7, base - h); g.lineTo(x + l * 0.2, base - h + 8); g.stroke(); }
    if (k % 4 === 0) for (let d = 0; d < 5; d++) { g.beginPath(); g.arc(x - w * 0.5 + d * w * 0.25, base - h - w * 0.3 + (d % 2) * 8, 4, 0, Math.PI * 2); g.fill(); }
  }
  g.textAlign = 'center'; g.font = `italic 42px ${SERIF}`; g.fillText('Fungi of the Hill Country', 300, 760);
  grain(g, 600, 800, 0.06, 6000);
  return c;
}
export function mothFrame() {
  const [c, g] = mk(600, 800);
  g.fillStyle = '#f2ebdb'; g.fillRect(0, 0, 600, 800);
  [[300, 190, '#b08a5a'], [300, 420, '#8a6a4a'], [300, 640, '#c9a26a']].forEach(([x, y, col]) => {
    for (const s of [-1, 1]) {
      g.fillStyle = col;
      g.beginPath(); g.ellipse(x + s * 70, y - 20, 85, 50, s * -0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#6b4a2a';
      g.beginPath(); g.ellipse(x + s * 55, y + 40, 55, 38, s * 0.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = CREAM; g.beginPath(); g.arc(x + s * 80, y - 20, 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK; g.beginPath(); g.arc(x + s * 80, y - 20, 7, 0, Math.PI * 2); g.fill();
      g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 50); g.quadraticCurveTo(x + s * 20, y - 90, x + s * 40, y - 95); g.stroke();
    }
    g.fillStyle = '#3a2a1c'; g.beginPath(); g.ellipse(x, y + 5, 12, 55, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#b0b0b0'; g.beginPath(); g.arc(x, y - 30, 4, 0, Math.PI * 2); g.fill();
  });
  grain(g, 600, 800, 0.06, 6000);
  return c;
}

// ── Photo booth ─────────────────────────────────────────────
export function photoStrip(images, date = '') {
  const [c, g] = mk(240, 900);
  g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, 240, 900);
  images.forEach((img, k) => {
    const x = 16, y = 16 + k * 206, w = 208, h = 194;
    g.save();
    g.beginPath(); g.rect(x, y, w, h); g.clip();
    // Photos get a light vintage tint and fill the frame; designs (fit: 'contain') show whole, untinted
    const contain = img.fit === 'contain';
    if (contain) { g.fillStyle = '#1b1b1b'; g.fillRect(x, y, w, h); }
    else g.filter = 'sepia(0.3) contrast(1.05) saturate(0.9)';
    const s = (contain ? Math.min : Math.max)(w / img.width, h / img.height);
    g.drawImage(img, x + w / 2 - (img.width * s) / 2, y + h / 2 - (img.height * s) / 2, img.width * s, img.height * s);
    g.filter = 'none';
    g.restore();
  });
  g.fillStyle = RED; g.textAlign = 'center'; g.font = `18px ${BUNGEE}`;
  g.fillText(date, 120, 880);
  return c;
}
// A title card for a photo-strip slot (the same size as a strip photo)
export function stripCard(lines) {
  const [c, g] = mk(416, 388);
  g.fillStyle = INK; g.fillRect(0, 0, 416, 388);
  g.strokeStyle = MUSTARD; g.lineWidth = 6; g.strokeRect(18, 18, 380, 352);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const colors = [CREAM, MUSTARD, RED];
  const gap = 88, top = 194 - ((lines.length - 1) * gap) / 2;
  lines.forEach((line, i) => {
    g.font = `${i === 0 ? 46 : 40}px ${BUNGEE}`;
    g.fillStyle = colors[i % colors.length];
    g.fillText(line, 208, top + i * gap, 340);
  });
  g.fillStyle = MUSTARD; g.font = `26px ${BUNGEE}`;
  g.fillText('★', 208, 340);
  return c;
}
export function boothSign() {
  const [c, g] = mk(1024, 300);
  g.fillStyle = RED; g.fillRect(0, 0, 1024, 300);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `150px ${BUNGEE}`; g.fillStyle = INK; g.fillText('PHOTOS', 520, 128);
  g.fillStyle = CREAM; g.fillText('PHOTOS', 512, 120);
  g.font = `34px ${BUNGEE}`; g.fillStyle = MUSTARD; g.fillText('★ 4 POSES ★', 512, 240);
  aged(g, 1024, 300);
  return c;
}

// ── Jukebox faces ───────────────────────────────────────────
export function recordLabel() {
  const [c, g] = mk(256, 256);
  g.fillStyle = '#0d0d0d'; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
  g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 1;
  for (let r = 50; r < 126; r += 4) { g.beginPath(); g.arc(128, 128, r, 0, Math.PI * 2); g.stroke(); }
  g.fillStyle = RED; g.beginPath(); g.arc(128, 128, 44, 0, Math.PI * 2); g.fill();
  g.fillStyle = CREAM; g.textAlign = 'center'; g.font = `11px ${BUNGEE}`;
  g.fillText('RIVER RAT', 128, 112); g.fillText('RECORDS', 128, 152);
  g.fillStyle = '#0d0d0d'; g.beginPath(); g.arc(128, 128, 5, 0, Math.PI * 2); g.fill();
  return c;
}
export function jukeboxCards(titles) {
  const [c, g] = mk(768, 200);
  g.fillStyle = '#2a160e'; g.fillRect(0, 0, 768, 200);
  titles.slice(0, 6).forEach((title, k) => {
    const x = 14 + (k % 3) * 250, y = 14 + Math.floor(k / 3) * 92;
    g.fillStyle = CREAM; g.fillRect(x, y, 240, 82);
    g.fillStyle = RED; g.fillRect(x, y, 240, 8); g.fillRect(x, y + 74, 240, 8);
    g.fillStyle = NAVY; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `16px ${BUNGEE}`; g.fillText(`${'AB'[Math.floor(k / 3)]}${(k % 3) + 1}`, x + 22, y + 41);
    fit(g, title.toUpperCase(), BUNGEE, 190, 17);
    g.fillText(title.toUpperCase(), x + 132, y + 41);
  });
  return c;
}
export function jukeboxGrille() {
  const [c, g] = mk(512, 360);
  g.fillStyle = '#5a1418'; g.fillRect(0, 0, 512, 360);
  grain(g, 512, 360, 0.15, 8000);
  g.strokeStyle = '#c9a24a'; g.lineWidth = 6;
  for (let x = -360; x < 512; x += 48) {
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 360, 360); g.stroke();
    g.beginPath(); g.moveTo(x + 360, 0); g.lineTo(x, 360); g.stroke();
  }
  g.fillStyle = '#c9a24a'; g.beginPath(); g.arc(256, 180, 46, 0, Math.PI * 2); g.fill();
  starPath(g, 256, 180, 32); g.fillStyle = RED; g.fill();
  return c;
}
export function kibbleLabel(name) {
  const [c, g] = mk(256, 360);
  g.fillStyle = '#b8905a'; g.fillRect(0, 0, 256, 360);
  grain(g, 256, 360, 0.15, 4000);
  g.fillStyle = RED; g.fillRect(0, 90, 256, 110);
  g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `44px ${BUNGEE}`; g.fillText('KIBBLE', 128, 145);
  g.fillStyle = NAVY;
  g.beginPath(); g.arc(128, 270, 26, 0, Math.PI * 2); g.fill();
  for (const [dx, dy] of [[-34, -34], [-12, -48], [12, -48], [34, -34]]) { g.beginPath(); g.arc(128 + dx, 270 + dy, 11, 0, Math.PI * 2); g.fill(); }
  g.font = `italic 22px ${SERIF}`; g.fillText(`for ${name}`, 128, 330);
  return c;
}

// ── Pool balls (equirectangular) ────────────────────────────
const BALL_COLORS = ['#f6f1e4', '#f2c318', '#1d4fa0', '#d62828', '#5b2a86', '#f07f13', '#1c7c3a', '#7a1f1f', '#111111'];
export function poolBall(n) {
  const [c, g] = mk(128, 64);
  const stripe = n > 8;
  const col = BALL_COLORS[stripe ? n - 8 : n];
  g.fillStyle = stripe ? BALL_COLORS[0] : col;
  g.fillRect(0, 0, 128, 64);
  if (stripe) { g.fillStyle = col; g.fillRect(0, 18, 128, 28); }
  if (n > 0) {
    for (const x of [32, 96]) {
      g.fillStyle = BALL_COLORS[0]; g.beginPath(); g.ellipse(x, 32, 11, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = INK; g.font = 'bold 13px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(n), x, 33);
    }
  }
  return c;
}

// ── Tiffany stained glass (wraps a hemisphere: top of canvas = top of shade) ──
export function tiffanyGlass() {
  const [c, g] = mk(512, 256);
  const bands = [[0, 70, ['#2f6b3a', '#3f8a4a', '#1f4a28']], [70, 180, ['#d9892b', '#e3a531', '#c46a1f']], [180, 256, ['#1f5f5b', '#2d7f79', '#d9892b']]];
  for (const [y0, y1, cols] of bands) {
    for (let x = 0; x < 512; x += 32) {
      g.fillStyle = cols[Math.floor(Math.random() * cols.length)];
      g.fillRect(x, y0, 32, y1 - y0);
    }
  }
  for (let k = 0; k < 8; k++) {
    const x = 32 + k * 64, y = 125;
    for (let p = 0; p < 6; p++) {
      const a = (p / 6) * Math.PI * 2;
      g.fillStyle = k % 2 ? RED : '#9c2a3a';
      g.beginPath(); g.ellipse(x + Math.cos(a) * 16, y + Math.sin(a) * 16, 12, 8, a, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = MUSTARD; g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2); g.fill();
  }
  g.strokeStyle = '#1b140e'; g.lineWidth = 4;
  for (let x = 0; x <= 512; x += 32) { g.beginPath(); g.moveTo(x + (Math.random() - 0.5) * 6, 0); g.lineTo(x, 256); g.stroke(); }
  for (const y of [70, 100, 150, 180, 220]) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  return c;
}

// ── Leaves ──────────────────────────────────────────────────
export function monsteraLeaf() {
  const [c, g] = mk(512, 512);
  const leaf = new Path2D();
  leaf.moveTo(256, 480);
  leaf.bezierCurveTo(80, 520, -10, 260, 110, 100);
  leaf.bezierCurveTo(170, 20, 240, 30, 256, 80);
  leaf.bezierCurveTo(272, 30, 342, 20, 402, 100);
  leaf.bezierCurveTo(522, 260, 432, 520, 256, 480);
  const grad = g.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, '#3c8048'); grad.addColorStop(1, '#1d4a29');
  g.fillStyle = grad;
  g.fill(leaf);
  g.strokeStyle = 'rgba(160,210,150,0.45)';
  g.lineWidth = 7;
  g.beginPath(); g.moveTo(256, 480); g.lineTo(256, 90); g.stroke();
  g.lineWidth = 3;
  for (let k = 0; k < 7; k++) {
    const y = 140 + k * 48;
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(256, y + 20); g.quadraticCurveTo(256 + s * 90, y, 256 + s * 220, y - 30); g.stroke(); }
  }
  // Fenestrations: slits from the edge and holes by the midrib
  g.globalCompositeOperation = 'destination-out';
  g.lineCap = 'round';
  for (let k = 0; k < 6; k++) {
    const y = 165 + k * 50;
    for (const s of [-1, 1]) {
      g.lineWidth = 12 + (k % 2) * 4;
      g.beginPath(); g.moveTo(256 + s * 300, y - 60); g.lineTo(256 + s * (60 + (k % 3) * 12), y); g.stroke();
      g.beginPath(); g.ellipse(256 + s * 36, y - 30, 7, 15, s * 0.4, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalCompositeOperation = 'source-over';
  return c;
}

export function pothosLeaf() {
  const [c, g] = mk(128, 128);
  const leaf = new Path2D();
  leaf.moveTo(64, 118);
  leaf.bezierCurveTo(8, 104, 2, 44, 64, 8);
  leaf.bezierCurveTo(126, 44, 120, 104, 64, 118);
  g.fillStyle = '#3d8a3a';
  g.fill(leaf);
  g.save();
  g.clip(leaf);
  g.strokeStyle = 'rgba(222,222,120,0.55)';
  g.lineCap = 'round';
  for (let k = 0; k < 5; k++) {
    g.lineWidth = 3 + Math.random() * 6;
    g.beginPath(); g.moveTo(64, 110); g.quadraticCurveTo(Math.random() * 128, 60, Math.random() * 128, Math.random() * 40); g.stroke();
  }
  g.restore();
  g.strokeStyle = 'rgba(200,230,160,0.6)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(64, 116); g.lineTo(64, 16); g.stroke();
  return c;
}

// ── Pit rug + little board game ─────────────────────────────
export function shagRug() {
  const [c, g] = mk(512, 512);
  const rings = [CREAM, RUST, MUSTARD, CREAM, TEAL, RUST, CREAM];
  rings.forEach((col, k) => {
    g.fillStyle = col;
    g.beginPath(); g.arc(256, 256, 256 - k * 34, 0, Math.PI * 2); g.fill();
  });
  for (let i = 0; i < 20000; i++) {
    const a = Math.random() * Math.PI * 2, r = Math.random() * 256;
    g.fillStyle = `rgba(${Math.random() < 0.5 ? '0,0,0' : '255,255,255'},0.1)`;
    g.fillRect(256 + Math.cos(a) * r, 256 + Math.sin(a) * r, 2, 3);
  }
  return c;
}

export function checkerboard() {
  const [c, g] = mk(256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
    g.fillStyle = (x + y) % 2 ? INK : RED;
    g.fillRect(x * 32, y * 32, 32, 32);
  }
  for (let k = 0; k < 14; k++) {
    const x = Math.floor(Math.random() * 8), y = Math.floor(Math.random() * 8);
    g.fillStyle = k % 2 ? CREAM : '#333';
    g.beginPath(); g.arc(x * 32 + 16, y * 32 + 16, 11, 0, Math.PI * 2); g.fill();
  }
  return c;
}

export function dogMat(name) {
  const [c, g] = mk(512, 256);
  g.fillStyle = RED; g.beginPath(); g.roundRect(0, 0, 512, 256, 40); g.fill();
  g.strokeStyle = CREAM; g.lineWidth = 8; g.setLineDash([18, 12]);
  g.beginPath(); g.roundRect(18, 18, 476, 220, 30); g.stroke();
  g.fillStyle = CREAM; g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, name.toUpperCase(), BUNGEE, 420, 64);
  g.fillText(name.toUpperCase(), 256, 132);
  return c;
}

// ── Persian-style rugs (four colourways from the studio palette) ──
const RUG_SETS = [
  { field: '#8f1d24', border: NAVY, accent: MUSTARD, light: CREAM },
  { field: NAVY, border: '#8f1d24', accent: MUSTARD, light: CREAM },
  { field: TEAL, border: RUST, accent: CREAM, light: MUSTARD },
  { field: RUST, border: '#3a2016', accent: TEAL, light: CREAM },
];
const diamond = (g, x, y, rx, ry, col) => poly(g, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]], col);
export function orientalRug(seed) {
  const [c, g] = mk(512, 768);
  const p = RUG_SETS[seed % RUG_SETS.length];
  const x0 = 16, y0 = 30, w = 480, h = 708, band = 46;
  g.strokeStyle = '#e8dfcc'; g.lineWidth = 2;
  for (let x = x0 + 3; x < x0 + w; x += 6) {
    g.beginPath(); g.moveTo(x, 6); g.lineTo(x, y0); g.moveTo(x, y0 + h); g.lineTo(x, 762); g.stroke();
  }
  g.fillStyle = p.border; g.fillRect(x0, y0, w, h);
  for (let x = x0 + band / 2; x < x0 + w - 10; x += 28) { diamond(g, x, y0 + band / 2, 10, 12, p.accent); diamond(g, x, y0 + h - band / 2, 10, 12, p.accent); }
  for (let y = y0 + band / 2 + 28; y < y0 + h - band; y += 28) { diamond(g, x0 + band / 2, y, 12, 10, p.accent); diamond(g, x0 + w - band / 2, y, 12, 10, p.accent); }
  g.strokeStyle = p.light; g.lineWidth = 3;
  g.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
  g.strokeRect(x0 + band, y0 + band, w - 2 * band, h - 2 * band);
  const fx = x0 + band + 4, fy = y0 + band + 4, fw = w - 2 * band - 8, fh = h - 2 * band - 8;
  g.fillStyle = p.field; g.fillRect(fx, fy, fw, fh);
  for (let y = fy + 18; y < fy + fh; y += 36) for (let x = fx + 18; x < fx + fw; x += 36) {
    diamond(g, x, y, 7, 7, 'rgba(0,0,0,0.22)');
    g.fillStyle = p.accent; g.beginPath(); g.arc(x, y, 2.5, 0, Math.PI * 2); g.fill();
  }
  const cx = 256, cy = 384;
  diamond(g, cx, cy, 140, 210, p.border);
  diamond(g, cx, cy, 120, 182, p.light);
  diamond(g, cx, cy, 100, 155, p.field);
  diamond(g, cx, cy, 62, 98, p.accent);
  diamond(g, cx, cy, 36, 58, p.border);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    g.fillStyle = p.light; g.beginPath(); g.ellipse(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 9, 5, a, 0, Math.PI * 2); g.fill();
  }
  for (const [x, y, sx, sy] of [[fx, fy, 1, 1], [fx + fw, fy, -1, 1], [fx, fy + fh, 1, -1], [fx + fw, fy + fh, -1, -1]]) {
    poly(g, [[x, y], [x + sx * 110, y], [x, y + sy * 110]], p.border);
    poly(g, [[x, y], [x + sx * 70, y], [x, y + sy * 70]], p.accent);
  }
  grain(g, 512, 768, 0.14, 16000);
  for (let k = 0; k < 6; k++) {
    const rg = g.createRadialGradient(Math.random() * 512, Math.random() * 768, 0, 256, 384, 300);
    rg.addColorStop(0, 'rgba(255,240,220,0.06)'); rg.addColorStop(1, 'rgba(255,240,220,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 512, 768);
  }
  return c;
}

// ── Stained glass ('arch' panel, 'transom' fan light) ───────
const GLASS = [RED, MUSTARD, TEAL, '#2f6b3a', CREAM, NAVY, '#d9892b', '#8ecae6'];
export function stainedGlass(kind, seed = 1) {
  const rand = mulberryLocal(seed * 17 + 3);
  const lead = '#15100c';
  if (kind === 'transom') {
    const [c, g] = mk(1024, 128);
    for (let p = 0; p < 4; p++) {
      const x0 = p * 256, cx = x0 + 128;
      for (let k = 0; k < 9; k++) {
        const a0 = Math.PI + (k / 9) * Math.PI, a1 = Math.PI + ((k + 1) / 9) * Math.PI;
        g.beginPath(); g.moveTo(cx, 128); g.arc(cx, 128, 170, a0, a1); g.closePath();
        g.fillStyle = k % 2 ? MUSTARD : (p % 2 ? RED : TEAL); g.fill();
        g.strokeStyle = lead; g.lineWidth = 5; g.stroke();
      }
      g.fillStyle = CREAM; g.beginPath(); g.arc(cx, 128, 34, Math.PI, Math.PI * 2); g.fill();
      g.stroke();
      g.strokeRect(x0, 0, 256, 128);
    }
    return c;
  }
  if (kind === 'portfolio') return portfolioWindow(rand);
  const [c, g] = mk(384, 576);
  const arch = new Path2D();
  arch.moveTo(8, 568); arch.lineTo(8, 192); arch.arc(192, 192, 184, Math.PI, 0); arch.lineTo(376, 568); arch.closePath();
  g.save();
  g.clip(arch);
  const cols = 6, rows = 9, cw = 384 / cols, ch = 576 / rows;
  const pts = [];
  for (let i = 0; i <= cols; i++) {
    pts.push([]);
    for (let j = 0; j <= rows; j++) {
      const jx = i > 0 && i < cols ? (rand() - 0.5) * cw * 0.6 : 0;
      const jy = j > 0 && j < rows ? (rand() - 0.5) * ch * 0.6 : 0;
      pts[i].push([i * cw + jx, j * ch + jy]);
    }
  }
  const bgCols = ['#8ecae6', CREAM, '#b8d8c8', '#e9dcb8'];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const q = [pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]];
    poly(g, q, bgCols[Math.floor(rand() * bgCols.length)]);
    g.strokeStyle = lead; g.lineWidth = 5; g.stroke();
  }
  g.lineWidth = 7; g.strokeStyle = lead;
  if (seed % 2) {
    // Lone star with rays
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      g.beginPath(); g.moveTo(192, 250); g.lineTo(192 + Math.cos(a) * 240, 250 + Math.sin(a) * 240); g.stroke();
    }
    starPath(g, 192, 250, 110, 0.42); g.fillStyle = RED; g.fill(); g.stroke();
    starPath(g, 192, 250, 50, 0.42); g.fillStyle = MUSTARD; g.fill(); g.stroke();
  } else {
    // Tulips
    g.strokeStyle = '#2f6b3a'; g.lineWidth = 12;
    g.beginPath(); g.moveTo(192, 568); g.quadraticCurveTo(180, 400, 192, 250); g.stroke();
    for (const s of [-1, 1]) {
      g.fillStyle = '#2f6b3a'; g.beginPath(); g.ellipse(192 + s * 55, 430, 22, 70, s * 0.6, 0, Math.PI * 2); g.fill();
      g.strokeStyle = lead; g.lineWidth = 6; g.stroke();
    }
    for (const [dx, col] of [[-38, RED], [38, RED], [0, MUSTARD]]) {
      g.fillStyle = col; g.beginPath(); g.ellipse(192 + dx, 215, 34, 62, dx / 120, 0, Math.PI * 2); g.fill();
      g.strokeStyle = lead; g.lineWidth = 6; g.stroke();
    }
  }
  g.restore();
  g.strokeStyle = lead; g.lineWidth = 14; g.stroke(arch);
  return c;
}

// ── Foster's portrait: a black Lab, old-master style ────────
export function labPortrait() {
  const [c, g] = mk(800, 1000);
  const bg = g.createRadialGradient(360, 360, 40, 400, 500, 720);
  bg.addColorStop(0, '#34544c'); bg.addColorStop(1, '#0b1311');
  g.fillStyle = bg; g.fillRect(0, 0, 800, 1000);
  // Red velvet drape
  for (let k = 0; k < 5; k++) {
    const x = 560 + k * 52;
    const grad = g.createLinearGradient(x, 0, x + 52, 0);
    grad.addColorStop(0, '#4a0c10'); grad.addColorStop(0.5, '#a3232c'); grad.addColorStop(1, '#4a0c10');
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x - 20, 300, x + 30, 600, x - 10 + k * 8, 1000); g.lineTo(x + 70 + k * 8, 1000); g.bezierCurveTo(x + 80, 600, x + 30, 300, x + 60, 0); g.fill();
  }
  g.fillStyle = '#3a2016'; g.fillRect(0, 910, 800, 90);
  g.fillStyle = 'rgba(217,179,106,0.4)'; g.fillRect(0, 910, 800, 4);
  const fur = '#0e0e10';
  g.fillStyle = fur;
  g.beginPath(); g.moveTo(160, 1000); g.bezierCurveTo(170, 760, 260, 640, 400, 630); g.bezierCurveTo(540, 640, 630, 760, 640, 1000); g.fill();
  g.beginPath(); g.moveTo(285, 720); g.bezierCurveTo(280, 560, 520, 560, 515, 720); g.fill();
  g.beginPath(); g.ellipse(400, 420, 150, 140, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#141416'; g.beginPath(); g.ellipse(400, 545, 96, 82, 0, 0, Math.PI * 2); g.fill();
  for (const s of [-1, 1]) {
    g.fillStyle = '#09090a';
    g.beginPath(); g.moveTo(400 + s * 105, 320); g.bezierCurveTo(400 + s * 205, 345, 400 + s * 205, 520, 400 + s * 150, 600); g.bezierCurveTo(400 + s * 120, 570, 400 + s * 100, 450, 400 + s * 88, 350); g.fill();
  }
  // Sheen: soft highlights and painterly strokes that follow the form
  for (const [x, y, r, a] of [[370, 330, 130, 0.2], [400, 505, 70, 0.14], [400, 820, 200, 0.12], [290, 450, 60, 0.1], [510, 450, 60, 0.1]]) {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, `rgba(140,150,170,${a})`); rg.addColorStop(1, 'rgba(140,150,170,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 800, 1000);
  }
  for (let k = 0; k < 900; k++) {
    const onHead = k % 2 === 0;
    const cx = onHead ? 400 : 400, cy = onHead ? 420 : 820;
    const a = Math.random() * Math.PI * 2, rr = Math.random() * (onHead ? 140 : 220);
    const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * (onHead ? 1 : 0.8);
    g.strokeStyle = `rgba(${90 + Math.random() * 40},${95 + Math.random() * 40},${110 + Math.random() * 40},${0.04 + Math.random() * 0.06})`;
    g.lineWidth = 2 + Math.random() * 3;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 14, y + Math.sin(a) * 14); g.stroke();
  }
  // Collar and tag
  g.strokeStyle = RED; g.lineWidth = 32;
  g.beginPath(); g.ellipse(400, 665, 128, 38, 0, 0.15, Math.PI - 0.15); g.stroke();
  g.fillStyle = '#d9b36a'; g.beginPath(); g.arc(400, 720, 22, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#7a5a2a'; g.font = `22px ${BUNGEE}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 400, 722);
  // Eyes
  for (const s of [-1, 1]) {
    const x = 400 + s * 62, y = 430;
    g.fillStyle = '#2a1508'; g.beginPath(); g.ellipse(x, y, 24, 16, s * 0.15, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#6b3a14'; g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#050505'; g.beginPath(); g.arc(x, y, 6.5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.beginPath(); g.arc(x - 4, y - 5, 3.5, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(150,150,165,0.25)'; g.lineWidth = 4;
    g.beginPath(); g.arc(x, y - 6, 30, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
  }
  // Nose and mouth
  g.fillStyle = '#040404';
  g.beginPath(); g.moveTo(363, 530); g.quadraticCurveTo(400, 505, 437, 530); g.quadraticCurveTo(442, 562, 400, 572); g.quadraticCurveTo(358, 562, 363, 530); g.fill();
  g.fillStyle = 'rgba(255,255,255,0.22)'; g.beginPath(); g.ellipse(390, 528, 16, 6, -0.2, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#040404'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(400, 572); g.lineTo(400, 592); g.quadraticCurveTo(370, 612, 338, 598); g.moveTo(400, 592); g.quadraticCurveTo(430, 612, 462, 598); g.stroke();
  // Warm varnish, grain and fine craquelure
  g.fillStyle = 'rgba(180,120,40,0.08)'; g.fillRect(0, 0, 800, 1000);
  grain(g, 800, 1000, 0.08, 20000);
  g.strokeStyle = 'rgba(0,0,0,0.12)'; g.lineWidth = 1;
  for (let k = 0; k < 120; k++) {
    let x = Math.random() * 800, y = Math.random() * 1000;
    g.beginPath(); g.moveTo(x, y);
    for (let s = 0; s < 4; s++) { x += (Math.random() - 0.5) * 40; y += (Math.random() - 0.5) * 40; g.lineTo(x, y); }
    g.stroke();
  }
  return c;
}

// A shirt cut-out mounted in a shadow box: fabric backing, drop shadow, deep inner edges and a brass nameplate
export function shadowBoxShirt(img, { backing = '#1b2a41', plate = '' } = {}) {
  const W = 820, H = 900;
  const [c, g] = mk(W, H);
  // Linen backing with a soft vignette
  g.fillStyle = backing; g.fillRect(0, 0, W, H);
  g.globalAlpha = 0.05;
  for (let y = 0; y < H; y += 3) { g.fillStyle = y % 6 ? '#000' : '#fff'; g.fillRect(0, y, W, 1); }
  for (let x = 0; x < W; x += 3) { g.fillStyle = x % 6 ? '#000' : '#fff'; g.fillRect(x, 0, 1, H); }
  g.globalAlpha = 1;
  const vig = g.createRadialGradient(W / 2, H * 0.45, W * 0.2, W / 2, H * 0.45, W * 0.75);
  vig.addColorStop(0, 'rgba(255,255,255,0.06)'); vig.addColorStop(1, 'rgba(0,0,0,0.35)');
  g.fillStyle = vig; g.fillRect(0, 0, W, H);

  // The shirt, pinned flat a little off the backing (drop shadow down and to the right)
  const boxW = W * 0.8, boxH = H * (plate ? 0.7 : 0.8);
  const s = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * s, h = img.height * s;
  const x = (W - w) / 2, y = (plate ? H * 0.43 : H * 0.5) - h / 2;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 26; g.shadowOffsetX = 10; g.shadowOffsetY = 16;
  g.drawImage(img, x, y, w, h);
  g.restore();

  // Brass nameplate
  if (plate) {
    const pw = 330, ph = 62, px = (W - pw) / 2, py = H - 128;
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 8; g.shadowOffsetY = 4;
    const grad = g.createLinearGradient(0, py, 0, py + ph);
    grad.addColorStop(0, '#e9cd88'); grad.addColorStop(0.5, '#b89448'); grad.addColorStop(1, '#80602c');
    g.fillStyle = grad; g.fillRect(px, py, pw, ph);
    g.restore();
    g.strokeStyle = '#5a4020'; g.lineWidth = 3; g.strokeRect(px + 6, py + 6, pw - 12, ph - 12);
    g.fillStyle = '#3a2810'; g.textAlign = 'center'; g.textBaseline = 'middle';
    fit(g, plate.toUpperCase(), SERIF, pw - 40, 30);
    g.fillText(plate.toUpperCase(), W / 2, py + ph / 2 + 2);
  }

  // Depth: shadows cast by the deep frame onto the backing (strongest at the top and left)
  const edge = (x0, y0, x1, y1, a) => {
    const gr = g.createLinearGradient(x0, y0, x1, y1);
    gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
  };
  edge(0, 0, 0, 70, 0.6); g.fillRect(0, 0, W, 70);
  edge(0, 0, 60, 0, 0.5); g.fillRect(0, 0, 60, H);
  edge(W, 0, W - 40, 0, 0.3); g.fillRect(W - 40, 0, 40, H);
  edge(0, H, 0, H - 30, 0.25); g.fillRect(0, H - 30, W, 30);

  // Glass: a faint diagonal sheen
  const sheen = g.createLinearGradient(0, 0, W, H);
  sheen.addColorStop(0.15, 'rgba(255,255,255,0)'); sheen.addColorStop(0.3, 'rgba(255,255,255,0.07)');
  sheen.addColorStop(0.38, 'rgba(255,255,255,0)');
  g.fillStyle = sheen; g.fillRect(0, 0, W, H);
  return c;
}
export function brassPlate(text) {
  const [c, g] = mk(512, 128);
  const grad = g.createLinearGradient(0, 0, 0, 128);
  grad.addColorStop(0, '#e2c27a'); grad.addColorStop(0.5, '#b08a3e'); grad.addColorStop(1, '#7a5a2a');
  g.fillStyle = grad; g.fillRect(0, 0, 512, 128);
  g.strokeStyle = '#5a4020'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = '#3a2810'; g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, text.toUpperCase(), SERIF, 440, 64);
  g.fillText(text.toUpperCase(), 256, 68);
  return c;
}

// Soft radial glow for additive "bias lighting" and disco sparkles
export function glow(color = '255,170,90', size = 256) {
  const [c, g] = mk(size, size);
  const rg = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  rg.addColorStop(0, `rgba(${color},0.9)`); rg.addColorStop(0.4, `rgba(${color},0.35)`); rg.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = rg; g.fillRect(0, 0, size, size);
  return c;
}

// The big arched stained-glass window that says PORTFOLIO
function portfolioWindow(rand) {
  const W = 1024, H = 980, lead = '#15100c';
  const [c, g] = mk(W, H);
  const arch = new Path2D();
  arch.moveTo(20, H - 20); arch.lineTo(20, 512); arch.arc(512, 512, 492, Math.PI, 0); arch.lineTo(W - 20, H - 20); arch.closePath();
  g.save();
  g.clip(arch);
  // Jittered glass cells as the background
  const cols = 10, rows = 10, cw = W / cols, ch = H / rows;
  const pts = [];
  for (let i = 0; i <= cols; i++) {
    pts.push([]);
    for (let j = 0; j <= rows; j++) {
      const jx = i > 0 && i < cols ? (rand() - 0.5) * cw * 0.5 : 0;
      const jy = j > 0 && j < rows ? (rand() - 0.5) * ch * 0.5 : 0;
      pts[i].push([i * cw + jx, j * ch + jy]);
    }
  }
  const upper = ['#8ecae6', CREAM, '#b8d8c8', '#e9dcb8'];
  const lower = [TEAL, '#2d7f79', '#2f6b3a', '#1f4a3a'];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const set = j < 6 ? upper : lower;
    poly(g, [pts[i][j], pts[i + 1][j], pts[i + 1][j + 1], pts[i][j + 1]], set[Math.floor(rand() * set.length)]);
    g.strokeStyle = lead; g.lineWidth = 6; g.stroke();
  }
  // Sunburst rising behind the banner
  for (let k = 0; k < 14; k++) {
    const a0 = Math.PI + (k / 14) * Math.PI, a1 = Math.PI + ((k + 1) / 14) * Math.PI;
    g.beginPath(); g.moveTo(512, 600); g.arc(512, 600, 420, a0, a1); g.closePath();
    g.fillStyle = k % 2 ? MUSTARD : RED; g.fill();
    g.strokeStyle = lead; g.lineWidth = 7; g.stroke();
  }
  g.beginPath(); g.arc(512, 600, 120, Math.PI, 0); g.closePath();
  g.fillStyle = CREAM; g.fill(); g.stroke();
  starPath(g, 512, 200, 60); g.fillStyle = RED; g.fill(); g.stroke();
  for (const x of [230, 794]) { starPath(g, x, 860, 34); g.fillStyle = MUSTARD; g.fill(); g.stroke(); }
  // Banner with the lettering
  g.fillStyle = NAVY; g.fillRect(0, 600, W, 180);
  g.strokeStyle = lead; g.lineWidth = 10; g.strokeRect(-10, 600, W + 20, 180);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  fit(g, 'PORTFOLIO', BUNGEE, 900, 150);
  g.lineJoin = 'round';
  g.lineWidth = 18; g.strokeStyle = lead; g.strokeText('PORTFOLIO', 512, 696);
  g.fillStyle = CREAM; g.fillText('PORTFOLIO', 512, 696);
  g.restore();
  g.strokeStyle = '#3a2016'; g.lineWidth = 34; g.stroke(arch);
  g.strokeStyle = lead; g.lineWidth = 8; g.stroke(arch);
  return c;
}

// Snake plant leaf and fern frond (transparent backgrounds)
export function snakeLeaf() {
  const [c, g] = mk(128, 512);
  const leaf = new Path2D();
  leaf.moveTo(40, 512); leaf.quadraticCurveTo(10, 250, 64, 6); leaf.quadraticCurveTo(118, 250, 88, 512); leaf.closePath();
  g.fillStyle = '#2f5d34'; g.fill(leaf);
  g.save(); g.clip(leaf);
  for (let y = 20; y < 512; y += 22) {
    g.strokeStyle = y % 44 ? 'rgba(20,50,25,0.7)' : 'rgba(120,160,100,0.5)';
    g.lineWidth = 6; g.beginPath(); g.moveTo(0, y); g.quadraticCurveTo(64, y - 14, 128, y); g.stroke();
  }
  g.restore();
  g.strokeStyle = '#d9c65a'; g.lineWidth = 7; g.stroke(leaf);
  return c;
}
export function fernFrond() {
  const [c, g] = mk(128, 512);
  g.strokeStyle = '#3b6b2e'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(64, 512); g.quadraticCurveTo(60, 250, 64, 10); g.stroke();
  for (let y = 490; y > 20; y -= 16) {
    const len = 10 + 44 * Math.sin((y / 512) * Math.PI);
    for (const s of [-1, 1]) {
      g.fillStyle = s < 0 ? '#4a8a3a' : '#3f7a33';
      g.beginPath(); g.ellipse(64 + s * len / 2, y - 6, len / 2, 6, s * -0.35, 0, Math.PI * 2); g.fill();
    }
  }
  return c;
}
