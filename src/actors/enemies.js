/** Enemy types, behaviours, damage and the spawn director. */
import { FOE, TYPES } from './types.js';
import { BLOOD, burst } from '../engine/particles.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { LV } from '../core/episode.js';
import { PI, V3, clamp, inCone, rand, wrapA } from '../core/util.js';
import { boxes, collide } from '../world/colliders.js';
import { flashSub } from '../ui/subtitles.js';
import { hurt, xhHit } from './player.js';
import { makeFigure } from './figure.js';
import { sClicks, sDie, sGroan, sHiss, sScreech, sThud, sWhisper } from '../audio/audio.js';
import { scene } from '../engine/renderer.js';
import { splat } from '../world/decals.js';
import { tip } from '../ui/tips.js';
const MLINES = LV.mlines;
let lastSpeak = 0;
export const enemies = [];
export function spawn(type, x, z) {
  const o = TYPES[type],
    f = makeFigure(o),
    e = {
      type,
      o,
      ...f,
      hp: o.hp,
      pos: new V3(x, H(x, z), z),
      cd: 0,
      atk: 0,
      ph: rand(0, 6),
      dead: false,
      dt: 0,
      alert: false,
      voice: rand(3, 8),
      hitT: 0,
      lit: 0,
      calm: 0,
      hits: [],
    };
  if (type === 'mimic') f.head.rotation.z = 0.35;
  if (o.ghost) {
    e.vis = 0.1;
    for (const m of f.mats) {
      m.transparent = true;
      m.opacity = 0.1;
    }
  }
  if (o.glow) for (const m of f.mats) m.emissive.setRGB(...o.glow);
  f.g.traverse((m) => {
    if (m.isMesh) {
      m.userData.e = e;
      e.hits.push(m);
    }
  });
  f.g.position.copy(e.pos);
  scene.add(f.g);
  enemies.push(e);
  return e;
}

export const bearing = (x, z) => Math.atan2(-(x - P.pos.x), -(z - P.pos.z));
const pan = (e) => clamp(-Math.sin(wrapA(bearing(e.pos.x, e.pos.z) - P.yaw)), -1, 1);
const vol = (d) => clamp(1 - d / 40, 0, 1);

export function damage(e, amt, pt, dir) {
  e.hp -= amt;
  e.hitT = 0.25;
  e.alert = true;
  burst(pt, amt > 50 ? 22 : 12, BLOOD, 2.2, 9, 9.8, null, 0.06);
  xhHit();
  sThud();
  splat(e.pos.x + rand(-0.5, 0.5), e.pos.z + rand(-0.5, 0.5), rand(0.35, 0.9));
  e.pos.x += dir.x * 0.25;
  e.pos.z += dir.z * 0.25;
  if (e.hp <= 0) kill(e, true);
}
export function kill(e, count) {
  if (e.dead) return;
  e.dead = true;
  e.dt = 0;
  if (e.em) {
    e.em.color.setScalar(0);
    e.glows.forEach((s) => (s.visible = false));
  }
  if (count) {
    P.kills++;
    splat(e.pos.x, e.pos.z, rand(1.1, 1.6));
  }
  sDie(pan(e));
}

function mimicSpeak(d) {
  const now = performance.now();
  if (now - lastSpeak < 6000) return;
  lastSpeak = now;
  const txt = MLINES[(Math.random() * MLINES.length) | 0];
  try {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(txt);
      u.pitch = 0.1;
      u.rate = 0.7;
      u.volume = clamp(1.1 - d / 35, 0.15, 1);
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    }
  } catch {}
  flashSub('A voice in the trees', '"' + txt + '"');
}

// ---------- enemies
export function updEnemies(dt) {
  let stat = 0,
    alive = 0;
  const px = P.pos.x,
    pz = P.pos.z,
    stealth = 1 - P.crouch * 0.45,
    gust = G.sc.gust ? G.sc.gust() : 0;
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i];
    if (e.dead) {
      e.dt += dt;
      const k = Math.min(1, e.dt / 0.55);
      e.g.rotation.x = (-PI / 2) * k * k;
      e.g.position.y = e.pos.y + 0.12 * k - (e.dt > 4 ? (e.dt - 4) * 0.35 : 0);
      if (e.dt > 7) {
        scene.remove(e.g);
        e.g.traverse((m) => m.isMesh && m.geometry.dispose());
        enemies.splice(i, 1);
      }
      continue;
    }
    alive++;
    const dx = px - e.pos.x,
      dz = pz - e.pos.z,
      d = Math.hypot(dx, dz) || 0.001;
    // shortcut: "lit" ignores trees between you and the enemy; add a raycast if players find it unfair
    const lit = P.flashOn && d < 40 && inCone(px, pz, e.pos.x, e.pos.z, P.yaw, 0.55),
      frozen = (e.type === 'stiller' && lit) || (e.type === 'echo' && P.mv <= 0.15);
    if (d < 32 && inCone(px, pz, e.pos.x, e.pos.z, P.yaw, 0.6)) tip(e.type, ...FOE[e.type]);
    let spd = 0;
    e.hitT -= dt;
    e.cd -= dt;
    const fl = e.hitT > 0.12 ? 1 : 0;
    if (fl !== e.lit) {
      e.lit = fl;
      const g = e.o.glow || [0, 0, 0];
      for (const m of e.mats) m.emissive.setRGB(fl * 0.6 + g[0], g[1], g[2]);
    }
    if (e.type === 'stiller') {
      spd = lit ? 0 : 6.2;
      if (lit && Math.random() < dt * 1.5) e.head.rotation.z = rand(-0.5, 0.5);
      if (!lit && d < 26 && (e.voice -= dt) < 0) {
        e.voice = rand(0.3, 0.8);
        sClicks(pan(e), vol(d) * 0.6);
      }
    } else if (e.type === 'cinder') {
      // hunts light: lit or close and it comes; dark and distant for 3 s and it gives up
      if (!e.alert && ((lit && d < 30) || d < 6 * stealth)) {
        e.alert = true;
        sHiss(pan(e), vol(d));
      }
      if (e.alert && !P.flashOn && d > 8) {
        if ((e.calm += dt) > 3) {
          e.alert = false;
          e.calm = 0;
        }
      } else e.calm = 0;
      spd = e.alert ? 5.6 : 0;
      if (Math.random() < dt * 3)
        burst(e.head.getWorldPosition(new V3()), 1, [6, 2.2, 0.5], 0.3, 1.6, -0.4, null, 0.035);
    } else if (e.type === 'echo') {
      spd = frozen ? 0 : 6.4;
      if (spd && d < 30 && (e.voice -= dt) < 0) {
        e.voice = rand(2, 4);
        sWhisper(pan(e), vol(d));
      }
    } else if (e.type === 'hush') {
      // barely there: solid only in your light, and it rushes you when the wind howls
      e.vis += ((lit ? 1 : 0.1) - e.vis) * Math.min(1, dt * 5);
      for (const m of e.mats) m.opacity = e.vis;
      if (!e.alert && d < 16 * stealth) e.alert = true;
      spd = gust > 0.4 ? 6 : e.alert ? 3.2 : 1.4;
      if (d < 26 && (e.voice -= dt) < 0) {
        e.voice = rand(3, 6);
        sWhisper(pan(e), vol(d) * 0.7);
      }
    } else if (e.type === 'skitter') {
      // the light scatters them for a moment, then they rush back in
      if (lit && d < 24) {
        spd = -5.5;
        e.calm = 1.2;
      } else if ((e.calm -= dt) > 0) spd = -2.5;
      else spd = 7.2;
      if (spd > 0 && d < 22 && (e.voice -= dt) < 0) {
        e.voice = rand(0.6, 1.4);
        sClicks(pan(e), vol(d) * 0.5);
      }
    } else if (e.type === 'hollow') {
      spd = d < 20 * stealth || e.alert ? 4.4 : 1.6;
      if ((e.voice -= dt) < 0) {
        e.voice = rand(4, 8);
        sGroan(pan(e), vol(d));
      }
    } else if (!e.alert) {
      if (d < 7 * stealth) {
        e.alert = true;
        sScreech(pan(e), vol(d));
      }
      spd = d > 20 ? 2 : d < 13 ? -1.5 : 0;
      if ((e.voice -= dt) < 0 && d < 34) {
        e.voice = rand(7, 12);
        mimicSpeak(d);
      }
    } else spd = 7.2;
    if (e.hitT > 0) spd *= 0.2;
    if (spd && d > 1.3) {
      e.pos.x += (dx / d) * spd * dt;
      e.pos.z += (dz / d) * spd * dt;
      collide(e.pos, 0.4);
    }
    for (const o of enemies)
      if (o !== e && !o.dead) {
        const ox = e.pos.x - o.pos.x,
          oz = e.pos.z - o.pos.z,
          od = Math.hypot(ox, oz);
        if (od < 0.9 && od > 0.001) {
          e.pos.x += (ox / od) * (0.9 - od) * 0.5;
          e.pos.z += (oz / od) * (0.9 - od) * 0.5;
        }
      }
    e.pos.y = H(e.pos.x, e.pos.z);
    e.g.position.copy(e.pos);
    if (!frozen) {
      e.g.rotation.y = Math.atan2(dx, dz);
      const moving = Math.abs(spd) > 0.1 && d > 1.3;
      if (moving) e.ph += dt * Math.abs(spd) * 2.1;
      const a = moving ? Math.min(Math.abs(spd) / 4, 1) * 0.7 : 0,
        s = Math.sin(e.ph);
      e.legL.rotation.x = s * a;
      e.legR.rotation.x = -s * a;
      const ax = e.o.armX || 0;
      e.armL.rotation.x = ax - s * a * 0.8 - e.atk * 2.4;
      e.armR.rotation.x = ax + s * a * 0.8 - e.atk * 2.4;
      e.armL.userData.el.rotation.x = e.armR.userData.el.rotation.x = -0.35 - e.atk * 0.7;
      e.body.position.y = 1 + Math.abs(s) * a * 0.04;
    }
    e.atk = Math.max(0, e.atk - dt * 3);
    if (d < 1.75 && e.cd <= 0 && !frozen) {
      e.cd = 1.15;
      e.atk = 1;
      hurt(e.o.dmg, e);
    }
    stat = Math.max(stat, clamp(1 - d / 28, 0, 1) ** 1.5);
  }
  return { stat, alive };
}
const CFG = LV.cfg;
export function director(dt, alive) {
  const c = CFG[G.stage];
  if (!c || G.state !== 'play') return;
  G.spawnT -= dt;
  if (alive >= c[0] || G.spawnT > 0) return;
  G.spawnT = c[1];
  for (let k = 0; k < 8; k++) {
    const a = P.yaw + rand(-1.3, 1.3),
      dd = G.stage === LV.holdStage ? rand(18, 26) : rand(26, 36),
      x = P.pos.x + Math.sin(a) * dd,
      z = P.pos.z + Math.cos(a) * dd;
    if (
      x < -105 ||
      x > 85 ||
      z < -195 ||
      z > 55 ||
      boxes.some((b) => x > b.x0 - 1 && x < b.x1 + 1 && z > b.z0 - 1 && z < b.z1 + 1)
    )
      continue;
    {
      const tp = c[2][(Math.random() * c[2].length) | 0];
      for (let k = 0; k < (TYPES[tp].pack || 1); k++) spawn(tp, x + rand(-1.5, 1.5) * k, z + rand(-1.5, 1.5) * k);
    }
    break;
  }
}
