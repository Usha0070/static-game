/** Per-frame update: player, enemies, camera, world effects. */
import * as THREE from 'three';
import { $, PI, V3, clamp, rand } from '../core/util.js';
import { AC, humG, sDistant, sHeart, staticG } from '../audio/audio.js';
import { ADS, HIP, axe, flashM, pistol, torch, vm } from '../actors/viewmodel.js';
import { FX, G, P, sway } from '../core/state.js';
import { H } from '../world/terrain.js';
import { ITEMS } from '../world/forest.js';
import { LV } from '../core/episode.js';
import { MC, MIST, MW, SMOKE, SN, snowG, snowMat, sp } from '../world/weather.js';
import { PN, burst, pG, pa, partMat, pgrav, plife, pp, pvel } from '../engine/particles.js';
import { R, cam } from '../engine/renderer.js';
import { S } from '../core/settings.js';
import { beam, beamDir, beamMat } from '../engine/beam.js';
import { director, updEnemies } from '../actors/enemies.js';
import { drawMap, toggleMap } from '../ui/map.js';
import { flash, muz } from '../engine/lights.js';
import { hud } from '../ui/hud.js';
import { interact, pickups, useInter } from '../story/interact.js';
import { lookAt } from '../story/flow.js';
import { moonDir, moonDisc, moonHalo, ridge, sky, stars } from '../world/sky.js';
import { move, reload, setW, toggleFlash, tryAttack, weap } from '../actors/player.js';
import { post } from '../engine/post.js';
import { readInput } from '../engine/input.js';
import { updSubs } from '../ui/subtitles.js';
import { updTip } from '../ui/tips.js';
export function update(dt) {
  if (G.state === 'play' && G.pad) {
    const g = G.pad,
      fk = cam.fov / S.fov;
    P.yaw -= g.rx * dt * 2.8 * S.sens * fk;
    P.pitch = clamp(P.pitch - g.ry * dt * 2 * S.sens * fk * (S.inv ? -1 : 1), -1.45, 1.45);
    sway.x = clamp(sway.x - g.rx * dt * 0.8, -1.6, 1.6);
    if (g.pressed(7)) tryAttack();
    if (g.pressed(0)) G.jumpQ = true;
    if (g.pressed(3)) setW(1 - P.weapon);
    if (g.pressed(5)) reload();
    if (g.pressed(4)) toggleFlash();
    if (g.pressed(2)) useInter();
    if (g.pressed(8)) toggleMap();
  }
  if (G.state === 'play') {
    move(dt, readInput());
    weap(dt);
    interact(dt);
    pickups();
    if (G.sc.tick) G.sc.tick(dt);
  } else if (G.state === 'cut') lookAt(dt);
  const r = updEnemies(dt);
  G.lastStat = Math.max(r.stat, G.stage === LV.holdStage ? 0.3 : 0, G.holding ? 0.55 : 0, G.sc.stat ? G.sc.stat() : 0);
  director(dt, r.alive);
  updSubs(dt);
  updTip(dt);
  if (G.mapOn && G.state === 'play') drawMap();
  P.hurtV = Math.max(0, P.hurtV - dt * 1.2);
  G.recoil = Math.max(0, G.recoil - dt * 7);
  G.ddA = Math.max(0, G.ddA - dt * 1.2);
  if (P.hp < 35 && P.hp > 0 && (G.hbT -= dt) < 0) {
    G.hbT = 0.95;
    sHeart();
  }
  if ((G.distT -= dt) < 0) {
    G.distT = rand(25, 50);
    if (G.stage > 0 && G.stage < 4) sDistant();
  }
  if (G.toastT > 0 && (G.toastT -= dt) <= 0) $('toast').textContent = '';
  // cold breath, quicker when winded
  if ((G.breathT -= dt) < 0) {
    G.breathT = P.stam < 0.5 ? 1.2 : rand(2.6, 3.6);
    const f = new V3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    burst(
      cam.position
        .clone()
        .addScaledVector(f, 0.35)
        .add(new V3(0, -0.08, 0)),
      6,
      [0.16, 0.17, 0.19],
      0.12,
      1.4,
      -0.25,
      f.multiplyScalar(0.5).add(new V3(P.vx, 0, P.vz)),
      0.2,
    );
  }
  // camera
  FX.land = Math.max(0, FX.land - dt * 0.6);
  FX.kick *= Math.exp(-dt * 12);
  cam.position.set(
    P.pos.x,
    H(P.pos.x, P.pos.z) + 1.65 - P.crouch * 0.6 + P.jy - FX.land + Math.sin(P.bob) * 0.045 * P.mv * (1 - P.aim * 0.7),
    P.pos.z,
  );
  if (G.shake > 0) {
    G.shake -= dt;
    if (!S.calm) cam.position.x += rand(-1, 1) * G.shake * 0.15;
    if (!S.calm) cam.position.y += rand(-1, 1) * G.shake * 0.15;
  }
  cam.rotation.set(P.pitch + G.recoil * 0.02 + FX.kick, P.yaw, FX.roll);
  const fovT = S.fov + (P.sprinting ? 7 : 0) - P.aim * S.fov * 0.28;
  if (Math.abs(cam.fov - fovT) > 0.01) {
    cam.fov += (fovT - cam.fov) * Math.min(1, dt * 10);
    cam.updateProjectionMatrix();
  }
  const ex = Math.exp(-dt * 6);
  sway.x *= ex;
  sway.y *= ex;
  flash.target.position.set(sway.x, sway.y + Math.sin(P.bob) * 0.08 * P.mv, -12);
  // viewmodel: sway, bob, aim, recoil, reload, swing
  vm.rotation.set(sway.y * 0.05, -sway.x * 0.05, 0);
  const bob = 1 - P.aim * 0.85;
  vm.position.set(
    Math.cos(P.bob * 0.5) * 0.014 * P.mv * bob,
    Math.sin(P.bob) * 0.01 * P.mv * bob - P.sw * 0.25 - P.crouch * 0.01 + FX.land * 0.3,
    0,
  );
  const rl = P.reload > 0 ? Math.sin((1 - P.reload / 1.3) * PI) : 0;
  pistol.position.lerpVectors(HIP.p, ADS.p, P.aim);
  pistol.position.y -= rl * 0.06;
  pistol.position.z += G.recoil * 0.05 * (1 - P.aim * 0.5);
  pistol.rotation.set(G.recoil * 0.4 * (1 - P.aim * 0.6) - rl * 0.9, 0, rl * 0.3);
  torch.position.lerpVectors(HIP.t, ADS.t, P.weapon === 0 ? P.aim : 0);
  torch.position.y -= rl * 0.05;
  if (P.swing >= 0) {
    const p = P.swing / 0.6,
      a = p < 0.28 ? (p / 0.28) * 0.8 : p < 0.5 ? 0.8 - ((p - 0.28) / 0.22) * 2.6 : -1.8 + ((p - 0.5) / 0.5) * 1.8;
    axe.rotation.set(0.25 + a, 0, -0.25 - Math.max(0, -a) * 0.3);
  } else axe.rotation.set(0.25, 0, -0.25);
  if (G.state === 'play') hud();
}
export function common(dt) {
  flash.intensity = P.flashOn ? 45 * (G.lastStat > 0.55 && Math.random() < 0.12 ? rand(0.1, 0.6) : 1) : 0;
  if (G.sc.fx) G.sc.fx(dt);
  if (G.flashT > 0 && (G.flashT -= dt) <= 0) {
    flashM.visible = false;
    muz.intensity = 0;
  }
  for (const it of ITEMS) if (it.spr) it.spr.material.opacity = 0.55 + Math.sin(G.t * 3 + it.x) * 0.35;
  moonHalo.position.copy(cam.position).addScaledVector(moonDir, 300);
  moonDisc.position.copy(moonHalo.position);
  stars.position.copy(cam.position);
  sky.position.copy(cam.position);
  ridge.position.set(cam.position.x, cam.position.y + 5, cam.position.z);
  const cx = cam.position.x,
    cy = cam.position.y,
    cz = cam.position.z;
  for (let i = 0; i < SN; i++) {
    const j = i * 3;
    sp[j + 1] -= dt * (0.8 + (i % 5) * 0.15) * LV.fall[3];
    sp[j] += (Math.sin(G.t * 0.7 + i) * 0.35 + 0.3) * dt;
    sp[j + 2] += Math.cos(G.t * 0.5 + i) * 0.2 * dt;
    sp[j] = cx + ((((sp[j] - cx + 25) % 50) + 50) % 50) - 25;
    sp[j + 2] = cz + ((((sp[j + 2] - cz + 25) % 50) + 50) % 50) - 25;
    if (sp[j + 1] < cy - 4) sp[j + 1] += 18;
    else if (sp[j + 1] > cy + 14) sp[j + 1] -= 18;
  }
  snowG.attributes.position.needsUpdate = true;
  const scale = R.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan((cam.fov * PI) / 360));
  snowMat.uniforms.uScale.value = partMat.uniforms.uScale.value = scale;
  snowMat.uniforms.uCam.value.copy(cam.position);
  cam.getWorldDirection(snowMat.uniforms.uDir.value);
  snowMat.uniforms.uOn.value = P.flashOn ? 1 : 0;
  beamDir.subVectors(flash.target.position, flash.position).normalize();
  beam.quaternion.setFromUnitVectors(new V3(0, 0, -1), beamDir);
  beam.visible = flash.intensity > 0;
  beam.updateWorldMatrix(true, false);
  beamMat.uniforms.uApex.value.setFromMatrixPosition(beam.matrixWorld);
  beamMat.uniforms.uAxis.value.copy(beamDir).applyQuaternion(cam.quaternion);
  beamMat.uniforms.uI.value = flash.intensity / 45;
  beamMat.uniforms.uT.value = G.t;
  for (const m of SMOKE) {
    if (!m.visible) continue;
    const u = m.userData;
    u.a = (u.a + dt) % 7;
    const k = u.a / 7;
    m.position.set(u.x + k * k * 6 + Math.sin(u.a * 0.9 + u.r) * 0.3, u.y + u.a * 0.75 * u.k, u.z + k * 1.5);
    m.scale.setScalar((0.5 + k * 4) * u.k);
    m.material.opacity = 0.4 * Math.min(1, u.a * 2) * (1 - k);
    m.material.rotation = u.r + u.a * 0.15;
  }
  // mist drifts with the wind, wraps around the camera, and catches the flashlight beam
  const dir = snowMat.uniforms.uDir.value,
    on = P.flashOn ? 1 : 0;
  for (const m of MIST) {
    if (!m.visible) continue;
    const u = m.userData;
    u.x += dt * 0.4;
    u.z += dt * 0.15;
    u.x = cx + ((((u.x - cx + 30) % 60) + 60) % 60) - 30;
    u.z = cz + ((((u.z - cz + 30) % 60) + 60) % 60) - 30;
    const y = H(u.x, u.z) + u.h;
    m.position.set(u.x, y, u.z);
    const dx = u.x - cx,
      dy = y - cy,
      dz = u.z - cz,
      L = Math.hypot(dx, dy, dz) || 1;
    const b = on * clamp(((dx * dir.x + dy * dir.y + dz * dir.z) / L) * 6.6 - 5.6, 0, 1) * clamp(1 - L / 22, 0, 1);
    u.b += (b - u.b) * Math.min(1, dt * 4);
    m.material.color.copy(MC).lerp(MW, u.b);
    m.material.opacity =
      u.o * (1 + u.b * 1.5) * clamp((L - 3) / 6, 0, 1) * clamp((30 - Math.max(Math.abs(dx), Math.abs(dz))) / 5, 0, 1);
  }
  for (let i = 0; i < PN; i++) {
    if (plife[i] <= 0) continue;
    const j = i * 3;
    plife[i] -= dt;
    if (plife[i] <= 0) {
      pp[j + 1] = -999;
      pa[i] = 0;
      continue;
    }
    pa[i] = Math.min(1, plife[i] * 2);
    const gy = H(pp[j], pp[j + 2]) + 0.02;
    if (pp[j + 1] > gy || pgrav[i] < 0) {
      pvel[j + 1] -= pgrav[i] * dt;
      if (pgrav[i] < 0) {
        const dr = Math.exp(-dt * 1.5);
        pvel[j] *= dr;
        pvel[j + 2] *= dr;
      }
      pp[j] += pvel[j] * dt;
      pp[j + 1] += pvel[j + 1] * dt;
      pp[j + 2] += pvel[j + 2] * dt;
    } else pp[j + 1] = gy;
  }
  pG.attributes.position.needsUpdate = pG.attributes.aA.needsUpdate = true;
  post.uniforms.time.value = G.t;
  post.uniforms.stat.value = G.lastStat * (S.calm ? 0.3 : 1);
  post.uniforms.hurt.value = P.hurtV;
  post.uniforms.low.value = clamp((40 - P.hp) / 40, 0, 1);
  if (AC) {
    staticG.gain.setTargetAtTime(G.lastStat * G.lastStat * 0.3, AC.currentTime, 0.08);
    humG.gain.setTargetAtTime(G.sc.hum ? G.sc.hum() : 0, AC.currentTime, 0.2);
  }
}
export function menuCam() {
  const [cx0, cz0, cr] = LV.menu,
    a = G.t * 0.04 + 2.4,
    y = H(cx0, cz0);
  cam.position.set(cx0 + Math.sin(a) * cr, y + 2.3, cz0 + Math.cos(a) * cr);
  cam.lookAt(cx0, y + 1.6, cz0);
}
