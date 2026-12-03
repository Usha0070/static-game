/** The fold-out survey map (M). */
import { K } from './tips.js';
import { $ } from '../core/util.js';
import { G, P } from '../core/state.js';
import { H, SL, TRAIL } from '../world/terrain.js';
import { LV } from '../core/episode.js';
import { POSTS } from '../world/trail.js';
import { T } from '../world/forest.js';
import { sClick } from '../audio/audio.js';
// ---------- map (M): a ranger's survey sheet; the static layer is drawn once, on first open, so the web fonts are loaded
export const mapEl = $('map'),
  mx = (x) => (x + 105) * 4,
  my = (z) => (z + 195) * 4;
let mapBase = null;
export function toggleMap() {
  G.mapOn = !G.mapOn;
  mapEl.classList.toggle('on', G.mapOn);
  sClick();
}
function drawMapBase() {
  const c = document.createElement('canvas');
  c.width = 760;
  c.height = 1000;
  const x = c.getContext('2d');
  // terrain shading and contour lines at 2 px per metre
  const W = 380,
    HH = 500,
    hs = new Float32Array(W * HH),
    img = x.createImageData(W, HH);
  for (let j = 0; j < HH; j++) for (let i = 0; i < W; i++) hs[j * W + i] = H(i / 2 - 105, j / 2 - 195);
  for (let j = 0; j < HH; j++)
    for (let i = 0; i < W; i++) {
      const h = hs[j * W + i],
        cl = Math.floor(h * 2.5),
        edge =
          (i + 1 < W && Math.floor(hs[j * W + i + 1] * 2.5) !== cl) ||
          (j + 1 < HH && Math.floor(hs[(j + 1) * W + i] * 2.5) !== cl),
        v = 210 + (h + (j / 2 - 195) * SL) * 8 - (edge ? 34 : 0);
      img.data.set([v, v - 5, v - 18, 255], (j * W + i) * 4);
    }
  const tc = document.createElement('canvas');
  tc.width = W;
  tc.height = HH;
  tc.getContext('2d').putImageData(img, 0, 0);
  x.drawImage(tc, 0, 0, 760, 1000);
  x.strokeStyle = 'rgba(70,55,40,.13)';
  x.lineWidth = 1;
  for (let g = -100; g <= 85; g += 25) {
    x.beginPath();
    x.moveTo(mx(g), 0);
    x.lineTo(mx(g), 1000);
    x.stroke();
  }
  for (let g = -175; g <= 55; g += 25) {
    x.beginPath();
    x.moveTo(0, my(g));
    x.lineTo(760, my(g));
    x.stroke();
  }
  if (G.sc.mapUnder) G.sc.mapUnder(x);
  x.fillStyle = 'rgba(48,72,54,.5)';
  for (const [tx, tz, ts] of T) {
    x.beginPath();
    x.arc(mx(tx), my(tz), 2.2 * ts, 0, 7);
    x.fill();
  }
  x.strokeStyle = '#7a4f2c';
  x.lineWidth = 3;
  x.setLineDash([10, 7]);
  x.beginPath();
  TRAIL.forEach(([a, b], i) => (i ? x.lineTo(mx(a), my(b)) : x.moveTo(mx(a), my(b))));
  x.stroke();
  x.setLineDash([]);
  x.fillStyle = '#d2601c';
  for (const [a, b] of POSTS) {
    x.beginPath();
    x.arc(mx(a), my(b), 3, 0, 7);
    x.fill();
  }
  G.sc.map(x);
  x.fillStyle = '#2a241e';
  x.textAlign = 'left';
  x.font = 'bold 34px Oswald, Impact, sans-serif';
  x.fillText(LV.map[0], 26, 54);
  x.font = '14px "Special Elite", monospace';
  x.fillText(LV.map[1], 26, 76);
  x.textAlign = 'center';
  x.font = 'bold 18px Oswald, sans-serif';
  x.fillText('N', 722, 40);
  x.beginPath();
  x.moveTo(722, 48);
  x.lineTo(714, 72);
  x.lineTo(722, 66);
  x.lineTo(730, 72);
  x.closePath();
  x.fill();
  x.fillRect(26, 958, 100, 3);
  x.fillRect(26, 952, 2, 12);
  x.fillRect(124, 952, 2, 12);
  x.textAlign = 'left';
  x.font = '13px "Special Elite", monospace';
  x.fillText('25 m', 134, 964);
  x.fillText('- - trail     ● trail post', 26, 936);
  const vg = x.createRadialGradient(380, 500, 300, 380, 500, 700);
  vg.addColorStop(0, 'rgba(60,40,20,0)');
  vg.addColorStop(1, 'rgba(60,40,20,.35)');
  x.fillStyle = vg;
  x.fillRect(0, 0, 760, 1000);
  x.strokeStyle = 'rgba(40,32,24,.6)';
  x.lineWidth = 2;
  x.strokeRect(8, 8, 744, 984);
  return c;
}
export function drawMap() {
  if (!mapBase) mapBase = drawMapBase();
  const x = mapEl.getContext('2d');
  x.drawImage(mapBase, 0, 0);
  if (G.sc.mapDyn) G.sc.mapDyn(x);
  if (G.objTarget) {
    const r = 12 + Math.sin(G.t * 4) * 3,
      ox = mx(G.objTarget[0]),
      oy = my(G.objTarget[1]);
    x.strokeStyle = '#b0301f';
    x.lineWidth = 3;
    x.beginPath();
    x.arc(ox, oy, r, 0, 7);
    x.stroke();
    x.fillStyle = '#b0301f';
    x.font = 'bold 15px Oswald, sans-serif';
    x.textAlign = 'center';
    x.fillText('OBJECTIVE', ox, oy + r + 16);
  }
  x.save();
  x.translate(mx(P.pos.x), my(P.pos.z));
  x.rotate(-P.yaw);
  x.fillStyle = '#c62a1a';
  x.strokeStyle = '#fff';
  x.lineWidth = 2;
  x.beginPath();
  x.moveTo(0, -14);
  x.lineTo(9, 10);
  x.lineTo(0, 5);
  x.lineTo(-9, 10);
  x.closePath();
  x.fill();
  x.stroke();
  x.restore();
  x.fillStyle = '#2a241e';
  x.font = '14px "Special Elite", monospace';
  x.textAlign = 'right';
  x.fillText(K('M: close map', 'View: close map', 'MAP: close map'), 740, 964);
}
