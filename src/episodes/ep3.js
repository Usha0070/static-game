/** Episode 3: scenery, characters and story. build() returns the hooks the engine calls. */
import * as THREE from 'three';
import { G, P } from '../core/state.js';
import { H, SB, trailD } from '../world/terrain.js';
import { LV } from '../core/episode.js';
import { MC } from '../world/weather.js';
import { METAL, SNOW, box, mat, truck } from '../world/props.js';
import { PI, V3, clamp, rand } from '../core/util.js';
import { R, cam, scene } from '../engine/renderer.js';
import { addBox, circ, solids } from '../world/colliders.js';
import { burst } from '../engine/particles.js';
import { canvasTex, glowSpr } from '../engine/textures.js';
import { clearEnemies, cutscene, finish, setStage } from '../story/flow.js';
import { cue, line, wait } from '../ui/subtitles.js';
import { hemi, moonL } from '../engine/lights.js';
import { hurt } from '../actors/player.js';
import { inter } from '../story/interact.js';
import { moonDisc, moonHalo, sky, stars } from '../world/sky.js';
import { mx, my } from '../ui/map.js';
import { sCrack, sGen, sSplash, sThunk, sXmit } from '../audio/audio.js';
import { spawn } from '../actors/enemies.js';
import { tip } from '../ui/tips.js';
export default function build() {
  const LAKE = [-8, -72, 37.5],
    LY = SB[1],
    DOCK = [-14, -110],
    SUB = [14, -128],
    HUT = [-22, -136];
  // thin ice: dark patches that sit across the straight line over the lake, never on the post route
  const TH = [
    [-4, -50, 4],
    [-7, -70, 4.5],
    [-10, -92, 4.5],
    [14, -64, 4],
    [-22, -74, 4],
    [2, -98, 4],
    [-26, -96, 3.5],
  ];
  TH.forEach(([x, z, r]) =>
    console.assert(
      trailD(x, z) > r + 1 && Math.hypot(x - LAKE[0], z - LAKE[1]) < LAKE[2] - r,
      'thin ice self-check',
      x,
      z,
    ),
  );
  let placed = false,
    power = false,
    dawn = -1,
    crackT = 0;
  const safe = new V3(P.pos.x, 0, P.pos.z);
  truck(3.5, 2, -0.3, 0, false);
  {
    const shed = box(5, 3, 4, mat(0x3a332d), -7, H(-7, -1) + 1.3, -1);
    solids.push(shed);
    addBox(-7, -1, 5.2, 4.2);
    box(5.6, 0.25, 4.6, SNOW, -7, H(-7, -1) + 2.9, -1);
  }
  // the ice: glossy, cracked, catches the flashlight
  const crackTex = (base, a) => {
    const tx = canvasTex(512, (x, s0) => {
      x.fillStyle = base;
      x.fillRect(0, 0, s0, s0);
      x.strokeStyle = `rgba(40,60,80,${a})`;
      x.lineWidth = 1.2;
      for (let i = 0; i < 60; i++) {
        let px = rand(0, s0),
          py = rand(0, s0);
        x.beginPath();
        x.moveTo(px, py);
        for (let k = 0; k < 6; k++) {
          px += rand(-40, 40);
          py += rand(-40, 40);
          x.lineTo(px, py);
        }
        x.stroke();
      }
    });
    tx.colorSpace = THREE.SRGBColorSpace;
    return tx;
  };
  const iceTex = crackTex('#ffffff', 0.35);
  iceTex.wrapS = iceTex.wrapT = THREE.RepeatWrapping;
  iceTex.repeat.set(6, 6);
  const ice = new THREE.Mesh(
    new THREE.CircleGeometry(LAKE[2], 72).rotateX(-PI / 2),
    new THREE.MeshStandardMaterial({
      color: 0x8aa2b8,
      map: iceTex,
      roughness: 0.12,
      metalness: 0.25,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    }),
  );
  ice.position.set(LAKE[0], LY + 0.04, LAKE[1]);
  ice.receiveShadow = true;
  scene.add(ice);
  const thinTex = canvasTex(256, (x, s0) => {
    const g = x.createRadialGradient(s0 / 2, s0 / 2, 0, s0 / 2, s0 / 2, s0 / 2);
    g.addColorStop(0, 'rgba(8,14,20,.95)');
    g.addColorStop(0.7, 'rgba(10,18,26,.8)');
    g.addColorStop(1, 'rgba(10,18,26,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, s0, s0);
    x.strokeStyle = 'rgba(150,180,200,.35)';
    for (let i = 0; i < 14; i++) {
      const a = rand(0, 6.28);
      x.beginPath();
      x.moveTo(s0 / 2, s0 / 2);
      x.lineTo(s0 / 2 + Math.cos(a) * rand(40, 120), s0 / 2 + Math.sin(a) * rand(40, 120));
      x.stroke();
    }
  });
  const thinMat = new THREE.MeshStandardMaterial({
    map: thinTex,
    transparent: true,
    depthWrite: false,
    roughness: 0.05,
    metalness: 0.3,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  for (const [x, z, r] of TH) {
    const m = new THREE.Mesh(new THREE.CircleGeometry(r * 1.25, 40).rotateX(-PI / 2), thinMat);
    m.position.set(x, LY + 0.06, z);
    m.receiveShadow = true;
    scene.add(m);
  }
  const PLANK = mat(0x3a332d);
  box(2.2, 0.15, 7, PLANK, DOCK[0], LY + 0.25, DOCK[1] + 4);
  for (const dz of [1, 4, 7])
    for (const dx of [-1, 1]) box(0.15, 0.8, 0.15, PLANK, DOCK[0] + dx, LY + 0.2, DOCK[1] + dz);
  // observatory: the dish on its tower, a control hut with the console outside
  const OY = H(-30, -140),
    GREY = mat(0xc9ccd2, { roughness: 0.5, metalness: 0.3, side: THREE.DoubleSide });
  const twr = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.4, 9, 12), METAL);
  twr.position.set(-34, OY + 4.5, -145);
  twr.castShadow = true;
  scene.add(twr);
  solids.push(twr);
  circ.push({ x: -34, z: -145, r: 1.6 });
  const dishG = new THREE.Group();
  dishG.position.set(-34, OY + 9.5, -145);
  dishG.rotation.x = 0.75;
  scene.add(dishG);
  {
    const dish = new THREE.Mesh(new THREE.SphereGeometry(8, 40, 12, 0, PI * 2, 0, 0.62), GREY);
    dish.rotation.x = PI;
    dish.position.y = 8;
    dish.castShadow = true;
    dishG.add(dish);
    const fd = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 5, 6), METAL);
    fd.position.y = 2.4;
    dishG.add(fd);
    box(0.6, 0.6, 0.6, METAL, 0, 5, 0, dishG);
  }
  const aviation = glowSpr(0xff3020, 4);
  aviation.material.fog = false;
  aviation.position.set(0, 5.5, 0);
  dishG.add(aviation);
  aviation.visible = false;
  const HY = H(...HUT);
  solids.push(box(6, 3.4, 5, mat(0x4a5058), HUT[0], HY + 1.5, HUT[1]));
  addBox(HUT[0], HUT[1], 6.4, 5.4);
  box(6.6, 0.25, 5.6, SNOW, HUT[0], HY + 3.3, HUT[1]);
  const scr = new THREE.MeshStandardMaterial({ color: 0x080a0c, emissive: 0x40ffb0, emissiveIntensity: 0 }),
    hutWin = new THREE.MeshStandardMaterial({ color: 0x101418, emissive: 0xffc27a, emissiveIntensity: 0 });
  for (const dx of [-1.6, 1.6]) box(1.2, 0.8, 0.06, hutWin, HUT[0] + dx, HY + 1.9, HUT[1] + 2.52);
  box(1.2, 1.1, 0.6, METAL, HUT[0], HY + 0.55, HUT[1] + 4.4);
  box(0.9, 0.4, 0.05, scr, HUT[0], HY + 1.05, HUT[1] + 4.72).rotation.x = -0.4;
  circ.push({ x: HUT[0], z: HUT[1] + 4.4, r: 0.6 });
  const flood = new THREE.PointLight(0xffd9a0, 0, 22, 2);
  flood.position.set(HUT[0], HY + 3.8, HUT[1] + 3.5);
  scene.add(flood);
  // substation: transformers inside a fence, breaker panel facing the path
  const SY2 = H(...SUB);
  for (const dx of [-2, 2]) {
    const tr = new THREE.Mesh(
      new THREE.CylinderGeometry(0.8, 0.8, 2.2, 12),
      mat(0x5a6068, { metalness: 0.5, roughness: 0.5 }),
    );
    tr.position.set(SUB[0] + dx, SY2 + 1.1, SUB[1] - 1);
    tr.castShadow = true;
    scene.add(tr);
    solids.push(tr);
  }
  addBox(SUB[0], SUB[1] - 1, 6.5, 3);
  for (const [fx0, fz0, fw, fdp] of [
    [0, -4, 8, 0.1],
    [-4, -1, 0.1, 6],
    [4, -1, 0.1, 6],
  ])
    box(fw, 1.4, fdp, mat(0x30343a, { metalness: 0.6 }), SUB[0] + fx0, SY2 + 0.7, SUB[1] + fz0);
  box(1.4, 1.6, 0.4, mat(0x3d4247, { metalness: 0.5 }), SUB[0], SY2 + 0.8, SUB[1] + 3.4);
  const subLed = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 0.3, 0.2) });
  box(0.12, 0.12, 0.05, subLed, SUB[0] + 0.45, SY2 + 1.35, SUB[1] + 3.62);
  circ.push({ x: SUB[0], z: SUB[1] + 3.4, r: 0.8 });
  // dawn: sun, warmer sky and fog, colours to blend toward
  const sun = glowSpr(0xffa060, 90),
    sunDisc = glowSpr(0xfff0d0, 18);
  sun.material.fog = sunDisc.material.fog = false;
  sun.visible = sunDisc.visible = false;
  scene.add(sun, sunDisc);
  const U = sky.material.uniforms,
    N0 = {
      top: U.cTop.value.clone(),
      hor: U.cHor.value.clone(),
      fog: scene.fog.color.clone(),
      mc: MC.clone(),
      hemi: hemi.color.clone(),
    },
    D1 = {
      top: new THREE.Color(0x2b4370),
      hor: new THREE.Color(0xd09068),
      glow: new THREE.Color(0x5a2a10),
      fog: new THREE.Color(0x8a8090),
      mc: new THREE.Color(0xc9b8b0),
      hemi: new THREE.Color(0xffd6b0),
    };
  const sunDir = new V3();
  inter.push({ x: SUB[0], z: SUB[1] + 4.4, label: 'Throw the breakers', on: () => G.stage === 2, use: breakers });
  inter.push({ x: HUT[0], z: HUT[1] + 5.4, hold: true, on: () => G.stage === 3 });
  function breakers() {
    power = true;
    sThunk();
    sGen();
    subLed.color.setRGB(0.2, 4, 0.6);
    scr.emissiveIntensity = 3;
    hutWin.emissiveIntensity = 3;
    flood.intensity = 9;
    aviation.visible = true;
    setStage(3);
    wait(1.2);
    line('Radio', "You're here. Now say it. Say what you heard.");
    line('Mara', 'The broadcast. It was never sent to me...');
    line('Mara', '...I send it.');
  }
  function sent() {
    clearEnemies();
    sXmit();
    scr.emissiveIntensity = 0;
    cutscene([P.pos.x + 40, P.pos.z - 8, 7]);
    dawn = 0;
    wait(1.5);
    line('Mara', "...this is Mara Venn. If anyone hears this, it's the sixth. December sixth.");
    line('Mara', "They come out of the fog wearing faces. Don't answer the voices.");
    line('Mara', 'And whatever happens... do not go to the tower.');
    line('', 'The console light goes out. Behind you, the sky turns grey, then gold.', 4.5);
    line('Mara', "It's the sixth.", 2.6);
    line('Mara', "...It's morning.", 3.6);
    line('Radio', '(Nothing but static.)', 4);
    cue(finish);
  }
  return {
    intro() {
      wait(4.5);
      line('Mara', 'Kestrel Lake. The dish is on the north shore.');
      line('Radio', "...three days. It's always three days. You know the way, Mara.");
      line('Mara', "Someone marked a way across the ice with posts. I'll stay on it.");
      cue(() => setStage(1));
    },
    onStage(s) {
      if (s === 1 && !placed) {
        placed = true;
        spawn('echo', 5, -30);
      }
    },
    tick(dt) {
      const inT = TH.find(([x, z, r]) => Math.hypot(P.pos.x - x, P.pos.z - z) < r);
      if (inT && P.jy <= 0) {
        crackT += dt;
        if (Math.random() < dt * 8) sCrack();
        G.shake = Math.max(G.shake, 0.05);
        tip('ice', 'Thin ice', 'Dark ice breaks under you. Stay near the trail posts.');
        if (crackT > 1) {
          crackT = 0;
          sSplash();
          burst(new V3(P.pos.x, LY + 0.1, P.pos.z), 30, [0.5, 0.6, 0.7], 2.5, 1, 9.8, null, 0.08);
          P.pos.set(safe.x, 0, safe.z);
          P.vx = P.vz = 0;
          hurt(25, null);
        }
      } else {
        crackT = Math.max(0, crackT - dt * 2);
        if (TH.every(([x, z, r]) => Math.hypot(P.pos.x - x, P.pos.z - z) > r + 2)) safe.set(P.pos.x, 0, P.pos.z);
      }
      if (G.stage === 1 && Math.hypot(P.pos.x - DOCK[0], P.pos.z - DOCK[1]) < 7) {
        setStage(2);
        line('Mara', 'Everything up here is dark. The substation is east of the dish.');
      }
    },
    fx(dt) {
      aviation.material.opacity = G.t % 1.4 < 0.7 ? 1 : 0.15;
      if (dawn >= 0) {
        dawn = Math.min(1, dawn + dt / 30);
        const k = dawn * dawn * (3 - 2 * dawn);
        U.cTop.value.lerpColors(N0.top, D1.top, k);
        U.cHor.value.lerpColors(N0.hor, D1.hor, k);
        U.cGlow.value.copy(D1.glow).multiplyScalar(k);
        U.uDG.value = 0.8;
        scene.fog.color.lerpColors(N0.fog, D1.fog, k);
        scene.fog.density = LV.dens * (1 - 0.45 * k);
        MC.lerpColors(N0.mc, D1.mc, k);
        hemi.color.lerpColors(N0.hemi, D1.hemi, k);
        hemi.intensity = 0.6 + 0.8 * k;
        moonL.color.setHex(0xffb27a);
        moonL.position.set(60, 25, -20);
        moonL.intensity = 0.4 + k;
        R.toneMappingExposure = 1.1 + 0.3 * k;
        sunDir.set(1, -0.05 + 0.17 * k, -0.2).normalize();
        U.uSun.value.copy(sunDir);
        sun.visible = sunDisc.visible = true;
        sun.position.copy(cam.position).addScaledVector(sunDir, 300);
        sunDisc.position.copy(sun.position);
        stars.material.opacity = moonDisc.material.opacity = 1 - k;
        moonHalo.material.opacity = 0.5 * (1 - k);
      }
    },
    hum: () => (power ? 0.12 * clamp(1 - Math.hypot(P.pos.x - SUB[0], P.pos.z - SUB[1]) / 40, 0, 1) : 0),
    hold: {
      verb: 'send the broadcast',
      half: ['Radio', 'Every word, Mara. Exactly the way you heard it.'],
      done: sent,
    },
    mapUnder(x) {
      x.fillStyle = 'rgba(120,150,175,.55)';
      x.beginPath();
      x.arc(mx(LAKE[0]), my(LAKE[1]), LAKE[2] * 4, 0, 7);
      x.fill();
      x.fillStyle = 'rgba(30,42,56,.75)';
      for (const [a, b, r] of TH) {
        x.beginPath();
        x.arc(mx(a), my(b), r * 4, 0, 7);
        x.fill();
      }
    },
    map(x) {
      x.fillStyle = '#2a2420';
      x.fillRect(mx(HUT[0] - 3), my(HUT[1] - 2.5), 24, 20);
      x.fillRect(mx(SUB[0] - 4), my(SUB[1] - 4), 32, 24);
      x.fillRect(mx(DOCK[0] - 1.1), my(DOCK[1]), 9, 28);
      x.strokeStyle = '#2a2420';
      x.lineWidth = 3;
      x.beginPath();
      x.arc(mx(-34), my(-145), 26, 0, 7);
      x.stroke();
      x.beginPath();
      x.arc(mx(-34), my(-145), 4, 0, 7);
      x.fill();
      x.save();
      x.translate(mx(3.5), my(2));
      x.rotate(0.3);
      x.fillRect(-4, -9, 8, 18);
      x.restore();
      x.fillStyle = '#2a241e';
      x.font = '15px "Special Elite", monospace';
      x.textAlign = 'center';
      x.fillText('KESTREL LAKE', mx(LAKE[0] + 18), my(LAKE[1] + 4));
      x.fillText('OBSERVATORY', mx(-34), my(-155));
      x.fillText('SUBSTATION', mx(SUB[0]), my(SUB[1] - 7));
      x.fillText('NORTH DOCK', mx(DOCK[0] - 12), my(DOCK[1] + 2));
      x.fillText('YOUR TRUCK', mx(3), my(9));
      x.fillStyle = 'rgba(30,42,56,.9)';
      x.fillRect(26, 906, 14, 14);
      x.fillStyle = '#2a241e';
      x.textAlign = 'left';
      x.fillText('thin ice: it breaks', 48, 918);
    },
  };
}
