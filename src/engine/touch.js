/** On-screen controls for phones and tablets: a floating move stick, drag-to-look and action buttons. */
import { $, TOUCH, clamp } from '../core/util.js';
import { G, P, keys, sway } from '../core/state.js';
import { S } from '../core/settings.js';
import { cam } from './renderer.js';
import { reload, setW, toggleFlash, tryAttack } from '../actors/player.js';
import { closeTape, useInter } from '../story/interact.js';
import { toggleMap } from '../ui/map.js';
import { pause } from './controls.js';

/** Read by readInput(): forward/strafe from the stick, plus the sprint and crouch states. */
export const stick = { f: 0, s: 0, sprint: false, crouch: false };

const STICK_R = 56; // px of thumb travel for full speed
const LOOK_K = 0.0055; // radians per px of drag, before sensitivity

const BUTTONS = [
  ['fire', 'Fire'],
  ['aim', 'Aim'],
  ['jump', 'Jump'],
  ['crouch', 'Crouch'],
  ['use', 'Use'],
  ['reload', 'Reload'],
  ['swap', 'Swap'],
  ['light', 'Light'],
  ['map', 'Map'],
  ['pause', 'Pause'],
];

if (TOUCH) {
  G.lockOK = false; // no pointer lock on touch screens
  document.documentElement.classList.add('touch');
  const ui = document.createElement('div');
  ui.id = 'touchUI';
  ui.innerHTML =
    '<div class="tzone" id="tMove"><div id="tBase"><i id="tKnob"></i></div></div><div class="tzone" id="tLook"></div>' +
    BUTTONS.map(
      ([a, label]) => `<button type="button" class="tb" data-a="${a}" aria-label="${label}">${label}</button>`,
    ).join('');
  $('hud').append(ui);
  const btn = (a) => ui.querySelector(`[data-a="${a}"]`);
  const playing = () => G.state === 'play';

  // ---- move: the stick appears wherever the left thumb lands
  const zone = $('tMove'),
    base = $('tBase'),
    knob = $('tKnob');
  let mv = null;
  const stopMove = (e) => {
    if (!mv || e.pointerId !== mv.id) return;
    mv = null;
    Object.assign(stick, { f: 0, s: 0, sprint: false });
    base.classList.remove('on');
  };
  zone.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (mv) return;
    mv = { id: e.pointerId, x: e.clientX, y: e.clientY };
    zone.setPointerCapture(e.pointerId);
    base.style.left = e.clientX + 'px';
    base.style.top = e.clientY + 'px';
    knob.style.transform = '';
    base.classList.add('on');
  });
  zone.addEventListener('pointermove', (e) => {
    if (!mv || e.pointerId !== mv.id) return;
    let dx = e.clientX - mv.x,
      dy = e.clientY - mv.y;
    const d = Math.hypot(dx, dy);
    // pushing well past the rim while heading forward is a sprint
    stick.sprint = d > STICK_R * 1.35 && dy < -Math.abs(dx);
    if (d > STICK_R) ((dx *= STICK_R / d), (dy *= STICK_R / d));
    knob.style.transform = `translate(${dx}px,${dy}px)`;
    stick.s = dx / STICK_R;
    stick.f = -dy / STICK_R;
  });
  zone.addEventListener('pointerup', stopMove);
  zone.addEventListener('pointercancel', stopMove);

  // ---- look: drag on the right side, or slide the thumb that is on FIRE
  const look = $('tLook'),
    drags = new Map();
  const startLook = (el, e) => {
    el.setPointerCapture(e.pointerId);
    drags.set(e.pointerId, [e.clientX, e.clientY]);
  };
  look.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    startLook(look, e);
  });
  ui.addEventListener('pointermove', (e) => {
    const last = drags.get(e.pointerId);
    if (!last) return;
    const dx = e.clientX - last[0],
      dy = e.clientY - last[1];
    drags.set(e.pointerId, [e.clientX, e.clientY]);
    if (!playing()) return;
    const k = (LOOK_K * S.sens * cam.fov) / S.fov;
    P.yaw -= dx * k;
    P.pitch = clamp(P.pitch - dy * k * (S.inv ? -1 : 1), -1.45, 1.45);
    sway.x = clamp(sway.x - dx * 0.006, -1.6, 1.6);
    sway.y = clamp(sway.y + dy * 0.006, -1.2, 1.2);
  });
  for (const ev of ['pointerup', 'pointercancel']) ui.addEventListener(ev, (e) => drags.delete(e.pointerId));

  // ---- buttons act on press, so they feel as quick as keys
  const toggleBtn = (a, on) => btn(a).classList.toggle('on', on);
  const press = {
    fire: () => tryAttack(),
    aim: () => toggleBtn('aim', (G.mouseR = !G.mouseR)),
    jump: () => (G.jumpQ = true),
    crouch: () => toggleBtn('crouch', (stick.crouch = !stick.crouch)),
    use: () => {
      keys.KeyE = true; // held, for the hold-to-act objectives
      useInter();
    },
    reload: () => reload(),
    swap: () => P.sw < 0.2 && setW(1 - P.weapon),
    light: () => toggleFlash(),
    map: () => toggleMap(),
    pause: () => pause(),
  };
  ui.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.tb');
    if (!b) return;
    e.preventDefault();
    b.classList.add('down');
    if (b.dataset.a === 'fire') startLook(b, e);
    if (G.state === 'read') closeTape();
    else if (playing()) press[b.dataset.a]();
  });
  const release = (e) => {
    const b = e.target.closest && e.target.closest('.tb');
    if (!b || (e.type === 'pointerout' && b.dataset.a === 'fire')) return;
    b.classList.remove('down');
    if (b.dataset.a === 'use') keys.KeyE = false;
  };
  ui.addEventListener('pointerup', release);
  ui.addEventListener('pointercancel', release);
  ui.addEventListener('pointerout', release);

  // pausing drops aim; keep the button in step
  document.addEventListener('visibilitychange', () => document.hidden && toggleBtn('aim', false));
  $('resume').addEventListener('click', () => toggleBtn('aim', G.mouseR));
}

/** Full screen and landscape where the browser allows it (Android); iPhones ignore both. */
export function enterTouchPlay() {
  if (!TOUCH) return;
  const el = document.documentElement;
  if (!el.requestFullscreen || document.fullscreenElement) return;
  el.requestFullscreen({ navigationUI: 'hide' })
    .then(() => screen.orientation?.lock?.('landscape'))
    .catch(() => {});
}
