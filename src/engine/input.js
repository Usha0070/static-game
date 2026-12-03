/** Gamepad polling and the combined movement input. */
import { G, keys } from '../core/state.js';
import { stick } from './touch.js';
let padPrev = [];
export function padRead() {
  let g = null;
  try {
    for (const p of navigator.getGamepads ? navigator.getGamepads() : [])
      if (p && p.connected) {
        g = p;
        break;
      }
  } catch {}
  if (!g) return null;
  const dz = (v) => (Math.abs(v) < 0.15 ? 0 : (v - Math.sign(v) * 0.15) / 0.85),
    b = g.buttons.map((x) => x.pressed || x.value > 0.5),
    prev = padPrev;
  padPrev = b;
  return {
    lx: dz(g.axes[0] || 0),
    ly: dz(g.axes[1] || 0),
    rx: dz(g.axes[2] || 0),
    ry: dz(g.axes[3] || 0),
    b,
    pressed: (i) => !!b[i] && !prev[i],
  };
}
export function readInput() {
  const g = G.pad;
  let f = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0),
    s = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0);
  if (g) {
    f -= g.ly;
    s += g.lx;
  }
  f += stick.f;
  s += stick.s;
  const L = Math.hypot(f, s);
  if (L > 1) {
    f /= L;
    s /= L;
  }
  return {
    f,
    s,
    sprint: !!(keys.ShiftLeft || keys.ShiftRight || (g && g.b[10]) || stick.sprint),
    crouch: !!(keys.KeyC || (g && g.b[1]) || stick.crouch),
    aim: !!(G.mouseR || (g && g.b[6])),
  };
}
