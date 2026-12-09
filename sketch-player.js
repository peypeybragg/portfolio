// Runs a p5.js sketch (a Processing sketch ported to JS) off-screen so the
// studio can show its canvas as a live texture inside a picture frame.
//
// A sketch file exports a p5 "instance mode" function: export default (p) => { p.setup = ...; p.draw = ... }
// Mouse/key handlers are taken off the p5 instance (p5 listens on the whole
// window, so otherwise every click anywhere would reach the sketch) and are
// only called when the visitor clicks the frame itself.

const P5_URL = 'https://cdn.jsdelivr.net/npm/p5@1.11.3/lib/p5.min.js';
let p5Promise = null;
function loadP5() {
  return (p5Promise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = P5_URL;
    s.onload = () => resolve(window.p5);
    s.onerror = reject;
    document.head.append(s);
  }));
}

const INPUT = ['mousePressed', 'mouseReleased', 'mouseClicked', 'mouseMoved', 'mouseDragged', 'doubleClicked',
  'mouseWheel', 'keyPressed', 'keyReleased', 'keyTyped', 'touchStarted', 'touchMoved', 'touchEnded'];

let holder = null;

export async function runSketch(url) {
  const [P5, mod] = await Promise.all([loadP5(), import(new URL(url, document.baseURI).href)]);
  if (!holder) {
    holder = document.createElement('div');
    holder.setAttribute('aria-hidden', 'true');
    holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:1px;height:1px;overflow:hidden;pointer-events:none;';
    document.body.append(holder);
  }
  const handlers = {};
  const sketch = { canvas: null, onFrame: null, instance: null, meta: mod.meta || {} };
  const inst = new P5((p) => {
    mod.default(p);
    for (const name of INPUT) if (typeof p[name] === 'function') { handlers[name] = p[name]; delete p[name]; }
    const draw = p.draw;
    p.draw = () => { draw?.(); sketch.onFrame?.(); };
  }, holder);
  sketch.instance = inst;

  // p5 runs setup once the page has loaded (after preload(), if the sketch loads files)
  for (let i = 0; i < 500 && !inst.canvas; i++) await new Promise((r) => setTimeout(r, 30));
  if (!inst.canvas) throw new Error(`Sketch ${url} made no canvas`);
  sketch.canvas = inst.canvas;
  sketch.interactive = Object.keys(handlers).length > 0;   // does it respond to the mouse/keys at all?

  // A click on the frame at (u, v) texture coords, v = 0 at the bottom
  sketch.click = (u, v) => {
    const x = u * inst.width, y = (1 - v) * inst.height;
    inst.pmouseX = inst.mouseX; inst.pmouseY = inst.mouseY;
    inst.mouseX = x; inst.mouseY = y;
    inst.mouseIsPressed = true;
    handlers.mousePressed?.();
    inst.mouseIsPressed = false;
    handlers.mouseReleased?.();
    handlers.mouseClicked?.();
  };
  // Full-size app mode: move the canvas into a container on screen and give the
  // sketch the real mouse and keyboard (p5 works out mouseX/mouseY from the canvas size on screen)
  sketch.attach = (container) => {
    container.append(inst.canvas);
    for (const name in handlers) inst[name] = handlers[name];
    inst.onAttach?.();
  };
  sketch.detach = () => {
    for (const name in handlers) delete inst[name];
    holder.append(inst.canvas);
    inst.onDetach?.();
  };
  return sketch;
}
