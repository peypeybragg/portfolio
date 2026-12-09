// Sheep brain with barn on its mind (Peyton Bragg), midterm
// Ported line-for-line from Processing (pbragg_p6__4_.pde) to p5.js.

export default function (p) {
  let barnAngle = 0; // rotation angle for barn
  const barnRotationSpeed = 0.02;

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(600, 600);
  };

  p.draw = () => {
    p.background(101, 120, 149);

    // sheep face
    p.fill(0, 0, 0);
    p.ellipse(150, 400, 100, 50);
    p.ellipse(450, 400, 100, 50);

    p.fill(251, 198, 207);
    p.ellipse(150, 400, 70, 30);
    p.ellipse(450, 400, 70, 30);

    p.fill(0, 0, 0);
    p.ellipse(300, 484, 320, 220);
    p.ellipse(300, 394, 220, 220);

    p.fill(255);
    // white scallop fluff
    p.noStroke();
    p.ellipse(300, 335, 300, 100);
    p.ellipse(300, 290, 50, 50);
    p.ellipse(245, 295, 50, 50);
    p.ellipse(195, 305, 50, 50);
    p.ellipse(150, 330, 50, 50);

    p.ellipse(295, 390, 50, 50);
    p.ellipse(235, 380, 50, 50);
    p.ellipse(180, 375, 50, 50);
    p.ellipse(350, 375, 50, 50);
    p.ellipse(405, 365, 50, 50);
    p.ellipse(445, 335, 50, 50);
    p.ellipse(405, 300, 50, 50);
    p.ellipse(355, 290, 50, 50);

    p.stroke(0);
    p.strokeWeight(1);
    // eyes
    p.fill(255);
    p.ellipse(250, 420, 50, 50);
    p.ellipse(350, 420, 50, 50);
    p.fill(0, 0, 0);
    p.ellipse(250, 410, 20, 20);
    p.ellipse(350, 410, 20, 20);

    // pink accents
    p.fill(251, 198, 207);
    p.ellipse(300, 470, 70, 30);

    p.fill(115, 111, 111);
    p.ellipse(300, 550, 50, 50);

    // thought bubble
    p.fill(255);
    p.ellipse(350, 250, 70, 30);
    p.ellipse(400, 220, 70, 30);
    poly(450, 105, 100, 15);

    // barn
    p.push(); // isolate transformations
    p.translate(450, 105); // center of the polygon
    p.rotate(barnAngle);

    const barnSize = 60; // size of barn
    // barn base
    p.fill(200, 50, 50);
    p.rectMode(p.CENTER);
    p.rect(0, 0, barnSize, barnSize);

    // barn roof
    p.fill(150, 30, 30);
    p.triangle(-35, -30, 35, -30, 0, -60);

    p.pop();

    barnAngle += barnRotationSpeed; // increment rotation
  };

  // POLYGON FUNCTION
  function poly(x, y, r, ptCount) {
    let theta = 0.0;
    p.beginShape();
    for (let i = 0; i < ptCount; i++) {
      const pt1x = x + p.cos(theta) * r;
      const pt1y = y + p.sin(theta) * r;
      p.vertex(pt1x, pt1y);
      theta += p.TWO_PI / ptCount;
    }
    p.endShape(p.CLOSE);
  }
}
