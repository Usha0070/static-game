/** GPU point particles: blood, sparks, embers, brass and breath. */
import * as THREE from 'three';
import { rand } from '../core/util.js';
import { scene } from './renderer.js';
// ---------- particles: blood, snow puffs, brass, breath
export const PN = 600,
  pp = new Float32Array(PN * 3).fill(-999),
  pc = new Float32Array(PN * 3),
  psz = new Float32Array(PN),
  pa = new Float32Array(PN),
  pvel = new Float32Array(PN * 3),
  plife = new Float32Array(PN),
  pgrav = new Float32Array(PN);
let pidx = 0;
export const pG = new THREE.BufferGeometry();
pG.setAttribute('position', new THREE.BufferAttribute(pp, 3));
pG.setAttribute('aCol', new THREE.BufferAttribute(pc, 3));
pG.setAttribute('aSize', new THREE.BufferAttribute(psz, 1));
pG.setAttribute('aA', new THREE.BufferAttribute(pa, 1));
export const partMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  uniforms: { uScale: { value: 500 } },
  vertexShader:
    'attribute vec3 aCol;attribute float aSize,aA;uniform float uScale;varying vec3 vC;varying float vA;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aSize*uScale/max(-mv.z,.05);vC=aCol;vA=aA;}',
  fragmentShader:
    'varying vec3 vC;varying float vA;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(vC,vA*smoothstep(.5,.2,r));}',
});
const partPts = new THREE.Points(pG, partMat);
partPts.frustumCulled = false;
scene.add(partPts);
export function burst(p, n, c, spd, life, g = 9.8, v = null, size = 0.08) {
  for (let k = 0; k < n; k++) {
    const i = pidx++ % PN,
      j = i * 3;
    pp[j] = p.x;
    pp[j + 1] = p.y;
    pp[j + 2] = p.z;
    pvel[j] = (v ? v.x : 0) + rand(-1, 1) * spd;
    pvel[j + 1] = (v ? v.y : 0) + rand(0.2, 1.2) * spd;
    pvel[j + 2] = (v ? v.z : 0) + rand(-1, 1) * spd;
    pc.set(c, j);
    psz[i] = size * rand(0.7, 1.3);
    pgrav[i] = g;
    plife[i] = life * rand(0.6, 1.2);
  }
  pG.attributes.aCol.needsUpdate = pG.attributes.aSize.needsUpdate = true;
}
export const BLOOD = [0.13, 0.005, 0.005];
