/*
  CHROMAPHONE: Color Scanner, Image Chords, and Song Builder (Peyton Bragg)
  Ported from Processing (ColorMusicFinal.pde) to p5.js for the portfolio.

  What changed for the web (everything else matches the original):
  - Video library → the browser webcam. It only turns on when a visitor clicks SCAN
    (or presses SPACE), and turns off when they close the app.
  - Sound library SinOsc → Web Audio sine oscillators (same frequencies, amps, pans).
  - selectInput() → the browser's file picker.
  - JSON libraries in /data → start from your saved libraries (sketches/chromaphone/*.json);
    whatever a visitor saves is kept in their own browser (localStorage).
  - S (saveFrame) downloads a screenshot.

  GLOBAL CONTROLS: 1 Scanner · 2 Music Studio · 3 Saved Songs · X stop all sound · S screenshot
  SCANNER: SPACE scan · P play selected · L save selected · C clear recent scans
  MUSIC STUDIO: P play song · R recommend · U upload image for chord · H play image chord · C clear timeline
  SONG NAMING: type a name · ENTER save · BACKSPACE delete · ESC cancel
*/

export const meta = {
  app: true,   // clicking the frame opens it full-size
  title: 'Chromaphone',
  hint: '1 Scanner · 2 Music Studio · 3 Saved Songs · X stops sound · Esc closes',
};

const DATA = new URL('./chromaphone/', import.meta.url).href;
const STORE = 'chromaphone.';

// ── Sound: a stand-in for processing.sound.SinOsc ─────────────
let audioCtx = null, master = null;
function ctx() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    master = audioCtx.createGain();
    master.gain.value = 0.9;
    master.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}
class SinOsc {
  constructor() { this.f = 440; this.a = 0.5; this.p = 0; this.osc = null; }
  freq(f) { this.f = f; if (this.osc) this.osc.frequency.setTargetAtTime(f, ctx().currentTime, 0.01); }
  amp(a) { this.a = a; if (this.gain) this.gain.gain.setTargetAtTime(a, ctx().currentTime, 0.01); }
  pan(v) { this.p = v; if (this.panner) this.panner.pan.value = v; }
  play() {
    if (this.osc) return;
    const c = ctx(), t = c.currentTime;
    this.osc = c.createOscillator();
    this.osc.type = 'sine';
    this.osc.frequency.value = this.f;
    this.gain = c.createGain();
    this.gain.gain.setValueAtTime(0, t);
    this.gain.gain.linearRampToValueAtTime(this.a, t + 0.012);
    this.panner = c.createStereoPanner();
    this.panner.pan.value = this.p;
    this.osc.connect(this.gain).connect(this.panner).connect(master);
    this.osc.start(t);
  }
  stop() {
    if (!this.osc) return;
    const t = audioCtx.currentTime;
    this.gain.gain.cancelScheduledValues(t);
    this.gain.gain.setValueAtTime(this.gain.gain.value, t);
    this.gain.gain.linearRampToValueAtTime(0, t + 0.02);
    this.osc.stop(t + 0.03);
    this.osc = this.gain = this.panner = null;
  }
}

export default function (p) {
  // ── TAB CONSTANTS ─────────────────────────────────────────
  const SCANNER_TAB = 0, STUDIO_TAB = 1, SONGS_TAB = 2;
  let currentTab = SCANNER_TAB;

  // ── CAMERA ────────────────────────────────────────────────
  let camera = null;
  let cameraReady = false;
  let cameraStarting = false;
  const cameraAreaWidth = 710;
  const sidePanelX = 710;
  const sidePanelWidth = 490;
  const scannerX = 355, scannerY = 285, scannerSize = 150;

  // ── AUDIO ─────────────────────────────────────────────────
  let soundTones;
  let soundPlaying = false, songPlaying = false, imageChordPlaying = false;
  let activeSongEvent = -1, nextSongEvent = 0, lastSongEventTime = 0;
  const songEventDuration = 850;

  // ── DATA COLLECTIONS ──────────────────────────────────────
  let recentScans = [], savedColors = [], savedChords = [], songTimeline = [], savedSongs = [];
  let selectedColor, selectedChord = null, selectedSong = null;

  // ── IMAGE CHORD ───────────────────────────────────────────
  let chordImage = null;
  let chordImagePath = '';
  let generatedChordColors = [];
  let generatedChord = null;

  // ── ALBUM COVER ───────────────────────────────────────────
  let pendingAlbumCover = null;
  let pendingAlbumCoverPath = '';

  // ── SONG NAMING ───────────────────────────────────────────
  let namingSong = false;
  let songNameInput = '';

  // ── INTERFACE ─────────────────────────────────────────────
  const titleFont = { size: 34, bold: true };
  const headingFont = { size: 20, bold: true };
  const bodyFont = { size: 16, bold: false };
  const smallFont = { size: 13, bold: false };
  const textFont = (f) => { p.textFont('Arial'); p.textStyle(f.bold ? p.BOLD : p.NORMAL); p.textSize(f.size); };
  // Processing's textAlign(x) also resets vertical alignment to BASELINE
  const textAlign = (h, v) => p.textAlign(h, v ?? p.BASELINE);

  let statusMessage = 'Scan a color or open the Music Studio.';

  let scanButton, playColorButton, stopButton, saveColorButton;
  let clearTimelineButton, playSongButton, stopSongButton, recommendButton;
  let uploadChordImageButton, playChordButton, stopChordButton, saveChordButton, addChordButton;
  let chooseCoverButton, saveSongButton;
  let playSavedSongButton, addSavedSongButton;

  let shippedColors, shippedChords, shippedSongs;

  // ── SETUP ─────────────────────────────────────────────────
  p.preload = () => {
    shippedColors = p.loadJSON(DATA + 'color_library.json');
    shippedChords = p.loadJSON(DATA + 'chord_library.json');
    shippedSongs = p.loadJSON(DATA + 'song_library.json');
  };

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(1200, 800);

    setupAudio();
    setupButtons();

    loadColorLibrary();
    loadChordLibrary();
    loadSongLibrary();

    selectedColor = new ColorSound('No color selected', 180, 180, 180, 0, 0, 70);
  };

  // ── DRAW ──────────────────────────────────────────────────
  p.draw = () => {
    updateSongPlayback();

    if (currentTab === SCANNER_TAB) drawScannerTab();
    else if (currentTab === STUDIO_TAB) drawStudioTab();
    else drawSavedSongsTab();

    drawNavigation();

    if (namingSong) drawSongNamingOverlay();
  };

  // ── CAMERA ────────────────────────────────────────────────
  function setupCamera() {
    if (camera || cameraStarting) return;
    if (!navigator.mediaDevices?.getUserMedia) { statusMessage = 'No camera was detected.'; return; }
    cameraStarting = true;
    statusMessage = 'Starting the camera…';
    camera = p.createCapture(p.VIDEO, () => {
      cameraStarting = false;
      cameraReady = true;
      statusMessage = 'Camera on. Place a color inside the scanner.';
    });
    camera.hide();
    camera.elt.addEventListener('error', () => { cameraStarting = false; statusMessage = 'No camera was detected.'; });
    // If the visitor blocks the camera, getUserMedia fails quietly in p5: notice after a while
    setTimeout(() => { if (cameraStarting) { cameraStarting = false; statusMessage = 'The camera is unavailable (allow camera access to scan).'; } }, 8000);
  }
  function stopCamera() {
    if (!camera) return;
    camera.elt.srcObject?.getTracks?.().forEach((t) => t.stop());
    camera.remove();
    camera = null;
    cameraReady = false;
    cameraStarting = false;
  }

  // ── AUDIO SETUP ───────────────────────────────────────────
  function setupAudio() {
    soundTones = [];
    for (let i = 0; i < 6; i++) soundTones[i] = new SinOsc();
  }

  // ── BUTTON SETUP ──────────────────────────────────────────
  function setupButtons() {
    scanButton = new UIButton(745, 320, 100, 42, 'SCAN');
    playColorButton = new UIButton(855, 320, 100, 42, 'PLAY');
    stopButton = new UIButton(965, 320, 100, 42, 'STOP');
    saveColorButton = new UIButton(1075, 320, 100, 42, 'SAVE');

    clearTimelineButton = new UIButton(25, 725, 125, 42, 'CLEAR SONG');
    playSongButton = new UIButton(160, 725, 125, 42, 'PLAY SONG');
    stopSongButton = new UIButton(295, 725, 105, 42, 'STOP');
    recommendButton = new UIButton(410, 725, 155, 42, 'RECOMMEND');
    chooseCoverButton = new UIButton(575, 725, 145, 42, 'ALBUM COVER');
    saveSongButton = new UIButton(730, 725, 125, 42, 'SAVE SONG');

    uploadChordImageButton = new UIButton(650, 635, 150, 42, 'UPLOAD IMAGE');
    playChordButton = new UIButton(810, 635, 110, 42, 'PLAY CHORD');
    stopChordButton = new UIButton(930, 635, 100, 42, 'STOP');
    saveChordButton = new UIButton(1040, 635, 125, 42, 'SAVE CHORD');
    addChordButton = new UIButton(930, 680, 235, 34, 'ADD CHORD TO SONG');

    playSavedSongButton = new UIButton(760, 700, 160, 42, 'PLAY SAVED SONG');
    addSavedSongButton = new UIButton(930, 700, 210, 42, 'COPY TO STUDIO');
  }

  // ── NAVIGATION ────────────────────────────────────────────
  function drawNavigation() {
    drawTabButton(20, 'COLOR SCANNER', SCANNER_TAB);
    drawTabButton(205, 'MUSIC STUDIO', STUDIO_TAB);
    drawTabButton(390, 'SAVED SONGS', SONGS_TAB);
  }

  function drawTabButton(x, label, tab) {
    const tabWidth = 175, tabHeight = 44;
    if (currentTab === tab) p.fill(255);
    else p.fill(52, 60, 77);
    p.noStroke();
    p.rect(x, 10, tabWidth, tabHeight, 12);
    if (currentTab === tab) p.fill(25);
    else p.fill(240);
    textAlign(p.CENTER, p.CENTER);
    textFont(bodyFont);
    p.text(label, x + tabWidth / 2, 32);
  }

  // ── SCANNER TAB ───────────────────────────────────────────
  function drawScannerTab() {
    p.background(22, 27, 38);
    drawCameraFeed();
    drawScannerPanel();
    drawRecentScans();
  }

  function drawCameraFeed() {
    if (cameraReady && camera && camera.width > 0) {
      p.push();
      p.translate(cameraAreaWidth, 0);
      p.scale(-1, 1);
      p.image(camera, 0, 0, cameraAreaWidth, 555);
      p.pop();
    } else {
      p.fill(39, 46, 60);
      p.noStroke();
      p.rect(0, 0, cameraAreaWidth, 555);
      p.fill(220);
      textAlign(p.CENTER, p.CENTER);
      textFont(headingFont);
      p.text(cameraStarting ? 'Starting camera…' : 'Camera off · click SCAN to turn it on', cameraAreaWidth / 2, 280);
    }

    p.fill(8, 12, 20, 40);
    p.noStroke();
    p.rect(0, 0, cameraAreaWidth, 555);

    drawScannerTarget();

    p.fill(0, 160);
    p.rect(25, 75, 355, 80, 14);

    p.fill(255);
    textAlign(p.LEFT);
    textFont(bodyFont);
    p.text('Place a color inside the scanner.', 45, 108);

    p.fill(220);
    textFont(smallFont);
    p.text('Press SPACE or click SCAN.', 45, 134);
  }

  function drawScannerTarget() {
    p.noFill();
    p.stroke(255, 85);
    p.strokeWeight(16);
    p.ellipse(scannerX, scannerY, scannerSize + 25, scannerSize + 25);
    p.stroke(255);
    p.strokeWeight(4);
    p.ellipse(scannerX, scannerY, scannerSize, scannerSize);
    p.strokeWeight(2);
    p.line(scannerX - 20, scannerY, scannerX + 20, scannerY);
    p.line(scannerX, scannerY - 20, scannerX, scannerY + 20);
  }

  function drawScannerPanel() {
    p.fill(246, 243, 237);
    p.noStroke();
    p.rect(sidePanelX, 0, sidePanelWidth, p.height);

    const left = sidePanelX + 35;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(titleFont);
    p.text('CHROMAPHONE', left, 88);

    p.fill(95);
    textFont(bodyFont);
    p.text('Hear and collect colors.', left, 115);

    drawSelectedColorCard(left);

    scanButton.display();
    playColorButton.display();
    stopButton.display();
    saveColorButton.display();

    drawSavedColorList(left);

    p.fill(232, 228, 219);
    p.noStroke();
    p.rect(sidePanelX, p.height - 44, sidePanelWidth, 44);

    p.fill(70);
    textAlign(p.LEFT, p.CENTER);
    textFont(smallFont);
    p.text(statusMessage, left, p.height - 22);
  }

  function drawSelectedColorCard(left) {
    const y = 145, cardWidth = sidePanelWidth - 70, cardHeight = 130;

    p.fill(selectedColor.getProcessingColor());
    p.stroke(40, 45);
    p.strokeWeight(2);
    p.rect(left, y, cardWidth, cardHeight, 16);

    if (selectedColor.brightnessValue > 60) p.fill(25);
    else p.fill(255);

    textAlign(p.LEFT);
    textFont(headingFont);
    p.noStroke();
    p.text(selectedColor.colorName, left + 18, y + 38);

    textFont(smallFont);
    p.text('RGB ' + p.int(selectedColor.redValue) + ', ' + p.int(selectedColor.greenValue) + ', ' + p.int(selectedColor.blueValue), left + 18, y + 68);
    p.text(selectedColor.noteName + '  •  ' + p.int(selectedColor.frequency) + ' Hz', left + 18, y + 94);
    p.text(selectedColor.getSoundDescription(), left + 18, y + 116);
  }

  function drawSavedColorList(left) {
    const startY = 410;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Saved Color Library', left, startY);

    p.fill(100);
    textFont(smallFont);
    p.text('These colors become Music Studio notes.', left, startY + 24);

    if (savedColors.length === 0) {
      p.fill(125);
      textFont(bodyFont);
      p.text('No saved colors yet.', left, startY + 75);
      return;
    }

    const maximumRows = 6;
    const startIndex = Math.max(0, savedColors.length - maximumRows);
    const rowY = startY + 45, rowHeight = 50;

    for (let i = startIndex; i < savedColors.length; i++) {
      const visibleIndex = i - startIndex;
      const y = rowY + visibleIndex * rowHeight;
      const item = savedColors[i];

      if (item === selectedColor) p.fill(220, 223, 228);
      else p.fill(236, 233, 228);
      p.noStroke();
      p.rect(left, y, sidePanelWidth - 70, 42, 9);

      p.fill(item.getProcessingColor());
      p.stroke(30, 45);
      p.strokeWeight(1);
      p.ellipse(left + 22, y + 21, 27, 27);

      p.noStroke();
      p.fill(40);
      textAlign(p.LEFT);
      textFont(bodyFont);
      p.text(item.colorName, left + 45, y + 18);

      p.fill(105);
      textFont(smallFont);
      p.text(item.noteName + ' • ' + p.int(item.frequency) + ' Hz', left + 45, y + 35);
    }
  }

  function drawRecentScans() {
    const sectionY = 555;

    p.fill(18, 23, 34);
    p.noStroke();
    p.rect(0, sectionY, cameraAreaWidth, p.height - sectionY);

    p.fill(255);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Recent Scans', 25, sectionY + 35);

    p.fill(170);
    textFont(smallFont);
    p.text('Click a scan to select it.', 25, sectionY + 58);

    if (recentScans.length === 0) {
      p.fill(130);
      textFont(bodyFont);
      p.text('Scanned colors will appear here.', 25, sectionY + 110);
      return;
    }

    const cardWidth = 102, cardHeight = 130, gap = 10, startX = 25, cardY = sectionY + 78;
    const maximumVisible = 6;
    const startIndex = Math.max(0, recentScans.length - maximumVisible);

    for (let i = startIndex; i < recentScans.length; i++) {
      const visibleIndex = i - startIndex;
      const x = startX + visibleIndex * (cardWidth + gap);
      const item = recentScans[i];

      if (item === selectedColor) { p.stroke(255); p.strokeWeight(4); }
      else { p.stroke(255, 35); p.strokeWeight(1); }

      p.fill(35, 41, 54);
      p.rect(x, cardY, cardWidth, cardHeight, 12);

      p.noStroke();
      p.fill(item.getProcessingColor());
      p.rect(x + 8, cardY + 8, cardWidth - 16, 68, 8);

      p.fill(245);
      textAlign(p.CENTER);
      textFont(smallFont);
      p.text(item.colorName, x + cardWidth / 2, cardY + 98);

      p.fill(160);
      p.text(item.noteName, x + cardWidth / 2, cardY + 118);
    }
  }

  // ── MUSIC STUDIO ──────────────────────────────────────────
  function drawStudioTab() {
    p.background(237, 233, 225);

    drawStudioHeader();
    drawStudioColorLibrary();
    drawSavedChordLibrary();
    drawSongTimeline();
    drawImageChordPanel();

    clearTimelineButton.display();
    playSongButton.display();
    stopSongButton.display();
    recommendButton.display();
    chooseCoverButton.display();
    saveSongButton.display();

    drawStudioStatus();
  }

  function drawStudioHeader() {
    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(titleFont);
    p.text('COLOR MUSIC STUDIO', 25, 95);

    p.fill(95);
    textFont(bodyFont);
    p.text('Create songs using scanned colors and image chords.', 25, 123);
  }

  function drawStudioColorLibrary() {
    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Color Notes', 25, 175);

    p.fill(100);
    textFont(smallFont);
    p.text('Click a color to add one note.', 25, 198);

    if (savedColors.length === 0) {
      p.fill(120);
      textFont(bodyFont);
      p.text('Save colors in the Scanner first.', 25, 255);
      return;
    }

    const cardWidth = 104, cardHeight = 105, gap = 9, startX = 25, cardY = 215;
    const maximumVisible = Math.min(savedColors.length, 5);

    for (let i = 0; i < maximumVisible; i++) {
      const item = savedColors[i];
      const x = startX + i * (cardWidth + gap);

      p.fill(250);
      p.stroke(40, 35);
      p.strokeWeight(1);
      p.rect(x, cardY, cardWidth, cardHeight, 12);

      p.noStroke();
      p.fill(item.getProcessingColor());
      p.rect(x + 8, cardY + 8, cardWidth - 16, 53, 8);

      p.fill(40);
      textAlign(p.CENTER);
      textFont(smallFont);
      p.text(item.colorName, x + cardWidth / 2, cardY + 80);

      p.fill(105);
      p.text(item.noteName, x + cardWidth / 2, cardY + 98);
    }
  }

  function drawSavedChordLibrary() {
    const startX = 600;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Saved Chords', startX, 175);

    p.fill(100);
    textFont(smallFont);
    p.text('Click a chord to add it to the song.', startX, 198);

    if (savedChords.length === 0) {
      p.fill(120);
      textFont(bodyFont);
      p.text('Upload an image and save its chord.', startX, 255);
      return;
    }

    const cardWidth = 130, cardHeight = 105, gap = 10, cardY = 215;
    const maximumVisible = Math.min(savedChords.length, 4);

    for (let i = 0; i < maximumVisible; i++) {
      const chord = savedChords[i];
      const x = startX + i * (cardWidth + gap);

      p.fill(250);
      p.stroke(40, 35);
      p.strokeWeight(1);
      p.rect(x, cardY, cardWidth, cardHeight, 12);

      drawChordSwatches(chord, x + 8, cardY + 8, cardWidth - 16, 52);

      p.fill(40);
      p.noStroke();
      textAlign(p.CENTER);
      textFont(smallFont);
      p.text(chord.name, x + cardWidth / 2, cardY + 80);

      p.fill(105);
      p.text(chord.getNoteSummary(), x + cardWidth / 2, cardY + 98);
    }
  }

  function drawSongTimeline() {
    const x = 25, y = 365, timelineWidth = 565, timelineHeight = 310;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Song Timeline', x, y);

    p.fill(100);
    textFont(smallFont);
    p.text('Notes and chords play from left to right.', x, y + 23);

    p.fill(216, 212, 204);
    p.noStroke();
    p.rect(x, y + 45, timelineWidth, timelineHeight, 16);

    if (songTimeline.length === 0) {
      p.fill(105);
      textAlign(p.CENTER, p.CENTER);
      textFont(bodyFont);
      p.text('Add colors, chords, or use Recommend.', x + timelineWidth / 2, y + 195);
      return;
    }

    const eventWidth = 48, eventHeight = 180, gap = 6, startX = x + 18, eventY = y + 90;
    const maximumVisible = 10;
    const startIndex = Math.max(0, songTimeline.length - maximumVisible);

    for (let i = startIndex; i < songTimeline.length; i++) {
      const visibleIndex = i - startIndex;
      const event = songTimeline[i];
      const eventX = startX + visibleIndex * (eventWidth + gap);

      if (songPlaying && i === activeSongEvent) { p.stroke(255); p.strokeWeight(5); }
      else { p.stroke(45, 55); p.strokeWeight(1); }

      if (event.eventType === 'note') {
        p.fill(event.note.getProcessingColor());
        p.rect(eventX, eventY, eventWidth, eventHeight, 10);
      } else {
        drawVerticalChordBlock(event.chord, eventX, eventY, eventWidth, eventHeight);
      }

      p.noStroke();
      p.fill(255);
      textAlign(p.CENTER);
      textFont(smallFont);
      p.text(String(i + 1), eventX + eventWidth / 2, eventY + 20);

      p.push();
      p.translate(eventX + eventWidth / 2, eventY + eventHeight - 15);
      p.rotate(-p.HALF_PI);
      if (event.eventType === 'note') p.text(event.note.noteName, 0, 0);
      else p.text('CHORD', 0, 0);
      p.pop();
    }

    p.fill(75);
    textAlign(p.LEFT);
    textFont(smallFont);
    p.text(songTimeline.length + ' total events', x + 20, y + timelineHeight + 28);
  }

  function drawImageChordPanel() {
    const x = 620, y = 365, panelWidth = 555, panelHeight = 250;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Image-to-Chord', x, y);

    p.fill(100);
    textFont(smallFont);
    p.text('Upload an image to generate four color notes.', x, y + 23);

    p.fill(216, 212, 204);
    p.noStroke();
    p.rect(x, y + 45, panelWidth, panelHeight, 16);

    if (chordImage == null || generatedChord == null) {
      p.fill(105);
      textAlign(p.CENTER, p.CENTER);
      textFont(bodyFont);
      p.text('No chord image uploaded.', x + panelWidth / 2, y + 165);
    } else {
      p.image(chordImage, x + 18, y + 65, 270, 205);

      const swatchX = x + 315, swatchY = y + 75;
      for (let i = 0; i < generatedChord.notes.length; i++) {
        const note = generatedChord.notes[i];
        const sx = swatchX + (i % 2) * 105;
        const sy = swatchY + Math.floor(i / 2) * 95;

        p.fill(note.getProcessingColor());
        p.stroke(35, 45);
        p.strokeWeight(1);
        p.rect(sx, sy, 90, 55, 8);

        p.fill(50);
        p.noStroke();
        textAlign(p.CENTER);
        textFont(smallFont);
        p.text(note.noteName, sx + 45, sy + 73);
      }
    }

    uploadChordImageButton.display();
    playChordButton.display();
    stopChordButton.display();
    saveChordButton.display();
    addChordButton.display();

    if (pendingAlbumCover != null) {
      p.fill(28, 34, 48);
      textAlign(p.LEFT);
      textFont(smallFont);
      p.text('Album cover ready', 875, 748);
    }
  }

  function drawStudioStatus() {
    p.fill(28, 34, 48);
    p.noStroke();
    p.rect(0, p.height - 24, p.width, 24);

    p.fill(240);
    textAlign(p.CENTER, p.CENTER);
    textFont(smallFont);
    p.text(statusMessage, p.width / 2, p.height - 12);
  }

  // ── SAVED SONGS TAB ───────────────────────────────────────
  function drawSavedSongsTab() {
    p.background(232, 228, 220);

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(titleFont);
    p.text('SAVED SONGS', 25, 95);

    p.fill(95);
    textFont(bodyFont);
    p.text('Play songs again or copy them back into the studio.', 25, 123);

    drawSavedSongList();
    drawSelectedSongPreview();

    playSavedSongButton.display();
    addSavedSongButton.display();
  }

  function drawSavedSongList() {
    const x = 25, y = 165, listWidth = 600;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Song Library', x, y);

    if (savedSongs.length === 0) {
      p.fill(115);
      textFont(bodyFont);
      p.text('No saved songs yet.', x, y + 65);
      return;
    }

    const rowY = y + 30, rowHeight = 76;
    const maximumVisible = Math.min(savedSongs.length, 7);

    for (let i = 0; i < maximumVisible; i++) {
      const song = savedSongs[i];
      const currentY = rowY + i * rowHeight;

      if (song === selectedSong) p.fill(207, 211, 219);
      else p.fill(246, 243, 237);
      p.noStroke();
      p.rect(x, currentY, listWidth, 66, 12);

      if (song.albumCover != null) {
        p.image(song.albumCover, x + 8, currentY + 8, 50, 50);
      } else {
        p.fill(190);
        p.rect(x + 8, currentY + 8, 50, 50, 7);
      }

      p.fill(40);
      textAlign(p.LEFT);
      textFont(headingFont);
      p.text(song.name, x + 75, currentY + 28);

      p.fill(105);
      textFont(smallFont);
      p.text(song.events.length + ' events', x + 75, currentY + 49);

      textAlign(p.RIGHT);
      p.text('Click to select', x + listWidth - 18, currentY + 38);
    }
  }

  function drawSelectedSongPreview() {
    const x = 665, y = 165, panelWidth = 500;

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Selected Song', x, y);

    p.fill(246, 243, 237);
    p.noStroke();
    p.rect(x, y + 30, panelWidth, 470, 16);

    if (selectedSong == null) {
      p.fill(110);
      textAlign(p.CENTER, p.CENTER);
      textFont(bodyFont);
      p.text('Select a song from the library.', x + panelWidth / 2, y + 250);
      return;
    }

    if (selectedSong.albumCover != null) {
      p.image(selectedSong.albumCover, x + 25, y + 55, 220, 220);
    } else {
      p.fill(195);
      p.rect(x + 25, y + 55, 220, 220, 12);
      p.fill(105);
      textAlign(p.CENTER, p.CENTER);
      textFont(bodyFont);
      p.text('No album cover', x + 135, y + 165);
    }

    p.fill(35);
    textAlign(p.LEFT);
    textFont(titleFont);
    p.text(selectedSong.name, x + 270, y + 90);

    p.fill(100);
    textFont(bodyFont);
    p.text(selectedSong.events.length + ' song events', x + 270, y + 125);

    textFont(smallFont);
    p.text('Contains color notes and saved chords.', x + 270, y + 155);

    drawSongMiniTimeline(selectedSong, x + 25, y + 320, 450, 110);
  }

  function drawSongMiniTimeline(song, x, y, timelineWidth, timelineHeight) {
    p.fill(220);
    p.noStroke();
    p.rect(x, y, timelineWidth, timelineHeight, 12);

    const maximumVisible = Math.min(song.events.length, 12);
    if (maximumVisible === 0) return;

    const eventWidth = (timelineWidth - 30) / maximumVisible;

    for (let i = 0; i < maximumVisible; i++) {
      const event = song.events[i];
      const eventX = x + 15 + i * eventWidth;

      if (event.eventType === 'note') {
        p.fill(event.note.getProcessingColor());
        p.noStroke();
        p.rect(eventX, y + 18, eventWidth - 4, 74, 6);
      } else {
        drawVerticalChordBlock(event.chord, eventX, y + 18, eventWidth - 4, 74);
      }
    }
  }

  // ── COLOR SCANNING ────────────────────────────────────────
  function scanColor() {
    if (!cameraReady || !camera || camera.width <= 0) {
      if (!camera) setupCamera();
      else statusMessage = cameraStarting ? 'Starting the camera…' : 'The camera is unavailable.';
      return;
    }

    const normalizedX = scannerX / cameraAreaWidth;
    const normalizedY = scannerY / 555.0;

    let cameraX = p.int((1.0 - normalizedX) * camera.width);
    let cameraY = p.int(normalizedY * camera.height);
    cameraX = p.constrain(cameraX, 0, camera.width - 1);
    cameraY = p.constrain(cameraY, 0, camera.height - 1);

    const sampleRadius = 20;
    let totalRed = 0, totalGreen = 0, totalBlue = 0;
    let pixelCount = 0;

    camera.loadPixels();
    const px = camera.pixels;
    for (let x = cameraX - sampleRadius; x <= cameraX + sampleRadius; x++) {
      for (let y = cameraY - sampleRadius; y <= cameraY + sampleRadius; y++) {
        const safeX = p.constrain(x, 0, camera.width - 1);
        const safeY = p.constrain(y, 0, camera.height - 1);
        const pixelIndex = (safeX + safeY * camera.width) * 4;
        if (pixelIndex >= 0 && pixelIndex < px.length) {
          totalRed += px[pixelIndex];
          totalGreen += px[pixelIndex + 1];
          totalBlue += px[pixelIndex + 2];
          pixelCount++;
        }
      }
    }

    if (pixelCount === 0) {
      statusMessage = 'The color could not be scanned.';
      return;
    }

    const newColor = createColorSoundFromRGB(totalRed / pixelCount, totalGreen / pixelCount, totalBlue / pixelCount);

    recentScans.push(newColor);
    selectedColor = newColor;
    if (recentScans.length > 30) recentScans.shift();

    statusMessage = newColor.colorName + ' scanned as ' + newColor.noteName + '.';
  }

  function createColorSoundFromRGB(r, g, b) {
    const hsb = convertRGBtoHSB(r, g, b);
    const colorName = determineColorName(hsb[0], hsb[1], hsb[2]);
    return new ColorSound(colorName, r, g, b, hsb[0], hsb[1], hsb[2]);
  }

  // Same as Processing's hue()/saturation()/brightness() in colorMode(HSB, 360, 100, 100)
  function convertRGBtoHSB(r, g, b) {
    r = Math.round(r) / 255; g = Math.round(g) / 255; b = Math.round(b) / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    let h = 0;
    if (d > 0) {
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }
    return [h, max === 0 ? 0 : (d / max) * 100, max * 100];
  }

  function determineColorName(hueValue, saturationValue, brightnessValue) {
    if (brightnessValue < 12) return 'Black';
    if (brightnessValue > 88 && saturationValue < 12) return 'White';
    if (saturationValue < 15) {
      if (brightnessValue < 35) return 'Dark Gray';
      if (brightnessValue > 70) return 'Light Gray';
      return 'Gray';
    }
    if (hueValue < 15 || hueValue >= 345) return 'Red';
    if (hueValue < 42) return 'Orange';
    if (hueValue < 68) return 'Yellow';
    if (hueValue < 165) return 'Green';
    if (hueValue < 195) return 'Cyan';
    if (hueValue < 255) return 'Blue';
    if (hueValue < 290) return 'Purple';
    return 'Pink';
  }

  // ── PLAY COLOR ────────────────────────────────────────────
  function playSelectedColor() {
    if (selectedColor == null || selectedColor.colorName === 'No color selected') {
      statusMessage = 'Scan or select a color first.';
      return;
    }
    stopEverything();
    playColorNote(selectedColor);
    statusMessage = 'Playing ' + selectedColor.colorName + '. Press X to stop.';
  }

  function playColorNote(note) {
    stopAllTones();

    soundTones[0].freq(note.frequency);
    soundTones[0].amp(note.volume);
    soundTones[0].pan(note.panValue);
    soundTones[0].play();

    if (note.saturationValue > 35) {
      soundTones[1].freq(note.frequency * 1.25);
      soundTones[1].amp(note.volume * 0.22);
      soundTones[1].pan(note.panValue);
      soundTones[1].play();
    }

    soundPlaying = true;
  }

  // ── SAVE COLORS ───────────────────────────────────────────
  function saveSelectedColor() {
    if (selectedColor == null || selectedColor.colorName === 'No color selected') {
      statusMessage = 'Scan a color before saving.';
      return;
    }
    const copy = selectedColor.copy();
    savedColors.push(copy);
    selectedColor = copy;
    saveColorLibrary();
    statusMessage = copy.colorName + ' saved to the library.';
  }

  // Libraries: start from the ones you made in Processing; visitors' changes stay in their browser
  function store(name, value) {
    try { localStorage.setItem(STORE + name, JSON.stringify(value)); }
    catch { statusMessage = 'Saved for now (this browser is out of storage space).'; }
  }
  function stored(name, shipped) {
    try { const v = localStorage.getItem(STORE + name); if (v) return JSON.parse(v); } catch { /* use the shipped library */ }
    return shipped;
  }

  function saveColorLibrary() { store('colors', { colors: savedColors.map((c) => c.toJSON()) }); }

  function loadColorLibrary() {
    try {
      const root = stored('colors', shippedColors);
      if (!root || !root.colors) return;
      for (const o of root.colors) savedColors.push(colorSoundFromJSON(o));
    } catch (error) { console.log('Color library error: ' + error.message); }
  }

  function colorSoundFromJSON(o) {
    return new ColorSound(o.colorName, o.red, o.green, o.blue, o.hue, o.saturation, o.brightness);
  }

  // ── IMAGE CHORD ───────────────────────────────────────────
  // selectInput() → the browser's file picker
  function selectInput(callback) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return callback(null);
      const reader = new FileReader();
      reader.onload = () => callback({ name: file.name, url: reader.result });
      reader.onerror = () => callback(null);
      reader.readAsDataURL(file);
    });
    input.addEventListener('cancel', () => callback(null));
    input.click();
  }

  function chooseChordImage() { selectInput(chordImageSelected); }

  function chordImageSelected(selection) {
    if (selection == null) {
      statusMessage = 'Image selection canceled.';
      return;
    }
    p.loadImage(selection.url, (img) => {
      chordImage = img;
      chordImagePath = selection.name;
      createChordFromImage();
      statusMessage = 'Image converted into a chord.';
    }, () => { statusMessage = 'The image could not be loaded.'; });
  }

  function createChordFromImage() {
    generatedChordColors = [];
    if (chordImage == null) return;

    const halfWidth = Math.max(1, Math.floor(chordImage.width / 2));
    const halfHeight = Math.max(1, Math.floor(chordImage.height / 2));

    generatedChordColors.push(sampleImageRegion(chordImage, 0, 0, halfWidth, halfHeight));
    generatedChordColors.push(sampleImageRegion(chordImage, halfWidth, 0, chordImage.width - halfWidth, halfHeight));
    generatedChordColors.push(sampleImageRegion(chordImage, 0, halfHeight, halfWidth, chordImage.height - halfHeight));
    generatedChordColors.push(sampleImageRegion(chordImage, halfWidth, halfHeight, chordImage.width - halfWidth, chordImage.height - halfHeight));

    generatedChord = new ChordSound('Generated Chord', generatedChordColors);
  }

  function sampleImageRegion(imageToSample, startX, startY, regionWidth, regionHeight) {
    let totalRed = 0, totalGreen = 0, totalBlue = 0;
    let pixelCount = 0;
    const stepSize = 5;

    imageToSample.loadPixels();
    const px = imageToSample.pixels;
    const endX = Math.min(imageToSample.width, startX + Math.max(1, regionWidth));
    const endY = Math.min(imageToSample.height, startY + Math.max(1, regionHeight));

    for (let y = startY; y < endY; y += stepSize) {
      for (let x = startX; x < endX; x += stepSize) {
        const pixelIndex = (x + y * imageToSample.width) * 4;
        totalRed += px[pixelIndex];
        totalGreen += px[pixelIndex + 1];
        totalBlue += px[pixelIndex + 2];
        pixelCount++;
      }
    }

    if (pixelCount === 0) pixelCount = 1;
    return createColorSoundFromRGB(totalRed / pixelCount, totalGreen / pixelCount, totalBlue / pixelCount);
  }

  function playGeneratedChord() {
    if (generatedChord == null) {
      statusMessage = 'Upload an image first.';
      return;
    }
    stopEverything();
    playChord(generatedChord);
    imageChordPlaying = true;
    statusMessage = 'Chord playing. Press X or STOP.';
  }

  function playChord(chord) {
    stopAllTones();
    const noteCount = Math.min(chord.notes.length, soundTones.length);
    for (let i = 0; i < noteCount; i++) {
      const note = chord.notes[i];
      const musicalFrequency = quantizeFrequency(note.frequency, i);
      soundTones[i].freq(musicalFrequency);
      soundTones[i].amp(0.10);
      soundTones[i].pan(p.map(i, 0, Math.max(1, noteCount - 1), -0.65, 0.65));
      soundTones[i].play();
    }
    soundPlaying = true;
  }

  function quantizeFrequency(originalFrequency, chordIndex) {
    const root = p.constrain(originalFrequency, 180, 440);
    const chordRatios = [1.0, 1.2599, 1.4983, 2.0];
    return root * chordRatios[chordIndex % chordRatios.length];
  }

  function saveGeneratedChord() {
    if (generatedChord == null) {
      statusMessage = 'Generate a chord before saving.';
      return;
    }
    const chordName = 'Image Chord ' + (savedChords.length + 1);
    const copy = generatedChord.copy();
    copy.name = chordName;
    savedChords.push(copy);
    selectedChord = copy;
    saveChordLibrary();
    statusMessage = chordName + ' saved.';
  }

  function addGeneratedChordToSong() {
    if (generatedChord == null) {
      statusMessage = 'Generate a chord first.';
      return;
    }
    songTimeline.push(createChordEvent(generatedChord.copy()));
    statusMessage = 'Generated chord added to the song.';
  }

  // ── SAVED CHORDS ──────────────────────────────────────────
  function saveChordLibrary() { store('chords', { chords: savedChords.map((c) => c.toJSON()) }); }

  function loadChordLibrary() {
    try {
      const root = stored('chords', shippedChords);
      if (!root || !root.chords) return;
      for (const o of root.chords) savedChords.push(chordSoundFromJSON(o));
    } catch (error) { console.log('Chord library error: ' + error.message); }
  }

  function chordSoundFromJSON(o) {
    return new ChordSound(o.name, o.notes.map(colorSoundFromJSON));
  }

  // ── CREATE SONG EVENTS ────────────────────────────────────
  function createNoteEvent(colorNote) {
    const event = new SongEvent();
    event.eventType = 'note';
    event.note = colorNote;
    event.chord = null;
    return event;
  }

  function createChordEvent(chordSound) {
    const event = new SongEvent();
    event.eventType = 'chord';
    event.note = null;
    event.chord = chordSound;
    return event;
  }

  // ── ADD NOTES AND CHORDS TO SONG ──────────────────────────
  function addColorToSong(colorNote) {
    songTimeline.push(createNoteEvent(colorNote.copy()));
    statusMessage = colorNote.colorName + ' added as ' + colorNote.noteName + '.';
  }

  function addChordToSong(chord) {
    songTimeline.push(createChordEvent(chord.copy()));
    statusMessage = chord.name + ' added to the song.';
  }

  // ── SONG RECOMMENDATION ───────────────────────────────────
  function recommendSong() {
    if (savedColors.length === 0 && savedChords.length === 0) {
      statusMessage = 'Save colors or chords first.';
      return;
    }

    stopEverything();
    songTimeline = [];

    const sortedColors = savedColors.map((c) => c.copy());
    sortColorsByFrequency(sortedColors);

    let lowIndex = 0;
    let highIndex = sortedColors.length - 1;
    let useLow = true;
    let addedNotes = 0;

    while (lowIndex <= highIndex && addedNotes < 12) {
      if (useLow) {
        songTimeline.push(createNoteEvent(sortedColors[lowIndex].copy()));
        lowIndex++;
      } else {
        songTimeline.push(createNoteEvent(sortedColors[highIndex].copy()));
        highIndex--;
      }

      addedNotes++;
      useLow = !useLow;

      if (addedNotes % 4 === 0 && savedChords.length > 0) {
        const chordIndex = (Math.floor(addedNotes / 4) - 1) % savedChords.length;
        songTimeline.push(createChordEvent(savedChords[chordIndex].copy()));
      }
    }

    if (sortedColors.length > 0) songTimeline.push(createNoteEvent(sortedColors[0].copy()));

    if (sortedColors.length === 0 && savedChords.length > 0) {
      for (let i = 0; i < savedChords.length; i++) songTimeline.push(createChordEvent(savedChords[i].copy()));
    }

    statusMessage = 'A recommended song order was created.';
  }

  function sortColorsByFrequency(colors) {
    for (let i = 0; i < colors.length - 1; i++) {
      for (let j = i + 1; j < colors.length; j++) {
        if (colors[i].frequency > colors[j].frequency) {
          const temporary = colors[i];
          colors[i] = colors[j];
          colors[j] = temporary;
        }
      }
    }
  }

  // ── SONG PLAYBACK ─────────────────────────────────────────
  function startSongPlayback() {
    if (songTimeline.length === 0) {
      statusMessage = 'Add notes or chords first.';
      return;
    }
    stopEverything();
    songPlaying = true;
    nextSongEvent = 0;
    activeSongEvent = -1;
    lastSongEventTime = p.millis() - songEventDuration;
    statusMessage = 'Playing song.';
  }

  function updateSongPlayback() {
    if (!songPlaying) return;

    if (p.millis() - lastSongEventTime >= songEventDuration) {
      if (nextSongEvent >= songTimeline.length) {
        stopEverything();
        statusMessage = 'Song finished.';
        return;
      }

      stopAllTones();
      activeSongEvent = nextSongEvent;
      const event = songTimeline[nextSongEvent];
      if (event.eventType === 'note') playColorNote(event.note);
      else playChord(event.chord);
      nextSongEvent++;
      lastSongEventTime = p.millis();
    }
  }

  // ── ALBUM COVER ───────────────────────────────────────────
  function chooseAlbumCover() { selectInput(albumCoverSelected); }

  function albumCoverSelected(selection) {
    if (selection == null) {
      statusMessage = 'Album-cover selection canceled.';
      return;
    }
    p.loadImage(selection.url, (selectedImage) => {
      // Keep a small copy (it's stored in the visitor's browser with the song)
      const g = document.createElement('canvas');
      const s = Math.min(1, 440 / Math.max(selectedImage.width, selectedImage.height));
      g.width = Math.max(1, Math.round(selectedImage.width * s));
      g.height = Math.max(1, Math.round(selectedImage.height * s));
      g.getContext('2d').drawImage(selectedImage.canvas, 0, 0, g.width, g.height);
      const storedFile = g.toDataURL('image/jpeg', 0.85);

      pendingAlbumCover = p.loadImage(storedFile);
      pendingAlbumCoverPath = storedFile;
      statusMessage = 'Album cover selected. Save the song next.';
    }, () => { statusMessage = 'The album cover could not be loaded.'; });
  }

  // ── SAVE AND NAME SONG ────────────────────────────────────
  function beginSaveSong() {
    if (songTimeline.length === 0) {
      statusMessage = 'Create a song before saving.';
      return;
    }
    namingSong = true;
    songNameInput = '';
    stopEverything();
    statusMessage = 'Type a song name and press ENTER.';
  }

  function finishSavingSong() {
    let finalName = songNameInput.trim();
    if (finalName.length === 0) finalName = 'Untitled Song ' + (savedSongs.length + 1);

    const newSong = new SavedSong(finalName, copySongEvents(songTimeline), pendingAlbumCoverPath);
    savedSongs.push(newSong);
    selectedSong = newSong;
    saveSongLibrary();

    namingSong = false;
    songNameInput = '';
    pendingAlbumCover = null;
    pendingAlbumCoverPath = '';

    statusMessage = finalName + ' saved to the song library.';
  }

  function copySongEvents(originalEvents) {
    return originalEvents.map((event) => event.copy());
  }

  function drawSongNamingOverlay() {
    p.fill(0, 170);
    p.noStroke();
    p.rect(0, 0, p.width, p.height);

    const boxWidth = 560, boxHeight = 250;
    const boxX = p.width / 2 - boxWidth / 2;
    const boxY = p.height / 2 - boxHeight / 2;

    p.fill(246, 243, 237);
    p.rect(boxX, boxY, boxWidth, boxHeight, 18);

    p.fill(28, 34, 48);
    textAlign(p.LEFT);
    textFont(headingFont);
    p.text('Name Your Song', boxX + 35, boxY + 55);

    p.fill(100);
    textFont(bodyFont);
    p.text('Type a title, then press ENTER.', boxX + 35, boxY + 88);

    p.fill(225);
    p.stroke(45, 60);
    p.strokeWeight(2);
    p.rect(boxX + 35, boxY + 115, boxWidth - 70, 60, 10);

    p.fill(35);
    p.noStroke();
    textFont(headingFont);
    p.text(songNameInput + '|', boxX + 52, boxY + 153);

    p.fill(110);
    textFont(smallFont);
    p.text('ENTER: Save     ESC: Cancel', boxX + 35, boxY + 215);
  }

  // ── SONG LIBRARY ──────────────────────────────────────────
  function saveSongLibrary() { store('songs', { songs: savedSongs.map((s) => s.toJSON()) }); }

  function loadSongLibrary() {
    try {
      const root = stored('songs', shippedSongs);
      if (!root || !root.songs) return;
      for (const o of root.songs) savedSongs.push(savedSongFromJSON(o));
    } catch (error) { console.log('Song library error: ' + error.message); }
  }

  function savedSongFromJSON(o) {
    const coverPath = o.albumCoverPath ?? '';
    return new SavedSong(o.name, o.events.map(songEventFromJSON), coverPath);
  }

  function songEventFromJSON(o) {
    if (o.type === 'note') return createNoteEvent(colorSoundFromJSON(o.note));
    return createChordEvent(chordSoundFromJSON(o.chord));
  }

  function playSelectedSavedSong() {
    if (selectedSong == null) {
      statusMessage = 'Select a saved song first.';
      return;
    }
    songTimeline = copySongEvents(selectedSong.events);
    currentTab = STUDIO_TAB;
    startSongPlayback();
  }

  function copySelectedSongToStudio() {
    if (selectedSong == null) {
      statusMessage = 'Select a saved song first.';
      return;
    }
    stopEverything();
    songTimeline = copySongEvents(selectedSong.events);
    currentTab = STUDIO_TAB;
    statusMessage = selectedSong.name + ' copied into the studio.';
  }

  // ── STOP SOUND ────────────────────────────────────────────
  function stopAllTones() {
    if (soundTones == null) return;
    for (let i = 0; i < soundTones.length; i++) soundTones[i].stop();
    soundPlaying = false;
    imageChordPlaying = false;
  }

  function stopEverything() {
    songPlaying = false;
    nextSongEvent = 0;
    activeSongEvent = -1;
    stopAllTones();
  }

  // ── MOUSE INPUT ───────────────────────────────────────────
  p.mousePressed = () => {
    const mouseX = p.mouseX, mouseY = p.mouseY;
    if (mouseX < 0 || mouseY < 0 || mouseX > p.width || mouseY > p.height) return;
    if (namingSong) return;

    if (insideRect(mouseX, mouseY, 20, 10, 175, 44)) { currentTab = SCANNER_TAB; return; }
    if (insideRect(mouseX, mouseY, 205, 10, 175, 44)) { currentTab = STUDIO_TAB; return; }
    if (insideRect(mouseX, mouseY, 390, 10, 175, 44)) { currentTab = SONGS_TAB; return; }

    if (currentTab === SCANNER_TAB) handleScannerMouse();
    else if (currentTab === STUDIO_TAB) handleStudioMouse();
    else handleSongLibraryMouse();
  };

  function handleScannerMouse() {
    const { mouseX, mouseY } = p;
    if (scanButton.contains(mouseX, mouseY)) { scanColor(); return; }
    if (playColorButton.contains(mouseX, mouseY)) { playSelectedColor(); return; }
    if (stopButton.contains(mouseX, mouseY)) { stopEverything(); statusMessage = 'Sound stopped.'; return; }
    if (saveColorButton.contains(mouseX, mouseY)) { saveSelectedColor(); return; }
    selectRecentScanWithMouse();
    selectSavedColorWithMouse();
  }

  function handleStudioMouse() {
    const { mouseX, mouseY } = p;
    if (clearTimelineButton.contains(mouseX, mouseY)) { stopEverything(); songTimeline = []; statusMessage = 'Song timeline cleared.'; return; }
    if (playSongButton.contains(mouseX, mouseY)) { startSongPlayback(); return; }
    if (stopSongButton.contains(mouseX, mouseY)) { stopEverything(); statusMessage = 'Music stopped.'; return; }
    if (recommendButton.contains(mouseX, mouseY)) { recommendSong(); return; }
    if (chooseCoverButton.contains(mouseX, mouseY)) { chooseAlbumCover(); return; }
    if (saveSongButton.contains(mouseX, mouseY)) { beginSaveSong(); return; }
    if (uploadChordImageButton.contains(mouseX, mouseY)) { chooseChordImage(); return; }
    if (playChordButton.contains(mouseX, mouseY)) { playGeneratedChord(); return; }
    if (stopChordButton.contains(mouseX, mouseY)) { stopEverything(); statusMessage = 'Chord stopped.'; return; }
    if (saveChordButton.contains(mouseX, mouseY)) { saveGeneratedChord(); return; }
    if (addChordButton.contains(mouseX, mouseY)) { addGeneratedChordToSong(); return; }
    selectStudioColorWithMouse();
    selectStudioChordWithMouse();
  }

  function handleSongLibraryMouse() {
    const { mouseX, mouseY } = p;
    if (playSavedSongButton.contains(mouseX, mouseY)) { playSelectedSavedSong(); return; }
    if (addSavedSongButton.contains(mouseX, mouseY)) { copySelectedSongToStudio(); return; }

    const x = 25, rowY = 195, rowHeight = 76, listWidth = 600;
    const maximumVisible = Math.min(savedSongs.length, 7);
    for (let i = 0; i < maximumVisible; i++) {
      const y = rowY + i * rowHeight;
      if (insideRect(mouseX, mouseY, x, y, listWidth, 66)) {
        selectedSong = savedSongs[i];
        statusMessage = selectedSong.name + ' selected.';
        return;
      }
    }
  }

  function selectRecentScanWithMouse() {
    const sectionY = 555, cardWidth = 102, cardHeight = 130, gap = 10, startX = 25, cardY = sectionY + 78;
    const maximumVisible = 6;
    const startIndex = Math.max(0, recentScans.length - maximumVisible);
    for (let i = startIndex; i < recentScans.length; i++) {
      const x = startX + (i - startIndex) * (cardWidth + gap);
      if (insideRect(p.mouseX, p.mouseY, x, cardY, cardWidth, cardHeight)) {
        stopEverything();
        selectedColor = recentScans[i];
        statusMessage = selectedColor.colorName + ' selected.';
        return;
      }
    }
  }

  function selectSavedColorWithMouse() {
    const left = sidePanelX + 35, startY = 410, rowY = startY + 45, rowHeight = 50, rowWidth = sidePanelWidth - 70;
    const maximumRows = 6;
    const startIndex = Math.max(0, savedColors.length - maximumRows);
    for (let i = startIndex; i < savedColors.length; i++) {
      const y = rowY + (i - startIndex) * rowHeight;
      if (insideRect(p.mouseX, p.mouseY, left, y, rowWidth, 42)) {
        stopEverything();
        selectedColor = savedColors[i];
        statusMessage = selectedColor.colorName + ' selected.';
        return;
      }
    }
  }

  function selectStudioColorWithMouse() {
    const cardWidth = 104, cardHeight = 105, gap = 9, startX = 25, cardY = 215;
    const maximumVisible = Math.min(savedColors.length, 5);
    for (let i = 0; i < maximumVisible; i++) {
      const x = startX + i * (cardWidth + gap);
      if (insideRect(p.mouseX, p.mouseY, x, cardY, cardWidth, cardHeight)) {
        addColorToSong(savedColors[i]);
        return;
      }
    }
  }

  function selectStudioChordWithMouse() {
    const startX = 600, cardWidth = 130, cardHeight = 105, gap = 10, cardY = 215;
    const maximumVisible = Math.min(savedChords.length, 4);
    for (let i = 0; i < maximumVisible; i++) {
      const x = startX + i * (cardWidth + gap);
      if (insideRect(p.mouseX, p.mouseY, x, cardY, cardWidth, cardHeight)) {
        selectedChord = savedChords[i];
        addChordToSong(selectedChord);
        return;
      }
    }
  }

  function insideRect(pointX, pointY, x, y, rectWidth, rectHeight) {
    return pointX >= x && pointX <= x + rectWidth && pointY >= y && pointY <= y + rectHeight;
  }

  // ── KEYBOARD INPUT ────────────────────────────────────────
  p.keyPressed = () => {
    const key = p.key;
    if (namingSong) { handleSongNamingKeys(); return false; }

    if (key === 'x' || key === 'X') { stopEverything(); statusMessage = 'All sound stopped.'; return false; }
    if (key === '1') { currentTab = SCANNER_TAB; return false; }
    if (key === '2') { currentTab = STUDIO_TAB; return false; }
    if (key === '3') { currentTab = SONGS_TAB; return false; }
    if (key === 's' || key === 'S') { p.saveCanvas('chromaphone', 'png'); statusMessage = 'Screenshot saved.'; return false; }

    if (currentTab === SCANNER_TAB) handleScannerKeys();
    else if (currentTab === STUDIO_TAB) handleStudioKeys();
    return key === 'Escape' ? undefined : false;
  };

  function handleSongNamingKeys() {
    const { key, keyCode } = p;
    if (keyCode === p.ENTER || keyCode === p.RETURN) { finishSavingSong(); return; }
    if (keyCode === p.ESCAPE) {
      namingSong = false;
      songNameInput = '';
      statusMessage = 'Song naming canceled.';
      return;
    }
    if (keyCode === p.BACKSPACE) {
      if (songNameInput.length > 0) songNameInput = songNameInput.substring(0, songNameInput.length - 1);
      return;
    }
    if (key.length === 1 && songNameInput.length < 35) songNameInput += key;
  }

  function handleScannerKeys() {
    const key = p.key;
    if (key === ' ') scanColor();
    if (key === 'p' || key === 'P') playSelectedColor();
    if (key === 'l' || key === 'L') saveSelectedColor();
    if (key === 'c' || key === 'C') {
      recentScans = [];
      stopEverything();
      statusMessage = 'Recent scans cleared.';
    }
  }

  function handleStudioKeys() {
    const key = p.key;
    if (key === 'p' || key === 'P') startSongPlayback();
    if (key === 'r' || key === 'R') recommendSong();
    if (key === 'u' || key === 'U') chooseChordImage();
    if (key === 'h' || key === 'H') playGeneratedChord();
    if (key === 'c' || key === 'C') {
      stopEverything();
      songTimeline = [];
      statusMessage = 'Song timeline cleared.';
    }
  }

  // ── DRAWING HELPERS ───────────────────────────────────────
  function drawChordSwatches(chord, x, y, swatchWidth, swatchHeight) {
    const count = Math.max(1, chord.notes.length);
    const sectionWidth = swatchWidth / count;
    p.noStroke();
    for (let i = 0; i < chord.notes.length; i++) {
      p.fill(chord.notes[i].getProcessingColor());
      p.rect(x + i * sectionWidth, y, sectionWidth + 1, swatchHeight);
    }
  }

  function drawVerticalChordBlock(chord, x, y, blockWidth, blockHeight) {
    const count = Math.max(1, chord.notes.length);
    const sectionHeight = blockHeight / count;
    for (let i = 0; i < chord.notes.length; i++) {
      p.fill(chord.notes[i].getProcessingColor());
      p.rect(x, y + i * sectionHeight, blockWidth, sectionHeight + 1);
    }
  }

  // ── PORTFOLIO HOOKS ───────────────────────────────────────
  // While a song is being named, Esc cancels naming instead of closing the app
  p.wantsEscape = () => namingSong;
  // Closing the app (stop(): quiet the sound, release the camera)
  p.onDetach = () => {
    stopEverything();
    stopCamera();
    if (namingSong) { namingSong = false; songNameInput = ''; }
  };

  // ── CLASSES ───────────────────────────────────────────────
  class ColorSound {
    constructor(colorName, redValue, greenValue, blueValue, hueValue, saturationValue, brightnessValue) {
      this.colorName = colorName;
      this.redValue = redValue;
      this.greenValue = greenValue;
      this.blueValue = blueValue;
      this.hueValue = hueValue;
      this.saturationValue = saturationValue;
      this.brightnessValue = brightnessValue;
      this.calculateSoundValues();
    }

    calculateSoundValues() {
      const midiScale = [48, 50, 52, 53, 55, 57, 59, 60, 62, 64, 65, 67, 69, 71, 72, 74, 76];
      let scaleIndex = p.int(p.map(this.hueValue, 0, 360, 0, midiScale.length));
      scaleIndex = p.constrain(scaleIndex, 0, midiScale.length - 1);
      const midiNote = midiScale[scaleIndex];
      this.frequency = 440.0 * Math.pow(2, (midiNote - 69) / 12.0);
      this.noteName = this.midiToNoteName(midiNote);
      this.volume = p.constrain(p.map(this.brightnessValue, 0, 100, 0.07, 0.34), 0.05, 0.34);
      this.panValue = p.map(this.hueValue, 0, 360, -0.65, 0.65);
    }

    midiToNoteName(midiNote) {
      const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
      return noteNames[midiNote % 12] + (Math.floor(midiNote / 12) - 1);
    }

    getProcessingColor() { return p.color(this.redValue, this.greenValue, this.blueValue); }

    getSoundDescription() {
      if (this.saturationValue < 20) return 'Soft neutral tone';
      if (this.brightnessValue < 30) return 'Dark quiet tone';
      if (this.brightnessValue > 75 && this.saturationValue > 65) return 'Bright layered tone';
      return 'Clear color tone';
    }

    copy() {
      return new ColorSound(this.colorName, this.redValue, this.greenValue, this.blueValue, this.hueValue, this.saturationValue, this.brightnessValue);
    }

    toJSON() {
      return {
        colorName: this.colorName, red: this.redValue, green: this.greenValue, blue: this.blueValue,
        hue: this.hueValue, saturation: this.saturationValue, brightness: this.brightnessValue,
      };
    }
  }

  class ChordSound {
    constructor(name, sourceNotes) {
      this.name = name;
      this.notes = sourceNotes.map((note) => note.copy());
    }
    copy() { return new ChordSound(this.name, this.notes); }
    getNoteSummary() { return this.notes.map((n) => n.noteName).join(' '); }
    toJSON() { return { name: this.name, notes: this.notes.map((n) => n.toJSON()) }; }
  }

  class SongEvent {
    constructor() { this.eventType = ''; this.note = null; this.chord = null; }
    copy() {
      if (this.eventType === 'note') return createNoteEvent(this.note.copy());
      return createChordEvent(this.chord.copy());
    }
    toJSON() {
      const o = { type: this.eventType };
      if (this.eventType === 'note') o.note = this.note.toJSON();
      else o.chord = this.chord.toJSON();
      return o;
    }
  }

  class SavedSong {
    constructor(name, sourceEvents, albumCoverPath) {
      this.name = name;
      this.albumCoverPath = albumCoverPath;
      this.albumCover = null;
      this.events = sourceEvents.map((event) => event.copy());
      if (albumCoverPath != null && albumCoverPath.length > 0) {
        const url = albumCoverPath.startsWith('data:') ? albumCoverPath : DATA + albumCoverPath;
        p.loadImage(url, (img) => { this.albumCover = img; });
      }
    }
    toJSON() {
      return { name: this.name, albumCoverPath: this.albumCoverPath ?? '', events: this.events.map((e) => e.toJSON()) };
    }
  }

  class UIButton {
    constructor(x, y, buttonWidth, buttonHeight, label) {
      this.x = x;
      this.y = y;
      this.buttonWidth = buttonWidth;
      this.buttonHeight = buttonHeight;
      this.label = label;
    }
    display() {
      if (this.contains(p.mouseX, p.mouseY)) p.fill(50, 60, 80);
      else p.fill(31, 38, 53);
      p.noStroke();
      p.rect(this.x, this.y, this.buttonWidth, this.buttonHeight, 10);
      p.fill(255);
      textAlign(p.CENTER, p.CENTER);
      textFont(smallFont);
      p.text(this.label, this.x + this.buttonWidth / 2, this.y + this.buttonHeight / 2);
    }
    contains(pointX, pointY) {
      return pointX >= this.x && pointX <= this.x + this.buttonWidth && pointY >= this.y && pointY <= this.y + this.buttonHeight;
    }
  }
}
