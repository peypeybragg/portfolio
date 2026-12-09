// Playable 8-ball pool, in the style of the classic iMessage 8 Ball game:
// top-down table, aim guide with ghost ball, drag-down power bar, cue-ball spin,
// solids vs stripes, fouls with ball-in-hand, and calling the pocket for the 8.
// Play against Foster (computer) or pass-and-play with a friend.

const L = 1000, W = 500, R = 11.5;              // table (playing surface) and ball radius
const FRAME = 46;                                 // wooden rail width around the felt
const MAX_SPEED = 1900, DECEL = 230, STOP = 4;
const CORNER_GAP = 34, SIDE_GAP = 25;
const POCKETS = [
  { x: -5, y: -5, r: 30 }, { x: L / 2, y: -15, r: 23 }, { x: L + 5, y: -5, r: 30 },
  { x: -5, y: W + 5, r: 30 }, { x: L / 2, y: W + 15, r: 23 }, { x: L + 5, y: W + 5, r: 30 },
];
const BALL_COLORS = ['#f6f1e4', '#f2c318', '#1d4fa0', '#d62828', '#5b2a86', '#f07f13', '#1c7c3a', '#7a1f1f', '#111111'];
const seg = (x1, y1, x2, y2) => ({ a: { x: x1, y: y1 }, b: { x: x2, y: y2 } });
const CUSHIONS = [
  seg(CORNER_GAP, 0, L / 2 - SIDE_GAP, 0), seg(L / 2 + SIDE_GAP, 0, L - CORNER_GAP, 0),
  seg(CORNER_GAP, W, L / 2 - SIDE_GAP, W), seg(L / 2 + SIDE_GAP, W, L - CORNER_GAP, W),
  seg(0, CORNER_GAP, 0, W - CORNER_GAP), seg(L, CORNER_GAP, L, W - CORNER_GAP),
  // pocket jaws
  seg(CORNER_GAP, 0, CORNER_GAP - 16, -16), seg(0, CORNER_GAP, -16, CORNER_GAP - 16),
  seg(L - CORNER_GAP, 0, L - CORNER_GAP + 16, -16), seg(L, CORNER_GAP, L + 16, CORNER_GAP - 16),
  seg(CORNER_GAP, W, CORNER_GAP - 16, W + 16), seg(0, W - CORNER_GAP, -16, W - CORNER_GAP + 16),
  seg(L - CORNER_GAP, W, L - CORNER_GAP + 16, W + 16), seg(L, W - CORNER_GAP, L + 16, W - CORNER_GAP + 16),
  seg(L / 2 - SIDE_GAP, 0, L / 2 - SIDE_GAP + 5, -18), seg(L / 2 + SIDE_GAP, 0, L / 2 + SIDE_GAP - 5, -18),
  seg(L / 2 - SIDE_GAP, W, L / 2 - SIDE_GAP + 5, W + 18), seg(L / 2 + SIDE_GAP, W, L / 2 + SIDE_GAP - 5, W + 18),
];
const groupOf = (n) => (n === 0 ? 'cue' : n === 8 ? 'eight' : n < 8 ? 'solids' : 'stripes');
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class PoolGame {
  constructor(root, { sound, onClose, opponentName = 'Foster' } = {}) {
    this.root = root;
    this.canvas = root.querySelector('canvas');
    this.g = this.canvas.getContext('2d');
    this.sound = sound;
    this.onClose = onClose;
    this.opponentName = opponentName;
    this.isOpen = false;
    this.twoPlayer = false;
    root.querySelector('.pool-close').addEventListener('click', () => this.close());
    root.querySelector('.pool-new').addEventListener('click', () => this.newGame());
    this.modeBtn = root.querySelector('.pool-mode');
    this.modeBtn.addEventListener('click', () => { this.twoPlayer = !this.twoPlayer; this.newGame(); });
    const c = this.canvas;
    c.addEventListener('pointerdown', (e) => this.pointer(e, 'down'));
    c.addEventListener('pointermove', (e) => this.pointer(e, 'move'));
    c.addEventListener('pointerup', (e) => this.pointer(e, 'up'));
    c.addEventListener('pointercancel', (e) => this.pointer(e, 'up'));
    c.addEventListener('wheel', (e) => { if (this.canAim()) { e.preventDefault(); this.aim += Math.sign(e.deltaY) * 0.004; } }, { passive: false });
    this.loop = this.loop.bind(this);
    this.keysHeld = {};
  }

  // ── Lifecycle ──────────────────────────────────────────────
  open() {
    this.isOpen = true;
    this.root.hidden = false;
    if (!this.balls) this.newGame();
    this.last = performance.now();
    requestAnimationFrame(this.loop);
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    this.onClose?.();
  }

  newGame() {
    this.modeBtn.textContent = this.twoPlayer ? `Play ${this.opponentName}` : '2 players';
    this.players = [
      { name: this.twoPlayer ? 'Player 1' : 'You', group: null, human: true },
      { name: this.twoPlayer ? 'Player 2' : this.opponentName, group: null, human: this.twoPlayer },
    ];
    this.turn = 0;
    this.rack();
    this.isBreak = true;
    this.state = 'aim';
    this.winner = null;
    this.aim = 0;            // pointing right, at the rack
    this.power = 0;
    this.spin = { x: 0, y: 0 };
    this.calledPocket = null;
    this.toast(this.says(this.players[0], 'You break', 'breaks'));
  }

  rack() {
    const fx = L * 0.74, fy = W / 2;
    // Standard rack: 1 at the apex, 8 in the middle, a solid and a stripe in the back corners
    const others = [2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15].sort(() => Math.random() - 0.5);
    const slots = [];
    for (let i = 0; i < 5; i++) for (let k = 0; k <= i; k++) slots.push([fx + i * (2 * R * 0.87 + 0.4), fy + (k - i / 2) * (2 * R + 0.4)]);
    const nums = new Array(15);
    nums[0] = 1; nums[4] = 8;
    const solidCorner = others.find((n) => n < 8), stripeCorner = others.find((n) => n > 8);
    nums[10] = solidCorner; nums[14] = stripeCorner;
    const rest = others.filter((n) => n !== solidCorner && n !== stripeCorner);
    for (let i = 0; i < 15; i++) if (nums[i] === undefined) nums[i] = rest.shift();
    this.balls = [{ n: 0, x: L * 0.25, y: W / 2 }, ...slots.map(([x, y], i) => ({ n: nums[i], x, y }))]
      .map((b) => ({ ...b, vx: 0, vy: 0, pocketed: false, sink: 0, phase: Math.random() * 6, dir: Math.random() * 6 }));
  }

  get cue() { return this.balls[0]; }
  get player() { return this.players[this.turn]; }
  canAim() { return this.isOpen && this.state === 'aim' && this.player.human && !this.winner; }

  // Legal target balls for the player to hit first
  targets(p = this.player) {
    const live = this.balls.filter((b) => !b.pocketed && b.n !== 0);
    if (!p.group) return live.filter((b) => b.n !== 8);
    const mine = live.filter((b) => groupOf(b.n) === p.group);
    return mine.length ? mine : live.filter((b) => b.n === 8);
  }
  onEight(p = this.player) { return !!p.group && !this.balls.some((b) => !b.pocketed && groupOf(b.n) === p.group); }

  // "You shoot again" vs "Foster shoots again"
  says(p, you, other) { return p.name === 'You' ? you : `${p.name} ${other}`; }
  turnText(p) { return p.name === 'You' ? 'Your turn' : `${p.name}'s turn`; }

  toast(text, ms = 2200) {
    this.message = text;
    this.messageUntil = performance.now() + ms;
  }

  // ── Input ──────────────────────────────────────────────────
  key(e, down) {
    if (down && (e.code === 'KeyQ' || e.code === 'Escape')) { this.close(); return true; }
    if (!this.canAim()) return true;
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { if (down) this.aim -= e.shiftKey ? 0.002 : 0.015; }
    else if (e.code === 'ArrowRight' || e.code === 'KeyD') { if (down) this.aim += e.shiftKey ? 0.002 : 0.015; }
    else if (e.code === 'Space') {
      e.preventDefault();
      if (down && !this.keysHeld.Space) { this.keysHeld.Space = true; this.charging = true; this.power = 0; }
      if (!down) { this.keysHeld.Space = false; this.charging = false; this.shoot(); }
    }
    return true;
  }

  // Map a pointer to table coordinates (handles the portrait rotation)
  toTable(e) {
    const r = this.canvas.getBoundingClientRect();
    const p = this.view.inverse().transformPoint(new DOMPoint(e.clientX - r.left, e.clientY - r.top));
    return { x: p.x, y: p.y, sx: e.clientX - r.left, sy: e.clientY - r.top };
  }

  pointer(e, kind) {
    if (!this.view) return;
    const p = this.toTable(e);
    const ui = this.ui;
    if (kind === 'down') {
      this.canvas.setPointerCapture(e.pointerId);
      if (this.winner) { this.newGame(); return; }
      const bar = ui.bar;
      if (p.sx >= bar.x - 14 && p.sx <= bar.x + bar.w + 14 && p.sy >= bar.y && p.sy <= bar.y + bar.h && this.canAim()) {
        this.drag = { type: 'power', y0: p.sy };
        return;
      }
      if (Math.hypot(p.sx - ui.spin.x, p.sy - ui.spin.y) < ui.spin.r + 6 && this.canAim()) {
        this.drag = { type: 'spin' };
        this.setSpin(p);
        return;
      }
      if (this.state === 'place' && this.player.human) { this.drag = { type: 'place' }; this.placeCue(p); return; }
      if (this.canAim() && this.onEight() && !this.isBreak) {
        const pk = POCKETS.findIndex((q) => Math.hypot(p.x - q.x, p.y - q.y) < 40);
        if (pk >= 0) { this.calledPocket = pk; this.toast('Pocket called'); return; }
      }
      if (this.canAim()) { this.drag = { type: 'aim' }; this.aimAt(p); }
    } else if (kind === 'move' && this.drag) {
      if (this.drag.type === 'power') this.power = clamp((p.sy - this.drag.y0) / ui.bar.h, 0, 1);
      else if (this.drag.type === 'spin') this.setSpin(p);
      else if (this.drag.type === 'place') this.placeCue(p);
      else if (this.drag.type === 'aim') this.aimAt(p);
    } else if (kind === 'up' && this.drag) {
      if (this.drag.type === 'power') this.shoot();
      if (this.drag.type === 'place' && this.validSpot(this.cue.x, this.cue.y)) { this.state = 'aim'; this.toast('Take your shot'); }
      this.drag = null;
    }
  }
  aimAt(p) { this.aim = Math.atan2(p.y - this.cue.y, p.x - this.cue.x); }
  setSpin(p) {
    const s = this.ui.spin;
    let x = (p.sx - s.x) / s.r, y = (p.sy - s.y) / s.r;
    const d = Math.hypot(x, y);
    if (d > 0.8) { x *= 0.8 / d; y *= 0.8 / d; }
    this.spin = { x, y: -y };
  }
  validSpot(x, y) {
    if (x < R || x > L - R || y < R || y > W - R) return false;
    return !this.balls.some((b) => b.n !== 0 && !b.pocketed && Math.hypot(b.x - x, b.y - y) < 2 * R + 1);
  }
  placeCue(p) {
    const x = clamp(p.x, R, L - R), y = clamp(p.y, R, W - R);
    if (this.validSpot(x, y)) { this.cue.x = x; this.cue.y = y; }
  }

  // ── Shooting ───────────────────────────────────────────────
  shoot(power = this.power) {
    if (this.state !== 'aim' || power < 0.03 || this.winner) { this.power = 0; return; }
    if (this.onEight() && !this.isBreak && this.calledPocket === null) {
      this.calledPocket = this.nearestPocketTo8();
      this.toast('Pocket auto-called for the 8');
    }
    const speed = MAX_SPEED * (0.12 + 0.88 * power ** 1.3);
    this.cue.vx = Math.cos(this.aim) * speed;
    this.cue.vy = Math.sin(this.aim) * speed;
    this.shot = { firstHit: null, pocketed: [], scratch: false, spin: { ...this.spin }, dir: this.aim, cushionAfter: false, spun: false, sideUsed: false };
    this.sound?.('cue', power);
    this.power = 0;
    this.state = 'moving';
  }
  nearestPocketTo8() {
    const e = this.balls.find((b) => b.n === 8);
    let best = 0, bd = Infinity;
    POCKETS.forEach((p, i) => {
      const d = Math.hypot(p.x - e.x, p.y - e.y) - 200 * Math.cos(Math.atan2(p.y - e.y, p.x - e.x) - this.aim);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  // ── Physics ────────────────────────────────────────────────
  step(dt) {
    const live = this.balls.filter((b) => !b.pocketed);
    for (const b of live) {
      const sp = Math.hypot(b.vx, b.vy);
      if (sp === 0) continue;
      const ns = Math.max(0, sp - DECEL * dt);
      if (ns < STOP) { b.vx = b.vy = 0; continue; }
      b.vx *= ns / sp; b.vy *= ns / sp;
      b.x += b.vx * dt; b.y += b.vy * dt;
      b.phase += (ns * dt) / R;
      b.dir = Math.atan2(b.vy, b.vx);
      for (const c of CUSHIONS) this.cushion(b, c);
      for (const [i, p] of POCKETS.entries()) {
        if (Math.hypot(b.x - p.x, b.y - p.y) < p.r) { this.pocket(b, i); break; }
      }
    }
    for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
      const a = live[i], c = live[j];
      if (a.pocketed || c.pocketed) continue;
      const dx = c.x - a.x, dy = c.y - a.y, d = Math.hypot(dx, dy);
      if (d >= 2 * R || d === 0) continue;
      const nx = dx / d, ny = dy / d, overlap = (2 * R - d) / 2;
      a.x -= nx * overlap; a.y -= ny * overlap; c.x += nx * overlap; c.y += ny * overlap;
      const rel = (a.vx - c.vx) * nx + (a.vy - c.vy) * ny;
      if (rel <= 0) continue;
      const imp = rel * 0.97;
      a.vx -= imp * nx; a.vy -= imp * ny; c.vx += imp * nx; c.vy += imp * ny;
      this.sound?.('clack', Math.min(1, rel / 900));
      const cueBall = a.n === 0 ? a : c.n === 0 ? c : null;
      if (cueBall && this.shot) {
        if (this.shot.firstHit === null) this.shot.firstHit = (a.n === 0 ? c : a).n;
        // Follow / draw from the spin, applied on the first contact
        if (!this.shot.spun) {
          this.shot.spun = true;
          const s = this.shot.spin.y * rel * 0.55;
          cueBall.vx += Math.cos(this.shot.dir) * s;
          cueBall.vy += Math.sin(this.shot.dir) * s;
        }
      }
    }
  }

  cushion(b, c) {
    const abx = c.b.x - c.a.x, aby = c.b.y - c.a.y;
    const t = clamp(((b.x - c.a.x) * abx + (b.y - c.a.y) * aby) / (abx * abx + aby * aby), 0, 1);
    const px = c.a.x + abx * t, py = c.a.y + aby * t;
    const dx = b.x - px, dy = b.y - py, d = Math.hypot(dx, dy);
    if (d >= R || d === 0) return;
    const nx = dx / d, ny = dy / d;
    b.x = px + nx * R; b.y = py + ny * R;
    const vn = b.vx * nx + b.vy * ny;
    if (vn >= 0) return;
    const tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty;
    let newVt = vt * 0.96;
    if (b.n === 0 && this.shot && !this.shot.sideUsed) {   // side spin bends the rebound
      this.shot.sideUsed = true;
      newVt += this.shot.spin.x * Math.abs(vn) * 0.6;
    }
    b.vx = -vn * 0.76 * nx + newVt * tx;
    b.vy = -vn * 0.76 * ny + newVt * ty;
    if (this.shot && this.shot.firstHit !== null) this.shot.cushionAfter = true;
    this.sound?.('cushion', Math.min(1, -vn / 1000));
  }

  pocket(b, i) {
    b.pocketed = true;
    b.sink = 1;
    b.pocketIndex = i;
    b.vx = b.vy = 0;
    this.sound?.('pocket');
    if (this.shot) {
      if (b.n === 0) this.shot.scratch = true;
      else this.shot.pocketed.push(b);
    }
  }

  // ── Rules: decide what happens after the balls stop ────────
  resolve() {
    const s = this.shot, p = this.player, opp = this.players[1 - this.turn];
    const potted = s.pocketed;
    const eight = potted.find((b) => b.n === 8);
    const wasOnEight = this.onEightBefore;
    let foul = s.scratch || s.firstHit === null;
    if (!foul && !this.isBreak) {
      if (!p.group) foul = s.firstHit === 8;
      else foul = wasOnEight ? s.firstHit !== 8 : groupOf(s.firstHit) !== p.group;
    }
    if (!foul && !this.isBreak && potted.length === 0 && !s.cushionAfter) foul = true;   // no rail after contact

    if (eight) {
      if (this.isBreak) {
        // 8 on the break: re-spot it, no harm done
        Object.assign(eight, { pocketed: false, sink: 0, x: L * 0.74, y: W / 2 });
        this.nudgeFree(eight);
      } else {
        const win = wasOnEight && !foul && eight.pocketIndex === this.calledPocket;
        this.winner = win ? p : opp;
        this.toast(win ? this.says(p, 'You win! 🎱', 'wins!') : `${this.says(p, `You ${s.scratch ? 'scratched on' : 'sank'}`, s.scratch ? 'scratched on' : 'sank')} the 8 early. ${this.says(opp, 'You win!', 'wins!')}`, 99999);
        this.sound?.(win ? 'win' : 'lose');
        this.state = 'over';
        return;
      }
    }

    // Assign solids/stripes on the first legal pot after the break
    if (!p.group && !foul && !this.isBreak) {
      const first = potted.find((b) => b.n !== 8);
      if (first) {
        p.group = groupOf(first.n);
        opp.group = p.group === 'solids' ? 'stripes' : 'solids';
        this.toast(this.says(p, `You're ${p.group}`, `is ${p.group}`));
      }
    }
    const mine = potted.some((b) => b.n !== 8 && (this.isBreak || !p.group || groupOf(b.n) === p.group));
    this.isBreak = false;
    this.calledPocket = null;
    this.spin = { x: 0, y: 0 };

    if (foul) {
      this.turn = 1 - this.turn;
      if (s.scratch) { this.cue.pocketed = false; this.cue.sink = 0; this.cue.x = L * 0.25; this.cue.y = W / 2; this.nudgeFree(this.cue); }
      this.state = 'place';
      this.toast(`${s.scratch ? 'Scratch' : 'Foul'}! ${this.says(this.player, 'You have', 'has')} ball in hand`);
    } else if (mine) {
      this.state = 'aim';
      this.toast(this.says(p, 'You shoot again', 'shoots again'), 1400);
    } else {
      this.turn = 1 - this.turn;
      this.state = 'aim';
      this.toast(this.turnText(this.player), 1400);
    }
    if (this.onEight()) this.toast(this.player.human ? `${this.says(this.player, "You're", 'is')} on the 8. Tap a pocket to call it` : `${this.player.name} is on the 8`, 2600);
    if (!this.player.human) this.cpuTurn();
  }
  nudgeFree(b) {
    for (let k = 0; k < 200 && !this.validSpotFor(b); k++) b.x -= 3;
  }
  validSpotFor(b) {
    return !this.balls.some((o) => o !== b && !o.pocketed && Math.hypot(o.x - b.x, o.y - b.y) < 2 * R + 1);
  }

  // ── Foster plays: pick the best pot he can see ─────────────
  cpuTurn() {
    if (this.winner) return;
    setTimeout(() => {
      if (!this.isOpen || this.player.human || this.winner) return;
      if (this.state === 'place') this.cpuPlace();
      const plan = this.planShot() || this.safetyShot();
      this.calledPocket = plan.pocket ?? null;
      this.spin = { x: 0, y: plan.draw ?? 0 };
      // Swing the aim over to the chosen line, then pull back and shoot
      const from = this.aim, to = from + Math.atan2(Math.sin(plan.angle - from), Math.cos(plan.angle - from));
      const t0 = performance.now();
      const swing = () => {
        const u = Math.min(1, (performance.now() - t0) / 700);
        this.aim = from + (to - from) * (1 - (1 - u) ** 3);
        if (u < 1) return requestAnimationFrame(swing);
        let pw = 0;
        const pull = () => {
          pw = Math.min(plan.power, pw + 0.04);
          this.power = pw;
          if (pw < plan.power) return requestAnimationFrame(pull);
          setTimeout(() => this.shoot(plan.power), 180);
        };
        pull();
      };
      swing();
    }, 900);
  }
  pathClear(x1, y1, x2, y2, skip) {
    const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
    return !this.balls.some((b) => {
      if (b.pocketed || skip.includes(b)) return false;
      const t = clamp(((b.x - x1) * dx + (b.y - y1) * dy) / (len * len), 0, 1);
      return Math.hypot(b.x - (x1 + dx * t), b.y - (y1 + dy * t)) < 2 * R - 0.5;
    });
  }
  planShot(cue = this.cue) {
    let best = null;
    const onEight = this.onEight();
    for (const t of this.targets()) {
      POCKETS.forEach((p, pi) => {
        const tx = p.x - t.x, ty = p.y - t.y, td = Math.hypot(tx, ty);
        const gx = t.x - (tx / td) * 2 * R, gy = t.y - (ty / td) * 2 * R;
        const cx = gx - cue.x, cy = gy - cue.y, cd = Math.hypot(cx, cy);
        const cut = (cx * tx + cy * ty) / (cd * td);
        if (cut < 0.25) return;
        if (!this.pathClear(cue.x, cue.y, gx, gy, [cue, t]) || !this.pathClear(t.x, t.y, p.x, p.y, [cue, t])) return;
        const score = cut ** 2 / (cd + td * 1.3) * (p.r > 25 ? 1.1 : 0.9);
        if (!best || score > best.score) {
          best = { score, angle: Math.atan2(cy, cx), power: clamp((cd + td * 1.4) / 1500 + 0.18, 0.25, 0.9), pocket: onEight ? pi : null, draw: cut > 0.95 ? -0.3 : 0 };
        }
      });
    }
    if (best) best.angle += (Math.random() - 0.5) * 0.02;   // he's a good boy, not a robot
    return best;
  }
  safetyShot() {
    const t = this.targets().sort((a, b) => Math.hypot(a.x - this.cue.x, a.y - this.cue.y) - Math.hypot(b.x - this.cue.x, b.y - this.cue.y))[0];
    return { angle: Math.atan2(t.y - this.cue.y, t.x - this.cue.x), power: 0.45, pocket: this.onEight() ? this.nearestPocketTo8() : null };
  }
  cpuPlace() {
    let bestPos = null, bestScore = -1;
    for (let k = 0; k < 80; k++) {
      const x = R + Math.random() * (L - 2 * R), y = R + Math.random() * (W - 2 * R);
      if (!this.validSpot(x, y)) continue;
      const plan = this.planShot({ x, y });
      const sc = plan ? plan.score : 0;
      if (sc > bestScore) { bestScore = sc; bestPos = { x, y }; }
    }
    if (bestPos) { this.cue.x = bestPos.x; this.cue.y = bestPos.y; }
    this.state = 'aim';
  }

  // ── Loop ───────────────────────────────────────────────────
  loop(now) {
    if (!this.isOpen) return;
    const dt = Math.min(0.033, (now - this.last) / 1000);
    this.last = now;
    if (this.charging) this.power = Math.min(1, this.power + dt * 0.8);
    if (this.state === 'moving') {
      if (!this.onEightBeforeSet) { this.onEightBefore = this.onEight(); this.onEightBeforeSet = true; }
      for (let s = 0; s < 12; s++) this.step(dt / 12);
      if (this.balls.every((b) => b.pocketed || (b.vx === 0 && b.vy === 0))) { this.onEightBeforeSet = false; this.resolve(); }
    }
    for (const b of this.balls) if (b.sink > 0) b.sink = Math.max(0, b.sink - dt * 3);
    this.draw();
    requestAnimationFrame(this.loop);
  }

  // ── Drawing ────────────────────────────────────────────────
  layout() {
    const c = this.canvas, dpr = Math.min(2, devicePixelRatio || 1);
    const w = c.clientWidth, h = c.clientHeight;
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    const portrait = h > w * 1.1;
    const top = 96, left = 70, right = 20, bottom = 16;
    const aw = w - left - right, ah = h - top - bottom;
    const tw = (portrait ? W : L) + FRAME * 2, th = (portrait ? L : W) + FRAME * 2;
    const scale = Math.min(aw / tw, ah / th);
    const ox = left + (aw - tw * scale) / 2 + FRAME * scale, oy = top + (ah - th * scale) / 2 + FRAME * scale;
    let m = new DOMMatrix().translate(ox, oy).scale(scale);
    if (portrait) m = m.translate(W, 0).rotate(90);
    this.view = m;
    this.scale = scale;
    this.ui = {
      bar: { x: 24, y: top + 20, w: 22, h: Math.min(260, ah - 120) },
      spin: { x: 35, y: top + Math.min(260, ah - 120) + 80, r: 24 },
      dpr, w, h, top,
    };
  }

  draw() {
    this.layout();
    const { g, ui } = this;
    g.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
    g.fillStyle = '#0d0b0a';
    g.fillRect(0, 0, ui.w, ui.h);
    g.save();
    const m = this.view;
    g.setTransform(new DOMMatrix().scale(ui.dpr).multiply(m));
    this.drawTable();
    this.drawGuide();
    for (const b of this.balls) if (!b.pocketed || b.sink > 0) this.drawBall(b);
    this.drawCue();
    g.restore();
    g.setTransform(ui.dpr, 0, 0, ui.dpr, 0, 0);
    this.drawHud();
  }

  drawTable() {
    const g = this.g;
    // Wooden frame
    const wood = g.createLinearGradient(0, -FRAME, 0, W + FRAME);
    wood.addColorStop(0, '#6a4128'); wood.addColorStop(0.5, '#3a2016'); wood.addColorStop(1, '#5a3420');
    g.fillStyle = wood;
    g.beginPath(); g.roundRect(-FRAME, -FRAME, L + FRAME * 2, W + FRAME * 2, 26); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.08)'; g.lineWidth = 2;
    g.beginPath(); g.roundRect(-FRAME + 4, -FRAME + 4, L + FRAME * 2 - 8, W + FRAME * 2 - 8, 22); g.stroke();
    // Diamonds
    g.fillStyle = '#e8dcc0';
    for (let k = 1; k < 8; k++) if (k !== 4) for (const y of [-FRAME / 2, W + FRAME / 2]) { g.beginPath(); g.arc((L / 8) * k, y, 3.5, 0, Math.PI * 2); g.fill(); }
    for (let k = 1; k < 4; k++) for (const x of [-FRAME / 2, L + FRAME / 2]) { g.beginPath(); g.arc(x, (W / 4) * k, 3.5, 0, Math.PI * 2); g.fill(); }
    // Cushions (slightly darker felt) and the bed
    g.fillStyle = '#145650';
    g.fillRect(-14, -14, L + 28, W + 28);
    const felt = g.createRadialGradient(L / 2, W / 2, 50, L / 2, W / 2, L * 0.65);
    felt.addColorStop(0, '#24857e'); felt.addColorStop(1, '#17635d');
    g.fillStyle = felt;
    g.fillRect(0, 0, L, W);
    // Head string and foot spot
    g.strokeStyle = 'rgba(255,255,255,0.12)'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(L * 0.25, 0); g.lineTo(L * 0.25, W); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.arc(L * 0.74, W / 2, 3, 0, Math.PI * 2); g.fill();
    // Pockets
    for (const [i, p] of POCKETS.entries()) {
      g.fillStyle = '#050505';
      g.beginPath(); g.arc(p.x, p.y, p.r - 2, 0, Math.PI * 2); g.fill();
      g.strokeStyle = this.calledPocket === i ? '#ffd35a' : '#2a1a10'; g.lineWidth = this.calledPocket === i ? 5 : 4;
      g.stroke();
      if (this.canAim() && this.onEight() && !this.isBreak && this.calledPocket === null && Math.floor(performance.now() / 400) % 2) {
        g.strokeStyle = 'rgba(255,211,90,0.6)'; g.lineWidth = 3; g.stroke();
      }
    }
  }

  // Aim guide: line to the ghost ball, object-ball path and cue deflection
  drawGuide() {
    if (!this.canAim()) return;
    const g = this.g, c = this.cue;
    const dx = Math.cos(this.aim), dy = Math.sin(this.aim);
    let tHit = Infinity, hitBall = null;
    for (const b of this.balls) {
      if (b === c || b.pocketed) continue;
      const fx = c.x - b.x, fy = c.y - b.y;
      const bq = fx * dx + fy * dy, cq = fx * fx + fy * fy - 4 * R * R;
      const disc = bq * bq - cq;
      if (disc < 0) continue;
      const t = -bq - Math.sqrt(disc);
      if (t > 0 && t < tHit) { tHit = t; hitBall = b; }
    }
    // Cushion hit (inner box shrunk by the ball radius)
    const walls = [(dx > 0 ? (L - R - c.x) / dx : dx < 0 ? (R - c.x) / dx : Infinity), (dy > 0 ? (W - R - c.y) / dy : dy < 0 ? (R - c.y) / dy : Infinity)];
    const tWall = Math.min(...walls);
    const t = Math.min(tHit, tWall);
    const gx = c.x + dx * t, gy = c.y + dy * t;
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 2; g.setLineDash([]);
    g.beginPath(); g.moveTo(c.x, c.y); g.lineTo(gx, gy); g.stroke();
    g.beginPath(); g.arc(gx, gy, R, 0, Math.PI * 2); g.stroke();
    if (hitBall && tHit <= tWall) {
      const nx = (hitBall.x - gx) / (2 * R), ny = (hitBall.y - gy) / (2 * R);
      const legal = this.targets().includes(hitBall);
      g.strokeStyle = legal ? 'rgba(255,255,255,0.85)' : 'rgba(230,57,70,0.9)';
      g.beginPath(); g.moveTo(hitBall.x, hitBall.y); g.lineTo(hitBall.x + nx * 90, hitBall.y + ny * 90); g.stroke();
      // Cue ball deflects along the tangent
      const dot = dx * nx + dy * ny;
      let tx = dx - dot * nx, ty = dy - dot * ny;
      const tl = Math.hypot(tx, ty);
      if (tl > 0.01) {
        tx /= tl; ty /= tl;
        g.strokeStyle = 'rgba(255,255,255,0.4)';
        g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + tx * 50 * tl, gy + ty * 50 * tl); g.stroke();
      }
      if (!legal) { g.strokeStyle = 'rgba(230,57,70,0.9)'; g.lineWidth = 3; g.beginPath(); g.arc(gx, gy, R, 0, Math.PI * 2); g.stroke(); }
    }
  }

  drawCue() {
    if (this.state !== 'aim' || this.winner) return;
    const g = this.g, c = this.cue;
    const back = 18 + this.power * 90;
    g.save();
    g.translate(c.x, c.y);
    g.rotate(this.aim + Math.PI);
    const len = 560;
    const grad = g.createLinearGradient(back, 0, back + len, 0);
    grad.addColorStop(0, '#f2efe8'); grad.addColorStop(0.03, '#f2efe8'); grad.addColorStop(0.035, '#2a6fb0');
    grad.addColorStop(0.05, '#d8b27a'); grad.addColorStop(0.6, '#b8864a'); grad.addColorStop(0.62, '#141414'); grad.addColorStop(1, '#3a2016');
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.moveTo(back + 6, 5); g.lineTo(back + len + 6, 9); g.lineTo(back + len + 6, 19); g.lineTo(back + 6, 11); g.fill();
    g.fillStyle = grad;
    g.beginPath(); g.moveTo(back, -3); g.lineTo(back + len, -7); g.lineTo(back + len, 7); g.lineTo(back, 3); g.closePath(); g.fill();
    g.restore();
  }

  drawBall(b, x = b.x, y = b.y, r = R) {
    const g = this.g;
    const s = b.sink > 0 ? b.sink : 1;
    r *= s;
    g.save();
    g.translate(x, y);
    g.fillStyle = 'rgba(0,0,0,0.35)';
    g.beginPath(); g.ellipse(2.5, 3.5, r, r * 0.9, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.clip();
    const stripe = b.n > 8, col = BALL_COLORS[stripe ? b.n - 8 : b.n];
    g.fillStyle = stripe || b.n === 0 ? BALL_COLORS[0] : col;
    g.fillRect(-r, -r, r * 2, r * 2);
    // Fake rolling: the stripe band and number spot slide across the face as it rolls
    const ph = b.phase, dir = b.dir;
    g.rotate(dir);
    if (stripe) {
      const off = Math.sin(ph) * r * 0.55;
      g.fillStyle = col;
      g.fillRect(-r * 1.2, -r * 0.55 + off * 0.2, r * 2.4, r * 1.1);
    }
    if (b.n > 0) {
      const f = Math.cos(ph);
      if (f > -0.2) {
        const ox = Math.sin(ph) * r * 0.55;
        g.fillStyle = BALL_COLORS[0];
        g.beginPath(); g.ellipse(ox, 0, r * 0.48 * Math.max(0.3, f), r * 0.48, 0, 0, Math.PI * 2); g.fill();
        if (f > 0.35) {
          g.rotate(-dir);
          g.fillStyle = '#111';
          g.font = `bold ${r * 0.62}px sans-serif`;
          g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText(String(b.n), ox * Math.cos(dir), ox * Math.sin(dir) + 0.5);
          g.rotate(dir);
        }
      }
    }
    g.rotate(-dir);
    const shade = g.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r * 1.05);
    shade.addColorStop(0, 'rgba(255,255,255,0.55)'); shade.addColorStop(0.35, 'rgba(255,255,255,0)'); shade.addColorStop(1, 'rgba(0,0,0,0.45)');
    g.fillStyle = shade;
    g.fillRect(-r, -r, r * 2, r * 2);
    g.restore();
  }

  drawHud() {
    const { g, ui } = this;
    // Player chips with their groups
    const chip = (p, i) => {
      const x = i === 0 ? 70 : ui.w - 20, align = i === 0 ? 'left' : 'right';
      const active = this.turn === i && !this.winner;
      g.font = '600 15px Inter, sans-serif'; g.textAlign = align; g.textBaseline = 'middle';
      g.fillStyle = active ? '#ffd35a' : 'rgba(241,232,214,0.7)';
      g.fillText(`${active ? '● ' : ''}${p.name}${!p.human ? ' 🐾' : ''}`, x, 20);
      const group = p.group ? this.balls.filter((b) => groupOf(b.n) === p.group) : [];
      g.font = '12px Inter, sans-serif'; g.fillStyle = 'rgba(241,232,214,0.5)';
      if (!group.length) { g.fillText(p.group ? '' : 'open table', x, 42); return; }
      group.sort((a, b) => a.n - b.n).forEach((b, k) => {
        const bx = i === 0 ? x + 9 + k * 21 : x - 9 - (group.length - 1 - k) * 21;
        g.globalAlpha = b.pocketed ? 0.22 : 1;
        this.drawBall({ ...b, phase: 0, dir: 0, sink: 0 }, bx, 42, 8.5);
        g.globalAlpha = 1;
      });
    };
    this.players.forEach(chip);
    // Message
    if (performance.now() < this.messageUntil) {
      g.font = '600 15px Inter, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const tw = g.measureText(this.message).width + 28;
      g.fillStyle = 'rgba(20,12,10,0.85)';
      g.beginPath(); g.roundRect(ui.w / 2 - tw / 2, 12, tw, 30, 15); g.fill();
      g.fillStyle = '#f1e8d6'; g.fillText(this.message, ui.w / 2, 27);
    }
    // Power bar
    const { bar, spin } = ui;
    g.fillStyle = 'rgba(255,255,255,0.08)';
    g.beginPath(); g.roundRect(bar.x, bar.y, bar.w, bar.h, 11); g.fill();
    const ph = bar.h * this.power;
    const pg = g.createLinearGradient(0, bar.y, 0, bar.y + bar.h);
    pg.addColorStop(0, '#7cff6b'); pg.addColorStop(0.6, '#ffd35a'); pg.addColorStop(1, '#e63946');
    g.fillStyle = pg;
    g.beginPath(); g.roundRect(bar.x, bar.y, bar.w, Math.max(0.1, ph), 11); g.fill();
    g.fillStyle = 'rgba(241,232,214,0.6)'; g.font = '11px Inter, sans-serif'; g.textAlign = 'center';
    g.fillText('POWER', bar.x + bar.w / 2, bar.y - 10);
    g.fillText('pull ↓', bar.x + bar.w / 2, bar.y + bar.h + 14);
    // Spin selector: where on the cue ball you strike
    g.fillStyle = '#f6f1e4';
    g.beginPath(); g.arc(spin.x, spin.y, spin.r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(spin.x - spin.r, spin.y); g.lineTo(spin.x + spin.r, spin.y); g.moveTo(spin.x, spin.y - spin.r); g.lineTo(spin.x, spin.y + spin.r); g.stroke();
    g.fillStyle = '#e63946';
    g.beginPath(); g.arc(spin.x + this.spin.x * spin.r, spin.y - this.spin.y * spin.r, 5, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(241,232,214,0.6)'; g.fillText('SPIN', spin.x, spin.y + spin.r + 14);
    if (this.state === 'place' && this.player.human) {
      g.font = '600 13px Inter, sans-serif'; g.fillStyle = '#ffd35a';
      g.fillText('Ball in hand: drag the cue ball where you want it', ui.w / 2, ui.h - 10);
    } else if (this.winner) {
      g.font = '600 13px Inter, sans-serif'; g.fillStyle = '#ffd35a';
      g.fillText('Click the table to play again', ui.w / 2, ui.h - 10);
    }
  }
}
