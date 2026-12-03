/** Instanced trees and rocks, kept clear of sites, trails and items. */
import * as THREE from 'three';
import { H, SITES, seg, trailD } from './terrain.js';
import { LV } from '../core/episode.js';
import { UP, V3, m4, q, sc, sr, srnd } from '../core/util.js';
import { circ } from './colliders.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { scene } from '../engine/renderer.js';
export const ITEMS = LV.items;
const cleared = (x, z) =>
  SITES.some(([sx, sz, r]) => Math.hypot(x - sx, z - sz) < r + 2) ||
  trailD(x, z) < 3.2 ||
  LV.keep.some(([a, b, w]) => seg(x, z, a, b) < w) ||
  ITEMS.some((i) => Math.hypot(x - i.x, z - i.z) < 2.2);

// ---------- forest: one instanced low-poly snowy pine
const [TN, TSN, TGR] = LV.trees;
const treeGeo = (() => {
  const parts = [],
    tr = new THREE.CylinderGeometry(0.16, 0.26, 2.6, 6);
  tr.translate(0, 1.3, 0);
  parts.push(tr.toNonIndexed());
  for (let i = 0; i < 3; i++) {
    const r = 2.1 - i * 0.55,
      h = 2.7 - i * 0.3,
      c = new THREE.ConeGeometry(r, h, 8, 1, true);
    c.translate(0, 2.1 + i * 1.45 + h / 2, 0);
    parts.push(c.toNonIndexed());
  }
  const g = mergeGeometries(parts),
    n = g.attributes.position.count,
    col = new Float32Array(n * 3),
    tn = parts[0].attributes.position.count;
  for (let i = 0; i < n; i += 3) {
    if (i < tn) {
      for (let k = 0; k < 3; k++) col.set([0.09, 0.06, 0.045], (i + k) * 3);
      continue;
    }
    const ys = [0, 1, 2].map((k) => g.attributes.position.getY(i + k)),
      top = Math.max(...ys),
      dust = srnd() * 0.35;
    for (let k = 0; k < 3; k++) {
      const w = ys[k] >= top - 1e-4 ? 0.92 : dust;
      col.set(
        TGR.map((g0, c) => g0 + (TSN[c] - g0) * w),
        (i + k) * 3,
      );
    }
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
})();
export const T = [];
while (T.length < TN) {
  const x = sr(-110, 90),
    z = sr(-200, 60);
  if (!cleared(x, z)) T.push([x, z, sr(0.75, 1.5)]);
}

export const treeMesh = new THREE.InstancedMesh(
  treeGeo,
  new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }),
  T.length,
);
T.forEach(([x, z, s], i) => {
  q.setFromAxisAngle(UP, sr(0, 6.28));
  sc.set(s, s * sr(0.85, 1.2), s);
  m4.compose(new V3(x, H(x, z) - 0.15, z), q, sc);
  treeMesh.setMatrixAt(i, m4);
  circ.push({ x, z, r: 0.32 * s });
});
treeMesh.castShadow = treeMesh.receiveShadow = true;
treeMesh.computeBoundingSphere();
scene.add(treeMesh);
export const rockMesh = new THREE.InstancedMesh(
  new THREE.IcosahedronGeometry(1, 0),
  new THREE.MeshStandardMaterial({ color: 0x4b525c, roughness: 0.95, flatShading: true }),
  70,
);
for (let i = 0; i < 70; i++) {
  let x, z;
  do {
    x = sr(-110, 90);
    z = sr(-200, 60);
  } while (cleared(x, z));
  const s = sr(0.4, 1.3);
  q.setFromEuler(new THREE.Euler(sr(0, 3), sr(0, 3), 0));
  sc.set(s * sr(1, 1.6), s * 0.6, s);
  m4.compose(new V3(x, H(x, z), z), q, sc);
  rockMesh.setMatrixAt(i, m4);
  circ.push({ x, z, r: s * 0.9 });
}
rockMesh.castShadow = rockMesh.receiveShadow = true;
rockMesh.computeBoundingSphere();
scene.add(rockMesh);
