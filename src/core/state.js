/**
 * Shared, mutable game state. Systems read and write these fields; nothing else is global.
 * G.state: 'menu' | 'play' | 'paused' | 'read' (tape open) | 'cut' (cutscene) | 'dead' | 'end'
 */
import { V3 } from './util.js';
import { LV } from './episode.js';

export const G = {
  state: 'menu',
  stage: 0, // story stage of the running episode (0 = intro)
  t: 0, // seconds since load
  sc: null, // hooks returned by the running episode's build()
  spawnT: 0,
  holdP: 0, // hold-to-act progress, 0..1
  half: false,
  holding: false,
  lastStat: 0, // "static" level driving the post effects and audio
  recoil: 0,
  shake: 0,
  flashT: 0,
  hbT: 0,
  distT: 30,
  toastT: 0,
  breathT: 3,
  ddA: 0,
  lockOK: true,
  everLocked: false,
  checkpoint: { x: LV.start[0], z: LV.start[1] },
  look: null, // cutscene look target [x, z, height]
  mouseR: false,
  jumpQ: false,
  pad: null,
  objTarget: null, // [x, z] of the current objective, or null
  mapOn: false,
};

export const P = {
  pos: new V3(LV.start[0], 0, LV.start[1]),
  vx: 0,
  vz: 0,
  vy: 0,
  jy: 0,
  yaw: LV.start[2],
  pitch: 0,
  hp: 100,
  mag: 12,
  res: 24,
  weapon: 0,
  stam: 1,
  bob: 0,
  mv: 0,
  cd: 0,
  buf: 0,
  reload: 0,
  swing: -1,
  swung: false,
  sw: 0,
  aim: 0,
  crouch: 0,
  sprinting: false,
  flashOn: true,
  hurtV: 0,
  kills: 0,
  tapes: 0,
  startT: 0,
};
export const FX = { roll: 0, land: 0, kick: 0 };
export const sway = { x: 0, y: 0 };
export const keys = {};
