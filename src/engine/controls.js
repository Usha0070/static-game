/** Browser input wiring: pointer lock, mouse, keyboard and overlay buttons. */
import { $, TOUCH, clamp } from '../core/util.js';
import { enterTouchPlay } from './touch.js';
import { EP, EPISODES } from '../core/episode.js';
import { G, P, keys, sway } from '../core/state.js';
import { R, cam, scene } from './renderer.js';
import { S } from '../core/settings.js';
import { closeTape, useInter } from '../story/interact.js';
import { comp } from './post.js';
import { enemies } from '../actors/enemies.js';
import { hide, show, toast } from '../ui/dom.js';
import { initAudio } from '../audio/audio.js';
import { intro } from '../story/flow.js';
import { reload, setW, toggleFlash, tryAttack } from '../actors/player.js';
import { toggleMap } from '../ui/map.js';
import { vm } from '../actors/viewmodel.js';
// ---------- browser input
function lock() {
  if (TOUCH) return;
  try {
    const p = R.domElement.requestPointerLock();
    if (p && p.catch)
      p.catch(() => {
        if (!G.everLocked) G.lockOK = false;
      });
  } catch {
    G.lockOK = false;
  }
}
export function pause() {
  if (G.state !== 'play') return;
  G.state = 'paused';
  G.mouseR = false;
  $('pobj').textContent = $('obj').textContent ? 'Objective: ' + $('obj').textContent : '';
  $('pcard').append($('guide'), $('settings'), $('keys'));
  show('pause');
  try {
    speechSynthesis.cancel();
  } catch {}
}
export function resume(fromPad) {
  hide('pause');
  initAudio();
  G.state = 'play';
  if (!fromPad) lock();
}
document.addEventListener('pointerlockerror', () => {
  if (!G.everLocked) G.lockOK = false;
  else if (G.state === 'play') pause();
});
document.addEventListener('pointerlockchange', () => {
  if (document.pointerLockElement) G.everLocked = true;
  else if (G.state === 'play') pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
addEventListener('mousemove', (e) => {
  if (TOUCH || G.state !== 'play' || (G.lockOK && !document.pointerLockElement)) return;
  const k = (0.0022 * S.sens * cam.fov) / S.fov;
  P.yaw -= e.movementX * k;
  P.pitch = clamp(P.pitch - e.movementY * k * (S.inv ? -1 : 1), -1.45, 1.45);
  sway.x = clamp(sway.x - e.movementX * 0.004, -1.6, 1.6);
  sway.y = clamp(sway.y + e.movementY * 0.004, -1.2, 1.2);
});
R.domElement.addEventListener('mousedown', (e) => {
  if (G.state !== 'play') return;
  if (G.lockOK && !document.pointerLockElement) {
    lock();
    return;
  }
  if (e.button === 0) tryAttack();
  else if (e.button === 2) G.mouseR = true;
});
addEventListener('mouseup', (e) => {
  if (e.button === 2) G.mouseR = false;
});
addEventListener(
  'wheel',
  (e) => {
    if (G.state === 'play' && P.sw < 0.2 && Math.abs(e.deltaY) > 4) setW(1 - P.weapon);
  },
  { passive: true },
);
addEventListener('contextmenu', (e) => e.preventDefault());
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code) && G.state !== 'menu')
    e.preventDefault();
  if (e.repeat) return;
  if (G.state === 'read' && (e.code === 'KeyE' || e.code === 'Escape')) {
    closeTape();
    return;
  }
  if (G.state !== 'play') return;
  switch (e.code) {
    case 'Digit1':
      setW(0);
      break;
    case 'Digit2':
      setW(1);
      break;
    case 'KeyQ':
      setW(1 - P.weapon);
      break;
    case 'KeyM':
      toggleMap();
      break;
    case 'KeyF':
      toggleFlash();
      break;
    case 'KeyR':
      reload();
      break;
    case 'KeyE':
      useInter();
      break;
    case 'Space':
      G.jumpQ = true;
      break;
    case 'Escape':
    case 'KeyP':
      if (!G.lockOK) pause();
      break;
  }
});
addEventListener('keyup', (e) => {
  keys[e.code] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  G.mouseR = false;
});
addEventListener('gamepadconnected', () => toast('Controller connected'));
$('tape').onclick = closeTape;
$('go').onclick = () => {
  initAudio();
  lock();
  enterTouchPlay();
  document.activeElement.blur();
  hide('menu');
  $('hud').classList.add('on');
  vm.visible = true;
  G.state = 'play';
  P.startT = performance.now();
  intro();
};
$('resume').onclick = () => {
  document.activeElement.blur();
  resume(false);
};
$('retry').onclick = () => {
  hide('dead');
  for (const e of enemies) scene.remove(e.g);
  enemies.length = 0;
  Object.assign(P, {
    hp: 100,
    mag: 12,
    res: Math.max(P.res, 24),
    reload: 0,
    hurtV: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    jy: 0,
    aim: 0,
    swing: -1,
  });
  P.pos.set(G.checkpoint.x, 0, G.checkpoint.z);
  G.spawnT = 4;
  G.state = 'play';
  lock();
};
$('again').onclick = () => {
  location.search = '?ep=' + (EPISODES[EP + 1] ? EP + 1 : 1);
};
$('replay').onclick = () => location.reload();
addEventListener('resize', () => {
  cam.aspect = innerWidth / innerHeight;
  cam.updateProjectionMatrix();
  R.setSize(innerWidth, innerHeight);
  comp.setSize(innerWidth, innerHeight);
});
