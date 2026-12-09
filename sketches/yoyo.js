// Yo-yo scene with 2 people (Peyton Bragg), module 1
// Ported from Processing (yoyo.pde, Scene, Trick, Rock, CRCPSphere, GeomStyle,
// GeomDynamics, Dim3) to p5.js. P3D → p5's WEBGL mode; p5 puts the origin in the
// middle of the canvas, so each frame starts by moving it back to Processing's top-left.

export default function (p) {
  const sphereCount = 2; // how many yoyos

  let bg; // connecting the scene

  const ss = new Array(sphereCount);
  const dim = new Dim3(500, 500, 500);

  const anchors = [
    p.createVector(-150, -600, 0), // left yoyo string start
    p.createVector(150, -600, 0), // right yoyo string start
  ];
  // the lower the number the higher up the string starts

  p.setup = () => {
    p.pixelDensity(1);
    p.createCanvas(800, 800, p.WEBGL);

    bg = new Scene();
    for (let i = 0; i < ss.length; i++) {
      const gs = new GeomStyle(p.color(254, 67, 21), p.color(255, 219, 88), p.random(1, 6));
      const gd = new GeomDynamics(p.createVector(0, 3, 0), 0, 1, 0.95);

      if (i === 0) {
        // LEFT YOYO: Loop the Loop
        ss[i] = new LoopSphere(p.createVector(0, 0, 0), p.random(70, 100), gs, gd, anchors[i]);
      } else if (i === 1) {
        // RIGHT YOYO: Around the World
        ss[i] = new TrickSphere(p.createVector(0, 0, 0), p.random(70, 100), gs, gd, anchors[i]);
      }
    }
  };

  p.draw = () => {
    p.translate(-p.width / 2, -p.height / 2); // Processing's top-left origin
    p.background(133, 176, 193);
    p.noStroke();
    bg.display();
    p.translate(p.width / 2, p.height / 2, -100);
    p.rotateY((p.frameCount * p.PI) / 720);
    p.noFill();

    for (let i = 0; i < ss.length; i++) {
      ss[i].draw();
      ss[i].move();
      ss[i].collide(dim);

      // string addition
      p.stroke(255, 253, 208);
      p.strokeWeight(7);
      p.line(anchors[i].x, anchors[i].y, anchors[i].z, ss[i].trans.x, ss[i].trans.y, ss[i].trans.z);

      // back to guided video code
      p.stroke(255);
      p.strokeWeight(0.25);
      for (let j = 0; j < ss.length; j++) {
        if (i !== j) {
          if (p.dist(ss[i].trans.x, ss[i].trans.y, ss[i].trans.z, ss[j].trans.x, ss[j].trans.y, ss[j].trans.z) < 40) {
            p.line(ss[i].trans.x, ss[i].trans.y, ss[i].trans.z, ss[j].trans.x, ss[j].trans.y, ss[j].trans.z);
          }
        }
      }
    }
  };

  // ── Scene.pde ─────────────────────────────────────────────
  function Scene() {
    this.display = () => {
      p.lights(); // makes everything look 3D
      grass();
      leg();
      shorts();
      shoe();
    };
  }

  function shadow(x, y, w, h) {
    p.push();
    p.noStroke();
    p.fill(0, 0, 0, 60); // transparent shadow
    p.translate(x, y, -5); // slightly under the object
    p.ellipse(0, 0, w, h);
    p.pop();
  }

  // GRASS
  function grass() {
    p.push();
    p.fill(111, 148, 96);
    p.translate(400, 700, -50); // move down + back
    p.box(850, 500, 50); // ground as a big flat box
    p.pop();
  }

  // LEG
  function leg() {
    // left leg
    p.push();
    p.fill(255, 217, 178);
    p.translate(20, 350, 0);
    p.box(40, 300, 40);
    p.pop();

    // right leg
    p.push();
    p.fill(204, 142, 116);
    p.translate(780, 350, 0);
    p.box(40, 300, 40);
    p.pop();
  }

  // SHORTS
  function shorts() {
    // left short
    p.push();
    p.fill(59, 113, 159);
    p.translate(50, 100, 0);
    p.box(100, 200, 50);
    p.pop();

    // right short
    p.push();
    p.translate(750, 200, 0);
    p.box(100, 400, 50);
    p.pop();

    // cuffs
    p.push();
    p.fill(85, 124, 153);
    p.translate(55, 200, 0);
    p.box(110, 40, 50);
    p.pop();

    p.push();
    p.translate(765, 400, 0);
    p.box(150, 40, 50);
    p.pop();
  }

  // SHOE
  function shoe() {
    // left shoe (three spheres)
    p.push();
    p.fill(254, 245, 218);
    p.translate(0, 575, 0);
    p.sphere(80);
    p.pop();

    p.push();
    p.fill(169, 5, 5);
    p.translate(0, 550, 0);
    p.sphere(80);
    p.pop();

    p.push();
    p.fill(169, 5, 5);
    p.translate(0, 480, 0);
    p.sphere(40);
    p.pop();

    // right shoe
    p.push();
    p.fill(106, 61, 88);
    p.translate(730, 575, 0);
    p.sphere(80);
    p.pop();

    p.push();
    p.fill(228, 173, 196);
    p.translate(730, 550, 0);
    p.sphere(80);
    p.pop();

    p.push();
    p.translate(780, 480, 0);
    p.sphere(40);
    p.pop();

    shadow(0, 590, 200, 50);
    shadow(730, 590, 200, 50);
  }

  // ── GeomStyle.pde / GeomDynamics.pde / Dim3.pde ───────────
  function GeomStyle(strokeCol, fillCol, strokeWt) {
    this.strokeCol = strokeCol;
    this.fillCol = fillCol;
    this.strokeWt = strokeWt;
  }

  function GeomDynamics(spd, gravity, damping, friction) {
    this.spd = spd;
    this.gravity = gravity;
    this.damping = damping;
    this.friction = friction;
  }

  function Dim3(w, h, d) {
    this.w = w;
    this.h = h;
    this.d = d;
  }

  // ── CRCPSphere.pde ────────────────────────────────────────
  class CRCPSphere {
    constructor(trans, rad, gs, gd) {
      this.trans = trans;
      this.rad = rad;
      this.gs = gs;
      this.gd = gd;
    }

    draw() {
      p.stroke(this.gs.strokeCol);
      p.fill(this.gs.fillCol);
      p.strokeWeight(this.gs.strokeWt);
      p.push();
      p.translate(this.trans.x, this.trans.y, this.trans.z);
      p.sphere(this.rad, 24, 24); // sphereDetail(40) in Processing; p5 only draws the stroke lines up to 24
      p.rotateY(p.frameCount * 0.01);
      p.pop();
    }

    move() {
      this.trans.x += this.gd.spd.x;
      this.gd.spd.y += this.gd.gravity;
      this.trans.y += this.gd.spd.y;
      this.trans.z += this.gd.spd.z;
    }

    collide(dim) {
      const { trans, gd, rad } = this;
      // right edge collision detection
      if (trans.x >= dim.w / 2 - rad) gd.spd.x *= -1;
      // left edge collision detection
      else if (trans.x <= -dim.w / 2 + rad) gd.spd.x *= -1;

      if (trans.y >= dim.h / 2 - rad) {
        trans.y = dim.h / 2 - rad; // fake perfection
        gd.spd.y *= -1;
        gd.spd.y *= gd.damping;
        gd.spd.x *= gd.friction;
      } else if (trans.y <= -dim.h / 2 + rad) {
        trans.y = -dim.h / 2 + rad; // fake perfection
        gd.spd.y *= -1;
        gd.spd.y *= gd.damping;
        gd.spd.x *= gd.friction;
      }

      // z, depth front
      if (trans.z >= dim.d / 2 - rad) gd.spd.z *= -1;
      // back collision detection
      else if (trans.z <= -dim.d / 2 + rad) gd.spd.z *= -1;
    }
  }

  // ── Trick.pde: Around the World ───────────────────────────
  class TrickSphere extends CRCPSphere {
    constructor(trans, rad, gs, gd, anchor) {
      super(trans, rad, gs, gd);
      this.angle = 0;
      this.dropped = false; // yoyo has fallen to max length
      this.maxDrop = 400; // how far down before trick
      this.goingDown = true;
      this.liftSpeed = 2.0;
      this.baseX = anchor.x;
      this.baseY = anchor.y;
      this.baseZ = anchor.z;
    }

    move() {
      const { trans, gd } = this;
      if (!this.dropped) {
        // 1. NORMAL YOYO DROP
        gd.spd.y += gd.gravity;
        trans.y += gd.spd.y;
        if (trans.y > this.baseY + this.maxDrop) {
          this.dropped = true;
          this.topY = this.baseY;
          this.bottomY = this.baseY + this.maxDrop;
          trans.y = this.bottomY;
        }
        return;
      }

      // 2. UP/DOWN YOYO MOTION
      if (this.goingDown) {
        trans.y += this.liftSpeed;
        if (trans.y > this.bottomY) this.goingDown = false;
      } else {
        trans.y -= this.liftSpeed;
        if (trans.y < this.topY) this.goingDown = true;
      }

      // 3. AROUND-THE-WORLD TRICK
      this.angle += 0.05;
      const r = 80;
      trans.x = this.baseX + p.cos(this.angle) * r;
      trans.z = this.baseZ + p.sin(this.angle) * 20;
    }
  }

  // ── Rock.pde: Loop the Loop ───────────────────────────────
  class LoopSphere extends CRCPSphere {
    constructor(trans, rad, gs, gd, anchor) {
      super(trans, rad, gs, gd);
      this.angle = 0;
      this.dropped = false;
      this.maxDrop = 200; // initial drop
      this.goingDown = true; // anchor of the hand
      this.liftSpeed = 2.0;
      // locks in the hand to origin point
      this.baseX = anchor.x;
      this.baseY = anchor.y;
      this.baseZ = anchor.z;
    }

    move() {
      const { trans, gd } = this;
      // 1. Drop until bottom
      if (!this.dropped) {
        gd.spd.y += gd.gravity;
        trans.y += gd.spd.y;
        if (trans.y > this.baseY + this.maxDrop) {
          this.dropped = true;
          this.topY = this.baseY;
          this.bottomY = this.baseY + this.maxDrop;
          trans.y = this.bottomY;
        }
        return;
      }

      // 2. YOYO UP/DOWN OSCILLATION
      if (this.goingDown) {
        trans.y += this.liftSpeed;
        if (trans.y > this.bottomY) this.goingDown = false;
      } else {
        trans.y -= this.liftSpeed;
        if (trans.y < this.topY) this.goingDown = true;
      }

      // 3. LOOP-THE-LOOP TRICK (vertical circle)
      this.angle += 0.18;
      const r = 60;
      trans.x = this.baseX;
      trans.z = this.baseZ + p.cos(this.angle) * r;
      trans.y = trans.y + p.sin(this.angle) * 10; // add small loop on top of up/down
    }
  }
}
