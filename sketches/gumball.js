// Gumball Machine: particle system (Peyton Bragg)
// Ported line-for-line from Processing (project7_pbragg.pde + poly.pde) to p5.js.
// The studio runs it inside a frame on the flash wall; clicking the frame = mousePressed().

export default function (p) {
  // use arrays to manage a large collection of things
  const PART_COUNT = 100;

  const ptCount = new Array(PART_COUNT);
  const tx = new Array(PART_COUNT);
  const ty = new Array(PART_COUNT);

  const spdX = new Array(PART_COUNT);
  const spdY = new Array(PART_COUNT);

  const gravity = 0.125;
  const damping = new Array(PART_COUNT);
  const friction = new Array(PART_COUNT);

  const polyRad = new Array(PART_COUNT);

  const strokeWt = new Array(PART_COUNT);
  const fillCol = new Array(PART_COUNT);
  const strokeCol = new Array(PART_COUNT);

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(400, 600);
    p.colorMode(p.HSB, 360, 100, 100); // make more pastel

    for (let i = 0; i < PART_COUNT; i++) {
      ptCount[i] = p.int(p.random(12, 15));
      tx[i] = 0.0;
      ty[i] = 0.0;

      spdX[i] = p.random(-1.2, 2.2);
      spdY[i] = p.random(-15);
      damping[i] = p.random(0.4, 0.9); // material
      friction[i] = p.random(0.4, 0.9);
      polyRad[i] = 20; // size of the polygons
      strokeWt[i] = p.random(0.5, 3);

      // muted colors
      fillCol[i] = p.color(p.random(360), p.random(20, 50), p.random(60, 90));
      strokeCol[i] = p.color(p.random(360), p.random(10, 40), p.random(40, 80));
    }

    p.colorMode(p.RGB, 255);
  };

  p.draw = () => {
    p.background(230, 241, 250);
    // global translate
    p.translate(p.width / 2, p.height / 2);
    p.push();
    p.noStroke();
    p.fill(200, 0, 0); // red base
    p.rectMode(p.CENTER);
    p.rect(0, p.height / 2 - 60, 200, 100, 20); // base

    p.fill(180, 0, 0);
    p.rect(0, p.height / 2 - 120, 150, 60, 20); // middle

    // --- glass dome ---
    p.fill(255, 255, 255, 80); // translucent glass
    p.ellipse(0, 0, 300, 300); // dome
    p.pop();

    // for each particle
    for (let i = 0; i < PART_COUNT; i++) {
      p.push();
      p.translate(tx[i], ty[i]);
      // the actual polygon
      poly(ptCount[i], polyRad[i], fillCol[i], strokeCol[i], strokeWt[i]);

      tx[i] += spdX[i];
      spdY[i] += gravity;
      ty[i] += spdY[i];

      tx[i] += spdX[i];
      spdY[i] += gravity;
      ty[i] += spdY[i];

      const domeRadius = 150; // bowl size

      const distFromCenter = p.dist(0, 0, tx[i], ty[i]);
      if (distFromCenter > domeRadius - polyRad[i]) {
        // bounce back toward the center
        const angle = p.atan2(ty[i], tx[i]);
        const nx = p.cos(angle);
        const ny = p.sin(angle);

        // reflect the velocity vector
        const dot = spdX[i] * nx + spdY[i] * ny;
        spdX[i] -= 2 * dot * nx;
        spdY[i] -= 2 * dot * ny;

        // reposition to stay inside dome
        tx[i] = nx * (domeRadius - polyRad[i]);
        ty[i] = ny * (domeRadius - polyRad[i]);

        // apply damping/friction for realism
        spdX[i] *= friction[i];
        spdY[i] *= damping[i];
      }

      p.pop();
    }
  };

  p.mousePressed = () => {
    for (let i = 0; i < PART_COUNT; i++) {
      // give each gumball an upward kick
      spdY[i] = p.random(-12, -20); // bounce upward
      spdX[i] += p.random(-1, 1); // add a bit of sideways variation

      // add a tiny nudge in case they're "resting"
      ty[i] -= 5;
    }
  };

  // poly.pde: create a custom polygon
  function poly(ptCount, rad, strokeCol, fillCol, strokeWt) {
    p.stroke(strokeCol);
    p.fill(fillCol);
    p.strokeWeight(strokeWt);

    let theta = 0.0;
    p.beginShape(); // begin recording point data

    for (let i = 0; i < ptCount; i++) {
      const px = p.cos(theta) * rad;
      const py = p.sin(theta) * rad;
      p.vertex(px, py); // input and store the point data
      theta += p.TWO_PI / ptCount;
      p.noStroke();
      p.fill(fillCol);
      p.ellipse(0, 0, rad * 2, rad * 2);
      p.fill(255, 255, 255, 100);
      p.ellipse(-rad / 3, -rad / 3, rad / 2, rad / 2); // highlight
    }

    p.endShape(p.CLOSE); // stop recording and draw to the screen
  }
}
