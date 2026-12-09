// Small helpers for building the studio out of primitives.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { toTexture } from './textures.js';
import { smartMaterial, microNormal } from './realism.js';

export function createKit(scene, renderer) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const matCache = new Map();
  function mat(color, roughness = 0.7, metalness = 0) {
    const key = `${color}|${roughness}|${metalness}`;
    if (!matCache.has(key)) matCache.set(key, smartMaterial(color, roughness, metalness));
    return matCache.get(key);
  }
  function add(geo, material, x = 0, y = 0, z = 0, parent = scene) {
    const m = new THREE.Mesh(geo, material);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  const box = (w, h, d, m, x, y, z, p) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  // Edges are kept tight (a real bevel, not a pillowy blob)
  const rbox = (w, h, d, m, x, y, z, p, r = 0.05) => add(new RoundedBoxGeometry(w, h, d, 2, Math.min(Math.max(0.004, r * 0.35), w / 2, h / 2, d / 2)), m, x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p, seg = 24) => add(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);
  const sphere = (r, m, x, y, z, p) => add(new THREE.SphereGeometry(r, 16, 12), m, x, y, z, p);
  function group(x = 0, y = 0, z = 0, rotY = 0, parent = scene) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    parent.add(g);
    return g;
  }
  // A (tapered) cylinder between two points
  const UP = new THREE.Vector3(0, 1, 0);
  function segment(a, b, r1, r2, m, parent = scene) {
    const dir = new THREE.Vector3().subVectors(b, a);
    const mesh = add(new THREE.CylinderGeometry(r2, r1, dir.length(), 10), m, 0, 0, 0, parent);
    mesh.position.copy(a).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(UP, dir.normalize());
    return mesh;
  }
  // A textured plane. opts: { roughness, alpha, glow (emissive strength) }
  function planeTex(w, h, texOrCanvas, opts = {}, parent = scene) {
    const tex = texOrCanvas.isTexture ? texOrCanvas : toTexture(texOrCanvas);
    tex.anisotropy = maxAniso;
    const m = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: opts.roughness ?? 0.7,
      ...(opts.alpha || opts.glow ? {} : { normalMap: microNormal(), normalScale: new THREE.Vector2(0.12, 0.12) }),
      ...(opts.alpha ? { alphaTest: 0.5, side: THREE.DoubleSide } : {}),
      ...(opts.glow ? { emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: opts.glow } : {}),
    });
    return add(new THREE.PlaneGeometry(w, h), m, 0, 0, 0, parent);
  }

  // Collision boxes (visitor, dog and ball all respect these)
  const colliders = [];
  function solid(obj) {
    obj.updateMatrixWorld(true);
    colliders.push(new THREE.Box3().setFromObject(obj));
  }
  function blocked(x, z, r, y = 0) {
    return colliders.some((b) => y < b.max.y && x > b.min.x - r && x < b.max.x + r && z > b.min.z - r && z < b.max.z + r);
  }

  // Things that show an info card when looked at
  const hotspots = [];
  function hotspot(obj, item, kind) {
    const meta = {
      art: [item.year, item.medium],
      apparel: ['Apparel', item.medium, item.year],
      digital: ['Digital', item.medium, item.year],
      fave: ['Things I love'],
    }[kind] ?? [kind];
    obj.userData.info = { title: item.title, meta: meta.filter(Boolean).join(' · '), description: item.description || '' };
    hotspots.push(obj);
  }
  // Something visitors can do with E (or the button on the info card)
  const action = (obj, label, fn) => { obj.userData.info.action = { label, fn }; };

  return { maxAniso, mat, add, box, rbox, cyl, sphere, group, segment, planeTex, colliders, solid, blocked, hotspots, hotspot, action };
}
