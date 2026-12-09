// A tiny synthesiser + step sequencer for the jukebox. Every built-in track is
// original music generated live with the Web Audio API, so no files are needed.
// Tracks with a `src` play that audio file instead.

const freq = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const hit = (pattern, step) => pattern[step % pattern.length] === 'x';

function mulberry32(a) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A two-bar melodic motif as chord-tone indices, so it fits whatever chord is playing.
function motif(seed, rhythm) {
  const rand = mulberry32(seed);
  let deg = 4;
  const notes = [];
  for (let i = 0; i < 32; i++) {
    if (!hit(rhythm, i)) { notes.push(null); continue; }
    deg = Math.max(2, Math.min(8, deg + [-2, -1, -1, 1, 1, 2, 0][Math.floor(rand() * 7)]));
    notes.push(deg);
  }
  const answer = notes.map((n, i) => (n !== null && i >= 24 ? Math.max(2, Math.min(8, n + (rand() < 0.5 ? -1 : 1))) : n));
  return [...notes, ...answer];   // 4 bars: call + answer
}
const chordTone = (chord, idx) => chord[idx % chord.length] + 12 * Math.floor(idx / chord.length);

// ── The songs ────────────────────────────────────────────────
// Each song: bpm, swing (0–0.33), chords (one per bar), and play(s, step, time).
const SONGS = {
  surf: {
    bpm: 152, swing: 0, chords: [[52, 55, 59], [48, 52, 55], [50, 54, 57], [52, 55, 59]],
    lead: motif(11, 'x..x..x.x.x.x...x..x..x.xx..x...'),
    play(s, step, t, chord) {
      const bar16 = step % 16;
      if (hit('x.......x.x.....', step)) s.kick(t);
      if (hit('....x.......x...', step)) s.snare(t, 0.8);
      if (step % 64 >= 60) s.snare(t, 0.5);   // surf drum fill
      if (step % 2 === 0) s.hat(t, 0.25);
      if (step % 2 === 0) s.tone(t, chord[0] - 12 + (bar16 % 8 === 4 ? 7 : 0), 0.12, { type: 'sawtooth', vol: 0.22, cutoff: 700 });
      if (hit('..x...x...x...x.', step)) chord.forEach((n) => s.tone(t, n, 0.08, { type: 'square', vol: 0.05, cutoff: 1800 }));
      const d = this.lead[step % 64];
      if (d !== null) s.tone(t, chordTone(chord, d) + 12, 0.28, { type: 'sawtooth', vol: 0.14, cutoff: 2600, tremolo: 7, wet: 0.6 });
    },
  },
  honkytonk: {
    bpm: 118, swing: 0.28, chords: [[55, 59, 62], [55, 60, 64], [54, 57, 62], [55, 59, 62]],
    lead: motif(23, 'x.....x...x.....x...x.x...x.....'),
    play(s, step, t, chord) {
      if (hit('x.......x.......', step)) s.kick(t, 0.7);
      if (hit('....x.......x...', step)) s.snare(t, 0.35);
      if (step % 4 === 0) s.hat(t, 0.12);
      if (step % 8 === 0) s.tone(t, chord[0] - 12 + (step % 16 === 8 ? -5 : 0), 0.3, { type: 'triangle', vol: 0.35 });
      if (hit('....x.......x...', step)) chord.forEach((n) => { s.tone(t, n, 0.18, { type: 'square', vol: 0.035, cutoff: 2200 }); s.tone(t, n, 0.18, { type: 'square', vol: 0.03, cutoff: 2200, detune: 14 }); });
      const d = this.lead[step % 64];
      if (d !== null) s.tone(t, chordTone(chord, d) + 12, 0.6, { type: 'sine', vol: 0.16, glide: -2, vibrato: 5, wet: 0.5 });
    },
  },
  lofi: {
    bpm: 76, swing: 0.3, chords: [[50, 53, 57, 60], [53, 55, 59, 62], [48, 52, 55, 59], [52, 55, 57, 60]],
    lead: motif(37, 'x...x.x.......x.....x...x.x.....'),
    play(s, step, t, chord) {
      if (hit('x......x..x.....', step)) s.kick(t, 0.6);
      if (hit('....x.......x...', step)) s.snare(t, 0.3);
      if (step % 2 === 0) s.hat(t, 0.08);
      if (hit('x.....x.........', step)) chord.forEach((n) => s.tone(t, n, 1.4, { type: 'sine', vol: 0.07, attack: 0.01, wet: 0.5 }));
      if (hit('x.........x.....', step)) s.tone(t, chord[0] - 24 + (step % 16 === 10 ? 7 : 0), 0.5, { type: 'sine', vol: 0.4 });
      const d = this.lead[step % 64];
      if (d !== null) s.tone(t, chordTone(chord, d) + 12, 0.5, { type: 'triangle', vol: 0.06, wet: 0.7 });
      if (Math.random() < 0.25) s.crackle(t);
    },
  },
  bossa: {
    bpm: 100, swing: 0, chords: [[53, 57, 60, 64], [53, 57, 60, 64], [53, 55, 58, 62], [52, 55, 58, 60]],
    lead: motif(41, 'x..x.x......x...x.....x..x.x....'),
    play(s, step, t, chord) {
      if (hit('x..x..x...x..x..', step)) s.rim(t);
      if (hit('x..x....x..x....', step)) s.kick(t, 0.4);
      s.hat(t, 0.05);
      if (hit('x..x.x..x..x.x..', step)) chord.forEach((n) => s.tone(t, n, 0.22, { type: 'triangle', vol: 0.045 }));
      if (hit('x.....x.x.....x.', step)) s.tone(t, chord[0] - 24 + (hit('......x.x.......', step % 16) ? 7 : 0), 0.3, { type: 'sine', vol: 0.4 });
      const d = this.lead[step % 64];
      if (d !== null) s.tone(t, chordTone(chord, d) + 12, 0.4, { type: 'sine', vol: 0.1, vibrato: 5, wet: 0.5 });
    },
  },
  spooky: {
    bpm: 96, swing: 0, chords: [[57, 60, 64], [53, 58, 62], [50, 53, 57], [52, 56, 59]],
    lead: motif(66, 'x.......x...x...x.......x.x.....'),
    play(s, step, t, chord) {
      if (hit('x.......x.......', step)) s.kick(t, 0.8);
      if (step % 4 === 0) s.tick(t, step % 8 === 0);
      if (step % 16 === 0) chord.forEach((n) => { s.tone(t, n, 2.2, { type: 'square', vol: 0.025, cutoff: 1200, attack: 0.08, tremolo: 5 }); s.tone(t, n - 12, 2.2, { type: 'sine', vol: 0.05, attack: 0.08 }); });
      if (step % 4 === 0) s.tone(t, chord[0] - 24 + (step % 8 === 4 ? 12 : 0), 0.18, { type: 'triangle', vol: 0.3 });
      const d = this.lead[step % 64];
      if (d !== null) s.tone(t, chordTone(chord, d) + 12, 0.9, { type: 'sine', vol: 0.13, glide: -5, vibrato: 6, wet: 0.7 });
    },
  },
  space: {
    bpm: 120, swing: 0, chords: [[48, 51, 55], [44, 48, 51], [46, 51, 55], [46, 50, 53]],
    lead: motif(77, 'x.....x.....x...x...x.x.....x...'),
    play(s, step, t, chord) {
      if (step % 4 === 0) s.kick(t);
      if (hit('....x.......x...', step)) s.snare(t, 0.6);
      if (hit('..x...x...x...x.', step)) s.hat(t, 0.2, true);
      s.tone(t, chordTone(chord, (step % 4) + (step % 8 >= 4 ? 3 : 0)) + 12, 0.1, { type: 'sawtooth', vol: 0.05, cutoff: 900 + 700 * Math.sin(step / 10) });
      if (step % 16 === 0) chord.forEach((n) => { s.tone(t, n, 2, { type: 'sawtooth', vol: 0.02, cutoff: 900, attack: 0.4, wet: 0.6 }); s.tone(t, n, 2, { type: 'sawtooth', vol: 0.02, cutoff: 900, attack: 0.4, detune: 10 }); });
      if (step % 2 === 0) s.tone(t, chord[0] - 12, 0.12, { type: 'sawtooth', vol: 0.12, cutoff: 500 });
      const d = this.lead[step % 64];
      if (d !== null) s.tone(t, chordTone(chord, d) + 24, 0.35, { type: 'square', vol: 0.05, cutoff: 3000, glide: 3, wet: 0.6 });
    },
  },
};

export class JukeboxAudio {
  constructor() {
    this.ctx = null;
    this.current = null;     // index of the playing track
    this.onBeat = null;      // called on every beat (for lights)
    this.onChange = null;    // called when the track changes/stops
  }

  init() {
    if (this.ctx) return;
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
    this.master = ctx.createGain();
    this.master.gain.value = 0.55;
    const comp = ctx.createDynamicsCompressor();
    const warm = ctx.createBiquadFilter();
    warm.type = 'lowpass';
    warm.frequency.value = 8000;
    this.dry = ctx.createGain();
    this.wet = ctx.createGain();
    const verb = ctx.createConvolver();
    verb.buffer = this.impulse(2.4);
    this.dry.connect(warm);
    this.wet.connect(verb).connect(warm);
    warm.connect(comp).connect(this.master).connect(ctx.destination);
    this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = this.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) ctx.suspend(); else if (this.current !== null) ctx.resume();
    });
  }

  impulse(seconds) {
    const { ctx } = this;
    const len = ctx.sampleRate * seconds;
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  play(track, index) {
    this.init();
    this.stop(false);
    this.ctx.resume();
    this.current = index;
    if (track.src) {
      this.audio = new Audio(track.src);
      this.audio.loop = true;
      this.audio.volume = 0.7;
      this.audio.play().catch(() => {});
      this.beatTimer = setInterval(() => this.onBeat?.(), 500);
    } else {
      this.song = SONGS[track.style] || SONGS.surf;
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.1;
      this.timer = setInterval(() => this.schedule(), 25);
    }
    this.onChange?.(index);
  }

  stop(notify = true) {
    clearInterval(this.timer);
    clearInterval(this.beatTimer);
    this.timer = this.beatTimer = null;
    if (this.audio) { this.audio.pause(); this.audio = null; }
    this.current = null;
    if (notify) this.onChange?.(null);
  }

  schedule() {
    const { ctx, song } = this;
    const sixteenth = 60 / song.bpm / 4;
    while (this.nextTime < ctx.currentTime + 0.12) {
      const t = this.nextTime + (this.step % 2 ? sixteenth * song.swing : 0);
      const chord = song.chords[Math.floor(this.step / 16) % song.chords.length];
      song.play(this, this.step, t, chord);
      if (this.step % 4 === 0) setTimeout(() => this.onBeat?.(), Math.max(0, (t - ctx.currentTime) * 1000));
      this.nextTime += sixteenth;
      this.step++;
    }
  }

  // ── Instruments ────────────────────────────────────────────
  env(t, vol, attack, dur, dest) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + dur);
    g.connect(dest);
    return g;
  }

  tone(t, midi, dur, { type = 'sine', vol = 0.1, attack = 0.005, cutoff = 6000, detune = 0, glide = 0, vibrato = 0, tremolo = 0, wet = 0.25 } = {}) {
    const { ctx } = this;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.detune.value = detune;
    if (glide) {
      osc.frequency.setValueAtTime(freq(midi + glide), t);
      osc.frequency.exponentialRampToValueAtTime(freq(midi), t + 0.09);
    } else {
      osc.frequency.setValueAtTime(freq(midi), t);
    }
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const out = ctx.createGain();
    out.gain.value = 1;
    out.connect(this.dry);
    const send = ctx.createGain();
    send.gain.value = wet;
    out.connect(send).connect(this.wet);
    const g = this.env(t, vol, attack, dur, out);
    osc.connect(filter).connect(g);
    if (vibrato || tremolo) {
      const lfo = ctx.createOscillator();
      lfo.frequency.value = vibrato || tremolo;
      const depth = ctx.createGain();
      depth.gain.value = vibrato ? freq(midi) * 0.012 : 0.5;
      lfo.connect(depth).connect(vibrato ? osc.frequency : out.gain);
      lfo.start(t); lfo.stop(t + attack + dur + 0.05);
    }
    osc.start(t);
    osc.stop(t + attack + dur + 0.05);
  }

  noiseHit(t, { vol, dur, type, f, q = 1 }) {
    const { ctx } = this;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = f;
    filter.Q.value = q;
    src.connect(filter).connect(this.env(t, vol, 0.002, dur, this.dry));
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.05);
  }

  kick(t, vol = 1) {
    const osc = this.ctx.createOscillator();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    osc.connect(this.env(t, 0.9 * vol, 0.002, 0.28, this.dry));
    osc.start(t); osc.stop(t + 0.35);
  }
  snare(t, vol = 1) {
    this.noiseHit(t, { vol: 0.35 * vol, dur: 0.16, type: 'bandpass', f: 1700, q: 0.7 });
    this.tone(t, 55, 0.08, { type: 'triangle', vol: 0.15 * vol, wet: 0.1 });
  }
  hat(t, vol = 0.2, open = false) { this.noiseHit(t, { vol, dur: open ? 0.2 : 0.04, type: 'highpass', f: 7500 }); }
  rim(t) { this.noiseHit(t, { vol: 0.25, dur: 0.03, type: 'bandpass', f: 2500, q: 4 }); }
  tick(t, tock) { this.noiseHit(t, { vol: 0.12, dur: 0.02, type: 'bandpass', f: tock ? 2000 : 3200, q: 8 }); }
  crackle(t) { this.noiseHit(t + Math.random() * 0.1, { vol: 0.03, dur: 0.01, type: 'highpass', f: 3000 }); }

  // Little sound effects for the pinball machines
  sfx(kind, vol = 1) {
    this.init();
    this.ctx.resume();
    const t = this.ctx.currentTime;
    // Pool sounds (throttled so a busy break doesn't turn into noise)
    if (['clack', 'cushion'].includes(kind)) {
      if (t - (this.lastClack || 0) < 0.025 || vol < 0.03) return;
      this.lastClack = t;
    }
    if (kind === 'clack') return this.noiseHit(t, { vol: 0.5 * vol, dur: 0.025, type: 'bandpass', f: 3800, q: 2.5 });
    if (kind === 'cushion') return this.noiseHit(t, { vol: 0.3 * vol, dur: 0.07, type: 'lowpass', f: 380 });
    if (kind === 'cue') { this.noiseHit(t, { vol: 0.25 + 0.35 * vol, dur: 0.035, type: 'bandpass', f: 1600, q: 1.5 }); return; }
    if (kind === 'pocket') { this.noiseHit(t, { vol: 0.35, dur: 0.12, type: 'lowpass', f: 260 }); for (let i = 1; i < 4; i++) this.noiseHit(t + 0.08 * i, { vol: 0.12 / i, dur: 0.04, type: 'bandpass', f: 900 }); return; }
    if (kind === 'win') { [72, 76, 79, 84].forEach((n, i) => this.tone(t + i * 0.12, n, 0.3, { type: 'triangle', vol: 0.08, wet: 0.4 })); return; }
    if (kind === 'lose') { [67, 63, 60].forEach((n, i) => this.tone(t + i * 0.18, n, 0.35, { type: 'triangle', vol: 0.08 })); return; }
    if (kind === 'flip') this.noiseHit(t, { vol: 0.15, dur: 0.04, type: 'bandpass', f: 900, q: 2 });
    else if (kind === 'bump') this.tone(t, 76 + Math.floor(Math.random() * 5), 0.08, { type: 'square', vol: 0.05, wet: 0.2 });
    else if (kind === 'bonus') this.ding();
    else if (kind === 'drop') this.noiseHit(t, { vol: 0.25, dur: 0.08, type: 'lowpass', f: 400 });
    else if (kind === 'spin') for (let i = 0; i < 6; i++) this.noiseHit(t + i * 0.03, { vol: 0.06, dur: 0.015, type: 'bandpass', f: 3000, q: 6 });
    else if (kind === 'ramp') [60, 64, 67, 72].forEach((n, i) => this.tone(t + i * 0.06, n + 12, 0.12, { type: 'sawtooth', vol: 0.035, cutoff: 2500 }));
    else if (kind === 'lock') [72, 67, 72, 79].forEach((n, i) => this.tone(t + i * 0.1, n, 0.15, { type: 'square', vol: 0.04 }));
    else if (kind === 'jackpot') [72, 76, 79, 84, 88, 91, 96].forEach((n, i) => this.tone(t + i * 0.06, n, 0.25, { type: 'square', vol: 0.045, wet: 0.5 }));
    else if (kind === 'drain') [64, 60, 55, 48].forEach((n, i) => this.tone(t + i * 0.12, n, 0.2, { type: 'triangle', vol: 0.08 }));
  }
  ding() {
    this.init();
    this.ctx.resume();
    const t = this.ctx.currentTime;
    [84, 88, 91, 96].forEach((n, i) => this.tone(t + i * 0.07, n, 0.25, { type: 'square', vol: 0.05, wet: 0.4 }));
  }
}
