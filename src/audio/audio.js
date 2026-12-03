/** Fully synthesized audio: noise and tone voices, ambience and the sound library. */
import { S } from '../core/settings.js';
import { clamp, rand } from '../core/util.js';
// ---------- audio: everything synthesized
export let AC = null,
  NB,
  master,
  rev,
  staticG,
  humG;
export function initAudio() {
  if (AC) {
    AC.resume();
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch {
    return;
  }
  NB = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
  {
    const d = NB.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  master = AC.createGain();
  master.gain.value = S.vol;
  master.connect(AC.destination);
  const L = (AC.sampleRate * 2.8) | 0,
    ir = AC.createBuffer(2, L, AC.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = ir.getChannelData(c);
    for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 2.6);
  }
  rev = AC.createConvolver();
  rev.buffer = ir;
  const rg = AC.createGain();
  rg.gain.value = 0.45;
  rev.connect(rg);
  rg.connect(master);
  const loop = (type, f, qv, gv) => {
    const s = AC.createBufferSource();
    s.buffer = NB;
    s.loop = true;
    const fl = AC.createBiquadFilter();
    fl.type = type;
    fl.frequency.value = f;
    fl.Q.value = qv;
    const gn = AC.createGain();
    gn.gain.value = gv;
    s.connect(fl);
    fl.connect(gn);
    gn.connect(master);
    s.start();
    return [fl, gn];
  };
  const [wf] = loop('lowpass', 350, 0.7, 0.16),
    lfo = AC.createOscillator(),
    lg = AC.createGain();
  lfo.frequency.value = 0.08;
  lg.gain.value = 200;
  lfo.connect(lg);
  lg.connect(wf.frequency);
  lfo.start();
  staticG = loop('bandpass', 2300, 0.5, 0)[1];
  const o = AC.createOscillator(),
    of = AC.createBiquadFilter();
  o.type = 'sawtooth';
  o.frequency.value = 46;
  of.frequency.value = 150;
  humG = AC.createGain();
  humG.gain.value = 0;
  o.connect(of);
  of.connect(humG);
  humG.connect(master);
  o.start();
}
function outp(n, pan, send) {
  const p = AC.createStereoPanner();
  p.pan.value = clamp(pan || 0, -1, 1);
  n.connect(p);
  p.connect(master);
  if (send) {
    const s = AC.createGain();
    s.gain.value = send;
    p.connect(s);
    s.connect(rev);
  }
}
export function nz({ d = 0.2, f = 1000, type = 'lowpass', q: qv = 1, v = 0.4, pan = 0, send = 0, at = 0 }) {
  if (!AC) return;
  const t0 = AC.currentTime + at,
    s = AC.createBufferSource();
  s.buffer = NB;
  const fl = AC.createBiquadFilter();
  fl.type = type;
  fl.frequency.value = f;
  fl.Q.value = qv;
  const g = AC.createGain();
  g.gain.setValueAtTime(Math.max(v, 0.0002), t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  s.connect(fl);
  fl.connect(g);
  outp(g, pan, send);
  s.start(t0, Math.random() * 1.5);
  s.stop(t0 + d + 0.05);
}
export function tn({ f0 = 200, f1 = 100, d = 0.3, type = 'sine', v = 0.3, pan = 0, send = 0, at = 0, lp = 0 }) {
  if (!AC) return;
  const t0 = AC.currentTime + at,
    o = AC.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(f1, t0 + d);
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(Math.max(v, 0.0002), t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + d);
  let n = o;
  if (lp) {
    const fl = AC.createBiquadFilter();
    fl.frequency.value = lp;
    o.connect(fl);
    n = fl;
  }
  n.connect(g);
  outp(g, pan, send);
  o.start(t0);
  o.stop(t0 + d + 0.05);
}
export const sGun = () => {
  nz({ d: 0.4, f: 2600, v: 0.9, send: 0.7 });
  tn({ f0: 150, f1: 38, d: 0.3, type: 'triangle', v: 0.8 });
};
export const sClick = () => nz({ d: 0.03, f: 5000, type: 'highpass', v: 0.25 });
export const sReload = () => {
  nz({ d: 0.04, f: 3000, type: 'bandpass', q: 3, v: 0.3, at: 0.15 });
  nz({ d: 0.05, f: 2200, type: 'bandpass', q: 3, v: 0.35, at: 1.05 });
};
export const sSwing = () => nz({ d: 0.28, f: 800, type: 'bandpass', q: 1.5, v: 0.35 });
export const sThud = () => {
  tn({ f0: 110, f1: 45, d: 0.18, type: 'square', v: 0.25, lp: 400 });
  nz({ d: 0.12, f: 500, v: 0.4 });
};
export const sStep = (k = 1) => nz({ d: 0.1, f: rand(600, 1000), type: 'bandpass', q: 1.2, v: 0.16 * k });
export const sHurt = () => {
  tn({ f0: 220, f1: 90, d: 0.35, type: 'sawtooth', v: 0.2, lp: 900 });
  nz({ d: 0.2, f: 900, v: 0.4 });
};
export const sHeart = () => {
  tn({ f0: 62, f1: 40, d: 0.16, v: 0.6 });
  tn({ f0: 58, f1: 38, d: 0.16, v: 0.45, at: 0.22 });
};
export const sPick = () => tn({ f0: 620, f1: 930, d: 0.18, v: 0.12 });
export const sScreech = (pan, v) => {
  tn({ f0: 300, f1: 1500, d: 0.45, type: 'sawtooth', v: 0.22 * v, pan, send: 0.9, lp: 3000 });
  tn({ f0: 1400, f1: 260, d: 0.6, type: 'sawtooth', v: 0.18 * v, pan, send: 0.9, at: 0.35, lp: 2500 });
};
export const sGroan = (pan, v) =>
  tn({ f0: rand(80, 110), f1: rand(55, 70), d: 1.1, type: 'sawtooth', v: 0.25 * v, pan, send: 0.5, lp: 420 });
export const sClicks = (pan, v) => {
  for (let k = 0; k < 4; k++)
    nz({ d: 0.025, f: 2800, type: 'bandpass', q: 5, v: 0.5 * v, pan, at: k * rand(0.04, 0.09) });
};
export const sDie = (pan) => tn({ f0: 500, f1: 60, d: 0.9, type: 'sawtooth', v: 0.2, pan, send: 0.6, lp: 1200 });
export const sCrackle = () => {
  for (let k = 0; k < 6; k++)
    nz({ d: rand(0.02, 0.08), f: rand(1500, 4000), type: 'bandpass', q: 2, v: 0.25, at: k * rand(0.03, 0.12) });
};
export const sThunk = () => tn({ f0: 80, f1: 30, d: 0.6, type: 'square', v: 0.3, lp: 300, send: 0.4 });
export const sGen = () => tn({ f0: 20, f1: 46, d: 1.8, type: 'sawtooth', v: 0.3, lp: 200 });
export const sCut = () => tn({ f0: 900, f1: 40, d: 2.5, type: 'sawtooth', v: 0.3, send: 1, lp: 2000 });
export const sDistant = () =>
  tn({
    f0: rand(500, 700),
    f1: rand(200, 300),
    d: 1.6,
    type: 'sawtooth',
    v: 0.05,
    pan: rand(-1, 1),
    send: 1,
    lp: 1500,
  });
export const sTink = () => tn({ f0: 3200, f1: 2600, d: 0.08, type: 'triangle', v: 0.05, at: 0.45 });
export const sHiss = (pan, v) => nz({ d: 0.7, f: 3500, type: 'highpass', v: 0.2 * v, pan, send: 0.3 });
export const sWhisper = (pan, v) =>
  tn({ f0: rand(700, 900), f1: rand(250, 350), d: 0.9, type: 'triangle', v: 0.07 * v, pan, send: 0.8, lp: 1800 });
export const sBell = (at = 0) => {
  for (const [f, v] of [
    [147, 0.45],
    [294, 0.3],
    [352, 0.14],
    [440, 0.1],
    [587, 0.08],
  ])
    tn({ f0: f, f1: f * 0.99, d: 5, v, send: 1, at });
};
export const sCrack = () => nz({ d: 0.12, f: rand(1800, 3000), type: 'bandpass', q: 4, v: 0.35 });
export const sSplash = () => {
  nz({ d: 0.8, f: 900, v: 0.6, send: 0.5 });
  tn({ f0: 120, f1: 40, d: 0.5, v: 0.5 });
};
export const sXmit = () => {
  tn({ f0: 40, f1: 900, d: 2.5, type: 'sawtooth', v: 0.25, send: 1, lp: 2000 });
  sCrackle();
};
export const setVolume = (v) => {
  if (master) master.gain.setTargetAtTime(v, AC.currentTime, 0.05);
};
