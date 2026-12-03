/** Menu, settings panel and end-screen text. */
import { fmtTime, progress } from '../core/progress.js';
import { setVolume } from '../audio/audio.js';
import { $, clamp } from '../core/util.js';
import { EP, EPISODES, LV } from '../core/episode.js';
import { FOE } from '../actors/types.js';
import { G } from '../core/state.js';
import { S, saveS } from '../core/settings.js';
import { applyQ } from '../engine/quality.js';
import { cam } from '../engine/renderer.js';
import { mapEl } from './map.js';
// ---------- settings UI (one panel, moved between the menu and pause screens)
const sSens = $('sSens'),
  sFov = $('sFov'),
  sInv = $('sInv'),
  sQ = $('sQ'),
  sVol = $('sVol'),
  sCalm = $('sCalm');
const showVals = () => {
  $('vSens').textContent = S.sens.toFixed(2) + '×';
  $('vFov').textContent = S.fov + '°';
  $('vVol').textContent = Math.round(S.vol * 100) + '%';
};
sSens.value = S.sens;
sFov.value = S.fov;
sInv.checked = S.inv;
sQ.value = S.q;
sVol.value = S.vol;
sCalm.checked = S.calm;
showVals();
sSens.oninput = () => {
  S.sens = clamp(+sSens.value, 0.3, 3);
  showVals();
  saveS();
};
sFov.oninput = () => {
  S.fov = clamp(+sFov.value, 60, 100);
  showVals();
  saveS();
  if (G.state === 'menu') {
    cam.fov = S.fov;
    cam.updateProjectionMatrix();
  }
};
sInv.onchange = () => {
  S.inv = sInv.checked;
  saveS();
};
sCalm.onchange = () => {
  S.calm = sCalm.checked;
  saveS();
};
sVol.oninput = () => {
  S.vol = clamp(+sVol.value, 0, 1);
  showVals();
  saveS();
  setVolume(S.vol);
};
sQ.onchange = () => {
  S.q = sQ.value === 'low' ? 'low' : 'high';
  saveS();
  applyQ();
};

// ---------- menu and end screen text for this episode
document.title = 'Static: Episode ' + EP;
$('eps').innerHTML = Object.keys(EPISODES)
  .map(
    (n) =>
      `<a href="?ep=${n}"${+n === EP ? ' aria-current="page"' : ''}>Episode ${n} · ${EPISODES[n].name}${progress(n).done ? '<span class="done" aria-label="finished">✓</span>' : ''}</a>`,
  )
  .join('');
if (LV.prev) {
  $('mprevT').textContent = LV.prev;
  $('mprev').hidden = false;
}
{
  const pr = progress(EP),
    bits = [];
  if (pr.done) bits.push('Finished' + (pr.best ? ', best time ' + fmtTime(pr.best) : ''));
  if (pr.tapes.length) bits.push(`${pr.tapes.length} of 3 tapes found`);
  $('mprog').textContent = bits.join(' · ');
}
$('mtitle').textContent = `Episode ${EP}: ${LV.name}`;
for (const t0 of LV.blurb) {
  const p = document.createElement('p');
  p.textContent = t0;
  $('mblurb').append(p);
}
$('mgoal').textContent = LV.goal;
for (const k of LV.foes) {
  const d = document.createElement('div'),
    b = document.createElement('b'),
    sp0 = document.createElement('span');
  b.textContent = FOE[k][0];
  sp0.textContent = FOE[k][1];
  d.append(b, sp0);
  $('mfoes').append(d);
}
$('endT').textContent = `End of Episode ${EP}: ${LV.name}`;
$('endL').textContent = LV.end[0];
{
  const nx = EPISODES[EP + 1];
  $('endN').textContent = nx ? `Next: Episode ${EP + 1}, ${nx.name}.` : 'The signal is gone. Thank you for listening.';
  $('again').textContent = nx ? `Play Episode ${EP + 1}` : 'Play again from Episode 1';
}
mapEl.setAttribute('aria-label', 'Map of ' + LV.map[0]);
