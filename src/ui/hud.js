/** HUD: health, ammo, compass, waypoint and crosshair. */
import { $, PI, V3, wrapA } from '../core/util.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { bearing } from '../actors/enemies.js';
import { cam } from '../engine/renderer.js';
import { setText } from './dom.js';
import { spread } from '../actors/player.js';
const compEl = $('comp'),
  compB = { N: 0, E: -PI / 2, S: PI, W: PI / 2 };
compEl.innerHTML =
  Object.keys(compB)
    .map((c) => `<span data-b="${c}">${c}</span>`)
    .join('') + '<span class="t">◆</span>';
export function hud() {
  setText($('hpn'), String(Math.max(0, Math.ceil(P.hp))));
  const hb = $('hp').firstChild;
  hb.style.width = Math.max(0, P.hp) + '%';
  hb.style.background = P.hp < 35 ? 'var(--red)' : '';
  $('st').firstChild.style.width = P.stam * 100 + '%';
  setText($('mag'), P.weapon ? '' : String(P.mag));
  setText($('res'), P.weapon ? '' : '/ ' + P.res);
  setText(
    $('wname'),
    P.weapon
      ? 'Fire axe'
      : P.reload > 0
        ? 'Reloading…'
        : P.mag + P.res === 0
          ? 'Out of ammo: switch to the axe'
          : 'Service pistol',
  );
  const xr = $('xr');
  xr.style.opacity = P.weapon ? 0 : (1 - P.aim) * 0.9;
  const dpx = 12 + spread() * innerHeight * 2;
  xr.style.width = xr.style.height = dpx + 'px';
  $('xh').style.opacity = 1 - P.aim * 0.8;
  $('dd').style.opacity = G.ddA;
  const w = compEl.clientWidth;
  for (const s of compEl.children) {
    let b;
    if (s.classList.contains('t')) {
      if (!G.objTarget) {
        s.style.display = 'none';
        continue;
      }
      s.style.display = '';
      b = bearing(G.objTarget[0], G.objTarget[1]);
    } else b = compB[s.dataset.b];
    s.style.left = w / 2 - ((wrapA(b - P.yaw) / (PI / 2)) * w) / 2 + 'px';
  }
  setText(
    $('dist'),
    G.objTarget ? Math.round(Math.hypot(G.objTarget[0] - P.pos.x, G.objTarget[1] - P.pos.z)) + ' m' : '',
  );
  const wp = $('wp');
  let wOn = false;
  if (G.objTarget && !G.mapOn) {
    const v = new V3(G.objTarget[0], H(G.objTarget[0], G.objTarget[1]) + 1.4, G.objTarget[1]).project(cam);
    if (v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95) {
      wOn = true;
      wp.style.left = ((v.x + 1) / 2) * innerWidth + 'px';
      wp.style.top = ((1 - v.y) / 2) * innerHeight + 'px';
      setText($('wpd'), $('dist').textContent);
    }
  }
  wp.style.display = wOn ? 'block' : 'none';
}
