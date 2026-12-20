// Behaviours, part 3: apparatus for the OCR and Edexcel practicals, a two-channel
// oscilloscope, and a beaker that can be heated, boiled and filled with ice.
import * as THREE from 'three';
import { BEHAVIOURS } from './behaviours.js';
import { markDirty } from './render.js';

const G = 9.81;
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FRONT = [0, 0, 1];
const BOARD = [{ id: 'a', pos: [-0.041, 0.032, 0], label: 'anode (+)' }, { id: 'b', pos: [0.041, 0.032, 0], label: 'cathode (−)' }];
const SPEED_OF_SOUND = 343;
const ROD = { L: 1.0, v: 5100 }; // steel

// ------------------------------------------------------------- beaker
const INS_H = { none: 0.55, newspaper: 0.38, bubble: 0.31, cotton: 0.24, foam: 0.18 }; // W/K
const INS_NAMES = { none: 'No insulation', newspaper: 'Newspaper', bubble: 'Bubble wrap', cotton: 'Cotton wool', foam: 'Foam' };
const INS_COL = { newspaper: 0xd8d2c0, bubble: 0xdfeef6, cotton: 0xf7f5ee, foam: 0xe9a64b };

function heaterPower(item, w) {
  const h = w.occupant(item, 'heater');
  return h ? Math.abs((h.elec?.main?.I || 0) * (h.elec?.main?.V || 0)) : 0;
}

BEHAVIOURS.beaker = {
  plug: { types: ['pan'], offset: [0, 0, 0] },
  mass: (it) => 120 + it.state.water + it.state.ice,
  init: () => ({ T: 20, water: 150, ice: 0, ins: 'none', lid: false }),
  sockets: () => [
    { id: 'thermo', type: 'thermoHole', pos: [0.014, 0.008, 0.008] },
    { id: 'heater', type: 'heaterHole', pos: [-0.014, 0.006, 0.006] },
    { id: 'probe', type: 'probe', pos: [0.0, 0.101, 0.0] },
  ],
  mount(it) {
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.09, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }));
    wrap.position.y = 0.047; wrap.castShadow = true; wrap.visible = false;
    const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.004, 36), new THREE.MeshStandardMaterial({ color: 0xc9b98f, roughness: 0.9 }));
    lid.position.y = 0.099; lid.visible = false;
    const ice = new THREE.Group();
    const iceM = new THREE.MeshStandardMaterial({ color: 0xeaf6ff, transparent: true, opacity: 0.8, roughness: 0.2 });
    for (let i = 0; i < 14; i++) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.012, 0.014), iceM);
      const a = i * 2.4, r = 0.012 + (i % 3) * 0.007;
      c.position.set(Math.cos(a) * r, 0.008 + Math.floor(i / 5) * 0.012, Math.sin(a) * r);
      c.rotation.set(i, i * 0.7, 0);
      ice.add(c);
    }
    it.obj.add(wrap, lid, ice);
    Object.assign(it.rt, { wrap, lid, iceG: ice });
  },
  apply(it) {
    const s = it.state;
    it.rt.wrap.visible = !!INS_COL[s.ins];
    if (INS_COL[s.ins]) it.rt.wrap.material.color.setHex(INS_COL[s.ins]);
    it.rt.lid.visible = s.lid;
  },
  update(it, w, dt) {
    const s = it.state;
    const C = s.water * 4.18 + s.ice * 2.1 + 100;
    const h = (INS_H[s.ins] ?? 0.55) * (s.lid ? 0.72 : 1);
    let dE = (heaterPower(it, w) + h * (20 - s.T)) * dt;
    if (s.ice > 0 && s.T >= 0 && dE > 0) { const melt = Math.min(s.ice, dE / 334); s.ice -= melt; s.water += melt; s.T = 0; dE -= melt * 334; }
    if (s.T >= 100 && dE > 0 && s.water > 0) { s.water = Math.max(0, s.water - dE / 2260); s.T = 100; return; }
    s.T = Math.min(100, s.T + dE / C);
    if (s.ice > 0 && s.T > 0) s.T = 0;
  },
  frame(it) {
    const s = it.state;
    it.obj.userData.setLevel?.((s.water + s.ice * 0.9) / 250);
    it.rt.iceG.children.forEach((c, i) => { c.visible = s.ice > i * 11; });
    const boil = s.T >= 99.9 && s.water > 0;
    if (boil !== it.rt.boil) { it.rt.boil = boil; markDirty(); }
  },
  busy: (it) => it.rt.boil || Math.abs(it.state.T - (it.rt.drawnT ?? -99)) > 0.2 && ((it.rt.drawnT = it.state.T), true),
  controls: (it) => [
    {
      type: 'buttons', items: [
        { label: 'Hot water (80 °C)', primary: true, run: () => Object.assign(it.state, { T: 80, water: 150, ice: 0 }) },
        { label: 'Cold water (20 °C)', run: () => Object.assign(it.state, { T: 20, water: 150, ice: 0 }) },
        { label: 'Crushed ice (−10 °C)', run: () => Object.assign(it.state, { T: -10, water: 0, ice: 150 }) },
        { label: 'Ice and water (0 °C)', run: () => Object.assign(it.state, { T: 0, water: 120, ice: 30 }) },
        { label: 'Add a little hot water', run: () => { const s = it.state; s.T = Math.min(95, s.T + (s.ice > 0 ? 0 : 8)); s.ice = Math.max(0, s.ice - 15); s.water = Math.min(240, s.water + 10); } },
      ],
    },
    { type: 'select', key: 'ins', label: 'Insulation around the beaker', options: Object.entries(INS_NAMES) },
    { type: 'toggle', key: 'lid', label: 'Cardboard lid' },
  ],
  readout: (it) => `${it.state.ice > 0 ? `About ${Math.round(it.state.ice)} g of ice and ` : ''}${Math.round(it.state.water)} g of water${it.state.T >= 99.9 ? ' — <b>boiling</b>' : ''}.`,
};

// the thermistor can be put in the water (probe socket)
const therm = BEHAVIOURS.thermistor;
therm.plug = { types: ['probe'], offset: [0, 0, 0] };
therm.rest = {};
therm.hang = {}; // rests across the top of the beaker with the bead in the water
const thermCircuit = therm.circuit;
therm.circuit = (it, w) => {
  const p = it.parent && w.get(it.parent.uid);
  const T = p?.state.T ?? it.state.T;
  return [{ type: 'R', a: 'a', b: 'b', R: 4700 * Math.exp(3950 * (1 / (T + 273.15) - 1 / 298.15)) }];
};
therm.controls = (it) => (it.parent ? [] : [{ type: 'range', key: 'T', label: 'Temperature around the thermistor', min: 0, max: 100, step: 1, fmt: (v) => `${v} °C` }]);
therm.readout = (it) => (it.parent ? 'In the water bath — it is at the temperature of the water.' : '');
void thermCircuit;

// -------------------------------------------------------------- viscosity
const ETA = 1.4, RHO_F = 1260, RHO_S = 7800;
BEHAVIOURS.viscosityTube = {
  init: () => ({ d: 3, bandA: 0.45, bandB: 0.15, y: -1, v: 0, dropping: false }),
  frame(it) { const s = it.state; it.obj.userData.set(s.y, s.bandA, s.bandB, s.d / 2000); },
  update(it, w, dt) {
    const s = it.state;
    if (!s.dropping) return;
    const r = s.d / 2000;
    const vt = (2 * r * r * G * (RHO_S - RHO_F)) / (9 * ETA);
    const tau = (RHO_S * (4 / 3) * PI * r ** 3) / (6 * PI * ETA * r);
    s.v += (vt - s.v) * Math.min(1, dt / Math.max(tau, 1e-4));
    s.y -= s.v * dt;
    if (s.y <= it.obj.userData.bottom) { s.y = it.obj.userData.bottom; s.dropping = false; }
  },
  busy: (it) => it.state.dropping,
  controls: (it) => [
    { type: 'select', key: 'd', label: 'Ball bearing', num: true, options: [2, 3, 4, 5].map((d, i) => [d, `Ball ${'ABCD'[i]}${i === 0 ? ' (smallest)' : i === 3 ? ' (largest)' : ''}`]) },
    { type: 'range', key: 'bandA', label: 'Upper rubber band', min: 0.2, max: 0.55, step: 0.005, fmt: () => 'read the scale' },
    { type: 'range', key: 'bandB', label: 'Lower rubber band', min: 0.05, max: 0.4, step: 0.005, fmt: () => 'read the scale' },
    { type: 'buttons', items: [{ label: 'Drop a ball bearing in', primary: true, disabled: it.state.dropping, run: () => Object.assign(it.state, { y: it.obj.userData.top, v: 0, dropping: true }) }] },
  ],
  readout: () => 'Liquid: glycerol (density 1260 kg/m³). Ball bearings: steel (density 7800 kg/m³).',
};

// ------------------------------------------------------- sound: speaker & mic
BEHAVIOURS.loudspeaker = {
  terminals: [{ id: '+', pos: [-0.02, 0.131, -0.02] }, { id: '-', pos: [-0.02, 0.131, 0.02] }],
  circuit: () => [{ type: 'R', a: '+', b: '-', R: 8 }],
  frame(it, w) { const d = w.acDrive(it, '+', '-'); it.rt.f = d?.f || 0; it.rt.amp = d?.amp || 0; },
};

BEHAVIOURS.microphone = {
  terminals: [{ id: '+', pos: [0.025, 0.028, 0.018], label: 'signal' }, { id: '-', pos: [0.025, 0.028, -0.018], label: 'ground' }],
  frame(it, w) {
    const head = it.obj.localToWorld(V(-0.025, 0.065, 0));
    let sig = null;
    for (const sp of w.all('loudspeaker')) {
      if (!sp.rt.f) continue;
      const cone = sp.obj.localToWorld(V(0.045, 0.065, 0));
      const d = cone.distanceTo(head);
      const amp = Math.min(2, (0.35 * sp.rt.amp) / (1 + d / 0.08));
      sig = { f: sp.rt.f, amp, phase: (2 * PI * sp.rt.f * d) / SPEED_OF_SOUND, decay: 0 };
    }
    for (const rod of w.all('metalRod')) {
      const ring = rod.rt.ring || 0;
      if (ring < 0.01) continue;
      const ends = [V(0.5, 0, 0), V(-0.5, 0, 0)].map((p) => rod.obj.localToWorld(p));
      const d = Math.min(...ends.map((e) => e.distanceTo(head)));
      if (d > 0.35) continue;
      sig = { f: ROD.v / (2 * ROD.L), amp: (0.8 * ring) / (1 + d / 0.05), phase: 0, decay: 0 };
    }
    it.rt.sig = sig;
  },
};

// ------------------------------------------------------- two-channel scope
function channel(w, osc, p, n, colour) {
  const np = w.net(osc, p), nn = w.net(osc, n);
  if (np < 0 || nn < 0) return null;
  const ac = w.acDrive(osc, p, n);
  if (ac) return { f: ac.f, amp: ac.amp * ac.sign, phase: 0, color: colour };
  for (const sc of w.all('searchCoil')) {
    const a = w.net(sc, 'a'), b = w.net(sc, 'b');
    if (np !== nn && ((np === a && nn === b) || (np === b && nn === a))) return { f: sc.rt.f || 0, amp: (sc.rt.emf || 0) * (np === a ? 1 : -1), phase: 0, color: colour };
  }
  for (const m of w.all('microphone')) {
    const a = w.net(m, '+'), b = w.net(m, '-');
    if (np !== nn && ((np === a && nn === b) || (np === b && nn === a))) {
      const s = m.rt.sig;
      return s ? { f: s.f, amp: s.amp * (np === a ? 1 : -1), phase: s.phase, color: colour } : { f: 0, amp: 0, color: colour };
    }
  }
  if (np === nn) return null;
  return { f: 0, amp: 0, dc: w.volts(osc, p, n), color: colour };
}

BEHAVIOURS.oscilloscope = {
  terminals: [
    { id: 'Y+', pos: [0.05, 0.022, 0.146], dir: FRONT, label: 'channel 1' }, { id: 'Y-', pos: [0.075, 0.022, 0.146], dir: FRONT, label: 'channel 1 ground' },
    { id: 'Y2+', pos: [0.105, 0.022, 0.146], dir: FRONT, label: 'channel 2' }, { id: 'Y2-', pos: [0.13, 0.022, 0.146], dir: FRONT, label: 'channel 2 ground' },
  ],
  init: () => ({ tb: 5, vd: 1, vd2: 1 }),
  circuit: () => [{ type: 'R', a: 'Y+', b: 'Y-', R: 1e6 }, { type: 'R', a: 'Y2+', b: 'Y2-', R: 1e6, key: 'ch2' }],
  frame(it, w, dtReal) {
    it.rt.acc = (it.rt.acc || 0) + dtReal;
    if (it.rt.acc < 0.1) return;
    it.rt.acc = 0;
    const s = it.state;
    const ch = [channel(w, it, 'Y+', 'Y-', '#6dffb0'), channel(w, it, 'Y2+', 'Y2-', '#ffd24a')];
    const traces = ch.map((c, i) => {
      if (!c) return null;
      const vd = i ? s.vd2 : s.vd;
      return { cycles: (c.f * 10 * s.tb) / 1000, amp: c.amp / (4 * vd), offset: (c.dc || 0) / (4 * vd), phase: c.phase || 0, color: c.color };
    });
    const key = JSON.stringify(traces);
    if (key !== it.rt.key) { it.rt.key = key; it.obj.userData.setTraces(traces); markDirty(); }
  },
  controls: () => [
    { type: 'select', key: 'tb', label: 'Time-base (per division)', num: true, options: [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].map((v) => [v, `${v} ms/div`]) },
    { type: 'select', key: 'vd', label: 'Channel 1 (green) Y-gain', num: true, options: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].map((v) => [v, `${v} V/div`]) },
    { type: 'select', key: 'vd2', label: 'Channel 2 (yellow) Y-gain', num: true, options: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].map((v) => [v, `${v} V/div`]) },
  ],
  readout: () => 'The screen is 10 divisions across and 8 high. Channel 1 is green, channel 2 is yellow.',
};

// -------------------------------------------------------------- metal rod
BEHAVIOURS.metalRod = {
  plug: { types: ['clamp'], offset: [0, 0, 0] },
  hang: { y: PI / 2 },
  update(it, w, dt) { if (it.rt.ring) it.rt.ring *= Math.exp(-dt / 1.2); },
  controls: (it, w) => [{
    type: 'buttons', items: [{
      label: 'Strike the end with the hammer', primary: true, disabled: !w.find('hammer'), title: 'Put a hammer on the bench first',
      run: () => { it.rt.ring = 1; },
    }],
  }],
  readout: (it) => (it.rt.ring > 0.05 ? 'Ringing…' : 'Clamp it at its centre, then strike one end.'),
};
BEHAVIOURS.hammer = {};

// --------------------------------------------------------------- collisions
const BALL_R = 0.0125;
function simulateCollision(s) {
  const mA = 0.0335, mB = s.mB === 'heavy' ? 0.067 : 0.0335, e = 0.92, frames = 30, dtF = 0.04;
  const off = s.b * 2 * BALL_R;
  let A = { x: -0.27, z: -off, vx: s.u, vz: 0 }, B = { x: 0.03, z: 0, vx: 0, vz: 0 };
  const dotsA = [], dotsB = [], rows = [];
  let hit = false;
  const sub = 40;
  for (let f = 0; f < frames; f++) {
    dotsA.push([A.x, A.z]); dotsB.push([B.x, B.z]);
    rows.push([+(f * dtF).toFixed(2), +(A.x * 100 + 30).toFixed(1), +(A.z * 100 + 22.5).toFixed(1), +(B.x * 100 + 30).toFixed(1), +(B.z * 100 + 22.5).toFixed(1)]);
    for (let k = 0; k < sub; k++) {
      const dt = dtF / sub;
      for (const b of [A, B]) {
        const sp = Math.hypot(b.vx, b.vz);
        if (sp > 0) { const dec = Math.min(sp, 0.02 * dt); b.vx -= (b.vx / sp) * dec; b.vz -= (b.vz / sp) * dec; }
        b.x += b.vx * dt; b.z += b.vz * dt;
      }
      const dx = B.x - A.x, dz = B.z - A.z, d = Math.hypot(dx, dz);
      if (!hit && d <= 2 * BALL_R) {
        hit = true;
        const nx = dx / d, nz = dz / d;
        const vrel = (A.vx - B.vx) * nx + (A.vz - B.vz) * nz;
        const J = ((1 + e) * vrel) / (1 / mA + 1 / mB);
        A.vx -= (J / mA) * nx; A.vz -= (J / mA) * nz; B.vx += (J / mB) * nx; B.vz += (J / mB) * nz;
      }
    }
  }
  return { dotsA, dotsB, rows };
}

BEHAVIOURS.collisionTable = {
  init: () => ({ b: 0.4, u: 0.45, mB: 'same', rows: [], dotsA: [], dotsB: [] }),
  apply(it) { it.obj.userData.draw(it.state.dotsA, it.state.dotsB); const s = it.state; it.obj.userData.setBalls(s.dotsA.at(-1) || [-0.27, -s.b * 0.025], s.dotsB.at(-1) || [0.03, 0]); },
  frame(it, w, dtReal) {
    const a = it.rt.anim;
    if (!a) return;
    a.t += dtReal;
    const f = Math.min(a.res.dotsA.length - 1, Math.floor(a.t / 0.04));
    const k = Math.min(1, (a.t - f * 0.04) / 0.04);
    const lerp = (arr) => { const p = arr[f], q = arr[Math.min(arr.length - 1, f + 1)]; return [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]; };
    it.obj.userData.setBalls(lerp(a.res.dotsA), lerp(a.res.dotsB));
    if (a.t >= a.res.dotsA.length * 0.04) {
      Object.assign(it.state, { rows: a.res.rows, dotsA: a.res.dotsA, dotsB: a.res.dotsB });
      it.rt.anim = null;
      it.obj.userData.draw(it.state.dotsA, it.state.dotsB);
      w.changed('state');
    }
  },
  busy: (it) => !!it.rt.anim,
  controls: (it) => [
    { type: 'range', key: 'b', label: 'How far off-centre the collision is', min: 0, max: 0.9, step: 0.05, fmt: (v) => `${Math.round(v * 100)}% of a ball width` },
    { type: 'range', key: 'u', label: 'Release height on the ramp (sets the speed)', min: 0.25, max: 0.7, step: 0.05, fmt: (v) => `${Math.round(v * 20)} cm` },
    { type: 'select', key: 'mB', label: 'Target ball', options: [['same', 'Same mass as ball A (33.5 g)'], ['heavy', 'Twice the mass (67 g)']] },
    { type: 'buttons', items: [{ label: 'Roll ball A and record video', primary: true, disabled: !!it.rt.anim, run: () => { it.rt.anim = { t: 0, res: simulateCollision(it.state) }; it.state.rows = []; it.state.dotsA = []; it.state.dotsB = []; it.obj.userData.draw(); } }] },
  ],
  readout: (it) => {
    const rows = it.state.rows;
    if (!rows.length) return 'Record a video to get the positions of both balls in each frame (25 frames per second). Ball A is red, ball B is blue.';
    return `<b>Video analysis</b> — positions in cm from the bottom-left corner:<div class="frames"><table class="mini"><tr><td>t (s)</td><td>A x</td><td>A y</td><td>B x</td><td>B y</td></tr>${rows.map((r) => `<tr>${r.map((v) => `<td>${v}</td>`).join('')}</tr>`).join('')}</table></div>`;
  },
};

// ------------------------------------------------------------------ LED
const LED_NM = { red: 633, amber: 590, yellow: 580, green: 525, blue: 470 };
BEHAVIOURS.led = {
  terminals: BOARD,
  init: () => ({ colour: 'red' }),
  apply(it) { it.obj.userData.setColour(it.state.colour); it.obj.userData.setLabel?.(`${LED_NM[it.state.colour]} nm`); },
  circuit: (it) => {
    const V0 = 1239.8 / LED_NM[it.state.colour];
    return [{ type: 'D', a: 'a', b: 'b', shift: V0 - 0.78 }, { type: 'R', a: 'a', b: 'b', R: 1e9, key: 'leak' }];
  },
  frame(it) {
    const I = it.elec?.main?.I || 0;
    const glow = Math.max(0, Math.min(1, (I - 2e-5) / 5e-3));
    if (Math.abs(glow - (it.rt.glow ?? -1)) > 0.01) { it.rt.glow = glow; it.obj.userData.setGlow(glow); markDirty(); }
  },
  controls: () => [{ type: 'select', key: 'colour', label: 'LED colour', options: Object.entries(LED_NM).map(([k, nm]) => [k, `${k[0].toUpperCase() + k.slice(1)} (${nm} nm)`]) }],
};

// --------------------------------------------------------------- absorber
BEHAVIOURS.absorber = {
  init: () => ({ mat: 'lead', mm: 5 }),
  apply(it) { it.obj.userData.set(it.state.mat, it.state.mm); },
  controls: () => [
    { type: 'select', key: 'mat', label: 'Absorber', options: [['lead', 'Lead'], ['aluminium', 'Aluminium'], ['paper', 'Paper']] },
    { type: 'range', key: 'mm', label: 'Thickness', min: 0, max: 30, step: 1, fmt: (v) => `${v} mm` },
  ],
};

// ----------------------------------------------------------- pressure law
BEHAVIOURS.pressureLaw = {
  init: () => ({ water: 20, gas: 20 }),
  update(it, w, dt) {
    const s = it.state;
    s.water += (20 - s.water) * dt / 900;
    s.gas += (s.water - s.gas) * Math.min(1, dt / (it.rt.stir > 0 ? 6 : 25));
    if (it.rt.stir > 0) it.rt.stir -= dt;
  },
  frame(it) { const s = it.state; it.obj.userData.set(101.3 * (s.gas + 273.15) / 293.15, s.water); },
  busy: (it) => Math.abs(it.state.gas - it.state.water) > 0.05,
  controls: (it) => [{
    type: 'buttons', items: [
      { label: 'Add hot water', primary: true, disabled: it.state.water > 92, run: () => { it.state.water += (98 - it.state.water) * 0.25; } },
      { label: 'Add ice', disabled: it.state.water < 2, run: () => { it.state.water = Math.max(0.5, it.state.water - 8); } },
      { label: 'Stir', run: () => { it.rt.stir = 5; } },
    ],
  }],
  readout: () => 'Read the pressure on the gauge and the temperature on the thermometer. Stir and wait before each reading.',
};

// ------------------------------------------------------------ plane mirror
BEHAVIOURS.planeMirror = { ...BEHAVIOURS.glassBlock };

// ------------------------------------------------------------ unknown mass
BEHAVIOURS.unknownMass = { plug: { types: ['hook'], offset: [0, 0, 0] }, mass: (it) => it.state.m || 340 };

// --------------------------------------------------------------- ohmmeter
/** Measures resistance with its own 1 V source behind 1 kΩ. */
BEHAVIOURS.ohmmeter = {
  terminals: BEHAVIOURS.ammeter.terminals,
  circuit: () => [{ type: 'V', p: '+', n: '-', V: 1, r: 1000 }],
  frame(it) {
    const { I = 0, V: pd = 0 } = it.elec?.main || {};
    const R = Math.abs(I) < 1e-8 ? Infinity : pd / I;
    const t = !(R < 2e6) ? 'OL' : R >= 1000 ? `${(+(R / 1000).toPrecision(3))} kΩ` : `${+Math.max(0, R).toPrecision(3)} Ω`;
    if (it.rt.lastText !== t) { it.rt.lastText = t; it.rt.R = R; it.obj.userData.setText(t); markDirty(); }
  },
  readout: () => 'Only use it on a component that is disconnected from any supply.',
};

// ----------------------------------------------------------- LDR and lamps
/** Illuminance at an LDR in lux: the room light plus any lit filament lamps nearby. */
export function luxAt(it, w) {
  let lux = 10 ** ((3 * it.state.light) / 100);
  const here = it.obj.localToWorld(V(0, 0.05, 0));
  for (const l of w.all('filamentLamp')) {
    const P = Math.abs((l.elec?.main?.I || 0) * (l.elec?.main?.V || 0));
    if (P < 0.3) continue;
    const d = l.obj.localToWorld(V(0, 0.058, 0)).distanceTo(here);
    lux += (30 * (P / 3) ** 2) / (4 * PI * Math.max(0.02, d) ** 2);
  }
  return lux;
}
BEHAVIOURS.ldr.circuit = (it, w) => [{ type: 'R', a: 'a', b: 'b', R: 400 + 2e5 * luxAt(it, w) ** -0.8 }];
BEHAVIOURS.ldr.controls = () => [{ type: 'range', key: 'light', label: 'Room light', min: 0, max: 100, step: 1, fmt: (v) => (v < 5 ? 'blinds closed' : v > 95 ? 'very bright' : `${v}%`) }];

// ------------------------------------------------------------ protactinium
export const PA_HALF_LIFE = 70;
BEHAVIOURS.protactinium = {
  init: () => ({ A: 0 }),
  update(it, w, dt) { it.state.A *= 2 ** (-dt / (it.state.half || PA_HALF_LIFE)); },
  controls: (it) => [{ type: 'buttons', items: [{ label: 'Shake the bottle', primary: true, run: () => { it.state.A = 100; } }] }],
  readout: (it) => (it.state.A > 1 ? 'The top layer contains protactinium-234, which is decaying.' : 'Shake it to move fresh protactinium into the top layer.'),
};
