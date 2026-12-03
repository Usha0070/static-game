/** STATIC: entry point. Builds the world for the selected episode, then runs the frame loop. */
import '@fontsource/oswald/500.css';
import '@fontsource/oswald/700.css';
import '@fontsource/special-elite/400.css';
import './styles/main.css';

import * as THREE from 'three';
import { G } from './core/state.js';
import { EP } from './core/episode.js';
import { $ } from './core/util.js';
// world and engine modules build their part of the scene when first imported
import './world/terrain.js';
import './world/forest.js';
import './world/trail.js';
import './world/sky.js';
import './world/weather.js';
import './world/decals.js';
import './engine/beam.js';
import './engine/particles.js';
import './actors/viewmodel.js';
import './story/interact.js';
import './ui/menu.js';
import './engine/controls.js';
import './engine/touch.js';
import { comp } from './engine/post.js';
import { lowFx } from './engine/quality.js';
import { padRead } from './engine/input.js';
import { R } from './engine/renderer.js';
import { pause, resume } from './engine/controls.js';
import { closeTape } from './story/interact.js';
import { update, common, menuCam } from './game/loop.js';
import { BUILDERS } from './episodes/index.js';

G.sc = BUILDERS[EP]();
lowFx();

const clock = new THREE.Clock();
R.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  G.t += dt;
  G.pad = padRead();
  if (G.pad) {
    if (G.pad.pressed(9)) {
      if (G.state === 'play') pause();
      else if (G.state === 'paused') resume(true);
    }
    if (G.state === 'read' && (G.pad.pressed(1) || G.pad.pressed(2))) closeTape();
  }
  if (G.state === 'menu') menuCam();
  else if (G.state === 'play' || G.state === 'cut') update(dt);
  common(dt);
  comp.render();
});
window.__ready = true;
$('go').disabled = false;
$('go').textContent = 'Tune in';
