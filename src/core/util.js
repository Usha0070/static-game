/** Small math and DOM helpers shared by every module. */
import * as THREE from 'three';
export const $ = (id) => document.getElementById(id),
  V3 = THREE.Vector3,
  PI = Math.PI;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)),
  rand = (a, b) => a + Math.random() * (b - a),
  wrapA = (a) => Math.atan2(Math.sin(a), Math.cos(a));
let seed = 7;
export const srnd = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const sr = (a, b) => a + srnd() * (b - a);
// is (ex,ez) inside a horizontal cone from (px,pz) looking along yaw? forward = (-sin yaw, -cos yaw)
export const inCone = (px, pz, ex, ez, yaw, ang) => Math.abs(wrapA(Math.atan2(-(ex - px), -(ez - pz)) - yaw)) < ang;
console.assert(
  inCone(0, 0, 0, -5, 0, 0.3) && !inCone(0, 0, 0, 5, 0, 0.3) && inCone(0, 0, -5, 0, PI / 2, 0.3),
  'inCone self-check',
);

export const m4 = new THREE.Matrix4(),
  q = new THREE.Quaternion(),
  sc = new V3(),
  UP = new V3(0, 1, 0),
  ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
/** True on phones and tablets (a finger is the main pointer), which get on-screen controls. */
export const TOUCH = !!globalThis.matchMedia?.('(pointer: coarse)').matches;
