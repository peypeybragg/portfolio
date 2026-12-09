// Reusable furniture and lighting props. Each takes the kit from createKit().
import * as THREE from 'three';
import { toTexture } from './textures.js';
import { tiffanyGlass, orientalRug, stainedGlass, glow, snakeLeaf, fernFrond } from './decor-art.js';
import { makePlaceholder } from './placeholder.js';

const tiffanyTex = toTexture(tiffanyGlass());

// Things that animate each frame (see updateProps)
const lavaBlobs = [];
const sparkles = [];
let disco = null;

export function armchair(k, x, z, rotY, color) {
  const g = k.group(x, 0, z, rotY);
  const velvet = k.mat(color, 0.95);
  const legs = k.mat('#2a160e', 0.5);
  k.rbox(0.78, 0.2, 0.72, velvet, 0, 0.36, 0, g, 0.07);
  k.rbox(0.64, 0.12, 0.6, velvet, 0, 0.5, 0.04, g, 0.05);
  k.rbox(0.78, 0.62, 0.18, velvet, 0, 0.72, -0.28, g, 0.08);
  for (const s of [-1, 1]) k.rbox(0.14, 0.34, 0.7, velvet, s * 0.34, 0.56, 0, g, 0.06);
  for (const [lx, lz] of [[-0.32, -0.28], [0.32, -0.28], [-0.32, 0.28], [0.32, 0.28]]) k.cyl(0.025, 0.018, 0.26, legs, lx, 0.13, lz, g, 10);
  k.solid(g);
  return g;
}

export function sofa(k, x, z, rotY, color, width = 2, pillows = []) {
  const g = k.group(x, 0, z, rotY);
  const velvet = k.mat(color, 0.95);
  k.rbox(width, 0.24, 0.82, velvet, 0, 0.3, 0, g, 0.08);
  for (const s of [-1, 1]) k.rbox(width / 2 - 0.2, 0.14, 0.62, velvet, s * (width / 4 - 0.02), 0.48, 0.06, g, 0.06);
  k.rbox(width, 0.58, 0.2, velvet, 0, 0.66, -0.31, g, 0.08);
  for (const s of [-1, 1]) k.rbox(0.18, 0.44, 0.82, velvet, s * (width / 2 - 0.09), 0.5, 0, g, 0.08);
  for (const [lx, lz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) k.cyl(0.03, 0.02, 0.18, k.mat('#2a160e', 0.5), lx * (width / 2 - 0.1), 0.09, lz * 0.33, g, 10);
  pillows.forEach((col, i) => {
    const p = k.rbox(0.4, 0.38, 0.12, k.mat(col, 0.95), -width / 2 + 0.45 + i * ((width - 0.9) / Math.max(1, pillows.length - 1)), 0.72, -0.16, g, 0.06);
    p.rotation.set(-0.25, 0, Math.sin(i * 2.1) * 0.25);
  });
  k.solid(g);
  return g;
}

export function sideTable(k, x, z, h = 0.6, r = 0.28) {
  const g = k.group(x, 0, z);
  const wood = k.mat('#3a2016', 0.5);
  k.cyl(r * 0.65, r * 0.75, 0.03, wood, 0, 0.015, 0, g, 24);
  k.cyl(0.035, 0.045, h, wood, 0, h / 2, 0, g, 12);
  k.cyl(r, r, 0.035, wood, 0, h, 0, g, 32);
  k.solid(g);
  return g;
}

// A Tiffany-style table lamp sitting on a surface at height y
export function tiffanyTableLamp(k, x, y, z, { light = true, scale = 1 } = {}) {
  const g = k.group(x, y, z);
  g.scale.setScalar(scale);
  const brass = k.mat('#b08a3e', 0.3, 0.85);
  k.cyl(0.07, 0.1, 0.05, brass, 0, 0.025, 0, g, 20);
  k.cyl(0.013, 0.013, 0.4, brass, 0, 0.23, 0, g, 8);
  const shade = k.add(new THREE.SphereGeometry(0.25, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2.3),
    new THREE.MeshStandardMaterial({ map: tiffanyTex, emissiveMap: tiffanyTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3, side: THREE.DoubleSide }),
    0, 0.36, 0, g);
  shade.scale.y = 0.85;
  k.sphere(0.025, brass, 0, 0.58, 0, g);
  k.sphere(0.05, new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false }), 0, 0.32, 0, g);
  if (light) {
    const l = new THREE.PointLight(0xffb45c, 3 * scale, 5, 1.5);
    l.position.set(0, 0.3, 0);
    g.add(l);
  }
  return g;
}

// A tall Tiffany floor lamp
export function tiffanyFloorLamp(k, x, z) {
  const g = k.group(x, 0, z);
  const brass = k.mat('#b08a3e', 0.3, 0.85);
  k.cyl(0.18, 0.2, 0.04, brass, 0, 0.02, 0, g, 24);
  k.cyl(0.018, 0.018, 1.5, brass, 0, 0.77, 0, g, 10);
  const shade = k.add(new THREE.SphereGeometry(0.32, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2.3),
    new THREE.MeshStandardMaterial({ map: tiffanyTex, emissiveMap: tiffanyTex, emissive: 0xffffff, emissiveIntensity: 0.9, roughness: 0.3, side: THREE.DoubleSide }),
    0, 1.5, 0, g);
  shade.scale.y = 0.8;
  k.sphere(0.03, brass, 0, 1.76, 0, g);
  k.sphere(0.06, new THREE.MeshBasicMaterial({ color: 0xffd28a, toneMapped: false }), 0, 1.46, 0, g);
  const l = new THREE.PointLight(0xffb45c, 4, 6, 1.5);
  l.position.set(0, 1.4, 0);
  g.add(l);
  k.colliders.push(new THREE.Box3(new THREE.Vector3(x - 0.2, 0, z - 0.2), new THREE.Vector3(x + 0.2, 1.8, z + 0.2)));
  return g;
}

// A lava lamp standing on a surface at height y. color: lava colour.
export function lavaLamp(k, x, y, z, color = '#ff4a3a', scale = 1) {
  const g = k.group(x, y, z);
  g.scale.setScalar(scale);
  const silver = k.mat('#c9ccd0', 0.25, 0.9);
  const c = new THREE.Color(color);
  k.cyl(0.05, 0.075, 0.16, silver, 0, 0.08, 0, g, 24);
  k.add(new THREE.CylinderGeometry(0.035, 0.055, 0.28, 24),
    new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color('#ffffff'), 0.3), emissive: c, emissiveIntensity: 0.55, transparent: true, opacity: 0.55, roughness: 0.1 }),
    0, 0.3, 0, g);
  k.cyl(0.02, 0.035, 0.08, silver, 0, 0.48, 0, g, 24);
  const blobMat = new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
  for (let i = 0; i < 4; i++) {
    const b = k.add(new THREE.SphereGeometry(0.018 + i * 0.004, 12, 10), blobMat, (i % 2 ? 0.01 : -0.01), 0.2, 0, g);
    lavaBlobs.push({ mesh: b, base: 0.19, speed: 0.3 + Math.random() * 0.3, phase: Math.random() * 6 });
  }
  return g;
}

// A flat Persian-style rug. w along x, d along z (before rotY).
export function rug(k, x, z, w, d, seed, rotY = 0, y = 0.006) {
  const m = k.planeTex(w, d, orientalRug(seed), { roughness: 1 });
  m.position.set(x, y, z);
  m.rotation.set(-Math.PI / 2, 0, rotY);
  return m;
}

// A glowing stained-glass panel. kind: 'arch' | 'transom'
export function stainedGlassPanel(k, kind, seed, w, h, x, y, z, rotY, { frame = true, parent } = {}) {
  const g = k.group(x, y, z, rotY, parent);
  const m = k.planeTex(w, h, stainedGlass(kind, seed), { alpha: true, glow: 0.85, roughness: 0.3 }, g);
  m.position.z = 0.01;
  if (frame && kind === 'transom') k.box(w + 0.06, h + 0.06, 0.03, k.mat('#2a160e', 0.5), 0, 0, -0.005, g);
  return g;
}

// Soft coloured glow on a wall (additive "bias lighting")
export function wallGlow(k, w, h, x, y, z, rotY, rgb = '255,150,80') {
  const m = k.add(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: toTexture(glow(rgb)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8 }),
    x, y, z);
  m.rotation.y = rotY;
  return m;
}

// A mirror ball that throws drifting sparkles onto the walls, floor and ceiling.
export function discoBall(k, x, y, z, room) {
  const g = k.group(x, y, z);
  k.cyl(0.004, 0.004, room.H - y, k.mat('#aaa', 0.4, 0.8), 0, (room.H - y) / 2, 0, g, 6);
  const ball = k.add(new THREE.IcosahedronGeometry(0.2, 2), new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.12, flatShading: true }), 0, 0, 0, g);
  const spotTex = toTexture(glow('255,245,230', 64));
  const spotMat = new THREE.MeshBasicMaterial({ map: spotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, opacity: 0.8, side: THREE.DoubleSide });
  const geo = new THREE.PlaneGeometry(0.11, 0.11);
  for (let i = 0; i < 90; i++) {
    const m = k.add(geo, spotMat, 0, 0, 0);
    const u = Math.random() * 2 - 1, a = Math.random() * Math.PI * 2;
    sparkles.push({ mesh: m, dir: new THREE.Vector3(Math.sqrt(1 - u * u) * Math.cos(a), u, Math.sqrt(1 - u * u) * Math.sin(a)) });
  }
  disco = { g, ball, origin: new THREE.Vector3(x, y, z), room };
  return g;
}

const tmp = new THREE.Vector3();
const axis = new THREE.Vector3(0, 1, 0);
export function updateProps(dt, t) {
  for (const b of lavaBlobs) {
    b.mesh.position.y = b.base + (Math.sin(t * b.speed + b.phase) * 0.5 + 0.5) * 0.2;
    b.mesh.scale.setScalar(0.8 + 0.3 * Math.sin(t * b.speed * 1.7 + b.phase));
  }
  if (disco) {
    const { origin: o, room } = disco;
    disco.ball.rotation.y += dt * 0.4;
    for (const s of sparkles) {
      s.dir.applyAxisAngle(axis, dt * 0.4);
      const d = s.dir;
      // Where does this ray from the ball hit the room box?
      let tHit = Infinity, normal = 'y';
      const tryHit = (dv, ov, lo, hi, n) => {
        if (Math.abs(dv) < 1e-4) return;
        const tt = ((dv > 0 ? hi : lo) - ov) / dv;
        if (tt > 0 && tt < tHit) { tHit = tt; normal = n; }
      };
      tryHit(d.x, o.x, room.LEFT, room.RIGHT, 'x');
      tryHit(d.y, o.y, 0, room.H, 'y');
      tryHit(d.z, o.z, room.BACK, room.FRONT, 'z');
      tmp.copy(o).addScaledVector(d, tHit * 0.995);
      s.mesh.position.copy(tmp);
      s.mesh.rotation.set(normal === 'y' ? -Math.PI / 2 : 0, normal === 'x' ? Math.PI / 2 : 0, 0);
    }
  }
}

// ── More plants ──────────────────────────────────────────────
const snakeMat = new THREE.MeshStandardMaterial({ map: toTexture(snakeLeaf()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
const fernMat = new THREE.MeshStandardMaterial({ map: toTexture(fernFrond()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.7 });

function pot(k, g, r, h) {
  k.cyl(r, r * 0.78, h, k.mat('#f1e8d6', 0.7), 0, h / 2, 0, g, 24);
  k.cyl(r * 1.02, r, h * 0.12, k.mat('#e63946', 0.6), 0, h * 0.78, 0, g, 24);
  k.cyl(r * 0.92, r * 0.92, 0.02, k.mat('#2a1c14', 1), 0, h, 0, g, 24);
}

export function snakePlant(k, x, z, scale = 1) {
  const g = k.group(x, 0, z);
  g.scale.setScalar(scale);
  pot(k, g, 0.16, 0.3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.sin(i * 5) * 0.4;
    const h = 0.6 + ((i * 37) % 5) * 0.08;
    const leaf = k.add(new THREE.PlaneGeometry(0.12, h), snakeMat, Math.cos(a) * 0.06, 0.3 + h / 2, Math.sin(a) * 0.06, g);
    leaf.rotation.set(Math.sin(a) * 0.12, a, Math.cos(a) * -0.12);
  }
  k.colliders.push(new THREE.Box3(new THREE.Vector3(x - 0.18 * scale, 0, z - 0.18 * scale), new THREE.Vector3(x + 0.18 * scale, 0.4, z + 0.18 * scale)));
  return g;
}

// A Boston fern: arching fronds from a pot (or from a hanging basket when hanging)
export function fern(k, x, y, z, { scale = 1, hanging = false } = {}) {
  const g = k.group(x, y, z);
  g.scale.setScalar(scale);
  if (hanging) {
    k.add(new THREE.SphereGeometry(0.16, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), k.mat('#6a4128', 0.8), 0, 0.02, 0, g);
  } else {
    pot(k, g, 0.15, 0.22);
  }
  const base = hanging ? 0.02 : 0.22;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 + Math.sin(i * 3) * 0.2;
    const arm = k.group(0, base, 0, a, g);
    const pivot = k.group(0, 0, 0, 0, arm);
    pivot.rotation.x = (hanging ? 1.5 : 1.05) + (i % 3) * 0.18;
    const len = 0.45 + (i % 4) * 0.06;
    k.add(new THREE.PlaneGeometry(0.16, len), fernMat, 0, len / 2, 0, pivot);
  }
  return g;
}

export function hangingFern(k, x, z, H, drop = 1.0) {
  const y = H - drop;
  for (const a of [0, 2.1, 4.2]) k.segment(new THREE.Vector3(x, H, z), new THREE.Vector3(x + Math.cos(a) * 0.13, y + 0.14, z + Math.sin(a) * 0.13), 0.004, 0.004, k.mat('#f1e8d6', 0.9));
  return fern(k, x, y, z, { hanging: true });
}

export function plantStand(k, x, z, h = 0.55) {
  const g = k.group(x, 0, z);
  const wood = k.mat('#3a2016', 0.5);
  k.cyl(0.2, 0.2, 0.03, wood, 0, h, 0, g, 24);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const leg = k.cyl(0.015, 0.015, h + 0.02, wood, Math.cos(a) * 0.14, h / 2, Math.sin(a) * 0.14, g, 8);
    leg.rotation.set(Math.sin(a) * 0.12, 0, -Math.cos(a) * 0.12);
  }
  k.solid(g);
  return h + 0.015;
}

// ── Cowboy hat hung on the wall (crown facing out along the group's +z) ──
export function cowboyHat(k, x, y, z, rotY, color = '#b98b5a', band = '#e63946', scale = 1) {
  const g = k.group(x, y, z, rotY);
  g.scale.setScalar(scale);
  k.cyl(0.012, 0.012, 0.16, k.mat('#3a2016', 0.5), 0, 0.12, 0.08, g, 8).rotation.x = Math.PI / 2;
  // Tilted crown-up so it reads as a hat (not a disc) from across the room
  const inner = k.group(0, -0.02, 0.25, 0, g);
  inner.rotation.x = 0.7;
  const felt = new THREE.MeshStandardMaterial({ color, roughness: 0.9, side: THREE.DoubleSide });
  const profile = [[0, 0.17], [0.07, 0.175], [0.1, 0.16], [0.11, 0.06], [0.12, 0.02], [0.2, 0.012], [0.26, 0.035], [0.28, 0.07]];
  k.add(new THREE.LatheGeometry(profile.map(([px, py]) => new THREE.Vector2(px, py)), 32), felt, 0, -0.03, 0, inner);
  k.add(new THREE.TorusGeometry(0.113, 0.012, 6, 28), k.mat(band, 0.6), 0, 0.035, 0, inner).rotation.x = Math.PI / 2;
  return g;
}

// ── Wooden knick-knack shelves ───────────────────────────────
// Trinket builders: each places one small object at local x on a shelf (y = 0 is the shelf top).
const TRINKETS = [
  function vase(k, g, x, i) {
    const cols = ['#e63946', '#1f5f5b', '#e3a531', '#f1e8d6', '#1b2a41'];
    const prof = [[0, 0], [0.04, 0], [0.055, 0.05], [0.04, 0.12], [0.025, 0.16], [0.032, 0.18]];
    k.add(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 20), new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.3, side: THREE.DoubleSide }), x, 0, 0, g);
  },
  function books(k, g, x, i) {
    const cols = ['#1b2a41', '#e63946', '#e3a531', '#1f5f5b', '#f1e8d6', '#b4532a'];
    for (let b = 0; b < 4; b++) {
      const h = 0.15 + ((i + b) % 3) * 0.025;
      const bk = k.box(0.025, h, 0.12, k.mat(cols[(i + b) % cols.length], 0.8), x - 0.045 + b * 0.027, h / 2, 0, g);
      if (b === 3) { bk.rotation.z = -0.3; bk.position.x += 0.02; bk.position.y -= 0.01; }
    }
  },
  function candle(k, g, x) {
    k.cyl(0.035, 0.035, 0.012, k.mat('#b08a3e', 0.3, 0.85), x, 0.006, 0, g, 16);
    k.cyl(0.022, 0.022, 0.1, k.mat('#f1e8d6', 0.8), x, 0.062, 0, g, 16);
    k.add(new THREE.SphereGeometry(0.012, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc46a, toneMapped: false }), x, 0.125, 0, g).scale.y = 1.8;
  },
  function succulent(k, g, x) {
    k.cyl(0.045, 0.035, 0.06, k.mat('#b5552f', 0.85), x, 0.03, 0, g, 14);
    for (let l = 0; l < 7; l++) {
      const a = (l / 7) * Math.PI * 2;
      const leaf = k.add(new THREE.ConeGeometry(0.014, 0.06, 6), k.mat('#6a9a6a', 0.6), x + Math.cos(a) * 0.02, 0.085, Math.sin(a) * 0.02, g);
      leaf.rotation.set(Math.sin(a) * 0.6, 0, -Math.cos(a) * 0.6);
    }
  },
  function trophy(k, g, x) {
    const brass = k.mat('#c9a24a', 0.25, 0.9);
    k.box(0.07, 0.03, 0.07, k.mat('#2a160e', 0.5), x, 0.015, 0, g);
    k.cyl(0.008, 0.012, 0.06, brass, x, 0.06, 0, g, 10);
    const prof = [[0, 0], [0.02, 0.005], [0.04, 0.05], [0.045, 0.08]];
    k.add(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 18), new THREE.MeshStandardMaterial({ color: 0xc9a24a, roughness: 0.25, metalness: 0.9, side: THREE.DoubleSide }), x, 0.09, 0, g);
  },
  function dogFigurine(k, g, x) {
    const fur = k.mat('#121212', 0.4);
    k.sphere(0.035, fur, x, 0.05, 0, g).scale.set(1.5, 1, 1);
    k.sphere(0.024, fur, x + 0.05, 0.085, 0, g);
    k.box(0.02, 0.04, 0.05, fur, x - 0.02, 0.02, 0, g);
    k.box(0.02, 0.04, 0.05, fur, x + 0.03, 0.02, 0, g);
    k.add(new THREE.TorusGeometry(0.018, 0.004, 6, 12), k.mat('#e63946', 0.5), x + 0.04, 0.07, 0, g).rotation.y = Math.PI / 2;
  },
  function frame(k, g, x, i) {
    const f = k.group(x, 0.06, 0.01, 0, g);
    f.rotation.x = -0.15;
    k.box(0.1, 0.13, 0.012, k.mat('#b08a3e', 0.3, 0.85), 0, 0, 0, f);
    k.planeTex(0.08, 0.1, makePlaceholder(90 + i), { roughness: 0.6 }, f).position.z = 0.007;
  },
  function bottle(k, g, x, i) {
    const cols = [0x2f6b3a, 0x8f1d24, 0x3a5a8a, 0xb4532a];
    const glass = new THREE.MeshStandardMaterial({ color: cols[i % cols.length], roughness: 0.1, transparent: true, opacity: 0.75 });
    k.cyl(0.03, 0.03, 0.12, glass, x, 0.06, 0, g, 16);
    k.cyl(0.012, 0.025, 0.05, glass, x, 0.145, 0, g, 12);
  },
  function globe(k, g, x) {
    k.cyl(0.03, 0.035, 0.015, k.mat('#2a160e', 0.5), x, 0.008, 0, g, 16);
    k.cyl(0.005, 0.005, 0.05, k.mat('#b08a3e', 0.3, 0.85), x, 0.04, 0, g, 6);
    k.sphere(0.055, k.mat('#2d7f79', 0.5), x, 0.12, 0, g);
    k.add(new THREE.TorusGeometry(0.062, 0.004, 6, 24), k.mat('#b08a3e', 0.3, 0.85), x, 0.12, 0, g).rotation.y = Math.PI / 2;
  },
  function camera(k, g, x) {
    k.rbox(0.12, 0.075, 0.05, k.mat('#1a1a1a', 0.4), x, 0.038, 0, g, 0.01);
    k.box(0.12, 0.02, 0.052, k.mat('#c9ccd0', 0.3, 0.8), x, 0.065, 0, g);
    k.cyl(0.022, 0.022, 0.03, k.mat('#2a2a2a', 0.3, 0.5), x + 0.01, 0.038, 0.035, g, 16).rotation.x = Math.PI / 2;
  },
  function snowGlobe(k, g, x) {
    k.cyl(0.04, 0.045, 0.03, k.mat('#3a2016', 0.5), x, 0.015, 0, g, 16);
    k.add(new THREE.SphereGeometry(0.045, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.3, roughness: 0.05 }), x, 0.07, 0, g);
    k.add(new THREE.ConeGeometry(0.018, 0.045, 8), k.mat('#2f6b3a', 0.6), x, 0.065, 0, g);
  },
  function softball(k, g, x) {
    k.cyl(0.025, 0.03, 0.02, k.mat('#2a160e', 0.5), x, 0.01, 0, g, 12);
    k.sphere(0.035, k.mat('#e8e35a', 0.8), x, 0.055, 0, g);
  },
  function miniCactus(k, g, x) {
    k.cyl(0.035, 0.028, 0.05, k.mat('#b5552f', 0.85), x, 0.025, 0, g, 12);
    k.add(new THREE.CapsuleGeometry(0.018, 0.07, 4, 8), k.mat('#3f7a45', 0.7), x, 0.1, 0, g);
    k.add(new THREE.CapsuleGeometry(0.01, 0.02, 4, 6), k.mat('#3f7a45', 0.7), x + 0.022, 0.1, 0, g).rotation.z = Math.PI / 2;
  },
  function miniDisco(k, g, x) {
    k.cyl(0.02, 0.025, 0.02, k.mat('#1a1a1a', 0.4), x, 0.01, 0, g, 12);
    k.add(new THREE.IcosahedronGeometry(0.04, 1), new THREE.MeshStandardMaterial({ color: 0xeeeeee, metalness: 1, roughness: 0.15, flatShading: true }), x, 0.06, 0, g);
  },
];

// A wall-mounted wooden shelf unit. The group faces +z (rotate with rotY).
// tiers: how many planks, gap: space between them.
export function trinketShelf(k, x, y, z, rotY, width, seed = 1, tiers = 2, gap = 0.5) {
  const g = k.group(x, y, z, rotY);
  const wood = k.mat('#5a3a24', 0.5);
  const dark = k.mat('#2a160e', 0.5);
  let n = seed * 7;
  for (let t = 0; t < tiers; t++) {
    const tier = k.group(0, t * gap, 0.11, 0, g);
    k.rbox(width, 0.03, 0.22, wood, 0, -0.015, 0, tier, 0.008);
    for (const s of [-1, 1]) {
      const br = k.box(0.02, 0.12, 0.02, dark, s * (width / 2 - 0.08), -0.08, -0.08, tier);
      br.rotation.x = 0.6;
    }
    const count = Math.max(2, Math.floor(width / 0.17));
    for (let i = 0; i < count; i++) {
      const px = -width / 2 + (i + 0.5) * (width / count);
      TRINKETS[(n++ * 5) % TRINKETS.length](k, tier, px, n);
    }
  }
  return g;
}
