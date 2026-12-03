/** Scene lights: sky fill, moonlight, the flashlight and muzzle flash. */
import * as THREE from 'three';
import { LV } from '../core/episode.js';
import { S } from '../core/settings.js';
import { cam, scene } from './renderer.js';
import { cookie } from './textures.js';
// ---------- lights
export const hemi = new THREE.HemisphereLight(...LV.hemi);
scene.add(hemi);
export const moonL = new THREE.DirectionalLight(...LV.moonL);
moonL.position.set(-40, 60, -30);
scene.add(moonL);
export const flash = new THREE.SpotLight(0xfff0d6, 45, 60, 0.46, 0.45, 1.6);
// the light sits just ahead of the torch lens, so it never lights the torch model itself
flash.map = cookie;
flash.position.set(-0.21, -0.23, -0.58);
flash.castShadow = true;
flash.shadow.camera.near = 0.3;
flash.shadow.camera.far = 60;
flash.shadow.bias = -0.0004;
flash.shadow.normalBias = 0.02;
export const shadowSize = () => (S.q === 'high' ? 2048 : 1024);
flash.shadow.mapSize.set(shadowSize(), shadowSize());
cam.add(flash, flash.target);
flash.target.position.set(0, 0, -12);
const vmLight = new THREE.PointLight(0xffe2c0, 0.04, 1.2, 2);
vmLight.position.set(0, 0.05, -0.3);
cam.add(vmLight);
export const muz = new THREE.PointLight(0xffb060, 0, 18, 2);
muz.position.set(0.2, -0.15, -0.6);
cam.add(muz);
