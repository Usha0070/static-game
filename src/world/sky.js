/** Sky dome, moon, stars and the distant ridge silhouette. */
import * as THREE from 'three';
import { FOG, scene } from '../engine/renderer.js';
import { LV } from '../core/episode.js';
import { PI, V3, rand } from '../core/util.js';
import { glowSpr, moonTex } from '../engine/textures.js';
// ---------- sky: moon, stars
export const moonHalo = glowSpr(0x7f8fc0, 70);
moonHalo.material.fog = false;
moonHalo.material.opacity = 0.5;
moonHalo.visible = LV.moon;
scene.add(moonHalo);
export const moonDisc = new THREE.Sprite(
  new THREE.SpriteMaterial({
    map: moonTex,
    color: new THREE.Color(2, 2, 2.2),
    fog: false,
    transparent: true,
    depthWrite: false,
  }),
);
moonDisc.scale.setScalar(11);
moonDisc.visible = LV.moon;
scene.add(moonDisc);
export const moonDir = new V3(-0.4, 0.35, -0.85).normalize();
export const stars = (() => {
  const a = [];
  for (let i = 0; i < 500; i++) {
    const u = rand(0.2, 1),
      ang = rand(0, 6.28),
      r = Math.sqrt(1 - u * u);
    a.push(Math.cos(ang) * r * 250, u * 250, Math.sin(ang) * r * 250);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(a, 3));
  const p = new THREE.Points(
    g,
    new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, color: 0x8a93a8, fog: false, transparent: true }),
  );
  p.visible = LV.moon;
  scene.add(p);
  return p;
})();

// gradient sky (horizon = fog colour, so the fog line stays invisible) with a faint moon glow
export const sky = new THREE.Mesh(
  new THREE.SphereGeometry(330, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      cTop: { value: new THREE.Color(LV.sky[0]) },
      cHor: { value: new THREE.Color(FOG) },
      cMoon: { value: new THREE.Color(LV.sky[1]) },
      cGlow: { value: new THREE.Color(LV.sky[2]) },
      uMoon: { value: moonDir },
      uSun: { value: new V3(1, 0, 0) },
      uDG: { value: 0 },
    },
    vertexShader:
      'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:
      'uniform vec3 cTop,cHor,cMoon,cGlow,uMoon,uSun;uniform float uDG;varying vec3 vP;void main(){vec3 d=normalize(vP);vec3 c=mix(cHor,cTop,smoothstep(-.02,.55,d.y))+cGlow*exp(-max(d.y,0.)*7.)*mix(1.,pow(max(dot(d,uSun),0.),3.)*2.,uDG);c+=cMoon*pow(max(dot(d,uMoon),0.),24.)*smoothstep(0.,.2,d.y);gl_FragColor=vec4(c,1.);}',
  }),
);
sky.renderOrder = -2;
sky.frustumCulled = false;
scene.add(sky);
// distant mountain ridges: a seamless silhouette band nearer than the stars, so it hides the ones behind it
const ridgeTex = (() => {
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 256;
  const x = c.getContext('2d'),
    ph = [1, 2, 3, 4, 5, 6].map(() => rand(0, 6.28));
  const ry = (i) => {
    const a = (i / 2048) * PI * 2;
    return (
      256 *
      (0.5 -
        0.2 * Math.sin(3 * a + ph[0]) -
        0.1 * Math.sin(5 * a + ph[1]) -
        0.07 * Math.sin(9 * a + ph[2]) -
        0.04 * Math.sin(17 * a + ph[3]) -
        0.02 * Math.sin(31 * a + ph[4]) -
        0.012 * Math.sin(57 * a + ph[5]))
    );
  };
  const gr = x.createLinearGradient(0, 30, 0, 256);
  const fc = '#' + FOG.toString(16).padStart(6, '0');
  gr.addColorStop(0, LV.ridge[0]);
  gr.addColorStop(0.45, LV.ridge[1]);
  gr.addColorStop(0.75, fc);
  gr.addColorStop(1, fc);
  x.fillStyle = gr;
  x.beginPath();
  x.moveTo(0, 256);
  for (let i = 0; i <= 2048; i += 4) x.lineTo(i, ry(i));
  x.lineTo(2048, 256);
  x.fill();
  x.strokeStyle = LV.ridge[2];
  x.lineWidth = 2;
  x.beginPath();
  for (let i = 0; i <= 2048; i += 4) x.lineTo(i, ry(i) + 1);
  x.stroke();
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
})();
export const ridge = new THREE.Mesh(
  new THREE.CylinderGeometry(200, 200, 60, 96, 1, true),
  new THREE.MeshBasicMaterial({ map: ridgeTex, side: THREE.BackSide, fog: false, alphaTest: 0.5, transparent: false }),
);
ridge.renderOrder = -1;
ridge.frustumCulled = false;
scene.add(ridge);
