// ─────────────────────────────────────────────────────────────
//  EDIT THIS FILE to put your own work into the site.
//  The 3D studio and the grid below it are both built from it.
//
//  ARTWORKS → framed "flash" pieces on the back wall of the studio
//  APPAREL  → garments hanging face-out on the apparel wall
//  SCREENS  → the VHS TV and the CRT on the front counter
//  PHOTO_BOOTH → project photos shown on the analog photo booth
//  JUKEBOX  → the tracks on the jukebox
//  JERSEYS  → framed sports jerseys
//  POSTERS  → the posters and western art around the studio
//  STUDIO_NOTES → captions that pop up on the things you love
// ─────────────────────────────────────────────────────────────

export const ARTIST = {
  name: 'Peyton Bragg',
  tagline: 'Creative Freelancer',
  dogName: 'Foster',        // your black Lab's name
  dogPortrait: '',          // optional: a photo or painting of Foster, e.g. 'art/foster.jpg'
};

// Drop image or video files into the /art folder and set `src` to their path,
// e.g. src: 'art/sunset.jpg' or src: 'art/animation.mp4' (videos loop silently in the frame).
// Leave src empty to show a generated placeholder.
// Code sketches (Processing ported to p5.js) live in /sketches: set src: 'sketches/name.js' and they run live in the frame.
// `cover` is the still image the Work grid below the studio shows for a sketch (e.g. 'art/covers/name.jpg').
// The FIRST artwork is the big featured piece under your neon sign.
// Up to 16 more fill the salon-style flash wall around it.
export const ARTWORKS = [
  {
    title: 'PORTAL',
    year: 2026,
    medium: 'Processing · interactive data expression',
    description: 'A responsive patient environment for hospital rooms. Five sliders for heart rate, oxygen, breathing, pain and mood reshape a mountain, beach or rainforest scene, from the weather and water to the wildlife and sound. Click the frame to open it and move the sliders.',
    src: 'sketches/portal.js', cover: 'art/covers/portal.jpg',   // live code sketch: the frame tours the scenes; click to open the app
  },
  {
    title: 'Yo-Yo Tricks',
    year: 2025,
    medium: 'Processing · 3D (P3D)',
    description: 'Two yo-yos on strings, one doing loop-the-loop and one going around the world, in a slowly turning 3D scene built from classes.',
    src: 'sketches/yoyo.js', cover: 'art/covers/yoyo.jpg',   // live code sketch
  },
  {
    title: 'Snowy Mountain Yeti',
    year: 2025,
    medium: 'Processing · weather scene',
    description: 'A layered snow-mountain landscape with a yeti, and 300 snowflakes falling through the night.',
    src: 'sketches/weather.js', cover: 'art/covers/weather.jpg',   // live code sketch
  },
  {
    title: 'Gumball Machine',
    year: 2025,
    medium: 'Processing · particle system',
    description: 'A particle system of 100 gumballs bouncing inside a glass dome, coded in Processing. Click the frame to shake it.',
    src: 'sketches/gumball.js', cover: 'art/covers/gumball.jpg',   // live code sketch: runs in the frame
  },
  {
    title: 'Chromaphone',
    year: 2026,
    medium: 'Processing · webcam color scanner & music app',
    description: 'Scan colors with your camera and hear them as notes, turn images into chords, and build songs from your palette. Click the frame to open it and play.',
    src: 'sketches/chromaphone.js', cover: 'art/covers/chromaphone.jpg',   // live app: opens full-size when clicked
  },
  {
    title: 'Barn on the Brain',
    year: 2025,
    medium: 'Processing · midterm',
    description: 'A sheep with a barn on its mind, spinning slowly inside its thought bubble.',
    src: 'sketches/sheep.js', cover: 'art/covers/sheep.jpg',   // live code sketch
  },
  {
    title: 'Josef Albers Generator',
    year: 2025,
    medium: 'Processing · generative',
    description: 'Nested squares in the spirit of Josef Albers. The colors and corners are random, so every visit gets a new composition.',
    src: 'sketches/albers.js', cover: 'art/covers/albers.jpg',   // live code sketch
  },
  {
    title: 'ColorBlind+',
    year: 2026,
    medium: 'Processing · webcam accessibility tool',
    description: 'A smart-camera prototype that helps colorblind fans follow sports, with contrast, red–green, blue–yellow, low-vision and outline modes side by side with the original. Click the frame to open it.',
    src: 'sketches/colorblind.js', cover: 'art/covers/colorblind.jpg',   // live app: opens full-size when clicked
  },
  {
    title: 'Self-Portrait',
    year: 2025,
    medium: 'Processing · shapes & color',
    description: 'A self-portrait built entirely from code: rectangles, ellipses and arcs in a hand-picked palette, from the glasses and earrings to the necklace.',
    src: 'sketches/selfportrait.js', cover: 'art/covers/selfportrait.jpg',   // live code sketch
  },
];

// Garments on the apparel wall (first 6 hang face-out on the rail).
//   style: 'tee' | 'hoodie' | 'longsleeve'
//   color: garment colour
//   src:   your print/graphic (a PNG with a transparent background looks best)
export const APPAREL = [
  // cutout: true → src is a photo of the whole garment with a transparent
  // background, hung as-is (its own outline). Without it, src is a print
  // placed on a generated tee/hoodie/longsleeve.
  {
    title: 'High Dive Tank',
    year: 2026,
    style: 'tee',
    color: '#2bb3a6',
    medium: 'Second-hand fabric · free-motion sewing',
    description: 'Made using second hand fabric and a free motion foot to add in all color and details.',
    src: 'art/apparel/diver-tank.png',
    cutout: true,
  },
  {
    title: 'Football Tank',
    year: 2026,
    style: 'tee',
    color: '#f3ead6',
    medium: 'Second-hand fabric · free-motion sewing',
    description: 'Made using second hand fabric and a free motion foot to add in all color and details.',
    src: 'art/apparel/longhorn-tank.png',
    cutout: true,
  },
  {
    title: 'Photo Booth Long Sleeve',
    year: 2025,
    style: 'longsleeve',
    color: '#ef5a5f',
    medium: 'Layered second-hand fabric · free-motion sewing',
    description: 'Made by layering second hand fabric and a free motion sewing foot.',
    src: 'art/apparel/river-rat-longsleeve.png',
    cutout: true,
  },
  {
    title: 'Turn Texas Blue Tank',
    year: 2026,
    style: 'tee',
    color: '#f4e6dc',
    medium: 'Sublimation print',
    description: 'A sublimation print I designed in partnership with James Talarico’s senate campaign.',
    src: 'art/apparel/turn-texas-blue-cami.png',
    cutout: true,
  },
  {
    title: 'Cheer Tank',
    year: 2025,
    style: 'tee',
    color: '#f47a3a',
    medium: 'Second-hand fabric · free-motion sewing',
    description: 'Made using second hand fabric and a free motion foot to add in all color and details.',
    src: 'art/apparel/cheer-tank.png',
    cutout: true,
  },
];

// Digital / motion work on the screens. src can be an image or a video
// (.mp4 / .webm, it plays muted on loop). Leave empty for an animated placeholder.
//   [0] → the big TV in the lounge: shows the screensaver until visitors click its red button, then loops this video silently
//   [1] → the little CRT monitor on the credenza
export const SCREENS = [
  {
    title: 'Motion Reel',
    year: 2026,
    medium: 'Motion design',
    description: 'Your reel, an animation, or a looping brand piece.',
    src: 'videos/reel.MOV',   // loops silently when a visitor clicks the red button on the TV
  },
  {
    title: 'Austin Sol 2025 Graphics',
    year: 2025,
    medium: 'Sports social graphics',
    description: 'Roster, gameday and promo graphics for the Austin Sol 2025 season. More of them are on the photo booth in the studio.',
    src: 'art/photobooth/sol-roster-2025.png',
  },
];

// Posters & wall art for the things you love. Leave src empty to use the
// built-in retro designs, or set src to your own image (e.g. a poster you own).
export const POSTERS = {
  // Each poster can have a src (your design), plus a title/medium/description shown when visitors look at it.
  // Leave src empty to keep the generated vintage poster.
  games: [    // over the conversation pit, flanking the portrait: tattoo flash sheets
    { title: 'Paris Olympics 2024', medium: 'Tattoo flash sheet', description: 'A flash sheet for the Paris 2024 Olympics: madeleines, a Bonjour Madame heart, the Phryge mascot, the Eiffel Tower and synchronised divers.', src: 'art/posters/flash-paris-olympics-2024.png' },
    { title: 'San Marcos, TX 2024', medium: 'Tattoo flash sheet', description: 'A flash sheet for summer in San Marcos: a martini axolotl, a kayak, a diver, river tubes and a prowling jaguar.', src: 'art/posters/flash-san-marcos-2024.png' },
    { title: 'Ice Hockey', src: '' },
  ],
  sports: [   // armchair nook by the front door
    { title: 'Austin Sol Home Opener', medium: 'Sports graphic design', description: 'Gameday poster for the Austin Sol home opener at Westlake Chaparral Stadium.', src: 'art/photobooth/sol-home-opener.png' },
    { title: 'Play Like a Girl', src: '' },
  ],
  western: [  // beside the longhorn skull
    { title: 'Team Jacob', medium: 'Poster design', description: 'A grainy, halftone movie-poster riff on Twilight’s Team Jacob.', src: 'art/posters/team-jacob.png' },
    { title: 'Smoking Kills', medium: 'Poster design', description: 'A tongue-in-cheek risograph-style poster in dusty rose.', src: 'art/posters/smoking-kills.png' },
  ],
};

// Captions that pop up when visitors look at things in the studio.
// (Your art, apparel, the main TV and photo-booth projects use their own titles/descriptions.)
export const STUDIO_NOTES = {
  riverRat: 'River Rat Design Co.: my apparel line since 2021, original pieces made from recycled materials.',
  pinballHalloween: 'Haunted Hollow: spooky season never ends in here. Fully playable!',
  pinballSpace: 'Star Duel: a space opera, one silver ball at a time. Fully playable!',
  jukebox: 'All instrumental, all synthesised live. Pick a track.',
};

// Framed sports jerseys. The first hangs behind the counter, the rest on the brick wall.
//   style: 'hockey' | 'ultimate' | 'basketball' | 'soccer'
//   colors: [body, trim, lettering]
export const JERSEYS = [
  { title: "Women's Hockey", style: 'hockey', number: '19', colors: ['#e63946', '#1b2a41', '#f1e8d6'] },
  { title: 'Ultimate Frisbee', style: 'ultimate', number: '7', colors: ['#1f5f5b', '#e3a531', '#f1e8d6'] },
  // A src replaces the drawn jersey with your own shirt (a PNG cut-out with a transparent background), mounted in a
  // shadow box: `backing` is the fabric colour behind it and `plate` the text on its brass nameplate.
  // These two hang by the crossed hockey sticks.
  { title: 'Dallas Stars Tee', medium: 'Apparel design', description: 'An all-over print tee for the Dallas Stars: goalie mask, the arena, and Victor E. Green doing push-ups on the bench.', src: 'art/shirts/dallas-stars-tee.png', backing: '#0f3b2b', plate: 'Dallas Stars' },
  { title: 'Vegas Golden Knights Bowling Shirt', medium: 'Apparel design', description: 'A two-tone camp-collar bowling shirt for the Vegas Golden Knights, with a player print and chain-stitch name patch.', src: 'art/shirts/vegas-knights-bowling.png', backing: '#1e1d1b', plate: 'Vegas Golden Knights' },
];

// Projects shown as photo strips on the side of the analog photo booth
// (4 strips × 4 photos = up to 16). Leave src empty for placeholders.
export const PHOTO_BOOTH = [
  // Strip 1: Austin Sol 2025 posters (fit: 'contain' shows the whole poster instead of cropping it square)
  { title: 'Austin Sol 2025 Roster', src: 'art/photobooth/sol-roster-2025.png', fit: 'contain' },
  { title: 'Austin Sol Gameday vs Houston Havoc', src: 'art/photobooth/sol-gameday-havoc.png', fit: 'contain' },
  { title: 'Watch the 2025 Sol Season on UFA', src: 'art/photobooth/sol-watch-ufa.png', fit: 'contain' },
  { title: 'Austin Sol Home Opener', src: 'art/photobooth/sol-home-opener.png', fit: 'contain' },
  // Strip 2: professional work from my internship at WHP Global (Toys"R"Us)
  { title: 'Toys"R"Us Geoffrey Star Tote (WHP internship)', src: 'art/photobooth/whp-geoffrey-star-tote.png', fit: 'contain' },
  { title: 'Geoffrey Rides the Brick Wave (WHP internship)', src: 'art/photobooth/whp-geoffrey-surf.png', fit: 'contain' },
  { title: 'Geoffrey Lifts the Cup (WHP internship)', src: 'art/photobooth/whp-geoffrey-cup.png', fit: 'contain' },
  // A title card instead of a photo: give `card` with lines of text (fill it with a 4th image anytime by using src instead)
  { title: 'WHP Global internship', card: ['WHP GLOBAL', 'Toys"R"Us', 'INTERNSHIP'] },
  { title: 'Project Nine', src: '' },
  { title: 'Project Ten', src: '' },
  { title: 'Project Eleven', src: '' },
  { title: 'Project Twelve', src: '' },
  { title: 'Project Thirteen', src: '' },
  { title: 'Project Fourteen', src: '' },
  { title: 'Project Fifteen', src: '' },
  { title: 'Project Sixteen', src: '' },
];

// Jukebox tracks. The built-in styles are synthesised live in the browser,
// so no audio files are needed: 'surf' | 'honkytonk' | 'lofi' | 'bossa' | 'spooky' | 'space'.
// Add your own music with { title: 'My Song', src: 'music/my-song.mp3' }.
export const JUKEBOX = [
  { title: "Surf's Up at the Pool Hall", style: 'surf' },
  { title: 'Lone Star Shuffle', style: 'honkytonk' },
  { title: 'Pit Session (Lo-Fi)', style: 'lofi' },
  { title: 'Bossa for the Dog', style: 'bossa' },
  { title: 'Haunted Hollow', style: 'spooky' },
  { title: 'Hyperspace Hop', style: 'space' },
];
