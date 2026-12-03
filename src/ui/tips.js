/** One-time contextual tips. */
import { $, TOUCH } from '../core/util.js';
import { G } from '../core/state.js';
// ---------- tips: each shows once, one at a time
const tipEl = $('tip'),
  tipSeen = new Set(),
  tipQ = [];
let tipT = 0;
export const K = (k, p, t = k) => (G.pad ? p : TOUCH ? t : k);
export function tip(id, title, text) {
  if (tipSeen.has(id)) return;
  tipSeen.add(id);
  tipQ.push([title, text]);
}
export function updTip(dt) {
  if (tipT > 0) {
    tipT -= dt;
    if (tipT < 0.5) tipEl.classList.remove('on');
    return;
  }
  const h = tipQ.shift();
  if (!h) return;
  $('tipT').textContent = h[0];
  $('tipX').textContent = h[1];
  tipEl.classList.add('on');
  tipT = 6.5 + h[1].length * 0.025;
}
