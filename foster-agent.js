// Foster, the AI tour-guide dog. Visitors chat with him; he answers only in
// barks, growls, snarls and toy play, and walks them to whatever they ask about.
// Replies come from Claude via /api/foster (server/foster-handler.js). When that
// isn't deployed (e.g. local preview) his offline brain answers instead.
import * as THREE from 'three';
import { PLACES, GESTURE_CAPTIONS, sanitizeReply, offlineReply } from './foster-brain.js';

const TOY_ACTIONS = { fetch_ball: 'ball', tug_rope: 'rope', squeak_bone: 'bone', frisbee: 'frisbee' };

// Real bark recordings (clipped from a recording in audio/foster/), grouped by pitch.
// Growls, whines, howls and huffs are still synthesised.
const BARKS = {
  low: [3, 6, 11, 15, 16].map((n) => `bark-${String(n).padStart(2, '0')}`),
  mid: [1, 2, 5, 7, 9, 12, 14].map((n) => `bark-${String(n).padStart(2, '0')}`),
  high: [4, 8, 10, 13, 17].map((n) => `bark-${String(n).padStart(2, '0')}`),
  double: ['double-1', 'double-2', 'double-3'],
  big: ['big-1'],
};
const pickFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

// How each mood sounds: which barks, how high, how loud, how fast, how many
const BARK_STYLES = {
  excited: { pool: 'high', rate: 1.18, gain: 0.95, gap: 0.02, max: 3 },
  playful: { pool: 'high', rate: 1.14, gain: 0.9, gap: 0.03, max: 3 },
  happy: { pool: 'mid', rate: 1.08, gain: 0.85, gap: 0.05, max: 3 },
  curious: { pool: 'mid', rate: 1.0, gain: 0.6, gap: 0.1, max: 1 },
  sad: { pool: 'low', rate: 0.86, gain: 0.45, gap: 0.2, max: 1 },
  sleepy: { pool: 'low', rate: 0.8, gain: 0.35, gap: 0.2, max: 1 },
  grumpy: { pool: 'low', rate: 0.82, gain: 0.85, gap: 0.08, max: 2, snarl: true },
  protective: { pool: 'low', rate: 0.78, gain: 1, gap: 0.04, max: 3, snarl: true },
};
// Soft clipping curve that gives a snarled bark its rough edge
const SNARL_CURVE = new Float32Array(1024).map((_, i) => Math.tanh(((i / 1023) * 2 - 1) * 3.5));

export class FosterAgent {
  // places: { [id]: { stand: {x,z}, look: {x,y,z} } }; toys: { rope, bone, frisbee } (Object3Ds)
  constructor({ dog, ball, camera, scene, places, toys, audio, root, bubble, dogName = 'Foster', onOpen, onClose }) {
    Object.assign(this, { dog, ball, camera, places, toys, audio, root, bubble, dogName, onOpen, onClose });
    this.history = [];
    this.isOpen = false;
    this.busy = false;
    this.bubbleUntil = 0;
    this.log = root.querySelector('.fc-log');
    this.input = root.querySelector('.fc-input');
    this.status = root.querySelector('.fc-status');
    this.hint = document.getElementById('foster-hint');
    root.querySelector('.fc-form').addEventListener('submit', (e) => { e.preventDefault(); this.send(this.input.value); });
    root.querySelector('.fc-close').addEventListener('click', () => this.close());
    root.querySelectorAll('[data-say]').forEach((b) => b.addEventListener('click', () => this.send(b.dataset.say)));

    // A glowing ring on the floor marks where Foster is taking you
    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.32, 0.4, 48),
      new THREE.MeshBasicMaterial({ color: 0xffd35a, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    );
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.position.y = 0.015;
    scene.add(this.marker);

    dog.events = {
      onWait: () => { this.say({ vocal: 'Woof!', mood: 'excited', gesture: 'none' }); this.showHint(`🐾 ${this.dogName} is waiting for you. Catch up!`); },
      // One happy bark when he gets there or finishes a job
      onTaskDone: () => this.say({ vocal: 'Arf!', mood: 'happy', gesture: 'wag' }),
      onArrive: (cmd) => {
        this.say({ vocal: 'Arf!', mood: 'happy', gesture: 'wag' });
        this.note(`${this.dogName} brought you to ${cmd.label}.`);
        this.showHint(`🐾 Here's ${cmd.label}!`, 5000);
      },
      onDone: () => { this.marker.material.opacity = 0; },
    };
  }

  // Load and decode the bark clips once (they're tiny: ~200 KB in total)
  loadBarks() {
    if (this.barkLoad) return this.barkLoad;
    this.audio.init();
    const names = Object.values(BARKS).flat();
    this.barkLoad = Promise.all(names.map(async (name) => {
      const res = await fetch(`audio/foster/${name}.m4a`);
      return [name, await this.audio.ctx.decodeAudioData(await res.arrayBuffer())];
    })).then((pairs) => { this.barkBuffers = Object.fromEntries(pairs); })
      .catch((err) => { console.warn('Bark clips failed to load; using synthesised barks.', err); });
    return this.barkLoad;
  }

  open() {
    this.loadBarks();
    this.isOpen = true;
    this.root.hidden = false;
    this.onOpen?.();
    if (!this.log.children.length) this.note(`${this.dogName} only speaks dog. Ask him to show you around, or to play.`);
    setTimeout(() => this.input.focus({ preventScroll: true }), 0);
  }
  close() {
    if (!this.isOpen) return;
    this.isOpen = false;
    this.root.hidden = true;
    this.input.blur();
    this.onClose?.();
  }

  line(cls, text) {
    const el = document.createElement('div');
    el.className = `fc-msg ${cls}`;
    el.textContent = text;
    this.log.append(el);
    this.log.scrollTop = this.log.scrollHeight;
    return el;
  }
  note(text) { this.line('fc-note', `🐾 ${text}`); }

  async send(raw) {
    const text = String(raw || '').trim().slice(0, 300);
    if (!text || this.busy) return;
    this.input.value = '';
    this.line('fc-user', text);
    this.busy = true;
    const thinking = this.line('fc-dog fc-thinking', '…');
    this.bubbleText('…', Infinity);
    let reply, source = 'offline';
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 15000);
      const res = await fetch('/api/foster', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ message: text, history: this.history }),
        signal: ctrl.signal,
      });
      clearTimeout(timer);
      if (!res.ok && res.status !== 429) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      reply = sanitizeReply(data);
      source = data.source || 'claude';
    } catch {
      reply = offlineReply(text);   // no server (local preview) or network trouble
    }
    thinking.remove();
    this.status.textContent = source === 'claude' ? 'Powered by Claude' : 'Offline brain (deploy with an API key for the full Foster)';
    this.history.push({ role: 'user', text }, { role: 'assistant', text: `${reply.vocal} [${reply.gesture}, ${reply.action}${reply.place !== 'none' ? ` → ${reply.place}` : ''}]` });
    this.history = this.history.slice(-12);
    this.busy = false;
    this.perform(reply);
  }

  perform(reply) {
    const caption = GESTURE_CAPTIONS[reply.gesture];
    this.line(`fc-dog fc-${reply.mood}`, caption ? `${reply.vocal}  *${caption}*` : reply.vocal);
    this.say(reply);
    const { dog, ball } = this;
    if (reply.action === 'guide') {
      const place = this.places[reply.place];
      const info = PLACES.find((p) => p.id === reply.place);
      if (place) {
        dog.command({ type: 'guide', stand: place.stand, look: place.look, label: info?.label || 'there' }, ball);
        this.marker.position.set(place.look.x, 0.015, place.look.z);
        this.marker.material.opacity = 0.85;
        this.note(`Follow ${this.dogName} to ${info?.label || 'it'}.`);
        this.showHint(`🐾 Follow ${this.dogName} to ${info?.label || 'it'}`);
        setTimeout(() => this.close(), 1400);   // free the visitor to walk after him
      }
    } else if (TOY_ACTIONS[reply.action]) {
      const which = TOY_ACTIONS[reply.action];
      if (which === 'ball') { if (ball.held) ball.drop(); ball.thrown = true; }
      else if (this.toys[which]) dog.command({ type: 'toy', toy: this.toys[which] }, ball);
    } else if (reply.action === 'spin' || reply.gesture === 'spin' || reply.gesture === 'zoomies') dog.command({ type: 'spin' }, ball);
    else if (reply.action === 'sit') dog.command({ type: 'sit' }, ball);
    else if (reply.action === 'nap') dog.command({ type: 'nap' }, ball);
  }

  showHint(text, ms = 60000) {
    if (!this.hint) return;
    this.hint.textContent = text;
    this.hint.hidden = false;
    clearTimeout(this.hintTimer);
    this.hintTimer = setTimeout(() => { this.hint.hidden = true; }, ms);
  }

  // Speech bubble + synthesised voice
  say(reply) {
    const caption = GESTURE_CAPTIONS[reply.gesture];
    this.bubbleText(caption ? `${reply.vocal}\n*${caption}*` : reply.vocal, performance.now() + 4500);
    this.bubble.dataset.mood = reply.mood;
    this.voice(reply.vocal, reply.mood);
  }
  bubbleText(text, until) {
    this.bubble.textContent = text;
    this.bubbleUntil = until;
  }

  // Foster's voice: only the recorded barks (at most three), played to show how he feels
  voice(vocal, mood) {
    const a = this.audio;
    a.init();
    a.ctx.resume();
    if (!this.barkBuffers) { this.loadBarks().then(() => this.voice(vocal, mood)); return; }
    const words = vocal.split(/\s+/).filter(Boolean).slice(0, 3);
    const style = BARK_STYLES[mood] || BARK_STYLES.happy;
    const count = Math.max(1, Math.min(words.length, style.max));
    let t = a.ctx.currentTime + 0.03;
    for (let i = 0; i < count; i++) {
      const raw = words[i] || '';
      const w = raw.toLowerCase().replace(/[^a-z-]/g, '');
      const snarl = !!style.snarl;   // only grumpy/protective moods snarl; play is always happy
      let name = pickFrom(BARKS[snarl ? 'low' : style.pool]);
      if (!snarl && w.includes('-')) name = pickFrom(BARKS.double);
      else if (!snarl && /[A-Z]{3,}/.test(raw)) name = pickFrom(BARKS.big);
      const rate = (snarl ? 0.74 : style.rate) * (0.96 + Math.random() * 0.08);
      t = this.clip(this.barkBuffers[name], t, rate, style.gain, snarl) + style.gap;
    }
  }

  // Play one recorded bark; a snarl is the same bark pitched down, darker and rougher
  clip(buffer, t, rate, gain, snarl = false) {
    const { ctx, dry } = this.audio;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate;
    const g = ctx.createGain();
    g.gain.value = gain;
    let node = src;
    if (snarl) {
      const shaper = ctx.createWaveShaper();
      shaper.curve = SNARL_CURVE;
      const dark = ctx.createBiquadFilter();
      dark.type = 'lowpass';
      dark.frequency.value = 1700;
      node = node.connect(shaper).connect(dark);
    }
    node.connect(g).connect(dry);
    src.start(t);
    return t + (buffer.duration / rate) * 0.72;
  }

  // Keep the speech bubble floating over Foster's head; pulse the guide ring
  update(t) {
    const show = performance.now() < this.bubbleUntil;
    if (!show) { this.bubble.hidden = true; }
    else {
      const head = this.dog.root.position.clone().add(new THREE.Vector3(0, 0.95, 0)).project(this.camera);
      const visible = head.z < 1 && Math.abs(head.x) < 1.1 && Math.abs(head.y) < 1.1;
      this.bubble.hidden = !visible;
      if (visible) {
        const r = this.bubble.parentElement.getBoundingClientRect();
        this.bubble.style.left = `${((head.x + 1) / 2) * r.width}px`;
        this.bubble.style.top = `${((1 - head.y) / 2) * r.height}px`;
      }
    }
    if (this.marker.material.opacity > 0) this.marker.scale.setScalar(1 + Math.sin(t * 4) * 0.12);
  }
}
