/** Mara's first-person arms, pistol, fire axe and torch. */
import * as THREE from 'three';
import { PI, V3 } from '../core/util.js';
import { box, mat } from '../world/props.js';
import { cam } from '../engine/renderer.js';
import { glowSpr, starTex } from '../engine/textures.js';
// ---------- first-person view: Mara's arms, pistol, fire axe, flashlight
export const vm = new THREE.Group();
cam.add(vm);
const gunM = mat(0x1b1d20, { metalness: 0.8, roughness: 0.32 }),
  gloveM = mat(0x161412, { roughness: 0.9 }),
  sleeveM = mat(0x6e2a16, { roughness: 0.95 });
function vmArm(par, x, y, z, tilt = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.z = tilt;
  par.add(g);
  const h = new THREE.Mesh(new THREE.SphereGeometry(0.042, 14, 10), gloveM);
  h.scale.set(1, 0.85, 1.5);
  g.add(h);
  const sg = new THREE.CylinderGeometry(0.05, 0.068, 0.6, 14);
  sg.translate(0, -0.33, 0);
  const sl = new THREE.Mesh(sg, sleeveM);
  sl.rotation.x = -1.05;
  g.add(sl);
  const cf = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 16), mat(0x4a1c10));
  cf.rotation.x = PI / 2 - 1.05;
  cf.position.set(0, -0.03, 0.02);
  g.add(cf);
  return g;
}
export const pistol = new THREE.Group();
vm.add(pistol);
box(0.05, 0.06, 0.3, gunM, 0, 0.012, -0.12, pistol);
box(0.046, 0.035, 0.22, mat(0x141517, { metalness: 0.5, roughness: 0.5 }), 0, -0.03, -0.09, pistol);
{
  const b = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.04, 10), gunM);
  b.rotation.x = PI / 2;
  b.position.set(0, 0.012, -0.275);
  pistol.add(b);
}
box(0.008, 0.014, 0.012, gunM, 0, 0.05, -0.255, pistol);
box(0.03, 0.012, 0.012, gunM, 0, 0.048, 0.02, pistol);
for (let i = 0; i < 5; i++) box(0.052, 0.05, 0.004, mat(0x0e0f10), 0, 0.012, -i * 0.012, pistol);
box(0.044, 0.13, 0.07, mat(0x231a14, { roughness: 0.75 }), 0, -0.1, 0.01, pistol).rotation.x = 0.25;
{
  const tgd = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.005, 6, 12, PI), gunM);
  tgd.rotation.set(0, PI / 2, PI);
  tgd.position.set(0, -0.05, -0.06);
  pistol.add(tgd);
}
export const flashM = glowSpr(0xffc070, 0.3, starTex);
flashM.position.set(0, 0.012, -0.33);
flashM.visible = false;
pistol.add(flashM);
vmArm(pistol, 0, -0.11, 0.03);
pistol.scale.setScalar(0.75);
export const axe = new THREE.Group();
vm.add(axe);
{
  const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.72, 8), mat(0x5a3b22, { roughness: 0.6 }));
  hdl.position.y = 0.2;
  axe.add(hdl);
  box(0.03, 0.12, 0.2, mat(0x8e1b14, { roughness: 0.45, metalness: 0.3 }), 0, 0.5, -0.06, axe);
  box(0.032, 0.13, 0.035, mat(0xb8bcc2, { metalness: 0.9, roughness: 0.25 }), 0, 0.5, -0.17, axe);
  box(0.03, 0.07, 0.08, mat(0x8e1b14), 0, 0.5, 0.06, axe);
}
vmArm(axe, 0, -0.08, 0);
axe.position.set(0.3, -0.42, -0.5);
axe.rotation.set(0.25, 0, -0.25);
axe.visible = false;
export const torch = new THREE.Group();
vm.add(torch);
{
  const tm = mat(0x23262a, { metalness: 0.7, roughness: 0.4 }),
    b = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.018, 0.18, 12), tm);
  b.rotation.x = PI / 2;
  torch.add(b);
  const hd = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.021, 0.05, 14), tm);
  hd.rotation.x = PI / 2;
  hd.position.z = -0.1;
  torch.add(hd);
}
vmArm(torch, 0, -0.012, 0.04, -0.15);
torch.rotation.y = 0.08;
vm.traverse((m) => {
  m.castShadow = m.receiveShadow = false;
});
vm.visible = false;
export const HIP = { p: new V3(0.22, -0.2, -0.48), t: new V3(-0.21, -0.23, -0.42) },
  ADS = { p: new V3(0, -0.043, -0.3), t: new V3(-0.07, -0.17, -0.38) };
