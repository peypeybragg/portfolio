// PORTAL (Peyton Bragg): interactive hospital data expression prototype.
// Ported from Processing (PORTAL_three_environments_nullsafe.pde) to p5.js.
//
// Five patient-data sliders (heart rate, oxygen, breathing, pain, mood) reshape
// three environments: Mountain, Beach and Rainforest.
//
// For the web:
// - On the wall the frame plays a silent tour of the three scenes.
// - Clicking the frame opens the app full-size on the Home screen, with working
//   sliders and tabs and the Mountain soundscape.
// - The audio only downloads and plays while the app is open.
// - Processing's clip(), pushMatrix() and popMatrix() are rebuilt on the canvas
//   context so they behave exactly like the original.
// Keys: R resets the sliders · M sound on/off · 0–3 switch screens

export const meta = {
  app: true,
  title: 'PORTAL',
  hint: 'Drag the sliders · tabs or 0–3 switch scenes · R resets · M sound on/off · Esc closes',
};

const NATURE_URL = new URL('./portal/natureambience.m4a', import.meta.url).href;
const BIRD_URL = new URL('./portal/birdchirp.mp3', import.meta.url).href;

export default function (p) {
  // ── Processing → p5 shims ─────────────────────────────────
  const width = 1200, height = 720;
  const PI = Math.PI, TWO_PI = PI * 2, HALF_PI = PI / 2;
  const { sin, cos, abs, min, max, sqrt, atan2, pow, round } = Math;
  const int = Math.floor;
  const fn = (n) => (...a) => p[n](...a);
  const noStroke = fn('noStroke'), noFill = fn('noFill'), strokeWeight = fn('strokeWeight');
  const ellipse = fn('ellipse'), rect = fn('rect'), line = fn('line'), triangle = fn('triangle'), quad = fn('quad');
  const vertex = fn('vertex'), beginShape = fn('beginShape'), endShape = fn('endShape'), bezierVertex = fn('bezierVertex');
  const arc = fn('arc'), bezier = fn('bezier'), bezierPoint = fn('bezierPoint');
  const text = fn('text'), textSize = fn('textSize'), textAlign = fn('textAlign');
  const map = fn('map'), random = fn('random'), noise = fn('noise'), constrain = fn('constrain');
  const lerpColor = fn('lerpColor'), color = fn('color');
  const translate = fn('translate'), rotate = fn('rotate'), scale = fn('scale');
  const strokeCap = fn('strokeCap'), millis = fn('millis'), nf = fn('nf');
  const radians = (d) => (d * PI) / 180;
  const isCol = (c) => c && typeof c === 'object' && Array.isArray(c.levels);
  // fill(color, alpha) / stroke(color, alpha), which p5 doesn't take directly
  const fill = (...a) => (a.length === 2 && isCol(a[0]) ? p.fill(a[0].levels[0], a[0].levels[1], a[0].levels[2], a[1]) : p.fill(...a));
  const stroke = (...a) => (a.length === 2 && isCol(a[0]) ? p.stroke(a[0].levels[0], a[0].levels[1], a[0].levels[2], a[1]) : p.stroke(...a));
  let CLOSE, CENTER, LEFT, RIGHT, TOP, BOTTOM, ROUND, SQUARE;

  // pushMatrix/popMatrix only save the transform (p5's push/pop would also reset the style)
  const matrixStack = [];
  const pushMatrix = () => matrixStack.push(p.drawingContext.getTransform());
  const popMatrix = () => p.drawingContext.setTransform(matrixStack.pop());
  const pushStyle = () => p.push();
  const popStyle = () => p.pop();

  // Processing's rectangular clip(): a canvas clip region, keeping the current style + transform
  let clipped = false;
  const STYLE_KEYS = ['fillStyle', 'strokeStyle', 'lineWidth', 'lineCap', 'lineJoin', 'font', 'textAlign', 'textBaseline'];
  function snapshot() {
    const ctx = p.drawingContext;
    const s = { transform: ctx.getTransform() };
    for (const k of STYLE_KEYS) s[k] = ctx[k];
    return s;
  }
  function reapply(s) {
    const ctx = p.drawingContext;
    ctx.setTransform(s.transform);
    for (const k of STYLE_KEYS) ctx[k] = s[k];
  }
  function clip(x, y, w, h) {
    const ctx = p.drawingContext;
    const s = snapshot();
    if (clipped) ctx.restore();
    ctx.save();
    clipped = true;
    ctx.setTransform(s.transform);
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    reapply(s);
  }
  function noClip() {
    if (!clipped) return;
    const s = snapshot();
    p.drawingContext.restore();
    clipped = false;
    reapply(s);
  }

  // The original draws gradients one line per pixel row; a canvas gradient looks the same and is far cheaper
  function verticalGradient(x, y, w, h, stops) {
    const ctx = p.drawingContext;
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    for (const [t, c] of stops) g.addColorStop(constrain(t, 0, 1), c.toString());
    const prev = ctx.fillStyle;
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = prev;
  }

  let frameCount = 0;
  const mouseX = () => p.mouseX, mouseY = () => p.mouseY;

  // ── Sound (HTML audio stands in for processing.sound) ─────
  let natureSound = null;
  let birdSound = null;
  let soundOn = true;
  let audioReady = false;
  let nextBirdChirp = 0;
  let attached = false;   // sound only while the app is open full-size

  function loadAudio() {
    if (natureSound) return;
    try {
      natureSound = new Audio(NATURE_URL);
      natureSound.loop = true;
      natureSound.volume = 0.2;
      birdSound = new Audio(BIRD_URL);
      birdSound.volume = 0.1;
      birdSound.preservesPitch = false;
      const fail = () => { audioReady = false; soundOn = false; console.warn('PORTAL audio could not be loaded.'); };
      natureSound.addEventListener('error', fail, { once: true });
      birdSound.addEventListener('error', fail, { once: true });
      nextBirdChirp = millis() + int(random(2500, 6500));
      audioReady = true;
    } catch (error) {
      audioReady = false;
      soundOn = false;
    }
  }
  const loopSound = (a) => { a.loop = true; a.play().catch(() => {}); };
  const stopSound = (a) => { a.pause(); a.currentTime = 0; };

  // ── Global variables ──────────────────────────────────────
  const sliders = [];
  const clouds = [];
  const particles = [];
  const flowers = [];
  const birds = [];
  let fox;

  // Beach scene
  const BEACH_HORIZON = 365;
  let crab;
  const shells = [];
  let boatX;
  let dolphin;
  let whale;
  const spray = [];

  // Rainforest scene
  const junglePlants = [];
  const butterflies = [];
  let branchBromeliad;
  let jungleWind, jungleSway, jungleLush, jungleBloom;
  let jungleLeafDark, jungleLeafMid, jungleLeafLight, jungleFog;

  let heartRate = 75;
  let oxygen = 98;
  let respiration = 15;
  let pain = 3;
  let mood = 7;

  let environmentWidth;

  // 0 = Home, 1 = Mountain, 2 = Beach, 3 = Rainforest
  // On the wall it tours the three scenes; opening the app starts at Home.
  let currentScreen = 1;
  let tourStart = 0;
  const TOUR_FRAMES = 720;

  // ── Setup ─────────────────────────────────────────────────
  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(width, height);
    p.textFont('Arial');
    ({ CLOSE, CENTER, LEFT, RIGHT, TOP, BOTTOM, ROUND, SQUARE } = p);

    environmentWidth = width * 0.76;

    sliders.push(new Slider(environmentWidth + 45, 165, 220, 50, 130, 75, 'Heart Rate', 'BPM'));
    sliders.push(new Slider(environmentWidth + 45, 265, 220, 85, 100, 98, 'Oxygen', '%'));
    sliders.push(new Slider(environmentWidth + 45, 365, 220, 8, 30, 15, 'Breathing', 'breaths/min'));
    sliders.push(new Slider(environmentWidth + 45, 465, 220, 0, 10, 3, 'Pain', '/10'));
    sliders.push(new Slider(environmentWidth + 45, 565, 220, 0, 10, 7, 'Mood', '/10'));

    for (let i = 0; i < 8; i++) clouds.push(new Cloud(random(environmentWidth), random(80, 290), random(70, 150)));
    for (let i = 0; i < 70; i++) particles.push(new GlowParticle());
    for (let i = 0; i < 55; i++) {
      flowers.push(new Flower(random(10, environmentWidth - 10), random(height - 110, height + 5), random(0.65, 1.3), int(random(4))));
    }
    for (let i = 0; i < 6; i++) birds.push(new Bird(random(environmentWidth), random(105, 280), random(0.7, 1.2)));

    fox = new Fox(-150, 610);

    // Beach scene objects
    crab = new Crab(-60, 662);
    boatX = environmentWidth * 0.3;
    dolphin = new Dolphin();
    whale = new Whale(environmentWidth * 0.55);

    // Rainforest scene objects, created back to front
    for (let i = 0; i < 16; i++) {
      junglePlants.push(new JunglePlant(random(0, environmentWidth), random(545, 585), random(0.45, 0.65), int(random(6)), true));
    }
    for (let i = 0; i < 10; i++) {
      junglePlants.push(new JunglePlant(random(60, environmentWidth - 60), random(610, 650), random(0.7, 0.9), int(random(6)), false));
    }
    for (let i = 0; i < 14; i++) {
      const x = map(i, 0, 13, -20, environmentWidth + 20) + random(-25, 25);
      junglePlants.push(new JunglePlant(x, random(690, 735), random(0.85, 1.25), (i * 5) % 6, false));
    }
    branchBromeliad = new JunglePlant(330, 296, 0.45, 4, false);
    for (let i = 0; i < 6; i++) butterflies.push(new Butterfly());
    for (let i = 0; i < 26; i++) {
      shells.push(new Shell(random(20, environmentWidth - 20), random(630, height - 12), random(0.7, 1.3), int(random(3))));
    }
  };

  // ── Main draw loop ────────────────────────────────────────
  p.draw = () => {
    frameCount = p.frameCount;

    // Wall tour: move to the next scene every 12 seconds while the app is closed
    if (!attached && frameCount - tourStart > TOUR_FRAMES) {
      currentScreen = (currentScreen % 3) + 1;
      tourStart = frameCount;
    }

    if (currentScreen === 0) {
      drawHomeScreen();
    } else if (currentScreen === 1) {
      updateData();
      updateNatureAudio();
      updateBirdChirps();
      drawEnvironment();
      drawControlPanel();
    } else if (currentScreen === 2) {
      updateData();
      drawBeachEnvironment();
      drawControlPanel();
    } else if (currentScreen === 3) {
      updateData();
      drawRainforestEnvironment();
      drawControlPanel();
    }

    drawNavigationTabs();
  };

  p.onAttach = () => {
    attached = true;
    loadAudio();
    for (const s of sliders) s.dragging = false;
    switchScreen(0);
  };
  p.onDetach = () => {
    attached = false;
    if (natureSound) natureSound.pause();
    if (birdSound) stopSound(birdSound);
    for (const s of sliders) s.dragging = false;
    if (currentScreen === 0) currentScreen = 1;
    tourStart = frameCount;
  };

  // ── Home screen + navigation ──────────────────────────────
  function drawHomeScreen() {
    drawHomeGradient();

    textAlign(CENTER, CENTER);
    fill(255);
    textSize(62);
    text('PORTAL', width / 2, 105);

    fill(255, 225);
    textSize(17);
    text('Choose a responsive environment', width / 2, 152);

    drawEnvironmentCard(95, 225, 310, 350, 'MOUNTAIN', 'Open skies, alpine water,\nwildflowers and wildlife', 1);
    drawEnvironmentCard(445, 225, 310, 350, 'BEACH', 'Ocean movement, warm light,\nshore life and coastal sound', 2);
    drawEnvironmentCard(795, 225, 310, 350, 'RAINFOREST', 'Rain, mist, dense growth,\nand tropical wildlife', 3);

    fill(255, 190);
    textSize(12);
    text('Each environment translates patient data into atmosphere, movement and sound.', width / 2, 635);
  }

  function drawHomeGradient() {
    verticalGradient(0, 0, width, height, [[0, color(64, 105, 132)], [1, color(226, 181, 139)]]);

    noStroke();
    fill(255, 225, 160, 42);
    ellipse(width / 2, 195, 250, 250);
    fill(255, 230, 170, 190);
    ellipse(width / 2, 195, 105, 105);

    fill(64, 100, 102, 130);
    beginShape();
    vertex(0, 515);
    vertex(130, 390);
    vertex(275, 515);
    vertex(455, 350);
    vertex(650, 515);
    vertex(830, 380);
    vertex(1010, 515);
    vertex(width, 405);
    vertex(width, height);
    vertex(0, height);
    endShape(CLOSE);
  }

  function drawEnvironmentCard(x, y, w, h, title, description, destination) {
    const hovering = insideRect(x, y, w, h);

    noStroke();
    if (hovering) fill(255, 246);
    else fill(250, 244, 226, 225);
    rect(x, y, w, h, 24);

    // Illustrated preview area
    if (destination === 1) drawMountainCardPreview(x, y, w);
    else if (destination === 2) drawBeachCardPreview(x, y, w);
    else drawRainforestCardPreview(x, y, w);

    fill(45, 67, 70);
    textAlign(CENTER, CENTER);
    textSize(25);
    text(title, x + w / 2, y + 224);

    fill(82, 95, 94);
    textSize(13);
    text(description, x + w / 2, y + 270);

    if (hovering) fill(48, 125, 126);
    else fill(68, 143, 142);
    rect(x + 65, y + 310, w - 130, 34, 10);

    fill(255);
    textSize(12);
    text('ENTER', x + w / 2, y + 327);
  }

  function drawMountainCardPreview(x, y, w) {
    noStroke();
    fill(139, 199, 224);
    rect(x + 18, y + 18, w - 36, 165, 18);
    fill(94, 122, 128);
    triangle(x + 30, y + 183, x + 112, y + 67, x + 205, y + 183);
    fill(67, 102, 94);
    triangle(x + 115, y + 183, x + 210, y + 82, x + w - 25, y + 183);
    fill(74, 156, 180);
    rect(x + 18, y + 150, w - 36, 33);
    fill(255, 222, 145);
    ellipse(x + w - 70, y + 62, 46, 46);
  }

  function drawBeachCardPreview(x, y, w) {
    noStroke();
    fill(122, 199, 226);
    rect(x + 18, y + 18, w - 36, 165, 18);
    fill(58, 160, 191);
    rect(x + 18, y + 105, w - 36, 50);
    fill(232, 202, 145);
    rect(x + 18, y + 150, w - 36, 33);
    fill(255, 224, 143);
    ellipse(x + w - 72, y + 62, 48, 48);
    stroke(255, 220);
    strokeWeight(2);
    line(x + 35, y + 126, x + w - 35, y + 126);
  }

  function drawRainforestCardPreview(x, y, w) {
    noStroke();
    fill(72, 135, 112);
    rect(x + 18, y + 18, w - 36, 165, 18);
    fill(32, 88, 64);
    ellipse(x + 72, y + 82, 88, 95);
    ellipse(x + 145, y + 67, 100, 110);
    ellipse(x + 230, y + 88, 105, 100);
    fill(46, 112, 78);
    rect(x + 18, y + 133, w - 36, 50);
    stroke(210, 235, 225, 120);
    for (let i = 0; i < 18; i++) {
      const rx = x + 28 + i * 14;
      line(rx, y + 30, rx - 10, y + 120);
    }
  }

  // ── Beach environment ─────────────────────────────────────
  // Heart rate → wave height/speed, palm sway, crab + boat speed
  // Oxygen → sky clarity and haze
  // Breathing → the tide washing in and out, sun pulse
  // Pain → sun glints sparkling on the water, warmer horizon
  // Mood → water colour, sand warmth, palm lushness, shells
  function drawBeachEnvironment() {
    pushStyle();
    clip(0, 0, int(environmentWidth), height);

    drawBeachSky();
    drawBeachSun();
    drawClouds();
    drawBirds();
    drawOcean();
    drawSeaLife();
    drawSailboat();
    drawWaterSparkles();
    drawShoreline();
    drawShells();

    crab.update();
    crab.display();

    drawPalmTree(90, height + 10, 1.15, 60, 0);
    drawPalmTree(environmentWidth - 110, height + 25, 0.95, -50, 2.1);

    drawBreathingOverlay();
    drawEnvironmentLabel();

    noClip();
    popStyle();
  }

  function drawBeachSky() {
    const oxygenClarity = map(oxygen, 85, 100, 0, 1);
    const moodLight = map(mood, 0, 10, 0, 1);
    const painWarmth = map(pain, 0, 10, 0, 1);

    const topColor = lerpColor(color(90, 100, 140), color(70, 170, 230), oxygenClarity);
    let bottomColor = lerpColor(color(215, 150, 140), color(250, 225, 185), moodLight);
    bottomColor = lerpColor(bottomColor, color(250, 160, 110), painWarmth * 0.5);

    verticalGradient(0, 0, environmentWidth, BEACH_HORIZON + 1, [[0, topColor], [1, bottomColor]]);

    noStroke();
    fill(240, 245, 255, map(oxygen, 85, 100, 110, 0));
    rect(0, 0, environmentWidth, BEACH_HORIZON);
  }

  function drawBeachSun() {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const sunSize = 95 + sin(frameCount * breathingSpeed) * 10;
    const sunBrightness = map(mood, 0, 10, 150, 240);
    const sunX = environmentWidth * 0.68;
    const sunY = 235;

    noStroke();
    for (let radius = 170; radius > sunSize; radius -= 12) {
      fill(255, 215, 150, map(radius, sunSize, 170, 28, 0));
      ellipse(sunX, sunY, radius, radius);
    }

    fill(255, sunBrightness, 140);
    ellipse(sunX, sunY, sunSize, sunSize);
  }

  function drawOcean() {
    const calmness = map(mood, 0, 10, 0, 1);
    const waveEnergy = map(heartRate, 50, 130, 2, 12);
    const waveSpeed = map(heartRate, 50, 130, 0.015, 0.06);

    const deep = lerpColor(color(55, 75, 105), color(30, 120, 165), calmness);
    const shallow = lerpColor(color(95, 120, 135), color(70, 190, 200), calmness);

    // Water body (drawn deep enough that the tide never reveals a gap)
    const top = int(BEACH_HORIZON);
    verticalGradient(0, top, environmentWidth, 640 - top, [[0, deep], [(600 - top) / (640 - top), shallow], [1, shallow]]);

    // Distant island on the horizon
    noStroke();
    fill(lerpColor(deep, color(40, 70, 80), 0.5), 210);
    arc(200, BEACH_HORIZON, 260, 44, PI, TWO_PI);
    arc(255, BEACH_HORIZON, 130, 64, PI, TWO_PI);

    // Sun reflection
    const sunX = environmentWidth * 0.68;
    stroke(255, 225, 160, map(mood, 0, 10, 60, 170));
    strokeWeight(3);
    for (let i = 0; i < 14; i++) {
      const ry = BEACH_HORIZON + 6 + i * 12;
      const rw = (50 - i * 2.2) * (0.6 + 0.4 * noise(i * 0.5, frameCount * 0.03));
      const rx = sunX + sin(frameCount * waveSpeed * 2 + i) * 4;
      line(rx - rw / 2, ry, rx + rw / 2, ry);
    }

    // Wave lines, spaced wider toward the viewer for perspective
    noFill();
    for (let row = 0; row < 10; row++) {
      const t = row / 9.0;
      stroke(230, 248, 250, 40 + t * 70);
      strokeWeight(1 + t * 1.5);
      beginShape();
      for (let x = 0; x <= environmentWidth + 10; x += 10) {
        const wave = sin(x * (0.03 - t * 0.015) + frameCount * waveSpeed + row * 1.3) * waveEnergy * (0.2 + t * 0.8);
        vertex(x, BEACH_HORIZON + 10 + row * row * 2.1 + wave);
      }
      endShape();
    }
  }

  function drawSailboat() {
    const waveSpeed = map(heartRate, 50, 130, 0.015, 0.06);
    boatX += map(heartRate, 50, 130, 0.12, 0.55);
    if (boatX > environmentWidth + 60) boatX = -60;

    const bob = sin(frameCount * waveSpeed * 1.5);

    pushMatrix();
    translate(boatX, BEACH_HORIZON + 30 + bob * 2);
    rotate(bob * 0.04);
    noStroke();

    fill(70, 60, 55);
    quad(-24, 0, 24, 0, 17, 8, -17, 8);

    stroke(70, 60, 55);
    strokeWeight(2);
    line(0, 0, 0, -46);

    noStroke();
    fill(250, 248, 240);
    triangle(2, -44, 2, -4, 24, -4);
    fill(235, 230, 220);
    triangle(-2, -38, -2, -4, -18, -4);
    popMatrix();
  }

  function drawWaterSparkles() {
    const visibility = map(pain, 0, 10, 40, 220);
    const twinkleSpeed = map(heartRate, 50, 130, 0.05, 0.2);

    strokeWeight(1.5);
    for (let i = 0; i < 45; i++) {
      const x = (i * 97.3 + frameCount * 0.3 * ((i % 3) + 1)) % environmentWidth;
      const y = BEACH_HORIZON + 15 + ((i * 53.7) % 170);
      const twinkle = (sin(frameCount * twinkleSpeed + i * 2.4) + 1) / 2;

      if (twinkle > 0.6) {
        const s = 2 + (twinkle - 0.6) * 12;
        stroke(255, 250, 220, visibility * twinkle);
        line(x - s, y, x + s, y);
        line(x, y - s, x, y + s);
      }
    }
  }

  // Where the water meets the sand. The tide follows the breathing rhythm.
  const waterEdge = (x, tide) => 582 + sin(x * 0.012 + 0.8) * 6 + tide * 14;
  const dryEdge = (x) => 615 + sin(x * 0.009 + 2.0) * 6;

  function drawShoreline() {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const tide = sin(frameCount * breathingSpeed);
    const moodWarm = map(mood, 0, 10, 0, 1);

    const sand = lerpColor(color(200, 182, 155), color(242, 215, 165), moodWarm);
    const wetSand = lerpColor(sand, color(150, 130, 105), 0.45);

    // Wet sand under the moving water line
    noStroke();
    fill(wetSand);
    beginShape();
    for (let x = 0; x <= environmentWidth + 12; x += 12) vertex(x, waterEdge(x, tide));
    vertex(environmentWidth, height);
    vertex(0, height);
    endShape(CLOSE);

    // Thin sheet of shallow water washing over the wet sand
    fill(200, 235, 235, 70);
    beginShape();
    for (let x = 0; x <= environmentWidth + 12; x += 12) vertex(x, waterEdge(x, tide) - 14);
    for (let x = environmentWidth + 12; x >= 0; x -= 12) vertex(x, waterEdge(x, tide));
    endShape(CLOSE);

    // Foam
    noFill();
    stroke(255, 250, 240, 90);
    strokeWeight(7);
    beginShape();
    for (let x = 0; x <= environmentWidth + 12; x += 12) vertex(x, waterEdge(x, tide) - 3);
    endShape();

    stroke(255, 252, 245, 220);
    strokeWeight(3);
    beginShape();
    for (let x = 0; x <= environmentWidth + 12; x += 6) {
      vertex(x, waterEdge(x, tide) + noise(x * 0.05, frameCount * 0.02) * 4 - 2);
    }
    endShape();

    // Dry sand
    noStroke();
    fill(sand);
    beginShape();
    for (let x = 0; x <= environmentWidth + 12; x += 12) vertex(x, dryEdge(x));
    vertex(environmentWidth, height);
    vertex(0, height);
    endShape(CLOSE);

    // Sand texture
    fill(lerpColor(sand, color(160, 135, 100), 0.35), 150);
    for (let i = 0; i < 160; i++) {
      const x = (i * 137.5) % environmentWidth;
      const y = 625 + ((i * 71.3) % 92);
      ellipse(x, y, 2, 2);
    }
  }

  function drawShells() {
    const visibility = map(mood, 0, 10, 70, 255);
    for (const shell of shells) shell.display(visibility);
  }

  function drawPalmTree(baseX, baseY, s, lean, phase) {
    const wind = map(heartRate, 50, 130, 0.015, 0.06);
    const swayAmount = map(heartRate, 50, 130, 3, 16);
    const lushness = map(mood, 0, 10, 0, 1);
    const sway = sin(frameCount * wind + phase) * swayAmount;

    const trunkHeight = 360 * s;
    const segments = 18;

    // Trunk: stacked rings that curve with the lean and sway
    noStroke();
    let topX = baseX;
    let topY = baseY;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const px = baseX + (lean * s + sway) * t * t;
      const py = baseY - trunkHeight * t;

      if (i % 2 === 0) fill(140, 105, 70);
      else fill(120, 88, 58);

      ellipse(px, py, (26 - 10 * t) * s, 22 * s);
      topX = px;
      topY = py;
    }

    // Fronds
    const frondColor = lerpColor(color(150, 150, 90), color(45, 130, 75), lushness);
    const frondCount = 6 + round(lushness * 3);
    const frondLength = 115 * s * (0.8 + 0.2 * lushness);

    for (let f = 0; f < frondCount; f++) {
      const baseAngle = map(f, 0, frondCount - 1, PI - 0.15, TWO_PI + 0.15);
      const angle = baseAngle + sin(frameCount * wind * 2 + f + phase) * 0.08 * (swayAmount / 8);

      let prevX = topX;
      let prevY = topY;

      for (let u = 0.08; u <= 1.0; u += 0.08) {
        const px = topX + cos(angle) * frondLength * u;
        const py = topY + sin(angle) * frondLength * u + 0.9 * frondLength * u * u;

        // Spine
        stroke(frondColor);
        strokeWeight(3 * s * (1 - u * 0.6));
        line(prevX, prevY, px, py);

        // Leaflets on either side
        const tx = px - prevX;
        const ty = py - prevY;
        const len = sqrt(tx * tx + ty * ty);
        if (len > 0) {
          const nx = -ty / len;
          const ny = tx / len;
          const leaf = 17 * s * (1 - u * 0.6);
          strokeWeight(1.8 * s);
          stroke(lerpColor(frondColor, color(25, 80, 50), 0.15));
          line(px, py, px + nx * leaf + tx * 0.4, py + ny * leaf + ty * 0.4 + leaf * 0.35);
          line(px, py, px - nx * leaf + tx * 0.4, py - ny * leaf + ty * 0.4 + leaf * 0.35);
        }

        prevX = px;
        prevY = py;
      }
    }

    // Coconuts
    noStroke();
    fill(95, 70, 45);
    ellipse(topX - 8 * s, topY + 8 * s, 14 * s, 14 * s);
    ellipse(topX + 6 * s, topY + 10 * s, 14 * s, 14 * s);
    ellipse(topX - 1 * s, topY + 16 * s, 13 * s, 13 * s);
  }

  // ── Rainforest environment ────────────────────────────────
  // Heart rate → leaf sway, waterfall flow, butterfly + toucan movement
  // Oxygen → mist / fog thickness and strength of the light shafts
  // Breathing → mist bands and light shafts swell and fade with each breath
  // Pain → rain, from a light drizzle to a heavy downpour
  // Mood → lushness: leaf size and colour, flowers in bloom, butterflies
  function drawRainforestEnvironment() {
    pushStyle();
    clip(0, 0, int(environmentWidth), height);

    updateJunglePalette();

    drawJungleBackdrop();
    drawBackgroundTrees();
    drawWaterfall();
    drawJungleFog(map(oxygen, 85, 100, 170, 80));
    drawLightShafts();
    drawMistBands();

    for (const plant of junglePlants) if (plant.far) plant.display();

    drawJungleFog(map(oxygen, 85, 100, 90, 25));

    drawHangingVines();
    drawGiantTrees();
    drawToucan(250, 268);
    drawJaguar(715, 374);
    drawCanopyTop();

    for (const plant of junglePlants) if (!plant.far) plant.display();

    drawButterflies();
    drawRain();

    drawBreathingOverlay();
    drawEnvironmentLabel();

    noClip();
    popStyle();
  }

  function updateJunglePalette() {
    const moodAmount = map(mood, 0, 10, 0, 1);

    jungleWind = map(heartRate, 50, 130, 0.012, 0.05);
    jungleSway = map(heartRate, 50, 130, 0.02, 0.12);
    jungleLush = map(mood, 0, 10, 0.6, 1.0);
    jungleBloom = map(mood, 0, 10, 0.2, 1.0);

    jungleLeafDark = lerpColor(color(48, 70, 52), color(22, 88, 52), moodAmount);
    jungleLeafMid = lerpColor(color(88, 105, 72), color(42, 138, 72), moodAmount);
    jungleLeafLight = lerpColor(color(128, 136, 88), color(110, 185, 82), moodAmount);
    jungleFog = lerpColor(color(150, 165, 160), color(180, 208, 192), map(oxygen, 85, 100, 0, 1));
  }

  function drawJungleBackdrop() {
    const topColor = lerpColor(color(150, 175, 160), color(200, 228, 200), map(oxygen, 85, 100, 0, 1));
    const bottomColor = color(32, 72, 55);
    verticalGradient(0, 0, environmentWidth, height, [[0, topColor], [1, bottomColor]]);

    // Bright gaps in the canopy where sky shows through
    noStroke();
    fill(235, 245, 225, 160);
    ellipse(260, 70, 160, 70);
    ellipse(560, 50, 200, 80);
    ellipse(800, 90, 120, 60);
  }

  function drawBackgroundTrees() {
    noStroke();

    // Distant canopy masses
    fill(lerpColor(jungleLeafDark, jungleFog, 0.45));
    for (let i = 0; i < 12; i++) {
      const x = i * 85 - 20;
      const y = 110 + (i % 3) * 22;
      ellipse(x, y, 170, 120);
    }

    // Distant trunks
    const farBark = lerpColor(color(62, 70, 60), jungleFog, 0.45);
    for (let i = 0; i < 7; i++) {
      const x = 40 + i * 140 + (i % 2) * 35;
      const w = 22 + (i % 3) * 10;
      fill(farBark);
      quad(x - w * 0.45, 120, x + w * 0.45, 120, x + w * 0.6, 600, x - w * 0.6, 600);

      fill(lerpColor(jungleLeafDark, jungleFog, 0.4));
      ellipse(x - 30, 150 + (i % 2) * 20, 120, 80);
      ellipse(x + 35, 140 + (i % 3) * 15, 110, 70);
    }
  }

  function drawWaterfall() {
    const flow = map(heartRate, 50, 130, 3, 8);

    // Rock cliff behind the falls
    noStroke();
    fill(lerpColor(color(72, 80, 76), jungleFog, 0.35));
    beginShape();
    vertex(440, 560);
    vertex(455, 300);
    vertex(490, 215);
    vertex(530, 185);
    vertex(575, 190);
    vertex(615, 225);
    vertex(650, 320);
    vertex(665, 560);
    endShape(CLOSE);

    // Mossy top of the cliff
    fill(lerpColor(jungleLeafMid, jungleFog, 0.4));
    ellipse(500, 205, 90, 40);
    ellipse(600, 208, 90, 40);

    // Falling water
    fill(215, 235, 238, 230);
    rect(522, 195, 54, 310);

    stroke(255, 255, 255, 170);
    strokeWeight(2);
    for (let k = 0; k < 13; k++) {
      const sx = 525 + k * 4;
      for (let j = 0; j < 6; j++) {
        const sy = 195 + ((frameCount * flow + k * 37 + j * 60) % 310);
        line(sx, sy, sx, min(sy + 22, 505));
      }
    }

    // Pool + foam
    noStroke();
    fill(120, 180, 185, 230);
    ellipse(549, 512, 190, 30);
    for (let i = 0; i < 6; i++) {
      const puff = sin(frameCount * 0.08 + i) * 6;
      fill(250, 255, 255, 140);
      ellipse(525 + i * 10, 505 - abs(puff), 30 + puff, 16);
    }
  }

  function drawJungleFog(alpha) {
    noStroke();
    fill(jungleFog, alpha);
    rect(0, 0, environmentWidth, height);
  }

  function drawLightShafts() {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const strength = map(oxygen, 85, 100, 8, 32) * map(mood, 0, 10, 0.7, 1.1);

    noStroke();
    const shaftX = [230, 520, 780];
    for (let i = 0; i < shaftX.length; i++) {
      const shimmer = 0.75 + 0.25 * sin(frameCount * breathingSpeed + i * 1.7);
      fill(255, 248, 210, strength * shimmer);
      const x = shaftX[i];
      quad(x, 40, x + 50, 40, x + 230, 640, x + 90, 640);
    }
  }

  function drawMistBands() {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const density = map(oxygen, 85, 100, 110, 40);

    noStroke();
    for (let i = 0; i < 4; i++) {
      const x = ((frameCount * 0.25 * (i + 1) + i * 320) % (environmentWidth + 600)) - 300;
      const y = 450 + i * 38;
      const breath = 0.65 + 0.35 * sin(frameCount * breathingSpeed + i);
      fill(jungleFog, density * breath);
      ellipse(x, y, 560, 60 + breath * 20);
    }
  }

  function drawHangingVines() {
    const vineX = [175, 420, 700, 850];
    const vineLength = [330, 260, 380, 300];

    for (let v = 0; v < vineX.length; v++) {
      let prevX = vineX[v];
      let prevY = 0;
      for (let i = 1; i <= 24; i++) {
        const t = i / 24.0;
        const x = vineX[v] + sin(t * 3 + v) * 10 * t + sin(frameCount * jungleWind + v) * 60 * jungleSway * t;
        const y = t * vineLength[v];

        stroke(lerpColor(jungleLeafDark, color(60, 50, 35), 0.4));
        strokeWeight(3);
        line(prevX, prevY, x, y);

        if (i % 2 === 0) {
          pushMatrix();
          translate(x, y);
          rotate(i % 4 === 0 ? 2.3 : -2.3);
          noStroke();
          fill(i % 4 === 0 ? jungleLeafMid : jungleLeafLight);
          drawLeafShape(18 * jungleLush, 9 * jungleLush);
          popMatrix();
        }

        prevX = x;
        prevY = y;
      }
    }
  }

  function drawGiantTrees() {
    const bark = lerpColor(color(70, 58, 45), color(88, 72, 52), map(mood, 0, 10, 0, 1));
    const barkDark = lerpColor(bark, color(0), 0.3);

    noStroke();

    // Left trunk with buttress roots
    fill(bark);
    beginShape();
    vertex(0, 0);
    vertex(80, 0);
    vertex(72, 300);
    vertex(86, 560);
    vertex(125, height);
    vertex(0, height);
    endShape(CLOSE);
    triangle(40, 540, 190, height, 60, height);
    fill(barkDark);
    triangle(60, 600, 140, height, 80, height);

    // Branch for the toucan
    fill(bark);
    quad(60, 312, 360, 292, 360, 304, 60, 342);

    // Right trunk
    fill(bark);
    beginShape();
    vertex(environmentWidth - 55, 0);
    vertex(environmentWidth, 0);
    vertex(environmentWidth, height);
    vertex(environmentWidth - 95, height);
    vertex(environmentWidth - 62, 520);
    endShape(CLOSE);

    // Bark texture
    stroke(barkDark);
    strokeWeight(2);
    for (let k = 0; k < 6; k++) {
      const x = 8 + k * 11;
      line(x, 0, x + (k % 2) * 4, height);
      line(environmentWidth - 48 + k * 8, 0, environmentWidth - 52 + k * 8 - (k % 2) * 5, height);
    }

    // Moss
    noStroke();
    fill(jungleLeafMid, 210);
    for (let k = 0; k < 8; k++) {
      ellipse(66 + sin(k * 1.7) * 6, 70 + k * 68, 26, 42);
      ellipse(environmentWidth - 56 + sin(k * 2.3) * 5, 50 + k * 75, 22, 38);
    }
    for (let k = 0; k < 9; k++) {
      const bx = 80 + k * 32;
      ellipse(bx, 312 - (bx - 60) * 0.066, 30, 12);
    }

    // Orchids growing on the left trunk
    const orchidAlpha = map(mood, 0, 10, 50, 255);
    drawOrchid(78, 160, 1.0, orchidAlpha);
    drawOrchid(70, 420, 0.85, orchidAlpha);
    drawOrchid(82, 470, 1.1, orchidAlpha);
    drawOrchid(environmentWidth - 60, 250, 0.9, orchidAlpha);

    // Bromeliad perched on the branch
    branchBromeliad.display();
  }

  function drawCanopyTop() {
    noStroke();

    fill(jungleLeafDark);
    for (let i = 0; i < 15; i++) ellipse(i * 68 - 10, -15 + (i % 3) * 14, 150, 95);

    // Drooping leaves along the top edge
    for (let i = 0; i < 22; i++) {
      const x = i * 43 + 10;
      const a = PI + ((i % 5) - 2) * 0.28 + sin(frameCount * jungleWind + i) * jungleSway * 0.6;

      pushMatrix();
      translate(x, 30 + (i % 4) * 12);
      rotate(a);
      const c = i % 2 === 0 ? jungleLeafDark : jungleLeafMid;
      drawLeafWithRib((70 + (i % 3) * 25) * jungleLush, 30 * jungleLush, c, lerpColor(c, color(220, 235, 200), 0.3));
      popMatrix();
    }
  }

  function drawToucan(x, y) {
    const bobSpeed = map(heartRate, 50, 130, 0.03, 0.09);
    const bob = sin(frameCount * bobSpeed) * 0.18;

    pushMatrix();
    translate(x, y);
    noStroke();

    // Tail
    fill(25, 25, 30);
    quad(-8, 18, 6, 18, 2, 52, -10, 52);

    // Body
    ellipse(0, 0, 34, 54);
    fill(215, 50, 50);
    ellipse(0, 24, 14, 8);

    // Feet gripping the branch
    stroke(90, 110, 150);
    strokeWeight(3);
    line(-4, 24, -6, 31);
    line(5, 24, 6, 31);
    noStroke();

    // Head + beak, which bob together
    pushMatrix();
    translate(4, -16);
    rotate(bob);

    fill(250, 225, 120);
    ellipse(4, 2, 20, 22);
    fill(25, 25, 30);
    ellipse(0, -10, 26, 24);

    fill(90, 170, 220);
    ellipse(7, -11, 10, 10);
    fill(10);
    ellipse(7, -11, 4, 4);

    pushMatrix();
    translate(11, -12);
    fill(245, 160, 40);
    beginShape();
    vertex(0, -6);
    bezierVertex(20, -12, 40, -4, 46, 4);
    bezierVertex(32, 2, 14, 6, 0, 6);
    endShape(CLOSE);
    fill(130, 195, 80);
    ellipse(6, -3, 10, 7);
    fill(205, 45, 45);
    ellipse(44, 3, 6, 5);
    popMatrix();

    popMatrix();
    popMatrix();
  }

  // Jaguar lounging on a branch off the right-hand tree.
  // Breathing → body rises and falls · Heart rate → tail flicks, ear twitches · Mood → sleepier eyes
  function drawJaguar(x, y) {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const breath = (sin(frameCount * breathingSpeed) + 1) / 2;
    const tailSpeed = map(heartRate, 50, 130, 0.03, 0.12);
    const tailFlick = sin(frameCount * tailSpeed) * 12;

    const twitchEvery = int(map(heartRate, 50, 130, 300, 90));
    const earTwitch = frameCount % twitchEvery < 10 ? 0.35 : 0;

    let eyeOpen = map(mood, 0, 10, 0.85, 0.3);
    if (frameCount % 260 < 8) eyeOpen = 0;

    const fur = color(214, 158, 70);
    const furLight = color(242, 218, 165);
    const spot = color(48, 34, 26);
    const rosetteFill = color(188, 128, 55);

    // Branch it lies on
    const bark = lerpColor(color(70, 58, 45), color(88, 72, 52), map(mood, 0, 10, 0, 1));
    noStroke();
    fill(bark);
    quad(environmentWidth - 55, 372, 555, 374, 555, 386, environmentWidth - 55, 412);
    fill(jungleLeafMid, 210);
    for (let k = 0; k < 6; k++) {
      const bx = 575 + k * 48;
      if (bx < x - 95 || bx > x + 85) ellipse(bx, 374, 30, 11);
    }

    pushMatrix();
    translate(x, y);

    // Tail hanging off the back of the branch, tip flicking
    noFill();
    stroke(fur);
    strokeWeight(11);
    strokeCap(ROUND);
    bezier(70, -18, 105, -10, 100, 40, 92 + tailFlick, 78);
    stroke(spot);
    strokeWeight(11);
    const tipX = 92 + tailFlick;
    line(tipX, 78, tipX - tailFlick * 0.08, 86);
    // Tail bands
    strokeWeight(3);
    for (let i = 1; i <= 4; i++) {
      const t = 0.35 + i * 0.13;
      const bxp = bezierPoint(70, 105, 100, tipX, t);
      const byp = bezierPoint(-18, -10, 40, 78, t);
      line(bxp - 5, byp, bxp + 5, byp);
    }

    // Dangling back leg
    noStroke();
    fill(fur);
    quad(32, -22, 60, -22, 58, 42, 42, 42);
    ellipse(50, 44, 22, 14);
    // Dangling front leg
    quad(-58, -18, -36, -18, -40, 38, -54, 38);
    ellipse(-47, 40, 22, 14);
    fill(spot);
    ellipse(48, 10, 5, 4);
    ellipse(54, 24, 4, 4);
    ellipse(-50, 8, 4, 4);
    ellipse(-44, 22, 5, 4);

    // Body, rising and falling with each breath
    pushMatrix();
    translate(0, 0);
    scale(1, 1 + breath * 0.07);
    fill(fur);
    ellipse(0, -21, 152, 44);
    fill(furLight);
    ellipse(-8, -6, 110, 14);

    // Rosettes
    const rosettes = [[-45, -28], [-22, -34], [2, -30], [26, -34], [50, -27], [-32, -16], [-8, -18], [16, -17], [40, -15], [62, -20]];
    for (let i = 0; i < rosettes.length; i++) {
      const [rx, ry] = rosettes[i];
      stroke(spot);
      strokeWeight(2.2);
      fill(rosetteFill);
      ellipse(rx, ry, 13 - (i % 3), 9);
      noStroke();
      fill(spot);
      ellipse(rx + 1, ry, 2.5, 2.5);
    }
    popMatrix();

    // Front paws stretched out on the branch
    noStroke();
    fill(fur);
    ellipse(-100, -6, 40, 13);
    fill(furLight);
    ellipse(-115, -6, 14, 11);

    // Head resting on the paws
    fill(fur);
    ellipse(-88, -27, 50, 42);

    // Ears (one twitches now and then)
    pushMatrix();
    translate(-74, -44);
    rotate(earTwitch);
    fill(fur);
    ellipse(0, -4, 14, 14);
    fill(spot);
    ellipse(0, -4, 7, 7);
    popMatrix();
    fill(fur);
    ellipse(-99, -48, 13, 13);
    fill(spot);
    ellipse(-99, -48, 6, 6);

    // Muzzle
    fill(furLight);
    ellipse(-106, -18, 26, 18);
    fill(130, 75, 65);
    triangle(-116, -24, -108, -24, -112, -19);
    stroke(spot);
    strokeWeight(1.2);
    line(-112, -19, -112, -15);
    noFill();
    arc(-108, -15, 8, 5, 0, PI);

    // Whiskers
    stroke(255, 245, 225, 180);
    strokeWeight(0.8);
    line(-108, -17, -128, -21);
    line(-108, -15, -129, -14);
    line(-106, -16, -126, -9);

    // Head spots
    noStroke();
    fill(spot);
    ellipse(-80, -38, 4, 4);
    ellipse(-72, -30, 4, 3);
    ellipse(-86, -42, 3, 3);
    ellipse(-70, -20, 5, 4);

    // Eye
    if (eyeOpen > 0.05) {
      fill(232, 190, 60);
      ellipse(-97, -31, 10, 7 * eyeOpen);
      fill(spot);
      ellipse(-97, -31, 2.2, 6 * eyeOpen);
    }
    stroke(spot);
    strokeWeight(1.5);
    line(-102, -31 - 3.5 * eyeOpen, -92, -31 - 3.5 * eyeOpen);

    strokeCap(SQUARE);
    popMatrix();
  }

  function drawButterflies() {
    const alpha = map(mood, 0, 10, 90, 255);
    const visible = round(map(mood, 0, 10, 1, butterflies.length));

    for (let i = 0; i < butterflies.length; i++) {
      const b = butterflies[i];
      b.update();
      if (i < visible) b.display(alpha);
    }
  }

  function drawRain() {
    const dropCount = int(map(pain, 0, 10, 30, 320));
    const alpha = map(pain, 0, 10, 60, 140);

    stroke(215, 232, 228, alpha);
    strokeWeight(1.2);
    for (let i = 0; i < dropCount; i++) {
      const speed = 9 + (i % 5);
      const rx = ((i * 47.3 + frameCount * 1.5) % (environmentWidth + 40)) - 20;
      const ry = ((i * 83.7 + frameCount * speed) % (height + 40)) - 20;
      line(rx, ry, rx - 2, ry + 14);
    }
  }

  function drawOrchid(x, y, s, alpha) {
    pushMatrix();
    translate(x, y);
    scale(s);
    noStroke();

    fill(235, 150, 210, alpha);
    for (let k = 0; k < 5; k++) {
      pushMatrix();
      rotate((k * TWO_PI) / 5);
      ellipse(0, -7, 7, 12);
      popMatrix();
    }

    fill(200, 70, 150, alpha);
    ellipse(0, 4, 7, 7);
    fill(250, 230, 120, alpha);
    ellipse(0, 0, 4, 4);
    popMatrix();
  }

  // ── Leaf shapes (rainforest): drawn pointing up (−y) from their base at (0, 0) ──
  function drawLeafShape(L, W) {
    beginShape();
    vertex(0, 0);
    bezierVertex(W * 0.6, -L * 0.15, W * 0.55, -L * 0.75, 0, -L);
    bezierVertex(-W * 0.55, -L * 0.75, -W * 0.6, -L * 0.15, 0, 0);
    endShape(CLOSE);
  }

  function drawLeafWithRib(L, W, c, rib) {
    noStroke();
    fill(c);
    drawLeafShape(L, W);

    stroke(rib);
    strokeWeight(max(1, L * 0.015));
    line(0, 0, 0, -L * 0.92);
    for (let v = 0; v < 4; v++) {
      const u = 0.2 + v * 0.18;
      line(0, -L * u, W * 0.28, -L * (u + 0.1));
      line(0, -L * u, -W * 0.28, -L * (u + 0.1));
    }
    noStroke();
  }

  const monsteraHalfWidth = (u, W) => W * 0.5 * sin(PI * (0.12 + 0.88 * u));

  function drawMonsteraLeaf(L, W, c, rib) {
    const lobes = 6;

    noStroke();
    fill(c);
    beginShape();
    vertex(0, 0);
    for (let k = 0; k < lobes; k++) {
      const uA = (k + (k === 0 ? 0.08 : 0.14)) / lobes;
      const uM = (k + 0.48) / lobes;
      const uB = (k + 0.76) / lobes;
      const uS = (k + 0.97) / lobes;
      vertex(monsteraHalfWidth(uA, W), -L * uA);
      vertex(monsteraHalfWidth(uM, W) * 1.04, -L * uM);
      vertex(monsteraHalfWidth(uB, W), -L * uB);
      if (k < lobes - 1) vertex(monsteraHalfWidth(uS, W) * 0.22, -L * uS);
    }
    vertex(0, -L);
    for (let k = lobes - 1; k >= 0; k--) {
      const uA = (k + (k === 0 ? 0.08 : 0.14)) / lobes;
      const uM = (k + 0.48) / lobes;
      const uB = (k + 0.76) / lobes;
      const uS = (k + 0.97) / lobes;
      if (k < lobes - 1) vertex(-monsteraHalfWidth(uS, W) * 0.22, -L * uS);
      vertex(-monsteraHalfWidth(uB, W), -L * uB);
      vertex(-monsteraHalfWidth(uM, W) * 1.04, -L * uM);
      vertex(-monsteraHalfWidth(uA, W), -L * uA);
    }
    endShape(CLOSE);

    stroke(rib);
    strokeWeight(max(1, L * 0.02));
    line(0, 0, 0, -L * 0.95);
    strokeWeight(max(1, L * 0.01));
    for (let k = 0; k < lobes - 1; k++) {
      const u = (k + 0.5) / lobes;
      line(0, -L * (u - 0.05), monsteraHalfWidth(u, W) * 0.8, -L * u);
      line(0, -L * (u - 0.05), -monsteraHalfWidth(u, W) * 0.8, -L * u);
    }
    noStroke();
  }

  function drawBananaLeaf(L, W, bend, c, rib, tearSeed) {
    const n = 14;
    const tearRight = 4 + (tearSeed % 5);
    const tearLeft = 6 + ((tearSeed * 3) % 5);

    noStroke();
    fill(c);
    beginShape();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      let w = W * 0.5 * sin(PI * pow(u, 0.7));
      if (i === tearRight) w *= 0.15;
      vertex(bend * L * u * u + w, -L * u);
    }
    for (let i = n; i >= 0; i--) {
      const u = i / n;
      let w = W * 0.5 * sin(PI * pow(u, 0.7));
      if (i === tearLeft) w *= 0.15;
      vertex(bend * L * u * u - w, -L * u);
    }
    endShape(CLOSE);

    noFill();
    stroke(rib);
    strokeWeight(max(1, L * 0.012));
    beginShape();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      vertex(bend * L * u * u, -L * u);
    }
    endShape();
    noStroke();
  }

  function drawHeartLeaf(L, W, c, rib) {
    noStroke();
    fill(c);
    beginShape();
    vertex(0, -L * 0.12);
    bezierVertex(W * 0.3, L * 0.08, W * 0.62, -L * 0.05, W * 0.5, -L * 0.45);
    bezierVertex(W * 0.38, -L * 0.72, W * 0.12, -L * 0.9, 0, -L);
    bezierVertex(-W * 0.12, -L * 0.9, -W * 0.38, -L * 0.72, -W * 0.5, -L * 0.45);
    bezierVertex(-W * 0.62, -L * 0.05, -W * 0.3, L * 0.08, 0, -L * 0.12);
    endShape(CLOSE);

    stroke(rib);
    strokeWeight(max(1, L * 0.018));
    line(0, -L * 0.12, 0, -L * 0.95);
    strokeWeight(max(1, L * 0.01));
    for (let v = 0; v < 4; v++) {
      const u = 0.2 + v * 0.17;
      line(0, -L * u, W * 0.36, -L * (u + 0.12));
      line(0, -L * u, -W * 0.36, -L * (u + 0.12));
    }
    noStroke();
  }

  function drawFernFrond(a, L, c, s) {
    let px = 0;
    let py = 0;
    strokeCap(ROUND);

    for (let u = 0.07; u <= 1.0; u += 0.07) {
      const nx = cos(a) * L * u;
      const ny = sin(a) * L * u + 0.65 * L * u * u;

      stroke(c);
      strokeWeight(max(1, 2.5 * s * (1 - u * 0.6)));
      line(px, py, nx, ny);

      const tx = nx - px;
      const ty = ny - py;
      const len = sqrt(tx * tx + ty * ty);
      if (len > 0) {
        const ox = -ty / len;
        const oy = tx / len;
        const leaf = 18 * s * (1 - u * 0.65) * jungleLush;
        strokeWeight(max(1.5, 4.5 * s * (1 - u * 0.5)));
        line(nx, ny, nx + ox * leaf + tx * 0.5, ny + oy * leaf + ty * 0.5);
        line(nx, ny, nx - ox * leaf + tx * 0.5, ny - oy * leaf + ty * 0.5);
      }

      px = nx;
      py = ny;
    }
  }

  // ── Navigation tabs ───────────────────────────────────────
  function drawNavigationTabs() {
    const tabY = 16;
    const tabW = 132;
    const tabH = 38;
    const gap = 8;
    const totalW = tabW * 4 + gap * 3;
    const startX = width / 2 - totalW / 2;

    drawTab(startX, tabY, tabW, tabH, 'HOME', 0);
    drawTab(startX + (tabW + gap), tabY, tabW, tabH, 'MOUNTAIN', 1);
    drawTab(startX + (tabW + gap) * 2, tabY, tabW, tabH, 'BEACH', 2);
    drawTab(startX + (tabW + gap) * 3, tabY, tabW, tabH, 'RAINFOREST', 3);
  }

  function drawTab(x, y, w, h, label, destination) {
    const hovering = insideRect(x, y, w, h);
    noStroke();

    if (currentScreen === destination) fill(45, 112, 114, 235);
    else if (hovering) fill(255, 245);
    else fill(244, 239, 222, 220);

    rect(x, y, w, h, 12);

    if (currentScreen === destination) fill(255);
    else fill(48, 68, 70);

    textAlign(CENTER, CENTER);
    textSize(11);
    text(label, x + w / 2, y + h / 2 - 1);
  }

  function insideRect(x, y, w, h) {
    if (!attached) return false;   // no hover effects while it hangs on the wall
    return mouseX() >= x && mouseX() <= x + w && mouseY() >= y && mouseY() <= y + h;
  }

  function switchScreen(destination) {
    if (destination === currentScreen) return;

    // Stop mountain audio before changing scenes.
    if (audioReady) {
      natureSound.pause();
      stopSound(birdSound);
    }

    currentScreen = destination;

    // Only the mountain scene has audio.
    if (currentScreen === 1 && soundOn && audioReady && attached) {
      loopSound(natureSound);
      nextBirdChirp = millis() + int(random(1500, 4500));
    }
  }

  function checkNavigationTabs() {
    const tabY = 16;
    const tabW = 132;
    const tabH = 38;
    const gap = 8;
    const totalW = tabW * 4 + gap * 3;
    const startX = width / 2 - totalW / 2;

    for (let i = 0; i < 4; i++) {
      const tabX = startX + i * (tabW + gap);
      if (insideRect(tabX, tabY, tabW, tabH)) {
        switchScreen(i);
        return true;
      }
    }
    return false;
  }

  // ── Patient data ──────────────────────────────────────────
  function updateData() {
    heartRate = sliders[0].value;
    oxygen = sliders[1].value;
    respiration = sliders[2].value;
    pain = sliders[3].value;
    mood = sliders[4].value;
  }

  // ── Mountain environment ──────────────────────────────────
  function drawEnvironment() {
    pushStyle();
    clip(0, 0, int(environmentWidth), height);

    drawSky();
    drawSun();
    drawClouds();
    drawBirds();
    drawMountains();
    drawWater();
    drawLandscape();
    drawDistantFlowers();
    drawPlants();
    drawFlowers();

    fox.update();
    fox.display();

    drawParticles();
    drawBreathingOverlay();
    drawEnvironmentLabel();

    noClip();
    popStyle();
  }

  function drawSky() {
    const oxygenClarity = map(oxygen, 85, 100, 0, 1);
    const moodLight = map(mood, 0, 10, 0, 1);
    const painWarmth = map(pain, 0, 10, 0, 1);

    const topColor = lerpColor(color(75, 90, 135), color(95, 185, 235), oxygenClarity);
    let bottomColor = lerpColor(color(205, 135, 125), color(235, 220, 180), moodLight);
    bottomColor = lerpColor(bottomColor, color(245, 155, 120), painWarmth * 0.45);

    verticalGradient(0, 0, environmentWidth, height, [[0, topColor], [1, bottomColor]]);

    const haze = map(oxygen, 85, 100, 120, 0);
    noStroke();
    fill(240, 245, 255, haze);
    rect(0, 0, environmentWidth, height);
  }

  function drawSun() {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const breathPulse = sin(frameCount * breathingSpeed);
    const sunSize = 105 + breathPulse * 12;
    const sunBrightness = map(mood, 0, 10, 150, 255);

    noStroke();
    for (let radius = 170; radius > sunSize; radius -= 12) {
      const alpha = map(radius, sunSize, 170, 25, 0);
      fill(255, 220, 145, alpha);
      ellipse(environmentWidth * 0.74, 145, radius, radius);
    }

    fill(255, sunBrightness, 150);
    ellipse(environmentWidth * 0.74, 145, sunSize, sunSize);
  }

  function drawClouds() {
    const windSpeed = map(heartRate, 50, 130, 0.15, 2.3);
    const cloudOpacity = map(oxygen, 85, 100, 185, 75);
    for (const cloud of clouds) {
      cloud.update(windSpeed);
      cloud.display(cloudOpacity);
    }
  }

  function drawBirds() {
    const birdSpeed = map(heartRate, 50, 130, 1.2, 3.6);
    const visibility = map(mood, 0, 10, 80, 225);
    for (const bird of birds) {
      bird.update(birdSpeed);
      bird.display(visibility);
    }
  }

  function drawMountains() {
    noStroke();

    fill(95, 115, 130, 145);
    beginShape();
    vertex(0, 400);
    vertex(100, 285);
    vertex(210, 395);
    vertex(335, 245);
    vertex(485, 400);
    vertex(620, 275);
    vertex(770, 400);
    vertex(environmentWidth, 300);
    vertex(environmentWidth, 490);
    vertex(0, 490);
    endShape(CLOSE);

    fill(70, 95, 105, 175);
    beginShape();
    vertex(0, 440);
    vertex(150, 340);
    vertex(290, 445);
    vertex(450, 325);
    vertex(610, 440);
    vertex(760, 350);
    vertex(environmentWidth, 420);
    vertex(environmentWidth, 510);
    vertex(0, 510);
    endShape(CLOSE);
  }

  function drawWater() {
    const waveEnergy = map(heartRate, 50, 130, 2, 15);
    const waveSpeed = map(heartRate, 50, 130, 0.012, 0.045);
    const calmness = map(mood, 0, 10, 0, 1);

    const waterColor = lerpColor(color(65, 85, 110), color(55, 155, 180), calmness);

    noStroke();
    fill(waterColor);
    rect(0, 490, environmentWidth, 150);

    stroke(225, 245, 250, 80);
    strokeWeight(2);
    noFill();

    for (let row = 0; row < 8; row++) {
      beginShape();
      for (let x = 0; x <= environmentWidth; x += 8) {
        const wave = sin(x * 0.018 + frameCount * waveSpeed + row) * waveEnergy;
        const y = 505 + row * 17 + wave;
        vertex(x, y);
      }
      endShape();
    }
  }

  function drawLandscape() {
    noStroke();
    const moodGrowth = map(mood, 0, 10, 0.65, 1);

    fill(50, 105, 85);
    beginShape();
    vertex(0, 575);
    vertex(120, 545);
    vertex(260, 580);
    vertex(400, 550);
    vertex(540, 590);
    vertex(700, 555);
    vertex(environmentWidth, 585);
    vertex(environmentWidth, height);
    vertex(0, height);
    endShape(CLOSE);

    fill(65, 135, 95);
    beginShape();
    vertex(0, 625);
    vertex(150, 585);
    vertex(300, 620);
    vertex(460, 580);
    vertex(650, 630);
    vertex(environmentWidth, 590);
    vertex(environmentWidth, height);
    vertex(0, height);
    endShape(CLOSE);

    fill(45, 115, 75);
    rect(0, height - 45 * moodGrowth, environmentWidth, 55);
  }

  function drawDistantFlowers() {
    const visibility = map(mood, 0, 10, 25, 190);
    noStroke();

    for (let i = 0; i < 90; i++) {
      const x = noise(i * 4.7) * environmentWidth;
      const y = 570 + noise(i * 8.1) * 95;
      const flowerSize = 2 + noise(i * 2.3) * 4;

      if (i % 4 === 0) fill(255, 194, 174, visibility);
      else if (i % 4 === 1) fill(245, 220, 130, visibility);
      else if (i % 4 === 2) fill(210, 185, 235, visibility);
      else fill(240, 245, 220, visibility);

      ellipse(x, y, flowerSize, flowerSize);
    }
  }

  function drawPlants() {
    const growth = map(mood, 0, 10, 0.35, 1);
    const wind = map(heartRate, 50, 130, 0.01, 0.08);

    strokeWeight(3);

    for (let i = 0; i < 34; i++) {
      const x = 20 + i * 28;
      const plantHeight = (30 + noise(i * 0.3) * 60) * growth;
      const sway = sin(frameCount * wind + i * 0.7) * map(heartRate, 50, 130, 2, 15);

      const baseY = height;
      const topX = x + sway;
      const topY = baseY - plantHeight;

      stroke(35, 95, 65);
      line(x, baseY, topX, topY);

      noStroke();
      const flowerVisibility = map(mood, 0, 10, 20, 230);
      fill(255, 190, 155, flowerVisibility);
      ellipse(topX, topY, 9 + growth * 8, 9 + growth * 8);
      fill(255, 225, 130, flowerVisibility);
      ellipse(topX, topY, 4, 4);
    }
  }

  function drawFlowers() {
    for (const flower of flowers) flower.display();
  }

  function drawParticles() {
    const particleVisibility = map(pain, 0, 10, 45, 210);
    const particleSpeed = map(heartRate, 50, 130, 0.15, 1.1);
    for (const particle of particles) {
      particle.update(particleSpeed);
      particle.display(particleVisibility);
    }
  }

  function drawBreathingOverlay() {
    const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
    const breath = (sin(frameCount * breathingSpeed) + 1) / 2;
    noStroke();
    fill(245, 250, 255, breath * 14);
    rect(0, 0, environmentWidth, height);
  }

  function drawEnvironmentLabel() {
    fill(255, 245);
    textAlign(LEFT, TOP);
    textSize(28);
    text('PORTAL', 34, 30);

    textSize(12);
    fill(255, 220);
    text('A responsive patient environment', 35, 66);
  }

  // ── Control panel ─────────────────────────────────────────
  function drawControlPanel() {
    noStroke();
    fill(235, 232, 222);
    rect(environmentWidth, 0, width - environmentWidth, height);

    fill(35, 48, 58);
    textAlign(LEFT, TOP);
    textSize(25);
    text('PORTAL', environmentWidth + 35, 32);

    textSize(13);
    fill(75, 85, 90);
    text('PATIENT ENVIRONMENT CONTROLS', environmentWidth + 35, 68);

    fill(95, 100, 100);
    textSize(12);
    text('Move the sliders to see how patient data\nchanges the surrounding environment.', environmentWidth + 35, 95);

    for (const slider of sliders) slider.display();

    fill(75, 85, 90);
    textSize(11);
    textAlign(LEFT, TOP);
    text('R = Reset values     M = Sound on/off', environmentWidth + 35, height - 32);

    stroke(190, 188, 180);
    line(environmentWidth, 0, environmentWidth, height);
  }

  // ── Mouse controls ────────────────────────────────────────
  p.mousePressed = () => {
    if (checkNavigationTabs()) return;

    if (currentScreen === 0) {
      if (insideRect(95, 225, 310, 350)) switchScreen(1);
      else if (insideRect(445, 225, 310, 350)) switchScreen(2);
      else if (insideRect(795, 225, 310, 350)) switchScreen(3);
    } else if (currentScreen >= 1) {
      for (const slider of sliders) slider.checkPressed();
    }
  };

  p.mouseDragged = () => {
    if (currentScreen >= 1) for (const slider of sliders) slider.drag();
  };

  p.mouseReleased = () => {
    for (const slider of sliders) slider.dragging = false;
  };

  // ── Keyboard controls ─────────────────────────────────────
  p.keyPressed = () => {
    const key = p.key;
    if (key === 'r' || key === 'R') {
      sliders[0].setValue(75);
      sliders[1].setValue(98);
      sliders[2].setValue(15);
      sliders[3].setValue(3);
      sliders[4].setValue(7);
    }

    if (key === 'm' || key === 'M') {
      if (audioReady) {
        soundOn = !soundOn;
        if (soundOn && currentScreen === 1) {
          loopSound(natureSound);
          nextBirdChirp = millis() + int(random(1000, 3500));
        } else {
          natureSound.pause();
          stopSound(birdSound);
        }
      }
    }

    if (key === '0') switchScreen(0);
    if (key === '1') switchScreen(1);
    if (key === '2') switchScreen(2);
    if (key === '3') switchScreen(3);
  };

  // ── Slider ────────────────────────────────────────────────
  class Slider {
    constructor(x, y, sliderWidth, minValue, maxValue, startValue, label, unit) {
      this.x = x;
      this.y = y;
      this.sliderWidth = sliderWidth;
      this.minValue = minValue;
      this.maxValue = maxValue;
      this.value = startValue;
      this.label = label;
      this.unit = unit;
      this.dragging = false;
    }

    display() {
      const { x, y, sliderWidth, minValue, maxValue, value } = this;
      const handleX = map(value, minValue, maxValue, x, x + sliderWidth);

      fill(45, 55, 62);
      textAlign(LEFT, BOTTOM);
      textSize(14);
      text(this.label, x, y - 18);

      textAlign(RIGHT, BOTTOM);
      fill(65, 75, 80);
      const formattedValue = maxValue <= 10 ? nf(value, 0, 1) : String(round(value));
      text(formattedValue + ' ' + this.unit, x + sliderWidth, y - 18);

      stroke(175, 175, 168);
      strokeWeight(6);
      line(x, y, x + sliderWidth, y);

      stroke(80, 145, 145);
      line(x, y, handleX, y);

      noStroke();
      if (this.dragging) {
        fill(55, 115, 118);
        ellipse(handleX, y, 24, 24);
      } else {
        fill(70, 130, 132);
        ellipse(handleX, y, 19, 19);
      }

      fill(110, 115, 115);
      textSize(10);
      textAlign(LEFT, TOP);
      text(nf(minValue, 0, 0), x, y + 13);
      textAlign(RIGHT, TOP);
      text(nf(maxValue, 0, 0), x + sliderWidth, y + 13);
    }

    checkPressed() {
      const mx = mouseX(), my = mouseY();
      if (mx >= this.x - 10 && mx <= this.x + this.sliderWidth + 10 && my >= this.y - 18 && my <= this.y + 18) {
        this.dragging = true;
        this.updateFromMouse();
      }
    }

    drag() {
      if (this.dragging) this.updateFromMouse();
    }

    updateFromMouse() {
      const constrainedX = constrain(mouseX(), this.x, this.x + this.sliderWidth);
      this.value = map(constrainedX, this.x, this.x + this.sliderWidth, this.minValue, this.maxValue);
    }

    setValue(newValue) {
      this.value = constrain(newValue, this.minValue, this.maxValue);
    }
  }

  // ── Cloud ─────────────────────────────────────────────────
  class Cloud {
    constructor(x, y, cloudSize) {
      this.x = x;
      this.y = y;
      this.cloudSize = cloudSize;
    }

    update(speed) {
      this.x += speed;
      if (this.x > environmentWidth + this.cloudSize) {
        this.x = -this.cloudSize;
        this.y = random(70, 290);
      }
    }

    display(opacity) {
      const { x, y, cloudSize } = this;
      noStroke();
      fill(245, 248, 250, opacity);
      ellipse(x, y, cloudSize, cloudSize * 0.38);
      ellipse(x - cloudSize * 0.22, y + 4, cloudSize * 0.55, cloudSize * 0.32);
      ellipse(x + cloudSize * 0.25, y + 5, cloudSize * 0.62, cloudSize * 0.35);
      ellipse(x, y - cloudSize * 0.12, cloudSize * 0.5, cloudSize * 0.44);
    }
  }

  // ── Bird ──────────────────────────────────────────────────
  class Bird {
    constructor(x, y, birdScale) {
      this.x = x;
      this.y = y;
      this.birdScale = birdScale;
      this.flapOffset = random(TWO_PI);
      this.verticalOffset = random(1000);
    }

    update(speed) {
      this.x += speed * this.birdScale;
      this.y += sin(frameCount * 0.015 + this.verticalOffset) * 0.12;
      if (this.x > environmentWidth + 40) {
        this.x = -40;
        this.y = random(105, 280);
      }
    }

    display(visibility) {
      const { x, y, birdScale } = this;
      const wingMotion = sin(frameCount * 0.18 + this.flapOffset) * 7 * birdScale;

      stroke(55, 68, 75, visibility);
      strokeWeight(2.5 * birdScale);
      noFill();
      arc(x - 7 * birdScale, y, 16 * birdScale, 10 * birdScale + wingMotion, PI, TWO_PI);
      arc(x + 7 * birdScale, y, 16 * birdScale, 10 * birdScale + wingMotion, PI, TWO_PI);
    }
  }

  // ── Glow particle ─────────────────────────────────────────
  class GlowParticle {
    constructor() {
      this.reset();
      this.y = random(400, height);
    }

    reset() {
      this.x = random(environmentWidth);
      this.y = height + random(20, 150);
      this.particleSize = random(2, 8);
      this.seed = random(1000);
      this.direction = random(-1, 1);
    }

    update(speed) {
      this.y -= speed;
      this.x += sin(frameCount * 0.02 + this.seed) * 0.4 + this.direction * 0.1;
      if (this.y < 350) this.reset();
    }

    display(visibility) {
      noStroke();
      fill(255, 225, 135, visibility * 0.18);
      ellipse(this.x, this.y, this.particleSize * 4, this.particleSize * 4);
      fill(255, 235, 160, visibility);
      ellipse(this.x, this.y, this.particleSize, this.particleSize);
    }
  }

  // ── Flower ────────────────────────────────────────────────
  class Flower {
    constructor(x, y, flowerScale, flowerType) {
      this.x = x;
      this.y = y;
      this.flowerScale = flowerScale;
      this.flowerType = flowerType;
      this.swaySeed = random(1000);
    }

    display() {
      const { x, y, flowerScale, flowerType } = this;
      const growth = map(mood, 0, 10, 0.35, 1);
      const windStrength = map(heartRate, 50, 130, 1, 10);
      const sway = sin(frameCount * 0.025 + this.swaySeed) * windStrength;

      const stemHeight = 24 * flowerScale * growth;
      const flowerX = x + sway;
      const flowerY = y - stemHeight;

      stroke(42, 105, 68);
      strokeWeight(2);
      line(x, y, flowerX, flowerY);

      noStroke();
      fill(65, 130, 80, 180);
      ellipse(x - 3, y - stemHeight * 0.45, 9 * flowerScale, 5 * flowerScale);
      ellipse(x + 4, y - stemHeight * 0.65, 9 * flowerScale, 5 * flowerScale);

      const visibility = map(mood, 0, 10, 45, 255);
      let petalColor;
      if (flowerType === 0) petalColor = color(255, 183, 166, visibility);
      else if (flowerType === 1) petalColor = color(233, 195, 245, visibility);
      else if (flowerType === 2) petalColor = color(255, 233, 145, visibility);
      else petalColor = color(242, 244, 231, visibility);

      this.drawFlowerHead(flowerX, flowerY, petalColor);
    }

    drawFlowerHead(flowerX, flowerY, petalColor) {
      const petalSize = 8 * this.flowerScale;
      fill(petalColor);
      ellipse(flowerX - petalSize * 0.5, flowerY, petalSize, petalSize);
      ellipse(flowerX + petalSize * 0.5, flowerY, petalSize, petalSize);
      ellipse(flowerX, flowerY - petalSize * 0.5, petalSize, petalSize);
      ellipse(flowerX, flowerY + petalSize * 0.5, petalSize, petalSize);

      fill(250, 210, 95);
      ellipse(flowerX, flowerY, petalSize * 0.7, petalSize * 0.7);
    }
  }

  // ── Fox ───────────────────────────────────────────────────
  class Fox {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.speed = 0;
      this.foxScale = 1.05;
    }

    update() {
      // Moves faster with a higher heart rate
      this.speed = map(heartRate, 50, 130, 2.3, 5.6);
      this.x += this.speed;
      if (this.x > environmentWidth + 150) this.x = -150;
    }

    display() {
      pushMatrix();
      translate(this.x, this.y);
      scale(this.foxScale);

      const walkCycle = sin(frameCount * 0.18 * this.speed);
      const bodyBounce = abs(walkCycle) * 2.5;
      translate(0, -bodyBounce);

      this.drawFoxTail(walkCycle);
      this.drawFoxBody();
      this.drawFoxLegs(walkCycle);
      this.drawFoxHead();
      this.drawFoxFace();

      popMatrix();
    }

    drawFoxTail(walkCycle) {
      pushMatrix();
      translate(-34, -14);
      rotate(radians(-18 + walkCycle * 8));
      noStroke();
      fill(190, 75, 42);
      ellipse(-20, 0, 68, 28);
      fill(244, 226, 197);
      ellipse(-47, 1, 25, 21);
      popMatrix();
    }

    drawFoxBody() {
      noStroke();
      fill(198, 78, 42);
      ellipse(0, -20, 76, 40);
      fill(232, 208, 176);
      ellipse(13, -15, 38, 24);
    }

    drawFoxLegs(walkCycle) {
      stroke(128, 63, 45);
      strokeWeight(7);
      strokeCap(ROUND);

      const frontLegOffset = walkCycle * 8;
      const backLegOffset = -walkCycle * 8;

      line(22, -11, 25 + frontLegOffset, 12);
      line(7, -10, 8 - frontLegOffset, 12);
      line(-21, -10, -20 + backLegOffset, 12);
      line(-34, -11, -31 - backLegOffset, 12);

      strokeWeight(5);
      line(25 + frontLegOffset, 12, 33 + frontLegOffset, 12);
      line(8 - frontLegOffset, 12, 16 - frontLegOffset, 12);
      line(-20 + backLegOffset, 12, -12 + backLegOffset, 12);
      line(-31 - backLegOffset, 12, -23 - backLegOffset, 12);

      strokeCap(SQUARE);
    }

    drawFoxHead() {
      noStroke();
      fill(198, 78, 42);
      ellipse(35, -39, 42, 38);
      triangle(22, -53, 25, -77, 36, -55);
      triangle(42, -56, 53, -75, 56, -49);

      fill(244, 226, 197);
      triangle(28, -42, 56, -41, 47, -25);
      ellipse(43, -34, 26, 22);

      fill(110, 58, 49);
      triangle(26, -55, 28, -68, 34, -56);
      triangle(45, -57, 52, -67, 53, -53);
    }

    drawFoxFace() {
      fill(35, 34, 32);
      ellipse(39, -42, 4, 5);
      ellipse(50, -42, 4, 5);
      ellipse(55, -32, 5, 4);

      stroke(90, 56, 45);
      strokeWeight(1.5);
      noFill();
      arc(49, -29, 12, 8, radians(10), radians(150));
    }
  }

  // ── Sea life (beach) ──────────────────────────────────────
  // Whale: surfaces and spouts in time with the breathing rate.
  // Dolphin: leaps more often as mood rises; jumps faster with heart rate.
  function drawSeaLife() {
    whale.update();
    whale.display();

    dolphin.update();
    dolphin.display();

    // Spray from the whale's blow and the dolphin's splashes
    noStroke();
    for (let i = spray.length - 1; i >= 0; i--) {
      const drop = spray[i];
      drop.update();
      if (drop.isDead()) spray.splice(i, 1);
      else drop.display();
    }
  }

  class SprayDrop {
    constructor(x, y, vx, vy, gravity, dropSize, life, floorY) {
      Object.assign(this, { x, y, vx, vy, gravity, dropSize, life, maxLife: life, floorY });
    }

    update() {
      this.x += this.vx;
      this.y += this.vy;
      this.vy += this.gravity;
      this.vx *= 0.98;
      this.life--;
    }

    isDead() {
      return this.life <= 0 || (this.vy > 0 && this.y > this.floorY);
    }

    display() {
      fill(245, 250, 255, 210 * (this.life / this.maxLife));
      ellipse(this.x, this.y, this.dropSize, this.dropSize);
    }
  }

  class Whale {
    constructor(x) {
      this.x = x;
      this.y = BEACH_HORIZON + 12;
      this.whaleScale = 0.9;
    }

    breathPhase() {
      const breathingSpeed = map(respiration, 8, 30, 0.02, 0.07);
      return frameCount * breathingSpeed;
    }

    // 0 = fully under, 1 = fully surfaced. Rises and sinks with each breath.
    surfaced() {
      return constrain((sin(this.breathPhase()) + 0.3) / 1.3, 0, 1);
    }

    update() {
      // Drifts slowly to the left, far out at sea.
      this.x -= 0.12;
      if (this.x < -80) this.x = environmentWidth + 80;

      // Exhale: spout at the top of every breath.
      if (sin(this.breathPhase()) > 0.9) {
        const s = this.whaleScale;
        const rise = this.surfaced() * 14;
        const holeX = this.x - 18 * s;
        const holeY = this.y - s * (1 + rise);
        for (let i = 0; i < 3; i++) {
          spray.push(new SprayDrop(holeX + random(-1.5, 1.5), holeY, random(-0.35, 0.35), random(-2.7, -1.7) * s,
            0.06, random(2, 4), random(35, 55), this.y));
        }
      }
    }

    display() {
      const { x, y } = this;
      const s = this.whaleScale;
      const rise = this.surfaced() * 14;

      // Only the part above the waterline is visible.
      clip(0, 0, int(environmentWidth), int(y));

      noStroke();
      fill(55, 70, 85);
      ellipse(x, y + 12 * s - rise * s, 84 * s, 26 * s);
      // Small dorsal fin toward the back
      triangle(x + 18 * s, y - rise * s + 1 * s, x + 26 * s, y - rise * s - 6 * s, x + 28 * s, y - rise * s + 2 * s);
      // Highlight along the back
      fill(85, 105, 120, 160);
      ellipse(x - 6 * s, y + 3 * s - rise * s, 46 * s, 5 * s);

      clip(0, 0, int(environmentWidth), height);

      // Ripple where the back meets the water
      if (rise > 1) {
        noFill();
        stroke(235, 248, 250, 90 * this.surfaced());
        strokeWeight(1.5);
        ellipse(x, y, 100 * s, 5);
      }
    }
  }

  class Dolphin {
    constructor() {
      this.startX = 0;
      this.baseY = 0;
      this.dolphinScale = 1;
      this.direction = 1;
      this.jumping = false;
      this.t = 0;
      this.waitFrames = 60;
      this.jumpsLeftInRun = 0;
    }

    jumpLength() { return 150 * this.dolphinScale; }
    jumpHeight() { return 70 * this.dolphinScale; }

    startNewRun() {
      this.direction = random(1) < 0.5 ? 1 : -1;
      this.baseY = BEACH_HORIZON + random(40, 80);
      this.dolphinScale = map(this.baseY, BEACH_HORIZON + 40, BEACH_HORIZON + 80, 0.55, 0.8);

      const span = this.jumpLength() * 3.5;
      if (this.direction === 1) this.startX = random(60, environmentWidth - 60 - span);
      else this.startX = random(60 + span, environmentWidth - 60);

      this.jumpsLeftInRun = int(random(1, 4));
      this.beginJump();
    }

    beginJump() {
      this.jumping = true;
      this.t = 0;
      this.splash(this.startX);
    }

    splash(splashX) {
      for (let i = 0; i < 14; i++) {
        spray.push(new SprayDrop(splashX + random(-4, 4), this.baseY, random(-1.0, 1.0), random(-2.2, -0.8) * this.dolphinScale,
          0.09, random(1.5, 3.2), random(20, 35), this.baseY + 2));
      }
    }

    update() {
      if (!this.jumping) {
        this.waitFrames--;
        if (this.waitFrames <= 0) {
          if (this.jumpsLeftInRun > 0) this.beginJump();
          else this.startNewRun();
        }
        return;
      }

      this.t += map(heartRate, 50, 130, 0.012, 0.03);

      if (this.t >= 1) {
        this.jumping = false;
        this.startX += this.jumpLength() * this.direction;
        this.splash(this.startX);
        this.jumpsLeftInRun--;

        if (this.jumpsLeftInRun > 0) {
          // Short underwater glide before the next leap in this run
          this.waitFrames = int(random(20, 40));
          this.startX += this.jumpLength() * 0.3 * this.direction;
        } else {
          // Happier mood = more frequent dolphin visits
          this.waitFrames = int(random(map(mood, 0, 10, 420, 90), map(mood, 0, 10, 700, 220)));
        }
      }
    }

    display() {
      if (!this.jumping) return;

      const s = this.dolphinScale;
      const t = this.t;
      const px = this.startX + t * this.jumpLength() * this.direction;
      const py = this.baseY - sin(PI * t) * this.jumpHeight() + 10 * s;

      // Body follows the arc of the jump
      const vx = this.jumpLength();
      const vy = -this.jumpHeight() * PI * cos(PI * t);
      const angle = atan2(vy, vx);

      clip(0, 0, int(environmentWidth), int(this.baseY));

      pushMatrix();
      translate(px, py);
      scale(this.direction * s, s);
      rotate(angle);
      noStroke();

      // Tail flukes
      fill(85, 105, 125);
      triangle(-30, -1, -43, -10, -38, 0);
      triangle(-30, -1, -43, 8, -38, 0);

      // Body
      fill(100, 122, 142);
      beginShape();
      vertex(31, 0);
      bezierVertex(25, -6, 10, -11, -5, -10);
      bezierVertex(-18, -9, -26, -4, -33, -1);
      bezierVertex(-26, 3, -10, 7, 5, 7);
      bezierVertex(16, 7, 25, 4, 31, 0);
      endShape(CLOSE);

      // Belly
      fill(205, 218, 224);
      ellipse(6, 4, 32, 5);

      // Dorsal + pectoral fins
      fill(85, 105, 125);
      triangle(-2, -9, -11, -19, -13, -8);
      triangle(8, 4, 1, 12, 0, 5);

      // Eye
      fill(30, 35, 40);
      ellipse(20, -3, 2.5, 2.5);

      popMatrix();

      clip(0, 0, int(environmentWidth), height);
    }
  }

  // ── Crab (beach) ──────────────────────────────────────────
  class Crab {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.speed = 0;
    }

    update() {
      // Scuttles sideways faster as heart rate rises.
      this.speed = map(heartRate, 50, 130, 1.2, 3.8);
      this.x += this.speed;
      if (this.x > environmentWidth + 60) this.x = -60;
    }

    display() {
      const step = sin(frameCount * 0.35 * this.speed);

      pushMatrix();
      translate(this.x, this.y - abs(step) * 1.5);

      // Legs (two segments each, alternating)
      stroke(170, 60, 45);
      strokeWeight(3);
      strokeCap(ROUND);
      noFill();
      for (let i = 0; i < 3; i++) {
        const k = i % 2 === 0 ? step : -step;
        const sy = -4 + i * 5;
        line(-16, sy, -28 - i * 2, sy + 10 + k * 3);
        line(-28 - i * 2, sy + 10 + k * 3, -32 - i * 3, sy + 18 + k * 2);
        line(16, sy, 28 + i * 2, sy + 10 - k * 3);
        line(28 + i * 2, sy + 10 - k * 3, 32 + i * 3, sy + 18 - k * 2);
      }

      // Arms + claws
      const wave = step * 3;
      line(-15, -6, -25, -17 + wave);
      line(15, -6, 25, -17 - wave);
      noStroke();
      fill(205, 75, 55);
      ellipse(-28, -22 + wave, 14, 11);
      ellipse(28, -22 - wave, 14, 11);
      fill(225, 100, 75);
      ellipse(-23, -28 + wave, 8, 6);
      ellipse(23, -28 - wave, 8, 6);

      // Body
      fill(214, 84, 60);
      ellipse(0, 0, 44, 28);
      fill(235, 120, 90);
      ellipse(0, -4, 30, 13);

      // Eye stalks
      stroke(170, 60, 45);
      strokeWeight(2);
      line(-6, -11, -7, -20);
      line(6, -11, 7, -20);
      noStroke();
      fill(30);
      ellipse(-7, -21, 6, 6);
      ellipse(7, -21, 6, 6);
      fill(255);
      ellipse(-6, -22, 2, 2);
      ellipse(8, -22, 2, 2);

      // Smile
      stroke(120, 40, 35);
      strokeWeight(1.5);
      noFill();
      arc(0, 3, 10, 6, radians(20), radians(160));

      strokeCap(SQUARE);
      popMatrix();
    }
  }

  // ── Shell (beach) ─────────────────────────────────────────
  class Shell {
    constructor(x, y, shellScale, shellType) {
      this.x = x;
      this.y = y;
      this.shellScale = shellScale;
      this.shellType = shellType;
      this.angle = random(-0.6, 0.6);
    }

    display(visibility) {
      pushMatrix();
      translate(this.x, this.y);
      rotate(this.angle);
      scale(this.shellScale);
      noStroke();

      if (this.shellType === 0) {
        // Scallop
        fill(250, 215, 195, visibility);
        arc(0, 0, 18, 18, PI, TWO_PI);
        rect(-3, 0, 6, 3);
        stroke(215, 165, 145, visibility);
        strokeWeight(1);
        for (let k = 0; k < 5; k++) {
          const a = map(k, 0, 4, PI + 0.4, TWO_PI - 0.4);
          line(0, 0, cos(a) * 8, sin(a) * 8);
        }
      } else if (this.shellType === 1) {
        // Starfish
        fill(240, 150, 110, visibility);
        beginShape();
        for (let k = 0; k < 10; k++) {
          const r = k % 2 === 0 ? 10 : 4;
          const a = -HALF_PI + (k * PI) / 5;
          vertex(cos(a) * r, sin(a) * r);
        }
        endShape(CLOSE);
      } else {
        // Spiral shell
        fill(235, 225, 205, visibility);
        ellipse(0, 0, 14, 10);
        stroke(190, 170, 150, visibility);
        strokeWeight(1);
        noFill();
        arc(0, 0, 8, 6, 0, PI * 1.5);
        arc(1, 0, 4, 3, 0, PI * 1.5);
      }

      popMatrix();
    }
  }

  // ── Jungle plant (rainforest) ─────────────────────────────
  // Types: 0 fern, 1 monstera, 2 banana, 3 elephant ear, 4 bromeliad, 5 heliconia
  class JunglePlant {
    constructor(x, y, plantScale, type, far) {
      this.x = x;
      this.y = y;
      this.plantScale = plantScale;
      this.type = type;
      this.far = far;
      this.phase = random(TWO_PI);

      let leafCount;
      if (type === 0) leafCount = 9;
      else if (type === 1) leafCount = int(random(4, 6));
      else if (type === 2) leafCount = 4;
      else if (type === 3) leafCount = int(random(3, 5));
      else if (type === 4) leafCount = 13;
      else leafCount = 3;
      this.leafCount = leafCount;

      this.leafAngles = [];
      this.leafLengths = [];
      for (let k = 0; k < leafCount; k++) {
        this.leafAngles[k] = map(k, 0, leafCount - 1, -1.25, 1.25) + random(-0.12, 0.12);
        this.leafLengths[k] = random(0.75, 1.1);
      }
    }

    display() {
      const { type, leafCount, leafAngles, leafLengths } = this;
      const s = this.plantScale * jungleLush;

      let dark = jungleLeafDark;
      let mid = jungleLeafMid;
      let light = jungleLeafLight;
      if (this.far) {
        dark = lerpColor(dark, jungleFog, 0.35);
        mid = lerpColor(mid, jungleFog, 0.35);
        light = lerpColor(light, jungleFog, 0.35);
      }
      const rib = lerpColor(light, color(230, 240, 200), 0.4);

      const sway = sin(frameCount * jungleWind + this.phase) * jungleSway;

      pushMatrix();
      translate(this.x, this.y);

      if (type === 0) {
        // Fern
        for (let k = 0; k < leafCount; k++) {
          drawFernFrond(-HALF_PI + leafAngles[k] + sway, 150 * s * leafLengths[k], k % 2 === 0 ? mid : light, s);
        }
      } else if (type === 1) {
        // Monstera
        for (let k = 0; k < leafCount; k++) {
          const a = leafAngles[k] * 0.85 + sway;
          const stalk = 120 * s * leafLengths[k];
          const tx = sin(a) * stalk;
          const ty = -cos(a) * stalk;

          stroke(dark);
          strokeWeight(4 * s);
          line(0, 0, tx, ty);

          pushMatrix();
          translate(tx, ty);
          rotate(a * 1.4 + (a >= 0 ? 0.35 : -0.35));
          drawMonsteraLeaf(105 * s * leafLengths[k], 95 * s * leafLengths[k], k % 2 === 0 ? mid : dark, rib);
          popMatrix();
        }
      } else if (type === 2) {
        // Banana
        noStroke();
        fill(lerpColor(mid, color(120, 110, 70), 0.4));
        quad(-7 * s, 0, 7 * s, 0, 4 * s, -130 * s, -4 * s, -130 * s);

        translate(0, -125 * s);
        for (let k = 0; k < leafCount; k++) {
          const a = leafAngles[k] * 0.9 + sway * 1.3;
          pushMatrix();
          rotate(a);
          drawBananaLeaf(190 * s * leafLengths[k], 52 * s, a >= 0 ? 0.35 : -0.35, k % 2 === 0 ? light : mid, rib, k + int(this.phase * 10));
          popMatrix();
        }
      } else if (type === 3) {
        // Elephant ear
        for (let k = 0; k < leafCount; k++) {
          const a = leafAngles[k] * 0.75 + sway;
          const stalk = 130 * s * leafLengths[k];
          const tx = sin(a) * stalk;
          const ty = -cos(a) * stalk;

          stroke(mid);
          strokeWeight(3.5 * s);
          line(0, 0, tx, ty);

          pushMatrix();
          translate(tx, ty);
          rotate(a + (a >= 0 ? 1.7 : -1.7));
          drawHeartLeaf(100 * s * leafLengths[k], 85 * s * leafLengths[k], k % 2 === 0 ? dark : mid, rib);
          popMatrix();
        }
      } else if (type === 4) {
        // Bromeliad
        noStroke();
        for (let k = 0; k < leafCount; k++) {
          pushMatrix();
          rotate(leafAngles[k] * 1.15 + sway * 0.4);
          fill(k % 2 === 0 ? mid : light);
          drawLeafShape(70 * s * leafLengths[k], 13 * s);
          popMatrix();
        }

        const spike = 55 * s * jungleBloom;
        fill(lerpColor(color(150, 95, 85), color(235, 55, 85), jungleBloom));
        triangle(-8 * s, 0, 8 * s, 0, sway * 20, -spike);
        fill(250, 215, 80, 255 * jungleBloom);
        ellipse(sway * 20, -spike, 7 * s, 7 * s);
      } else {
        // Heliconia: paddle leaves + zigzag flower
        for (let k = 0; k < leafCount; k++) {
          const a = leafAngles[k] * 0.6 + sway;
          pushMatrix();
          rotate(a);
          stroke(mid);
          strokeWeight(3 * s);
          line(0, 0, 0, -45 * s);
          translate(0, -45 * s);
          drawLeafWithRib(130 * s * leafLengths[k], 42 * s, k % 2 === 0 ? mid : light, rib);
          popMatrix();
        }

        const bract = lerpColor(color(140, 100, 80), color(228, 48, 42), jungleBloom);
        const topX = sway * 40;
        stroke(dark);
        strokeWeight(3 * s);
        line(0, 0, topX, -160 * s);

        noStroke();
        for (let b = 0; b < 6; b++) {
          const t = (b + 1) / 7.0;
          const bx = topX * t * 1.1;
          const by = -60 * s - b * 16 * s;
          const side = b % 2 === 0 ? 1 : -1;
          fill(bract);
          triangle(bx, by, bx + side * 24 * s * jungleBloom, by - 5 * s, bx, by - 13 * s);
          fill(250, 210, 60, 255 * jungleBloom);
          ellipse(bx + side * 24 * s * jungleBloom, by - 5 * s, 5 * s, 5 * s);
        }
      }

      popMatrix();
    }
  }

  // ── Butterfly (rainforest blue morpho) ────────────────────
  class Butterfly {
    constructor() {
      this.seed = random(1000);
      this.x = random(100, environmentWidth - 100);
      this.y = random(220, 600);
      this.butterflyScale = random(0.7, 1.1);
    }

    update() {
      const speed = map(heartRate, 50, 130, 0.6, 2.2);
      const a = noise(this.seed, frameCount * 0.006) * TWO_PI * 2;
      this.x += cos(a) * speed;
      this.y += sin(a) * speed * 0.7;

      if (this.x < -20) this.x = environmentWidth + 20;
      if (this.x > environmentWidth + 20) this.x = -20;
      this.y = constrain(this.y, 200, 640);
    }

    display(alpha) {
      const flapSpeed = map(heartRate, 50, 130, 0.25, 0.6);
      const flap = 0.25 + 0.75 * abs(sin(frameCount * flapSpeed + this.seed));

      pushMatrix();
      translate(this.x, this.y);
      scale(this.butterflyScale);
      noStroke();

      fill(25, 40, 70, alpha);
      ellipse(-9 * flap, -4, 18 * flap, 16);
      ellipse(9 * flap, -4, 18 * flap, 16);
      ellipse(-6 * flap, 6, 12 * flap, 11);
      ellipse(6 * flap, 6, 12 * flap, 11);

      fill(50, 140, 235, alpha);
      ellipse(-8 * flap, -4, 12 * flap, 11);
      ellipse(8 * flap, -4, 12 * flap, 11);
      ellipse(-5 * flap, 6, 8 * flap, 7);
      ellipse(5 * flap, 6, 8 * flap, 7);

      fill(20, alpha);
      ellipse(0, 1, 3, 14);
      stroke(20, alpha);
      strokeWeight(0.8);
      line(0, -6, -3, -11);
      line(0, -6, 3, -11);

      popMatrix();
    }
  }

  // ── Responsive audio ──────────────────────────────────────
  function updateNatureAudio() {
    if (!attached || !soundOn || !audioReady || natureSound == null) return;

    // Mood gently changes how present the ambience feels.
    let natureVolume = map(mood, 0, 10, 0.1, 0.24);
    // Lower oxygen slightly softens the soundscape.
    natureVolume *= map(oxygen, 85, 100, 0.7, 1.0);
    natureSound.volume = constrain(natureVolume, 0, 1);
  }

  function updateBirdChirps() {
    if (!attached || !soundOn || !audioReady || birdSound == null) return;

    if (millis() >= nextBirdChirp) {
      let chirpVolume = map(mood, 0, 10, 0.04, 0.13);
      chirpVolume *= map(oxygen, 85, 100, 0.7, 1.0);

      birdSound.volume = constrain(chirpVolume, 0, 1);
      birdSound.playbackRate = random(0.94, 1.06);
      birdSound.currentTime = 0;
      birdSound.play().catch(() => {});

      // Schedule the next chirp 4–10 seconds later.
      nextBirdChirp = millis() + int(random(4000, 10000));
    }
  }
}
