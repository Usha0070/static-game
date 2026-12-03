/** Graphics quality switches (High / Low). */
import { LV } from '../core/episode.js';
import { MIST, SMOKE, lowHide } from '../world/weather.js';
import { R, prFor } from './renderer.js';
import { S } from '../core/settings.js';
import { beamMat } from './beam.js';
import { comp } from './post.js';
import { enemies } from '../actors/enemies.js';
import { flash, shadowSize } from './lights.js';
import { glitterOn } from '../world/terrain.js';
// Low graphics: fewer beam steps, no glitter, fewer mist and smoke puffs, no eye halos, no window light pools
export function lowFx() {
  const lo = S.q === 'low';
  lowHide.forEach((o) => (o.visible = !lo));
  SMOKE.forEach((m, i) => (m.visible = !lo || i % 2 === 0));
  for (const e of enemies) if (!e.dead) e.glows.forEach((s) => (s.visible = !lo));
  beamMat.uniforms.uN.value = lo ? 4 : 8;
  glitterOn.value = lo || !LV.glitter ? 0 : 1;
  MIST.forEach((m, i) => (m.visible = !lo || i < 14));
}
lowFx();
export function applyQ() {
  lowFx();
  const pr = prFor();
  R.setPixelRatio(pr);
  comp.setPixelRatio(pr);
  R.setSize(innerWidth, innerHeight);
  comp.setSize(innerWidth, innerHeight);
  const ms = shadowSize();
  if (flash.shadow.mapSize.x !== ms) {
    flash.shadow.mapSize.set(ms, ms);
    if (flash.shadow.map) {
      flash.shadow.map.dispose();
      flash.shadow.map = null;
    }
  }
}
