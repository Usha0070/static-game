/** Procedural canvas textures and the glow sprite factory. */
import * as THREE from 'three';
import { rand } from '../core/util.js';
// ---------- textures
export const canvasTex = (s, draw) => {
  const c = document.createElement('canvas');
  c.width = c.height = s;
  draw(c.getContext('2d'), s);
  return new THREE.CanvasTexture(c);
};
export const glowTex = canvasTex(64, (x, s) => {
  const g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.45)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
});
export const bumpTex = canvasTex(256, (x, s) => {
  const d = x.createImageData(s, s);
  for (let i = 0; i < s * s; i++) {
    const v = 150 + Math.random() * 105;
    d.data.set([v, v, v, 255], i * 4);
  }
  x.putImageData(d, 0, 0);
});
bumpTex.wrapS = bumpTex.wrapT = THREE.RepeatWrapping;
bumpTex.repeat.set(90, 90);
// flashlight cookie: hot centre, a reflector ring, a dim spill, plus lens smudges
export const cookie = canvasTex(256, (x, s) => {
  const c = s / 2,
    g = x.createRadialGradient(c, c, 0, c, c, c);
  [
    [0, '#fff'],
    [0.16, '#fff4e2'],
    [0.24, '#a8a092'],
    [0.42, '#8a8378'],
    [0.5, '#c4bcad'],
    [0.58, '#5a544d'],
    [0.85, '#1c1a18'],
    [1, '#000'],
  ].forEach(([o, k]) => g.addColorStop(o, k));
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  for (let i = 0; i < 30; i++) {
    x.fillStyle = `rgba(0,0,0,${rand(0.03, 0.08)})`;
    x.beginPath();
    x.arc(rand(0, s), rand(0, s), rand(6, 30), 0, 7);
    x.fill();
  }
});
cookie.colorSpace = THREE.SRGBColorSpace;
export const blobTex = canvasTex(128, (x, s) => {
  x.fillStyle = '#fff';
  for (let i = 0; i < 16; i++) {
    const a = rand(0, 6.28),
      d = i ? rand(12, 44) : 0,
      r = i ? rand(3, 12) : 26;
    x.globalAlpha = rand(0.6, 1);
    x.beginPath();
    x.arc(s / 2 + Math.cos(a) * d, s / 2 + Math.sin(a) * d, r, 0, 7);
    x.fill();
  }
});
export const starTex = canvasTex(128, (x, s) => {
  const c = s / 2,
    g = x.createRadialGradient(c, c, 0, c, c, c * 0.45);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, s, s);
  x.strokeStyle = 'rgba(255,236,200,.9)';
  x.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * 6.28 + rand(-0.2, 0.2),
      L = rand(0.5, 1) * c;
    x.lineWidth = rand(2, 5);
    x.beginPath();
    x.moveTo(c, c);
    x.lineTo(c + Math.cos(a) * L, c + Math.sin(a) * L);
    x.stroke();
  }
});
export const moonTex = canvasTex(128, (x, s) => {
  const c = s / 2;
  x.fillStyle = '#dfe6f5';
  x.beginPath();
  x.arc(c, c, c * 0.92, 0, 7);
  x.fill();
  for (let i = 0; i < 10; i++) {
    x.fillStyle = `rgba(120,130,155,${rand(0.15, 0.35)})`;
    x.beginPath();
    x.arc(c + rand(-0.5, 0.5) * c, c + rand(-0.5, 0.5) * c, rand(4, 16), 0, 7);
    x.fill();
  }
});
export const glowSpr = (c, s, tex = glowTex) => {
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex,
      color: c,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  sp.scale.setScalar(s);
  return sp;
};
