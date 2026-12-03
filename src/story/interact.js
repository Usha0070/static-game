/** Interactables, pickups, tapes and the hold-to-act mechanic. */
import { recordTape } from '../core/progress.js';
import * as THREE from 'three';
import { $ } from '../core/util.js';
import { G, P, keys } from '../core/state.js';
import { H } from '../world/terrain.js';
import { ITEMS } from '../world/forest.js';
import { K, tip } from '../ui/tips.js';
import { EP, LV } from '../core/episode.js';
import { WOOD, box, mat } from '../world/props.js';
import { circ } from '../world/colliders.js';
import { glowSpr } from '../engine/textures.js';
import { hide, setText, show, toast } from '../ui/dom.js';
import { line } from '../ui/subtitles.js';
import { pause } from '../engine/controls.js';
import { sCrackle, sPick } from '../audio/audio.js';
import { scene } from '../engine/renderer.js';
const TAPES = LV.tapes;
// ---------- interactables and pickups
export const inter = [],
  pick = [];
for (const it of ITEMS) {
  const g = new THREE.Group();
  g.position.set(it.x, H(it.x, it.z), it.z);
  scene.add(g);
  if (it.k === 'tape') {
    box(0.5, 0.4, 0.5, WOOD, 0, 0.2, 0, g);
    box(0.2, 0.035, 0.13, mat(0x15161a), 0, 0.42, 0, g);
    box(0.12, 0.037, 0.06, mat(0xd8d2c2), 0, 0.42, 0, g);
    const s = glowSpr(0x9fe8d0, 0.7);
    s.position.y = 0.5;
    g.add(s);
    it.spr = s;
    circ.push({ x: it.x, z: it.z, r: 0.35 });
    inter.push({
      x: it.x,
      z: it.z,
      label: 'Play the tape',
      on: () => !it.got,
      use() {
        it.got = 1;
        s.visible = false;
        P.tapes++;
        readTape(it.id);
      },
    });
  } else {
    const am = it.k === 'ammo';
    if (am) {
      box(0.4, 0.22, 0.26, mat(0x3d4321), 0, 0.11, 0, g);
      box(0.41, 0.04, 0.27, mat(0x111111, { emissive: 0xc9a227, emissiveIntensity: 0.8 }), 0, 0.17, 0, g);
    } else {
      box(0.38, 0.24, 0.24, mat(0xd9d6cf), 0, 0.12, 0, g);
      const rc = mat(0x111111, { emissive: 0xd02020, emissiveIntensity: 1.5 });
      box(0.06, 0.18, 0.245, rc, 0, 0.12, 0, g);
      box(0.18, 0.06, 0.245, rc, 0, 0.12, 0, g);
    }
    const s = glowSpr(am ? 0xffd27a : 0xff6050, 0.6);
    s.position.y = 0.35;
    g.add(s);
    it.spr = s;
    pick.push({ it, g });
  }
}
function nearestInter() {
  let best = null,
    bd = 2.6;
  for (const it of inter) {
    if (!it.on()) continue;
    const d = Math.hypot(P.pos.x - it.x, P.pos.z - it.z);
    if (d < bd) {
      bd = d;
      best = it;
    }
  }
  return best;
}
export function useInter() {
  const it = nearestInter();
  if (it && !it.hold) it.use();
}
function readTape(i) {
  recordTape(EP, i);
  G.state = 'read';
  $('tt').textContent = TAPES[i][0];
  $('tx').textContent = TAPES[i][1];
  show('tape');
  sCrackle();
}
export function closeTape() {
  if (G.state !== 'read') return;
  hide('tape');
  G.state = 'play';
  if (G.lockOK && !document.pointerLockElement && !G.pad) pause();
}

export function interact(dt) {
  const it = nearestInter(),
    pb = $('pbar');
  G.holding = false;
  if (!it) {
    setText($('ptxt'), '');
    pb.style.display = 'none';
    return;
  }
  if (it.hold) {
    setText($('ptxt'), K('Hold E to ', 'Hold X to ', 'Hold USE to ') + G.sc.hold.verb);
    pb.style.display = 'block';
    if (keys.KeyE || (G.pad && G.pad.b[2])) {
      G.holding = true;
      G.holdP = Math.min(1, G.holdP + dt / 16);
      if (G.holdP > 0.5 && !G.half) {
        G.half = true;
        line(...G.sc.hold.half);
      }
      if (G.holdP >= 1) {
        pb.style.display = 'none';
        G.sc.hold.done();
      }
    }
    pb.firstChild.style.width = G.holdP * 100 + '%';
  } else {
    setText($('ptxt'), K('E: ', 'X: ', 'USE: ') + it.label);
    pb.style.display = 'none';
  }
}
export function pickups() {
  for (const it of ITEMS)
    if (it.k === 'tape' && !it.got && Math.hypot(P.pos.x - it.x, P.pos.z - it.z) < 9)
      tip(
        'tape',
        'Tapes',
        K(
          'Teal glow: a tape. Press E next to it to listen. Tapes explain what is happening out here.',
          'Teal glow: a tape. Press X next to it to listen. Tapes explain what is happening out here.',
          'Teal glow: a tape. Tap USE next to it to listen. Tapes explain what is happening out here.',
        ),
      );
  for (const p of pick) {
    if (p.it.got) continue;
    const pd = Math.hypot(P.pos.x - p.it.x, P.pos.z - p.it.z);
    if (pd < 9)
      tip(
        'sup',
        'Supplies',
        'Yellow glow: ammo. Red glow: first aid, taken only when you are hurt. Walk over them to pick them up.',
      );
    if (pd > 1.3) continue;
    if (p.it.k === 'ammo') {
      P.res += 12;
      toast('+12 rounds');
    } else {
      if (P.hp >= 100) {
        if (G.toastT <= 0) toast('Health is full. Come back when hurt.');
        continue;
      }
      P.hp = Math.min(100, P.hp + 40);
      toast('First aid: +40');
    }
    p.it.got = 1;
    scene.remove(p.g);
    sPick();
  }
}
