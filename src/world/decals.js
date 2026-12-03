/** Footprints and blood decals pressed into the snow. */
import * as THREE from 'three';
import { H } from './terrain.js';
import { P } from '../core/state.js';
import { PI, UP, V3, ZERO, m4, q, rand } from '../core/util.js';
import { blobTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
// ---------- footprints: the trail to the body (revealed late) and the player's own
export const fpGeo = new THREE.PlaneGeometry(0.13, 0.3).rotateX(-PI / 2),
  fpMat = new THREE.MeshStandardMaterial({
    color: 0x3a4250,
    roughness: 1,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
const PFN = 180,
  pfp = new THREE.InstancedMesh(fpGeo, fpMat, PFN);
let pfi = 0;
for (let i = 0; i < PFN; i++) pfp.setMatrixAt(i, ZERO);
pfp.frustumCulled = false;
pfp.receiveShadow = true;
scene.add(pfp);
export function playerPrint(side) {
  const sy = Math.sin(P.yaw),
    cy = Math.cos(P.yaw),
    x = P.pos.x + cy * 0.14 * side,
    z = P.pos.z - sy * 0.14 * side;
  q.setFromAxisAngle(UP, P.yaw);
  m4.compose(new V3(x, H(x, z) + 0.05, z), q, new V3(1, 1, 1));
  pfp.setMatrixAt(pfi++ % PFN, m4);
  pfp.instanceMatrix.needsUpdate = true;
}
// blood stains that stay in the snow
const DN = 120,
  decal = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x420505,
      map: blobTex,
      transparent: true,
      depthWrite: false,
      roughness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -3,
    }),
    DN,
  );
let di = 0;
for (let i = 0; i < DN; i++) decal.setMatrixAt(i, ZERO);
decal.frustumCulled = false;
decal.receiveShadow = true;
scene.add(decal);
export function splat(x, z, s) {
  q.setFromAxisAngle(UP, rand(0, 6.28));
  m4.compose(new V3(x, H(x, z) + 0.04, z), q, new V3(s, 1, s));
  decal.setMatrixAt(di++ % DN, m4);
  decal.instanceMatrix.needsUpdate = true;
}
