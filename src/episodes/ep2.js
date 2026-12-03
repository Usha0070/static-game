/** Episode 2: scenery, characters and story. build() returns the hooks the engine calls. */
import * as THREE from 'three';
import { DARK, METAL, box, mat, truck } from '../world/props.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { PI, V3, rand } from '../core/util.js';
import { addBox, circ, solids } from '../world/colliders.js';
import { addSmoke } from '../world/weather.js';
import { burst } from '../engine/particles.js';
import { cam, scene } from '../engine/renderer.js';
import { clearEnemies, cutscene, finish, setStage } from '../story/flow.js';
import { cue, line, wait } from '../ui/subtitles.js';
import { glowSpr } from '../engine/textures.js';
import { inter } from '../story/interact.js';
import { mx, my } from '../ui/map.js';
import { nz, sBell, sCrackle } from '../audio/audio.js';
import { spawn } from '../actors/enemies.js';
export default function build() {
  const CH = [-30, -124],
    SZ = -119,
    MINE = [-60.5, -158],
    PATH = [
      [-36, -121],
      [-48, -140],
      [-60, -155],
    ];
  const HOUSES = [
    [11, -44, 1, 'burnt'],
    [11, -53, 1, 'fire'],
    [11, -62, 1, 'ok'],
    [11, -71, 1, 'burnt'],
    [30, -44, -1, 'ok'],
    [30, -53, -1, 'burnt'],
    [30, -62, -1, 'dana'],
    [30, -71, -1, 'fire'],
  ];
  let lanternsOn = false,
    placed = false,
    bellT = -1;
  const fires = [];
  truck(-1.5, 1, 0.5, 0.06, true);
  const ASH = mat(0x47423e, { roughness: 1 }),
    CHAR = mat(0x161210, { roughness: 1 }),
    PLANK = mat(0x3a332d),
    TIM = mat(0x3b2a1c);
  const ember = new THREE.MeshStandardMaterial({ color: 0x110805, emissive: 0xff4a10, emissiveIntensity: 1.6 });
  const danaWin = new THREE.MeshStandardMaterial({ color: 0x1a1410, emissive: 0xffa55a, emissiveIntensity: 4 });
  for (const [x, z, face, kind] of HOUSES) {
    const Y = H(x, z),
      burnt = kind === 'burnt' || kind === 'fire';
    solids.push(box(6, 3.2, 7, burnt ? CHAR : PLANK, x, Y + 1.4, z));
    addBox(x, z, 6.4, 7.4);
    if (!burnt) {
      const rs = new THREE.Shape();
      rs.moveTo(-3.6, 0);
      rs.lineTo(0, 1.8);
      rs.lineTo(3.6, 0);
      rs.lineTo(-3.6, 0);
      const rg = new THREE.ExtrudeGeometry(rs, { depth: 7.8, bevelEnabled: false });
      rg.translate(0, 0, -3.9);
      const rf = new THREE.Mesh(rg, ASH);
      rf.position.set(x, Y + 3, z);
      rf.castShadow = rf.receiveShadow = true;
      scene.add(rf);
    } else
      for (let i = 0; i < 4; i++)
        box(0.25, 0.25, rand(4, 7), CHAR, x + rand(-2.4, 2.4), Y + 3.1, z).rotation.set(
          rand(-0.3, 0.3),
          0,
          rand(-0.4, 0.4),
        ); // charred rafters
    for (const dz of [-2, 2])
      box(0.06, 0.9, 1.2, kind === 'dana' ? danaWin : burnt ? ember : DARK, x + face * 3.02, Y + 1.8, z + dz);
    box(0.08, 2, 1.1, DARK, x + face * 3.02, Y + 1, z);
    if (kind === 'fire') {
      const L = new THREE.PointLight(0xff6a20, 10, 18, 2);
      L.position.set(x, Y + 2.5, z);
      scene.add(L);
      const fl = [];
      for (let i = 0; i < 5; i++) {
        const sp1 = glowSpr(0xff7a2a, rand(1.5, 2.6));
        sp1.position.set(x + rand(-1.8, 1.8), Y + rand(2.6, 3.6), z + rand(-2.4, 2.4));
        scene.add(sp1);
        fl.push(sp1);
      }
      fires.push({ L, fl, x, y: Y + 3.2, z });
      addSmoke(x, Y + 3.4, z, 0x2a2220, 1.6);
    }
  }
  // the church: whitewashed nave, steeple over the south door, bell in the open belfry
  const CY = H(...CH),
    WH = mat(0x5d5852, { roughness: 0.95 }),
    ROOF = mat(0x24201d);
  solids.push(box(7, 5, 13, WH, CH[0], CY + 2.3, CH[1]));
  addBox(CH[0], CH[1], 7.4, 13.4);
  {
    const rs = new THREE.Shape();
    rs.moveTo(-4, 0);
    rs.lineTo(0, 3.2);
    rs.lineTo(4, 0);
    rs.lineTo(-4, 0);
    const rg = new THREE.ExtrudeGeometry(rs, { depth: 13.6, bevelEnabled: false });
    rg.translate(0, 0, -6.8);
    const rf = new THREE.Mesh(rg, ROOF);
    rf.position.set(CH[0], CY + 4.8, CH[1]);
    rf.castShadow = true;
    scene.add(rf);
  }
  solids.push(box(3, 9, 3, WH, CH[0], CY + 4.5, SZ));
  for (const [ox, oz] of [
    [-1.3, -1.3],
    [1.3, -1.3],
    [1.3, 1.3],
    [-1.3, 1.3],
  ])
    box(0.4, 2.4, 0.4, WH, CH[0] + ox, CY + 10.2, SZ + oz);
  box(3.4, 0.3, 3.4, ROOF, CH[0], CY + 11.5, SZ);
  {
    const sp1 = new THREE.Mesh(new THREE.ConeGeometry(2.4, 4.5, 4), ROOF);
    sp1.rotation.y = PI / 4;
    sp1.position.set(CH[0], CY + 13.9, SZ);
    sp1.castShadow = true;
    scene.add(sp1);
  }
  const bell = new THREE.Mesh(
    new THREE.CylinderGeometry(0.35, 0.75, 1.1, 16, 1, true),
    mat(0x8a6a2a, { metalness: 0.8, roughness: 0.35, side: THREE.DoubleSide }),
  );
  bell.position.set(CH[0], CY + 10.3, SZ);
  scene.add(bell);
  box(1.6, 2.6, 0.1, DARK, CH[0], CY + 1.3, SZ + 1.52);
  const glass = new THREE.MeshStandardMaterial({ color: 0x100806, emissive: 0xb03020, emissiveIntensity: 0 });
  for (const dz of [-4, 0, 4])
    for (const sx of [-1, 1]) box(0.08, 1.8, 0.9, glass, CH[0] + sx * 3.52, CY + 2.6, CH[1] + dz);
  // the old mine: a rock hill, a timber frame and a black mouth, with rails running out
  const MY = H(...MINE);
  const hill = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat(0x2a2624, { flatShading: true, roughness: 1 }));
  hill.scale.set(13, 7, 10);
  hill.position.set(MINE[0] - 6, MY - 1.5, MINE[1] - 9);
  hill.castShadow = hill.receiveShadow = true;
  scene.add(hill);
  solids.push(hill);
  circ.push({ x: MINE[0] - 6, z: MINE[1] - 9, r: 10.5 });
  const mf = new THREE.Group();
  mf.position.set(MINE[0], MY, MINE[1]);
  mf.rotation.y = 0.75;
  scene.add(mf);
  box(0.3, 3, 0.3, TIM, -1.4, 1.5, 0, mf);
  box(0.3, 3, 0.3, TIM, 1.4, 1.5, 0, mf);
  box(3.4, 0.35, 0.4, TIM, 0, 3.1, 0, mf);
  {
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 2.9), new THREE.MeshBasicMaterial({ color: 0 }));
    hole.position.set(0, 1.45, -0.1);
    mf.add(hole);
  }
  for (const rx of [-0.5, 0.5]) box(0.08, 0.06, 6, METAL, rx, 0.05, 2.5, mf);
  const mineGlow = glowSpr(0xff9a40, 3);
  mineGlow.position.set(0, 1.4, -0.5);
  mineGlow.visible = false;
  mf.add(mineGlow);
  // lanterns from the church to the mine, dark until the bell rings
  const LAN = [],
    LANPOS = [],
    lanM = new THREE.MeshStandardMaterial({ color: 0x221a10, emissive: 0xffa040, emissiveIntensity: 0 });
  for (let k = 0; k < 2; k++) {
    const a = PATH[k],
      b = PATH[k + 1],
      L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = 0; d < L; d += 6) {
      const x = a[0] + ((b[0] - a[0]) * d) / L,
        z = a[1] + ((b[1] - a[1]) * d) / L,
        y = H(x, z);
      box(0.06, 1.4, 0.06, TIM, x, y + 0.7, z);
      box(0.18, 0.24, 0.18, lanM, x, y + 1.45, z);
      const g1 = glowSpr(0xffa040, 1.4);
      g1.position.set(x, y + 1.45, z);
      g1.visible = false;
      scene.add(g1);
      LAN.push(g1);
      LANPOS.push([x, z]);
    }
  }
  inter.push({ x: 26.2, z: -62, label: "Search Dana's house", on: () => G.stage === 1, use: dana });
  inter.push({ x: CH[0], z: SZ + 2.4, hold: true, on: () => G.stage === 3 });
  inter.push({ x: -59.5, z: -156.9, label: 'Go into the mine', on: () => G.stage === 4, use: ending });
  function dana() {
    glass.emissiveIntensity = 2.5;
    setStage(2);
    sCrackle();
    line('Mara', 'Dana? ...The radio is on.');
    line('Radio', 'You came. You always come.');
    line('Mara', 'Dana, where are you?');
    line('Radio', "At the church. Ring the bell, Mara, so they know you're here.");
    line('Mara', 'The church windows just lit up. North end of town.');
  }
  function rung() {
    clearEnemies();
    sBell(0);
    sBell(2.2);
    sBell(4.4);
    bellT = 0;
    lanternsOn = true;
    lanM.emissiveIntensity = 3;
    LAN.forEach((g1) => (g1.visible = true));
    mineGlow.visible = true;
    setStage(4);
    wait(3);
    line('Mara', '...They burned out. All of them.');
    line('Mara', 'Someone lit lanterns. They lead to the old mine.');
  }
  function ending() {
    cutscene([MINE[0], MINE[1], 1.2]);
    line('Mara', 'Dana?');
    line('', 'Radios line the tunnel walls, dozens of them, all tuned to the same station.', 4.2);
    line('Radio', "...this is Mara Venn. If anyone hears this, it's the sixth.");
    line('Radio', "(Dana's voice) It comes from Kestrel Lake, Mara. It always has.", 4);
    line('Mara', "Then that's where I'm going.");
    cue(finish);
  }
  return {
    intro() {
      wait(4.5);
      line('Mara', 'I was on the ridge. I found... me.');
      line('Mara', "Then I was driving. I don't remember driving.");
      line('Mara', 'Ashgrove. It burned two winters ago. Why is it still burning?');
      line('Radio', "Mara, it's Dana. I'm home. Come home.");
      line('Mara', "Dana's house is on Main Street, up the road.");
      cue(() => setStage(1));
    },
    onStage(s) {
      if (s === 1 && !placed) {
        placed = true;
        spawn('cinder', 13, -30);
      }
    },
    tick() {
      if (G.stage === 2 && Math.hypot(P.pos.x - CH[0], P.pos.z - SZ) < 15) {
        setStage(3);
        line('Mara', "The bell rope's right inside the door. If the bell still works, the whole valley will hear it.");
      }
    },
    fx(dt) {
      const c = cam.position;
      for (const f of fires) {
        const k = 0.75 + Math.random() * 0.5;
        f.L.intensity = 9 * k;
        for (const g1 of f.fl) g1.material.opacity = k * rand(0.6, 1);
        if (Math.random() < dt * 6)
          burst(new V3(f.x + rand(-2, 2), f.y, f.z + rand(-2, 2)), 1, [6, 2.2, 0.5], 0.6, 3, -0.5, null, 0.05);
        const fd = Math.hypot(c.x - f.x, c.z - f.z);
        if (fd < 25 && Math.random() < dt * 3)
          nz({ d: 0.05, f: rand(1500, 3000), type: 'bandpass', q: 3, v: 0.14 * (1 - fd / 25) });
      }
      if (Math.random() < dt * 4)
        burst(
          new V3(c.x + rand(-14, 14), c.y + rand(-1, 5), c.z + rand(-14, 14)),
          1,
          [5, 1.8, 0.4],
          0.3,
          4,
          -0.15,
          null,
          0.035,
        );
      if (bellT >= 0) {
        bellT += dt;
        bell.rotation.z = Math.sin(bellT * 3) * 0.5 * Math.exp(-bellT * 0.25);
      }
      if (lanternsOn) lanM.emissiveIntensity = 2.6 + Math.sin(G.t * 9) * 0.3;
    },
    hold: { verb: 'ring the bell', half: ['Radio', 'Every time you ring it, more of them wake up.'], done: rung },
    map(x) {
      x.fillStyle = '#2a2420';
      for (const [hx, hz] of HOUSES) x.fillRect(mx(hx - 3), my(hz - 3.5), 24, 28);
      x.fillRect(mx(CH[0] - 3.5), my(CH[1] - 6.5), 28, 52);
      x.fillStyle = '#e8e2d4';
      x.fillRect(mx(CH[0]) - 1.5, my(CH[1]) - 12, 3, 24);
      x.fillRect(mx(CH[0]) - 8, my(CH[1]) - 5, 16, 3);
      x.fillStyle = 'rgba(42,36,32,.35)';
      x.beginPath();
      x.arc(mx(MINE[0] - 6), my(MINE[1] - 9), 42, 0, 7);
      x.fill();
      x.fillStyle = '#2a2420';
      x.save();
      x.translate(mx(-1.5), my(1));
      x.rotate(-0.5);
      x.fillRect(-4, -9, 8, 18);
      x.restore();
      x.fillStyle = '#2a241e';
      x.font = '15px "Special Elite", monospace';
      x.textAlign = 'center';
      x.fillText('MAIN STREET', mx(20.5), my(-84));
      x.fillText('CHURCH', mx(CH[0] + 12), my(CH[1]));
      x.fillText('OLD MINE', mx(MINE[0] - 6), my(MINE[1] + 14));
      x.fillText('YOUR TRUCK', mx(0), my(8));
    },
    mapDyn(x) {
      if (lanternsOn) {
        x.fillStyle = '#d2801c';
        for (const [a, b] of LANPOS) {
          x.beginPath();
          x.arc(mx(a), my(b), 3, 0, 7);
          x.fill();
        }
      }
    },
  };
}
