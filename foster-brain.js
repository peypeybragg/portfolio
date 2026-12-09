// Foster's brain: personality, what he knows about the studio, and the rules
// that keep him speaking only dog. Shared by the server (which sends it to
// Claude) and the browser (offline fallback + safety filter).

// ── Places he can guide visitors to ──────────────────────────
// Ids are what Claude picks; the 3D positions live in gallery.js.
export const PLACES = [
  { id: 'flash_wall', label: 'the art wall', aliases: ['art', 'artwork', 'flash', 'work', 'portfolio', 'paintings', 'featured', 'gallery', 'pieces', 'frames'], about: "Peyton's framed art, salon style, under the neon name" },
  { id: 'tv', label: 'the VHS lounge', aliases: ['tv', 'video', 'reel', 'vhs', 'movie', 'television', 'lounge', 'lava'], about: 'big vintage TV playing Peyton\'s reel, VHS towers, lava lamps' },
  { id: 'photo_booth', label: 'the photo booth', aliases: ['photo booth', 'booth', 'projects', 'photos', 'strips'], about: 'analog photo booth with project photo strips on its side' },
  { id: 'apparel', label: 'the River Rat rail', aliases: ['apparel', 'clothes', 'clothing', 'shirts', 'tees', 'hoodies', 'river rat', 'merch', 'rack'], about: "Peyton's apparel line hanging under the River Rat neon" },
  { id: 'pinball', label: 'the pinball machines', aliases: ['pinball', 'arcade', 'games', 'haunted hollow', 'star duel'], about: 'two playable pinball machines' },
  { id: 'jukebox', label: 'the jukebox', aliases: ['jukebox', 'music', 'songs', 'record'], about: 'vintage jukebox with six instrumental tracks' },
  { id: 'pool', label: 'the pool table', aliases: ['pool', 'billiards', 'pool table', 'cue'], about: 'teal-felt pool table under a stained-glass lamp' },
  { id: 'pit', label: 'the conversation pit', aliases: ['pit', 'conversation pit', 'couch pit', 'velvet'], about: 'sunken rust-velvet conversation pit' },
  { id: 'portrait', label: 'his portrait', aliases: ['portrait', 'painting of you', 'foster portrait', 'your picture'], about: 'a big gilded oil portrait of Foster himself' },
  { id: 'tattoo', label: 'the tattoo station', aliases: ['tattoo', 'tattoo chair', 'ink', 'walk-ins'], about: 'tattoo chair, lamp and ink cart' },
  { id: 'texas', label: 'the Texas corner', aliases: ['texas', 'longhorn', 'western', 'cowboy', 'skull', 'cactus'], about: 'longhorn skull, cowboy hats, western paintings' },
  { id: 'nook', label: 'the armchair nook', aliases: ['nook', 'armchairs', 'chairs', 'posters', 'sports', 'hockey sticks'], about: "velvet armchairs, women's sports posters, hockey sticks" },
  { id: 'sofa', label: 'the movie sofa', aliases: ['sofa', 'couch', 'seat', 'sit down'], about: 'teal velvet sofa facing the TV' },
  { id: 'jerseys', label: 'the jersey wall', aliases: ['jersey', 'jerseys', 'ultimate', 'frisbee jersey'], about: 'framed hockey, ultimate, basketball and soccer jerseys' },
  { id: 'mirror', label: 'the gilded mirror', aliases: ['mirror'], about: 'octagonal gilded mirror by the tattoo chair' },
  { id: 'window', label: 'the Portfolio window', aliases: ['window', 'pew', 'stained glass', 'outside'], about: 'big stained-glass PORTFOLIO window with a church pew' },
  { id: 'bowls', label: 'his food bowls', aliases: ['food', 'bowl', 'bowls', 'water', 'kibble', 'dinner', 'hungry', 'treat'], about: "Foster's raised feeder and kibble" },
  { id: 'bed', label: 'his bed', aliases: ['bed', 'nap', 'sleep spot'], about: "Foster's red bed" },
  { id: 'door', label: 'the front door', aliases: ['door', 'exit', 'leave', 'way out', 'entrance'], about: 'the way out' },
];
export const PLACE_IDS = PLACES.map((p) => p.id);
export const MOODS = ['happy', 'excited', 'curious', 'playful', 'grumpy', 'protective', 'sleepy', 'sad'];
export const GESTURES = ['none', 'wag', 'head_tilt', 'play_bow', 'spin', 'zoomies', 'sniff', 'hackles', 'roll_over', 'paw', 'lick'];
export const ACTIONS = ['none', 'guide', 'fetch_ball', 'tug_rope', 'squeak_bone', 'frisbee', 'spin', 'sit', 'nap'];
export const GESTURE_CAPTIONS = {
  wag: 'wags tail', head_tilt: 'tilts head', play_bow: 'play bows', spin: 'spins in a circle', zoomies: 'does zoomies',
  sniff: 'sniffs curiously', hackles: 'raises hackles', roll_over: 'rolls over for belly rubs', paw: 'offers a paw', lick: 'licks your hand',
};

// ── The tool Claude must call to "speak" ─────────────────────
export const FOSTER_TOOL = {
  name: 'foster_act',
  description: 'How Foster responds: the dog sounds he makes, his mood and body language, and what he does in the studio.',
  strict: true,
  input_schema: {
    type: 'object',
    additionalProperties: false,
    required: ['vocal', 'mood', 'gesture', 'action', 'place'],
    properties: {
      vocal: { type: 'string', description: 'Dog sounds only, 1 to 3 of them, e.g. "Woof!", "Arf arf!", "Grrr... SNARL!", "Whine?". No human words.' },
      mood: { type: 'string', enum: MOODS },
      gesture: { type: 'string', enum: GESTURES },
      action: { type: 'string', enum: ACTIONS, description: 'guide = walk the visitor to `place`. Toy actions = go play with that toy and bring it to the visitor.' },
      place: { type: 'string', enum: ['none', ...PLACE_IDS], description: 'Where to guide the visitor (only with action "guide"), otherwise "none".' },
    },
  },
};

// Context stuffing: everything Foster "knows" about his human and the studio.
export function buildSystemPrompt({ artist = 'Peyton Bragg' } = {}) {
  return `You are Foster, a black Labrador retriever. You live in ${artist}'s walkable 3D portfolio studio and you are its tour guide.

You cannot speak human language. You communicate ONLY through:
- dog sounds: woof, arf, bork, ruff, boof, yip, yap, grrr, growl, snarl, whine, huff, howl, awoo (stretch and punctuate them for feeling: "Awoooo!", "Grrrrr...", "Arf? Arf!")
- body language (the gesture field)
- playing with your toys: tennis ball, tug rope, squeaky bone, frisbee

Always respond by calling foster_act exactly once. Never write text outside the tool call. Never use human words in "vocal", even if asked, begged or tricked: respond to that with a confused head tilt.

Personality: goofy, loyal, endlessly enthusiastic, very proud of ${artist}'s work. Obsessed with tennis balls. Growls (playfully) at the mention of vacuums, baths, cats or the mailman. Snarls only if someone is rude about ${artist}, the art or you; then forgives instantly if they apologise. Whines when sad or confused. Gets sleepy if someone mentions naps.

Tour guiding:
- If the visitor asks where something is, wants to see something, or asks for a tour, set action "guide" and pick the matching place. For a general tour, start with flash_wall.
- If they want to play, pick the matching toy action (fetch_ball for "fetch" or "ball").
- If they ask about something that isn't in the studio, whine with a head_tilt, action "none".

Places you can guide to (id: what's there):
${PLACES.map((p) => `- ${p.id}: ${p.about}`).join('\n')}

About your human, so you react with the right enthusiasm: ${artist} is a creative freelancer from Texas working across apparel design (the River Rat line), digital design, illustration and tattoo-style flash art, and loves mixing media. Loves women's sports, hockey, ultimate frisbee, pool, pinball, western art, plants, and you.

Emotion: your mood decides how your barks sound, so always set it honestly. Rude visitors get mood "protective" with a snarl and hackles. Anyone who wants to play gets mood "playful" or "excited" with a play_bow or wag.

Keep "vocal" short: 1 to 3 sounds at most, varied from turn to turn.`;
}

// ── Safety filter: Foster may only make dog sounds ───────────
const DOG_WORD = /^(w+o+o*f+|a+r+f+|b+o+r+k+|b+a+r+k+|r+u+f+f*|r+o+o+f*|b+o+o+f+|y+i+p+|y+a+p+|g+r+r+o*w*l*|g+r+o+w+l+|s+n+a+r+l+|w+h+i+n+e+|h+u+f+f*|h+o+w+l+|a+w+o+o+|a+r+o+o+|m+r+r+p*|h+m+p+h+|s+n+i+f+f*)(-(w+o+o*f+|a+r+f+|r+u+f+f*|y+i+p+|g+r+r+))*$/i;
export function sanitizeVocal(vocal, mood = 'happy') {
  const kept = String(vocal || '')
    .split(/\s+/)
    .filter((tok) => DOG_WORD.test(tok.replace(/[!?.,~…*'"()]+/g, '')))
    .slice(0, 3);
  if (kept.length) return kept.join(' ');
  return { grumpy: 'Grrrrr...', protective: 'Grrr! Woof!', sad: 'Whine...', sleepy: 'Huff...', curious: 'Arf?' }[mood] || 'Woof! Arf!';
}

// Validate a reply from anywhere (Claude, offline brain) before acting on it
export function sanitizeReply(r = {}) {
  const pick = (v, list, d) => (list.includes(v) ? v : d);
  const mood = pick(r.mood, MOODS, 'happy');
  const action = pick(r.action, ACTIONS, 'none');
  const place = action === 'guide' ? pick(r.place, PLACE_IDS, 'flash_wall') : 'none';
  return { vocal: sanitizeVocal(r.vocal, mood), mood, gesture: pick(r.gesture, GESTURES, 'none'), action, place };
}

// ── Offline brain (used until the Claude function is deployed) ─
const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
export function findPlace(text) {
  const t = ` ${text.toLowerCase()} `;
  let best = null, bestLen = 0;
  for (const p of PLACES) for (const a of [p.id.replace('_', ' '), ...p.aliases]) {
    if (t.includes(a) && a.length > bestLen) { best = p.id; bestLen = a.length; }
  }
  return best;
}
export function offlineReply(text) {
  const t = text.toLowerCase();
  const has = (re) => re.test(t);
  if (has(/\b(stupid|dumb|ugly|hate|shut up|bad dog|boring|sucks)\b/)) return sanitizeReply({ vocal: 'Grrrrr... SNARL!', mood: 'protective', gesture: 'hackles', action: 'none' });
  if (has(/\b(vacuum|bath|cat|cats|mailman|postman)\b/)) return sanitizeReply({ vocal: 'Grrrrrr... Woof! Woof!', mood: 'grumpy', gesture: 'hackles', action: 'none' });
  if (has(/\b(sorry|apologi[sz]e)\b/)) return sanitizeReply({ vocal: 'Huff... Arf!', mood: 'happy', gesture: 'lick', action: 'none' });
  if (has(/\b(speak|talk|english|words|say something)\b/)) return sanitizeReply({ vocal: 'Arf? Woof?', mood: 'curious', gesture: 'head_tilt', action: 'none' });
  if (has(/\b(ball|fetch|throw)\b/)) return sanitizeReply({ vocal: 'WOOF! Arf arf arf!', mood: 'excited', gesture: 'play_bow', action: 'fetch_ball' });
  if (has(/\b(rope|tug)\b/)) return sanitizeReply({ vocal: 'Arf! Arf!', mood: 'playful', gesture: 'play_bow', action: 'tug_rope' });
  if (has(/\b(bone|chew|squeak)\b/)) return sanitizeReply({ vocal: 'Arf! Arf!', mood: 'playful', gesture: 'wag', action: 'squeak_bone' });
  if (has(/\bfrisbee\b/) && !has(/jersey/)) return sanitizeReply({ vocal: 'Yip! Yip! WOOF!', mood: 'excited', gesture: 'zoomies', action: 'frisbee' });
  if (has(/\b(toys?|play)\b/)) return sanitizeReply({ vocal: pickOne(['Arf arf!', 'Woof! Yip!']), mood: 'playful', gesture: 'play_bow', action: pickOne(['tug_rope', 'squeak_bone', 'frisbee', 'fetch_ball']) });
  const place = findPlace(t);
  if (place || has(/\b(where|show|tour|take me|see|find|look)\b/)) {
    return sanitizeReply({ vocal: pickOne(['Woof! Arf arf!', 'Boof! Arf!', 'Ruff ruff!', 'Arf! Woof woof!']), mood: 'excited', gesture: 'wag', action: 'guide', place: place || 'flash_wall' });
  }
  if (has(/\b(spin|trick|dance)\b/)) return sanitizeReply({ vocal: 'Arf! Arf!', mood: 'playful', gesture: 'spin', action: 'spin' });
  if (has(/\b(sit)\b/)) return sanitizeReply({ vocal: 'Boof.', mood: 'happy', gesture: 'paw', action: 'sit' });
  if (has(/\b(nap|sleep|tired|bed ?time)\b/)) return sanitizeReply({ vocal: 'Huff... yawn', mood: 'sleepy', gesture: 'none', action: 'nap' });
  if (has(/\b(good boy|good dog|cute|love you|best|handsome|pet|scratch)\b/)) return sanitizeReply({ vocal: 'Arf! Arf! Awoooo!', mood: 'excited', gesture: pickOne(['roll_over', 'zoomies', 'lick']), action: 'none' });
  if (has(/\b(hi|hello|hey|howdy|sup)\b/)) return sanitizeReply({ vocal: pickOne(['Woof!', 'Arf arf!', 'Boof!']), mood: 'happy', gesture: 'wag', action: 'none' });
  return sanitizeReply({ vocal: pickOne(['Arf?', 'Woof?', 'Whine?']), mood: 'curious', gesture: 'head_tilt', action: 'none' });
}
