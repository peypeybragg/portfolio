// ColorBlind+ Smart Camera Prototype (Peyton Bragg), week 5
// Colorblind aid for sports. Ported from Processing (visionpro.pde) to p5.js.
//
// For the web: the camera turns on when a visitor opens the app (and off when they
// close it); until then the frame shows the toolbar waiting for a camera. The pixel
// filters are the same math as the original, done directly on the pixel arrays.
// Keys: 0–5 modes · + / − strength · S screenshot (downloads)

export const meta = {
  app: true,
  title: 'ColorBlind+',
  hint: '0–5 or click a mode · + / − strength · S screenshot · Esc closes',
};

export default function (p) {
  let camera = null;
  let cameraStatus = 'Click the frame to open the camera';
  let processedFrame = null;

  // Current viewing mode
  let mode = 0;

  // Adjustment values
  let enhancementStrength = 1.25;
  let contrastAmount = 1.35;
  const edgeThreshold = 35;

  // Interface dimensions
  const toolbarHeight = 90;

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(1200, 720);
    p.textFont('Arial');
    p.textStyle(p.BOLD);
    p.textSize(18);
  };

  p.draw = () => {
    p.background(12, 15, 18);

    if (camera && camera.width > 0 && camera.height > 0 && camera.loadedmetadata) {
      camera.loadPixels();
      processedFrame = applyCurrentMode(camera);
      drawVideoDisplay(camera, processedFrame);
    } else {
      p.fill(140);
      p.textAlign(p.CENTER, p.CENTER);
      p.textSize(20);
      p.text(cameraStatus, p.width / 2, (p.height - toolbarHeight) / 2);
    }

    drawToolbar();
    drawModeLabel();
  };

  // ── Camera (Capture) ──────────────────────────────────────
  function startCamera() {
    if (camera) return;
    if (!navigator.mediaDevices?.getUserMedia) { cameraStatus = 'No camera detected.'; return; }
    cameraStatus = 'Starting camera…';
    camera = p.createCapture({ video: { width: 640, height: 480 }, audio: false }, () => { cameraStatus = ''; });
    camera.size(640, 480);
    camera.hide();
    setTimeout(() => { if (camera && !camera.loadedmetadata) cameraStatus = 'Camera unavailable (allow camera access to use it).'; }, 8000);
  }
  function stopCamera() {
    if (!camera) return;
    camera.elt.srcObject?.getTracks?.().forEach((t) => t.stop());
    camera.remove();
    camera = null;
    cameraStatus = 'Click the frame to open the camera';
  }
  p.onAttach = startCamera;
  p.onDetach = stopCamera;

  // ── Modes ─────────────────────────────────────────────────
  const buffers = {};
  function frameBuffer(name, w, h) {
    let img = buffers[name];
    if (!img || img.width !== w || img.height !== h) img = buffers[name] = p.createImage(w, h);
    img.loadPixels();
    return img;
  }

  function applyCurrentMode(source) {
    if (mode === 1) return enhanceContrast(source);
    if (mode === 2) return redGreenAssist(source);
    if (mode === 3) return blueYellowAssist(source);
    if (mode === 4) return lowVisionMode(source);
    if (mode === 5) return edgeAssist(source);
    return source; // mode 0: the camera as-is
  }

  function drawVideoDisplay(original, enhanced) {
    const displayHeight = p.height - toolbarHeight - 65;
    const panelWidth = p.width / 2.0;

    p.fill(255);
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(20);
    p.text('ORIGINAL', panelWidth / 2, 35);
    p.text('COLORBLIND+ VIEW', panelWidth + panelWidth / 2, 35);

    p.imageMode(p.CORNER);
    p.image(original, 0, 60, panelWidth, displayHeight);
    p.image(enhanced, panelWidth, 60, panelWidth, displayHeight);

    p.stroke(190, 255, 60);
    p.strokeWeight(3);
    p.line(panelWidth, 60, panelWidth, 60 + displayHeight);
    p.noStroke();
  }

  // Apply a per-pixel function (r, g, b) → [r, g, b] into a reusable image
  function mapPixels(name, source, fn) {
    const result = frameBuffer(name, source.width, source.height);
    const src = source.pixels, dst = result.pixels;
    for (let i = 0; i < src.length; i += 4) {
      const [r, g, b] = fn(src[i], src[i + 1], src[i + 2]);
      dst[i] = r; dst[i + 1] = g; dst[i + 2] = b; dst[i + 3] = 255; // Uint8ClampedArray = constrain(…, 0, 255)
    }
    result.updatePixels();
    return result;
  }

  function enhanceContrast(source, name = 'contrast') {
    return mapPixels(name, source, (r, g, b) => [
      adjustContrast(r, contrastAmount),
      adjustContrast(g, contrastAmount),
      adjustContrast(b, contrastAmount),
    ]);
  }

  function redGreenAssist(source) {
    return mapPixels('redgreen', source, (r, g, b) => {
      const brightnessValue = (r + g + b) / 3.0;
      // Separate red and green information by shifting
      // the image toward blue and yellow distinctions.
      const newR = r * 1.15 + brightnessValue * 0.10;
      const newG = g * 0.85;
      const newB = b * 1.20 + g * 0.15;
      return [adjustContrast(newR, enhancementStrength), adjustContrast(newG, enhancementStrength), adjustContrast(newB, enhancementStrength)];
    });
  }

  function blueYellowAssist(source) {
    return mapPixels('blueyellow', source, (r, g, b) => {
      // Increase separation between blue and yellow regions.
      const newR = r * 1.10;
      const newG = g * 1.08;
      const newB = b * 0.75 + r * 0.20;
      return [adjustContrast(newR, enhancementStrength), adjustContrast(newG, enhancementStrength), adjustContrast(newB, enhancementStrength)];
    });
  }

  function lowVisionMode(source) {
    return mapPixels('lowvision', source, (r, g, b) => {
      const grayValue = adjustContrast(r * 0.299 + g * 0.587 + b * 0.114, 1.8);
      return [grayValue, grayValue, grayValue];
    });
  }

  function edgeAssist(source) {
    const base = enhanceContrast(source, 'edgebase');
    const result = frameBuffer('edges', base.width, base.height);
    const bp = base.pixels, rp = result.pixels;
    rp.set(bp);

    const w = base.width, h = base.height;
    // brightness() = the largest of r, g, b
    const bright = (i) => Math.max(bp[i], bp[i + 1], bp[i + 2]);

    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const location = (x + y * w) * 4;
        const rightLocation = (x + 1 + y * w) * 4;
        const lowerLocation = (x + (y + 1) * w) * 4;

        const currentBrightness = bright(location);
        const difference = Math.abs(currentBrightness - bright(rightLocation)) + Math.abs(currentBrightness - bright(lowerLocation));

        if (difference > edgeThreshold) {
          rp[location] = 190; rp[location + 1] = 255; rp[location + 2] = 60;
        }
      }
    }
    result.updatePixels();
    return result;
  }

  function adjustContrast(value, amount) {
    return (value - 128) * amount + 128;
  }

  // ── Interface ─────────────────────────────────────────────
  function drawToolbar() {
    const toolbarY = p.height - toolbarHeight;

    p.fill(20, 24, 28);
    p.noStroke();
    p.rect(0, toolbarY, p.width, toolbarHeight);

    const labels = ['0 NORMAL', '1 CONTRAST', '2 RED/GREEN', '3 BLUE/YELLOW', '4 LOW VISION', '5 OUTLINES'];

    const margin = 20, gap = 10;
    const buttonWidth = (p.width - margin * 2 - gap * (labels.length - 1)) / labels.length;

    for (let i = 0; i < labels.length; i++) {
      const x = margin + i * (buttonWidth + gap);
      const y = toolbarY + 22;

      if (mode === i) p.fill(190, 255, 60);
      else p.fill(45, 51, 58);
      p.rect(x, y, buttonWidth, 44, 8);

      if (mode === i) p.fill(10);
      else p.fill(255);
      p.textAlign(p.CENTER, p.CENTER);
      p.textSize(13);
      p.text(labels[i], x + buttonWidth / 2, y + 22);
    }
  }

  function drawModeLabel() {
    const currentMode = ['Normal Camera', 'Enhanced Contrast', 'Red–Green Assistance', 'Blue–Yellow Assistance',
      'Low-Vision High Contrast', 'Player and Object Edge Assistance'][mode];

    p.fill(190, 255, 60);
    p.textAlign(p.RIGHT, p.CENTER);
    p.textSize(15);
    p.text(currentMode, p.width - 20, p.height - toolbarHeight - 22);
  }

  p.keyPressed = () => {
    const key = p.key;
    if (key >= '0' && key <= '5' && key.length === 1) mode = Number(key);

    if (key === '+' || key === '=') {
      enhancementStrength += 0.05;
      contrastAmount += 0.05;
    }

    if (key === '-' || key === '_') {
      enhancementStrength = Math.max(1.0, enhancementStrength - 0.05);
      contrastAmount = Math.max(1.0, contrastAmount - 0.05);
    }

    if (key === 's' || key === 'S') p.saveCanvas('ColorBlindPlus', 'png');
    return key === 'Escape' ? undefined : false;
  };

  p.mousePressed = () => {
    const { mouseX, mouseY } = p;
    if (mouseY < p.height - toolbarHeight || mouseY > p.height || mouseX < 0 || mouseX > p.width) return;

    const numberOfButtons = 6, margin = 20, gap = 10;
    const buttonWidth = (p.width - margin * 2 - gap * (numberOfButtons - 1)) / numberOfButtons;

    for (let i = 0; i < numberOfButtons; i++) {
      const x = margin + i * (buttonWidth + gap);
      const y = p.height - toolbarHeight + 22;
      if (mouseX >= x && mouseX <= x + buttonWidth && mouseY >= y && mouseY <= y + 44) mode = i;
    }
  };
}
