/** Episode 1: scenery, characters and story. build() returns the hooks the engine calls. */
import * as THREE from 'three';
import { DARK, METAL, SNOW, WOOD, box, lattice, mat } from '../world/props.js';
import { G, P } from '../core/state.js';
import { H } from '../world/terrain.js';
import { PI, UP, V3, clamp, m4, q } from '../core/util.js';
import { addBox, circ, solids } from '../world/colliders.js';
import { addSmoke, lowHide } from '../world/weather.js';
import { clearEnemies, cutscene, finish, setStage } from '../story/flow.js';
import { cue, line, wait } from '../ui/subtitles.js';
import { fpGeo, fpMat } from '../world/decals.js';
import { glowSpr, glowTex } from '../engine/textures.js';
import { inter } from '../story/interact.js';
import { makeFigure } from '../actors/figure.js';
import { mx, my } from '../ui/map.js';
import { sCut, sGen, sThunk } from '../audio/audio.js';
import { scene } from '../engine/renderer.js';
import { spawn } from '../actors/enemies.js';
export default function build() {
  const TX = -35,
    TZ = -130,
    XX = -32,
    XZ = -126.5,
    BX = -58,
    BZ = -151;
  let stationPower = 1,
    powerFlick = 0,
    genOn = false,
    beaconOn = false,
    placed = false;
  const SY = H(0, 0);
  solids.push(box(10, 3.6, 7, WOOD, 0, SY + 1.5, 0));
  addBox(0, 0, 10.4, 7.4);
  {
    const rs = new THREE.Shape();
    rs.moveTo(-5.8, 0);
    rs.lineTo(0, 2.2);
    rs.lineTo(5.8, 0);
    rs.lineTo(-5.8, 0);
    const rg = new THREE.ExtrudeGeometry(rs, { depth: 8, bevelEnabled: false });
    rg.translate(0, 0, -4);
    const roof = new THREE.Mesh(rg, SNOW);
    roof.position.y = SY + 3.3;
    roof.castShadow = roof.receiveShadow = true;
    scene.add(roof);
  }
  const winMat = new THREE.MeshStandardMaterial({ color: 0x1a1410, emissive: 0xffa55a, emissiveIntensity: 4 });
  for (const z of [-3.52, 3.52]) for (const x of [-3, 3.2]) box(1.5, 1, 0.08, winMat, x, SY + 1.9, z);
  box(1.1, 2.1, 0.1, DARK, 0.6, SY + 1.05, -3.55);
  {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), winMat);
    bulb.position.set(0.6, SY + 2.5, -3.7);
    scene.add(bulb);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 6, 6), METAL);
    mast.position.set(3, SY + 7, 1);
    mast.castShadow = true;
    scene.add(mast);
    for (const [x, z, s] of [
      [-5.4, -2, 1],
      [5.3, 1.5, 1.3],
      [-2, 4, 1.1],
    ]) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), SNOW);
      p.scale.set(s * 1.4, s * 0.45, s);
      p.position.set(x, SY, z);
      p.receiveShadow = true;
      scene.add(p);
    }
  }
  const CHX = -3,
    CHZ = 1.5,
    CHY = SY + 5.5;
  box(0.6, 1.6, 0.6, mat(0x3b3836, { roughness: 1 }), CHX, SY + 4.65, CHZ);
  box(0.74, 0.12, 0.74, SNOW, CHX, SY + 5.48, CHZ);
  addSmoke(CHX, CHY, CHZ);
  const porch = new THREE.PointLight(0xffa860, 9, 16, 2);
  porch.position.set(0.6, SY + 2.4, -4.1);
  scene.add(porch);
  // fake window light spilling onto the snow (cheaper than more real lights)
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowTex,
    color: 0xff9a50,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    opacity: 0.35,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  lowHide.push(poolMat);
  for (const z of [-4.7, 4.7])
    for (const x of [-3, 3.2]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.4).rotateX(-PI / 2), poolMat);
      p.position.set(x, H(x, z) + 0.06, z);
      scene.add(p);
    }
  // generator shed
  const DY = H(18, -60);
  solids.push(box(5, 3, 4, WOOD, 18, DY + 1.2, -62));
  addBox(18, -62, 5.2, 4.2);
  box(5.6, 0.25, 4.6, SNOW, 18, DY + 2.8, -62);
  const gen = new THREE.Group();
  gen.position.set(18, DY, -57.5);
  scene.add(gen);
  box(1.6, 1, 1, mat(0x4d5226), 0, 0.5, 0, gen);
  box(0.2, 0.7, 0.2, METAL, 0.55, 1.3, 0, gen);
  const genLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 6),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2a1a).multiplyScalar(4) }),
  );
  genLed.position.set(-0.5, 0.8, 0.51);
  gen.add(genLed);
  circ.push({ x: 18, z: -57.5, r: 1 });
  const shedLight = new THREE.PointLight(0xffc27a, 0, 14, 2);
  shedLight.position.set(18, DY + 2.6, -59.6);
  scene.add(shedLight);
  // transmitter tower
  const TY = H(TX, TZ),
    TH = 34;
  lattice(TX, TZ, TH);
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.25, 10, 8),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xff2010).multiplyScalar(8) }),
  );
  beacon.position.set(TX, TY + TH + 0.3, TZ);
  scene.add(beacon);
  const beaconSpr = glowSpr(0xff3020, 9);
  beaconSpr.material.fog = false;
  beaconSpr.position.copy(beacon.position);
  scene.add(beaconSpr);
  const xmit = new THREE.Group();
  xmit.position.set(XX, H(XX, XZ), XZ);
  xmit.rotation.y = 0.6;
  scene.add(xmit);
  solids.push(box(1.4, 1.9, 0.9, mat(0x3a3f44, { metalness: 0.4, roughness: 0.6 }), 0, 0.95, 0, xmit));
  const xLed = new THREE.MeshStandardMaterial({ color: 0x111111, emissive: 0x40ffb0, emissiveIntensity: 5 });
  box(0.9, 0.35, 0.05, xLed, 0, 1.45, 0.46, xmit);
  circ.push({ x: XX, z: XZ, r: 1 });
  // footprints: the trail to the body, revealed late
  const PRINTS = [
    [-33, -128],
    [-46, -137],
    [-57, -149],
  ];
  const fpPos = [];
  {
    let s = 0;
    for (let k = 0; k < 2; k++) {
      const a = PRINTS[k],
        b = PRINTS[k + 1],
        dx = b[0] - a[0],
        dz = b[1] - a[1],
        L = Math.hypot(dx, dz);
      for (let d = 0; d < L; d += 0.75) {
        const t = d / L,
          side = (s++ % 2 ? 1 : -1) * 0.16;
        fpPos.push([a[0] + dx * t - (dz / L) * side, a[1] + dz * t + (dx / L) * side, Math.atan2(dx, dz)]);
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
  // the body in the snow
  {
    const b = makeFigure({ skin: 0x9c8a7c, cloth: 0x6e2a16, hair: true });
    b.armR.rotation.z = 1.2;
    b.g.position.set(BX, H(BX, BZ) + 0.28, BZ);
    b.g.rotation.set(-PI / 2, 0, 0.4);
    scene.add(b.g);
    const mound = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), SNOW);
    mound.scale.set(0.6, 0.25, 0.9);
    mound.position.set(BX, H(BX, BZ), BZ - 0.3);
    mound.receiveShadow = true;
    scene.add(mound);
    box(0.08, 0.04, 0.16, mat(0x111111), BX + 0.75, H(BX, BZ) + 0.03, BZ - 1.1);
  }
  const bodyLed = glowSpr(0x40ff80, 0.25);
  bodyLed.position.set(BX + 0.75, H(BX, BZ) + 0.08, BZ - 1.15);
  scene.add(bodyLed);
  inter.push({ x: 18, z: -57.5, label: 'Start the generator', on: () => G.stage === 1, use: genStart });
  inter.push({ x: XX, z: XZ, hold: true, on: () => G.stage === 3 });
  inter.push({ x: BX - 0.4, z: BZ - 0.9, label: 'Check the body', on: () => G.stage === 4, use: ending });
  function genStart() {
    genOn = true;
    stationPower = 1;
    powerFlick = 0.8;
    shedLight.intensity = 8;
    genLed.material.color.setRGB(0.2, 4, 0.6);
    sGen();
    beaconOn = true;
    setStage(2);
    wait(1.5);
    line('Radio', "Mara? Mara, it's Dana. I'm up at the old tower.");
    line('Radio', "Please come get me. It's so cold up here.");
    line('Mara', 'Dana died two winters ago.');
    line('Mara', "...So who's on the radio?");
    line('Mara', "The tower light is on. That's where it's coming from.");
  }
  function signalCut() {
    clearEnemies();
    beaconOn = false;
    xLed.emissiveIntensity = 0;
    sCut();
    fp.visible = true;
    setStage(4);
    wait(2);
    line('Mara', "...It's quiet.");
    line('Mara', 'Footprints. Fresh ones, leading away from the tower.');
  }
  function ending() {
    cutscene([BX - 0.4, BZ - 0.9]);
    line('Mara', 'Hello? Are you hurt?');
    line('Mara', "...That's my coat.");
    line('', 'The name tag reads: M. VENN, HARROW RIDGE RELAY.', 3.6);
    line('Radio', "This is Mara Venn. If anyone hears this... it's the sixth.");
    line('Mara', "No. It's the third. It's December third.");
    line('Radio', "I know. It's always the third when you find me.", 4.5);
    cue(finish);
  }
  return {
    intro() {
      wait(5);
      line('Radio', "...this is Mara Venn. If anyone hears this, it's the sixth. December sixth.");
      line('Radio', "They come out of the fog wearing faces. Don't answer the voices.");
      line('Radio', 'And whatever happens... do not go to the tower.');
      line('Mara', "That's my voice. I never recorded that.");
      cue(() => {
        powerFlick = 1.4;
        stationPower = 0;
        sThunk();
      });
      wait(1.6);
      line('Mara', "Great. Power's out.");
      line('Mara', 'The generator shed is up the trail, north, behind the station.');
      cue(() => setStage(1));
    },
    onStage(s) {
      if (s === 1 && !placed) {
        placed = true;
        spawn('stiller', 11, -33);
      }
    },
    tick() {
      if (G.stage === 2 && Math.hypot(P.pos.x - TX, P.pos.z - TZ) < 14) {
        setStage(3);
        line('Mara', "The transmitter's still running. If I cut it, maybe they stop coming.");
      }
    },
    fx(dt) {
      if (powerFlick > 0) powerFlick -= dt;
      const pw = powerFlick > 0 ? (Math.random() < 0.5 ? 1 : 0.05) : stationPower;
      porch.intensity = 9 * pw;
      winMat.emissiveIntensity = 4 * pw;
      poolMat.opacity = 0.35 * pw;
      beacon.visible = beaconSpr.visible = beaconOn && G.t % 1.6 < 0.8;
      bodyLed.visible = G.t % 1.2 < 0.5;
    },
    hum: () => (genOn ? 0.14 * clamp(1 - Math.hypot(P.pos.x - 18, P.pos.z + 57.5) / 45, 0, 1) : 0),
    hold: { verb: 'cut the signal', half: ['Radio', "Don't, Mara. You did this last time too."], done: signalCut },
    map(x) {
      x.fillStyle = '#2a2420';
      x.fillRect(mx(-5), my(-3.5), 40, 28);
      x.fillRect(mx(15.5), my(-64), 20, 16);
      x.fillRect(mx(17.2), my(-58), 6, 4);
      x.strokeStyle = '#2a2420';
      x.lineWidth = 2;
      x.strokeRect(mx(TX - 2.6), my(TZ - 2.6), 21, 21);
      x.beginPath();
      x.moveTo(mx(TX - 2.6), my(TZ - 2.6));
      x.lineTo(mx(TX + 2.6), my(TZ + 2.6));
      x.moveTo(mx(TX + 2.6), my(TZ - 2.6));
      x.lineTo(mx(TX - 2.6), my(TZ + 2.6));
      x.stroke();
      x.fillStyle = '#2a241e';
      x.font = '15px "Special Elite", monospace';
      x.textAlign = 'center';
      x.fillText('RELAY STATION', mx(0), my(9));
      x.fillText('OLD TRANSMITTER', mx(TX), my(TZ - 6));
      x.textAlign = 'left';
      x.fillText('GENERATOR SHED', mx(22), my(-61));
    },
    mapDyn(x) {
      if (fp.visible) {
        x.fillStyle = '#6b1a12';
        for (const [a, b] of fpPos) x.fillRect(mx(a) - 1.5, my(b) - 1.5, 3, 3);
      }
    },
  };
}
