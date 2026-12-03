/** Procedural humanoid figure used by every enemy type. */
import * as THREE from 'three';
import { PI } from '../core/util.js';
import { S } from '../core/settings.js';
import { box, mat } from '../world/props.js';
import { glowSpr } from '../engine/textures.js';
// ---------- figures (enemies and the body)
const BLACK = new THREE.MeshBasicMaterial({ color: 0 });
export function makeFigure(o) {
  const g = new THREE.Group(),
    sk = mat(o.skin, { roughness: 0.75 }),
    cl = o.cloth ? mat(o.cloth, { roughness: 0.95 }) : sk;
  const part = (geo, m, x, y, z, par) => {
    const k = new THREE.Mesh(geo, m);
    k.position.set(x, y, z);
    k.castShadow = true;
    par.add(k);
    return k;
  };
  const body = new THREE.Group();
  body.position.y = 1;
  body.rotation.x = o.hunch || 0;
  g.add(body);
  part(new THREE.CapsuleGeometry(0.25, 0.6, 4, 10), cl, 0, 0.52, 0, body).scale.set(o.thin || 1, 1, 0.7);
  const head = part(new THREE.SphereGeometry(0.18, 16, 12), sk, 0, 1.2, 0.03, body);
  head.scale.set(0.88, 1.12 * (o.headY || 1), 0.95);
  if (o.mouth === 'round') {
    const m = part(new THREE.SphereGeometry(0.05, 10, 8), BLACK, 0, -0.08, 0.15, head);
    m.scale.set(1, 1.5, 0.5);
    m.castShadow = false;
  }
  if (o.mouth === 'slit') {
    box(0.035, 0.16, 0.02, BLACK, 0, -0.06, 0.165, head).castShadow = false;
  }
  if (o.hair) {
    const h = part(
      new THREE.SphereGeometry(0.19, 14, 8, 0, PI * 2, 0, PI / 1.8),
      mat(0x1a1210, { roughness: 1 }),
      0,
      0.01,
      -0.01,
      head,
    );
    h.scale.setScalar(1.05);
  }
  // arm = shoulder pivot > upper arm > elbow pivot > forearm + claws
  const arm = (x) => {
    const sh = new THREE.Group(),
      u = (o.arm || 1) * 0.31;
    sh.position.set(x, 0.92, 0);
    body.add(sh);
    part(new THREE.CapsuleGeometry(0.06, u, 4, 8), cl, 0, -u / 2 - 0.06, 0, sh);
    const el = new THREE.Group();
    el.position.y = -u - 0.1;
    el.rotation.x = -0.35;
    sh.add(el);
    part(new THREE.CapsuleGeometry(0.05, u, 4, 8), cl, 0, -u / 2 - 0.05, 0, el);
    for (let f = -1; f <= 1; f++)
      part(
        new THREE.CapsuleGeometry(0.012, 0.1 * (o.claw || 1), 2, 4),
        sk,
        f * 0.025,
        -u - 0.13 - 0.05 * (o.claw || 1),
        0,
        el,
      ).rotation.z = f * 0.18;
    sh.userData.el = el;
    return sh;
  };
  const leg = (x) => {
    const p = new THREE.Group();
    p.position.set(x, 1, 0);
    g.add(p);
    part(new THREE.CapsuleGeometry(0.08, 0.76, 4, 8), cl, 0, -0.46, 0, p);
    return p;
  };
  const armL = arm(-0.34),
    armR = arm(0.34),
    legL = leg(-0.13),
    legR = leg(0.13);
  // eyes ignore fog, so you see them in the treeline before the body
  let em = null;
  const glows = [];
  if (o.eye) {
    em = new THREE.MeshBasicMaterial({ color: new THREE.Color(o.eye).multiplyScalar(o.eyeI || 6), fog: false });
    for (const x of [-0.065, 0.065]) {
      part(new THREE.SphereGeometry(0.022, 6, 4), em, x, 1.23, 0.19, body).castShadow = false;
      const s = glowSpr(o.eye, 0.22);
      s.material.fog = false;
      s.position.set(x, 1.23, 0.2);
      s.visible = S.q !== 'low';
      body.add(s);
      glows.push(s);
    }
  }
  g.scale.setScalar(o.scale || 1);
  return { g, body, head, armL, armR, legL, legR, em, glows, mats: [...new Set([sk, cl])] };
}
