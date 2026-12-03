/** Episode 5: scenery, characters and story. build() returns the hooks the engine calls. */
import * as THREE from 'three';
import { $, PI, V3, clamp, m4, rand } from '../core/util.js';
import { DARK, METAL, SNOW, WOOD, box, mat } from '../world/props.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { addBox, circ, solids } from '../world/colliders.js';
import { addSmoke, lowHide } from '../world/weather.js';
import { burst } from '../engine/particles.js';
import { cam, scene } from '../engine/renderer.js';
import { canvasTex, glowSpr, glowTex } from '../engine/textures.js';
import { clearEnemies, cutscene, finish, setStage } from '../story/flow.js';
import { cue, line, wait } from '../ui/subtitles.js';
import { inter } from '../story/interact.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { moonDisc, moonHalo } from '../world/sky.js';
import { mx, my } from '../ui/map.js';
import { nz, sCrackle, sThunk, tn } from '../audio/audio.js';
import { spawn } from '../actors/enemies.js';
import { tip } from '../ui/tips.js';
import { toast } from '../ui/dom.js';
export default function build() {
  const HC = [3, -6],
    TRK = -120,
    SID = -126,
    SBX = [-8, -109],
    SRR = 14,
    TX5 = [
      [-52, -40],
      [46, -62],
      [-40, -92],
    ],
    SR = [
      [-46, -34],
      [40, -68],
      [-46, -86],
    ];
  let found = 0,
    sigS = 0,
    beepT = 0,
    train = -1,
    rumT = 0,
    horned = false;
  moonDisc.material.color.setRGB(2.2, 0.75, 0.5);
  moonHalo.material.color.set(0xa03a22);
  // the crashed helicopter: rolled on its skids, rotor snapped, searchlight still burning into the trees
  const hc = new THREE.Group();
  hc.position.set(HC[0], H(...HC), HC[1]);
  hc.rotation.set(0, 0.5, 0.18);
  scene.add(hc);
  {
    const HB = mat(0xb8b4ac, { roughness: 0.5, metalness: 0.3 }),
      RED = mat(0x8e1b14, { roughness: 0.5 });
    box(2.2, 1.9, 5.2, HB, 0, 1.15, 0, hc);
    box(2.25, 0.35, 5.25, RED, 0, 0.75, 0, hc);
    box(2, 1, 1.4, mat(0x0d1014, { roughness: 0.1, metalness: 0.6 }), 0, 1.45, -2.55, hc);
    box(0.35, 0.35, 5, HB, 0, 1.5, 4.9, hc).rotation.x = 0.12;
    box(0.08, 1.2, 0.9, RED, 0, 2, 7.2, hc);
    box(0.25, 0.05, 8, DARK, 0, 2.2, 0, hc).rotation.y = 0.4;
    box(0.25, 0.05, 4, DARK, 1.2, 1.4, -0.6, hc).rotation.set(0.5, -1.1, 0.3);
    for (const sx of [-1, 1]) box(0.12, 0.12, 4.6, METAL, sx * 1, 0.1, 0, hc);
    box(0.5, 0.3, 0.05, new THREE.MeshBasicMaterial({ color: new THREE.Color(0.2, 2.5, 0.8) }), 0.3, 1.25, -1.85, hc);
  }
  const hcL = new THREE.SpotLight(0xf0f4ff, 50, 45, 0.32, 0.5, 1.3);
  hcL.position.set(0, 0.6, -3);
  hcL.target.position.set(-1, -0.5, -16);
  hc.add(hcL, hcL.target);
  {
    const s0 = glowSpr(new THREE.Color(5, 5, 4.6), 2.5);
    s0.position.set(0, 0.6, -3.1);
    hc.add(s0);
  }
  hc.updateMatrixWorld(true);
  const hp = (v) => hc.localToWorld(new V3(...v));
  {
    const e = hp([0, 2.2, 1]);
    addSmoke(e.x, e.y, e.z, 0x2a2a2e, 1.2);
  }
  for (const z of [-1.6, 1.6]) {
    const p = hp([0, 0, z]);
    circ.push({ x: p.x, z: p.z, r: 1.4 });
  }
  {
    const p = hp([0, 0, 4.8]);
    circ.push({ x: p.x, z: p.z, r: 0.5 });
  }
  const door = hp([2.6, 0, 0]);
  // railway: ballast strips, merged rails that follow the ground, instanced sleepers
  const RAIL = mat(0x6a6e74, { metalness: 0.9, roughness: 0.25 }),
    SLP = mat(0x2a2220, { roughness: 1 }),
    rails = [],
    slp = [];
  function track(z, x0, x1) {
    const bg = new THREE.PlaneGeometry(x1 - x0, 3.6, Math.round((x1 - x0) / 3), 1).rotateX(-PI / 2),
      bp = bg.attributes.position;
    for (let i = 0; i < bp.count; i++) {
      const x = bp.getX(i) + (x0 + x1) / 2,
        zz = bp.getZ(i) + z;
      bp.setX(i, x);
      bp.setZ(i, zz);
      bp.setY(i, H(x, zz) + 0.04);
    }
    bg.computeVertexNormals();
    const b = new THREE.Mesh(bg, mat(0x34302e, { roughness: 1, polygonOffset: true, polygonOffsetFactor: -1 }));
    b.receiveShadow = true;
    scene.add(b);
    for (let x = x0; x < x1; x += 6)
      for (const o of [-0.72, 0.72]) {
        const a = new V3(x, H(x, z + o) + 0.2, z + o),
          c = new V3(x + 6, H(x + 6, z + o) + 0.2, z + o),
          g0 = new THREE.BoxGeometry(6.02, 0.14, 0.08);
        g0.applyMatrix4(new THREE.Matrix4().makeRotationZ(Math.atan2(c.y - a.y, 6)));
        g0.translate((a.x + c.x) / 2, (a.y + c.y) / 2, z + o);
        rails.push(g0);
      }
    for (let x = x0; x <= x1; x += 1) slp.push([x, z]);
  }
  track(TRK, -212, 212);
  track(SID, -70, 40);
  {
    const r = new THREE.Mesh(mergeGeometries(rails), RAIL);
    r.receiveShadow = true;
    scene.add(r);
    const sm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.25, 0.14, 2.4), SLP, slp.length);
    slp.forEach(([x, z], i) => {
      m4.makeTranslation(x, H(x, z) + 0.08, z);
      sm.setMatrixAt(i, m4);
    });
    sm.receiveShadow = true;
    sm.computeBoundingSphere();
    scene.add(sm);
  }
  // the yard: boxcars on the siding, water tower, sodium lamps with light pools (cut on Low)
  for (const [x, c] of [
    [-30, 0x5a2a1c],
    [-17, 0x3a3f44],
  ]) {
    const y = H(x, SID);
    box(11, 3, 3, mat(c, { roughness: 0.8 }), x, y + 2.1, SID);
    box(10, 0.5, 2.4, DARK, x, y + 0.45, SID);
    box(3, 2.4, 0.06, DARK, x + 1, y + 1.95, SID + 1.52);
    addBox(x, SID, 11.2, 3.2);
  }
  {
    const WT = [24, -104],
      y = H(...WT);
    for (const [a, b] of [
      [-1.6, -1.6],
      [1.6, -1.6],
      [1.6, 1.6],
      [-1.6, 1.6],
    ]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 6, 6), METAL);
      l.position.set(WT[0] + a, y + 3, WT[1] + b);
      l.castShadow = true;
      scene.add(l);
    }
    const tk = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.4, 3.2, 16), mat(0x4a3a30));
    tk.position.set(WT[0], y + 7.6, WT[1]);
    tk.castShadow = true;
    scene.add(tk);
    const rf = new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.4, 16), SNOW);
    rf.position.set(WT[0], y + 9.9, WT[1]);
    rf.castShadow = true;
    scene.add(rf);
    circ.push({ x: WT[0], z: WT[1], r: 2.1 });
  }
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xff8a30,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.4,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  lowHide.push(poolMat);
  for (const x of [-20, 8, 30]) {
    const z = -113.5,
      y = H(x, z),
      p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 6), METAL);
    p.position.set(x, y + 2.6, z);
    p.castShadow = true;
    scene.add(p);
    box(0.5, 0.15, 0.3, METAL, x, y + 5.2, z);
    const s0 = glowSpr(new THREE.Color(4, 1.6, 0.4), 1.6);
    s0.position.set(x, y + 5.05, z);
    scene.add(s0);
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(7, 7).rotateX(-PI / 2), poolMat);
    pl.position.set(x, H(x, z) + 0.07, z);
    scene.add(pl);
    circ.push({ x, z, r: 0.2 });
  }
  // signal box: brick lower floor, lit cabin above, the radio desk out front
  const SY = H(...SBX),
    [sx, sz] = SBX;
  box(4, 3, 4, mat(0x4a2a22, { roughness: 0.95 }), sx, SY + 1.5, sz);
  box(5, 2.4, 4.6, WOOD, sx, SY + 4.2, sz);
  addBox(sx, sz, 4.6, 4.6);
  solids.push(box(5.6, 0.3, 5.2, SNOW, sx, SY + 5.55, sz));
  const cab = new THREE.MeshStandardMaterial({ color: 0x1a1410, emissive: 0xffa55a, emissiveIntensity: 2.5 });
  for (const o of [-2.32, 2.32]) {
    box(4.4, 0.9, 0.06, cab, sx, SY + 4.4, sz + o);
    box(0.06, 0.9, 4, cab, sx + o * 1.08, SY + 4.4, sz);
  }
  box(1.6, 0.9, 0.7, WOOD, sx, SY + 0.45, sz + 2.9);
  box(0.8, 0.45, 0.4, METAL, sx, SY + 1.12, sz + 2.9);
  const dLed = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 4, 0.8) });
  box(0.08, 0.08, 0.04, dLed, sx + 0.25, SY + 1.2, sz + 3.11);
  circ.push({ x: sx, z: sz + 2.9, r: 0.8 });
  const deskL = new THREE.PointLight(0xffa860, 8, 14, 2);
  deskL.position.set(sx, SY + 2.8, sz + 3.2);
  scene.add(deskL);
  // semaphore signal by the main line: red until the train is cleared through
  const SEM = [-1, -115.6],
    SMY = H(...SEM);
  {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 6, 6), METAL);
    p.position.set(SEM[0], SMY + 3, SEM[1]);
    p.castShadow = true;
    scene.add(p);
    box(1.6, 0.22, 0.06, mat(0x8e1b14), SEM[0] + 0.8, SMY + 5.4, SEM[1]).rotation.z = -0.1;
    circ.push({ x: SEM[0], z: SEM[1], r: 0.2 });
  }
  const semL = glowSpr(new THREE.Color(5, 0.4, 0.25), 1.4);
  semL.position.set(SEM[0], SMY + 5.1, SEM[1] + 0.1);
  scene.add(semL);
  // transmitters in the woods: crate, set, mast; a blinking tip and radio rings pulsing out of it (rings cut on Low)
  const ringTex = canvasTex(128, (x, s0) => {
    x.strokeStyle = '#fff';
    x.lineWidth = 5;
    x.beginPath();
    x.arc(s0 / 2, s0 / 2, s0 / 2 - 6, 0, 7);
    x.stroke();
  });
  const TXS = TX5.map(([x, z], i) => {
    const y = H(x, z),
      gr = new THREE.Group();
    gr.position.set(x, y, z);
    gr.rotation.y = i * 1.7;
    scene.add(gr);
    box(0.9, 0.6, 0.7, WOOD, 0, 0.3, 0, gr);
    box(0.7, 0.4, 0.45, METAL, 0, 0.8, 0, gr);
    const led = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2) });
    box(0.08, 0.08, 0.04, led, 0.2, 0.9, 0.24, gr);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 4, 5), METAL);
    ant.position.set(-0.2, 2.6, 0);
    gr.add(ant);
    const tipS = glowSpr(new THREE.Color(5, 0.5, 0.3), 0.8);
    tipS.material.fog = false;
    tipS.position.set(-0.2, 4.6, 0);
    gr.add(tipS);
    const rings = [0, 0.5].map((p) => {
      const r = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: ringTex,
          color: 0xff6050,
          transparent: true,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        }),
      );
      r.position.set(-0.2, 4.6, 0);
      r.userData.p = p;
      gr.add(r);
      lowHide.push(r);
      return r;
    });
    circ.push({ x, z, r: 0.6 });
    return { x, z, on: true, led, tipS, rings, gr };
  });
  // the train: a locomotive and three boxcars, hidden far down the line until the ending
  const CARS = [
    [13, 0x1d2622],
    [11, 0x5a2a1c],
    [11, 0x3a3f44],
    [11, 0x5a2a1c],
  ].map(([len, c], i) => {
    const g0 = new THREE.Group();
    g0.visible = false;
    scene.add(g0);
    box(len, 3.2, 2.9, mat(c, { roughness: 0.7, metalness: 0.2 }), 0, 2.3, 0, g0);
    box(len - 1.4, 0.6, 2.2, DARK, 0, 0.5, 0, g0);
    if (!i) {
      box(3, 1, 2.95, mat(c), -len / 2 + 3, 4.3, 0, g0);
    }
    return { g: g0, len };
  });
  {
    const f = -CARS[0].len / 2 - 0.05,
      hm = new THREE.Mesh(
        new THREE.CircleGeometry(0.3, 14),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 5.6, 4.6) }),
      );
    hm.position.set(f, 3.3, 0);
    hm.rotation.y = -PI / 2;
    CARS[0].g.add(hm);
  }
  const tHead = glowSpr(new THREE.Color(6, 5.5, 4.5), 9);
  tHead.material.fog = false;
  tHead.position.set(-CARS[0].len / 2 - 0.4, 3.3, 0);
  CARS[0].g.add(tHead);
  const tSpot = new THREE.SpotLight(0xfff0d0, 0, 110, 0.3, 0.5, 1.1);
  tSpot.position.set(-CARS[0].len / 2 - 0.3, 3.3, 0);
  tSpot.target.position.set(-60, 0, 0);
  CARS[0].g.add(tSpot, tSpot.target);
  const horn = () => {
    for (const f of [311, 370]) tn({ f0: f, f1: f * 0.98, d: 2.2, type: 'sawtooth', v: 0.12, lp: 1400, send: 0.8 });
  };
  // HUD signal meter: the only guide to the transmitters
  const sig = document.createElement('div');
  sig.setAttribute('role', 'img');
  sig.setAttribute('aria-label', 'Radio signal strength');
  sig.style.cssText =
    'position:absolute;left:24px;bottom:112px;width:220px;font:500 12px Oswald,sans-serif;letter-spacing:.2em;color:var(--radio);display:none';
  sig.innerHTML =
    'SIGNAL<div style="margin-top:6px;height:6px;background:rgba(232,228,218,.15)"><div style="height:100%;width:0;background:var(--radio);box-shadow:0 0 8px var(--radio)"></div></div>';
  $('hud').append(sig);
  const sigBar = sig.lastChild.firstChild;
  inter.push({ x: door.x, z: door.z, label: "Take the pilot's radio", on: () => G.stage === 1, use: takeRadio });
  for (const T of TXS)
    inter.push({
      x: T.x,
      z: T.z,
      label: 'Switch off the transmitter',
      on: () => G.stage === 2 && T.on,
      use: () => off(T),
    });
  inter.push({ x: sx, z: sz + 4.1, hold: true, on: () => G.stage === 3 });
  function takeRadio() {
    sCrackle();
    setStage(2);
    sig.style.display = 'block';
    tip(
      'signal',
      'No marker: follow the static',
      'Watch the SIGNAL bar and listen to the beeps: both rise as you get closer to a transmitter. The map (M) shows where to search.',
    );
    wait(0.6);
    line('Radio', '(No voice. Just a steady carrier tone, as if someone is holding the key down.)', 4);
    line('Pilot', "...Mara? It's Reyes. You were out cold, so I walked to the old rail yard to find a phone.");
    line('Pilot', "Something's transmitting out here. Three sources in the woods, all on our frequency.");
    line('Pilot', 'Your radio can find them. Follow the static and switch them off.');
  }
  function off(T) {
    T.on = false;
    found++;
    T.led.color.setRGB(0.05, 0.05, 0.05);
    T.tipS.visible = false;
    for (const r of T.rings) T.gr.remove(r);
    sThunk();
    tn({ f0: 700, f1: 60, d: 0.8, type: 'sawtooth', v: 0.2, lp: 1500 });
    if (found < 3) {
      $('obj').textContent =
        `Find and switch off the three transmitters (${found} of 3). Follow the signal bar; the map shows where to search.`;
      toast(`Transmitter ${found} of 3 off`);
      line('Pilot', found === 1 ? "That's one. The carrier's weaker already." : 'Two down. One left, Mara.');
    } else {
      sig.style.display = 'none';
      setStage(3);
      wait(1);
      line('Pilot', "That's all three... but it's still coming in. It's the radio here in the signal box.");
      line('Pilot', "Mara, it's asking for you by name.");
    }
  }
  function answered() {
    clearEnemies();
    semL.material.color.setRGB(0.4, 5, 1);
    cutscene([sx + 40, TRK, 3]);
    wait(1);
    line('Radio', "Hello? This is Harrow Ridge relay. My power just went out. It's 3:17.");
    line('Mara', "...It's me. Four days ago.", 3);
    line('Radio', 'Every radio in the valley is playing my voice. Who is this?');
    line('Mara', "Someone who's been where you're going. Listen. Restore the power. Go to the tower if you have to.");
    line('Mara', "But when you find the footprints, don't follow them. Wait for the flares.");
    line('Radio', '...How do you know about the footprints?');
    line('Mara', 'Because I followed them. Every time but once.', 3.4);
    cue(() => {
      train = 0;
      for (const c of CARS) c.g.visible = true;
      tSpot.intensity = 140;
      horn();
    });
    line('', 'Down the valley, a headlight. The first train through Harrow in years.', 4.2);
    line('Pilot', "Mara! Get clear of the tracks. That's our ride.");
    wait(4);
    line('Radio', '(The line goes quiet. Not static. Just quiet.)', 4);
    cue(finish);
  }
  return {
    intro() {
      wait(4.5);
      line('', "The helicopter came down hard in the valley. The pilot's seat is empty.", 4);
      line('Mara', 'Reyes? ...Where did you go?');
      line('Mara', '3:17. The same minute it all started.');
      line('Mara', 'His handheld radio is still in the cockpit.');
      cue(() => setStage(1));
    },
    onStage(s0) {
      if (s0 === 2) for (let k = 0; k < 3; k++) spawn('skitter', -30 + k * 1.5, -30 - k);
    },
    tick(dt) {
      if (G.stage !== 2) return;
      let s0 = 0;
      for (const T of TXS) if (T.on) s0 = Math.max(s0, clamp(1 - Math.hypot(P.pos.x - T.x, P.pos.z - T.z) / 70, 0, 1));
      sigS = s0;
      sigBar.style.width = s0 * 100 + '%';
      if ((beepT -= dt) < 0) {
        beepT = 0.12 + 1.1 * (1 - s0);
        if (s0 > 0) tn({ f0: 1500, f1: 1500, d: 0.04, type: 'square', v: 0.03 + 0.07 * s0, lp: 3000 });
      }
    },
    stat: () => (G.stage === 2 ? sigS * sigS * 0.6 : 0),
    fx(dt) {
      for (const T of TXS)
        if (T.on) {
          T.tipS.material.opacity = G.t % 1.2 < 0.6 ? 1 : 0.2;
          for (const r of T.rings) {
            const u = r.userData;
            u.p = (u.p + dt * 0.45) % 1;
            r.scale.setScalar(0.5 + u.p * 8);
            r.material.opacity = (1 - u.p) * 0.55;
          }
        }
      if (G.t % 3 < 0.05 && Math.random() < 0.5) {
        const e = hp([0, 2.2, 0]);
        burst(e, 3, [6, 3, 1], 1.6, 0.5, 9.8, null, 0.03);
      }
      if (train >= 0) {
        train += dt;
        const xf = 170 - 16 * train;
        let x = xf;
        for (const c of CARS) {
          const cx = x + c.len / 2;
          c.g.position.set(cx, H(cx, TRK) + 0.05, TRK);
          c.g.rotation.z = Math.atan2(H(cx + 3, TRK) - H(cx - 3, TRK), 6);
          x += c.len + 1.2;
          if (Math.abs(cx - cam.position.x) < 45 && Math.random() < dt * 10)
            burst(
              new V3(cx + rand(-c.len / 2, c.len / 2), H(cx, TRK) + 0.3, TRK + (Math.random() < 0.5 ? -1.2 : 1.2)),
              2,
              [6, 3, 1],
              1.4,
              0.4,
              9.8,
              null,
              0.03,
            );
        }
        if (G.state === 'cut') G.look = [Math.max(xf, -60), TRK, 3];
        const dd = Math.abs(xf + 25 - cam.position.x);
        if ((rumT -= dt) < 0) {
          rumT = 0.1;
          nz({ d: 0.14, f: 90, v: 0.04 + 0.4 * clamp(1 - dd / 120, 0, 1) });
        }
        if (!horned && xf < 60) {
          horned = true;
          horn();
        }
      }
    },
    hold: {
      verb: 'answer the call',
      half: ['Radio', "(A woman's voice, faint under the static.) Hello? Is somebody on this channel?"],
      done: answered,
    },
    mapUnder(x) {
      x.strokeStyle = '#3a3430';
      x.lineWidth = 2;
      for (const [z, a, b] of [
        [TRK, -105, 85],
        [SID, -70, 40],
      ]) {
        for (const o of [-0.8, 0.8]) {
          x.beginPath();
          x.moveTo(mx(a), my(z + o));
          x.lineTo(mx(b), my(z + o));
          x.stroke();
        }
        x.lineWidth = 1;
        for (let k = a; k <= b; k += 2) {
          x.beginPath();
          x.moveTo(mx(k), my(z - 1.5));
          x.lineTo(mx(k), my(z + 1.5));
          x.stroke();
        }
        x.lineWidth = 2;
      }
    },
    map(x) {
      x.fillStyle = '#2a2420';
      x.fillRect(mx(sx - 2.3), my(sz - 2.3), 18, 18);
      for (const bx of [-30, -17]) x.fillRect(mx(bx - 5.5), my(SID - 1.5), 44, 12);
      x.strokeStyle = '#2a2420';
      x.lineWidth = 2.5;
      x.beginPath();
      x.arc(mx(24), my(-104), 9, 0, 7);
      x.stroke();
      x.save();
      x.translate(mx(HC[0]), my(HC[1]));
      x.rotate(-0.5);
      x.fillRect(-4, -11, 8, 22);
      x.fillRect(-14, -2, 28, 4);
      x.restore();
      x.fillStyle = '#2a241e';
      x.font = '15px "Special Elite", monospace';
      x.textAlign = 'center';
      x.fillText('SIGNAL BOX', mx(sx - 13), my(sz + 1));
      x.fillText('WATER TOWER', mx(24), my(-109));
      x.fillText('HELICOPTER', mx(HC[0]), my(HC[1] + 9));
      x.fillText('BOXCARS', mx(-23), my(SID - 4));
      x.textAlign = 'right';
      x.fillText('HARROW VALLEY LINE', mx(82), my(TRK - 3));
      x.setLineDash([6, 5]);
      x.strokeStyle = '#b0301f';
      x.lineWidth = 2;
      x.beginPath();
      x.arc(33, 913, 7, 0, 7);
      x.stroke();
      x.setLineDash([]);
      x.textAlign = 'left';
      x.fillText('search area', 48, 918);
    },
    mapDyn(x) {
      x.lineWidth = 2.5;
      x.font = 'bold 15px Oswald, sans-serif';
      x.textAlign = 'center';
      TXS.forEach((T, i) => {
        if (T.on) {
          x.setLineDash([8, 6]);
          x.strokeStyle = '#b0301f';
          x.beginPath();
          x.arc(mx(SR[i][0]), my(SR[i][1]), SRR * 4, 0, 7);
          x.stroke();
          x.setLineDash([]);
          x.fillStyle = '#b0301f';
          x.fillText('?', mx(SR[i][0]), my(SR[i][1]) + 5);
        } else {
          x.fillStyle = '#2a2420';
          x.fillRect(mx(T.x) - 4, my(T.z) - 4, 8, 8);
          x.fillText('OFF', mx(T.x), my(T.z) - 9);
        }
      });
    },
  };
}
