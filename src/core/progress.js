/** Saved progress: finished episodes, best times and the tapes found, kept in localStorage. */
import { EP_COUNT } from './episode.js';

const KEY = 'static-progress';

/** Rebuilds progress from whatever was stored, keeping only well-formed entries (localStorage is untrusted). */
export function cleanProgress(raw) {
  const out = { eps: {} };
  const eps = raw && typeof raw === 'object' && raw.eps && typeof raw.eps === 'object' ? raw.eps : {};
  for (let n = 1; n <= EP_COUNT; n++) {
    const e = eps[n];
    if (!e || typeof e !== 'object') continue;
    const best = Number.isFinite(e.best) && e.best > 0 ? Math.round(e.best) : null;
    const tapes = Array.isArray(e.tapes)
      ? [...new Set(e.tapes.filter((i) => Number.isInteger(i) && i >= 0 && i < 3))]
      : [];
    out.eps[n] = { done: !!e.done, best, tapes };
  }
  return out;
}

let data;
try {
  data = cleanProgress(JSON.parse(localStorage.getItem(KEY) || '{}'));
} catch {
  data = cleanProgress({});
}
const save = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
};
const entry = (n) => (data.eps[n] ||= { done: false, best: null, tapes: [] });

export const progress = (n) => data.eps[n] || { done: false, best: null, tapes: [] };

/** Remembers a tape as soon as it is played, so it counts even if the episode is never finished. */
export function recordTape(n, id) {
  const e = entry(n);
  if (!e.tapes.includes(id)) (e.tapes.push(id), save());
}

/** Marks an episode finished. Returns true when `seconds` is a new best time. */
export function recordFinish(n, seconds) {
  const e = entry(n),
    isBest = e.best === null || seconds < e.best;
  e.done = true;
  if (isBest) e.best = seconds;
  save();
  return isBest;
}

export const fmtTime = (s) => `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`;
