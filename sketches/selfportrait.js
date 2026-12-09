// Self-Portrait (Peyton Bragg), an early Processing sketch built from shapes.
// Ported from Processing (PBragg_Slef_Portraite.pde) to p5.js.
// The original draws everything once in setup(); its draw() showed an image
// that was never loaded, so that line is left out and the portrait stays as drawn.

export default function (p) {
  p.setup = () => {
    p.pixelDensity(2);
    p.createCanvas(400, 400);

    // background
    // cream
    p.fill(255, 253, 208);
    p.rect(0, 0, 250, 300);
    p.rect(250, 300, 250, 300);
    // charcoal
    p.fill(54, 69, 79);
    p.rect(250, 0, 250, 300);
    p.rect(0, 300, 250, 300);

    // neck
    p.fill(199, 78, 81);
    p.rect(150, 330, 100, 100);

    // ears
    p.fill(249, 146, 86);
    p.ellipse(100, 230, 50, 80);
    p.fill(251, 222, 156);
    p.ellipse(300, 230, 50, 80);

    // base of face
    p.fill(255, 192, 203);
    p.arc(200, 200, 220, 320, 0, p.PI + p.QUARTER_PI, p.CHORD);

    // eyes
    p.fill(226, 201, 158);
    p.ellipse(250, 200, 50, 20);
    p.fill(170, 116, 160);
    p.ellipse(150, 200, 50, 20);

    // pupils
    p.fill(184, 157, 187);
    p.ellipse(250, 200, 20, 20);
    p.fill(247, 199, 103);
    p.ellipse(150, 200, 20, 20);

    // nose
    p.fill(100, 47, 55);
    p.ellipse(200, 250, 45, 25);

    // cheeks
    p.fill(192, 53, 15);
    p.ellipse(130, 250, 40, 30);
    p.fill(133, 39, 54);
    p.ellipse(270, 250, 40, 30);

    // glasses
    p.fill(69, 21, 27);
    // left frame
    p.rect(190, 200, 20, 8);
    p.rect(210, 170, 8, 60);
    p.rect(219, 170, 80, 8);
    p.rect(219, 222, 80, 8);
    p.rect(300, 170, 8, 60);
    // right frame
    p.rect(190, 170, 8, 60);
    p.rect(110, 222, 80, 8);
    p.rect(110, 170, 8, 60);
    p.rect(110, 170, 80, 8);

    // mark
    p.fill(175, 40, 170);
    p.ellipse(155, 285, 10, 10);

    // earrings
    p.fill(198, 192, 66);
    p.ellipse(100, 275, 30, 30);
    p.fill(46, 104, 187);
    p.ellipse(100, 300, 10, 30);
    p.ellipse(300, 275, 30, 30);
    p.fill(198, 192, 66);
    p.ellipse(300, 300, 10, 30);

    // smile
    p.fill(170, 196, 188);
    p.arc(200, 300, 90, 70, 0, p.PI);

    // necklace
    // outside
    p.fill(71, 112, 129);
    p.ellipse(150, 380, 30, 30);
    p.fill(148, 161, 195);
    p.ellipse(250, 380, 30, 30);
    // inside
    p.fill(247, 132, 179);
    p.ellipse(170, 395, 30, 30);
    p.fill(239, 180, 117);
    p.ellipse(230, 395, 30, 30);
    // center
    p.fill(237, 190, 228);
    p.ellipse(200, 400, 30, 30);
  };

  // Redraw nothing; one more frame so the studio picks up the finished canvas
  p.draw = () => { if (p.frameCount > 1) p.noLoop(); };
}
