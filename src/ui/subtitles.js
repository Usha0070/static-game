/** Subtitle queue: dialogue lines, waits and story cues. */
import { $ } from '../core/util.js';
import { sCrackle } from '../audio/audio.js';
// ---------- subtitles
const subQ = [],
  subEl = $('sub'),
  subB = document.createElement('b'),
  subS = document.createElement('span');
subEl.append(subB, subS);
let subCur = null,
  subT = 0,
  subN = 0;
export const line = (who, text, dur) => subQ.push({ who, text, dur: dur || Math.max(2.6, text.length * 0.065) });
export const wait = (d) => line('', '', d),
  cue = (fn) => subQ.push({ fn });
function showSub(s) {
  subEl.className = s.who === 'Radio' ? 'radio' : s.who === 'Mara' ? 'mara' : s.who ? 'voice' : '';
  subB.textContent = s.who;
  subB.style.display = s.who ? '' : 'none';
  subS.textContent = '';
}
export function updSubs(dt) {
  if (subCur) {
    subT -= dt;
    subN += dt * 45;
    subS.textContent = subCur.text.slice(0, subN | 0);
    if (subT > 0) return;
    subCur = null;
    subB.textContent = subS.textContent = '';
  }
  while (subQ.length) {
    const s = subQ.shift();
    if (s.fn) {
      s.fn();
      continue;
    }
    subCur = s;
    subT = s.dur;
    subN = 0;
    showSub(s);
    if (s.who === 'Radio') sCrackle();
    break;
  }
}
export function flashSub(who, text) {
  if (subCur || subQ.length) return;
  subCur = { who, text, dur: 2.8 };
  subT = 2.8;
  subN = 0;
  showSub(subCur);
}
