// Physically based materials and textures for a more realistic studio.
// Everything is generated in code: wood grain, fabric weave, leather, brushed
// metal, glossy tile, plus normal maps built from height maps.
import * as THREE from 'three';

// Quality tier: phones and low-power machines get a lighter version.
// Override with ?quality=low or ?quality=high in the URL.
const forced = new URLSearchParams(location.search).get('quality');
export const HIGH_QUALITY = forced ? forced !== 'low'
  : !matchMedia('(pointer: coarse)').matches && (navigator.hardwareConcurrency || 8) > 4;

function mk(w, h = w) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })];
}
function rng(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Smooth fractal noise: random low-res layers upscaled with smoothing.
function fbm(size, seed = 1, octaves = 5, stretchX = 1) {
  const [c, g] = mk(size);
  const rand = rng(seed);
  g.fillStyle = '#808080';
  g.fillRect(0, 0, size, size);
  for (let o = 0; o < octaves; o++) {
    const n = 4 << o;
    const [s, sg] = mk(n);
    const img = sg.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const v = rand() * 255;
      img.data.set([v, v, v, 255], i * 4);
    }
    sg.putImageData(img, 0, 0);
    g.globalAlpha = 0.55 / (o + 1);
    g.imageSmoothingEnabled = true;
    g.drawImage(s, 0, 0, n, n, 0, 0, size * stretchX, size);
    if (stretchX > 1) g.drawImage(s, 0, 0, n, n, -size * (stretchX - 1), 0, size * stretchX, size);
  }
  g.globalAlpha = 1;
  return c;
}

// Height map (luminance) → tangent-space normal map
export function heightToNormal(src, strength = 2) {
  const w = src.width, h = src.height;
  const sg = src.getContext('2d', { willReadFrequently: true });
  const d = sg.getImageData(0, 0, w, h).data;
  const lum = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) lum[i] = (d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114) / 255;
  const [c, g] = mk(w, h);
  const out = g.createImageData(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = lum[y * w + ((x - 1 + w) % w)], r = lum[y * w + ((x + 1) % w)];
      const u = lum[((y - 1 + h) % h) * w + x], dn = lum[((y + 1) % h) * w + x];
      let nx = (l - r) * strength, ny = (u - dn) * strength, nz = 1;
      const len = Math.hypot(nx, ny, nz);
      nx /= len; ny /= len; nz /= len;
      const i = (y * w + x) * 4;
      out.data[i] = (nx * 0.5 + 0.5) * 255;
      out.data[i + 1] = (ny * 0.5 + 0.5) * 255;
      out.data[i + 2] = (nz * 0.5 + 0.5) * 255;
      out.data[i + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0);
  return c;
}

function dataTex(canvas, repeat = [1, 1], srgb = false) {
  const t = new THREE.CanvasTexture(canvas);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  return t;
}

// ── Shared detail maps ───────────────────────────────────────
const cache = {};
const once = (key, fn) => (cache[key] ??= fn());

export const microNormal = () => once('micro', () => dataTex(heightToNormal(fbm(256, 7, 6), 1.2)));
const fabricNormal = () => once('fabric', () => {
  const [c, g] = mk(256);
  g.drawImage(fbm(256, 11, 5), 0, 0);
  g.globalAlpha = 0.35;
  for (let y = 0; y < 256; y += 4) { g.fillStyle = y % 8 ? '#000' : '#fff'; g.fillRect(0, y, 256, 2); }
  for (let x = 0; x < 256; x += 4) { g.fillStyle = x % 8 ? '#fff' : '#000'; g.fillRect(x, 0, 2, 256); }
  g.globalAlpha = 1;
  return dataTex(heightToNormal(c, 2.5), [3, 3]);
});
const leatherNormal = () => once('leather', () => {
  const [c, g] = mk(256);
  g.drawImage(fbm(256, 23, 6), 0, 0);
  const rand = rng(5);
  for (let i = 0; i < 1400; i++) {
    g.fillStyle = `rgba(0,0,0,${0.08 + rand() * 0.12})`;
    g.beginPath(); g.arc(rand() * 256, rand() * 256, 1 + rand() * 3, 0, Math.PI * 2); g.fill();
  }
  return dataTex(heightToNormal(c, 3), [2, 2]);
});
const metalRough = () => once('metalRough', () => {
  const [c, g] = mk(256);
  g.drawImage(fbm(256, 31, 5), 0, 0);
  g.globalAlpha = 0.25;
  const rand = rng(9);
  for (let i = 0; i < 300; i++) { g.fillStyle = rand() < 0.5 ? '#fff' : '#000'; g.fillRect(0, rand() * 256, 256, 1); }
  g.globalAlpha = 1;
  return dataTex(c, [2, 2]);
});

// Wood grain tinted to a base colour → { map, normalMap, roughnessMap }
function woodSet(hex) {
  return once(`wood${hex}`, () => {
    const base = new THREE.Color(hex);
    const size = 512;
    const [c, g] = mk(size);
    const noise = fbm(256, 41, 5);
    g.drawImage(noise, 0, 0, 256, 256, 0, 0, size * 4, size);   // stretched along the grain
    const rand = rng(hex.length * 97 + parseInt(hex.slice(1), 16) % 1000);
    for (let i = 0; i < 160; i++) {
      const y = rand() * size, amp = 2 + rand() * 6, f = 0.004 + rand() * 0.01, ph = rand() * 6;
      g.strokeStyle = `rgba(${rand() < 0.7 ? '0,0,0' : '255,255,255'},${0.05 + rand() * 0.15})`;
      g.lineWidth = 0.6 + rand() * 2.2;
      g.beginPath();
      for (let x = 0; x <= size; x += 8) g.lineTo(x, y + Math.sin(x * f + ph) * amp);
      g.stroke();
    }
    // Height from this grey grain; colour by tinting it
    const normal = heightToNormal(c, 1.5);
    const [col, cg] = mk(size);
    cg.fillStyle = `#${base.getHexString()}`;
    cg.fillRect(0, 0, size, size);
    cg.globalCompositeOperation = 'overlay';
    cg.drawImage(c, 0, 0);
    cg.globalCompositeOperation = 'source-over';
    const [rough, rg] = mk(size);
    rg.fillStyle = '#8c8c8c'; rg.fillRect(0, 0, size, size);
    rg.globalAlpha = 0.35; rg.drawImage(c, 0, 0); rg.globalAlpha = 1;
    return { map: dataTex(col, [1, 1], true), normalMap: dataTex(normal), roughnessMap: dataTex(rough) };
  });
}

// Colours used for wood throughout the studio
const WOODS = new Set(['#3a2016', '#6a4128', '#5a3a24', '#4a2a1a', '#2a160e', '#3a2810', '#7a5a2a', '#6a4a2a', '#5a3a1a']);

// A physically based material picked from the old (colour, roughness, metalness) signature.
export function smartMaterial(color, roughness = 0.7, metalness = 0) {
  const hex = typeof color === 'string' ? new THREE.Color(color).getHexString() : new THREE.Color(color).getHexString();
  const key = `#${hex}`;
  if (!HIGH_QUALITY) return new THREE.MeshStandardMaterial({ color, roughness, metalness, normalMap: microNormal(), normalScale: new THREE.Vector2(0.15, 0.15) });
  if (metalness >= 0.7) {
    return new THREE.MeshPhysicalMaterial({
      color, metalness: 1, roughness: Math.max(0.12, roughness), roughnessMap: metalRough(),
      normalMap: microNormal(), normalScale: new THREE.Vector2(0.05, 0.05),
    });
  }
  if (WOODS.has(key)) {
    const w = woodSet(key);
    return new THREE.MeshPhysicalMaterial({
      map: w.map, normalMap: w.normalMap, roughnessMap: w.roughnessMap, normalScale: new THREE.Vector2(0.6, 0.6),
      roughness: 0.75, clearcoat: 0.25, clearcoatRoughness: 0.35,
    });
  }
  if (roughness >= 0.88 && roughness < 1) {
    // Upholstery / fabric: soft sheen and a woven texture
    const c = new THREE.Color(color);
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.9, sheen: 1, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.35),
      normalMap: fabricNormal(), normalScale: new THREE.Vector2(0.35, 0.35),
    });
  }
  if (roughness <= 0.42 && new THREE.Color(color).getHSL({}).l < 0.15) {
    // Dark low-roughness: leather / vinyl
    return new THREE.MeshPhysicalMaterial({
      color, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45,
      normalMap: leatherNormal(), normalScale: new THREE.Vector2(0.5, 0.5),
    });
  }
  return new THREE.MeshPhysicalMaterial({
    color, roughness, metalness,
    normalMap: microNormal(), normalScale: new THREE.Vector2(0.2, 0.2),
    ...(roughness < 0.4 ? { clearcoat: 0.3, clearcoatRoughness: 0.2 } : {}),
  });
}

// ── Room surfaces ────────────────────────────────────────────
// Glossy checker tile with grout, colour variation, scuffs and scratches.
export function tileFloor() {
  const size = 1024, n = 8, s = size / n, grout = 4;
  const [c, g] = mk(size);
  const [h, hg] = mk(size);
  const [r, rg] = mk(size);
  const rand = rng(77);
  g.fillStyle = '#3b3a37'; g.fillRect(0, 0, size, size);
  hg.fillStyle = '#000'; hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#e0e0e0'; rg.fillRect(0, 0, size, size);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const dark = (x + y) % 2 === 1;
    const v = (rand() - 0.5) * 10;
    g.fillStyle = dark ? `rgb(${18 + v},${20 + v},${23 + v})` : `rgb(${226 + v},${219 + v},${203 + v})`;
    g.fillRect(x * s + grout / 2, y * s + grout / 2, s - grout, s - grout);
    hg.fillStyle = '#fff'; hg.fillRect(x * s + grout, y * s + grout, s - grout * 2, s - grout * 2);
    hg.fillStyle = '#ccc'; hg.fillRect(x * s + grout / 2, y * s + grout / 2, s - grout, s - grout);
    hg.fillStyle = '#fff'; hg.fillRect(x * s + grout + 1, y * s + grout + 1, s - grout * 2 - 2, s - grout * 2 - 2);
    const rv = 55 + rand() * 30;
    rg.fillStyle = `rgb(${rv},${rv},${rv})`;
    rg.fillRect(x * s + grout / 2, y * s + grout / 2, s - grout, s - grout);
  }
  // Wear: smudges (rougher), scratches and soft dirt
  for (let i = 0; i < 70; i++) {
    const x = rand() * size, y = rand() * size, rr = 20 + rand() * 90;
    const gr = rg.createRadialGradient(x, y, 0, x, y, rr);
    gr.addColorStop(0, `rgba(170,170,170,${0.25 + rand() * 0.3})`); gr.addColorStop(1, 'rgba(170,170,170,0)');
    rg.fillStyle = gr; rg.fillRect(0, 0, size, size);
    const gd = g.createRadialGradient(x, y, 0, x, y, rr);
    gd.addColorStop(0, `rgba(60,50,40,${0.04 + rand() * 0.06})`); gd.addColorStop(1, 'rgba(60,50,40,0)');
    g.fillStyle = gd; g.fillRect(0, 0, size, size);
  }
  for (let i = 0; i < 260; i++) {
    const x = rand() * size, y = rand() * size, a = rand() * Math.PI, l = 10 + rand() * 60;
    rg.strokeStyle = `rgba(200,200,200,${0.2 + rand() * 0.3})`;
    rg.lineWidth = 0.6;
    rg.beginPath(); rg.moveTo(x, y); rg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); rg.stroke();
  }
  return {
    map: dataTex(c, [1, 1], true),
    normalMap: dataTex(heightToNormal(h, 3)),
    roughnessMap: dataTex(r),
  };
}

// Normal map from any colour canvas (bricks, pressed tin, wallpaper paper grain)
export function normalFrom(canvas, strength = 2, repeat = [1, 1]) {
  return dataTex(heightToNormal(canvas, strength), repeat);
}
export function paperNormal(repeat) {
  const t = once('paper', () => dataTex(heightToNormal(fbm(256, 3, 6), 0.8)));
  const c = t.clone();
  c.repeat.set(...repeat);
  c.needsUpdate = true;
  return c;
}

// Make every opaque mesh cast and receive shadows (glowing things and decals don't)
export function enableShadows(scene) {
  scene.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh) return;
    const m = o.material;
    const mats = Array.isArray(m) ? m : [m];
    const opaque = mats.every((x) => x && !x.transparent && x.visible !== false && !(x.isMeshBasicMaterial) && !(x.emissiveMap));
    o.castShadow = opaque && !(o.geometry?.type === 'PlaneGeometry' && !mats[0]?.alphaTest);
    o.receiveShadow = mats.every((x) => x && x.visible !== false && !x.isMeshBasicMaterial);
  });
}
