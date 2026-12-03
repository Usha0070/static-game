/** Heightfield terrain, story-site flattening, trail distance and the snow ground material. */
import * as THREE from 'three';
import { LV } from '../core/episode.js';
import { PI, clamp } from '../core/util.js';
import { bumpTex } from '../engine/textures.js';
import { scene } from '../engine/renderer.js';
import { snowMat } from './weather.js';
// ---------- terrain (flattened around the three story sites)
export const SITES = LV.sites,
  [OX, OZ] = LV.off,
  SL = LV.slope || 0;
// SL tilts the whole map uphill to the north (episode 4 climbs a mountain)
const H0 = (x, z) => {
  const r = -z * SL;
  x += OX;
  z += OZ;
  return (
    r +
    Math.sin(x * 0.045) * Math.cos(z * 0.038) * 1.6 +
    Math.sin(x * 0.11 + z * 0.07) * 0.5 +
    Math.cos(z * 0.17 - x * 0.05) * 0.3
  );
};
// each site is flattened to one height; an optional 4th value sinks it (the frozen lake)
export const SB = SITES.map(([x, z, r, b]) => H0(x, z) + (b || 0));
export const H = (x, z) => {
  let h = H0(x, z);
  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i],
      k = clamp((Math.hypot(x - s[0], z - s[1]) - s[2]) / 14, 0, 1);
    h = SB[i] + (h - SB[i]) * k;
  }
  return h;
};
SITES.forEach(([x, z], i) => console.assert(Math.abs(H(x, z) - SB[i]) < 1e-9, 'flatten self-check ' + i));
export const seg = (px, pz, a, b) => {
  const dx = b[0] - a[0],
    dz = b[1] - a[1],
    t = clamp(((px - a[0]) * dx + (pz - a[1]) * dz) / (dx * dx + dz * dz || 1e-9), 0, 1);
  return Math.hypot(px - a[0] - t * dx, pz - a[1] - t * dz);
};
export const TRAIL = LV.trail;
export const trailD = (x, z) => {
  let m = 1e9;
  for (let i = 1; i < TRAIL.length; i++) m = Math.min(m, seg(x, z, TRAIL[i - 1], TRAIL[i]));
  return m;
};
const tg = new THREE.PlaneGeometry(440, 440, 220, 220);
tg.rotateX(-PI / 2);
{
  const p = tg.attributes.position,
    col = [];
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      y = H(x, z);
    p.setY(i, y);
    let v = 0.5 + (y + z * SL) * 0.025 + Math.random() * 0.03;
    if (trailD(x, z) < 2.2) v *= 0.78;
    col.push(v * LV.ground[0], v * LV.ground[1], v * LV.ground[2]);
  }
  tg.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  tg.computeVertexNormals();
}
export const glitterOn = { value: LV.glitter ? 1 : 0 };
const groundMat = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.9,
  bumpMap: bumpTex,
  bumpScale: 0.4,
});
// snow glitter: tiny cells sparkle inside the flashlight beam (shares the snow shader's camera uniforms)
groundMat.onBeforeCompile = (s) => {
  const u = snowMat.uniforms;
  s.uniforms.uCam = u.uCam;
  s.uniforms.uDir = u.uDir;
  s.uniforms.uOn = u.uOn;
  s.uniforms.uG = glitterOn;
  s.vertexShader =
    'varying vec3 vW;\n' +
    s.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\nvW=(modelMatrix*vec4(transformed,1.)).xyz;',
    );
  s.fragmentShader =
    'uniform vec3 uCam,uDir;uniform float uOn,uG;varying vec3 vW;\n' +
    s.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
  if(uG>.5){vec3 to=vW-uCam;float L=max(length(to),.001);float g=fract(sin(dot(floor(vW.xz*26.)+floor(uCam.xz*5.),vec2(12.9898,78.233)))*43758.5453);
   totalEmissiveRadiance+=vec3(.85,.92,1.)*step(.994,g)*smoothstep(.9,.975,dot(to/L,uDir))*uOn*clamp(1.-L/16.,0.,1.)*4.;}`,
    );
};
const ground = new THREE.Mesh(tg, groundMat);
ground.receiveShadow = true;
scene.add(ground);
