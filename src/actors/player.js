/** Player movement, weapons, combat and damage. */
import * as THREE from 'three';
import { $, V3, clamp, rand, wrapA } from '../core/util.js';
import { FX, G, P, keys } from '../core/state.js';
import { H } from '../world/terrain.js';
import { K, tip } from '../ui/tips.js';
import { S } from '../core/settings.js';
import { axe, flashM, pistol } from './viewmodel.js';
import { bearing, damage, enemies } from './enemies.js';
import { burst } from '../engine/particles.js';
import { cam } from '../engine/renderer.js';
import { collide, solids } from '../world/colliders.js';
import { muz } from '../engine/lights.js';
import { playerPrint } from '../world/decals.js';
import { rockMesh, treeMesh } from '../world/forest.js';
import { sClick, sGun, sHurt, sReload, sStep, sSwing, sTink } from '../audio/audio.js';
import { show } from '../ui/dom.js';
const ray = new THREE.Raycaster();
ray.far = 70;

export const spread = () => (0.012 + P.mv * 0.008 + (P.jy > 0 ? 0.02 : 0)) * (1 - P.aim) + 0.0012 * P.aim;
function groundHit(r, max) {
  const p = new V3();
  for (let d = 0.5; d < max; d += 0.4) {
    p.copy(r.direction).multiplyScalar(d).add(r.origin);
    if (p.y < H(p.x, p.z)) return { d, p };
  }
  return null;
}
export function xhHit() {
  const x = $('xh');
  x.classList.add('hit');
  clearTimeout(xhHit.t);
  xhHit.t = setTimeout(() => x.classList.remove('hit'), 140);
}

function shoot() {
  if (P.mag <= 0) {
    sClick();
    reload();
    return;
  }
  P.mag--;
  P.cd = 0.2;
  G.recoil = 1;
  FX.kick = 0.02 + 0.02 * (1 - P.aim);
  P.pitch = clamp(P.pitch + 0.012 * (1 - P.aim * 0.6), -1.45, 1.45);
  P.yaw += rand(-0.004, 0.004);
  flashM.visible = true;
  flashM.material.rotation = rand(0, 6);
  flashM.scale.setScalar(rand(0.22, 0.34));
  muz.intensity = 30;
  G.flashT = 0.05;
  sGun();
  for (const e of enemies) if (!e.dead && e.pos.distanceTo(P.pos) < 45) e.alert = true;
  // brass casing out of the right side
  const gp = pistol.getWorldPosition(new V3()),
    cy = Math.cos(P.yaw),
    sy = Math.sin(P.yaw);
  burst(gp, 1, [0.5, 0.36, 0.1], 0.3, 3, 9.8, new V3(cy * 1.8 + P.vx, 1.6, -sy * 1.8 + P.vz), 0.03);
  sTink();
  const fw = cam.getWorldDirection(new V3());
  burst(
    gp.clone().addScaledVector(fw, 0.3),
    S.q === 'low' ? 2 : 4,
    [0.2, 0.2, 0.22],
    0.12,
    1.1,
    -0.4,
    fw.multiplyScalar(0.7),
    0.13,
  );
  const s = spread();
  ray.setFromCamera(new THREE.Vector2(rand(-s, s), rand(-s, s)), cam);
  const targets = [treeMesh, rockMesh, ...solids];
  for (const e of enemies) if (!e.dead && !(e.o.ghost && e.vis < 0.5)) targets.push(...e.hits);
  const h = ray.intersectObjects(targets, false)[0],
    g = groundHit(ray.ray, h ? h.distance : 70);
  if (h && (!g || h.distance < g.d)) {
    const e = h.object.userData.e;
    if (e) damage(e, h.object === e.head ? 80 : 30, h.point, ray.ray.direction);
    else burst(h.point, 6, [0.3, 0.25, 0.2], 1.5, 0.6, 9.8, null, 0.05);
  } else if (g) burst(g.p, 8, [0.45, 0.48, 0.52], 1.6, 0.7, 9.8, null, 0.1);
}
function meleeCheck() {
  const fx = -Math.sin(P.yaw),
    fz = -Math.cos(P.yaw);
  for (const e of enemies) {
    if (e.dead || (e.o.ghost && e.vis < 0.5)) continue;
    const dx = e.pos.x - P.pos.x,
      dz = e.pos.z - P.pos.z,
      d = Math.hypot(dx, dz);
    if (d < 2.7 && (dx * fx + dz * fz) / d > 0.55) {
      damage(e, 60, e.head.getWorldPosition(new V3()).add(new V3(0, -0.4, 0)), new V3(fx * 3, 0, fz * 3));
      G.shake = 0.15;
    }
  }
}
export function reload() {
  if (P.reload > 0 || P.mag >= 12 || P.res <= 0 || P.weapon !== 0) return;
  P.reload = 1.3;
  sReload();
}
function attack() {
  if (P.weapon === 0) shoot();
  else {
    P.cd = 0.6;
    P.swing = 0;
    P.swung = false;
    sSwing();
  }
}
export function tryAttack() {
  if (P.cd > 0 || P.reload > 0 || P.sw > 0.3) P.buf = 0.2;
  else attack();
}
export function setW(w) {
  if (P.weapon === w || P.swing >= 0) return;
  P.weapon = w;
  P.sw = 1;
  P.reload = 0;
  pistol.visible = w === 0;
  axe.visible = w === 1;
}
export function toggleFlash() {
  P.flashOn = !P.flashOn;
  sClick();
}
export function hurt(d, src) {
  if (G.state !== 'play') return;
  P.hp -= d;
  P.hurtV = 1;
  G.shake = 0.35;
  FX.kick = -0.05;
  sHurt();
  if (P.hp > 0 && P.hp < 70)
    tip('hp', 'Health', 'Health does not come back by itself. Find first aid kits: they glow red.');
  if (src) {
    G.ddA = 1;
    $('dd').style.transform = `rotate(${-wrapA(bearing(src.pos.x, src.pos.z) - P.yaw)}rad)`;
  }
  if (P.hp <= 0) {
    G.state = 'dead';
    try {
      document.exitPointerLock();
    } catch {}
    try {
      speechSynthesis.cancel();
    } catch {}
    show('dead');
  }
}

export function move(dt, inp) {
  if (keys.ArrowLeft) P.yaw += dt * 2.2;
  if (keys.ArrowRight) P.yaw -= dt * 2.2;
  P.crouch += ((inp.crouch ? 1 : 0) - P.crouch) * Math.min(1, dt * 10);
  const sprint = inp.sprint && inp.f > 0.3 && P.stam > 0.02 && P.crouch < 0.5 && P.aim < 0.5;
  P.aim += ((inp.aim && P.weapon === 0 && P.reload <= 0 && !sprint ? 1 : 0) - P.aim) * Math.min(1, dt * 12);
  const spd = (sprint ? 6.8 : 4) * (1 - P.crouch * 0.5) * (1 - P.aim * 0.4),
    sy = Math.sin(P.yaw),
    cy = Math.cos(P.yaw);
  const wx = (-sy * inp.f + cy * inp.s) * spd,
    wz = (-cy * inp.f - sy * inp.s) * spd,
    acc = P.jy > 0 ? 2 : 10;
  P.vx += (wx - P.vx) * Math.min(1, dt * acc);
  P.vz += (wz - P.vz) * Math.min(1, dt * acc);
  P.pos.x += P.vx * dt;
  P.pos.z += P.vz * dt;
  collide(P.pos, 0.45);
  P.pos.x = clamp(P.pos.x, -105, 85);
  P.pos.z = clamp(P.pos.z, -195, 55);
  if (G.jumpQ && P.jy <= 0 && P.crouch < 0.5) P.vy = 4.8;
  G.jumpQ = false;
  if (P.jy > 0 || P.vy > 0) {
    P.vy -= 15 * dt;
    P.jy += P.vy * dt;
    if (P.jy <= 0) {
      if (P.vy < -3) {
        FX.land = Math.min(0.16, -P.vy * 0.025);
        sStep(1.4);
        playerPrint(1);
        playerPrint(-1);
      }
      P.jy = 0;
      P.vy = 0;
    }
  }
  const hs = Math.hypot(P.vx, P.vz);
  P.mv = Math.min(1, hs / 4);
  P.sprinting = sprint && hs > 1;
  if (hs > 0.3 && P.jy <= 0) {
    const pb = Math.sin(P.bob);
    P.bob += dt * hs * 1.85;
    if (pb < 0 !== Math.sin(P.bob) < 0) {
      sStep(P.crouch > 0.5 ? 0.4 : 1);
      playerPrint(Math.sin(P.bob) > 0 ? 1 : -1);
    }
  }
  P.stam = clamp(P.stam + (P.sprinting ? -0.22 : 0.15) * dt, 0, 1);
  FX.roll += (-inp.s * 0.022 - FX.roll) * Math.min(1, dt * 6);
}
export function weap(dt) {
  P.cd -= dt;
  P.sw = Math.max(0, P.sw - dt * 4);
  if (P.reload > 0) {
    P.reload -= dt;
    if (P.reload <= 0) {
      const n = Math.min(12 - P.mag, P.res);
      P.mag += n;
      P.res -= n;
    }
  }
  if (P.swing >= 0) {
    P.swing += dt;
    if (!P.swung && P.swing > 0.17) {
      P.swung = true;
      meleeCheck();
    }
    if (P.swing > 0.6) P.swing = -1;
  }
  if (P.buf > 0) {
    P.buf -= dt;
    if (P.cd <= 0 && P.reload <= 0 && P.sw <= 0.3) {
      P.buf = 0;
      attack();
    }
  }
  if (P.weapon === 0 && P.mag === 0)
    tip(
      'reload',
      'Ammo',
      K(
        'R reloads. Out of rounds? Press Q for the fire axe.',
        'RB reloads. Out of rounds? Press Y for the fire axe.',
        'RELOAD reloads. Out of rounds? Tap SWAP for the fire axe.',
      ),
    );
  if (P.weapon === 0 && P.mag === 0 && P.res > 0 && P.reload <= 0 && P.cd <= 0) reload();
}
