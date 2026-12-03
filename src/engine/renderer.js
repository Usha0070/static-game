/** WebGL renderer, scene and first-person camera. */
import * as THREE from 'three';
import { $ } from '../core/util.js';
import { LV } from '../core/episode.js';
import { S } from '../core/settings.js';
// ---------- renderer, scene, camera
export const R = new THREE.WebGLRenderer({ canvas: $('c'), powerPreference: 'high-performance' });
export const prFor = () => (S.q === 'high' ? Math.min(devicePixelRatio, 1.5) : 1);
R.setPixelRatio(prFor());
R.setSize(innerWidth, innerHeight);
R.shadowMap.enabled = true;
R.shadowMap.type = THREE.PCFSoftShadowMap;
R.toneMapping = THREE.ACESFilmicToneMapping;
R.toneMappingExposure = 1.1;
export const scene = new THREE.Scene(),
  FOG = LV.fog;
scene.background = new THREE.Color(FOG);
scene.fog = new THREE.FogExp2(FOG, LV.dens);
export const cam = new THREE.PerspectiveCamera(S.fov, innerWidth / innerHeight, 0.03, 400);
cam.rotation.order = 'YXZ';
scene.add(cam);
