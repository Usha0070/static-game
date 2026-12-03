/** Shared materials and prop builders: boxes, trucks, lattice towers. */
import * as THREE from 'three';
import { H } from './terrain.js';
import { PI, UP, V3 } from '../core/util.js';
import { circ, solids } from './colliders.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../engine/renderer.js';
// ---------- buildings
export const mat = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, ...o });
export const WOOD = mat(0x3a332d),
  DARK = mat(0x1f1c19),
  SNOW = mat(0xb8c2cf, { roughness: 0.95 }),
  METAL = mat(0x2a2d31, { metalness: 0.6, roughness: 0.45 });
export function box(w, h, d, m, x, y, z, par = scene) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z);
  b.castShadow = b.receiveShadow = true;
  par.add(b);
  return b;
}

// a steel lattice transmitter tower h metres tall; returns the ground height at its foot
export function lattice(x, z, h) {
  const y = H(x, z),
    beams = [],
    beam = (a, b, r) => {
      const d = new V3().subVectors(b, a),
        L = d.length(),
        g = new THREE.CylinderGeometry(r, r, L, 5);
      g.translate(0, L / 2, 0);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(UP, d.normalize()));
      g.translate(a.x, a.y, a.z);
      beams.push(g);
    };
  const cor = (yy) => {
    const w = 2.6 - 2.1 * (yy / h);
    return [
      [-w, -w],
      [w, -w],
      [w, w],
      [-w, w],
    ].map(([a, b]) => new V3(a, yy, b));
  };
  for (let k = 0; k < 4; k++) beam(cor(0)[k], cor(h)[k], 0.09);
  for (let yy = 0; yy < h; yy += 4) {
    const A = cor(yy),
      B = cor(Math.min(h, yy + 4));
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4;
      beam(A[k], B[j], 0.035);
      beam(A[j], B[k], 0.035);
      beam(B[k], B[j], 0.04);
    }
  }
  const tw = new THREE.Mesh(mergeGeometries(beams), METAL);
  tw.position.set(x, y - 0.2, z);
  tw.castShadow = true;
  scene.add(tw);
  solids.push(tw);
  for (const [a, b] of [
    [-2.6, -2.6],
    [2.6, -2.6],
    [2.6, 2.6],
    [-2.6, 2.6],
  ])
    circ.push({ x: x + a, z: z + b, r: 0.35 });
  return y;
}
// a pickup truck (front faces -z before rotation); lit=true turns on its headlights
export function truck(x, z, rot, tilt, lit) {
  const g = new THREE.Group();
  g.position.set(x, H(x, z), z);
  g.rotation.set(0, rot, tilt);
  scene.add(g);
  const bm = mat(0x5b2a1c, { roughness: 0.6, metalness: 0.3 }),
    gl = mat(0x0d1014, { roughness: 0.1, metalness: 0.5 });
  box(2, 1, 4.6, bm, 0, 0.95, 0, g);
  box(1.9, 0.8, 1.9, bm, 0, 1.85, 0.5, g);
  box(1.85, 0.6, 0.05, gl, 0, 1.9, -0.47, g);
  for (const [wx, wz] of [
    [-1, -1.5],
    [1, -1.5],
    [-1, 1.5],
    [1, 1.5],
  ]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12), mat(0x111111));
    w.rotation.z = PI / 2;
    w.position.set(wx, 0.42, wz);
    w.castShadow = true;
    g.add(w);
  }
  const hm = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.9, 0.7).multiplyScalar(lit ? 6 : 0.15) });
  for (const hx of [-0.65, 0.65]) {
    const h = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), hm);
    h.position.set(hx, 1.05, -2.31);
    h.rotation.y = PI;
    g.add(h);
  }
  if (lit) {
    const sl = new THREE.SpotLight(0xfff0d0, 60, 40, 0.5, 0.5, 1.5);
    sl.position.set(0, 1.05, -2.4);
    sl.target.position.set(0, 0, -14);
    g.add(sl, sl.target);
  }
  for (const d of [-1.2, 1.2]) circ.push({ x: x - Math.sin(rot) * d, z: z - Math.cos(rot) * d, r: 1.2 });
}
