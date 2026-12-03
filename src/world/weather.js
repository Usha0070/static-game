/** Falling snow or ash, ground mist and chimney smoke. */
import * as THREE from 'three';
import { LV } from '../core/episode.js';
import { V3, rand } from '../core/util.js';
import { canvasTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
// ---------- snowfall: flakes light up inside the flashlight beam
export const SN = 3000,
  sp = new Float32Array(SN * 3),
  ssz = new Float32Array(SN);
for (let i = 0; i < SN; i++) {
  sp[i * 3] = rand(-25, 25);
  sp[i * 3 + 1] = rand(0, 18);
  sp[i * 3 + 2] = rand(-25, 25);
  ssz[i] = rand(0.025, 0.07);
}
export const snowG = new THREE.BufferGeometry();
snowG.setAttribute('position', new THREE.BufferAttribute(sp, 3));
snowG.setAttribute('aS', new THREE.BufferAttribute(ssz, 1));
export const snowMat = new THREE.ShaderMaterial({
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  uniforms: {
    uCam: { value: new V3() },
    uDir: { value: new V3(0, 0, -1) },
    uOn: { value: 1 },
    uScale: { value: 500 },
    uCol: { value: new V3(...LV.fall) },
  },
  vertexShader: `uniform vec3 uCam,uDir;uniform float uOn,uScale;attribute float aS;varying float vB;
  void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=aS*uScale/max(-mv.z,.1);
  vec3 to=position-uCam;float L=length(to);float c=dot(to/max(L,.001),uDir);
  float beam=smoothstep(.885,.975,c)*uOn*clamp(1.-L/26.,0.,1.);vB=(.09+beam*2.4)*clamp(1.-L/28.,0.,1.)*smoothstep(.3,1.2,L);}`,
  fragmentShader: `uniform vec3 uCol;varying float vB;void main(){float r=length(gl_PointCoord-.5);if(r>.5)discard;gl_FragColor=vec4(uCol*vB*smoothstep(.5,0.,r),1.);}`,
});
const snow = new THREE.Points(snowG, snowMat);
snow.frustumCulled = false;
scene.add(snow);

// ---------- ground mist: wide soft sprites hugging the snow
const mistTex = canvasTex(128, (x, s) => {
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,.6)');
  g.addColorStop(0.5, 'rgba(255,255,255,.22)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
});
export const MC = new THREE.Color(LV.mist),
  MW = new THREE.Color(0xb8a68a),
  MIST = [];
for (let i = 0; i < 36; i++) {
  const m = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0 }),
  );
  m.scale.set(rand(10, 16), rand(2.4, 3.2), 1);
  m.material.rotation = rand(-0.08, 0.08);
  m.userData = { x: rand(-30, 30), z: rand(-30, 30), h: rand(1.4, 1.9), o: rand(0.18, 0.34), b: 0 };
  scene.add(m);
  MIST.push(m);
}

// chimney smoke: each puff loops through a 7 s life, so the column never pops
export const SMOKE = [],
  lowHide = [];
export function addSmoke(x, y, z, col = 0x4e5563, k = 1) {
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mistTex, color: col, transparent: true, depthWrite: false, opacity: 0 }),
    );
    m.userData = { a: (i / 24) * 7, r: rand(0, 6.28), x, y, z, k };
    scene.add(m);
    SMOKE.push(m);
  }
}
