// Behaviours, part 2: dynamics (trolley, runway, light gates, data logger), newton meter,
// density, insulation, refraction tracing and infrared. Merged into BEHAVIOURS.
import * as THREE from 'three';
import { BEHAVIOURS, hangingMass, massOf } from './behaviours.js';
import { markDirty } from './render.js';

const G = 9.81;
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * PI * v); };
const lcdText = (item, t) => { if (item.rt.lastText !== t) { item.rt.lastText = t; item.obj.userData.setText?.(t); markDirty(); } };
export const MU = 0.015; // rolling friction coefficient of the trolley

const INSULATION = {
  none: ['No insulation', 0.0009, null],
  newspaper: ['Newspaper', 0.00062, 0xd8d2c0],
  bubble: ['Bubble wrap', 0.0005, 0xdfeef6],
  cotton: ['Cotton wool', 0.00038, 0xf7f5ee],
  foam: ['Foam', 0.0003, 0xe9a64b],
};

Object.assign(BEHAVIOURS, {
  // --------------------------------------------------------- newton meter
  newtonMeter: {
    rest: { x: -PI / 2 },
    plug: { types: ['clamp'], offset: [0, 0, 0] },
    init: () => ({ max: 10 }),
    apply(it) { it.obj.userData.setMax(it.state.max); },
    sockets: (it) => [{ id: 'hook', type: 'hook', pos: [0, it.obj.userData.hookY ?? -0.24, 0] }],
    frame(it, w) {
      const F = it.parent ? hangingMass(w, it, 'hook') * G : 0;
      it.obj.userData.setForce(F);
      if (F > it.state.max * 1.05 && !it.rt.warned) { it.rt.warned = true; w.warn(`That's more than the newton meter's ${it.state.max} N range — use a bigger range so the spring isn't damaged.`); }
      if (F < it.state.max) it.rt.warned = false;
    },
    controls: () => [{ type: 'select', key: 'max', label: 'Range', num: true, options: [[1, '0 – 1 N'], [5, '0 – 5 N'], [10, '0 – 10 N']] }],
  },

  // -------------------------------------------------------------- runway
  ramp: {
    init: () => ({ angle: 2 }),
    apply(it) { it.obj.userData.setAngle(it.state.angle); },
    sockets: (it, w) => {
      const occ = w.occupant(it, 'deck');
      return [{ id: 'deck', type: 'ramp', pos: it.obj.userData.deckPoint(occ ? occ.state.s : 0.12) }];
    },
    controls: () => [{ type: 'range', key: 'angle', label: 'Angle of the runway', min: 0, max: 10, step: 0.1, fmt: (v) => `${v.toFixed(1)}°` }],
  },

  trolley: {
    plug: { types: ['ramp', 'pan'], offset: [0, 0, 0] },
    hang: (it, w) => { const r = w.get(it.parent.uid); return { z: -((r?.state.angle || 0) * PI) / 180 }; },
    terminals: [{ id: 'hook', pos: [0.112, 0.034, 0], kind: 'mech', label: 'hook' }],
    init: () => ({ load: 0, s: 0.12, s0: 0.12, v: 0, moving: false }),
    mass: (it) => 500 + 100 * it.state.load,
    apply(it) { it.obj.userData.setLoad(it.state.load); },
    onAttach(it) { it.state.s = it.state.s0 = 0.12; it.state.v = 0; it.state.moving = false; },
    onDetach(it) { it.state.moving = false; it.state.v = 0; },
    update(it, w, dt) {
      const s = it.state;
      if (!s.moving) return;
      const on = it.parent ? w.get(it.parent.uid) : null, ramp = on?.type === 'ramp' ? on : null;
      if (on && !ramp) { s.moving = false; s.v = 0; return; } // sitting on a balance
      const theta = ramp ? (ramp.state.angle * PI) / 180 : 0;
      const M = 0.5 + 0.1 * s.load;
      // a string over a pulley pulls the trolley along
      const lead = w.leads.find((l) => l.kind === 'mech' && (l.a.uid === it.uid || l.b.uid === it.uid));
      const pulley = lead && w.get(lead.a.uid === it.uid ? lead.b.uid : lead.a.uid);
      const mh = pulley?.type === 'benchPulley' ? hangingMass(w, pulley, 'hook') : 0;
      const drive = M * G * Math.sin(theta) + mh * G;
      const friction = MU * M * G * Math.cos(theta);
      let F = drive - (s.v > 0 || drive > friction ? friction : drive);
      const a = F / (M + mh);
      s.v = Math.max(0, s.v + a * dt);
      const prev = s.s;
      s.s += s.v * dt;
      // limits: end of the runway, edge of the bench, or the hanger reaching the floor
      const maxS = ramp ? ramp.obj.userData.length - 0.11 : s.s0 + 0.9;
      if (s.s >= maxS || s.s - s.s0 > 0.8) { s.s = Math.min(maxS, s.s0 + 0.8); s.v = 0; s.moving = false; }
      if (!ramp) {
        const d = s.s - prev;
        const dir = V(1, 0, 0).applyAxisAngle(V(0, 1, 0), it.yaw || 0);
        it.obj.position.addScaledVector(dir, d);
        const e = w.edges;
        if (it.obj.position.x > e.x1 - 0.1 || it.obj.position.x < e.x0 + 0.1 || it.obj.position.z > e.z1 - 0.06 || it.obj.position.z < e.z0 + 0.06) { s.moving = false; s.v = 0; }
      } else w.updateAttached(it);
      it.obj.updateMatrixWorld(true);
      // light gates see the card pass
      for (const gate of w.all('lightGate')) senseGate(gate, it, w, dt);
    },
    controls: (it, w) => [
      { type: 'range', key: 'load', label: '100 g masses on the trolley', min: 0, max: 6, step: 1, fmt: (v) => `${v}` },
      {
        type: 'buttons', items: [
          { label: 'Let go', primary: true, disabled: it.state.moving, run: () => { it.state.s0 = it.state.s; it.state.v = 0; it.state.moving = true; it.rt.home = it.obj.position.clone(); } },
          { label: 'Back to the start', disabled: it.state.moving, run: () => {
            if (it.parent) { it.state.s = 0.12; it.state.s0 = 0.12; w.updateAttached(it); }
            else if (it.rt.home) { it.obj.position.copy(it.rt.home); it.state.s = it.state.s0; }
            it.state.v = 0;
          } },
          { label: 'Give it a push', disabled: it.state.moving, run: () => { it.state.s0 = it.state.s; it.state.v = 0.45; it.state.moving = true; it.rt.home = it.obj.position.clone(); } },
        ],
      },
    ],
    readout: (it) => (it.state.moving ? 'Moving…' : ''),
  },

  lightGate: {
    terminals: [{ id: 'sig', pos: [0, 0.32, 0.05], kind: 'signal', label: 'signal' }],
    init: () => ({ h: 0.1 }),
    apply(it) { it.obj.userData.setHeight(it.state.h); },
    frame(it) { it.obj.userData.beam.material.color.setHex(it.rt.blocked ? 0x330000 : 0xff2a1a); },
    controls: () => [{ type: 'range', key: 'h', label: 'Beam height', min: 0.03, max: 0.28, step: 0.005, fmt: (v) => `${Math.round(v * 1000)} mm` }],
  },

  dataLogger: {
    terminals: [{ id: 'A', pos: [-0.05, 0.014, 0.076], dir: [0, 0, 1], kind: 'signal', label: 'input A' }, { id: 'B', pos: [0.05, 0.014, 0.076], dir: [0, 0, 1], kind: 'signal', label: 'input B' }],
    init: () => ({ card: 10.0 }),
    frame(it, w) {
      const r = loggerResults(it, w);
      lcdText(it, r.a !== null ? `a = ${r.a.toFixed(2)} m/s²` : r.vA !== null ? `v = ${r.vA.toFixed(3)} m/s` : 'READY');
    },
    readout(it, w) {
      const r = loggerResults(it, w);
      const f = (x, u, dp = 3) => (x === null ? '—' : `${x.toFixed(dp)} ${u}`);
      return `<table class="mini"><tr><td>Gate A</td><td>${f(r.dtA, 's')}</td><td>${f(r.vA, 'm/s')}</td></tr>
        <tr><td>Gate B</td><td>${f(r.dtB, 's')}</td><td>${f(r.vB, 'm/s')}</td></tr>
        <tr><td>A → B</td><td colspan="2">${f(r.tAB, 's')}</td></tr>
        <tr><td><b>Acceleration</b></td><td colspan="2"><b>${f(r.a, 'm/s²', 2)}</b></td></tr></table>`;
    },
    controls: (it, w) => [
      { type: 'number', key: 'card', label: 'Card length', min: 1, max: 30, step: 0.1, unit: 'cm' },
      { type: 'buttons', items: [{ label: 'Clear readings', run: () => { it.rt.clearAt = w.t; } }] },
    ],
  },

  // ------------------------------------------------------------- density
  measuringCylinder: {
    plug: { types: ['pan'], offset: [0, 0, 0] },
    init: () => ({ V: 0 }),
    mass: (it) => 92 + it.state.V,
    sockets: () => [{ id: 'sink', type: 'sink', pos: [0, 0.014, 0] }],
    frame(it, w) {
      const o = w.occupant(it, 'sink');
      const vol = it.state.V + (o && it.state.V > 0 ? o.state.vol || BEHAVIOURS[o.type].volume || 0 : 0);
      it.obj.userData.set(Math.min(105, vol));
      if (vol > 100.5 && !it.rt.warned) { it.rt.warned = true; w.warn('The measuring cylinder has overflowed!'); }
      if (vol <= 100) it.rt.warned = false;
    },
    controls: (it) => [{
      type: 'buttons', items: [
        { label: 'Fill to about 50 ml', run: () => { it.state.V = 50 + Math.round(gauss() * 1.5); } },
        { label: '+10 ml', run: () => { it.state.V = Math.min(100, it.state.V + 10); } },
        { label: '+1 ml', run: () => { it.state.V = Math.min(100, it.state.V + 1); } },
        { label: 'Empty it', run: () => { it.state.V = 0; } },
      ],
    }],
    readout: () => 'Read the bottom of the meniscus at eye level.',
  },

  eurekaCan: {
    init: () => ({ full: false }),
    mass: (it) => 160 + (it.state.full ? 420 : 0),
    sockets: () => [{ id: 'sink', type: 'sink', pos: [0, 0.01, 0] }],
    frame(it, w) { it.obj.userData.setLevel(it.state.full ? 0.93 : 0.08); },
    onChildAttach(can, obj, w) {
      if (!can.state.full) return;
      const vol = obj.state.vol || BEHAVIOURS[obj.type].volume || 0;
      const cyl = cylinderUnderSpout(can, w);
      if (cyl) { cyl.state.V = Math.min(105, cyl.state.V + vol - 0.4 + gauss() * 0.3); }
      else w.warn('Water poured out of the spout onto the bench — put a measuring cylinder under the spout first.');
    },
    onChildDetach(can) { can.state.full = false; },
    controls: (it, w) => [{
      type: 'buttons', items: [{
        label: 'Fill it until it drips from the spout', disabled: !!w.occupant(it, 'sink'),
        run: () => {
          it.state.full = true;
          const cyl = cylinderUnderSpout(it, w);
          if (cyl) { cyl.state.V += 4; w.warn('Some of the overflow dripped into the measuring cylinder. Wait for the dripping to stop before putting the cylinder under the spout.'); }
        },
      }],
    }],
    readout: (it) => (it.state.full ? 'Filled to the spout.' : 'Fill it until water drips from the spout, then wait for it to stop.'),
  },

  stone: { plug: { types: ['pan', 'sink'], offset: [0, 0, 0] }, mass: (it) => it.state.m || 52.6, volume: 19.6 },
  metalCube: { plug: { types: ['pan', 'sink'], offset: [0, 0, 0] }, mass: 229.5, volume: 27.0 },

  // ---------------------------------------------------- beaker & insulation
  beaker: {
    plug: { types: ['pan'], offset: [0, 0, 0] },
    mass: 270,
    init: () => ({ T: 20, ins: 'none', lid: false }),
    sockets: () => [{ id: 'thermo', type: 'thermoHole', pos: [0.012, 0.008, 0] }],
    mount(it) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.09, 36, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, side: THREE.DoubleSide }));
      wrap.position.y = 0.047; wrap.castShadow = true; wrap.visible = false;
      const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.041, 0.041, 0.004, 36), new THREE.MeshStandardMaterial({ color: 0xc9b98f, roughness: 0.9 }));
      lid.position.y = 0.099; lid.visible = false;
      it.obj.add(wrap, lid); it.rt.wrap = wrap; it.rt.lid = lid;
    },
    apply(it) {
      const ins = INSULATION[it.state.ins] || INSULATION.none;
      it.rt.wrap.visible = !!ins[2];
      if (ins[2]) it.rt.wrap.material.color.setHex(ins[2]);
      it.rt.lid.visible = it.state.lid;
    },
    update(it, w, dt) {
      const k = (INSULATION[it.state.ins] || INSULATION.none)[1] * (it.state.lid ? 0.72 : 1);
      it.state.T += (20 - it.state.T) * k * dt;
    },
    controls: () => [
      { type: 'buttons', items: [{ label: 'Fill with hot water (80 °C)', primary: true, run: null }] },
      { type: 'select', key: 'ins', label: 'Insulation around the beaker', options: Object.entries(INSULATION).map(([k, v]) => [k, v[0]]) },
      { type: 'toggle', key: 'lid', label: 'Cardboard lid' },
    ],
  },

  // ------------------------------------------------------------ refraction
  glassBlock: {
    init: () => ({ lifted: false }),
    controls: (it, w) => {
      const box = w.all('rayBox').find((r) => r.rt.hit?.block === it.uid);
      return [{
        type: 'buttons', items: [
          { label: 'Mark the rays, then lift the block off', primary: true, disabled: !box || it.state.lifted, title: box ? '' : 'Shine a ray box into the block first', run: () => traceOntoPaper(it, box, w) },
          { label: 'Put the block back on its outline', disabled: !it.state.lifted, run: () => { const h = it.state.home; it.yaw = h.yaw; w.place(it, h.x, h.z); it.state.lifted = false; } },
        ],
      }];
    },
    readout: (it) => (it.state.lifted ? 'The block is off the paper. Use the protractor on the tracing to measure the angles.' : ''),
  },
  tracingSheet: {
    init: () => ({ lines: [], outline: [] }),
    apply(it) { it.obj.userData.draw(it.state); },
    sockets: () => [{ id: 'centre', type: 'protractor', pos: [0, 0.0008, 0] }],
  },
  protractor: { plug: { types: ['protractor'], offset: [0, 0, 0] } },

  // -------------------------------------------------------------- infrared
  leslieCube: {
    init: () => ({ T: 20 }),
    update(it, w, dt) { it.state.T += (20 - it.state.T) * 0.00012 * dt; },
    controls: (it) => [{ type: 'buttons', items: [{ label: 'Fill with very hot water', primary: true, run: () => { it.state.T = 85; } }] }],
    readout: (it) => (it.state.T > 25 ? 'Full of hot water.' : 'Empty (room temperature).'),
  },
  irDetector: {
    frame(it, w, dtReal) {
      it.rt.acc = (it.rt.acc || 0) + dtReal;
      if (it.rt.acc < 0.25) return;
      it.rt.acc = 0;
      const tip = it.obj.localToWorld(V(-0.04, 0.06, 0));
      const look = V(-1, 0, 0).transformDirection(it.obj.matrixWorld);
      let mV = 0;
      for (const cube of w.all('leslieCube')) {
        const c = cube.obj.localToWorld(V(0, cube.obj.userData.centreY, 0));
        const toCube = c.clone().sub(tip);
        const dist = Math.max(0.01, toCube.length() - 0.05);
        const aim = Math.max(0, look.dot(toCube.normalize()));
        const vLocal = cube.obj.worldToLocal(tip.clone()).sub(V(0, cube.obj.userData.centreY, 0)).normalize();
        const faces = [[V(1, 0, 0), 0.97], [V(-1, 0, 0), 0.08], [V(0, 0, 1), 0.75], [V(0, 0, -1), 0.82]];
        let eps = 0;
        for (const [n, e] of faces) eps += e * Math.max(0, n.dot(vLocal)) ** 2;
        const dT4 = (cube.state.T + 273) ** 4 - 293 ** 4;
        mV += (1.8e-11 * eps * dT4 * aim ** 6) / (dist + 0.02) ** 2;
      }
      lcdText(it, `${Math.max(0, mV + gauss() * 0.03).toFixed(1)} mV`);
    },
  },
});

BEHAVIOURS.dataLogger.results = (it, w) => loggerResults(it, w);

// the beaker's fill button needs the item
BEHAVIOURS.beaker.controls = (it) => [
  { type: 'buttons', items: [{ label: 'Fill with hot water (80 °C)', primary: true, run: () => { it.state.T = 80; } }] },
  { type: 'select', key: 'ins', label: 'Insulation around the beaker', options: Object.entries(INSULATION).map(([k, v]) => [k, v[0]]) },
  { type: 'toggle', key: 'lid', label: 'Cardboard lid' },
];

// ---------------------------------------------------------------- helpers

function cylinderUnderSpout(can, w) {
  const sp = can.obj.localToWorld(can.obj.userData.spout.clone());
  return w.all('measuringCylinder').find((c) => !c.parent && Math.hypot(c.obj.position.x - sp.x, c.obj.position.z - sp.z) < 0.04) || null;
}

/** Light-gate timing with sub-step precision: where is the beam relative to the card? */
function senseGate(gate, trolley, w, dt) {
  const beam = gate.obj.localToWorld(V(0, gate.state.h, 0));
  const loc = trolley.obj.worldToLocal(beam.clone());
  const inLine = Math.abs(loc.z) < 0.1 && loc.y > 0.05 && loc.y < 0.1;
  const key = trolley.uid;
  gate.rt.prev = gate.rt.prev || {};
  const prev = gate.rt.prev[key];
  const u = loc.x;
  const inside = inLine && Math.abs(u) <= 0.05;
  if (prev && inLine) {
    const crossTime = (edge) => w.t - dt + dt * Math.min(1, Math.max(0, (edge - prev.u) / (u - prev.u || 1e-9)));
    if (!prev.inside && inside) { gate.rt.tIn = crossTime(prev.u > 0 ? 0.05 : -0.05); gate.rt.tOut = null; }
    if (prev.inside && !inside && gate.rt.tIn != null) {
      gate.rt.tOut = crossTime(u < 0 ? -0.05 : 0.05);
      gate.rt.passes = (gate.rt.passes || []).concat([{ tIn: gate.rt.tIn, tOut: gate.rt.tOut }]).slice(-6);
    }
  }
  gate.rt.blocked = inside;
  gate.rt.prev[key] = { u, inside };
}

function loggerResults(it, w) {
  const L = it.state.card / 100;
  const gate = (id) => w.all('lightGate').find((g) => w.joined(it, id, g, 'sig'));
  const last = (g) => (g?.rt.passes || []).filter((p) => p.tIn >= (it.rt.clearAt ?? -1)).slice(-1)[0] || null;
  const pA = last(gate('A')), pB = last(gate('B'));
  const r = { dtA: null, dtB: null, vA: null, vB: null, tAB: null, a: null };
  if (pA) { r.dtA = pA.tOut - pA.tIn; r.vA = L / r.dtA; }
  if (pB) { r.dtB = pB.tOut - pB.tIn; r.vB = L / r.dtB; }
  if (pA && pB && pB.tIn > pA.tIn) {
    r.tAB = (pB.tIn + pB.tOut) / 2 - (pA.tIn + pA.tOut) / 2;
    r.a = (r.vB - r.vA) / r.tAB;
  }
  return r;
}

function traceOntoPaper(block, box, w) {
  const hit = box.rt.hit;
  const P = hit.point.clone(), n = hit.normal.clone(); n.y = 0; n.normalize();
  const yaw = Math.atan2(n.x, n.z);
  const toLocal = (p) => { const d = p.clone().sub(P); const c = Math.cos(-yaw), s = Math.sin(-yaw); return [+(d.x * c + d.z * s).toFixed(4), +(-d.x * s + d.z * c).toFixed(4)]; };
  const lines = (box.rt.segs || []).slice(0, block.type === 'planeMirror' ? 2 : 3).map(([a, b]) => [toLocal(a), toLocal(b)]);
  // clip the incident ray to the paper (it starts at the ray box)
  const [hx, z0, z1] = block.type === 'planeMirror' ? [0.05, -0.004, 0] : [0.055, -0.0325, 0.0325];
  const outline = [[-hx, z0], [hx, z0], [hx, z1], [-hx, z1]].map(([x, z]) => toLocal(block.obj.localToWorld(V(x, 0, z))));
  for (const s of w.all('tracingSheet')) if (s.state.block === block.uid) w.remove(s);
  const sheet = w.spawn('tracingSheet', { x: P.x, z: P.z, yaw, state: { lines, outline, block: block.uid } });
  sheet.yaw = yaw; w.place(sheet, P.x, P.z);
  block.state.home = { x: block.obj.position.x, z: block.obj.position.z, yaw: block.yaw || 0 };
  block.state.lifted = true;
  const t = V(n.z, 0, -n.x);
  w.place(block, P.x + t.x * 0.28 - n.x * 0.05, P.z + t.z * 0.28 - n.z * 0.05);
  box.state.on = false;
  w.changed('info', 'Rays and outline marked in pencil, and the block lifted off. Now put the protractor on the tracing.');
}

// ------------------------------------------------------------------------------
// "Busy" items keep the scene redrawing every frame while they move or animate.
const busy = {
  spring: (it) => !!it.parent && (Math.abs(it.state.v) > 2e-4 || it.rt.steady),
  pendulum: (it) => !!it.parent && (Math.abs(it.state.om) > 2e-4 || Math.abs(it.state.th) > 2e-4),
  electromagnet: (it) => it.state.ball === 'falling' || it.state.ball === 'releasing',
  trolley: (it) => it.state.moving,
  rippleTank: (it) => it.state.on,
  vibrationGenerator: (it, w) => !!w.acDrive(it, '+', '-'),
  boylesApparatus: (it) => Math.abs(it.state.T - 293) > 0.05,
  charlesApparatus: (it) => Math.abs(it.state.gas - it.state.water) > 0.05,
  thermometer: (it) => { const d = Math.abs(it.state.T - (it.rt.drawnT ?? -99)) > 0.1; if (d) it.rt.drawnT = it.state.T; return d; },
};
for (const [k, fn] of Object.entries(busy)) if (BEHAVIOURS[k]) BEHAVIOURS[k].busy = fn;
