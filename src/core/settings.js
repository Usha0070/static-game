/** Player settings, persisted to localStorage (treated as untrusted input). */
import { TOUCH, clamp } from './util.js';
// ---------- settings (localStorage is untrusted input: clamp everything)
export const S = { sens: 1, inv: false, fov: 72, q: 'high', vol: 0.9, calm: false };
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem('static-settings') || '{}') || {};
  Object.assign(S, saved);
} catch {}
// phones start on Low graphics until the player picks otherwise
if (TOUCH && saved.q === undefined) S.q = 'low';
S.sens = clamp(+S.sens || 1, 0.3, 3);
S.fov = clamp(+S.fov || 72, 60, 100);
S.inv = !!S.inv;
S.calm = !!S.calm;
S.vol = clamp(Number.isFinite(+S.vol) ? +S.vol : 0.9, 0, 1);
if (S.q !== 'low') S.q = 'high';
export const saveS = () => {
  try {
    localStorage.setItem('static-settings', JSON.stringify(S));
  } catch {}
};
