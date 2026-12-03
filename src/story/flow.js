/** Story flow: stages, objectives, cutscenes and the episode ending. */
import { fmtTime, progress, recordFinish } from '../core/progress.js';
import { $, V3, wrapA } from '../core/util.js';
import { BLOOD, burst } from '../engine/particles.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { K, tip } from '../ui/tips.js';
import { EP, LV } from '../core/episode.js';
import { enemies, kill } from '../actors/enemies.js';
import { show, toast } from '../ui/dom.js';
import { toggleMap } from '../ui/map.js';
const OBJ = LV.obj;

export function setStage(s) {
  G.stage = s;
  G.spawnT = s === LV.holdStage ? 2 : 6;
  G.checkpoint = { x: P.pos.x, z: P.pos.z };
  $('obj').textContent = OBJ[s][0].replace('Hold E', K('Hold E', 'Hold X', 'Hold USE'));
  G.objTarget = OBJ[s][1];
  toast('Objective updated');
  if (G.sc.onStage) G.sc.onStage(s);
  if (s === 1) {
    tip(
      'move',
      'Moving',
      K(
        'W A S D to move, mouse to look. Hold Shift to sprint, hold C to crouch.',
        'Left stick to move, right stick to look. Click the left stick to sprint, B to crouch.',
        'Left thumb moves: push to the edge to sprint. Drag with your right thumb to look. CROUCH toggles crouching.',
      ),
    );
    tip(
      'nav',
      'Finding your way',
      K(
        'Follow the ◆ marker and the orange trail posts. Press M to open the map.',
        'Follow the ◆ marker and the orange trail posts. Press View to open the map.',
        'Follow the ◆ marker and the orange trail posts. Tap MAP to open the map.',
      ),
    );
    tip(
      'light',
      'Flashlight',
      K(
        'F turns your flashlight on and off. Some things in the fog hate being watched.',
        'LB turns your flashlight on and off. Some things in the fog hate being watched.',
        'LIGHT turns your flashlight on and off. Some things in the fog hate being watched.',
      ),
    );
  }
  if (s === LV.holdStage)
    tip(
      'hold',
      'Hold your ground',
      K(
        `Hold E for 16 seconds to ${G.sc.hold.verb}. They will come for you. Let go to fight: your progress is kept.`,
        `Hold X for 16 seconds to ${G.sc.hold.verb}. They will come for you. Let go to fight: your progress is kept.`,
        `Hold USE for 16 seconds to ${G.sc.hold.verb}. They will come for you. Let go to fight: your progress is kept.`,
      ),
    );
}
export function intro() {
  const fd = $('fade');
  fd.style.transition = 'none';
  fd.style.opacity = 1;
  void fd.offsetWidth;
  fd.style.transition = 'opacity 3s';
  fd.style.opacity = 0;
  const ct = $('cardt');
  ct.textContent = LV.card;
  ct.style.opacity = 1;
  setTimeout(() => (ct.style.opacity = 0), 4500);
  G.sc.intro();
}
export function clearEnemies() {
  for (const e of enemies)
    if (!e.dead) {
      kill(e, false);
      burst(e.head.getWorldPosition(new V3()), 10, BLOOD, 1.5, 6);
    }
}
export function cutscene(l) {
  G.state = 'cut';
  G.look = l;
  if (G.mapOn) toggleMap();
  P.aim = 0;
  try {
    document.exitPointerLock();
  } catch {}
  $('obj').textContent = '';
  $('ptxt').textContent = '';
  $('pbar').style.display = 'none';
  $('wp').style.display = 'none';
}
export function finish() {
  const fd = $('fade');
  fd.style.transition = 'opacity 3s';
  fd.style.opacity = 1;
  setTimeout(showEnd, 3200);
}
function showEnd() {
  G.state = 'end';
  $('hud').classList.remove('on');
  const s = Math.round((performance.now() - P.startT) / 1000);
  const best = recordFinish(EP, s),
    pr = progress(EP);
  $('stats').innerHTML =
    `<div>${fmtTime(s)}<small>${best ? 'new best time' : 'time · best ' + fmtTime(pr.best)}</small></div><div>${P.kills}<small>killed</small></div><div>${pr.tapes.length}/3<small>tapes collected</small></div>`;
  show('end');
}

export function lookAt(dt) {
  if (!G.look) return;
  const [bx, bz, lh = 0] = G.look,
    dx = bx - P.pos.x,
    dz = bz - P.pos.z,
    k = Math.min(1, dt * 2);
  P.yaw += wrapA(Math.atan2(-dx, -dz) - P.yaw) * k;
  P.pitch += (Math.atan2(H(bx, bz) + lh - H(P.pos.x, P.pos.z) - 1.5, Math.hypot(dx, dz)) - P.pitch) * k;
  P.mv *= 0.9;
  P.vx *= 0.9;
  P.vz *= 0.9;
}
