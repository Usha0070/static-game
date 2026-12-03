/** Episode 4: scenery, characters and story. build() returns the hooks the engine calls. */
import * as THREE from 'three';
import { $, PI, UP, V3, clamp, m4, q, rand } from '../core/util.js';
import { AC, NB, master, nz, sCrackle, sCut, sHiss } from '../audio/audio.js';
import { DARK, METAL, SNOW, WOOD, box, lattice, mat, truck } from '../world/props.js';
import { FOG, cam, scene } from '../engine/renderer.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { LV } from '../core/episode.js';
import { SN, addSmoke, lowHide, sp } from '../world/weather.js';
import { addBox, circ, collide, solids } from '../world/colliders.js';
import { burst } from '../engine/particles.js';
import { canvasTex, glowSpr } from '../engine/textures.js';
import { clearEnemies, cutscene, finish, setStage } from '../story/flow.js';
import { cue, line, wait } from '../ui/subtitles.js';
import { fpGeo, fpMat } from '../world/decals.js';
import { inter } from '../story/interact.js';
import { lowFx } from '../engine/quality.js';
import { mx, my } from '../ui/map.js';
import { ridge, sky } from '../world/sky.js';
import { spawn } from '../actors/enemies.js';
import { tip } from '../ui/tips.js';
import { toast } from '../ui/dom.js';
export default function build() {
  const WS = [9, -85],
    PAD = [20, -80],
    TW = [-32, -154],
    TR = [-28, -149.5],
    CN = [-61, -163],
    WD = new V3(1, 0, 0.35).normalize();
  let gustT = 14,
    g = 0,
    storm = 1,
    clear = 0,
    towerOn = true,
    lit = 0,
    placed = false,
    warned = false,
    heli = -1,
    rotT = 0,
    windN = null,
    windF = null;
  ridge.visible = false;
  truck(-3, 3, 0.15, 0.05, false);
  for (const [x, z, s0] of [
    [-6, -1, 1.2],
    [5, 6, 1.4],
    [7, -13, 1],
  ]) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), SNOW);
    p.scale.set(s0 * 1.6, s0 * 0.5, s0);
    p.position.set(x, H(x, z), z);
    p.receiveShadow = true;
    scene.add(p);
  }
  // weather station: hut, radio on the front wall, anemometer, chimney
  const WY = H(...WS);
  solids.push(box(6, 3, 4.4, mat(0x4e4034), WS[0], WY + 1.4, WS[1]));
  addBox(WS[0], WS[1], 6.4, 4.8);
  box(6.6, 0.3, 5, SNOW, WS[0], WY + 3, WS[1]);
  box(
    1.3,
    0.8,
    0.06,
    new THREE.MeshStandardMaterial({ color: 0x1a1410, emissive: 0xffb070, emissiveIntensity: 3 }),
    WS[0] - 1.6,
    WY + 1.8,
    WS[1] + 2.22,
  );
  box(1, 2, 0.08, DARK, WS[0] + 1.9, WY + 1, WS[1] + 2.23);
  box(0.8, 0.5, 0.3, METAL, WS[0] + 0.2, WY + 1.25, WS[1] + 2.35);
  box(
    0.06,
    0.06,
    0.04,
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.3, 4, 0.8) }),
    WS[0] + 0.45,
    WY + 1.38,
    WS[1] + 2.51,
  );
  const porch = new THREE.PointLight(0xffb070, 7, 13, 2);
  porch.position.set(WS[0] + 1, WY + 2.7, WS[1] + 3);
  scene.add(porch);
  box(0.5, 1.2, 0.5, mat(0x3b3836, { roughness: 1 }), WS[0] - 2, WY + 3.5, WS[1] - 1);
  addSmoke(WS[0] - 2, WY + 4.2, WS[1] - 1, 0x5a6070);
  {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 3.4, 6), METAL);
    m.position.set(WS[0] + 2.3, WY + 4.7, WS[1] - 1.2);
    m.castShadow = true;
    scene.add(m);
  }
  const cups = new THREE.Group();
  cups.position.set(WS[0] + 2.3, WY + 6.4, WS[1] - 1.2);
  scene.add(cups);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * PI * 2;
    box(0.5, 0.03, 0.03, METAL, Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25, cups).rotation.y = -a;
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6, 0, PI), METAL);
    c.position.set(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
    c.rotation.y = -a;
    cups.add(c);
  }
  // landing pad: snow-dusted H, with lights that come on when the pilot is inbound
  const padTex = canvasTex(256, (x, s0) => {
    const c = s0 / 2;
    x.fillStyle = '#30343a';
    x.fillRect(0, 0, s0, s0);
    x.strokeStyle = '#d6be5a';
    x.lineWidth = 12;
    x.beginPath();
    x.arc(c, c, c * 0.82, 0, 7);
    x.stroke();
    x.fillStyle = '#d6be5a';
    x.fillRect(c - 46, c - 60, 22, 120);
    x.fillRect(c + 24, c - 60, 22, 120);
    x.fillRect(c - 46, c - 11, 92, 22);
    for (let i = 0; i < 500; i++) {
      x.fillStyle = `rgba(225,232,240,${rand(0.2, 0.8)})`;
      x.fillRect(rand(0, s0), rand(0, s0), rand(1, 4), rand(1, 4));
    }
  });
  padTex.colorSpace = THREE.SRGBColorSpace;
  const PY = H(...PAD);
  {
    const p = new THREE.Mesh(
      new THREE.CircleGeometry(4, 40).rotateX(-PI / 2),
      mat(0xffffff, { map: padTex, roughness: 0.7, polygonOffset: true, polygonOffsetFactor: -1 }),
    );
    p.position.set(PAD[0], PY + 0.04, PAD[1]);
    p.receiveShadow = true;
    scene.add(p);
  }
  const padM = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.1, 0.12, 0.15) });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * PI * 2;
    box(0.12, 0.08, 0.12, padM, PAD[0] + Math.cos(a) * 4.3, PY + 0.05, PAD[1] + Math.sin(a) * 4.3);
  }
  // signal flares on stakes: red light, sparks and smoke once lit
  const FL = [
    [3, -101],
    [-17, -119],
    [-27, -140],
  ].map(([x, z]) => {
    const y = H(x, z),
      gr = new THREE.Group();
    gr.position.set(x, y, z);
    scene.add(gr);
    box(0.08, 0.9, 0.08, WOOD, 0, 0.45, 0, gr);
    const tip = box(0.12, 0.22, 0.12, mat(0x8a1a10, { emissive: 0xff2010, emissiveIntensity: 0 }), 0, 1, 0, gr),
      L = new THREE.PointLight(0xff3018, 0, 18, 2);
    L.position.y = 1.3;
    gr.add(L);
    const sp0 = glowSpr(new THREE.Color(5, 1.2, 0.5), 2.2);
    sp0.position.y = 1.15;
    sp0.visible = false;
    gr.add(sp0);
    circ.push({ x, z, r: 0.2 });
    return { x, z, y, lit: false, tip, L, sp0 };
  });
  // the summit tower and its radio console
  const TY = lattice(TW[0], TW[1], 30);
  const bm = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2010).multiplyScalar(8) }),
  );
  bm.position.set(TW[0], TY + 30.3, TW[1]);
  scene.add(bm);
  const beacon = glowSpr(0xff3020, 9);
  beacon.material.fog = false;
  beacon.position.copy(bm.position);
  scene.add(beacon);
  const con = new THREE.Group();
  con.position.set(TR[0], H(...TR), TR[1]);
  con.rotation.y = 0.5;
  scene.add(con);
  solids.push(box(1.4, 1.9, 0.9, mat(0x3a3f44, { metalness: 0.4, roughness: 0.6 }), 0, 0.95, 0, con));
  const scrM = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0xff4030, emissiveIntensity: 4 });
  box(0.9, 0.35, 0.05, scrM, 0, 1.45, 0.46, con);
  circ.push({ x: TR[0], z: TR[1], r: 1 });
  // footprints from the tower to the cornice, revealed once the tower is dark; a radio still lit at the end of them
  const PR = [
      [-30, -150],
      [-46, -157],
      [-60, -162.5],
    ],
    fpPos = [];
  {
    let s0 = 0;
    for (let k = 0; k < PR.length - 1; k++) {
      const a = PR[k],
        b = PR[k + 1],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        L = Math.hypot(dx, dz);
      for (let d = 0; d < L; d += 0.75) {
        const u = d / L,
          side = (s0++ % 2 ? 1 : -1) * 0.16;
        fpPos.push([a[0] + dx * u - (dz / L) * side, a[1] + dz * u + (dx / L) * side, Math.atan2(dx, dz)]);
      }
    }
  }
  const fp = new THREE.InstancedMesh(fpGeo, fpMat, fpPos.length);
  fpPos.forEach(([x, z, a], i) => {
    q.setFromAxisAngle(UP, a);
    m4.compose(new V3(x, H(x, z) + 0.05, z), q, new V3(1, 1, 1));
    fp.setMatrixAt(i, m4);
  });
  fp.receiveShadow = true;
  fp.visible = false;
  scene.add(fp);
  const CY = H(...CN);
  box(0.2, 0.1, 0.12, mat(0x111111), CN[0], CY + 0.05, CN[1]);
  const cLed = glowSpr(0x40ff80, 0.3);
  cLed.position.set(CN[0], CY + 0.12, CN[1]);
  cLed.visible = false;
  scene.add(cLed);
  {
    const lip = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 8), SNOW);
    lip.scale.set(9, 1.1, 3.5);
    lip.rotation.y = 0.35;
    lip.position.set(CN[0] - 5, CY - 0.3, CN[1] - 4);
    lip.receiveShadow = true;
    scene.add(lip);
  }
  // aurora: two curtains far to the north, faded by the storm; the second is cut on Low
  const aurMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uT: { value: 0 }, uA: { value: 0.3 }, uP: { value: 0 } },
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float uT,uA,uP;varying vec2 vU;void main(){float x=vU.x*9.+uP,fold=sin(x*1.3+uT*.15+sin(x*.6-uT*.1)*2.),y=vU.y-fold*.08;
      float rays=pow(.5+.5*sin(x*23.+fold*4.+uT*.6),2.)*.6+.4,band=smoothstep(0.,.25,y)*smoothstep(1.,.35,y),ends=smoothstep(0.,.18,vU.x)*smoothstep(1.,.82,vU.x),pulse=.6+.4*sin(x*.8+uT*.35);
      vec3 c=mix(vec3(.15,1.,.55),vec3(.55,.25,1.),smoothstep(.35,.95,y));gl_FragColor=vec4(c*band*ends*rays*pulse*uA*.6,1.);}`,
  });
  const aur = new THREE.Mesh(new THREE.CylinderGeometry(270, 285, 100, 64, 1, true, PI * 0.62, PI * 0.76), aurMat),
    aur2Mat = aurMat.clone();
  aur2Mat.uniforms.uP.value = 3.7;
  const aur2 = new THREE.Mesh(new THREE.CylinderGeometry(250, 262, 80, 48, 1, true, PI * 0.75, PI * 0.5), aur2Mat);
  for (const a of [aur, aur2]) {
    a.renderOrder = -1;
    a.frustumCulled = false;
    scene.add(a);
  }
  lowHide.push(aur2Mat);
  // rescue helicopter: searchlight, blinking red, a dark body against the sky
  const hg = new THREE.Group();
  hg.visible = false;
  scene.add(hg);
  box(1.6, 1.3, 4.2, DARK, 0, 0, 0, hg);
  box(0.3, 0.3, 3.4, DARK, 0, 0.2, -3.6, hg);
  const hRed = glowSpr(new THREE.Color(6, 0.4, 0.3), 2);
  hRed.position.set(0, 0.8, -2);
  hg.add(hRed);
  const hW = glowSpr(new THREE.Color(5, 5, 4.5), 5);
  hW.position.set(0, -0.8, 1.8);
  hg.add(hW);
  const hs = new THREE.SpotLight(0xf0f4ff, 0, 80, 0.3, 0.6, 1);
  hs.position.set(0, -0.8, 1.8);
  hg.add(hs);
  hs.target.position.set(PAD[0], PY, PAD[1]);
  scene.add(hs.target);
  const heliAt = (k) => {
    hg.position.set(PAD[0] + 10 + 60 * (1 - k), PY + 14 + 40 * (1 - k), PAD[1] - 14 - 50 * (1 - k));
    hg.lookAt(PAD[0], hg.position.y, PAD[1]);
    return [hg.position.x, hg.position.z, hg.position.y - H(hg.position.x, hg.position.z)];
  };
  const U = sky.material.uniforms,
    F0 = new THREE.Color(FOG),
    FW = new THREE.Color(0x56606e);
  inter.push({ x: WS[0] + 0.2, z: WS[1] + 3.4, label: 'Use the station radio', on: () => G.stage === 1, use: callOut });
  for (const f of FL)
    inter.push({ x: f.x, z: f.z, label: 'Light the flare', on: () => G.stage === 2 && !f.lit, use: () => light(f) });
  inter.push({ x: -27.4, z: -148.3, hold: true, on: () => G.stage === 3 });
  function callOut() {
    sCrackle();
    setStage(2);
    wait(0.8);
    line('Pilot', '...say again, ground station. Is somebody up there?');
    line('Mara', 'Mara Venn, Harrow Ridge relay. I need off this mountain.');
    line('Pilot', "We're above the storm and we can't see a thing. Light flares along the ridge and we'll find you.");
    line('Pilot', "And something's broadcasting on every channel. It's drowning you out.");
  }
  function light(f) {
    f.lit = true;
    lit++;
    f.tip.material.emissiveIntensity = 4;
    f.sp0.visible = true;
    sHiss(0, 1.4);
    addSmoke(f.x, f.y + 1.3, f.z, 0x6a3434, 0.6);
    lowFx();
    const nx = FL.find((o) => !o.lit);
    if (nx) {
      $('obj').textContent = `Light the three signal flares along the ridge (${lit} of 3).`;
      G.objTarget = [nx.x, nx.z];
      toast(`Flare ${lit} of 3 lit`);
    } else {
      setStage(3);
      wait(1);
      line('Mara', 'Three flares. Now the tower.');
      line('Radio', 'You always go to the tower, Mara.');
    }
  }
  function shutDown() {
    clearEnemies();
    towerOn = false;
    bm.visible = beacon.visible = false;
    scrM.emissiveIntensity = 0;
    sCut();
    fp.visible = cLed.visible = true;
    storm = 0.45;
    setStage(4);
    wait(2);
    line('', 'The tower goes dark. For the first time in three days, the static stops.', 4);
    line('Pilot', 'Ground station, we see your flares! Get to the pad by the weather station.');
    line('Mara', 'Footprints. Fresh ones, from the tower to the edge of the cornice.');
    line('Mara', 'I know where they go. Not this time.');
  }
  function rescue() {
    clearEnemies();
    heli = 0;
    storm = 0;
    hg.visible = true;
    cutscene(heliAt(0));
    line('Pilot', "Got you. Hold on, we're coming down.");
    line('Mara', 'What day is it?');
    line('Pilot', "Day? It's past midnight. It's the seventh.", 3.4);
    line('Mara', '...The seventh.', 3);
    line('', 'Back in the weather station, the radio has nothing to say at all.', 4.2);
    cue(finish);
  }
  return {
    intro() {
      wait(4.5);
      line('Mara', "Truck's dead. I'll walk the rest of the road.");
      line('Radio', "...this is Mara Venn. If anyone hears this, it's the sixth...");
      line('Mara', "I sent it this morning, and it's still playing.");
      line('Mara', "There's a weather station at the switchback. Its radio isn't tuned to me.");
      cue(() => setStage(1));
    },
    onStage(s0) {
      if (s0 === 1 && !placed) {
        placed = true;
        spawn('hush', 5, -26);
      }
      if (s0 === 4) padM.color.setRGB(0.6, 1.4, 4);
    },
    tick(dt) {
      if (g > 0.05) {
        P.pos.x += WD.x * g * 1.7 * dt;
        P.pos.z += WD.z * g * 1.7 * dt;
        collide(P.pos, 0.45);
        G.shake = Math.max(G.shake, g * 0.03);
        if (g > 0.5)
          tip(
            'wind',
            'Whiteout',
            'Gusts blind you and push you sideways. The Hush close in during a whiteout: keep your flashlight on them.',
          );
      }
      if (G.stage === 4) {
        if (!warned && Math.hypot(P.pos.x - CN[0], P.pos.z - CN[1]) < 16) {
          warned = true;
          G.shake = 0.3;
          line('Radio', "Closer, Mara. It's quiet at the edge.");
        }
        if (heli < 0 && Math.hypot(P.pos.x - PAD[0], P.pos.z - PAD[1]) < 4.5) rescue();
      }
    },
    // whiteout gusts every 16-28 s: thicker, paler fog, sideways snow, wind; the storm eases once the tower is dark
    fx(dt) {
      gustT -= dt;
      if (gustT < -8) gustT = rand(16, 28);
      g = (gustT < 0 ? Math.sin((-gustT / 8) * PI) : 0) * storm;
      if (G.stage >= 4) clear = Math.min(1, clear + dt / 12);
      scene.fog.density = LV.dens * (1 + 1.5 * g) * (1 - 0.35 * clear);
      scene.fog.color.lerpColors(F0, FW, g);
      U.cHor.value.copy(scene.fog.color);
      const w = (1.5 + g * 16) * dt;
      for (let i = 0; i < SN; i++) {
        sp[i * 3] += WD.x * w;
        sp[i * 3 + 2] += WD.z * w;
      }
      cups.rotation.y -= dt * (4 + 14 * g);
      aur.position.set(cam.position.x, cam.position.y + 70, cam.position.z);
      aur2.position.copy(aur.position);
      aurMat.uniforms.uT.value = aur2Mat.uniforms.uT.value = G.t;
      aurMat.uniforms.uA.value = aur2Mat.uniforms.uA.value = (0.3 + 0.7 * clear) * (1 - g * 0.9);
      if (towerOn) bm.visible = beacon.visible = G.t % 1.6 < 0.8;
      for (const f of FL)
        if (f.lit) {
          f.L.intensity = 10 + rand(-3, 3);
          f.sp0.scale.setScalar(rand(1.8, 2.4));
          if (Math.random() < dt * 14) burst(new V3(f.x, f.y + 1.15, f.z), 1, [6, 1.6, 0.5], 0.9, 0.7, 5, null, 0.035);
        }
      if (cLed.visible) cLed.material.opacity = G.t % 2 < 0.2 ? 1 : 0.25;
      if (AC && !windN) {
        const s0 = AC.createBufferSource();
        s0.buffer = NB;
        s0.loop = true;
        windF = AC.createBiquadFilter();
        windF.type = 'bandpass';
        windF.Q.value = 0.6;
        windN = AC.createGain();
        windN.gain.value = 0;
        s0.connect(windF);
        windF.connect(windN);
        windN.connect(master);
        s0.start();
      }
      if (windN) {
        windN.gain.setTargetAtTime(0.05 * (1 - clear * 0.6) + 0.3 * g, AC.currentTime, 0.3);
        windF.frequency.setTargetAtTime(400 + 900 * g, AC.currentTime, 0.3);
      }
      if (heli >= 0) {
        heli = Math.min(1, heli + dt / 10);
        const k = heli * heli * (3 - 2 * heli),
          lk = heliAt(k);
        if (G.state === 'cut') G.look = lk;
        hs.intensity = 80 * k;
        hRed.visible = G.t % 1 < 0.15;
        if ((rotT -= dt) < 0) {
          rotT = 0.075;
          nz({ d: 0.07, f: 160, v: 0.12 + 0.3 * k });
        }
      }
    },
    hum: () => (towerOn ? 0.14 * clamp(1 - Math.hypot(P.pos.x - TW[0], P.pos.z - TW[1]) / 45, 0, 1) : 0),
    gust: () => g,
    hold: {
      verb: 'shut the tower down',
      half: ['Radio', "If you shut it off, who's going to warn you, Mara?"],
      done: shutDown,
    },
    mapUnder(x) {
      x.fillStyle = 'rgba(80,92,112,.28)';
      x.beginPath();
      x.ellipse(mx(-76), my(-172), 64, 40, 0.35, 0, 7);
      x.fill();
    },
    map(x) {
      x.fillStyle = '#2a2420';
      x.fillRect(mx(WS[0] - 3), my(WS[1] - 2.2), 24, 18);
      x.strokeStyle = '#2a2420';
      x.lineWidth = 2.5;
      x.beginPath();
      x.arc(mx(PAD[0]), my(PAD[1]), 16, 0, 7);
      x.stroke();
      x.font = 'bold 16px Oswald, sans-serif';
      x.textAlign = 'center';
      x.fillText('H', mx(PAD[0]), my(PAD[1]) + 6);
      const [a, b] = TW;
      x.strokeRect(mx(a - 2.6), my(b - 2.6), 21, 21);
      x.beginPath();
      x.moveTo(mx(a - 2.6), my(b - 2.6));
      x.lineTo(mx(a + 2.6), my(b + 2.6));
      x.moveTo(mx(a + 2.6), my(b - 2.6));
      x.lineTo(mx(a - 2.6), my(b + 2.6));
      x.stroke();
      x.strokeStyle = '#b0301f';
      x.lineWidth = 2;
      for (const f of FL) {
        x.beginPath();
        x.arc(mx(f.x), my(f.z), 6, 0, 7);
        x.stroke();
      }
      x.save();
      x.translate(mx(-3), my(3));
      x.rotate(-0.15);
      x.fillRect(-4, -9, 8, 18);
      x.restore();
      x.fillStyle = '#2a241e';
      x.font = '15px "Special Elite", monospace';
      x.textAlign = 'center';
      x.fillText('WEATHER STATION', mx(WS[0] - 22), my(WS[1] + 1));
      x.fillText('LANDING PAD', mx(PAD[0] + 20), my(PAD[1] + 1));
      x.fillText('SUMMIT TOWER', mx(a + 18), my(b + 2));
      x.fillText('CORNICE', mx(CN[0] + 2), my(CN[1] + 10));
      x.fillText('YOUR TRUCK', mx(-3), my(11));
      x.strokeStyle = '#b0301f';
      x.beginPath();
      x.arc(33, 913, 6, 0, 7);
      x.stroke();
      x.textAlign = 'left';
      x.fillText('signal flare', 48, 918);
    },
    mapDyn(x) {
      x.fillStyle = '#d2301c';
      for (const f of FL)
        if (f.lit) {
          x.beginPath();
          x.arc(mx(f.x), my(f.z), 6, 0, 7);
          x.fill();
        }
      if (fp.visible) {
        x.fillStyle = 'rgba(42,36,32,.7)';
        for (let i = 0; i < fpPos.length; i += 4) {
          x.beginPath();
          x.arc(mx(fpPos[i][0]), my(fpPos[i][1]), 1.6, 0, 7);
          x.fill();
        }
      }
    },
  };
}
