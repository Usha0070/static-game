/** Tiny DOM helpers for the HUD and overlays. */
import { $ } from '../core/util.js';
import { G } from '../core/state.js';
export const setText = (el, v) => {
  if (el._v !== v) {
    el._v = v;
    el.textContent = v;
  }
};
export const toast = (s) => {
  $('toast').textContent = s;
  G.toastT = 2.5;
};
export const show = (id) => $(id).classList.add('on'),
  hide = (id) => $(id).classList.remove('on');
