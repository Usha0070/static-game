/** Trail marker posts along the episode route. */
import * as THREE from 'three';
import { H, TRAIL } from './terrain.js';
import { m4 } from '../core/util.js';
import { mat } from './props.js';
import { scene } from '../engine/renderer.js';
// trail marker posts with reflective bands, alternating sides of the trail
export const POSTS = [];
for (let k = 0; k < TRAIL.length - 1; k++) {
  const a = TRAIL[k],
    b = TRAIL[k + 1],
    dx = b[0] - a[0],
    dz = b[1] - a[1],
    L = Math.hypot(dx, dz);
  for (let d = 10; d < L - 3; d += 10) {
    const sd = POSTS.length % 2 ? 1 : -1;
    POSTS.push([a[0] + (dx * d) / L - (dz / L) * 2.3 * sd, a[1] + (dz * d) / L + (dx / L) * 2.3 * sd]);
  }
}
const postM = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.045, 0.055, 1.3, 6).translate(0, 0.65, 0),
  mat(0x2b241e),
  POSTS.length,
);
const bandM = new THREE.InstancedMesh(
  new THREE.CylinderGeometry(0.06, 0.06, 0.14, 8).translate(0, 1.12, 0),
  mat(0xff6a1a, { emissive: 0xff5a10, emissiveIntensity: 0.5, roughness: 0.3 }),
  POSTS.length,
);
POSTS.forEach(([x, z], i) => {
  m4.makeTranslation(x, H(x, z) - 0.05, z);
  postM.setMatrixAt(i, m4);
  bandM.setMatrixAt(i, m4);
});
postM.castShadow = true;
postM.computeBoundingSphere();
bandM.computeBoundingSphere();
scene.add(postM, bandM);
