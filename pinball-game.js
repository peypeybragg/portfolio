// A fully playable pinball table that opens over the studio when you press E
// at one of the machines. Modelled on real machines:
//   • ramp (jackpot during multiball) and a left orbit with a spinner
//   • drop-target bank → lights the lock and the kickback
//   • saucer: lock 2 balls → 3-ball multiball
//   • three pop bumpers, slingshots, inlanes/outlanes with a kickback
//   • top rollover lanes (flippers change lanes) → bonus multiplier up to 5×
//   • upper flipper, skill shot, ball saver, end-of-ball bonus, high score
//   • an orange dot-matrix display

const W = 360, H = 640, DMD_H = 80, R = 8;
const GRAVITY = 1100, MAX_SPEED = 1600, SUBSTEPS = 8;
const LANE = { x: 336, y: 620 };

const THEMES = {
  halloween: {
    title: 'Haunted Hollow', ramp: 'GRAVEYARD RAMP', saucer: 'CRYPT', jackpot: 'GHOST JACKPOT', targets: ['B', 'O', 'O'],
    bg1: '#3b2448', bg2: '#120a18', insert: '#f08a2c', bumper: '#d96a1e', cap: '#f6e7c8', rampColor: 'rgba(240,138,44,0.28)', deco: 'bats',
  },
  space: {
    title: 'Star Duel', ramp: 'HYPERSPACE RAMP', saucer: 'BLACK HOLE', jackpot: 'GALACTIC JACKPOT', targets: ['S', 'T', 'R'],
    bg1: '#1b2a60', bg2: '#04060e', insert: '#3ff3ff', bumper: '#c62f3b', cap: '#e8eef5', rampColor: 'rgba(63,243,255,0.22)', deco: 'stars',
  },
};

const seg = (x1, y1, x2, y2, o = {}) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 }, ...o });
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// The ramp is "above" the playfield: a ball that enters it rides this path.
const RAMP_PATH = [[272, 285], [296, 215], [298, 150], [282, 108], [240, 90], [180, 86], [120, 94], [84, 125], [70, 180], [66, 260], [62, 350], [52, 420], [44, 455]];
const RAMP_LEN = RAMP_PATH.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - RAMP_PATH[i][0], p[1] - RAMP_PATH[i][1]), 0);

function buildTable() {
  const walls = [
    seg(10, 640, 10, 180), seg(350, 180, 350, 640),
    seg(322, 640, 322, 214), seg(322, 214, 350, 196, { oneWay: true }), seg(322, 632, 350, 632),
    // inlane guides; the gaps outside them are the outlanes (drains!)
    seg(34, 470, 108, 553), seg(298, 470, 224, 553),
    seg(34, 470, 34, 440), seg(298, 470, 298, 440),
    // slingshots (long edge kicks)
    seg(58, 405, 58, 470), seg(58, 470, 96, 494), seg(96, 494, 58, 405, { kick: 420 }),
    seg(264, 405, 264, 470), seg(264, 470, 226, 494), seg(226, 494, 264, 405, { kick: 420 }),
    // left orbit inner guide
    seg(42, 365, 42, 200),
    // top lane guides
    seg(155, 50, 155, 92), seg(205, 50, 205, 92),
  ];
  const cx = 180, cy = 180, r = 170, n = 32;
  for (let k = 0; k < n; k++) {
    const a0 = Math.PI + (k / n) * Math.PI, a1 = Math.PI + ((k + 1) / n) * Math.PI;
    walls.push(seg(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cx + Math.cos(a1) * r, cy + Math.sin(a1) * r));
  }
  return {
    walls,
    bumpers: [{ x: 135, y: 215 }, { x: 205, y: 205 }, { x: 170, y: 272 }].map((b) => ({ ...b, r: 18, flash: 0 })),
    rollovers: [{ x: 130, y: 72 }, { x: 180, y: 72 }, { x: 230, y: 72 }].map((o) => ({ ...o, lit: false, cool: 0 })),
    targets: [245, 272, 299].map((y) => ({ x: 64, y, len: 22, down: false, flash: 0 })),
    flippers: [
      { px: 112, py: 558, len: 50, rest: 0.5, up: -0.45, angle: 0.5, w: 0, side: 'left' },
      { px: 220, py: 558, len: 50, rest: Math.PI - 0.5, up: Math.PI + 0.45, angle: Math.PI - 0.5, w: 0, side: 'right' },
      { px: 306, py: 335, len: 40, rest: Math.PI - 0.55, up: Math.PI + 0.35, angle: Math.PI - 0.55, w: 0, side: 'right' },
    ],
    spinner: { x: 26, y: 390, angle: 0, spin: 0 },
    saucer: { x: 262, y: 135, r: 11 },
  };
}

export class PinballGame {
  constructor(root, { onClose, sound } = {}) {
    this.root = root;
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.canvas.width = W * 2;
    this.canvas.height = (H + DMD_H) * 2;
    this.onClose = onClose;
    this.sound = sound;
    this.isOpen = false;
    this.input = { left: false, right: false, launch: false };
    this.hud = {
      title: root.querySelector('.pb-title'), score: root.querySelector('.pb-score'),
      ball: root.querySelector('.pb-ball'), best: root.querySelector('.pb-best'), msg: root.querySelector('.pb-msg'),
    };
    const dc = document.createElement('canvas');
    dc.width = 120; dc.height = 26;
    this.dmd = { c: dc, g: dc.getContext('2d', { willReadFrequently: true }) };
    root.querySelector('.pb-close').addEventListener('click', () => this.close());
    root.querySelectorAll('[data-f]').forEach((btn) => {
      const key = btn.dataset.f;
      const set = (v) => (e) => { e.preventDefault(); this.press(key, v); };
      btn.addEventListener('pointerdown', set(true));
      btn.addEventListener('pointerup', set(false));
      btn.addEventListener('pointerleave', set(false));
      btn.addEventListener('pointercancel', set(false));
    });
    this.loop = this.loop.bind(this);
  }

  // ── Lifecycle ──────────────────────────────────────────────
  open(theme) {
    this.theme = THEMES[theme] || THEMES.space;
    this.themeKey = theme;
    this.hud.title.textContent = this.theme.title;
    this.best = this.loadBest();
    this.decor = this.makeDecor();
    this.newGame();
    this.isOpen = true;
    this.root.hidden = false;
    this.last = performance.now();
    requestAnimationFrame(this.loop);
  }

  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    this.input = { left: false, right: false, launch: false };
    this.onClose?.();
  }

  loadBest() {
    try { return Number(localStorage.getItem(`pinball-best-${this.themeKey}`)) || 0; } catch { return 0; }
  }
  saveBest() {
    try { localStorage.setItem(`pinball-best-${this.themeKey}`, String(this.best)); } catch { /* storage blocked */ }
  }

  newGame() {
    Object.assign(this, buildTable());
    this.score = 0;
    this.ballNum = 1;
    this.gameOver = false;
    this.locked = 0;
    this.lockLit = false;
    this.messages = [];
    this.newBall();
  }

  newBall() {
    this.balls = [];
    this.multiplier = 1;
    this.kickback = true;
    this.multiball = false;
    this.ballSave = 0;
    this.stats = { ramps: 0, orbits: 0, banks: 0, bumps: 0 };
    this.targets.forEach((t) => { t.down = false; });
    this.rollovers.forEach((o) => { o.lit = false; });
    this.serve();
    this.message(`BALL ${this.ballNum}`, 'SHOOT THE LIT LANE', 2);
  }

  serve(auto = false) {
    const ball = { x: LANE.x, y: LANE.y, vx: 0, vy: 0, mode: 'table' };
    this.balls.push(ball);
    this.charge = 0;
    this.skill = { lane: Math.floor(Math.random() * 3), until: 0 };
    if (auto) setTimeout(() => this.launchBall(ball, 0.85), 500);
    this.updateHud();
    return ball;
  }

  // ── Input ──────────────────────────────────────────────────
  key(e, down) {
    const map = {
      ArrowLeft: 'left', KeyA: 'left', KeyZ: 'left', ShiftLeft: 'left',
      ArrowRight: 'right', KeyL: 'right', KeyM: 'right', Slash: 'right', ShiftRight: 'right',
      Space: 'launch', ArrowDown: 'launch', Enter: 'launch',
    };
    if (down && (e.code === 'KeyQ' || e.code === 'Escape')) { this.close(); return true; }
    const k = map[e.code];
    if (!k) return false;
    e.preventDefault();
    if (!e.repeat || !down) this.press(k, down);
    return true;
  }

  press(k, down) {
    if (k === 'launch' && down && this.gameOver) { this.newGame(); return; }
    if (k === 'launch' && !down && this.input.launch) {
      const b = this.laneBall();
      if (b) this.launchBall(b, this.charge);
      this.charge = 0;
    }
    if (down && !this.input[k] && (k === 'left' || k === 'right')) {
      this.sound?.('flip');
      this.laneChange(k === 'left' ? -1 : 1);
    }
    this.input[k] = down;
  }

  laneBall() { return this.balls.find((b) => b.mode === 'table' && b.x > 322 && b.y > 560); }

  launchBall(b, power) {
    if (!b || this.gameOver) return;
    b.vy = -(700 + 650 * clamp(power, 0, 1));
    this.skill.until = performance.now() + 4000;
    if (this.ballSave <= 0) this.ballSave = 6;
  }

  // Flippers rotate which top lanes are lit (like a real machine)
  laneChange(dir) {
    const lit = this.rollovers.map((o) => o.lit);
    const rot = dir < 0 ? [...lit.slice(1), lit[0]] : [lit[2], ...lit.slice(0, 2)];
    this.rollovers.forEach((o, i) => { o.lit = rot[i]; });
  }

  // ── Scoring and messages ───────────────────────────────────
  add(n) {
    this.score += n;
    if (this.score > this.best) { this.best = this.score; this.saveBest(); }
    this.updateHud();
  }
  message(line1, line2 = '', secs = 1.6) {
    this.messages.push({ line1, line2, t: secs });
    if (this.messages.length > 3) this.messages.shift();
    this.hud.msg.textContent = [line1, line2].filter(Boolean).join(' · ');
  }
  updateHud() {
    this.hud.score.textContent = this.score.toLocaleString();
    this.hud.ball.textContent = Math.min(3, this.ballNum);
    this.hud.best.textContent = this.best.toLocaleString();
  }

  // ── Game loop ──────────────────────────────────────────────
  loop(now) {
    if (!this.isOpen) return;
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.input.launch && this.laneBall()) this.charge = Math.min(1, this.charge + dt * 1.2);
    for (let s = 0; s < SUBSTEPS; s++) this.step(dt / SUBSTEPS);
    this.tick(dt);
    this.draw();
    requestAnimationFrame(this.loop);
  }

  // Once-per-frame timers
  tick(dt) {
    if (this.messages.length) {
      this.messages[0].t -= dt;
      if (this.messages[0].t <= 0) this.messages.shift();
    }
    this.ballSave = Math.max(0, this.ballSave - dt);
    for (const b of this.bumpers) b.flash = Math.max(0, b.flash - dt * 4);
    for (const t of this.targets) t.flash = Math.max(0, t.flash - dt * 3);
    this.spinner.angle += this.spinner.spin * dt * 20;
    this.spinner.spin = Math.max(0, this.spinner.spin - dt * 6);
    if (this.resetTargetsAt && performance.now() > this.resetTargetsAt) {
      this.targets.forEach((t) => { t.down = false; });
      this.resetTargetsAt = 0;
    }
    if (this.bonusUntil && performance.now() > this.bonusUntil) {
      this.bonusUntil = 0;
      if (this.ballNum >= 3) this.endGame();
      else { this.ballNum++; this.newBall(); }
    }
  }

  step(dt) {
    for (const f of this.flippers) {
      const target = this.input[f.side] ? f.up : f.rest;
      const prev = f.angle;
      f.angle += clamp(target - f.angle, -22 * dt, 22 * dt);
      f.w = (f.angle - prev) / dt;
    }
    for (const b of [...this.balls]) {
      if (b.mode === 'ramp') this.rideRamp(b, dt);
      else if (b.mode === 'saucer') this.holdSaucer(b, dt);
      else this.physics(b, dt);
    }
    // Ball-to-ball collisions (multiball)
    for (let i = 0; i < this.balls.length; i++) for (let j = i + 1; j < this.balls.length; j++) {
      const a = this.balls[i], c = this.balls[j];
      if (a.mode !== 'table' || c.mode !== 'table') continue;
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d > 0 && d < R * 2) {
        const nx = dx / d, ny = dy / d, overlap = (R * 2 - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap; c.x += nx * overlap; c.y += ny * overlap;
        const rel = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rel < 0) { a.vx += rel * nx; a.vy += rel * ny; c.vx -= rel * nx; c.vy -= rel * ny; }
      }
    }
  }

  physics(b, dt) {
    b.vy += GRAVITY * dt;
    const px = b.x, py = b.y;
    b.x += b.vx * dt;
    b.y += b.vy * dt;

    for (const w of this.walls) {
      if (w.oneWay && b.vy < 0) continue;
      if (this.collide(b, w.a, w.b, 0, w.kick || 0)) { if (w.kick) { this.add(50); this.sound?.('bump'); } }
    }
    for (const t of this.targets) {
      if (t.down) continue;
      if (this.collide(b, { x: t.x, y: t.y }, { x: t.x, y: t.y + t.len }, 3, 0)) this.hitTarget(t);
    }
    for (const f of this.flippers) {
      const tip = { x: f.px + Math.cos(f.angle) * f.len, y: f.py + Math.sin(f.angle) * f.len };
      this.collide(b, { x: f.px, y: f.py }, tip, 7, 0, (x, y) => [-f.w * (y - f.py), f.w * (x - f.px)]);
    }
    for (const bp of this.bumpers) {
      const dx = b.x - bp.x, dy = b.y - bp.y, d = Math.hypot(dx, dy), min = R + bp.r;
      if (d < min && d > 0) {
        const nx = dx / d, ny = dy / d;
        b.x = bp.x + nx * min; b.y = bp.y + ny * min;
        const vn = b.vx * nx + b.vy * ny;
        if (vn < 0) { b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; }
        b.vx += nx * 360; b.vy += ny * 360;
        bp.flash = 1;
        this.stats.bumps++;
        this.add(100);
        this.sound?.('bump');
      }
    }
    this.sensors(b, px, py);
    const sp = Math.hypot(b.vx, b.vy);
    if (sp > MAX_SPEED) { b.vx *= MAX_SPEED / sp; b.vy *= MAX_SPEED / sp; }
    if (b.y > H + 20) this.drain(b);
  }

  collide(b, a, c, thick, kick, surface) {
    const abx = c.x - a.x, aby = c.y - a.y;
    const t = clamp(((b.x - a.x) * abx + (b.y - a.y) * aby) / (abx * abx + aby * aby), 0, 1);
    const px = a.x + abx * t, py = a.y + aby * t;
    const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy), min = R + thick;
    if (d >= min || d === 0) return false;
    const nx = dx / d, ny = dy / d;
    b.x = px + nx * min; b.y = py + ny * min;
    const [sx, sy] = surface ? surface(px, py) : [0, 0];
    let rvx = b.vx - sx, rvy = b.vy - sy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const e = kick ? 0.9 : 0.4;
      rvx -= (1 + e) * vn * nx; rvy -= (1 + e) * vn * ny;
      if (kick) { rvx += nx * kick; rvy += ny * kick; }
      b.vx = rvx + sx; b.vy = rvy + sy;
      return true;
    }
    return false;
  }

  // ── Features ───────────────────────────────────────────────
  sensors(b, px, py) {
    const th = this.theme;
    // Top rollovers (+ skill shot)
    for (const [i, o] of this.rollovers.entries()) {
      o.cool = Math.max(0, o.cool - 1 / 480);
      if (o.cool || Math.hypot(b.x - o.x, b.y - o.y) > 13) continue;
      o.cool = 0.5;
      if (this.skill.until && performance.now() < this.skill.until) {
        this.skill.until = 0;
        if (i === this.skill.lane) { this.add(10000); this.message('SKILL SHOT', '10,000', 2); this.sound?.('jackpot'); }
      }
      if (!o.lit) { o.lit = true; this.add(500); }
      if (this.rollovers.every((r) => r.lit)) {
        this.multiplier = Math.min(5, this.multiplier + 1);
        this.add(2000);
        this.message(`BONUS ${this.multiplier}X`, 'LANES COMPLETE', 1.8);
        this.rollovers.forEach((r) => { r.lit = false; });
        this.sound?.('bonus');
      }
    }
    // Spinner at the orbit mouth
    const sp = this.spinner;
    if (b.vy < 0 && b.x < 42 && py >= sp.y && b.y < sp.y) {
      const spins = Math.min(14, Math.round(Math.hypot(b.vx, b.vy) / 110));
      sp.spin = spins;
      this.add(100 * spins);
      this.sound?.('spin');
    }
    // Orbit completion
    if (b.vy < 0 && b.x < 42 && py >= 215 && b.y < 215) {
      this.stats.orbits++;
      this.add(2000);
      this.message('ORBIT', '2,000', 1.2);
    }
    // Ramp entrance
    if (b.x > 245 && b.x < 300 && b.y > 250 && b.y < 300 && b.vy < -250 && b.vx > -80) {
      b.mode = 'ramp';
      b.dist = 0;
      this.sound?.('ramp');
    }
    // Saucer
    const sc = this.saucer;
    if (Math.hypot(b.x - sc.x, b.y - sc.y) < sc.r && Math.hypot(b.vx, b.vy) < 700) {
      b.mode = 'saucer';
      b.x = sc.x; b.y = sc.y; b.vx = 0; b.vy = 0; b.hold = 1;
      if (this.lockLit && !this.multiball) {
        this.lockLit = false;
        this.locked++;
        this.sound?.('lock');
        if (this.locked >= 2) this.startMultiball(b);
        else {
          this.message(`BALL ${this.locked} LOCKED`, th.saucer, 2);
          this.balls.splice(this.balls.indexOf(b), 1);
          this.serve();
        }
      } else {
        this.add(1500);
        this.message(th.saucer, this.lockLit ? 'LOCK IS LIT' : '1,500', 1.2);
      }
    }
    // Left outlane kickback
    if (b.x < 34 && b.y > 520 && b.y < 600 && this.kickback) {
      this.kickback = false;
      b.vx = 30; b.vy = -1250;
      this.message('KICKBACK', '', 1.2);
      this.sound?.('bump');
    }
  }

  hitTarget(t) {
    t.down = true;
    t.flash = 1;
    this.add(750);
    this.sound?.('drop');
    if (this.targets.every((x) => x.down)) {
      this.stats.banks++;
      this.add(5000);
      this.kickback = true;
      if (!this.multiball) this.lockLit = true;
      this.message(this.theme.targets.join(' '), this.multiball ? '5,000' : 'LOCK IS LIT', 2);
      this.resetTargetsAt = performance.now() + 1500;
    }
  }

  rideRamp(b, dt) {
    b.dist += 900 * dt;
    if (b.dist >= RAMP_LEN) {
      const [ax, ay] = RAMP_PATH[RAMP_PATH.length - 2], [ex, ey] = RAMP_PATH[RAMP_PATH.length - 1];
      const len = Math.hypot(ex - ax, ey - ay);
      b.mode = 'table';
      b.x = ex; b.y = ey; b.vx = ((ex - ax) / len) * 260; b.vy = ((ey - ay) / len) * 260;
      this.stats.ramps++;
      if (this.multiball) { this.add(25000); this.message(this.theme.jackpot, '25,000', 2.2); this.sound?.('jackpot'); }
      else if (this.stats.ramps % 3 === 0) { this.add(15000); this.message('SUPER RAMP', '15,000', 2); this.sound?.('jackpot'); }
      else { this.add(5000); this.message(this.theme.ramp, '5,000', 1.4); }
      return;
    }
    let d = b.dist;
    for (let i = 1; i < RAMP_PATH.length; i++) {
      const [x0, y0] = RAMP_PATH[i - 1], [x1, y1] = RAMP_PATH[i];
      const l = Math.hypot(x1 - x0, y1 - y0);
      if (d <= l) { b.x = x0 + ((x1 - x0) * d) / l; b.y = y0 + ((y1 - y0) * d) / l; break; }
      d -= l;
    }
  }

  holdSaucer(b, dt) {
    b.hold -= dt;
    if (b.hold <= 0) {
      b.mode = 'table';
      b.y += 14; b.x -= 8;
      b.vx = -240 + Math.random() * 80; b.vy = 320;
      this.sound?.('bump');
    }
  }

  startMultiball(b) {
    this.multiball = true;
    this.locked = 0;
    this.ballSave = 12;
    this.message('MULTIBALL!', `SHOOT THE RAMP FOR ${this.theme.jackpot}`, 3);
    this.sound?.('jackpot');
    b.hold = 1.2;
    this.serve(true);
    setTimeout(() => { if (this.isOpen && !this.gameOver) this.serve(true); }, 900);
  }

  drain(b) {
    this.balls.splice(this.balls.indexOf(b), 1);
    if (this.ballSave > 0) {
      this.message('BALL SAVED', '', 1.5);
      this.serve(true);
      return;
    }
    this.sound?.('drain');
    const live = this.balls.length;
    if (live === 1 && this.multiball) { this.multiball = false; this.message('MULTIBALL OVER', '', 1.5); }
    if (live > 0) return;
    // End of ball: count the bonus
    const s = this.stats;
    const bonus = (s.ramps * 2500 + s.orbits * 1000 + s.banks * 5000 + s.bumps * 50) * this.multiplier;
    this.add(bonus);
    this.message('BONUS', `${bonus.toLocaleString()}  (${this.multiplier}X)`, 2);
    this.bonusUntil = performance.now() + 2200;
  }

  endGame() {
    this.gameOver = true;
    this.message('GAME OVER', this.score >= this.best ? 'NEW HIGH SCORE!' : `BEST ${this.best.toLocaleString()}`, 999);
    this.hud.msg.textContent = 'Game over! Press Space (or Launch) to play again';
  }

  // ── Drawing ────────────────────────────────────────────────
  makeDecor() {
    const c = document.createElement('canvas');
    c.width = W * 2; c.height = H * 2;
    const g = c.getContext('2d');
    g.scale(2, 2);
    const th = this.theme;
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, th.bg1); bg.addColorStop(1, th.bg2);
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    // Subtle printed-playfield texture
    for (let k = 0; k < 4000; k++) {
      g.fillStyle = `rgba(255,255,255,${Math.random() * 0.025})`;
      g.fillRect(Math.random() * W, Math.random() * H, 1, 1);
    }
    if (th.deco === 'stars') {
      for (let k = 0; k < 180; k++) { g.fillStyle = `rgba(241,232,214,${Math.random() * 0.9})`; g.fillRect(Math.random() * W, Math.random() * H, 1.2, 1.2); }
      const pl = g.createRadialGradient(150, 380, 4, 160, 390, 40);
      pl.addColorStop(0, '#5fb3ad'); pl.addColorStop(1, '#123634');
      g.fillStyle = pl; g.beginPath(); g.arc(160, 390, 34, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(227,165,49,0.55)'; g.lineWidth = 3; g.beginPath(); g.ellipse(160, 390, 60, 12, -0.3, 0, Math.PI * 2); g.stroke();
    } else {
      const moon = g.createRadialGradient(240, 380, 2, 240, 380, 46);
      moon.addColorStop(0, 'rgba(243,231,196,0.35)'); moon.addColorStop(1, 'rgba(243,231,196,0)');
      g.fillStyle = moon; g.fillRect(180, 320, 120, 120);
      g.fillStyle = 'rgba(0,0,0,0.35)';
      for (const [x, y, s] of [[110, 360, 1], [170, 410, 0.7], [250, 330, 0.6]]) {
        g.beginPath(); g.ellipse(x, y, 16 * s, 6 * s, 0, 0, Math.PI * 2); g.ellipse(x - 14 * s, y - 3 * s, 12 * s, 5 * s, -0.4, 0, Math.PI * 2); g.ellipse(x + 14 * s, y - 3 * s, 12 * s, 5 * s, 0.4, 0, Math.PI * 2); g.fill();
      }
    }
    g.fillStyle = 'rgba(241,232,214,0.1)';
    g.font = '24px "Bungee", Impact, sans-serif';
    g.textAlign = 'center';
    g.fillText(th.title.toUpperCase(), 166, 470);
    return c;
  }

  insert(x, y, lit, color, shape = 'arrow', angle = 0, blink = false) {
    const g = this.g;
    const on = lit && (!blink || Math.floor(performance.now() / 250) % 2 === 0);
    g.save();
    g.translate(x, y); g.rotate(angle);
    g.beginPath();
    if (shape === 'arrow') { g.moveTo(0, -9); g.lineTo(7, 5); g.lineTo(-7, 5); g.closePath(); }
    else g.arc(0, 0, 6, 0, Math.PI * 2);
    g.fillStyle = on ? color : 'rgba(255,255,255,0.08)';
    if (on) { g.shadowColor = color; g.shadowBlur = 14; }
    g.fill();
    g.restore();
  }

  draw() {
    const { g, theme: th } = this;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#050505';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawDMD();
    g.setTransform(2, 0, 0, 2, 0, DMD_H * 2);
    g.drawImage(this.decor, 0, 0, W, H);
    g.lineCap = 'round';

    // Inserts (lights printed into the playfield)
    this.insert(272, 312, this.multiball || this.stats.ramps % 3 === 2, th.insert, 'arrow', 0.35, this.multiball);
    this.insert(240, 160, this.lockLit, th.insert, 'arrow', 0.5, true);
    this.insert(26, 430, true, th.insert, 'arrow', 0, false);
    this.insert(22, 560, this.kickback, '#7cff6b', 'dot');
    this.insert(180, 595, this.ballSave > 0, '#7cff6b', 'dot', 0, this.ballSave < 2);
    for (let m = 2; m <= 5; m++) this.insert(126 + (m - 2) * 26, 520, this.multiplier >= m, '#ffd35a', 'dot');
    g.fillStyle = 'rgba(241,232,214,0.45)'; g.font = '7px sans-serif'; g.textAlign = 'center';
    for (let m = 2; m <= 5; m++) g.fillText(`${m}X`, 126 + (m - 2) * 26, 533);
    g.fillText('SHOOT AGAIN', 180, 610);

    // Rails and walls: polished steel
    for (const w of this.walls) {
      g.strokeStyle = w.kick ? '#f4f1ea' : w.oneWay ? 'rgba(200,200,200,0.35)' : '#9aa1a8';
      g.lineWidth = w.kick ? 5 : 4;
      g.beginPath(); g.moveTo(w.a.x, w.a.y); g.lineTo(w.b.x, w.b.y); g.stroke();
      if (!w.kick && !w.oneWay) {
        g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(w.a.x - 1, w.a.y - 1); g.lineTo(w.b.x - 1, w.b.y - 1); g.stroke();
      }
    }
    // Slingshot plastics
    g.fillStyle = 'rgba(241,232,214,0.16)';
    for (const pts of [[[58, 405], [58, 470], [96, 494]], [[264, 405], [264, 470], [226, 494]]]) {
      g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill();
    }
    // Rollovers (skill-shot lane blinks while the ball is in the lane)
    this.rollovers.forEach((o, i) => {
      const skill = this.laneBall() && i === this.skill.lane;
      this.insert(o.x, o.y, o.lit || skill, '#ffd35a', 'dot', 0, skill && !o.lit);
    });
    // Drop targets
    this.targets.forEach((t, i) => {
      if (t.down) { g.fillStyle = 'rgba(0,0,0,0.4)'; g.fillRect(t.x - 2, t.y, 4, t.len); return; }
      g.fillStyle = t.flash ? '#fff' : th.insert;
      g.fillRect(t.x - 3, t.y, 6, t.len);
      g.fillStyle = '#111'; g.font = 'bold 8px sans-serif'; g.textAlign = 'center';
      g.fillText(th.targets[i], t.x, t.y + t.len / 2 + 3);
    });
    // Spinner
    const sp = this.spinner;
    g.save(); g.translate(sp.x, sp.y);
    g.fillStyle = '#c9ccd0';
    g.fillRect(-15, -2.5 * Math.abs(Math.cos(sp.angle)) - 0.5, 30, 5 * Math.abs(Math.cos(sp.angle)) + 1);
    g.restore();
    // Saucer
    const sc = this.saucer;
    const hole = g.createRadialGradient(sc.x, sc.y, 1, sc.x, sc.y, sc.r + 3);
    hole.addColorStop(0, '#000'); hole.addColorStop(0.7, '#111'); hole.addColorStop(1, '#666');
    g.fillStyle = hole; g.beginPath(); g.arc(sc.x, sc.y, sc.r + 3, 0, Math.PI * 2); g.fill();
    // Pop bumpers: skirt, body, cap
    for (const b of this.bumpers) {
      g.fillStyle = '#20232a'; g.beginPath(); g.arc(b.x, b.y, b.r + 3, 0, Math.PI * 2); g.fill();
      const body = g.createRadialGradient(b.x - 5, b.y - 5, 2, b.x, b.y, b.r);
      body.addColorStop(0, b.flash ? '#fff6d0' : th.cap); body.addColorStop(1, b.flash ? '#ffd35a' : th.bumper);
      g.shadowColor = '#ffd35a'; g.shadowBlur = b.flash * 24;
      g.fillStyle = body; g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.arc(b.x, b.y, b.r - 5, 0, Math.PI * 2); g.stroke();
    }
    // Flippers with rubber
    for (const f of this.flippers) {
      const tx = f.px + Math.cos(f.angle) * f.len, ty = f.py + Math.sin(f.angle) * f.len;
      g.strokeStyle = '#111'; g.lineWidth = 16;
      g.beginPath(); g.moveTo(f.px, f.py); g.lineTo(tx, ty); g.stroke();
      g.strokeStyle = '#f2efe8'; g.lineWidth = 12;
      g.beginPath(); g.moveTo(f.px, f.py); g.lineTo(tx, ty); g.stroke();
      g.fillStyle = '#9aa1a8'; g.beginPath(); g.arc(f.px, f.py, 3, 0, Math.PI * 2); g.fill();
    }
    // Plunger
    g.fillStyle = '#9aa0a6'; g.fillRect(328, 628 + this.charge * 9, 16, 10);
    // Balls on the playfield, then the ramp (which sits above), then balls on the ramp
    for (const b of this.balls) if (b.mode !== 'ramp') this.drawBall(b, 1);
    g.strokeStyle = th.rampColor; g.lineWidth = 26; g.lineJoin = 'round';
    g.beginPath(); RAMP_PATH.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
    g.strokeStyle = 'rgba(220,225,230,0.45)'; g.lineWidth = 2;
    for (const off of [-12, 12]) {
      g.beginPath();
      RAMP_PATH.forEach(([x, y], i) => {
        const [nx, ny] = RAMP_PATH[Math.min(i + 1, RAMP_PATH.length - 1)], [px, py] = RAMP_PATH[Math.max(i - 1, 0)];
        const dx = nx - px, dy = ny - py, l = Math.hypot(dx, dy) || 1;
        const ox = (-dy / l) * off, oy = (dx / l) * off;
        i ? g.lineTo(x + ox, y + oy) : g.moveTo(x + ox, y + oy);
      });
      g.stroke();
    }
    for (const b of this.balls) if (b.mode === 'ramp') this.drawBall(b, 1.15);
  }

  drawBall(b, scale) {
    const g = this.g, r = R * scale;
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(b.x + 3 * scale, b.y + 4 * scale, r, r * 0.8, 0, 0, Math.PI * 2); g.fill();
    const grad = g.createRadialGradient(b.x - r * 0.4, b.y - r * 0.45, r * 0.1, b.x, b.y, r);
    grad.addColorStop(0, '#ffffff'); grad.addColorStop(0.35, '#c9ced4'); grad.addColorStop(1, '#4a5058');
    g.fillStyle = grad; g.beginPath(); g.arc(b.x, b.y, r, 0, Math.PI * 2); g.fill();
  }

  // Dot-matrix display: text is drawn small, then rendered as glowing dots
  drawDMD() {
    const { g } = this;
    const d = this.dmd.g;
    d.fillStyle = '#000'; d.fillRect(0, 0, 120, 26);
    d.fillStyle = '#fff'; d.textAlign = 'center'; d.textBaseline = 'middle';
    const msg = this.messages[0];
    const fitText = (text, size, y) => {
      let s = size;
      d.font = `bold ${s}px sans-serif`;
      while (d.measureText(text).width > 116 && s > 5) { s--; d.font = `bold ${s}px sans-serif`; }
      d.fillText(text, 60, y);
    };
    if (msg) {
      fitText(msg.line1, 13, msg.line2 ? 9 : 13);
      if (msg.line2) fitText(msg.line2, 7, 21);
    } else {
      fitText(this.score.toLocaleString(), 13, 10);
      fitText(`BALL ${this.ballNum}   ${this.multiplier}X   ${this.lockLit ? 'LOCK LIT' : this.locked ? `${this.locked} LOCKED` : ''}`, 7, 21);
    }
    const px = d.getImageData(0, 0, 120, 26).data;
    g.setTransform(2, 0, 0, 2, 0, 0);
    g.fillStyle = '#0b0602'; g.fillRect(0, 0, W, DMD_H);
    const pitch = 3, ox = 0, oy = 1;
    for (let y = 0; y < 26; y++) for (let x = 0; x < 120; x++) {
      const v = px[(y * 120 + x) * 4];
      g.fillStyle = v > 110 ? `rgba(255,${120 + (v >> 3)},40,${0.45 + v / 470})` : 'rgba(255,110,30,0.07)';
      g.fillRect(ox + x * pitch, oy + y * pitch, 2.2, 2.2);
    }
  }
}
