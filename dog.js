// The studio dog: a black Lab who wanders between his bed, bowls and toys,
// comes to say hi, and plays fetch with a tennis ball.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { microNormal } from './realism.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const rand = (a, b) => a + Math.random() * (b - a);

export class Dog {
  // blocked(x, z, radius) → true if that spot is inside furniture or a wall.
  // spots: [{ x, z, act: 'sleep' | 'drink' | 'sniff' | 'perch', dur: [min, max] }]
  //   'perch' spots also have perch: { x, y, z, heading }: he hops up there (e.g. onto the pew).
  constructor(scene, { blocked, spots, start, area }) {
    this.blocked = blocked;
    this.area = area;         // { minX, maxX, minZ, maxZ } for path planning
    this.spots = spots;
    this.root = new THREE.Group();
    this.root.position.set(start.x, 0, start.z);
    scene.add(this.root);
    this.build();

    this.heading = 0;
    this.speed = 0;
    this.phase = 0;
    this.state = 'idle';
    this.timer = 1.5;
    this.target = new THREE.Vector3();
    this.lower = 0;       // how far the body sinks when lying down
    this.stateTime = 0;
  }

  build() {
    // Short black coat: a soft sheen and fine fur texture rather than plastic
    const fur = new THREE.MeshPhysicalMaterial({
      color: 0x0d0d0f, roughness: 0.62, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color(0x5a5f6e),
      normalMap: microNormal(), normalScale: new THREE.Vector2(0.6, 0.6),
    });
    const dark = new THREE.MeshPhysicalMaterial({ color: 0x050505, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.2 });
    const add = (geo, mat, x, y, z, parent) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      parent.add(m);
      return m;
    };

    this.body = new THREE.Group();
    this.root.add(this.body);

    const torso = add(new THREE.CapsuleGeometry(0.16, 0.46, 6, 14), fur, 0, 0.5, -0.02, this.body);
    torso.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.18, 16, 12), fur, 0, 0.52, 0.22, this.body);
    const neck = add(new THREE.CapsuleGeometry(0.09, 0.14, 4, 10), fur, 0, 0.64, 0.34, this.body);
    neck.rotation.x = 0.7;

    // Red collar with a gold tag
    const collar = add(new THREE.TorusGeometry(0.1, 0.018, 8, 20), new THREE.MeshStandardMaterial({ color: 0xe63946, roughness: 0.5 }), 0, 0.64, 0.35, this.body);
    collar.rotation.x = Math.PI / 2 + 0.7;
    add(new THREE.CircleGeometry(0.025, 12), new THREE.MeshStandardMaterial({ color: 0xd9b36a, metalness: 0.9, roughness: 0.3, side: THREE.DoubleSide }), 0, 0.55, 0.43, this.body);

    this.head = new THREE.Group();
    this.head.position.set(0, 0.75, 0.44);
    this.body.add(this.head);
    const skull = add(new THREE.SphereGeometry(0.12, 16, 12), fur, 0, 0, 0, this.head);
    skull.scale.set(1, 0.95, 1.1);
    const snout = add(new THREE.CapsuleGeometry(0.065, 0.1, 4, 10), fur, 0, -0.035, 0.13, this.head);
    snout.rotation.x = Math.PI / 2;
    add(new THREE.SphereGeometry(0.032, 10, 8), dark, 0, -0.01, 0.23, this.head);
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(0.018, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3a220f, roughness: 0.1 }), s * 0.055, 0.035, 0.1, this.head);
      const ear = add(new THREE.SphereGeometry(0.07, 10, 8), fur, s * 0.11, -0.02, -0.01, this.head);
      ear.scale.set(0.35, 1.1, 0.8);
      ear.rotation.z = s * 0.25;
    }
    // Mouth anchor for carrying the ball
    this.mouth = new THREE.Object3D();
    this.mouth.position.set(0, -0.08, 0.2);
    this.head.add(this.mouth);

    this.legs = [];
    for (const [x, z] of [[-0.09, 0.24], [0.09, 0.24], [-0.09, -0.26], [0.09, -0.26]]) {
      const hip = new THREE.Group();
      hip.position.set(x, 0.45, z);
      this.body.add(hip);
      add(new THREE.CapsuleGeometry(0.045, 0.34, 4, 8), fur, 0, -0.21, 0, hip);
      add(new THREE.SphereGeometry(0.05, 8, 6), fur, 0, -0.42, 0.015, hip);
      this.legs.push(hip);
    }

    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.56, -0.38);
    this.body.add(this.tail);
    const t = add(new THREE.CapsuleGeometry(0.032, 0.3, 4, 8), fur, 0, 0.05, -0.16, this.tail);
    t.rotation.x = -1.25;   // otter tail: out and slightly up
  }

  hop(kind) {
    const g = this.goal;
    this.hopFrom = this.root.position.clone();
    this.hopTo = kind === 'hopUp' ? new THREE.Vector3(g.perch.x, g.perch.y, g.perch.z) : new THREE.Vector3(g.x, 0, g.z);
    this.hopHeading = kind === 'hopUp' ? g.perch.heading : Math.atan2(g.x - g.perch.x, g.z - g.perch.z);
    this.setState(kind);
  }

  // Swap the built-in dog for a real 3D model (a .glb). The simple dog stays
  // visible until the model has loaded, or if it fails to load.
  loadModel(url, { height = 0.62 } = {}) {
    const draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/libs/draco/gltf/');
    new GLTFLoader().setDRACOLoader(draco).load(url, (gltf) => {
      const model = gltf.scene;
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model);
      const size = box.getSize(new THREE.Vector3());
      model.scale.setScalar(height / size.y);
      // Turn his body lengthways along z, then face the head along +z (the way he
      // walks): the head end is the taller end
      if (size.x > size.z) model.rotation.y = Math.PI / 2;
      model.updateMatrixWorld(true);
      let frontTop = -Infinity, backTop = -Infinity;
      const v = new THREE.Vector3();
      model.traverse((m) => {
        if (!m.isMesh) return;
        m.castShadow = true;
        m.receiveShadow = true;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i += 7) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          if (v.z > 0) frontTop = Math.max(frontTop, v.y); else backTop = Math.max(backTop, v.y);
        }
      });
      if (backTop > frontTop) model.rotation.y += Math.PI;
      model.updateMatrixWorld(true);
      const fitted = new THREE.Box3().setFromObject(model);
      model.position.y = -fitted.min.y;
      model.updateMatrixWorld(true);
      // Hide the simple dog, keep the ball anchor at the model's mouth
      this.body.children.forEach((c) => { c.visible = false; });
      let rigged = null;
      try { rigged = this.rig(model, height); } catch (err) { console.warn('Could not rig the dog model; showing it unrigged.', err); }
      this.model = rigged || model;
      this.body.add(this.model);
      this.body.add(this.mouth);
      this.mouth.position.set(0, height * 0.72, fitted.max.z * 0.95);
    }, undefined, (err) => console.warn(`Couldn't load the dog model (${url}); using the simple dog.`, err));
  }

  // ── Auto-rig: give the static model a skeleton ─────────────
  // Finds the four legs (below the belly), the head (in front of the front legs)
  // and the tail (behind the back legs), adds bones there and weights each vertex
  // to its nearest bones with smooth blends at the joints.
  rig(model, height) {
    let src = null;
    model.traverse((m) => { if (m.isMesh && !src) src = m; });
    if (!src) return null;
    const geo = src.geometry.clone().applyMatrix4(src.matrixWorld);   // into the dog's own space (y up, head +z)
    const P = geo.attributes.position;
    const n = P.count;
    geo.computeBoundingBox();
    const box = geo.boundingBox;
    const len = box.max.z - box.min.z;
    const smooth = (a, b, x) => { const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

    // Paws: the lowest 15% of the model. Front/back split halfway between them.
    let pMin = Infinity, pMax = -Infinity, xSum = 0, xN = 0;
    for (let i = 0; i < n; i++) {
      if (P.getY(i) > height * 0.15) continue;
      const z = P.getZ(i);
      pMin = Math.min(pMin, z); pMax = Math.max(pMax, z);
      xSum += P.getX(i); xN++;
    }
    const zSplit = (pMin + pMax) / 2, xMid = xN ? xSum / xN : 0;
    // Belly: the lowest point of the torso between the legs (bounded to sane Lab proportions)
    let belly = Infinity;
    for (let i = 0; i < n; i++) {
      const y = P.getY(i);
      if (Math.abs(P.getZ(i) - zSplit) < len * 0.08 && y > height * 0.2) belly = Math.min(belly, y);
    }
    belly = THREE.MathUtils.clamp(Number.isFinite(belly) ? belly : height * 0.42, height * 0.32, height * 0.55);

    // Leg index: 0 front-left, 1 front-right, 2 back-left, 3 back-right
    const legOf = (x, z) => (z > zSplit ? 0 : 2) + (x > xMid ? 0 : 1);
    const legs = [0, 1, 2, 3].map(() => ({ hip: [0, 0, 0], knee: [0, 0, 0] }));
    for (let i = 0; i < n; i++) {
      const y = P.getY(i);
      if (y > belly) continue;
      const leg = legs[legOf(P.getX(i), P.getZ(i))];
      const slot = y > belly - 0.08 ? leg.hip : (Math.abs(y - belly * 0.5) < belly * 0.1 ? leg.knee : null);
      if (slot) { slot[0] += P.getX(i); slot[1] += P.getZ(i); slot[2]++; }
    }
    const legPos = legs.map((l, k) => {
      const fx = (k % 2 ? -1 : 1) * 0.07, fz = k < 2 ? pMax - 0.05 : pMin + 0.05;
      const hip = l.hip[2] ? [l.hip[0] / l.hip[2], l.hip[1] / l.hip[2]] : [fx, fz];
      const knee = l.knee[2] ? [l.knee[0] / l.knee[2], l.knee[1] / l.knee[2]] : hip;
      return { hip: new THREE.Vector3(hip[0], belly + 0.02, hip[1]), knee: new THREE.Vector3(knee[0], belly * 0.5, knee[1]) };
    });
    const frontZ = (legPos[0].hip.z + legPos[1].hip.z) / 2, backZ = (legPos[2].hip.z + legPos[3].hip.z) / 2;

    // Bones: root → 4 × (upper → lower), head, tail
    const bones = [];
    const bone = (parent, pos, parentPos) => {
      const b = new THREE.Bone();
      b.position.copy(pos).sub(parentPos || new THREE.Vector3());
      parent?.add(b);
      bones.push(b);
      return b;
    };
    const root = bone(null, new THREE.Vector3());
    const legBones = legPos.map((lp) => {
      const upper = bone(root, lp.hip);
      const lower = bone(upper, lp.knee, lp.hip);
      return { upper, lower };
    });
    const headPos = new THREE.Vector3(0, belly + height * 0.22, frontZ + 0.04);
    const tailPos = new THREE.Vector3(0, belly + height * 0.2, backZ - 0.1);
    const head = bone(root, headPos);
    const tail = bone(root, tailPos);
    const iHead = bones.indexOf(head), iTail = bones.indexOf(tail);

    // Weights (up to 4 influences per vertex)
    const skinIndex = new Uint16Array(n * 4), skinWeight = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const w = new Map([[0, 1]]);
      const give = (bi, amt) => { if (amt <= 0) return; w.set(0, w.get(0) - amt); w.set(bi, (w.get(bi) || 0) + amt); };
      const legT = 1 - smooth(belly - 0.05, belly + 0.05, y);
      if (legT > 0) {
        const k = legOf(x, z), lb = legBones[k];
        const lowerT = 1 - smooth(legPos[k].knee.y - 0.04, legPos[k].knee.y + 0.04, y);
        give(bones.indexOf(lb.upper), legT * (1 - lowerT));
        give(bones.indexOf(lb.lower), legT * lowerT);
      }
      const rest = w.get(0);
      if (rest > 0 && y > belly - 0.02) {
        give(iHead, rest * smooth(frontZ + 0.02, frontZ + 0.16, z));
        give(iTail, w.get(0) * smooth(backZ - 0.06, backZ - 0.16, z));
      }
      [...w.entries()].filter(([, v]) => v > 0.001).sort((a, b) => b[1] - a[1]).slice(0, 4).forEach(([bi, v], j) => {
        skinIndex[i * 4 + j] = bi; skinWeight[i * 4 + j] = v;
      });
    }
    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndex, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeight, 4));

    const mesh = new THREE.SkinnedMesh(geo, src.material);
    mesh.add(root);
    mesh.bind(new THREE.Skeleton(bones));
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    // Trot: diagonal pairs move together. Front knees fold back, hind hocks fold forward.
    this.rigBones = {
      legs: legBones.map((b, k) => ({ ...b, offset: k === 0 || k === 3 ? 0 : Math.PI, front: k < 2 })),
      head, tail, belly,
    };
    return mesh;
  }

  // ── Commands from the AI agent (see foster-agent.js) ───────
  //   { type: 'guide', stand: {x,z}, look: {x,z}, label }  walk the visitor somewhere
  //   { type: 'toy', toy: Object3D }                        fetch a toy, shake it, bring it over
  //   { type: 'spin' } | { type: 'sit' } | { type: 'nap' }
  command(cmd, ball) {
    if (['perch', 'hopUp', 'hopDown'].includes(this.state)) {
      this.pending = cmd;
      if (this.state === 'perch') this.hop('hopDown');
      return;
    }
    if (ball?.held) ball.drop();
    this.cmd = cmd;
    if (cmd.type === 'guide') { this.target.set(cmd.stand.x, 0, cmd.stand.z); this.setState('guide'); }
    else if (cmd.type === 'toy') this.setState('toyGo');
    else if (cmd.type === 'spin') this.setState('spin', 1.4);
    else if (cmd.type === 'sit') this.setState('sit', 6);
    else if (cmd.type === 'nap') this.setState('sleep', 9);
  }

  setState(state, time = 0) {
    this.path = null;
    this.state = state;
    this.timer = time;
    this.stateTime = 0;
  }

  pickNext(player) {
    const p = this.root.position;
    if (p.distanceTo(player) < 5 && Math.random() < 0.3) {
      this.goal = { act: 'sit', dur: [4, 7] };
      this.setState('visit');
      return;
    }
    const spot = this.spots[Math.floor(Math.random() * this.spots.length)];
    this.goal = spot;
    this.target.set(spot.x, 0, spot.z);
    this.setState('walk');
  }

  // Walk toward goal, steering around furniture. Returns true on arrival.
  moveTo(dt, goal, speed, reach) {
    const p = this.root.position;
    const dx = goal.x - p.x, dz = goal.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist < reach) {
      this.speed = damp(this.speed, 0, 8, dt);
      return true;
    }
    let desired = Math.atan2(dx, dz);
    let clear = false;
    for (const off of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3]) {
      const a = desired + off;
      const pathClear = [0.15, 0.3, 0.45].every((d) => !this.blocked(p.x + Math.sin(a) * d, p.z + Math.cos(a) * d, 0.3));
      if (pathClear) {
        desired = a;
        clear = true;
        break;
      }
    }
    if (!clear) { this.speed = 0; return this.stateTime > 3; }
    const diff = wrap(desired - this.heading);
    this.heading += THREE.MathUtils.clamp(diff, -6 * dt, 6 * dt);
    const want = Math.abs(diff) > 1.2 ? speed * 0.3 : Math.min(speed, dist * 2 + 0.3);
    this.speed = damp(this.speed, want, 5, dt);
    const nx = p.x + Math.sin(this.heading) * this.speed * dt;
    const nz = p.z + Math.cos(this.heading) * this.speed * dt;
    // Slide along obstacles instead of sticking to them
    if (!this.blocked(nx, nz, 0.3)) { p.x = nx; p.z = nz; }
    else if (!this.blocked(nx, p.z, 0.3)) p.x = nx;
    else if (!this.blocked(p.x, nz, 0.3)) p.z = nz;
    else this.speed = 0;
    return this.stateTime > 25;  // give up on unreachable goals
  }

  // ── Path planning: A* over a 25cm grid of the room ─────────
  buildGrid() {
    const { minX, maxX, minZ, maxZ } = this.area;
    this.cell = 0.25;
    this.cols = Math.ceil((maxX - minX) / this.cell);
    this.rows = Math.ceil((maxZ - minZ) / this.cell);
    this.free = new Uint8Array(this.cols * this.rows);
    for (let j = 0; j < this.rows; j++) for (let i = 0; i < this.cols; i++) {
      const [x, z] = this.center(i, j);
      this.free[j * this.cols + i] = this.blocked(x, z, 0.28) ? 0 : 1;
    }
  }
  center(i, j) { return [this.area.minX + (i + 0.5) * this.cell, this.area.minZ + (j + 0.5) * this.cell]; }
  cellOf(x, z) {
    return [
      THREE.MathUtils.clamp(Math.floor((x - this.area.minX) / this.cell), 0, this.cols - 1),
      THREE.MathUtils.clamp(Math.floor((z - this.area.minZ) / this.cell), 0, this.rows - 1),
    ];
  }
  clearLine(a, b) {
    const d = Math.hypot(b.x - a.x, b.z - a.z);
    for (let s = 0.1; s < d; s += 0.1) {
      const u = s / d;
      if (this.blocked(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, 0.28)) return false;
    }
    return true;
  }
  findPath(from, to) {
    if (!this.free) this.buildGrid();
    const { cols, rows, free } = this;
    const [si, sj] = this.cellOf(from.x, from.z);
    let [gi, gj] = this.cellOf(to.x, to.z);
    if (!free[gj * cols + gi]) {   // goal inside furniture: aim for the nearest free cell
      let best = null, bd = Infinity;
      for (let dj = -5; dj <= 5; dj++) for (let di = -5; di <= 5; di++) {
        const i = gi + di, j = gj + dj;
        if (i >= 0 && j >= 0 && i < cols && j < rows && free[j * cols + i] && di * di + dj * dj < bd) { bd = di * di + dj * dj; best = [i, j]; }
      }
      if (!best) return [];
      [gi, gj] = best;
    }
    const start = sj * cols + si, goal = gj * cols + gi;
    const g = new Float32Array(cols * rows).fill(Infinity);
    const came = new Int32Array(cols * rows).fill(-1);
    const open = [start];
    const inOpen = new Uint8Array(cols * rows);
    g[start] = 0; inOpen[start] = 1;
    const h = (n) => { const dx = Math.abs((n % cols) - gi), dz = Math.abs(Math.floor(n / cols) - gj); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    while (open.length) {
      let bi = 0;
      for (let k = 1; k < open.length; k++) if (g[open[k]] + h(open[k]) < g[open[bi]] + h(open[bi])) bi = k;
      const cur = open.splice(bi, 1)[0];
      inOpen[cur] = 0;
      if (cur === goal) break;
      const ci = cur % cols, cj = Math.floor(cur / cols);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ci + di, nj = cj + dj;
        if (ni < 0 || nj < 0 || ni >= cols || nj >= rows) continue;
        const n = nj * cols + ni;
        if (!free[n] && n !== start) continue;
        if (di && dj && (!free[cj * cols + ni] || !free[nj * cols + ci])) continue;   // no corner cutting
        const cost = g[cur] + (di && dj ? 1.414 : 1);
        if (cost < g[n]) { g[n] = cost; came[n] = cur; if (!inOpen[n]) { open.push(n); inOpen[n] = 1; } }
      }
    }
    if (came[goal] === -1 && goal !== start) return [];
    const cells = [];
    for (let n = goal; n !== start && n !== -1; n = came[n]) cells.push(n);
    cells.reverse();
    const pts = cells.map((n) => { const [x, z] = this.center(n % cols, Math.floor(n / cols)); return new THREE.Vector3(x, 0, z); });
    // Smooth: skip waypoints we can see past
    const out = [];
    let anchor = from.clone();
    for (let k = 0; k < pts.length; k++) {
      if (k === pts.length - 1 || !this.clearLine(anchor, pts[k + 1])) { out.push(pts[k]); anchor = pts[k]; }
    }
    return out;
  }

  // Walk to goal along a planned path. Returns true on arrival.
  travel(dt, goal, speed, reach) {
    const p = this.root.position;
    this.replan = (this.replan ?? 0) - dt;
    if (!this.path || this.replan <= 0 || this.pathGoal.distanceTo(goal) > 0.4) {
      this.path = this.findPath(p, goal);
      this.pathGoal = goal.clone();
      this.replan = 1;
    }
    while (this.path.length && Math.hypot(this.path[0].x - p.x, this.path[0].z - p.z) < 0.25) this.path.shift();
    if (this.path.length) {
      this.moveTo(dt, this.path[0], speed, 0.05);
      return this.stateTime > 25;
    }
    return this.moveTo(dt, goal, speed, reach);
  }

  update(dt, t, player, ball) {
    this.stateTime += dt;
    const p = this.root.position;
    const toPlayer = Math.hypot(player.x - p.x, player.z - p.z);

    if (ball.thrown && !['fetch', 'return', 'hopUp', 'hopDown'].includes(this.state)) {
      if (this.state === 'perch') this.hop('hopDown'); else this.setState('fetch');
    }

    switch (this.state) {
      case 'fetch':
        if (this.travel(dt, ball.mesh.position, 3.4, 0.5) && ball.resting()) {
          ball.pickUp(this.mouth);
          this.setState('return');
        } else if (this.stateTime > 12) {
          ball.thrown = false;
          this.setState('idle', 1);
        }
        break;
      case 'return':
      case 'visit': {
        const away = new THREE.Vector3(p.x - player.x, 0, p.z - player.z);
        if (away.lengthSq() < 1e-4) away.set(0, 0, 1);
        away.setLength(1.1).add(player);
        if (this.travel(dt, away, this.state === 'return' ? 2.8 : 1.4, 0.25) || this.stateTime > 15) {
          if (this.state === 'return') { ball.drop(); this.events?.onTaskDone?.('fetch'); }
          this.setState('sit', rand(4, 7));
        }
        break;
      }
      case 'walk':
        if (this.travel(dt, this.target, 1.1, 0.25)) {
          const g = this.goal;
          if (g.act === 'perch') this.hop('hopUp');
          else this.setState(g.act || 'sniff', rand(...(g.dur || [2, 4])));
        }
        break;
      case 'hopUp':
      case 'hopDown': {
        const u = Math.min(1, this.stateTime / 0.55);
        p.lerpVectors(this.hopFrom, this.hopTo, u);
        p.y += Math.sin(u * Math.PI) * 0.65;
        this.heading += wrap(this.hopHeading - this.heading) * Math.min(1, dt * 10);
        this.speed = 0;
        if (u >= 1) {
          if (this.state === 'hopUp') this.setState('perch', rand(...(this.goal.dur || [6, 10])));
          else {
            p.y = 0;
            this.setState('idle', 0.5);
            if (this.pending) { const c = this.pending; this.pending = null; this.command(c, ball); }
          }
        }
        break;
      }
      case 'perch':
        this.timer -= dt;
        if (this.timer <= 0) this.hop('hopDown');
        break;
      case 'guide': {
        // Lead the way; if the visitor falls behind, stop and bark for them
        if (toPlayer > 4.5 && this.stateTime > 1) { this.setState('wait'); this.events?.onWait?.(); break; }
        if (this.travel(dt, this.target, 1.4, 0.3)) {
          this.setState('present', 8);
          this.events?.onArrive?.(this.cmd);
        }
        break;
      }
      case 'wait': {
        this.speed = damp(this.speed, 0, 8, dt);
        const want = Math.atan2(player.x - p.x, player.z - p.z);
        this.heading += THREE.MathUtils.clamp(wrap(want - this.heading), -4 * dt, 4 * dt);
        if (this.stateTime > 2.5) { this.stateTime = 0; this.events?.onWait?.(); }
        if (toPlayer < 2.5) { this.target.set(this.cmd.stand.x, 0, this.cmd.stand.z); this.setState('guide'); }
        break;
      }
      case 'present': {
        // Sit facing the thing he brought you to
        this.speed = damp(this.speed, 0, 8, dt);
        const look = this.cmd?.look;
        if (look) {
          const want = Math.atan2(look.x - p.x, look.z - p.z);
          this.heading += THREE.MathUtils.clamp(wrap(want - this.heading), -4 * dt, 4 * dt);
        }
        this.timer -= dt;
        if (this.timer <= 0) { this.events?.onDone?.(this.cmd); this.pickNext(player); }
        break;
      }
      case 'toyGo': {
        const toy = this.cmd.toy;
        const at = toy.getWorldPosition(new THREE.Vector3());
        if (this.travel(dt, at, 1.8, 0.45) || this.stateTime > 14) {
          toy.userData.restY ??= toy.position.y;
          this.mouth.add(toy);
          toy.position.set(0, 0, 0.02);
          toy.rotation.set(...(toy.userData.mouthRot || [0, 0, 0]));
          this.setState('toyPlay', 2.2);
        }
        break;
      }
      case 'toyPlay':
        this.speed = damp(this.speed, 0, 8, dt);
        this.timer -= dt;
        if (this.timer <= 0) this.setState('toyReturn');
        break;
      case 'toyReturn': {
        const away = new THREE.Vector3(p.x - player.x, 0, p.z - player.z);
        if (away.lengthSq() < 1e-4) away.set(0, 0, 1);
        away.setLength(1.0).add(player);
        if (this.travel(dt, away, 2.2, 0.25) || this.stateTime > 14) {
          const toy = this.cmd.toy;
          this.root.parent.attach(toy);
          toy.position.y = toy.userData.restY ?? 0.04;
          toy.rotation.set(0, Math.random() * Math.PI * 2, 0);
          this.setState('sit', 5);
          this.events?.onTaskDone?.('toy');
          this.events?.onDone?.(this.cmd);
        }
        break;
      }
      case 'spin':
        this.speed = damp(this.speed, 0, 8, dt);
        this.heading += dt * Math.PI * 2 / 0.7;
        this.timer -= dt;
        if (this.timer <= 0) { this.setState('sit', 3); this.events?.onTaskDone?.('spin'); }
        break;
      default:
        this.speed = damp(this.speed, 0, 8, dt);
        if (this.state === 'sit' && toPlayer < 4) {
          const want = Math.atan2(player.x - p.x, player.z - p.z);
          this.heading += THREE.MathUtils.clamp(wrap(want - this.heading), -3 * dt, 3 * dt);
        }
        this.timer -= dt;
        if (this.timer <= 0) this.pickNext(player);
    }

    this.animate(dt, t, toPlayer, ball);
  }

  animate(dt, t, toPlayer, ball) {
    this.root.rotation.y = this.heading;
    const amp = Math.min(0.65, this.speed * 0.32);
    this.phase += dt * (5 + this.speed * 4);
    const s = Math.sin(this.phase);
    this.legs[0].rotation.x = s * amp;
    this.legs[1].rotation.x = -s * amp;
    this.legs[2].rotation.x = -s * amp;
    this.legs[3].rotation.x = s * amp;

    const sleeping = this.state === 'sleep';
    this.lower = damp(this.lower, sleeping ? 0.3 : 0, 4, dt);
    this.body.position.y = -this.lower + Math.abs(s) * 0.02 * amp;
    const rb = this.rigBones;
    if (rb) {
      // Real leg movement: a trot cycle, folding down into a sphinx pose to nap
      this.sleepAmt = damp(this.sleepAmt ?? 0, sleeping ? 1 : 0, 3, dt);
      this.lower = rb.belly * 0.82 * this.sleepAmt;
      const gait = Math.min(1.1, this.speed / 1.1);
      for (const L of rb.legs) {
        const p = this.phase + L.offset;
        const swing = Math.sin(p) * 0.5 * gait;
        const flex = Math.max(0, -Math.cos(p)) * 0.75 * gait;
        const fold = (L.front ? -1.45 : 1.45) * this.sleepAmt;
        L.upper.rotation.x = swing * (1 - this.sleepAmt) + fold;
        L.lower.rotation.x = (L.front ? flex : -flex) * (1 - this.sleepAmt) + (L.front ? 0.2 : -0.3) * this.sleepAmt;
      }
      this.body.position.y = -this.lower + Math.abs(Math.sin(this.phase)) * 0.012 * gait;
      this.body.rotation.z = Math.sin(this.phase) * 0.015 * gait;
    } else if (this.model) {
      // Unrigged model: suggest the gait with a gentle bob, sway and roll
      this.body.position.y = -this.lower + Math.abs(s) * 0.03 * amp;
      this.body.rotation.z = Math.sin(this.phase) * 0.035 * amp;
    }

    // Head: down to drink/sniff/sleep, tilted and curious when sitting near you
    const headDown = { drink: 0.75, sniff: 0.55, sleep: 0.35 }[this.state] ?? 0;
    this.head.rotation.x = damp(this.head.rotation.x, headDown + (this.state === 'sniff' ? Math.sin(t * 9) * 0.08 : 0), 6, dt);
    const shake = this.state === 'toyPlay' ? Math.sin(t * 24) * 0.45 : 0;
    this.head.rotation.z = shake || damp(this.head.rotation.z, (this.state === 'sit' || this.state === 'wait') && toPlayer < 3 ? Math.sin(t * 0.8) * 0.3 : 0, 4, dt);

    const happy = toPlayer < 2.8 || ['sit', 'return', 'fetch', 'visit', 'guide', 'wait', 'present', 'toyGo', 'toyPlay', 'toyReturn', 'spin'].includes(this.state) || ball.held;
    const rate = sleeping ? 1 : happy ? 16 : 6;
    this.tail.rotation.y = Math.sin(t * rate) * (sleeping ? 0.05 : happy ? 0.6 : 0.25);
    this.tail.rotation.x = sleeping ? 0.9 : 0;
    if (rb) {
      rb.head.rotation.x = this.head.rotation.x * 0.8;
      rb.head.rotation.z = this.head.rotation.z * 0.8;
      rb.tail.rotation.y = this.tail.rotation.y;
      rb.tail.rotation.x = sleeping ? -0.4 : 0.1;
    }
  }
}

// A tennis ball with just enough physics to bounce around the room.
export class Ball {
  constructor(scene, { blocked, bounds, start }) {
    this.blocked = blocked;
    this.bounds = bounds;
    this.mesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 16, 12),
      new THREE.MeshStandardMaterial({ color: 0xc8e03a, roughness: 1 })
    );
    this.mesh.position.set(start.x, 0.035, start.z);
    scene.add(this.mesh);
    this.vel = new THREE.Vector3();
    this.thrown = false;
    this.held = null;
  }

  throwFrom(camera) {
    const dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    this.held = null;
    this.mesh.position.copy(camera.position).addScaledVector(dir, 0.4).add(new THREE.Vector3(0, -0.2, 0));
    this.vel.copy(dir).multiplyScalar(7).add(new THREE.Vector3(0, 2.2, 0));
    this.thrown = true;
  }

  pickUp(mouth) { this.held = mouth; this.thrown = false; }

  drop() {
    if (!this.held) return;
    this.held.getWorldPosition(this.mesh.position);
    this.vel.set(0, 0, 0);
    this.held = null;
  }

  resting() { return this.mesh.position.y < 0.05 && this.vel.lengthSq() < 0.5; }

  update(dt) {
    const p = this.mesh.position;
    if (this.held) { this.held.getWorldPosition(p); return; }
    if (this.resting() && this.vel.lengthSq() < 0.01) return;
    this.vel.y -= 9.8 * dt;
    const b = this.bounds;
    const nx = p.x + this.vel.x * dt;
    if (nx < b.minX || nx > b.maxX || this.blocked(nx, p.z, 0.04, p.y)) this.vel.x *= -0.5; else p.x = nx;
    const nz = p.z + this.vel.z * dt;
    if (nz < b.minZ || nz > b.maxZ || this.blocked(p.x, nz, 0.04, p.y)) this.vel.z *= -0.5; else p.z = nz;
    p.y += this.vel.y * dt;
    if (p.y < 0.035) {
      p.y = 0.035;
      this.vel.y = Math.abs(this.vel.y) > 0.8 ? -this.vel.y * 0.55 : 0;
      this.vel.x *= 0.8; this.vel.z *= 0.8;
    }
    if (p.y <= 0.036) { this.vel.x *= Math.exp(-2 * dt); this.vel.z *= Math.exp(-2 * dt); }
    if (p.y > 3.8) this.vel.y = -Math.abs(this.vel.y);
  }
}
