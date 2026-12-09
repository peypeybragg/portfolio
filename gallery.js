import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { HIGH_QUALITY, tileFloor, normalFrom, paperNormal, enableShadows } from './realism.js';
import { ARTIST, ARTWORKS, APPAREL, SCREENS, POSTERS, STUDIO_NOTES, JERSEYS, PHOTO_BOOTH, JUKEBOX } from './artworks.js';
import { makePlaceholder, makeGarment } from './placeholder.js';
import { runSketch } from './sketch-player.js';
import {
  PALETTE, NEON, whenFonts, toTexture, brickWall, starWallpaper, tinCeiling,
  neonSign, nightGlass, animatedScreen,
} from './textures.js';
import {
  gamesPoster, sportsPoster, westernPainting, jersey, pinballBackglass, pinballPlayfield,
  poolBall, tiffanyGlass, monsteraLeaf, pothosLeaf, shagRug, checkerboard, dogMat,
  eyeSign, baitSign, marqueeSign, vhsRow, vhsSpine, flipClock, mushroomPrint, mothFrame,
  photoStrip, stripCard, shadowBoxShirt, boothSign, recordLabel, jukeboxCards, jukeboxGrille, kibbleLabel, labPortrait, brassPlate,
} from './decor-art.js';
import { createKit } from './kit.js';
import {
  armchair, sofa, sideTable, tiffanyTableLamp, tiffanyFloorLamp, lavaLamp, rug, stainedGlassPanel,
  wallGlow, discoBall, updateProps, snakePlant, fern, hangingFern, plantStand, cowboyHat, trinketShelf,
} from './props.js';
import { Dog, Ball } from './dog.js';
import { JukeboxAudio } from './jukebox-audio.js';
import { PinballGame } from './pinball-game.js';
import { FosterAgent } from './foster-agent.js';
import { PoolGame } from './pool-game.js';

const section = document.getElementById('gallery');
const canvas = document.getElementById('gallery-canvas');
const enterBtn = document.getElementById('enter-btn');
const exitBtn = document.getElementById('exit-btn');
const throwBtn = document.getElementById('throw-btn');
const info = document.getElementById('art-info');
const infoAction = info.querySelector('.action');
const jukeboxPanel = document.getElementById('jukebox-panel');
const nowPlaying = document.getElementById('now-playing');
const joystick = document.getElementById('joystick');
const stick = joystick.querySelector('.stick');

const isTouch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('is-touch', isTouch);

// Canvas text needs the web fonts loaded first (give up after 2s).
await Promise.race([
  whenFonts('40px "Bungee"', '40px "Yellowtail"', '40px "Instrument Serif"', 'italic 40px "Instrument Serif"'),
  new Promise((r) => setTimeout(r, 2000)),
]);

// ── Studio settings (tweak freely) ───────────────────────────
const W = 11;            // studio width  (x, metres)
const D = 13;            // studio depth  (z)
const H = 3.8;           // ceiling height
const EYE = 1.65;        // visitor eye height
const WALK = 2.6;        // walking speed
const RUN = 5;           // speed while holding Shift
const RADIUS = 0.3;      // visitor collision radius
const LEFT = -W / 2, RIGHT = W / 2, BACK = -D / 2, FRONT = D / 2;
const PIT = { x0: -5.1, x1: -1.9, z0: 1.0, z1: 4.0, depth: 0.45 };
const { red: RED, rust: RUST, mustard: MUSTARD, cream: CREAM, teal: TEAL, navy: NAVY, ink: INK } = PALETTE;

// ── Renderer / scene / camera ────────────────────────────────
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.shadowMap.enabled = HIGH_QUALITY;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d10);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.2;

const camera = new THREE.PerspectiveCamera(70, 1, 0.05, 100);
camera.rotation.order = 'YXZ';
camera.position.set(-0.9, EYE, 5.3);

const k = createKit(scene, renderer);
const { maxAniso, mat, add, box, rbox, cyl, sphere, group, segment, planeTex, colliders, solid, blocked, hotspots, hotspot, action } = k;
const outside = (x, z, r) => x < LEFT + r || x > RIGHT - r || z < BACK + r || z > FRONT - r;
const lastName = ARTIST.name.split(' ').pop().toUpperCase();
const firstName = ARTIST.name.split(' ')[0].toUpperCase();
const dogName = ARTIST.dogName || 'Studio Dog';
const audio = new JukeboxAudio();

const loader = new THREE.TextureLoader();
const chrome = mat('#d4d7da', 0.22, 1);
const blackMetal = mat('#141414', 0.4, 0.6);
const brass = mat('#b08a3e', 0.3, 0.85);
const leather = mat('#121112', 0.38);
const walnut = mat('#3a2016', 0.5);
const wood = mat('#6a4128', 0.55);
const velvet = mat(RUST, 0.95);
const terracotta = mat('#b5552f', 0.85);
const invisible = new THREE.MeshBasicMaterial({ visible: false });
const tiffanyTex = toTexture(tiffanyGlass());

// ── Room shell ───────────────────────────────────────────────
{
  const paper = starWallpaper();
  const bricks = brickWall();
  const tin = tinCeiling();
  const side = THREE.BackSide;
  const wall = (rep) => new THREE.MeshStandardMaterial({ map: toTexture(paper, rep), normalMap: paperNormal(rep), normalScale: new THREE.Vector2(0.4, 0.4), roughness: 0.82, side });
  const room = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), [
    wall([D / 0.6, H / 0.6]),                                                                                              // +x east
    new THREE.MeshStandardMaterial({ map: toTexture(bricks, [D / 0.96, H / 0.9]), normalMap: normalFrom(bricks, 5, [D / 0.96, H / 0.9]), normalScale: new THREE.Vector2(1.2, 1.2), roughness: 0.95, side }), // −x west: brick
    new THREE.MeshStandardMaterial({ map: toTexture(tin, [W / 0.6, D / 0.6]), normalMap: normalFrom(tin, 4, [W / 0.6, D / 0.6]), roughness: 0.45, metalness: 0.6, side }),
    invisible,                                                                                                             // floor (below)
    wall([W / 0.6, H / 0.6]),                                                                                              // +z front
    wall([W / 0.6, H / 0.6]),                                                                                              // −z back
  ]);
  room.position.y = H / 2;
  scene.add(room);

  // Checkerboard floor with a hole cut for the conversation pit
  const shape = new THREE.Shape();
  shape.moveTo(LEFT, -FRONT); shape.lineTo(RIGHT, -FRONT); shape.lineTo(RIGHT, -BACK); shape.lineTo(LEFT, -BACK); shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(PIT.x0, -PIT.z1); hole.lineTo(PIT.x0, -PIT.z0); hole.lineTo(PIT.x1, -PIT.z0); hole.lineTo(PIT.x1, -PIT.z1); hole.closePath();
  shape.holes.push(hole);
  // Glossy tile: 35cm tiles, so one texture tile (8 × 8) spans 2.8m
  const tile = tileFloor();
  for (const t of [tile.map, tile.normalMap, tile.roughnessMap]) { t.repeat.set(1 / 2.8, 1 / 2.8); t.anisotropy = maxAniso; }
  add(new THREE.ShapeGeometry(shape), new THREE.MeshPhysicalMaterial({
    ...tile, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6),
    clearcoat: HIGH_QUALITY ? 0.6 : 0, clearcoatRoughness: 0.08,
  })).rotation.x = -Math.PI / 2;

  // Walnut wainscoting on the wallpapered walls
  for (const [w, d, x, z] of [[W, 0.04, 0, BACK + 0.02], [W, 0.04, 0, FRONT - 0.02], [0.04, D, RIGHT - 0.02, 0]]) {
    box(w, 0.95, d, walnut, x, 0.475, z);
    box(w, 0.05, d + 0.03, mat('#2a160e', 0.4), x, 0.97, z);
  }
  cyl(0.06, 0.06, D, blackMetal, LEFT + 0.8, H - 0.2, 0).rotation.x = Math.PI / 2;
}

// ── Lighting: cool ambient, warm pools of light ──────────────
scene.add(new THREE.HemisphereLight(0xbfd6ff, 0x3a2418, 0.32));
function spot(color, intensity, pos, target, angle = Math.PI / 5) {
  const s = new THREE.SpotLight(color, intensity, 12, angle, 0.6, 1.3);
  s.position.set(...pos);
  s.target.position.set(...target);
  scene.add(s, s.target);
  box(0.1, 0.14, 0.1, blackMetal, pos[0], H - 0.07, pos[2]);
  return s;
}
for (const x of [-2.4, 2.4]) spot(0xfff0dc, 24, [x, H - 0.2, BACK + 2.2], [x, 1.9, BACK], Math.PI / 4.2);
spot(0xfff0dc, 18, [RIGHT - 2.0, H - 0.2, -3.2], [RIGHT, 1.7, -3.2], Math.PI / 4.5);

// Festoon string lights criss-crossing the ceiling
const bulbMats = [CREAM, MUSTARD, RED, '#8ee6e0'].map((c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
const bulbGeo = new THREE.SphereGeometry(0.035, 10, 8);
function festoon(a, b, sag) {
  const mid = a.clone().lerp(b, 0.5);
  mid.y -= sag * 2;
  const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
  add(new THREE.TubeGeometry(curve, 30, 0.005, 4), mat('#111'));
  const n = Math.floor(a.distanceTo(b) / 0.42);
  for (let i = 1; i < n; i++) {
    const p = curve.getPoint(i / n);
    add(bulbGeo, bulbMats[i % 4], p.x, p.y - 0.05, p.z);
  }
}
festoon(new THREE.Vector3(LEFT + 0.3, H - 0.1, -4.5), new THREE.Vector3(RIGHT - 0.3, H - 0.1, 1.2), 0.4);
festoon(new THREE.Vector3(LEFT + 0.3, H - 0.1, 4.5), new THREE.Vector3(RIGHT - 0.3, H - 0.1, -1.2), 0.4);

// ── Neon signs ───────────────────────────────────────────────
function neon(text, opts, width, height, pos, rotY, lightPos) {
  const { canvas: c } = neonSign(text, opts);
  const m = add(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: toTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), ...pos);
  m.rotation.y = rotY;
  let light = null;
  if (lightPos) {
    light = new THREE.PointLight(opts.color, 3, 5, 1.6);
    light.position.set(...lightPos);
    scene.add(light);
  }
  return { mesh: m, light };
}
neon(ARTIST.name, { color: NEON.red }, 4, 1, [0, 3.2, BACK + 0.06], 0, [0, 3.05, BACK + 0.8]);
neon('walk-ins welcome', { color: NEON.cyan }, 2.8, 0.7, [LEFT + 0.03, 2.9, -4.6], Math.PI / 2);
const riverRat = neon('River Rat', { color: NEON.red }, 2.6, 0.75, [RIGHT - 0.05, 3.0, -3.2], -Math.PI / 2, [RIGHT - 0.8, 2.9, -3.2]);
hotspot(riverRat.mesh, { title: 'River Rat', description: STUDIO_NOTES.riverRat }, 'Apparel');
neon(dogName, { color: NEON.cyan }, 1.1, 0.36, [LEFT + 0.03, 1.25, 0.3], Math.PI / 2);
const openSign = neon('OPEN', { color: NEON.red, font: 'Bungee', w: 1024, h: 384 }, 0.6, 0.225, [-4.15, 1.6, FRONT - 0.1], Math.PI);

// ── Framed things ────────────────────────────────────────────
const FINISHES = [mat('#0f0f0f', 0.35, 0.2), brass, walnut, mat(RED, 0.5), mat(CREAM, 0.6), mat(TEAL, 0.5)];
const unitBox = new THREE.BoxGeometry(1, 1, 0.06);
const unitPlane = new THREE.PlaneGeometry(1, 1);

// Hang a picture inside maxW × maxH. `fallback` makes a canvas when src is empty or fails.
function hang({ x, y, z, rotY, maxW, maxH }, src, fallback, finish, matte = true) {
  const g = group(x, y, z, rotY);
  const frame = add(unitBox, finish, 0, 0, 0.03, g);
  const mt = matte ? add(unitPlane, mat('#efe8d8', 0.9), 0, 0, 0.061, g) : null;
  const picMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
  const pic = add(unitPlane, picMat, 0, 0, 0.063, g);
  const apply = (tex, aspect) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = maxAniso;
    picMat.map = tex;
    picMat.needsUpdate = true;
    const pad = matte ? Math.min(maxW, maxH) * 0.06 : 0, border = 0.04;
    const aw = maxW - 2 * (pad + border), ah = maxH - 2 * (pad + border);
    let h = ah, w = h * aspect;
    if (w > aw) { w = aw; h = w / aspect; }
    pic.scale.set(w, h, 1);
    mt?.scale.set(w + pad * 2, h + pad * 2, 1);
    frame.scale.set(w + (pad + border) * 2, h + (pad + border) * 2, 1);
  };
  const useFallback = () => { const c = fallback(); apply(toTexture(c), c.width / c.height); };
  if (isSketch(src)) {
    // A live code sketch (Processing → p5.js): runs in the frame; clicking the frame clicks the sketch
    runSketch(src).then((s) => {
      const tex = new THREE.CanvasTexture(s.canvas);
      s.onFrame = () => { tex.needsUpdate = true; };
      apply(tex, s.canvas.width / s.canvas.height);
      // Show the sketch's exact colors, like a screen (room lighting would wash them out)
      pic.material = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
      if (s.meta.app) {
        // A full app (e.g. Chromaphone): clicking the frame opens it full-size
        pic.userData.onClick = () => openSketchApp(s);
        if (g.userData.info) action(g, `Open ${s.meta.title || 'app'}`, () => openSketchApp(s));
        clickables.push(pic);
      } else if (s.interactive) {
        pic.userData.onClick = () => { const uv = lastClickHit?.uv; if (uv) s.click(uv.x, uv.y); };
        clickables.push(pic);
      }
    }).catch((err) => { console.warn('Sketch failed:', src, err); useFallback(); });
  } else if (isVideo(src)) {
    // Videos play silently on a loop inside the frame, like a moving painting
    const v = document.createElement('video');
    v.src = src;
    v.muted = true; v.loop = true; v.playsInline = true;
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.addEventListener('loadeddata', () => apply(new THREE.VideoTexture(v), v.videoWidth / v.videoHeight), { once: true });
    v.addEventListener('error', useFallback, { once: true });
    v.play().catch(() => {});
  } else if (src) {
    loader.load(src, (t) => apply(t, t.image.width / t.image.height), undefined, useFallback);
  } else {
    useFallback();
  }
  return g;
}
const isVideo = (src) => /\.(mp4|webm|mov|m4v)$/i.test(src || '');
const isSketch = (src) => /\.js$/i.test(src || '');

// A jersey on the wall: a drawn jersey, or (with src) a photo cut-out of your own shirt in a shadow box
const shadowBoxFrame = new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.45, metalness: 0.2 });
function hangJersey(slot, jer, finish, lastName) {
  if (!jer.src) return hang(slot, '', () => jersey(jer, lastName), finish, false);
  const img = new Image();
  img.onload = () => {
    const g = hang(slot, '', () => shadowBoxShirt(img, jer), shadowBoxFrame, false);
    hotspot(g, jer, 'apparel');
  };
  img.onerror = () => hang(slot, '', () => jersey(jer, lastName), finish, false);
  img.src = jer.src;
}

// ── Flash wall (ARTWORKS): salon-style, 17 frames ────────────
{
  const z = BACK + 0.05;
  const slots = [{ x: 0, y: 1.8, z, rotY: 0, maxW: 2.2, maxH: 1.6 }];
  for (const x of [1.95, 3.0, 4.05])
    for (const y of [2.35, 1.3])
      for (const s of [-1, 1]) slots.push({ x: s * x, y, z, rotY: 0, maxW: 0.95, maxH: 0.86 });
  for (const x of [3.0, 4.05]) for (const s of [-1, 1]) slots.push({ x: s * x, y: 3.22, z, rotY: 0, maxW: 0.8, maxH: 0.66 });
  ARTWORKS.slice(0, slots.length).forEach((art, i) => {
    const g = hang(slots[i], art.src, () => makePlaceholder(i), i === 0 ? brass : FINISHES[(i * 7) % FINISHES.length]);
    hotspot(g, art, 'art');
  });
}

// ── Tattoo station (back-left) ───────────────────────────────
{
  const chair = group(-3.9, 0, -4.5);
  cyl(0.3, 0.34, 0.08, chrome, 0, 0.04, 0, chair);
  cyl(0.07, 0.07, 0.45, chrome, 0, 0.3, 0, chair);
  rbox(0.64, 0.14, 0.8, leather, 0, 0.6, 0, chair);
  rbox(0.64, 0.12, 0.85, leather, 0, 0.86, -0.72, chair).rotation.x = 0.5;
  rbox(0.36, 0.1, 0.3, leather, 0, 1.12, -1.22, chair).rotation.x = 0.5;
  rbox(0.64, 0.12, 0.72, leather, 0, 0.47, 0.72, chair).rotation.x = 0.35;
  for (const x of [-0.42, 0.42]) {
    rbox(0.12, 0.08, 0.7, leather, x, 0.8, -0.1, chair, 0.03);
    cyl(0.02, 0.02, 0.2, chrome, x, 0.7, -0.1, chair);
  }
  solid(chair);

  const stool = group(-2.8, 0, -3.8);
  for (let i = 0; i < 5; i++) {
    const leg = box(0.28, 0.03, 0.04, chrome, 0, 0.06, 0, stool);
    leg.rotation.y = (i / 5) * Math.PI * 2;
    leg.translateX(0.14);
  }
  cyl(0.03, 0.03, 0.42, chrome, 0, 0.28, 0, stool);
  rbox(0.4, 0.09, 0.4, leather, 0, 0.53, 0, stool, 0.04);
  solid(stool);

  const lamp = group(-5.0, 0, -5.8);
  cyl(0.18, 0.2, 0.05, blackMetal, 0, 0.025, 0, lamp);
  cyl(0.02, 0.02, 1.8, blackMetal, 0, 0.9, 0, lamp);
  box(0.9, 0.03, 0.03, blackMetal, 0.45, 1.8, 0, lamp).rotation.z = -0.25;
  add(new THREE.ConeGeometry(0.14, 0.2, 20, 1, true), new THREE.MeshStandardMaterial({ color: 0x141414, roughness: 0.4, metalness: 0.6, side: THREE.DoubleSide }), 0.88, 1.62, 0, lamp);
  add(new THREE.CircleGeometry(0.13, 20), new THREE.MeshBasicMaterial({ color: 0xfff6e6, toneMapped: false }), 0.88, 1.53, 0, lamp).rotation.x = Math.PI / 2;
  const task = new THREE.SpotLight(0xfff3e0, 12, 5, Math.PI / 4, 0.5, 1.5);
  task.position.set(-4.12, 1.5, -5.8);
  task.target.position.set(-3.9, 0.6, -4.5);
  scene.add(task, task.target);
  solid(lamp);

  const cart = group(-5.0, 0, -3.4);
  cyl(0.025, 0.025, 0.85, chrome, 0, 0.43, 0, cart);
  cyl(0.22, 0.22, 0.03, chrome, 0, 0.05, 0, cart);
  rbox(0.55, 0.03, 0.4, chrome, 0, 0.87, 0, cart, 0.01);
  [RED, INK, '#3ff3ff', MUSTARD, RUST, TEAL, CREAM].forEach((col, i) => {
    cyl(0.025, 0.025, 0.1, mat(col, 0.3), -0.2 + (i % 4) * 0.12, 0.94, -0.1 + Math.floor(i / 4) * 0.12, cart, 12);
  });
  box(0.14, 0.05, 0.05, blackMetal, 0.15, 0.91, 0.12, cart);
  solid(cart);
}

// ── Gilded octagonal mirror by the tattoo chair ──────────────
const mirror = { cam: null, glass: null };
{
  const octagon = (w, h, c) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2 + c, -h / 2); s.lineTo(w / 2 - c, -h / 2); s.lineTo(w / 2, -h / 2 + c); s.lineTo(w / 2, h / 2 - c);
    s.lineTo(w / 2 - c, h / 2); s.lineTo(-w / 2 + c, h / 2); s.lineTo(-w / 2, h / 2 - c); s.lineTo(-w / 2, -h / 2 + c); s.closePath();
    return s;
  };
  const mg = group(LEFT + 0.03, 1.62, -3.25, Math.PI / 2);
  const outer = octagon(0.78, 1.12, 0.16), inner = octagon(0.6, 0.94, 0.12);
  outer.holes.push(new THREE.Path(inner.getPoints()));
  add(new THREE.ExtrudeGeometry(outer, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 }), brass, 0, 0, 0, mg);
  const rt = new THREE.WebGLCubeRenderTarget(256);
  mirror.cam = new THREE.CubeCamera(0.05, 30, rt);
  mirror.cam.position.set(LEFT + 0.7, 1.62, -3.25);
  scene.add(mirror.cam);
  mirror.glass = add(new THREE.ShapeGeometry(inner), new THREE.MeshStandardMaterial({ envMap: rt.texture, metalness: 1, roughness: 0.03, color: 0xdddddd }), 0, 0, 0.03, mg);
}

// ── Texas corner: longhorn, western paintings, saguaro ───────
{
  const bone = mat('#e8dcc4', 0.7);
  const hornTip = mat('#3a2a1c', 0.5);
  const skull = group(LEFT + 0.08, 2.75, -1.1, Math.PI / 2);
  sphere(0.11, bone, 0, 0, 0, skull).scale.set(1.15, 0.9, 0.7);
  cyl(0.05, 0.08, 0.32, bone, 0, -0.2, 0.03, skull);
  for (const s of [-1, 1]) {
    sphere(0.03, mat(INK), s * 0.065, -0.02, 0.07, skull);
    sphere(0.015, mat(INK), s * 0.025, -0.35, 0.07, skull);
    const pts = [[0.08, 0.04, 0], [0.28, 0.08, 0.02], [0.48, 0.05, 0.03], [0.66, 0.13, 0.04], [0.74, 0.3, 0.05]].map(([x, y, z]) => new THREE.Vector3(s * x, y, z));
    for (let i = 0; i < pts.length - 1; i++) {
      const m = i >= 3 ? hornTip : bone;
      segment(pts[i], pts[i + 1], 0.045 - i * 0.009, 0.045 - (i + 1) * 0.009, m, skull);
      if (i > 0) sphere(0.045 - i * 0.009, m, pts[i].x, pts[i].y, pts[i].z, skull);
    }
  }

  POSTERS.western.slice(0, 2).forEach((p, i) => {
    const g = hang({ x: LEFT + 0.05, y: 2.3, z: [-2.25, 0.05][i], rotY: Math.PI / 2, maxW: 1.0, maxH: 0.78 }, p.src, () => westernPainting(i), brass);
    if (p.src) hotspot(g, p, 'art');
  });

  const cactus = group(-5.05, 0, -2.3);
  cyl(0.2, 0.15, 0.35, terracotta, 0, 0.175, 0, cactus);
  const green = mat('#3f7a45', 0.7);
  add(new THREE.CapsuleGeometry(0.08, 0.8, 4, 10), green, 0, 0.8, 0, cactus);
  add(new THREE.CapsuleGeometry(0.05, 0.14, 4, 8), green, 0.12, 0.75, 0, cactus).rotation.z = Math.PI / 2;
  add(new THREE.CapsuleGeometry(0.05, 0.25, 4, 8), green, 0.2, 0.92, 0, cactus);
  add(new THREE.CapsuleGeometry(0.045, 0.12, 4, 8), green, -0.11, 0.95, 0, cactus).rotation.z = Math.PI / 2;
  add(new THREE.CapsuleGeometry(0.045, 0.2, 4, 8), green, -0.18, 1.08, 0, cactus);
  solid(cactus);
}

// ── Jukebox (under the longhorn) ─────────────────────────────
const jb = { tubes: [], record: null, light: null, pulse: 0 };
{
  const g = group(LEFT + 0.4, 0, -1.1, Math.PI / 2);
  rbox(0.92, 0.12, 0.62, walnut, 0, 0.06, 0, g, 0.02);
  rbox(0.9, 1.05, 0.6, walnut, 0, 0.645, 0, g, 0.03);
  add(new THREE.CylinderGeometry(0.45, 0.45, 0.6, 32, 1, false, Math.PI / 2, Math.PI), walnut, 0, 1.17, 0, g).rotation.x = Math.PI / 2;
  const tubeA = new THREE.MeshBasicMaterial({ color: RED, toneMapped: false });
  const tubeB = new THREE.MeshBasicMaterial({ color: MUSTARD, toneMapped: false });
  jb.tubes.push(tubeA, tubeB);
  add(new THREE.TorusGeometry(0.41, 0.028, 10, 40, Math.PI), tubeA, 0, 1.17, 0.305, g);
  add(new THREE.TorusGeometry(0.33, 0.016, 8, 40, Math.PI), tubeB, 0, 1.17, 0.305, g);
  for (const s of [-1, 1]) box(0.055, 1.0, 0.03, tubeA, s * 0.41, 0.66, 0.305, g);
  add(new THREE.CircleGeometry(0.3, 32, 0, Math.PI), mat('#1a0f0a', 0.4), 0, 1.17, 0.302, g);
  jb.record = add(new THREE.CircleGeometry(0.13, 40), new THREE.MeshStandardMaterial({ map: toTexture(recordLabel()), roughness: 0.3 }), 0, 1.3, 0.306, g);
  planeTex(0.74, 0.19, jukeboxCards(JUKEBOX.map((t) => t.title)), { roughness: 0.5 }, g).position.set(0, 1.0, 0.302);
  planeTex(0.66, 0.46, jukeboxGrille(), { roughness: 0.6 }, g).position.set(0, 0.5, 0.302);
  for (const y of [0.87, 1.12]) box(0.8, 0.02, 0.02, chrome, 0, y, 0.31, g);
  jb.light = new THREE.PointLight(0xff5040, 1.2, 3, 1.5);
  jb.light.position.set(LEFT + 1.1, 1.0, -1.1);
  scene.add(jb.light);
  solid(g);
  g.userData.info = { title: 'Jukebox', meta: 'Things I love', description: STUDIO_NOTES.jukebox, jukebox: true };
  hotspots.push(g);
}

// ── Conversation pit + Foster's portrait ─────────────────────
{
  const { x0, x1, z0, z1, depth } = PIT;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, pw = x1 - x0, pd = z1 - z0;
  add(new THREE.PlaneGeometry(pw, pd), mat('#3a2016', 0.9), cx, -depth, cz).rotation.x = -Math.PI / 2;
  add(new THREE.CircleGeometry(1.1, 48), new THREE.MeshStandardMaterial({ map: toTexture(shagRug()), roughness: 1 }), cx + 0.3, -depth + 0.005, cz).rotation.x = -Math.PI / 2;
  for (const [w, d, x, z] of [[pw, 0.02, cx, z0], [pw, 0.02, cx, z1], [0.02, pd, x0, cz], [0.02, pd, x1, cz]]) {
    box(w, depth, d, walnut, x, -depth / 2, z);
    box(w + 0.06, 0.03, d + 0.06, mat('#2a160e', 0.4), x, 0.012, z);
  }
  const seatY = -depth + 0.19;
  rbox(0.6, 0.38, pd - 0.04, velvet, x0 + 0.32, seatY, cz, scene, 0.08);
  rbox(pw - 1.2, 0.38, 0.6, velvet, cx - 0.05, seatY, z0 + 0.32, scene, 0.08);
  rbox(pw - 1.2, 0.38, 0.6, velvet, cx - 0.05, seatY, z1 - 0.32, scene, 0.08);
  rbox(0.2, 0.52, pd - 0.1, velvet, x0 + 0.12, 0.16, cz, scene, 0.08);
  rbox(pw - 0.7, 0.52, 0.2, velvet, cx - 0.2, 0.16, z0 + 0.12, scene, 0.08);
  rbox(pw - 0.7, 0.52, 0.2, velvet, cx - 0.2, 0.16, z1 - 0.12, scene, 0.08);
  box(0.5, 0.22, 1.1, walnut, x1 - 0.27, -depth + 0.11, cz);
  const pillowCols = [MUSTARD, CREAM, TEAL, RED, MUSTARD, NAVY, CREAM, RED];
  [[x0 + 0.38, z0 + 0.7], [x0 + 0.38, cz - 0.35], [x0 + 0.38, cz + 0.45], [x0 + 0.38, z1 - 0.7],
    [cx - 0.45, z0 + 0.36], [cx + 0.45, z0 + 0.36], [cx - 0.3, z1 - 0.36], [cx + 0.5, z1 - 0.36]].forEach(([x, z], i) => {
    const pillow = rbox(0.4, 0.4, 0.13, mat(pillowCols[i], 0.95), x, -depth + 0.55, z, scene, 0.06);
    const onWest = i < 4;
    pillow.rotation.set(onWest ? 0 : (z < cz ? 0.25 : -0.25), onWest ? Math.PI / 2 : 0, Math.sin(i * 2.3) * 0.3);
  });
  cyl(0.42, 0.42, 0.05, walnut, cx + 0.3, -depth + 0.36, cz, scene, 32);
  cyl(0.15, 0.2, 0.33, walnut, cx + 0.3, -depth + 0.17, cz, scene, 16);
  const board = add(new THREE.PlaneGeometry(0.32, 0.32), new THREE.MeshStandardMaterial({ map: toTexture(checkerboard()), roughness: 0.6 }), cx + 0.2, -depth + 0.39, cz - 0.08);
  board.rotation.set(-Math.PI / 2, 0, 0.3);
  lavaLamp(k, cx + 0.5, -depth + 0.385, cz + 0.18, '#ffb347', 0.9);
  colliders.push(new THREE.Box3(new THREE.Vector3(x0 - 0.05, -depth, z0 - 0.05), new THREE.Vector3(x1 + 0.05, 0.45, z1 + 0.05)));

  // Foster's portrait: gilt frame, brass nameplate and a picture light
  const pg = group(LEFT + 0.04, 2.2, cz, Math.PI / 2);
  const rect = (w, h) => {
    const s = new THREE.Shape();
    s.moveTo(-w / 2, -h / 2); s.lineTo(w / 2, -h / 2); s.lineTo(w / 2, h / 2); s.lineTo(-w / 2, h / 2); s.closePath();
    return s;
  };
  const outer = rect(1.24, 1.5);
  outer.holes.push(new THREE.Path(rect(1.02, 1.27).getPoints()));
  add(new THREE.ExtrudeGeometry(outer, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 3 }), brass, 0, 0, 0, pg);
  const lip = rect(1.04, 1.29);
  lip.holes.push(new THREE.Path(rect(1.0, 1.25).getPoints()));
  add(new THREE.ExtrudeGeometry(lip, { depth: 0.06, bevelEnabled: false }), walnut, 0, 0, 0, pg);
  const portraitMat = new THREE.MeshStandardMaterial({ map: toTexture(labPortrait()), roughness: 0.55 });
  add(new THREE.PlaneGeometry(1.0, 1.25), portraitMat, 0, 0, 0.03, pg);
  if (ARTIST.dogPortrait) loader.load(ARTIST.dogPortrait, (t) => { t.colorSpace = THREE.SRGBColorSpace; portraitMat.map = t; portraitMat.needsUpdate = true; });
  planeTex(0.36, 0.09, brassPlate(dogName), { roughness: 0.3 }, pg).position.set(0, -0.84, 0.09);
  box(0.03, 0.03, 0.26, brass, 0, 0.9, 0.13, pg);
  cyl(0.03, 0.03, 0.55, brass, 0, 0.9, 0.26, pg, 16).rotation.z = Math.PI / 2;
  box(0.5, 0.012, 0.03, new THREE.MeshBasicMaterial({ color: 0xfff1d0, toneMapped: false }), 0, 0.875, 0.26, pg);
  const pic = new THREE.SpotLight(0xfff0d8, 9, 3, Math.PI / 4.5, 0.6, 1.2);
  pic.position.set(LEFT + 0.35, 3.08, cz);
  pic.target.position.set(LEFT, 2.1, cz);
  scene.add(pic, pic.target);

  // Retro games posters flanking the portrait
  POSTERS.games.slice(0, 2).forEach((p, i) => {
    const g = hang({ x: LEFT + 0.05, y: 2.1, z: [1.2, 3.8][i], rotY: Math.PI / 2, maxW: 0.64, maxH: 0.9 }, p.src, () => gamesPoster(i, p.title), [FINISHES[0], FINISHES[3]][i], false);
    if (p.src) hotspot(g, p, 'art');
  });

  // Tiffany lamp table at the corner of the pit
  sideTable(k, -1.45, 4.4);
  tiffanyTableLamp(k, -1.45, 0.62, 4.4);
}

// ── Pool table under a stained-glass billiard lamp ───────────
{
  const felt = mat('#1d6b66', 0.95);
  const t = group(0.9, 0, -2.9);
  for (const [x, z] of [[-0.55, -1.05], [0.55, -1.05], [-0.55, 1.05], [0.55, 1.05]]) rbox(0.16, 0.62, 0.16, walnut, x, 0.31, z, t, 0.03);
  rbox(1.42, 0.2, 2.54, walnut, 0, 0.66, 0, t, 0.03);
  box(1.12, 0.04, 2.24, felt, 0, 0.77, 0, t);
  for (const s of [-1, 1]) {
    rbox(0.15, 0.08, 2.54, wood, s * 0.635, 0.82, 0, t, 0.02);
    rbox(1.42, 0.08, 0.15, wood, 0, 0.82, s * 1.195, t, 0.02);
    box(0.05, 0.05, 2.1, felt, s * 0.54, 0.815, 0, t);
    box(0.96, 0.05, 0.05, felt, 0, 0.815, s * 1.095, t);
  }
  for (const [x, z] of [[-0.57, -1.13], [0.57, -1.13], [-0.58, 0], [0.58, 0], [-0.57, 1.13], [0.57, 1.13]]) cyl(0.06, 0.06, 0.02, mat('#050505'), x, 0.862, z, t, 16);
  const order = [1, 9, 2, 10, 8, 3, 11, 7, 14, 4, 5, 13, 15, 6, 12];
  let n = 0;
  const ballGeo = new THREE.SphereGeometry(0.028, 20, 14);
  for (let r = 0; r < 5; r++) for (let i = 0; i <= r; i++) {
    const b = add(ballGeo, new THREE.MeshStandardMaterial({ map: toTexture(poolBall(order[n++])), roughness: 0.15 }), (i - r / 2) * 0.057, 0.818, -0.55 - r * 0.0495, t);
    b.rotation.set(Math.random() * 6, Math.random() * 6, 0);
  }
  add(ballGeo, new THREE.MeshStandardMaterial({ map: toTexture(poolBall(0)), roughness: 0.15 }), 0.1, 0.818, 0.6, t);
  const cueA = new THREE.Vector3(-0.35, 0.84, 1.0), cueB = new THREE.Vector3(0.3, 0.84, -0.3);
  segment(cueA, cueA.clone().lerp(cueB, 0.35), 0.014, 0.011, mat(INK, 0.4), t);
  segment(cueA.clone().lerp(cueB, 0.35), cueB, 0.011, 0.006, mat('#d8b27a', 0.5), t);
  box(0.022, 0.022, 0.022, mat('#2a6fb0', 0.9), 0.62, 0.875, 0.8, t);
  solid(t);
  hotspot(t, { title: '8-Ball Pool', description: `Play a game of 8-ball against ${ARTIST.dogName || 'Foster'}.` }, 'Game');
  action(t, 'Play 8-ball', () => openPool());

  const lamp = group(0.9, H - 0.85, -2.9);
  for (const z of [-0.6, 0.6]) cyl(0.006, 0.006, 0.85, brass, 0, 0.42, z, lamp, 6);
  rbox(0.1, 0.07, 1.6, walnut, 0, 0, 0, lamp, 0.02);
  const shadeMat = new THREE.MeshStandardMaterial({ map: tiffanyTex, emissiveMap: tiffanyTex, emissive: 0xffffff, emissiveIntensity: 0.7, roughness: 0.3, side: THREE.DoubleSide });
  for (const z of [-0.55, 0, 0.55]) {
    add(new THREE.ConeGeometry(0.2, 0.17, 24, 1, true), shadeMat, 0, -0.12, z, lamp);
    add(new THREE.CircleGeometry(0.08, 16), new THREE.MeshBasicMaterial({ color: 0xfff1d0, toneMapped: false }), 0, -0.17, z, lamp).rotation.x = Math.PI / 2;
  }
  const s = new THREE.SpotLight(0xfff0d8, 22, 5, Math.PI / 3, 0.5, 1.4);
  s.position.set(0.9, H - 1.05, -2.9);
  s.target.position.set(0.9, 0.8, -2.9);
  scene.add(s, s.target);
}

// ── Screens ──────────────────────────────────────────────────
const screens = [];
const clickables = [];   // 3D buttons visitors can click (or press E while aiming at)
function screen(item, w, h, parent, pos, fallback, label, caption = true) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ toneMapped: false }));
  m.position.set(...pos);
  parent.add(m);
  let video = null;
  const setMap = (tex) => { tex.colorSpace = THREE.SRGBColorSpace; m.material.map = tex; m.material.needsUpdate = true; };
  const procedural = () => { const s = animatedScreen(fallback, label); screens.push(s); setMap(s.texture); };
  if (item?.src && /\.(mp4|webm|mov)$/i.test(item.src)) {
    video = document.createElement('video');
    video.src = item.src;
    video.muted = true; video.loop = true; video.playsInline = true;
    video.setAttribute('muted', ''); video.setAttribute('playsinline', '');
    video.addEventListener('error', procedural, { once: true });
    video.play().catch(() => {});
    setMap(new THREE.VideoTexture(video));
  } else if (item?.src) {
    loader.load(item.src, setMap, undefined, procedural);
  } else {
    procedural();
  }
  if (item && caption) hotspot(m, item, 'digital');
  return { mesh: m, video };
}

// ── Plants: pothos (instanced leaves) + monstera ─────────────
const pothosLeaves = [];
const vineMat = mat('#2f6b2a', 0.8);
function pothos(pos, out = new THREE.Vector3(), { vines = 5, length = 12, pot = true } = {}) {
  if (pot) {
    cyl(0.13, 0.1, 0.16, terracotta, pos.x, pos.y + 0.08, pos.z, scene, 16);
    cyl(0.12, 0.12, 0.01, mat('#2a1c14', 1), pos.x, pos.y + 0.16, pos.z, scene, 16);
  }
  const top = pos.clone().add(new THREE.Vector3(0, 0.17, 0));
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    pothosLeaves.push({ p: top.clone().add(new THREE.Vector3(Math.cos(a) * 0.09, 0.05 + (i % 2) * 0.04, Math.sin(a) * 0.09)), n: new THREE.Vector3(Math.cos(a), 1.5, Math.sin(a)), s: 0.11 });
  }
  for (let v = 0; v < vines; v++) {
    const a = (v / vines) * Math.PI * 2 + Math.random();
    const sideways = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(0.11);
    const pts = [top.clone().add(sideways)];
    const len = Math.round(length * (0.6 + Math.random() * 0.6));
    for (let i = 1; i <= len; i++) {
      const step = new THREE.Vector3(Math.sin(i * 0.7 + v) * 0.025, i < 2 ? 0 : -0.075, Math.cos(i * 0.6 + v) * 0.025)
        .addScaledVector(out, i < 3 ? 0.07 : 0.012)
        .addScaledVector(sideways, i < 3 ? 0.3 : 0);
      pts.push(pts[pts.length - 1].clone().add(step));
    }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, 0.004, 4), vineMat);
    pts.slice(1).forEach((p, i) => {
      pothosLeaves.push({ p, n: new THREE.Vector3(Math.sin(i * 2.1 + v), 0.3, Math.cos(i * 1.7 + v)).add(out), s: 0.07 + Math.random() * 0.04 });
    });
  }
}
function hangingPothos(x, z, drop = 1.1) {
  const y = H - drop;
  for (const a of [0, 2.1, 4.2]) segment(new THREE.Vector3(x, H, z), new THREE.Vector3(x + Math.cos(a) * 0.12, y + 0.14, z + Math.sin(a) * 0.12), 0.004, 0.004, mat(CREAM, 0.9));
  add(new THREE.SphereGeometry(0.14, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(CREAM, 0.8), x, y + 0.14, z);
  pothos(new THREE.Vector3(x, y - 0.02, z), new THREE.Vector3(), { pot: false, vines: 6, length: 14 });
}
const monsteraMat = new THREE.MeshStandardMaterial({ map: toTexture(monsteraLeaf()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
const stemMat = mat('#2f6b3a', 0.7);
function monstera(x, z, scale = 1) {
  const p = group(x, 0, z);
  p.scale.setScalar(scale);
  cyl(0.25, 0.19, 0.42, mat(CREAM, 0.7), 0, 0.21, 0, p, 24);
  cyl(0.255, 0.25, 0.05, mat(RED, 0.6), 0, 0.33, 0, p, 24);
  cyl(0.23, 0.23, 0.02, mat('#2a1c14', 1), 0, 0.42, 0, p, 24);
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2 + Math.sin(i * 3) * 0.3;
    const stem = group(0, 0, 0, a, p);
    const h = 0.75 + (i % 3) * 0.25, r = 0.18 + (i % 2) * 0.15;
    segment(new THREE.Vector3(0, 0.42, 0), new THREE.Vector3(0, h, r), 0.012, 0.009, stemMat, stem);
    const pivot = group(0, h, r, 0, stem);
    pivot.rotation.x = 0.9 + (i % 3) * 0.2;
    const size = 0.5 + (i % 4) * 0.07;
    add(unitPlane, monsteraMat, 0, size / 2, 0, pivot).scale.set(size, size, 1);
  }
  colliders.push(new THREE.Box3(new THREE.Vector3(x - 0.27 * scale, 0, z - 0.27 * scale), new THREE.Vector3(x + 0.27 * scale, 0.5, z + 0.27 * scale)));
}

// ── Pinball machines (press E to play for real) ──────────────
const chaseLights = [];
const bulbGeoSmall = new THREE.SphereGeometry(0.014, 8, 6);
function pinball(x, z, rotY, theme, title, note) {
  const g = group(x, 0, z, rotY);
  const body = theme === 'halloween' ? mat('#1c1420', 0.4) : mat(NAVY, 0.4);
  for (const [lx, lz] of [[-0.31, 0.58], [0.31, 0.58], [-0.31, -0.55], [0.31, -0.55]]) box(0.05, 0.78, 0.05, blackMetal, lx, 0.39, lz, g);
  const cab = group(0, 0.93, 0, 0, g);
  cab.rotation.x = 0.06;
  rbox(0.72, 0.32, 1.3, body, 0, 0, 0, cab, 0.03);
  const field = planeTex(0.64, 1.2, pinballPlayfield(theme), { roughness: 0.15 }, cab);
  field.position.y = 0.161;
  field.rotation.x = -Math.PI / 2;
  for (const s of [-1, 1]) box(0.03, 0.05, 1.3, chrome, s * 0.35, 0.17, 0, cab);
  box(0.26, 0.16, 0.02, blackMetal, 0, -0.02, 0.66, cab);
  for (const s of [-1, 1]) {
    box(0.03, 0.05, 0.005, new THREE.MeshBasicMaterial({ color: 0xff3b3b, toneMapped: false }), s * 0.05, -0.01, 0.672, cab);
    cyl(0.018, 0.018, 0.03, mat(RED, 0.3), s * 0.365, 0.08, 0.5, cab, 12).rotation.z = Math.PI / 2;
  }
  cyl(0.012, 0.012, 0.1, chrome, 0.25, 0.08, 0.68, cab, 8).rotation.x = Math.PI / 2;
  rbox(0.74, 0.82, 0.22, body, 0, 1.62, -0.56, g, 0.03);
  const bgTex = toTexture(pinballBackglass(theme));
  add(new THREE.PlaneGeometry(0.62, 0.72), new THREE.MeshStandardMaterial({ map: bgTex, emissiveMap: bgTex, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.3 }), 0, 1.62, -0.448, g);
  const lights = [];
  for (let i = 0; i < 18; i++) {
    const u = i / 18;
    const [bx, by] = u < 0.25 ? [-0.33 + u * 4 * 0.66, 2.0] : u < 0.5 ? [0.35, 2.0 - (u - 0.25) * 4 * 0.76] : u < 0.75 ? [0.33 - (u - 0.5) * 4 * 0.66, 1.24] : [-0.35, 1.24 + (u - 0.75) * 4 * 0.76];
    lights.push(add(bulbGeoSmall, new THREE.MeshBasicMaterial({ color: MUSTARD, toneMapped: false }), bx, by, -0.44, g));
  }
  const entry = { lights, frenzy: 0 };
  chaseLights.push(entry);
  solid(g);
  hotspot(g, { title, description: STUDIO_NOTES[note] || '' }, 'Playable pinball');
  action(g, 'Play pinball', () => { entry.frenzy = 2; openGame(theme); });
}

// ── East wall: apparel rail, pinball, armchair nook, jerseys ─
{
  const RAIL_X = RIGHT - 0.38, RAIL_Y = 2.2, z0 = -5.35, z1 = -1.15;
  cyl(0.018, 0.018, z1 - z0, chrome, RAIL_X, RAIL_Y, (z0 + z1) / 2).rotation.x = Math.PI / 2;
  for (const z of [z0 + 0.1, z1 - 0.1]) box(0.4, 0.03, 0.03, chrome, RIGHT - 0.2, RAIL_Y, z);
  const garmentGeo = new THREE.PlaneGeometry(0.78, 0.936);
  APPAREL.slice(0, 5).forEach((item, i) => {
    const tex = toTexture(makeGarment(item, i));
    const m = add(garmentGeo, new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }), RAIL_X, RAIL_Y + 0.02 - 0.468, -4.95 + i * 0.85);
    m.rotation.y = -Math.PI / 2 + Math.sin(i * 3.1) * 0.06;
    hotspot(m, item, 'apparel');
    if (item.src) {
      const img = new Image();
      img.onload = () => { tex.image = makeGarment(item, i, img); tex.needsUpdate = true; };
      img.src = item.src;
    }
  });
  hang({ x: RIGHT - 0.05, y: 2.1, z: -5.9, rotY: -Math.PI / 2, maxW: 0.42, maxH: 1.3 }, '', eyeSign, FINISHES[0], false);

  pinball(RIGHT - 0.78, -0.55, -Math.PI / 2, 'halloween', 'Haunted Hollow Pinball', 'pinballHalloween');
  pinball(RIGHT - 0.78, 0.45, -Math.PI / 2, 'space', 'Star Duel Pinball', 'pinballSpace');
  pothos(new THREE.Vector3(RIGHT - 0.25, 2.03, 0.78), new THREE.Vector3(-0.3, 0, 1), { vines: 4, length: 10 });

  const marquee = group(RIGHT - 0.04, 2.7, -0.05, -Math.PI / 2);
  box(1.95, 0.5, 0.05, walnut, 0, 0, 0, marquee);
  planeTex(1.85, 0.46, marqueeSign('AMUSEMENTS', 'PINBALL · POOL · JUKEBOX'), { roughness: 0.5 }, marquee).position.z = 0.03;
  const mBulbs = [];
  for (let i = 0; i < 24; i++) {
    const d = (i / 24) * 4.9;
    const [bx, by] = d < 1.95 ? [-0.975 + d, 0.25] : d < 2.45 ? [0.975, 0.25 - (d - 1.95)] : d < 4.4 ? [0.975 - (d - 2.45), -0.25] : [-0.975, -0.25 + (d - 4.4)];
    mBulbs.push(add(bulbGeoSmall, new THREE.MeshBasicMaterial({ color: MUSTARD, toneMapped: false }), bx, by, 0.04, marquee));
  }
  chaseLights.push({ lights: mBulbs, frenzy: 0 });

  // Armchair nook: two velvet chairs, a Tiffany lamp, sports posters and crossed sticks
  rug(k, 4.55, 2.22, 1.7, 2.4, 1);
  armchair(k, 4.55, 1.5, -Math.PI / 2 - 0.4, MUSTARD);
  armchair(k, 4.55, 2.95, -Math.PI / 2 + 0.4, '#8f1d24');
  sideTable(k, 5.12, 2.22);
  tiffanyTableLamp(k, 5.12, 0.62, 2.22);
  POSTERS.sports.slice(0, 2).forEach((p, i) => {
    const g = hang({ x: RIGHT - 0.05, y: 2.05, z: [1.35, 3.05][i], rotY: -Math.PI / 2, maxW: 0.64, maxH: 0.9 }, p.src, () => sportsPoster(i, p.title), [FINISHES[3], FINISHES[0]][i], false);
    if (p.src) hotspot(g, p, 'art');
  });
  const sticks = group(RIGHT - 0.04, 2.05, 2.2, -Math.PI / 2);
  for (const s of [-1, 1]) {
    const st = group(0, 0, 0.02, 0, sticks);
    st.rotation.z = s * 0.45;
    box(0.035, 1.3, 0.022, wood, 0, 0, 0, st);
    box(0.036, 0.14, 0.024, mat(INK, 0.9), 0, 0.58, 0, st);
    box(0.26, 0.06, 0.018, mat(INK, 0.6), s * 0.11, -0.66, 0, st);
  }
  cyl(0.038, 0.038, 0.025, mat(INK, 0.4), 0, -0.22, 0.05, sticks, 20).rotation.x = Math.PI / 2;

  JERSEYS.slice(2, 4).forEach((jer, i) => {
    hangJersey({ x: RIGHT - 0.05, y: 2.1, z: [3.95, 4.85][i], rotY: -Math.PI / 2, maxW: 0.82, maxH: 0.9 }, jer, [walnut, FINISHES[0]][i], lastName);
  });
}

// ── Front wall: door, stained glass, window + pew, TV lounge, photo booth ──
const flip = { tex: null, last: '' };
const booth = { light: null, flash: 0 };
let tvVideo = null;
{
  const glassMat = new THREE.MeshBasicMaterial({ map: toTexture(nightGlass()), toneMapped: false });
  const door = group(-4.15, 0, FRONT - 0.04, Math.PI);
  box(1.2, 2.35, 0.08, walnut, 0, 1.175, 0, door);
  add(new THREE.PlaneGeometry(0.9, 1.3), glassMat, 0, 1.4, 0.045, door);
  cyl(0.02, 0.02, 0.3, brass, 0.46, 1.05, 0.08, door, 10);
  add(new THREE.TorusGeometry(0.09, 0.018, 8, 20, Math.PI * 1.6), mat('#8a8a8a', 0.4, 0.8), 0, 2.18, 0.05, door).rotation.z = Math.PI / 2 - Math.PI * 1.8;

  // The big arched stained-glass window that says PORTFOLIO
  stainedGlassPanel(k, 'portfolio', 1, 2.2, 2.1, -2.35, 2.05, FRONT - 0.03, Math.PI, { frame: false });
  const winGlow = new THREE.PointLight(0xffc98a, 2.5, 4, 1.5);
  winGlow.position.set(-2.35, 2.1, FRONT - 0.7);
  scene.add(winGlow);

  // Church pew facing the window: Foster's people-watching spot
  const pew = group(-2.4, 0, 5.92);
  const pewWood = mat('#4a2a1a', 0.45);
  rbox(1.8, 0.06, 0.42, pewWood, 0, 0.45, 0.02, pew, 0.02);
  rbox(1.8, 0.62, 0.05, pewWood, 0, 0.76, -0.2, pew, 0.02);
  box(1.84, 0.04, 0.09, pewWood, 0, 1.08, -0.2, pew);
  box(1.74, 0.3, 0.03, pewWood, 0, 0.22, -0.15, pew);
  for (const s of [-1, 1]) {
    rbox(0.06, 0.95, 0.5, pewWood, s * 0.9, 0.475, 0, pew, 0.02);
    cyl(0.1, 0.1, 0.06, pewWood, s * 0.9, 0.95, 0.05, pew, 16).rotation.z = Math.PI / 2;
  }
  solid(pew);

  // LIVE BAIT sign and cowboy hats by the door
  const bait = add(new THREE.CircleGeometry(0.27, 40), new THREE.MeshStandardMaterial({ map: toTexture(baitSign()), roughness: 0.4, metalness: 0.2 }), -5.1, 2.55, FRONT - 0.03);
  bait.rotation.y = Math.PI;
  cowboyHat(k, -5.1, 1.72, FRONT - 0.02, Math.PI, '#b98b5a', RED);
  cowboyHat(k, -4.15, 2.72, FRONT - 0.02, Math.PI, '#1a1614', CREAM, 1.2);

  // ── TV lounge: credenza, big vintage TV, VHS towers, lava lamps
  rug(k, 1.35, 5.0, 3.0, 2.1, 0);
  const cred = group(1.3, 0, 6.22);
  rbox(2.6, 0.48, 0.5, walnut, 0, 0.31, 0, cred, 0.02);
  for (const x of [-0.86, 0, 0.86]) {
    box(0.8, 0.36, 0.01, mat('#6a4128', 0.5), x, 0.31, -0.252, cred);
    sphere(0.015, brass, x + 0.3, 0.31, -0.262, cred);
  }
  for (const [x, z] of [[-1.2, -0.18], [1.2, -0.18], [-1.2, 0.18], [1.2, 0.18]]) cyl(0.02, 0.014, 0.08, walnut, x, 0.04, z, cred, 8);
  solid(cred);

  const tv = group(1.55, 0.55, 6.1, Math.PI);
  tv.scale.setScalar(1.25);
  rbox(0.98, 0.8, 0.6, mat('#5a3a24', 0.45), 0, 0.4, 0, tv, 0.04);
  box(0.74, 0.58, 0.01, mat('#0a0a0a', 0.3), -0.08, 0.44, 0.301, tv);
  // The TV runs the bouncing-name screensaver until someone clicks the red button on its side
  // panel, then loops the reel silently. Click again to go back to the screensaver.
  // The picture is fitted inside the screen, so vertical videos get black bars instead of stretching.
  const SW = 0.68, SH = 0.51, tvItem = SCREENS[0];
  add(new THREE.PlaneGeometry(SW, SH), new THREE.MeshBasicMaterial({ color: 0x050505 }), -0.08, 0.44, 0.306, tv);
  const picture = add(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ toneMapped: false }), -0.08, 0.44, 0.307, tv);
  const showOnTV = (tex, aspect) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    picture.material.map = tex;
    picture.material.needsUpdate = true;
    let w = SH * aspect, h = SH;
    if (w > SW) { w = SW; h = w / aspect; }
    picture.scale.set(w, h, 1);
  };
  const screensaver = animatedScreen('vhs', firstName);
  screens.push(screensaver);
  showOnTV(screensaver.texture, SW / SH);

  box(0.16, 0.58, 0.01, mat('#2a160e', 0.6), 0.37, 0.44, 0.301, tv);
  const btn = group(0.37, 0.6, 0.315, 0, tv);
  const btnMat = new THREE.MeshStandardMaterial({ color: RED, emissive: RED, emissiveIntensity: 0.5, roughness: 0.3 });
  const btnCap = cyl(0.045, 0.045, 0.03, btnMat, 0, 0, 0, btn, 24);
  btnCap.rotation.x = Math.PI / 2;
  const btnIcon = add(new THREE.CircleGeometry(0.018, 3), new THREE.MeshBasicMaterial({ color: 0xffffff }), 0.003, 0, 0.016, btn);
  cyl(0.03, 0.03, 0.03, brass, 0.37, 0.45, 0.315, tv, 16).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) box(0.12, 0.008, 0.005, mat('#111'), 0.37, 0.18 + i * 0.03, 0.307, tv);
  hotspot(tv, tvItem, 'digital');

  if (tvItem.src) {
    tvVideo = document.createElement('video');
    tvVideo.src = tvItem.src;
    tvVideo.muted = true; tvVideo.loop = true; tvVideo.playsInline = true; tvVideo.preload = 'auto';
    tvVideo.setAttribute('muted', ''); tvVideo.setAttribute('playsinline', '');
  }
  let reelTex = null, reelOn = false, lastPress = 0;
  const pressTVButton = () => {
    if (performance.now() - lastPress < 400) return;    // one press = one toggle
    lastPress = performance.now();
    btn.position.z = 0.303;                              // the button pushes in…
    setTimeout(() => { btn.position.z = 0.315; }, 150);  // …and springs back
    if (!tvVideo) return;
    if (!reelOn) {
      tvVideo.muted = true;
      tvVideo.play().then(() => {
        reelTex ??= new THREE.VideoTexture(tvVideo);
        showOnTV(reelTex, tvVideo.videoWidth / tvVideo.videoHeight);
        reelOn = true;
        btnMat.emissiveIntensity = 1.2;
      }).catch(() => console.warn(`Couldn't play ${tvItem.src}. Check the file is in the videos folder.`));
    } else {
      tvVideo.pause();
      tvVideo.currentTime = 0;
      showOnTV(screensaver.texture, SW / SH);
      reelOn = false;
      btnMat.emissiveIntensity = 0.5;
    }
  };
  for (const m of [btnCap, btnIcon]) { m.userData.onClick = pressTVButton; clickables.push(m); }

  const spineMats = Array.from({ length: 10 }, (_, i) => new THREE.MeshStandardMaterial({ map: toTexture(vhsSpine(i)), roughness: 0.6 }));
  const caseMat = mat('#121212', 0.7);
  for (let i = 0; i < 3; i++) {
    const tex = spineMats[i].map.clone();
    tex.center.set(0.5, 0.5); tex.rotation = Math.PI / 2; tex.needsUpdate = true;
    add(new THREE.BoxGeometry(0.19, 0.026, 0.105), [caseMat, caseMat, caseMat, caseMat, caseMat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })], 1.9 + (i % 2) * 0.01, 1.563 + i * 0.027, 6.1);
  }
  const clock = group(1.9, 1.7, 6.1);
  rbox(0.2, 0.12, 0.1, mat('#e9e0cc', 0.5), 0, 0, 0, clock, 0.02);
  flip.tex = toTexture(flipClock(12, 0));
  add(new THREE.PlaneGeometry(0.17, 0.085), new THREE.MeshStandardMaterial({ map: flip.tex, roughness: 0.4 }), 0, 0, -0.051, clock).rotation.y = Math.PI;
  for (let i = 0; i < 4; i++) add(new THREE.BoxGeometry(0.026, 0.19, 0.105), [caseMat, caseMat, caseMat, caseMat, caseMat, spineMats[3 + i]], 1.2 + i * 0.028, 1.645, 6.1);

  // Little CRT monitor for digital work
  const crt = group(0.38, 0.55, 6.2, Math.PI - 0.15);
  crt.scale.setScalar(0.85);
  rbox(0.62, 0.5, 0.5, mat('#cfc6b0', 0.6), 0, 0.25, 0, crt, 0.04);
  box(0.4, 0.36, 0.3, mat('#bdb49e', 0.6), 0, 0.23, -0.35, crt);
  box(0.5, 0.39, 0.02, mat('#1a1918', 0.4), 0, 0.27, 0.25, crt);
  screen(SCREENS[1], 0.46, 0.345, crt, [0, 0.27, 0.262], 'waves', 'DIGITAL DESIGN', false);

  lavaLamp(k, 0.8, 0.55, 6.12, '#ff4a3a');
  lavaLamp(k, 2.3, 0.55, 6.12, '#2fd3c8');
  lavaLamp(k, 2.5, 0.55, 6.3, '#ffb347', 0.85);
  const tvGlow = new THREE.PointLight(0xff6a4a, 1.3, 3.5, 1.5);
  tvGlow.position.set(1.55, 1.1, 5.6);
  scene.add(tvGlow);
  wallGlow(k, 3.2, 2.2, 1.55, 1.25, FRONT - 0.015, Math.PI, '255,110,60');

  // Tall VHS towers either side
  const tower = (x, seed) => {
    const t = group(x, 0, 6.32);
    for (const sx of [-0.39, 0.39]) box(0.03, 1.9, 0.32, walnut, sx, 0.95, 0, t);
    for (const y of [0.02, 0.4, 0.78, 1.16, 1.54, 1.88]) box(0.81, 0.03, 0.32, walnut, 0, y, 0, t);
    box(0.81, 1.9, 0.01, walnut, 0, 0.95, 0.155, t);
    [0.035, 0.415, 0.795, 1.175, 1.555].forEach((y, i) => {
      box(0.74, 0.19, 0.1, mat('#111', 0.8), 0, y + 0.095, -0.08, t);
      const face = planeTex(0.74, 0.19, vhsRow(seed + i, 21), { roughness: 0.6 }, t);
      face.position.set(0, y + 0.095, -0.131);
      face.rotation.y = Math.PI;
    });
    solid(t);
  };
  tower(-0.55, 100);
  tower(3.15, 200);
  lavaLamp(k, 2.95, 1.9, 6.3, '#ff4a3a');
  const duck = group(3.35, 1.9, 6.3, Math.PI * 0.85);
  sphere(0.08, mat('#8a7560', 0.6), 0, 0.06, 0, duck).scale.set(1.7, 0.75, 1);
  sphere(0.045, mat('#1f5a3a', 0.4), 0.11, 0.14, 0, duck);
  add(new THREE.TorusGeometry(0.03, 0.006, 6, 16), mat(CREAM, 0.6), 0.1, 0.105, 0, duck).rotation.x = Math.PI / 2;
  box(0.05, 0.012, 0.03, mat('#d9a13a', 0.5), 0.16, 0.13, 0, duck);
  add(new THREE.ConeGeometry(0.04, 0.08, 10), mat('#3a2a1c', 0.6), -0.14, 0.08, 0, duck).rotation.z = Math.PI / 2;

  hang({ x: 1.55, y: 2.2, z: FRONT - 0.05, rotY: Math.PI, maxW: 0.46, maxH: 0.6 }, '', mushroomPrint, FINISHES[0]);
  hang({ x: -0.55, y: 2.36, z: FRONT - 0.05, rotY: Math.PI, maxW: 0.42, maxH: 0.56 }, '', mothFrame, brass);
  for (const [x, seed] of [[0.65, 2], [2.45, 3]]) stainedGlassPanel(k, 'arch', seed, 0.46, 0.7, x, 2.15, FRONT - 0.03, Math.PI);

  // Sofa facing the TV, coffee table, Tiffany floor lamp
  sofa(k, 1.35, 4.25, 0, TEAL, 2.0, [MUSTARD, RED, CREAM]);
  const table = group(1.35, 0, 5.2);
  rbox(1.0, 0.05, 0.48, walnut, 0, 0.4, 0, table, 0.02);
  for (const [x, z] of [[-0.44, -0.18], [0.44, -0.18], [-0.44, 0.18], [0.44, 0.18]]) box(0.04, 0.38, 0.04, blackMetal, x, 0.19, z, table);
  [[NAVY, 0.05], [MUSTARD, -0.1]].forEach(([c, r], i) => { box(0.22, 0.035, 0.3, mat(c, 0.8), -0.25, 0.44 + i * 0.035, 0, table).rotation.y = r; });
  cyl(0.1, 0.06, 0.06, mat(CREAM, 0.4), 0.25, 0.455, 0.02, table, 20);
  box(0.05, 0.02, 0.15, mat('#222', 0.5), 0.05, 0.435, 0.08, table).rotation.y = 0.4;
  solid(table);
  tiffanyFloorLamp(k, 2.72, 4.25);

  // Analog photo booth in the corner, with project photo strips on its side
  const bth = group(4.85, 0, 5.9, Math.PI);
  const enamel = mat('#e9e0cc', 0.45, 0.1);
  rbox(1.3, 2.1, 1.0, enamel, 0, 1.05, 0, bth, 0.04);
  box(1.32, 0.14, 1.02, mat(RED, 0.5), 0, 0.07, 0, bth);
  box(1.32, 0.05, 1.02, mat(RED, 0.5), 0, 1.0, 0, bth);
  const curtainGeo = new THREE.PlaneGeometry(0.62, 1.7, 30, 1);
  const cp = curtainGeo.attributes.position;
  for (let i = 0; i < cp.count; i++) cp.setZ(i, Math.sin(cp.getX(i) * 45) * 0.02);
  curtainGeo.computeVertexNormals();
  add(curtainGeo, new THREE.MeshStandardMaterial({ color: 0x8f1d24, roughness: 0.95, side: THREE.DoubleSide }), -0.3, 1.02, 0.53, bth);
  cyl(0.012, 0.012, 0.7, chrome, -0.3, 1.88, 0.54, bth).rotation.z = Math.PI / 2;
  box(0.6, 0.025, 0.01, new THREE.MeshBasicMaterial({ color: 0xfff1d0, toneMapped: false }), -0.3, 1.92, 0.505, bth);
  rbox(0.2, 0.26, 0.08, chrome, 0.33, 1.05, 0.52, bth, 0.02);
  box(0.04, 0.006, 0.01, mat('#000'), 0.33, 1.12, 0.565, bth);
  const year = new Date().getFullYear();
  const stripImgs = [0, 1, 2, 3].map((s) => [0, 1, 2, 3].map((j) => makePlaceholder(80 + s * 4 + j)));
  const stripTex = stripImgs.map((imgs) => toTexture(photoStrip(imgs, `★ ${year} ★`)));
  PHOTO_BOOTH.slice(0, 16).forEach((p, idx) => {
    if (p.card && !p.src) {
      const card = stripCard(p.card);
      card.fit = 'contain';
      const s = Math.floor(idx / 4);
      stripImgs[s][idx % 4] = card;
      stripTex[s].image = photoStrip(stripImgs[s], `★ ${year} ★`);
      stripTex[s].needsUpdate = true;
      return;
    }
    if (!p.src) return;
    const img = new Image();
    img.fit = p.fit;
    img.onload = () => {
      const s = Math.floor(idx / 4);
      stripImgs[s][idx % 4] = img;
      stripTex[s].image = photoStrip(stripImgs[s], `★ ${year} ★`);
      stripTex[s].needsUpdate = true;
    };
    img.src = p.src;
  });
  planeTex(0.14, 0.52, stripTex[0], { roughness: 0.4 }, bth).position.set(0.33, 1.55, 0.506);
  const panel = group(0.652, 0, 0, Math.PI / 2, bth);
  box(0.86, 1.1, 0.02, mat(INK, 0.5), 0, 1.35, 0, panel);
  planeTex(0.72, 0.18, marqueeSign('RECENT WORK'), { roughness: 0.5 }, panel).position.set(0, 2.0, 0.012);
  stripTex.forEach((tex, s) => {
    const strip = planeTex(0.17, 0.64, tex, { roughness: 0.4 }, panel);
    strip.position.set(-0.3 + s * 0.2, 1.35, 0.012);
    hotspot(strip, { title: `Photo strip ${s + 1}`, description: PHOTO_BOOTH.slice(s * 4, s * 4 + 4).map((p) => p.title).join(' · ') }, 'Projects');
  });
  const signBox = group(0, 2.3, 0.3, 0, bth);
  box(1.1, 0.34, 0.12, mat(RED, 0.5), 0, 0, 0, signBox);
  planeTex(1.04, 0.3, boothSign(), { roughness: 0.5 }, signBox).position.z = 0.061;
  const bulbs = [];
  for (let i = 0; i < 16; i++) bulbs.push(add(bulbGeoSmall, new THREE.MeshBasicMaterial({ color: MUSTARD, toneMapped: false }), -0.5 + (i % 8) * (1 / 7), i < 8 ? 0.19 : -0.19, 0.05, signBox));
  chaseLights.push({ lights: bulbs, frenzy: 0 });
  solid(bth);
  booth.light = new THREE.PointLight(0xfff4e0, 0, 5, 1.2);
  booth.light.position.set(4.85, 1.7, 5.1);
  scene.add(booth.light);
}

// ── Brick wall jerseys (hockey + ultimate) ───────────────────
JERSEYS.slice(0, 2).forEach((jer, i) => {
  hangJersey({ x: LEFT + 0.05, y: 2.15, z: [4.85, 5.8][i], rotY: Math.PI / 2, maxW: 0.82, maxH: 0.9 }, jer, [walnut, FINISHES[0]][i], lastName);
});

// ── More rugs, a disco ball ──────────────────────────────────
rug(k, 0.9, -2.9, 2.4, 3.4, 2);          // under the pool table
rug(k, 0.2, 1.3, 2.0, 1.4, 3, 0.2);      // centre of the room
rug(k, -4.15, 5.15, 0.9, 1.9, 1);        // runner inside the door
rug(k, -3.9, -4.5, 1.5, 2.4, 0);         // tattoo station
discoBall(k, 0.3, H - 0.55, 0.8, { LEFT, RIGHT, BACK, FRONT, H });

// ── Plants everywhere ────────────────────────────────────────
monstera(RIGHT - 0.6, BACK + 0.6, 1.1);
monstera(LEFT + 0.6, FRONT - 0.6, 1.0);
monstera(-1.45, 0.55, 0.9);
hangingPothos(-4.3, 1.8, 1.0);
hangingPothos(-2.9, 3.4, 1.25);
hangingPothos(-0.3, 4.9, 1.1);
hangingPothos(1.35, 3.95, 1.05);
hangingFern(k, 4.55, 2.2, H, 0.95);
hangingFern(k, 2.0, -0.8, H, 0.9);
snakePlant(k, 3.87, 6.15, 1.1);
snakePlant(k, 0.02, 3.72);
snakePlant(k, 3.8, -1.25, 1.2);
fern(k, 2.75, plantStand(k, 2.75, 5.35), 5.35, { scale: 0.9 });

// ── Wooden knick-knack shelves ───────────────────────────────
trinketShelf(k, LEFT + 0.01, 1.3, -4.7, Math.PI / 2, 1.2, 1, 2, 0.5);   // behind the tattoo chair
trinketShelf(k, -5.0, 1.6, BACK + 0.01, 0, 0.8, 4, 2, 0.5);              // back-left corner
trinketShelf(k, 5.0, 1.6, BACK + 0.01, 0, 0.8, 9, 2, 0.5);               // back-right corner

// Cowboy hats flanking the longhorn
cowboyHat(k, LEFT + 0.02, 3.12, -2.25, Math.PI / 2, '#1a1614', RED);
cowboyHat(k, LEFT + 0.02, 3.12, 0.05, Math.PI / 2, '#d9c7a4', NAVY);
for (const s of [-1, 1]) {
  const x = s * (W / 2 - 0.45);
  box(0.6, 0.04, 0.3, walnut, x, 2.95, BACK + 0.2);
  pothos(new THREE.Vector3(x, 2.97, BACK + 0.2), new THREE.Vector3(0, 0, 1), { vines: 5, length: 12 });
}
{
  const leafMat = new THREE.MeshStandardMaterial({ map: toTexture(pothosLeaf()), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), leafMat, pothosLeaves.length);
  const o = new THREE.Object3D();
  pothosLeaves.forEach(({ p, n, s }, i) => {
    o.position.copy(p);
    o.lookAt(p.clone().add(n));
    o.rotateZ(Math.random() * Math.PI * 2);
    o.scale.setScalar(s);
    o.updateMatrix();
    inst.setMatrixAt(i, o.matrix);
  });
  scene.add(inst);
}

// ── Foster and his things ────────────────────────────────────
const DOG_BED = { x: -4.85, z: 0.3 };
const toys = {};
{
  add(new THREE.TorusGeometry(0.36, 0.11, 10, 28), mat(RED, 0.95), DOG_BED.x, 0.1, DOG_BED.z).rotation.x = Math.PI / 2;
  cyl(0.36, 0.36, 0.08, mat(CREAM, 0.95), DOG_BED.x, 0.05, DOG_BED.z, scene, 28);

  const matMesh = planeTex(0.8, 0.4, dogMat(dogName), { roughness: 0.9 });
  matMesh.position.set(RIGHT - 0.45, 0.009, 3.95);
  matMesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  const steel = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, roughness: 0.25, metalness: 0.9, side: THREE.DoubleSide });
  const feeder = group(RIGHT - 0.42, 0, 3.95, -Math.PI / 2);
  rbox(0.62, 0.16, 0.3, walnut, 0, 0.08, 0, feeder, 0.02);
  for (const [x, fill, rough] of [[-0.15, '#4a9bd6', 0.1], [0.15, '#6b3f1f', 0.9]]) {
    add(new THREE.CylinderGeometry(0.11, 0.08, 0.07, 20, 1, true), steel, x, 0.19, 0, feeder);
    cyl(0.1, 0.1, 0.01, mat(fill, rough), x, 0.205, 0, feeder, 20);
  }
  const bag = rbox(0.24, 0.36, 0.13, new THREE.MeshStandardMaterial({ map: toTexture(kibbleLabel(dogName)), roughness: 0.9 }), RIGHT - 0.22, 0.18, 4.55, scene, 0.03);
  bag.rotation.y = -Math.PI / 2 + 0.2;

  const rope = toys.rope = group(-0.8, 0.04, 1.5, 0.6);
  cyl(0.02, 0.02, 0.3, mat(CREAM, 1), 0, 0, 0, rope, 8).rotation.z = Math.PI / 2;
  for (const [x, c] of [[-0.17, RED], [0.17, TEAL]]) sphere(0.04, mat(c, 1), x, 0, 0, rope);
  const bone = toys.bone = group(-0.5, 0.03, -4.8, 1.2);
  cyl(0.02, 0.02, 0.16, mat(CREAM, 0.6), 0, 0, 0, bone, 8).rotation.z = Math.PI / 2;
  for (const x of [-0.08, 0.08]) for (const z of [-0.02, 0.02]) sphere(0.025, mat(CREAM, 0.6), x, 0, z, bone);
  toys.frisbee = cyl(0.12, 0.12, 0.012, mat(RED, 0.4), 1.9, 0.008, 2.1, scene, 28);
  toys.frisbee.userData.mouthRot = [Math.PI / 2, 0, 0];
}

const pewPerch = { x: -1.1, z: 5.75, act: 'perch', dur: [8, 14], perch: { x: -1.95, y: 0.48, z: 5.99, heading: 1.1 } };
const dog = new Dog(scene, {
  blocked: (x, z, r) => outside(x, z, r) || blocked(x, z, r),
  start: { x: 0.3, z: 1.0 },
  area: { minX: LEFT, maxX: RIGHT, minZ: BACK, maxZ: FRONT },
  spots: [
    { ...DOG_BED, act: 'sleep', dur: [8, 14] },
    { x: 0.2, z: 1.3, act: 'sleep', dur: [8, 12] },
    pewPerch, pewPerch,
    { x: 4.55, z: 3.95, act: 'drink', dur: [3, 5] },
    { x: -0.8, z: 1.25, act: 'sniff', dur: [2, 4] },
    { x: -0.5, z: -4.6, act: 'sniff', dur: [2, 4] },
    { x: 0.3, z: 0.2 }, { x: -1.0, z: -5.5 }, { x: 3.2, z: -5.6 },
    { x: 3.2, z: -0.8 }, { x: -2.6, z: -1.8 }, { x: 2.8, z: 2.6 }, { x: -0.6, z: 3.0 },
  ],
});
dog.loadModel('models/foster.glb');

const ball = new Ball(scene, {
  blocked: (x, z, r, y) => blocked(x, z, r, y),
  bounds: { minX: LEFT + 0.05, maxX: RIGHT - 0.05, minZ: BACK + 0.05, maxZ: FRONT - 0.05 },
  start: { x: -0.3, z: 3.0 },
});

// ── Playable pinball ─────────────────────────────────────────
const savedView = new THREE.Quaternion();
const game = new PinballGame(document.getElementById('pinball'), {
  sound: (kind) => audio.sfx(kind),
  onClose: () => { camera.quaternion.copy(savedView); restoreLook(); },
});
function openGame(theme) {
  freeCursor();
  savedView.copy(camera.quaternion);
  for (const key in keys) keys[key] = false;
  moveInput.set(0, 0);
  info.classList.remove('show');
  shown = null;
  game.open(theme);
}

// ── Foster, the AI tour guide ────────────────────────────────
// Where Foster stands to show each place (stand) and what he faces (look).
// Ids match PLACES in foster-brain.js.
const PLACE_SPOTS = {
  flash_wall: { stand: { x: 0, z: -5.2 }, look: { x: 0, z: -6.2 } },
  tv: { stand: { x: -0.5, z: 5.0 }, look: { x: 1.55, z: 6.1 } },
  photo_booth: { stand: { x: 3.5, z: 5.0 }, look: { x: 4.6, z: 5.6 } },
  apparel: { stand: { x: 3.6, z: -3.2 }, look: { x: 5.1, z: -3.2 } },
  pinball: { stand: { x: 3.5, z: -0.05 }, look: { x: 4.4, z: -0.05 } },
  jukebox: { stand: { x: -3.8, z: -1.1 }, look: { x: -4.9, z: -1.1 } },
  pool: { stand: { x: 2.3, z: -2.9 }, look: { x: 0.9, z: -2.9 } },
  pit: { stand: { x: -1.4, z: 2.5 }, look: { x: -3.5, z: 2.5 } },
  portrait: { stand: { x: -1.4, z: 3.2 }, look: { x: -5.2, z: 2.5 } },
  tattoo: { stand: { x: -2.4, z: -4.6 }, look: { x: -3.9, z: -4.5 } },
  texas: { stand: { x: -3.6, z: -2.0 }, look: { x: -5.2, z: -1.6 } },
  nook: { stand: { x: 3.3, z: 2.2 }, look: { x: 4.6, z: 2.2 } },
  sofa: { stand: { x: 0.0, z: 3.4 }, look: { x: 1.35, z: 4.25 } },
  jerseys: { stand: { x: -3.9, z: 5.2 }, look: { x: -5.2, z: 5.3 } },
  mirror: { stand: { x: -4.2, z: -2.9 }, look: { x: -5.2, z: -3.25 } },
  window: { stand: { x: -1.1, z: 5.75 }, look: { x: -2.35, z: 6.2 } },
  bowls: { stand: { x: 4.55, z: 3.95 }, look: { x: 5.1, z: 3.95 } },
  bed: { stand: { x: DOG_BED.x, z: DOG_BED.z }, look: { x: DOG_BED.x - 1, z: DOG_BED.z } },
  door: { stand: { x: -4.1, z: 5.0 }, look: { x: -4.15, z: 6.2 } },
};
const talkBtn = document.getElementById('talk-btn');
const agent = new FosterAgent({
  dog, ball, camera, scene, toys, audio, dogName,
  places: PLACE_SPOTS,
  root: document.getElementById('foster-chat'),
  bubble: document.getElementById('foster-bubble'),
  onOpen: () => { freeCursor(); for (const key in keys) keys[key] = false; moveInput.set(0, 0); section.classList.add('chatting'); },
  onClose: () => { section.classList.remove('chatting'); restoreLook(); },
});
talkBtn.addEventListener('click', () => (agent.isOpen ? agent.close() : agent.open()));

// ── Playable 8-ball ──────────────────────────────────────────
const pool = new PoolGame(document.getElementById('pool'), {
  sound: (kind, vol) => audio.sfx(kind, vol),
  opponentName: dogName,
  onClose: () => { camera.quaternion.copy(savedView); restoreLook(); },
});
function openPool() {
  freeCursor();
  savedView.copy(camera.quaternion);
  for (const key in keys) keys[key] = false;
  moveInput.set(0, 0);
  info.classList.remove('show');
  shown = null;
  pool.open();
}

// ── Code-sketch apps, opened full-size from their frame ─────
const sketchApp = document.getElementById('sketch-app');
const sketchStage = sketchApp.querySelector('.sa-stage');
let sketchOpen = null;
function openSketchApp(s) {
  if (sketchOpen) return;
  freeCursor();
  for (const key in keys) keys[key] = false;
  moveInput.set(0, 0);
  info.classList.remove('show');
  shown = null;
  sketchApp.querySelector('.sa-title').textContent = s.meta.title || '';
  sketchApp.querySelector('.sa-hint').textContent = s.meta.hint || 'Esc closes';
  s.attach(sketchStage);
  sketchApp.hidden = false;
  sketchOpen = s;
}
function closeSketchApp() {
  if (!sketchOpen) return;
  sketchOpen.detach();
  sketchOpen = null;
  sketchApp.hidden = true;
  restoreLook();
}
sketchApp.querySelector('.sa-close').addEventListener('click', closeSketchApp);

// ── Controls ─────────────────────────────────────────────────
const controls = new PointerLockControls(camera, document.body);
// Two ways to look around:
//   mouse-look (pointer lock: the cursor is hidden and moving the mouse turns your head)
//   cursor mode (dragMode: the cursor is visible, drag to look, hover and click things)
// Esc switches from mouse-look to cursor mode; M (or the button) switches back.
let dragMode = false;       // cursor mode: touch devices, Esc, or while a chat/game is open
let relockAfter = false;    // go back to mouse-look when the open chat/game closes
let hasEntered = false;
let shown = null;
const isActive = () => controls.isLocked || dragMode;

function setActive(on) {
  section.classList.toggle('active', on);
  section.classList.toggle('drag-mode', on && dragMode);
  if (on) hasEntered = true;
  else {
    info.classList.remove('show');
    jukeboxPanel.hidden = true;
    shown = null;
    game.close();
    agent.close();
    pool.close();
    closeSketchApp();
  }
}

enterBtn.addEventListener('click', () => {
  section.scrollIntoView({ behavior: 'instant' });
  if (isTouch) return startDragMode();
  // Some embedded browsers block pointer lock; fall back to click-and-drag looking.
  try {
    document.body.requestPointerLock()?.catch?.(startDragMode);
  } catch {
    startDragMode();
  }
});
function startDragMode() {
  if (dragMode || controls.isLocked) return;
  dragMode = true;
  setActive(true);
}
function stopDragMode() {
  dragMode = false;
  relockAfter = false;
  setActive(false);
}
// Show the cursor so chats, games and panels can be clicked
function freeCursor() {
  if (!controls.isLocked) return;
  relockAfter = true;
  document.exitPointerLock();
}
// Back to mouse-look after a chat/game closes (only if that's where you were)
function restoreLook() {
  if (!relockAfter || isTouch) return;
  relockAfter = false;
  mouseLook();
}
// Pointer lock can be refused: some embedded browser views never allow it, and
// Chrome refuses it for a moment after Esc (or from a key press). Say what happened,
// and if it's just Chrome being cautious, switch on the next click in the room.
let everLocked = false;     // mouse-look has worked at least once in this browser
let lookBlocked = false;    // this browser view doesn't allow mouse-look at all
let retryLookOnClick = false;
function mouseLook() {
  if (controls.isLocked || isTouch) return;
  if (lookBlocked) { showCursorHint("Mouse-look isn't available in this browser view. Open the site in Chrome or Safari to use it."); return; }
  const failed = (err) => {
    console.warn('[studio] mouse-look refused:', err?.name, err?.message);
    if (!everLocked) {
      lookBlocked = true;
      section.classList.add('no-mouse-look');
      showCursorHint("Mouse-look isn't available in this browser view. Open the site in Chrome or Safari to use it.");
    } else {
      retryLookOnClick = true;
      showCursorHint('Click anywhere in the room to switch to mouse-look');
    }
  };
  try {
    const req = document.body.requestPointerLock();
    req?.catch?.(failed);
  } catch (err) { failed(err); }
}
exitBtn.addEventListener('click', stopDragMode);
throwBtn.addEventListener('click', () => ball.throwFrom(camera));
document.getElementById('look-btn').addEventListener('click', mouseLook);
document.addEventListener('pointerlockerror', () => {
  if (!everLocked) { lookBlocked = true; section.classList.add('no-mouse-look'); }
  startDragMode();
});
controls.addEventListener('lock', () => {
  everLocked = true;
  lookBlocked = false;
  retryLookOnClick = false;
  section.classList.remove('no-mouse-look');
  dragMode = false;
  setActive(true);
});
// Leaving mouse-look (Esc, or a chat/game freeing the cursor) drops into cursor mode, not out of the studio
let unlockedAt = 0;
controls.addEventListener('unlock', () => {
  unlockedAt = performance.now();
  dragMode = true;
  setActive(true);
  if (!relockAfter) showCursorHint();
});
const cursorHint = document.getElementById('cursor-hint');
const cursorHintDefault = cursorHint.innerHTML;
let cursorHintTimer = 0;
function showCursorHint(text) {
  if (text) cursorHint.textContent = text;
  else cursorHint.innerHTML = lookBlocked ? 'Click things directly · drag to look around · <b>Exit</b> to leave' : cursorHintDefault;
  cursorHint.hidden = false;
  clearTimeout(cursorHintTimer);
  cursorHintTimer = setTimeout(() => { cursorHint.hidden = true; }, 5000);
}

const keys = {};
addEventListener('keydown', (e) => {
  if (sketchOpen) {
    // The app has the keyboard (p5 hears it directly); Esc closes it unless the app is using Esc
    if (e.code === 'Escape' && !sketchOpen.instance.wantsEscape?.()) closeSketchApp();
    return;
  }
  if (game.isOpen) { game.key(e, true); return; }
  if (pool.isOpen) { pool.key(e, true); return; }
  if (agent.isOpen) {
    // Typing to Foster: keep keys away from walking (Esc closes the chat in drag mode)
    if (e.code === 'Escape' && dragMode) agent.close();
    return;
  }
  if (!isActive()) return;
  if (e.code === 'KeyT' && !e.repeat) { e.preventDefault(); agent.open(); return; }
  if (e.code === 'KeyM' && !e.repeat && dragMode) { mouseLook(); return; }
  // (an Esc that just left mouse-look shouldn't also leave the studio)
  if (e.code === 'Escape' && dragMode && performance.now() - unlockedAt > 400) return stopDragMode();
  if (e.code === 'KeyF' && !e.repeat) ball.throwFrom(camera);
  if (e.code === 'KeyE' && !e.repeat) { const b = clickableAt(center); if (b) b.userData.onClick(); else shown?.action?.fn(); }
  if (e.code === 'Digit0') audio.stop();
  const num = /^Digit([1-9])$/.exec(e.code);
  if (num && shown?.jukebox && JUKEBOX[num[1] - 1]) playTrack(num[1] - 1);
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
});
addEventListener('keyup', (e) => {
  if (game.isOpen) game.key(e, false);
  if (pool.isOpen) pool.key(e, false);
  keys[e.code] = false;
});
addEventListener('blur', () => { for (const key in keys) keys[key] = false; });

// Touch / drag: drag anywhere to look, joystick to move
const moveInput = new THREE.Vector2();
let lookId = null, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', (e) => {
  if (!dragMode) return;
  lookId = e.pointerId; lastX = e.clientX; lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
let mouseNdc = null;        // where the cursor is (cursor mode), for hovering things
canvas.addEventListener('pointermove', (e) => {
  const rect = canvas.getBoundingClientRect();
  mouseNdc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
  if (e.pointerId !== lookId) return;
  camera.rotation.y -= (e.clientX - lastX) * 0.005;
  camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x - (e.clientY - lastY) * 0.005, -1.2, 1.2);
  lastX = e.clientX; lastY = e.clientY;
});
let downX = 0, downY = 0;
canvas.addEventListener('pointerdown', (e) => { downX = e.clientX; downY = e.clientY; });
const endLook = (e) => { if (e.pointerId === lookId) lookId = null; };
canvas.addEventListener('pointerup', (e) => {
  endLook(e);
  // A click (not a drag) presses a 3D button, or does what the thing under the cursor offers
  if (!dragMode || game.isOpen || pool.isOpen || Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const button = clickableAt(ndc);
  if (button) { button.userData.onClick(); return; }
  const data = hotspotAt(ndc);
  if (data?.action) data.action.fn();
  else if (!data) {
    shown = null; stickyUntil = 0; info.classList.remove('show'); jukeboxPanel.hidden = true;
    if (retryLookOnClick) { retryLookOnClick = false; mouseLook(); }   // a click is the gesture Chrome wants
  }
});
document.addEventListener('mousedown', () => {
  if (!controls.isLocked || game.isOpen) return;
  // In mouse-look: click = press E on whatever is in the crosshair; the jukebox frees the cursor so you can pick a song
  const button = clickableAt(center);
  if (button) return button.userData.onClick();
  if (shown?.jukebox) return freeCursor();
  shown?.action?.fn();
});
canvas.addEventListener('pointercancel', endLook);

let joyId = null;
const joyMove = (e) => {
  const r = joystick.getBoundingClientRect();
  const max = r.width / 2;
  let dx = e.clientX - (r.left + max), dy = e.clientY - (r.top + max);
  const len = Math.hypot(dx, dy);
  if (len > max) { dx *= max / len; dy *= max / len; }
  stick.style.transform = `translate(${dx}px, ${dy}px)`;
  moveInput.set(dx / max, -dy / max);
};
joystick.addEventListener('pointerdown', (e) => {
  joyId = e.pointerId;
  joystick.setPointerCapture(e.pointerId);
  joyMove(e);
});
joystick.addEventListener('pointermove', (e) => { if (e.pointerId === joyId) joyMove(e); });
const endJoy = (e) => {
  if (e.pointerId !== joyId) return;
  joyId = null;
  moveInput.set(0, 0);
  stick.style.transform = '';
};
joystick.addEventListener('pointerup', endJoy);
joystick.addEventListener('pointercancel', endJoy);

// ── Movement & collision ─────────────────────────────────────
const velocity = new THREE.Vector3();
const forward = new THREE.Vector3();
const right = new THREE.Vector3();
const wish = new THREE.Vector3();
const playerBlocked = (x, z) => outside(x, z, RADIUS) || blocked(x, z, RADIUS);

function move(dt) {
  let f = 0, s = 0;
  if (keys.KeyW || keys.ArrowUp) f += 1;
  if (keys.KeyS || keys.ArrowDown) f -= 1;
  if (keys.KeyD || keys.ArrowRight) s += 1;
  if (keys.KeyA || keys.ArrowLeft) s -= 1;
  f += moveInput.y; s += moveInput.x;

  camera.getWorldDirection(forward);
  forward.y = 0; forward.normalize();
  right.crossVectors(forward, camera.up).normalize();

  wish.set(0, 0, 0).addScaledVector(forward, f).addScaledVector(right, s);
  if (wish.lengthSq() > 1) wish.normalize();
  wish.multiplyScalar(keys.ShiftLeft || keys.ShiftRight ? RUN : WALK);
  velocity.lerp(wish, 1 - Math.exp(-10 * dt));

  const p = camera.position;
  const nx = p.x + velocity.x * dt;
  if (!playerBlocked(nx, p.z)) p.x = nx; else velocity.x = 0;
  const nz = p.z + velocity.z * dt;
  if (!playerBlocked(p.x, nz)) p.z = nz; else velocity.z = 0;
}

// ── Looking at things → info card / jukebox panel ────────────
const raycaster = new THREE.Raycaster();
const center = new THREE.Vector2(0, 0);

const crosshair = document.querySelector('.crosshair');
let lastClickHit = null;   // where on the object the cursor/crosshair is (sketch frames use its uv)
function clickableAt(ndc) {
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(clickables, false)[0];
  lastClickHit = hit && hit.distance < 4 ? hit : null;
  return lastClickHit ? hit.object : null;
}
function hotspotAt(ndc) {
  raycaster.setFromCamera(ndc, camera);
  const hit = raycaster.intersectObjects(hotspots, true)[0];
  let o = hit && hit.distance < 5 ? hit.object : null;
  while (o && !o.userData.info) o = o.parent;
  return o?.userData.info ?? null;
}
let stickyUntil = 0, overPanel = false;
for (const panel of [info, jukeboxPanel]) {
  panel.addEventListener('pointerenter', () => { overPanel = true; });
  panel.addEventListener('pointerleave', () => { overPanel = false; stickyUntil = performance.now() + 1500; });
}
function updateInfo() {
  const point = dragMode && mouseNdc ? mouseNdc : center;
  const button = clickableAt(point);
  crosshair.classList.toggle('can-click', !!button);
  let data = hotspotAt(point);
  if (dragMode) {
    canvas.style.cursor = button || data?.action || data?.jukebox ? 'pointer' : '';
    // Keep the card/panel up while the cursor travels to it
    if (data) stickyUntil = performance.now() + 2500;
    else if (shown && (overPanel || performance.now() < stickyUntil)) data = shown;
  } else canvas.style.cursor = '';
  if (data === shown) return;
  shown = data;
  const isJukebox = !!data?.jukebox;
  jukeboxPanel.hidden = !isJukebox;
  if (data && !isJukebox) {
    info.querySelector('h3').textContent = data.title;
    info.querySelector('.meta').textContent = data.meta;
    info.querySelector('p').textContent = data.description;
    infoAction.hidden = !data.action;
    if (data.action) infoAction.textContent = dragMode ? data.action.label : `Click or press E · ${data.action.label}`;
  }
  info.classList.toggle('show', !!data && !isJukebox);
}
infoAction.addEventListener('click', () => shown?.action?.fn());

// ── Jukebox UI ───────────────────────────────────────────────
const trackList = jukeboxPanel.querySelector('.jb-list');
JUKEBOX.forEach((track, i) => {
  const li = document.createElement('li');
  const b = document.createElement('button');
  b.innerHTML = '<span class="jb-num"></span><span class="jb-name"></span>';
  b.querySelector('.jb-num').textContent = i + 1;
  b.querySelector('.jb-name').textContent = track.title;
  b.addEventListener('click', () => playTrack(i));
  li.append(b);
  trackList.append(li);
});
jukeboxPanel.querySelector('.jb-hint').textContent = isTouch ? 'Tap a track to play' : `Press 1–${Math.min(9, JUKEBOX.length)} to play · 0 to stop`;
function playTrack(i) {
  if (audio.current === i) audio.stop();
  else audio.play(JUKEBOX[i], i);
}
audio.onChange = (i) => {
  trackList.querySelectorAll('button').forEach((b, idx) => b.classList.toggle('playing', idx === i));
  nowPlaying.hidden = i === null;
  if (i !== null) nowPlaying.querySelector('.np-title').textContent = JUKEBOX[i].title;
};
audio.onBeat = () => { jb.pulse = 1; };
nowPlaying.querySelector('.np-stop').addEventListener('click', () => audio.stop());

// ── Resize, visibility, loop ─────────────────────────────────
// Soft shadows from the spotlights (high quality only)
enableShadows(scene);
scene.traverse((o) => {
  if (!o.isSpotLight) return;
  o.castShadow = HIGH_QUALITY;
  o.shadow.mapSize.set(1024, 1024);
  o.shadow.bias = -0.0004;
  o.shadow.normalBias = 0.02;
  o.shadow.radius = 4;
});

// Post-processing: ambient occlusion, bloom on neon/bulbs, anti-aliasing
const composer = new EffectComposer(renderer);
composer.setPixelRatio(Math.min(window.devicePixelRatio, HIGH_QUALITY ? 1.5 : 1.25));
composer.addPass(new RenderPass(scene, camera));
let gtao = null;
if (HIGH_QUALITY) {
  gtao = new GTAOPass(scene, camera, 800, 600);
  gtao.updateGtaoMaterial({ radius: 0.4, distanceExponent: 1.5, thickness: 1.2, scale: 1.2, samples: 16 });
  gtao.blendIntensity = 0.9;
  composer.addPass(gtao);
}
const bloom = new UnrealBloomPass(new THREE.Vector2(800, 600), 0.35, 0.4, 0.96);
composer.addPass(bloom);
composer.addPass(new OutputPass());
if (HIGH_QUALITY) composer.addPass(new SMAAPass(800, 600));

// Reflections: capture the actual room (instead of a generic studio) once it has loaded
const envRT = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
const envCam = new THREE.CubeCamera(0.1, 40, envRT);
envCam.position.set(0, 1.7, 0);
scene.add(envCam);
function captureEnvironment() {
  envCam.update(renderer, scene);
  const old = scene.environment;
  scene.environment = pmrem.fromCubemap(envRT.texture).texture;
  scene.environmentIntensity = 0.8;
  if (old && old !== envRT.texture) old.dispose();
}

function resize() {
  const { clientWidth: w, clientHeight: h } = section;
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(section);
resize();

let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(section);

const clock = new THREE.Clock();
const dim = new THREE.Color(0x3a2a10), bright = new THREE.Color(MUSTARD), hot = new THREE.Color(RED);
const tubeCycle = [RED, MUSTARD, '#3ff3ff', CREAM].map((c) => new THREE.Color(c));

// Capture the room into the mirror once everything has loaded
const snapMirror = () => { mirror.glass.visible = false; mirror.cam.update(renderer, scene); mirror.glass.visible = true; };
setTimeout(() => { captureEnvironment(); snapMirror(); }, 1200);
setTimeout(() => { captureEnvironment(); snapMirror(); }, 5000);

let t = 0, flicker = 0;
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (!visible) return;
  t += dt;

  for (const s of screens) s.update(dt);
  updateProps(dt, t);
  agent.update(t);
  dog.update(dt, t, camera.position, ball);
  ball.update(dt);

  // Chasing bulbs (they go wild when a game starts)
  chaseLights.forEach((entry, m) => {
    entry.frenzy = Math.max(0, entry.frenzy - dt);
    const head = Math.floor(t * (entry.frenzy ? 30 : 10) + m * 5);
    entry.lights.forEach((b, i) => {
      const d = (head - i + entry.lights.length * 10) % entry.lights.length;
      if (entry.frenzy) b.material.color.copy(Math.random() < 0.5 ? hot : bright);
      else b.material.color.copy(d === 0 ? hot : d < 4 ? bright : dim);
    });
  });

  // Jukebox bubble tubes cycle through the palette and pulse on the beat
  jb.pulse = Math.max(0, jb.pulse - dt * 4);
  const playing = audio.current !== null;
  jb.tubes.forEach((m, i) => {
    const f = (t * (playing ? 0.5 : 0.15) + i * 2) % tubeCycle.length;
    const i0 = Math.floor(f);
    m.color.lerpColors(tubeCycle[i0], tubeCycle[(i0 + 1) % tubeCycle.length], f - i0).multiplyScalar(0.75 + jb.pulse * 0.5);
  });
  jb.light.color.copy(jb.tubes[0].color);
  jb.light.intensity = 1 + jb.pulse * 1.5;
  if (playing) jb.record.rotation.z -= dt * 3.5;

  // The flip clock shows the real time
  const now = new Date();
  const hm = `${now.getHours()}:${now.getMinutes()}`;
  if (hm !== flip.last) {
    flip.last = hm;
    flip.tex.image = flipClock(now.getHours() % 12 || 12, now.getMinutes());
    flip.tex.needsUpdate = true;
  }

  // Photo booth: four flashes, now and then (or when you press E)
  if (booth.flash > 0) {
    booth.flash -= dt;
    booth.light.intensity = booth.flash % 0.4 > 0.3 ? 14 : 0;
  } else {
    booth.light.intensity = 0;
    if (Math.random() < dt / 40) booth.flash = 1.6;
  }

  // The OPEN sign has a slightly dodgy transformer
  if (flicker > 0) flicker -= dt;
  else if (Math.random() < 0.004) flicker = 0.1 + Math.random() * 0.4;
  openSign.mesh.material.opacity = flicker > 0 ? (Math.sin(t * 90) > 0 ? 1 : 0.15) : 1;

  if (isActive() && !game.isOpen && !agent.isOpen && !pool.isOpen && !sketchOpen) {
    move(dt);
    updateInfo();
  } else if (!hasEntered) {
    camera.rotation.y = 0.1 + Math.sin(t * 0.18) * 0.4;
  }
  composer.render(dt);
});
