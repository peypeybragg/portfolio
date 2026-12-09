// Josef Albers generator (Peyton Bragg), assignment 4
// Ported line-for-line from Processing (squExample.pde + squ.pde + squ2.pde) to p5.js.
// Like the original, it composes once in setup(): every visit gets a new composition.

export default function (p) {
  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(500, 500);
    p.background(245, 250, 245);
    p.fill(p.random(255), p.random(255), p.random(255));
    p.stroke(255);
    squ(10, 100, 50, 450, 300);
    squ(10, 200, 100, 400, 200, p.color(p.random(240, 255)), 5, p.color(225, 173, 1));
  };

  p.draw = () => {
    const randColor = p.color(p.random(255), p.random(255), 80); // eslint-disable-line no-unused-vars
  };

  // Processing picks squ() or squ2's version by how many arguments it gets
  function squ(pntCount, x, y, w, h, strokeCol, strokeWt, fillCol) {
    if (arguments.length <= 5) return squ1();
    return squ2(strokeCol, strokeWt, fillCol);
  }

  // squ.pde: each square to have 4 points and alternate colors and sizes
  function squ1() {
    // point 1
    const x1 = p.random(85, 105);
    const y1 = p.random(35, 55);
    // point 2
    const x2 = p.random(385, 405);
    const y2 = p.random(35, 55);
    // point 3
    const x3 = p.random(385, 405);
    const y3 = p.random(435, 455);
    // point 4
    const x4 = p.random(85, 105);
    const y4 = p.random(435, 455);

    p.beginShape();
    p.vertex(x1, y1);
    p.vertex(x2, y2);
    p.vertex(x3, y3);
    p.vertex(x4, y4);
    p.endShape(p.CLOSE);
  }

  // squ2.pde
  function squ2(strokeCol, strokeWt, fillCol) {
    const x1 = p.random(185, 205);
    const y1 = p.random(90, 110);
    // point 2
    const x2 = p.random(285, 305);
    const y2 = p.random(95, 110);
    // point 3
    const x3 = p.random(285, 305);
    const y3 = p.random(385, 405);
    // point 4
    const x4 = p.random(185, 205);
    const y4 = p.random(385, 405);

    p.stroke(strokeCol);
    p.strokeWeight(strokeWt);
    p.fill(fillCol);
    p.beginShape();
    p.vertex(x1, y1);
    p.vertex(x2, y2);
    p.vertex(x3, y3);
    p.vertex(x4, y4);
    p.endShape(p.CLOSE);
  }
}
