# Peyton Bragg: 3D Studio Portfolio

**Live site: https://peypeybragg.github.io/portfolio/**

A walkable, maximalist 3D portfolio built with Three.js. Visitors step inside a studio that's part tattoo shop, part clubhouse, and explore my work in the room: live code sketches in frames on the wall, apparel on a rail, design work on a photo booth and in posters around the room, and framed shirts. Foster, my black Lab, wanders the studio as an AI tour guide. Below the studio is a classic scrolling page with Work, About and Contact.

## A note from me
I wanted to create a portfolio that captured my essence. It is full of my favorite things, and features some of my favorite projects. And the best part is that my dog is leading you around! I have really enjoyed this class, and I can't wait to develop this project even more!

## What's inside
- **Art wall of live code projects.** My Processing sketches are ported to p5.js and run live inside the picture frames. The featured piece, **PORTAL**, is an interactive patient-data environment. Click it and the full app opens with working sliders, three scenes and sound. **Chromaphone** (a webcam color-to-music piano) and **ColorBlind+** (a colorblind camera aid) also open full-size.
- **Apparel rail.** Upcycled, free-motion-sewn and sublimation-printed garments, shown as photo cut-outs.
- **Photo booth.** Photo strips of my professional design work: Austin Sol 2025 graphics, and Toys"R"Us work from my internship at WHP Global.
- **Posters and framed shirts.** Tattoo flash sheets, poster designs, and NHL apparel designs mounted in shadow boxes.
- **Foster, the AI tour guide.** Press **T** to chat. He answers only in barks and body language (powered by Claude through a server-side function) and walks you to whatever you ask about.
- **Things to play.** A playable pinball machine, 8-ball pool against Foster, a jukebox with synthesised songs, and fetch.

## Controls
**WASD** to walk · mouse to look · **Shift** to run · **E** or click to interact · **T** to talk to Foster · **F** to throw the ball · **Esc** for cursor mode (Esc again leaves the studio) · **M** to go back to mouse-look

## Built with
- [Three.js](https://threejs.org): the 3D studio, procedural materials, lighting and post-processing (no build step, plain ES modules)
- [p5.js](https://p5js.org): runs the ported Processing sketches as live canvas textures
- [Claude API](https://platform.claude.com) via a Netlify/Vercel serverless function: Foster's brain (the API key stays on the server)
- Web Audio: the jukebox's synthesised songs and Foster's bark playback

## Project structure
| Path | What it is |
|---|---|
| `index.html`, `style.css`, `page.js` | The page: intro, studio overlay, and the Work / About / Contact sections |
| `artworks.js` | **All the content:** artworks, apparel, posters, jerseys, photo booth, jukebox |
| `gallery.js` | Builds the studio, the controls and every interactive area |
| `decor-art.js`, `placeholder.js`, `textures.js`, `realism.js`, `props.js` | Procedural artwork, textures, materials and furniture |
| `sketch-player.js`, `sketches/` | Processing sketches ported to p5.js, plus the player that streams them into frames |
| `dog.js`, `foster-*.js`, `server/`, `api/`, `netlify/` | Foster: movement and rigging, chat and personality, and the serverless Claude function |
| `pinball-game.js`, `pool-game.js`, `jukebox-audio.js` | The games and the jukebox |
| `art/`, `images/`, `videos/`, `models/`, `audio/` | Media |

## Run it locally
The site uses JavaScript modules, so open it through a local server (double-clicking `index.html` won't work):

```bash
python3 -m http.server 8321
```
Then visit http://localhost:8321

## Editing guide
| What | Where |
|---|---|
| Your name, tagline, and all work | `artworks.js` |
| Art for the flash wall | `ARTWORKS`: an image or video in `art/`, or a code sketch in `sketches/` |
| Garments on the apparel rail | `APPAREL`: set `style`, `color`, and `src` to your print graphic (transparent PNG) |
| The lounge TV + little CRT | `SCREENS`: put a video in `videos/` and set `src: 'videos/reel.mp4'` (plays muted on loop; press E at the TV for sound) |
| Your dog's name and portrait | `ARTIST.dogName`, `ARTIST.dogPortrait` (a 4:5 photo or painting, e.g. `art/foster.jpg`) |
| Framed jerseys and shirts | `JERSEYS`: a drawn jersey (sport style, number, colours, your last name on the back) or, with `src`, your own shirt in a shadow box (see below) |
| Project photos on the photo booth | `PHOTO_BOOTH`: up to 16 images, shown as 4 photo strips (`fit: 'contain'` shows a design whole; `card` makes a title card) |
| Jukebox tracks | `JUKEBOX`: 6 built-in synthesised styles, or add your own MP3s with `src` |
| Posters around the room | `POSTERS`: your own images with a title and caption, or leave `src` empty for the built-in retro designs |
| Captions for River Rat, the pinball machines and the jukebox | `STUDIO_NOTES` |
| Neon sign wording, room layout, props | `gallery.js` (each area of the studio has its own labelled block) |
| Foster's behaviour (where he wanders, naps, perches, fetch, pathfinding) | `dog.js` |
| The playable pinball table | `pinball-game.js` |
| Reusable furniture, plants & lamps (armchairs, sofa, Tiffany & lava lamps, rugs, stained glass, trinket shelves, cowboy hats, disco ball) | `props.js` |
| The jukebox's synthesised songs | `jukebox-audio.js` |
| Colour palette for the 3D studio | `PALETTE` at the top of `textures.js` |
| Your photo | `images/about.jpg` |
| About text, skills, email, social links | `index.html` |
| Colours & fonts | top of `style.css` |
| Room size, walking speed, lighting | top of `gallery.js` |

The first artwork is the big featured piece under your neon name. Up to 16 more fill the salon-style flash wall around it.
Keep images around 2000px on the long side (JPG or WebP) so the gallery loads fast.

## Put it online (free)
- **Netlify Drop**: drag this folder onto https://app.netlify.com/drop
- **GitHub Pages** (how this site is hosted): every push to `main` redeploys https://peypeybragg.github.io/portfolio/ within a minute or two. Pages only serves static files, so Foster uses his offline brain there.
- **Vercel**, **Cloudflare Pages**: also work with no config (it's a plain static site)

## Things to do in the studio
- **Look** at your art, apparel, the TV or the pinball machines to see their captions.
- **E** to interact: play pinball, toggle the TV's sound.
- **Pinball:** ← / A and → / L for the flippers, hold Space to launch, Q to quit (on phones, use the on-screen buttons).
- **1–6** while looking at the jukebox picks a track; **0** stops the music.
- **F** throws the tennis ball for the dog.

## Realism & performance
- Rendering uses soft shadows, ambient occlusion, bloom and reflections captured from the room itself. Materials (wood grain, velvet, leather, metal, tile) are generated in `realism.js`.
- Phones and low-power computers automatically get a lighter version. Force it with `?quality=low` (or `?quality=high`) on the URL.
- Foster is a real 3D model: `models/foster.glb` (converted from the Meshy export: 1M → 60k triangles, 2.7 MB, Draco-compressed). To swap in a new model, replace that file. Any `.glb` works: he is scaled to Lab height and auto-rigged on load (`rig()` in `dog.js` finds the legs, head and tail and adds bones), so his legs trot, his head dips to sniff and drink, his tail wags, and he lies down to nap.

## Pinball rules
Ramp (jackpot during multiball, super ramp every 3rd) · left orbit with spinner · drop targets light the lock and kickback · lock 2 balls in the saucer for 3-ball multiball · top lanes raise the bonus multiplier (flippers move the lit lanes) · skill shot on the blinking lane · 6-second ball saver · end-of-ball bonus.

## Foster, the AI tour guide (Module 6: an AI agent with a personality)
Press **T** in the studio (or tap **Talk to Foster**) to chat. Foster answers only in barks, growls, snarls, whines and howls (synthesised live), body language and toy play. Ask where something is and he walks you there, waiting if you fall behind.

How it works:
- `foster-brain.js`: his personality, the places he knows, and what he knows about Peyton. This is the context stuffing (Modules 8 and 9): edit it to change his personality or knowledge. It also holds a filter that strips any human words, plus an offline brain.
- `server/foster-handler.js`: asks Claude (`claude-opus-5-5`, low effort) how Foster reacts. Claude must answer through a strict `foster_act` tool (vocal sounds, mood, gesture, action, place), so the site gets clean data to act on.
- `foster-agent.js`: the chat panel, speech bubble, dog voice, and turning each reply into actions (guide, fetch, tug, spin, sit, nap).
- `audio/foster/`: Foster's voice, 21 bark clips cut from a recording (17 single barks sorted into low/mid/high pitch, 3 double barks, 1 big bark). He only ever uses these clips, at most 3 barks per reply, and his mood decides how they play: happy and playful are higher and quicker; curious, sad and sleepy are a single softer bark; grumpy and protective are a snarl (the bark pitched down and roughened). He barks once when he reaches a destination or finishes a fetch, toy or trick. To swap in other recordings, replace the `.m4a` files and keep the names.
- Without the server (e.g. `python3 -m http.server`), Foster uses his offline brain, which handles common questions with keyword matching.

### Turning on the full Claude-powered Foster
The API key must stay on the server, so deploy with a host that runs functions (not Netlify Drop):
1. Get an API key at https://platform.claude.com and set a monthly spend limit there.
2. **Netlify:** push this folder to GitHub and import it in Netlify (the included `netlify.toml` and `netlify/functions/foster.mjs` handle the rest). **Vercel:** import the repo; `api/foster.js` is picked up automatically.
3. In the host's settings, add the environment variable `ANTHROPIC_API_KEY`.
4. To test locally with Claude: `npm install`, `npm i -g netlify-cli`, then `ANTHROPIC_API_KEY=... netlify dev`.

The chat footer says "Powered by Claude" when the live brain answers. Each message costs roughly half a cent at Opus 5.5 rates. Optional env vars: `FOSTER_MODEL` (to use a different Claude model) and `FOSTER_ARTIST`.

## 8-ball pool
Walk up to the pool table and press **E** (or tap Play 8-ball). Styled after the iMessage 8 Ball game: drag on the table to aim (← → or scroll to fine-tune), pull the power bar down and release to shoot (or hold Space), and tap the white ball widget to add follow, draw or side spin. The aim guide shows the ghost ball, where the object ball goes and the cue ball's deflection (red means an illegal first hit).
Rules: solids vs stripes (assigned on the first pot after the break), fouls (scratch, wrong ball first, nothing hit, no rail) give ball in hand, and you must call the pocket for the 8. Sinking the 8 early or in the wrong pocket loses. Play Foster (he picks the best open pot and places the cue ball smartly on ball in hand), or switch to 2 players for pass-and-play. Code: `pool-game.js`.

## Mouse-look vs cursor mode
- **Mouse-look** (default on computers): the cursor is hidden and moving the mouse turns your head; click (or E) on what's in the crosshair.
- **Cursor mode**: press **Esc** (Esc again leaves the studio). The cursor is visible: drag to look, WASD still walks, hover anything to see its card, click to use it. Cards and the jukebox list stay up while you move the mouse to them. Press **M** or click **Mouse-look** to go back.
- Talking to Foster, pool, pinball and picking a jukebox song switch to cursor mode automatically, and closing them returns you to mouse-look.

## Apparel photos on the rail
Put a photo of the whole garment with a transparent background (PNG) in `art/apparel/`, then in `artworks.js` set that APPAREL entry's `src` to it and add `cutout: true`. The photo hangs as-is, so the garment's own outline is its shape. Without `cutout`, `src` is treated as a print placed on a generated tee/hoodie/longsleeve.

## Framed shirts (shadow boxes)
A `JERSEYS` entry with a `src` shows your own shirt in a black shadow box instead of a drawn jersey. Use a PNG cut-out with a transparent background (`art/shirts/`). `backing` sets the fabric colour behind the shirt, and `plate` sets the brass nameplate text. The two hockey shirts were cut out from white-background photos by flood-filling the white inward from the photo edges, so white shirts keep their colour.

## Code sketches in the frames (Processing → p5.js)
Processing `.pde` files can't run in a browser, so each sketch is ported to p5.js (Processing's JavaScript version, same drawing functions) and saved in `sketches/` as an "instance mode" module: `export default (p) => { p.setup = ...; p.draw = ...; }`, with every Processing call prefixed `p.`.
Set an ARTWORKS entry's `src` to `'sketches/name.js'` and it runs live inside that frame (`sketch-player.js` runs it off-screen and streams its canvas into the frame). Clicking the frame calls the sketch's `mousePressed()` with `mouseX`/`mouseY` set to where you clicked. Clicks elsewhere in the studio never reach the sketch.
Full apps can open full-size instead: export `meta = { app: true, title, hint }` from the sketch, and clicking the frame opens it in a window with the real mouse and keyboard (Esc or Close returns to the studio). The sketch can define `p.onDetach` (runs when it closes) and `p.wantsEscape` (return true while it needs Esc itself).
Ported so far:
- `sketches/gumball.js` (project7: Gumball Machine), clicks shake it in place
- `sketches/yoyo.js` (yoyo: Yo-Yo Tricks), a P3D sketch running in p5's WEBGL mode
- `sketches/weather.js` (weather_scene: Snowy Mountain Yeti)
- `sketches/sheep.js` (midterm: Barn on the Brain)
- `sketches/albers.js` (squExample: Josef Albers Generator), new composition every visit
- `sketches/portal.js` (PORTAL_three_environments: PORTAL), the featured piece under the neon sign. On the wall it tours the Mountain, Beach and Rainforest scenes silently; clicking opens it full-size on the Home screen with working sliders. Its sounds are in `sketches/portal/` (the ambience re-encoded to a smaller .m4a) and only load and play while it is open.
- `sketches/selfportrait.js` (PBragg_Slef_Portraite: Self-Portrait), drawn once like the original
- `sketches/colorblind.js` (visionpro: ColorBlind+), opens full-size; the camera turns on when it opens (`p.onAttach`) and off when it closes
- `sketches/chromaphone.js` (ColorMusicFinal: Chromaphone), opens full-size. Its starting libraries (colors, chords, songs, album cover) are in `sketches/chromaphone/`; what visitors save stays in their own browser. The webcam only turns on when a visitor clicks SCAN.
