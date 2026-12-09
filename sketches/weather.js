// Weather project: snow mountain scene with yeti (Peyton Bragg)
// Ported line-for-line from Processing (weather_scene.pde + Snowflake.pde) to p5.js.

export default function (p) {
  const snow = new Array(300);

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(800, 800);

    // create snowflakes
    for (let i = 0; i < snow.length; i++) snow[i] = new Snowflake();
  };

  p.draw = () => {
    p.background(32, 42, 68);

    drawMountains();
    drawYeti();

    // update + display each snowflake
    for (let i = 0; i < snow.length; i++) {
      snow[i].update();
      snow[i].display();
    }
  };

  function drawMountains() {
    // layer 1 (darkest)
    p.fill(66, 73, 82);
    p.triangle(200, 100, -200, 800, 450, 800);
    p.triangle(400, 350, 100, 800, 700, 800);
    p.triangle(700, 50, 450, 800, 900, 800);

    // layer 2 (middle)
    p.fill(88, 89, 91);
    p.triangle(0, 90, -50, 800, 50, 800);
    p.triangle(800, 100, 600, 800, 900, 800);
    p.triangle(600, 230, 400, 800, 700, 800);
    p.triangle(300, 130, 200, 800, 500, 800);
    p.triangle(120, 300, -20, 800, 344, 800);

    // layer 3 (lightest)
    p.fill(147, 151, 153);
    p.triangle(200, 350, 100, 800, 400, 800);
    p.triangle(650, 350, 450, 800, 950, 800);
  }

  function drawYeti() {
    p.fill(255);
    p.ellipse(700, 800, 280, 250);
    p.ellipse(700, 700, 150, 200);
    p.fill(101, 120, 149);
    p.ellipse(700, 710, 100, 90);
    p.fill(0, 0, 0);
    p.ellipse(715, 710, 10, 10);
    p.ellipse(695, 710, 10, 10);
  }

  class Snowflake {
    constructor() {
      this.x = p.random(p.width);
      this.y = p.random(-800, 0);
      this.speed = p.random(1, 3);
      this.size = p.random(2, 5);
    }

    update() {
      this.y += this.speed;
      // reset when reaching bottom
      if (this.y > p.height) {
        this.y = p.random(-200, 0);
        this.x = p.random(p.width);
      }
    }

    display() {
      p.fill(255);
      p.noStroke();
      p.ellipse(this.x, this.y, this.size, this.size);
    }
  }
}
