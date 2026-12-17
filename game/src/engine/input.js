// Keyboard + mouse input. Keys are polled as held or edge-triggered.
import { W, H } from '../config.js';

const PREVENT = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyF', 'KeyB', 'KeyE', 'KeyR', 'KeyP', 'KeyL',
  'KeyM', 'KeyH', 'KeyN', 'Enter', 'Escape', 'Digit1', 'Digit2', 'Digit3', 'Tab',
]);

export function createInput(canvas) {
  const down = new Set();
  const pressed = new Set();
  const mouse = { x: 0, y: 0, down: false, clicked: false, moved: false };

  function mapMouse(ev) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    mouse.x = ((ev.clientX - r.left) / r.width) * W;
    mouse.y = ((ev.clientY - r.top) / r.height) * H;
    mouse.moved = true;
  }

  window.addEventListener('keydown', (ev) => {
    if (PREVENT.has(ev.code)) ev.preventDefault();
    if (!down.has(ev.code)) pressed.add(ev.code);
    down.add(ev.code);
  });
  window.addEventListener('keyup', (ev) => {
    down.delete(ev.code);
  });
  window.addEventListener('blur', () => {
    down.clear();
    mouse.down = false;
  });
  canvas.addEventListener('mousemove', mapMouse);
  canvas.addEventListener('mousedown', (ev) => {
    mapMouse(ev);
    mouse.down = true;
    if (ev.button === 0) mouse.clicked = true;
    ev.preventDefault();
  });
  window.addEventListener('mouseup', () => {
    mouse.down = false;
  });
  canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());

  return {
    down,
    pressed,
    mouse,
    isDown(code) { return down.has(code); },
    wasPressed(code) { return pressed.has(code); },
    consume(code) {
      if (pressed.has(code)) {
        pressed.delete(code);
        return true;
      }
      return false;
    },
    endFrame() {
      pressed.clear();
      mouse.clicked = false;
      mouse.moved = false;
    },
    moveVector() {
      let dx = 0;
      let dy = 0;
      if (down.has('ArrowLeft') || down.has('KeyA')) dx -= 1;
      if (down.has('ArrowRight') || down.has('KeyD')) dx += 1;
      if (down.has('ArrowUp') || down.has('KeyW')) dy -= 1;
      if (down.has('ArrowDown') || down.has('KeyS')) dy += 1;
      if (dx && dy) {
        dx *= Math.SQRT1_2;
        dy *= Math.SQRT1_2;
      }
      return { dx, dy };
    },
    dash() {
      return down.has('ShiftLeft') || down.has('ShiftRight');
    },
  };
}
