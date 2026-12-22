// How each piece of apparatus behaves in the sandbox: terminals, attachment points,
// controls, circuit elements and physics. Keyed by catalogue id.
import * as THREE from 'three';
import { markDirty } from './render.js';

const G = 9.81;
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * PI * v); };
const poisson = (lam) => {
  if (lam <= 0) return 0;
  if (lam > 30) return Math.max(0, Math.round(lam + Math.sqrt(lam) * gauss()));
  const L = Math.exp(-lam); let k = 0, p = 1;
  do { k++; p *= Math.random(); } while (p > L);
  return k - 1;
};
const fmtOhm = (R) => (R >= 1000 ? `${+(R / 1000).toFixed(1)} kΩ` : `${R} Ω`);

// Terminal positions shared by component boards
const BOARD = [{ id: 'a', pos: [-0.041, 0.032, 0], label: 'left' }, { id: 'b', pos: [0.041, 0.032, 0], label: 'right' }];
const FRONT = [0, 0, 1];

/** Mass (kg) hanging from a socket, following the chain. */
export function hangingMass(w, item, socketId) {
  const c = w.occupant(item, socketId);
  if (!c) return 0;
  let m = (massOf(w, c)) / 1000;
  for (const s of w.sockets(c)) if (s.type === 'hook') m += hangingMass(w, c, s.id);
  return m;
}

/** Mass in grams of an item and anything resting on it. */
/** Grams, for things whose mass isn't part of a practical. */
const HEAVY = { powerSupply: 2400, oscilloscope: 4200, signalGenerator: 1900, ammeter: 320, voltmeter: 320, ohmmeter: 320, dataLogger: 410, digitalTimer: 620, counter: 540, rheostat: 900, clampStand: 1800, beaker: 110, ramp: 2100, stopwatch: 60, laser: 240, rayBox: 380, micrometer: 180, metreRule: 120, ruler30: 22, glassBlock: 190, lightGate: 260, loudspeaker: 350, microphone: 90, cellHolder: 60, fixedResistor: 40, filamentLamp: 45, capacitor: 50, diode: 40, led: 40, thermistor: 40, ldr: 40, switchSPST: 55, switchSPDT: 60, gClamp: 420, hammer: 300, goggles: 70, tracingSheet: 5, setSquare: 14, protractor: 9, thermometer: 18, newtonMeter: 85, screen: 310, leadPot: 1600, leslieCube: 640, planeMirror: 60 };
export function massOf(w, item) {
  const B = w.B(item);
  let m = typeof B.mass === 'function' ? B.mass(item) : B.mass ?? HEAVY[item.type] ?? 0;
  for (const r of w.riders(item, false)) m += massOf(w, r);
  for (const c of w.children(item)) if (c.parent.socket !== 'clamp') m += massOf(w, c);
  return m;
}

const lcdText = (item, t) => { if (item.rt.lastText !== t) { item.rt.lastText = t; item.obj.userData.setText?.(t); markDirty(); } };

// ---------------------------------------------------------------------------
export const BEHAVIOURS = {
  // ------------------------------------------------------------- measuring
  metreRule: {
    plug: { types: ['clamp'], offset: [-0.15, 0.0025, 0] },
    hang: { x: PI / 2, y: 0, z: -PI / 2, order: 'ZXY' },
  },
  ruler30: {
    plug: { types: ['clamp'], offset: [-0.07, 0.0015, 0] },
    hang: { x: PI / 2, y: 0, z: -PI / 2, order: 'ZXY' },
  },

  stopwatch: {
    init: () => ({ running: false, t: 0 }),
    update(it, w, dt) { if (it.state.running) it.state.t += dt; },
    frame(it) {
      const t = it.state.t, m = Math.floor(t / 60), s = t - m * 60;
      lcdText(it, `${String(m).padStart(2, '0')}:${s.toFixed(2).padStart(5, '0')}`);
    },
    controls: (it) => [{
      type: 'buttons', items: [
        { label: it.state.running ? 'Stop' : 'Start', primary: true, run: () => { it.state.running = !it.state.running; } },
        { label: 'Reset', disabled: it.state.running, run: () => { it.state.t = 0; } },
      ],
    }],
  },

  thermometer: {
    rest: { x: -PI / 2 },
    plug: { types: ['thermoHole'], offset: [0, 0, 0] },
    init: () => ({ T: 20 }),
    update(it, w, dt) {
      let target = 20;
      const p = it.parent && w.get(it.parent.uid);
      if (p?.state.T !== undefined) target = p.state.T;
      it.state.T += (target - it.state.T) * Math.min(1, dt / 6);
    },
    frame(it) { it.obj.userData.setTemp(it.state.T); },
  },

  micrometer: {
    init: () => ({ in: 'none', log: {} }), // worked and read by the student: see instruments.js
  },

  vernierCaliper: {
    init: () => ({ in: 'none', log: {}, open: 0 }), mass: 160, // worked and read by the student: see calipers.js
    apply(it) { it.obj.userData.setGap(it.state.open || 0); },
  },

  balance: {
    init: () => ({ tare: 0 }),
    sockets: () => [{ id: 'pan', type: 'pan', pos: [0, 0.063, -0.025] }],
    mass: 0,
    frame(it, w) {
      const onPan = w.occupant(it, 'pan');
      let m = onPan ? massOf(w, onPan) : 0;
      for (const r of w.riders(it, false)) m += massOf(w, r); // anything else standing on it
      // force on a current-carrying wire pushes back on the magnets
      if (onPan?.type === 'magnetYoke') m += forceOnYoke(w, onPan) / G * 1000;
      it.rt.raw = m;
      if (onPan?.type === 'trolley' && !onPan.state.load && !onPan.state.weighed && Math.abs(it.state.tare) < 0.01) onPan.state.weighed = true;
      const shown = m - it.state.tare;
      lcdText(it, `${shown.toFixed(2)} g`);
    },
    controls: (it) => [{ type: 'buttons', items: [{ label: 'Tare (set to zero)', run: () => { it.state.tare = it.rt.raw || 0; } }] }],
  },

  // ------------------------------------------------------ forces & motion
  goggles: {
    controls: (it) => [{ type: 'buttons', items: [{ label: 'Put them on', primary: true, run: (w) => { w.specs = true; w.remove(it); w.changed('specs'); } }] }],
  },
  gClamp: {
    rest: { z: PI / 2 },
    plug: { types: ['foot'], offset: [0, 0, 0] },
    // it can only reach the edge of the bench, so the stand (and all it carries) comes to the front
    onAttach(it, stand, w) {
      const front = w.edges.z1 - 0.1;
      it.rt.grip = performance.now() + 900; // give the stand time to get there
      if (Math.abs(stand.yaw || 0) > 0.01 || Math.abs(stand.obj.position.z - front) > 0.002) {
        const from = stand.obj.position.clone();
        stand.yaw = 0; w.place(stand, from.x, front); w.lab.glide(stand.obj, from, 350);
      }
    },
    update(it, w) {
      const stand = it.parent && w.get(it.parent.uid);
      if (stand && performance.now() > (it.rt.grip || 0) && Math.abs(stand.obj.position.z - (w.edges.z1 - 0.1)) > 0.14) { w.detach(it); w.warn('A G-clamp only reaches the edge of the bench, so it has come off.'); }
    },
  },
  clampStand: {
    init: () => ({ h: 0.45, angle: 0 }),
    apply(it) { it.obj.userData.setClamp(it.state.h, (it.state.angle * PI) / 180); },
    sockets: (it) => [{ id: 'clamp', type: 'clamp', pos: it.obj.userData.clampPoint() }, { id: 'foot', type: 'foot', pos: [0.11, 0.021, 0.074] }],
    onChildAttach(st, child) { if (child.type === 'metreRule' || child.type === 'ruler30') st.obj.userData.setGrip(true); },
    onChildDetach(st) { st.obj.userData.setGrip(false); },
    controls: () => [
      { type: 'range', key: 'h', label: 'Clamp height', min: 0.05, max: 0.78, step: 0.01, fmt: (v) => `${Math.round(v * 100)} cm` },
      { type: 'range', key: 'angle', label: 'Turn the clamp arm', min: -180, max: 180, step: 15, fmt: (v) => `${v}°` },
    ],
  },

  spring: {
    rest: { z: PI / 2 },
    plug: { types: ['clamp'], offset: [0, 0, 0] },
    init: () => ({ k: 25, x: 0, v: 0 }),
    sockets: (it) => [{ id: 'hook', type: 'hook', pos: [0, it.obj.userData.bottom(), 0] }],
    update(it, w, dt) {
      const s = it.state;
      if (!it.parent) { s.x = 0; s.v = 0; return; }
      const m = hangingMass(w, it, 'hook');
      const F = m * G;
      let xeq = F / s.k;
      if (xeq > 0.2) xeq += 0.6 * (xeq - 0.2) ** 2; // past the limit of proportionality
      if (m < 0.005) { s.x += (0 - s.x) * Math.min(1, dt * 8); s.v = 0; return; }
      const acc = -(s.k / m) * (s.x - xeq) - 0.5 * s.v - (it.rt.steady ? 25 * s.v : 0);
      s.v += acc * dt; s.x += s.v * dt;
      if (it.rt.steady && Math.abs(s.v) < 0.001 && Math.abs(s.x - xeq) < 0.0003) it.rt.steady = false;
    },
    frame(it) { it.obj.userData.setLength(0.05 + Math.max(-0.02, it.state.x)); },
    controls: (it, w) => [
      { type: 'select', key: 'k', label: 'Spring', options: [[12, 'Soft spring'], [25, 'Medium spring'], [50, 'Stiff spring']], num: true },
      {
        type: 'buttons', items: [
          { label: 'Steady it', disabled: !w.occupant(it, 'hook'), run: () => { it.rt.steady = true; } },
          { label: 'Pull down 2 cm & let go', disabled: !w.occupant(it, 'hook'), run: () => { it.state.x += 0.02; it.state.v = 0; it.rt.steady = false; } },
        ],
      },
    ],
  },

  massHanger: {
    plug: { types: ['hook'], offset: [0, 0, 0] },
    init: () => ({ masses: 0 }),
    mass: (it) => 100 + 100 * it.state.masses,
    apply(it) { it.obj.userData.setMasses(it.state.masses); },
    sockets: () => [{ id: 'masses', type: 'mass', multi: true, pos: [0, -0.12, 0] }],
    accept(hanger, child, sock, w) {
      if (child.type !== 'slottedMasses') return false;
      if (child.state.count > 0 && hanger.state.masses < 9) {
        hanger.state.masses++; child.state.count--;
        w.B(hanger).apply(hanger, w); w.B(child).apply(child, w);
        if (child.state.count === 0) w.remove(child);
      }
      return 'consumed';
    },
    controls: (it, w) => {
      const stack = w.all('slottedMasses').find((s) => s.state.count > 0);
      return [{
        type: 'buttons', items: [
          { label: '+ Add 100 g', primary: true, disabled: !stack || it.state.masses >= 9, title: stack ? '' : 'Put a set of slotted masses on the bench first', run: () => { stack.state.count--; it.state.masses++; w.B(stack).apply(stack, w); w.B(it).apply(it, w); if (!stack.state.count) w.remove(stack); } },
          { label: '− Remove 100 g', disabled: it.state.masses === 0, run: () => {
            it.state.masses--; w.B(it).apply(it, w);
            const s = w.all('slottedMasses')[0];
            if (s) { s.state.count++; w.B(s).apply(s, w); } else w.spawn('slottedMasses', { state: { count: 1 } });
          } },
        ],
      }];
    },
    readout: (it) => `Total load: <b>${100 + it.state.masses * 100} g</b> (hanger 100 g + ${it.state.masses} × 100 g)`,
  },

  slottedMasses: {
    plug: { types: ['mass'], offset: [0, 0, 0] },
    init: () => ({ count: 9 }),
    mass: (it) => 100 * it.state.count,
    apply(it) { it.obj.children.filter((d) => d.userData.live).forEach((d, i) => { d.visible = i < it.state.count; }); },
    readout: (it) => `${it.state.count} × 100 g masses. Drag onto a mass hanger to add one.`,
  },

  pendulum: {
    rest: { z: PI / 2 },
    plug: { types: ['clamp'], offset: [0, 0, 0] },
    init: () => ({ L: 0.5, th: 0, om: 0 }),
    update(it, w, dt) {
      const s = it.state;
      if (!it.parent) { s.th = 0; s.om = 0; return; }
      const acc = -(G / s.L) * Math.sin(s.th) - 0.01 * s.om;
      s.om += acc * dt; s.th += s.om * dt;
    },
    frame(it) { it.obj.userData.set(it.state.L, it.state.th); },
    controls: (it) => [
      { type: 'range', key: 'L', label: 'String length (between the corks and the bob)', min: 0.1, max: 0.9, step: 0.005, fmt: () => 'measure it' },
      {
        type: 'buttons', items: [
          { label: 'Pull aside 10° & let go', primary: true, disabled: !it.parent, run: () => { it.state.th = (10 * PI) / 180; it.state.om = 0; } },
          { label: 'Stop it', run: () => { it.state.th = 0; it.state.om = 0; } },
        ],
      },
    ],
  },

  setSquare: {}, fiducialMarker: {}, leadPot: {},

  // ----------------------------------------------------------- free fall
  electromagnet: {
    rest: { z: PI / 2 },
    plug: { types: ['clamp'], offset: [0, 0, 0] },
    terminals: [{ id: '+', pos: [-0.017, 0.019, 0] }, { id: '-', pos: [0.017, 0.019, 0] }],
    init: () => ({ ball: 'held', drop: 0, v: 0, delay: 0 }),
    circuit: () => [{ type: 'R', a: '+', b: '-', R: 20 }],
    update(it, w, dt) {
      const s = it.state;
      const powered = Math.abs(it.elec?.main?.I || 0) > 0.1;
      if (s.ball === 'held' && !powered && it.parent) {
        // residual magnetism: a short delay before the ball actually falls
        s.ball = 'falling'; it.rt.floor = null; s.fallStart = (w.releaseAt ?? w.t - dt) + 0.004 + Math.random() * 0.005; s.drop = 0;
        w.releaseAt = null;
      }
      if (s.ball === 'falling') {
        const tf = w.t - s.fallStart;
        if (tf < 0) return;
        s.drop = 0.5 * G * tf * tf;
        const ball = it.obj.userData.ball;
        const rest = it.obj.localToWorld(V(0, it.obj.userData.ballRest, 0));
        let floor = (it.rt.floor ??= w.solid.under(rest.x, rest.z, rest.y - 0.0095)) + 0.0095, door = null; // the bench, or the base of the stand
        for (const td of w.all('trapdoor')) {
          const c = td.obj.localToWorld(V(0, td.obj.userData.top, 0));
          if (!td.state.open && Math.hypot(c.x - rest.x, c.z - rest.z) < 0.035 && c.y + 0.0095 > floor - 0.004) { floor = c.y + 0.0095; door = td; }
        }
        const maxDrop = rest.y - floor;
        if (s.drop >= maxDrop) {
          s.drop = maxDrop;
          s.ball = 'landed';
          if (door) {
            door.state.open = true; w.B(door).apply(door, w);
            w.lastBreakT = s.fallStart + Math.sqrt((2 * maxDrop) / G);
            s.drop += 0.03;
          }
        }
        ball.position.y = it.obj.userData.ballRest - s.drop;
      }
    },
    frame(it) { const b = it.obj.userData.ball; if (it.state.ball !== 'falling') b.position.y = it.obj.userData.ballRest - it.state.drop; },
    controls: (it) => [{
      type: 'buttons', items: [{
        label: 'Put the ball back on the magnet', disabled: it.state.ball === 'held' || Math.abs(it.elec?.main?.I || 0) < 0.1,
        title: 'The magnet must be switched on to hold the ball', run: () => { it.state.ball = 'held'; it.state.drop = 0; },
      }],
    }],
    readout: (it) => (Math.abs(it.elec?.main?.I || 0) > 0.1 ? 'Magnet: <b>on</b>' : 'Magnet: <b>off</b> (no current)'),
  },

  trapdoor: {
    terminals: [{ id: '+', pos: [0.045, 0.036, -0.035] }, { id: '-', pos: [0.045, 0.036, 0.035] }],
    init: () => ({ open: false }),
    apply(it) { it.obj.userData.setOpen(it.state.open); },
    circuit: (it) => (it.state.open ? [] : [{ type: 'R', a: '+', b: '-', R: 0.01 }]),
    controls: (it) => [{ type: 'buttons', items: [{ label: 'Close the trapdoor', disabled: !it.state.open, run: () => { it.state.open = false; } }] }],
  },

  digitalTimer: {
    terminals: [
      { id: 'M+', pos: [-0.065, 0.016, 0.076], dir: FRONT, label: 'magnet +' }, { id: 'M-', pos: [-0.04, 0.016, 0.076], dir: FRONT, label: 'magnet −' },
      { id: 'S+', pos: [0.04, 0.016, 0.076], dir: FRONT, label: 'stop +' }, { id: 'S-', pos: [0.065, 0.016, 0.076], dir: FRONT, label: 'stop −' },
    ],
    init: () => ({ magnet: true, running: false, t: 0, startT: 0 }),
    circuit: (it) => [
      ...(it.state.magnet ? [{ type: 'V', p: 'M+', n: 'M-', V: 6, r: 0.5, key: 'mag' }] : []),
      { type: 'V', p: 'S+', n: 'S-', V: 5, r: 1000, key: 'stop' },
    ],
    update(it, w) {
      const s = it.state;
      const closed = Math.abs(it.elec?.stop?.I || 0) > 0.001;
      if (s.running) {
        s.t = w.t - s.startT;
        if (it.rt.armed && !closed) { s.running = false; it.rt.armed = false; s.t = Math.max(0, (w.lastBreakT ?? w.t) - s.startT); }
        if (s.t > 60) s.running = false;
      }
      it.rt.closed = closed;
    },
    frame(it) { lcdText(it, `${it.state.t.toFixed(3)} s`); },
    controls: (it, w) => [{
      type: 'buttons', items: [
        it.state.magnet
          ? { label: 'Switch magnet off (starts timer)', primary: true, run: () => { it.state.magnet = false; it.state.running = true; it.state.t = 0; it.state.startT = w.t; w.releaseAt = w.t; w.lastBreakT = null; it.rt.armed = it.rt.closed; } }
          : { label: 'Switch magnet on', run: () => { it.state.magnet = true; } },
        { label: 'Reset timer', disabled: it.state.running, run: () => { it.state.t = 0; } },
      ],
    }],
    readout: (it) => (it.state.running && !it.rt.armed ? '⚠ The STOP circuit was not complete when the timer started, so it can\'t stop.' : ''),
  },

  // ------------------------------------------------------- Young modulus
  youngModulusRig: {
    edge: true, edgeXOnly: true,
    sockets: (it) => [{ id: 'hook', type: 'hook', pos: it.obj.userData.hook }],
    update(it, w) {
      const m = hangingMass(w, it, 'hook');
      const A = PI * (0.15e-3 / 2) ** 2;
      it.state.ext = (m * G * 2.0) / (A * 2.0e11);
    },
    init: () => ({ ext: 0 }),
    frame(it) { it.obj.userData.setMarker(it.state.ext); },
  },

  // ---------------------------------------------------------- electricity
  powerSupply: {
    terminals: [{ id: '+', pos: [0.03, 0.028, 0.1065], dir: FRONT }, { id: '-', pos: [0.075, 0.028, 0.1065], dir: FRONT }],
    init: () => ({ on: false, V: 3, tripped: false }),
    circuit: (it) => (it.state.on && !it.state.tripped ? [{ type: 'V', p: '+', n: '-', V: it.state.V, r: 0.05 }] : []),
    afterSolve(it, w) {
      if (Math.abs(it.elec?.main?.I || 0) > 5) { it.state.tripped = true; const am = w.all('ammeter').find((a) => Math.abs(a.elec?.main?.I || 0) > 5), on = am && w.bridged(am);
        w.warn(on ? `The power supply has cut out. Your ammeter is straight across the ${on === it ? 'supply' : on.def.name.toLowerCase()}, and it has almost no resistance, so the current was huge. Put it in series, then switch the supply off and on again.` : 'The power supply has cut out because the current was too large. Check for a short circuit, then switch it off and on again.'); }
    },
    frame(it) { lcdText(it, !it.state.on ? '' : it.state.tripped ? 'OL' : `${it.state.V.toFixed(1)} V`); },
    controls: () => [
      { type: 'toggle', key: 'on', label: 'Power', onChange: (it) => { if (!it.state.on) it.state.tripped = false; } },
      { type: 'range', key: 'V', label: 'Output voltage', min: 0, max: 12, step: 0.1, fmt: (v) => `${v.toFixed(1)} V` },
    ],
  },

  cellHolder: {
    terminals: [{ id: '-', pos: [-0.043, 0.03, 0] }, { id: '+', pos: [0.043, 0.03, 0] }],
    init: () => ({ type: 'AA' }),
    cells: { AA: [1.55, 0.6, '1.5 V'], D: [1.52, 0.15, '1.5 V D'], old: [1.42, 2.4, '1.5 V'], pack: [4.6, 1.8, '4.5 V'] },
    apply(it, w) { /* label fixed */ },
    circuit(it) { const [emf, r] = it.state.emf ? [it.state.emf, it.state.r] : BEHAVIOURS.cellHolder.cells[it.state.type]; return [{ type: 'V', p: '+', n: '-', V: emf, r }]; },
    afterSolve(it, w) { if (Math.abs(it.elec?.main?.I || 0) > 2 && !it.rt.warned) { it.rt.warned = true; w.warn('Short circuit! The cell is getting hot. Never connect a cell\'s terminals together without a resistance.'); } if (Math.abs(it.elec?.main?.I || 0) < 1) it.rt.warned = false; },
    controls: () => [{ type: 'select', key: 'type', label: 'Cell', options: [['AA', 'AA cell (1.5 V)'], ['D', 'D cell (1.5 V)'], ['old', 'Old AA cell'], ['pack', 'Battery pack (4.5 V)']] }],
  },

  ammeter: {
    terminals: [{ id: '+', pos: [-0.035, 0.017, 0.0712], dir: FRONT, label: '+' }, { id: '-', pos: [-0.005, 0.017, 0.0712], dir: FRONT, label: 'COM' }],
    circuit: () => [{ type: 'R', a: '+', b: '-', R: 0.01 }],
    frame(it) {
      const I = it.elec?.main?.I || 0;
      lcdText(it, Math.abs(I) > 10 ? 'OL' : Math.abs(I) < 0.0005 ? '0.000' : I.toFixed(3));
    },
  },

  voltmeter: {
    terminals: [{ id: '+', pos: [-0.035, 0.017, 0.0712], dir: FRONT, label: '+' }, { id: '-', pos: [-0.005, 0.017, 0.0712], dir: FRONT, label: 'COM' }],
    circuit: () => [{ type: 'R', a: '+', b: '-', R: 1e7 }],
    frame(it) {
      const v = it.elec?.main?.V || 0;
      lcdText(it, Math.abs(v) > 200 ? 'OL' : Math.abs(v) < 0.005 ? '0.00' : v.toFixed(2));
    },
  },

  fixedResistor: {
    terminals: BOARD,
    init: () => ({ R: 10 }),
    apply(it) { if (it.state.secret) it.obj.userData.paintOver?.(); else it.obj.userData.setLabel?.(fmtOhm(it.state.R)); },
    circuit: (it) => [{ type: 'R', a: 'a', b: 'b', R: it.state.R }],
    controls: () => [{ type: 'select', key: 'R', label: 'Resistance', num: true, options: [1, 4.7, 10, 22, 47, 100, 470, 1000, 4700, 10000, 47000, 100000].map((r) => [r, fmtOhm(r)]) }],
  },

  filamentLamp: {
    terminals: BOARD,
    circuit: () => [{ type: 'LAMP', a: 'a', b: 'b', Rcold: 2.2, Rhot: 12, Vrated: 6 }],
    frame(it) { const e = it.elec?.main; it.obj.userData.setBrightness(Math.min(1.5, Math.abs((e?.I || 0) * (e?.V || 0)) / 3)); },
  },

  diode: {
    terminals: BOARD,
    circuit: () => [{ type: 'D', a: 'a', b: 'b', Is: 4e-9 }, { type: 'R', a: 'a', b: 'b', R: 1e9, key: 'leak' }],
  },

  thermistor: {
    terminals: BOARD,
    init: () => ({ T: 20 }),
    circuit: (it) => [{ type: 'R', a: 'a', b: 'b', R: 4700 * Math.exp(3950 * (1 / (it.state.T + 273.15) - 1 / 298.15)) }],
    controls: () => [{ type: 'range', key: 'T', label: 'Temperature around the thermistor', min: 0, max: 100, step: 1, fmt: (v) => `${v} °C` }],
  },

  ldr: {
    terminals: BOARD,
    init: () => ({ light: 50 }),
    circuit: (it) => [{ type: 'R', a: 'a', b: 'b', R: 400 + 2e5 * Math.pow(10, -2.4 * it.state.light / 100) }],
    controls: () => [{ type: 'range', key: 'light', label: 'Light level', min: 0, max: 100, step: 1, fmt: (v) => (v < 5 ? 'dark' : v > 95 ? 'very bright' : `${v}%`) }],
  },

  rheostat: {
    terminals: [{ id: 'A', pos: [-0.13, 0.086, 0.012], label: 'end A' }, { id: 'B', pos: [0.13, 0.086, 0.012], label: 'end B' }, { id: 'W', pos: [-0.13, 0.086, -0.012], label: 'slider' }],
    init: () => ({ f: 0.5 }),
    apply(it) { it.obj.userData.setSlider(it.state.f); },
    circuit: (it) => [
      { type: 'R', a: 'A', b: 'W', R: 0.05 + 20 * it.state.f, key: 'AW' },
      { type: 'R', a: 'W', b: 'B', R: 0.05 + 20 * (1 - it.state.f), key: 'WB' },
    ],
    controls: () => [{ type: 'range', key: 'f', label: 'Slider position', min: 0, max: 1, step: 0.01, fmt: (v) => `${Math.round(v * 100)}%` }],
  },

  resistanceWire: {
    terminals: [{ id: 'end', pos: [-0.525, 0.046, 0.012], label: 'fixed end' }, { id: 'clip', pos: (it) => [-0.5 + it.state.L, 0.028, -0.004], label: 'crocodile clip' }],
    init: () => ({ L: 0.5 }),
    apply(it) { it.obj.userData.setClip(it.state.L); },
    circuit: (it) => {
      const A = PI * (0.274e-3 / 2) ** 2;
      return [{ type: 'R', a: 'end', b: 'clip', R: (4.9e-7 * it.state.L) / A + 0.025 }];
    },
    controls: () => [{ type: 'range', key: 'L', label: 'Move the crocodile clip along the wire', min: 0.05, max: 1.0, step: 0.005, fmt: () => 'read the rule' }],
  },

  capacitor: {
    terminals: BOARD,
    init: () => ({ C: 1000, v: 0 }),
    apply(it) { it.obj.userData.setLabel?.(it.state.secret ? '? µF' : `${it.state.C} µF`); },
    circuit: (it) => [{ type: 'C', a: 'a', b: 'b', C: it.state.C * 1e-6, v0: it.state.v }, { type: 'R', a: 'a', b: 'b', R: 5e7, key: 'leak' }],
    afterSolve(it, w, dt) { if (dt > 2e-3 && it.elec?.main) it.state.v = it.elec.main.V; },
    controls: (it) => [
      { type: 'select', key: 'C', label: 'Capacitance', num: true, options: [100, 220, 470, 1000, 2200].map((c) => [c, `${c} µF`]) },
      { type: 'buttons', items: [{ label: 'Discharge it fully', run: () => { it.state.v = 0; } }] },
    ],
  },

  switchSPST: {
    terminals: BOARD,
    init: () => ({ closed: false }),
    apply(it) { it.obj.userData.setClosed(it.state.closed); },
    circuit: (it) => (it.state.closed ? [{ type: 'R', a: 'a', b: 'b', R: 0.002 }] : []),
    controls: () => [{ type: 'toggle', key: 'closed', label: 'Switch closed' }],
  },

  switchSPDT: {
    terminals: [{ id: 'A', pos: [-0.045, 0.032, 0.012], label: 'A' }, { id: 'C', pos: [0, 0.032, -0.018], label: 'common' }, { id: 'B', pos: [0.045, 0.032, 0.012], label: 'B' }],
    init: () => ({ pos: 'A' }),
    apply(it) { it.obj.userData.setPosition(it.state.pos); },
    circuit: (it) => [{ type: 'R', a: 'C', b: it.state.pos, R: 0.002 }],
    controls: () => [{ type: 'select', key: 'pos', label: 'Switch position', options: [['A', 'A (left)'], ['B', 'B (right)']] }],
  },

  immersionHeater: {
    rest: { z: PI / 2 },
    plug: { types: ['heaterHole'], offset: [0, 0, 0] },
    terminals: [{ id: '+', pos: [-0.004, 0.156, 0] }, { id: '-', pos: [0.0045, 0.156, 0] }],
    circuit: () => [{ type: 'R', a: '+', b: '-', R: 2.9 }],
    frame(it, w) {
      const P = Math.abs((it.elec?.main?.I || 0) * (it.elec?.main?.V || 0));
      if (P > 5 && !it.parent && !it.rt.warned) { it.rt.warned = true; w.warn('Switch off! An immersion heater must be inside a block or liquid before it is switched on — otherwise it overheats.'); }
      if (P < 1) it.rt.warned = false;
    },
  },

  aluminiumBlock: {
    plug: { types: ['pan'], offset: [0, 0, 0] },
    mass: 1000,
    init: () => ({ T: 20, insulated: false }),
    sockets: () => [{ id: 'heater', type: 'heaterHole', pos: [-0.02, 0.012, 0] }, { id: 'thermo', type: 'thermoHole', pos: [0.022, 0.03, 0] }],
    mount(it) {
      const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.096, 40, 1, true), new THREE.MeshStandardMaterial({ color: 0xd9cfb6, roughness: 1, side: THREE.DoubleSide }));
      wrap.position.y = 0.048; wrap.visible = false; wrap.castShadow = true;
      it.obj.add(wrap); it.rt.wrap = wrap;
    },
    apply(it) { it.rt.wrap.visible = it.state.insulated; },
    update(it, w, dt) {
      const h = w.occupant(it, 'heater');
      const P = h ? Math.abs((h.elec?.main?.I || 0) * (h.elec?.main?.V || 0)) : 0;
      const k = it.state.insulated ? 0.12 : 0.5;
      it.state.T += ((P - k * (it.state.T - 20)) / (1.0 * 900)) * dt;
    },
    controls: () => [{ type: 'toggle', key: 'insulated', label: 'Wrapped in insulation' }],
  },

  beaker: {
    plug: { types: ['pan'], offset: [0, 0, 0] },
    mass: 270,
    sockets: () => [{ id: 'thermo', type: 'thermoHole', pos: [0.012, 0.008, 0] }],
  },

  // -------------------------------------------------------------- waves
  signalGenerator: {
    terminals: [{ id: '+', pos: [0.06, 0.018, 0.1165], dir: FRONT }, { id: '-', pos: [0.085, 0.018, 0.1165], dir: FRONT }],
    init: () => ({ on: false, f: 50, amp: 2 }),
    frame(it) { lcdText(it, it.state.on ? `${it.state.f >= 1000 ? (it.state.f / 1000).toFixed(3) + ' kHz' : it.state.f.toFixed(1) + ' Hz'}` : ''); },
    controls: () => [
      { type: 'toggle', key: 'on', label: 'Output on' },
      { type: 'number', key: 'f', label: 'Frequency', min: 1, max: 5000, step: 0.5, unit: 'Hz', fine: [-10, -1, -0.5, 0.5, 1, 10] },
      { type: 'range', key: 'amp', label: 'Amplitude', min: 0, max: 10, step: 0.1, fmt: (v) => `${v.toFixed(1)} V` },
    ],
  },

  oscilloscope: {
    terminals: [{ id: 'Y+', pos: [0.06, 0.022, 0.146], dir: FRONT, label: 'input' }, { id: 'Y-', pos: [0.09, 0.022, 0.146], dir: FRONT, label: 'ground' }],
    init: () => ({ tb: 5, vd: 1 }),
    circuit: () => [{ type: 'R', a: 'Y+', b: 'Y-', R: 1e6 }],
    frame(it, w, dtReal) {
      it.rt.acc = (it.rt.acc || 0) + dtReal;
      if (it.rt.acc < 0.1) return;
      it.rt.acc = 0;
      let peak = 0, f = 0, dc = 0;
      const ac = w.acDrive(it, 'Y+', 'Y-');
      if (ac) { peak = ac.amp * ac.sign; f = ac.f; }
      else {
        for (const sc of w.all('searchCoil')) {
          const a = w.net(it, 'Y+'), b = w.net(it, 'Y-'), p = w.net(sc, 'a'), q = w.net(sc, 'b');
          if (a !== b && ((a === p && b === q) || (a === q && b === p))) { peak = (sc.rt.emf || 0) * (a === p ? 1 : -1); f = sc.rt.f || 0; }
        }
        if (!f) dc = w.volts(it, 'Y+', 'Y-');
      }
      const s = it.state;
      const cycles = f * (10 * s.tb) / 1000;
      it.obj.userData.setWave({ cycles, amp: peak / (4 * s.vd), offset: dc / (4 * s.vd) });
      markDirty();
    },
    controls: () => [
      { type: 'select', key: 'tb', label: 'Time-base (per division)', num: true, options: [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50].map((v) => [v, `${v} ms/div`]) },
      { type: 'select', key: 'vd', label: 'Y-gain (per division)', num: true, options: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5].map((v) => [v, `${v} V/div`]) },
    ],
    readout: () => 'The screen is 10 divisions across and 8 divisions high.',
  },

  vibrationGenerator: {
    terminals: [
      { id: '+', pos: [-0.02, 0.025, 0.061], dir: FRONT }, { id: '-', pos: [0.02, 0.025, 0.061], dir: FRONT },
      { id: 'peg', pos: [0, 0.154, 0], kind: 'mech', label: 'string peg' },
    ],
    init: () => ({ string: 'medium' }),
    strings: { thin: [0.00045, 'Thin string (0.45 g/m)'], medium: [0.0011, 'Medium string (1.1 g/m)'], thick: [0.0028, 'Thick string (2.8 g/m)'] },
    circuit: () => [{ type: 'R', a: '+', b: '-', R: 8 }],
    frame(it, w, dtReal) {
      const drive = w.acDrive(it, '+', '-');
      const lead = w.leads.find((l) => l.kind === 'mech' && (l.a.uid === it.uid || l.b.uid === it.uid));
      it.rt.t = (it.rt.t || 0) + dtReal;
      const peg = it.obj.userData.peg;
      peg.position.y = 0.104 + (drive ? Math.sin(it.rt.t * 40) * 0.0012 * Math.min(1, drive.amp / 3) : 0);
      if (!lead) return;
      const other = w.get(lead.a.uid === it.uid ? lead.b.uid : lead.a.uid);
      const pa = w.termWorld(it, 'peg'), pb = w.termWorld(other, lead.a.uid === it.uid ? lead.b.id : lead.a.id);
      const L = Math.hypot(pa.x - pb.x, pa.z - pb.z);
      const m = other.type === 'benchPulley' ? hangingMass(w, other, 'hook') : 0;
      const T = m * G;
      const mu = BEHAVIOURS.vibrationGenerator.strings[it.state.string][0];
      it.rt.info = { L, T, mu };
      if (!drive || T < 0.01 || L < 0.05) { lead.envelope = () => 0; return; }
      const f1 = Math.sqrt(T / mu) / (2 * L);
      let best = 0, bestN = 1;
      for (let n = 1; n <= 16; n++) {
        const r = drive.f / (n * f1), Q = 45;
        const A = 1 / Math.sqrt((1 - r * r) ** 2 + (r / Q) ** 2);
        if (A > best) { best = A; bestN = n; }
      }
      const amp = Math.min(0.012, 0.0003 * best * Math.min(1, drive.amp / 2));
      lead.envelope = (x) => amp * Math.abs(Math.sin(bestN * PI * x)) + 0.0004 * Math.min(1, drive.amp / 2);
    },
    controls: () => [{ type: 'select', key: 'string', label: 'String', options: Object.entries(BEHAVIOURS.vibrationGenerator.strings).map(([k, v]) => [k, v[1]]) }],
  },

  benchPulley: {
    edge: true,
    terminals: [{ id: 'top', pos: [0.07, 0.052, 0], kind: 'mech', label: 'pulley' }],
    sockets: (it, w) => [{ id: 'hook', type: 'hook', pos: [0.092, -0.3 - pulleyExtra(it, w), 0], enabled: w.leads.some((l) => l.kind === 'mech' && (l.a.uid === it.uid || l.b.uid === it.uid)) }],
    frame(it, w) { it.obj.userData.setDrop(w.occupant(it, 'hook') ? 0.33 + pulleyExtra(it, w) : 0); },
  },

  rippleTank: {
    init: () => ({ on: false, f: 10 }),
    frame(it, w, dtReal) {
      it.rt.phase = (it.rt.phase || 0) + dtReal * 2;
      it.rt.acc = (it.rt.acc || 0) + dtReal;
      if (it.rt.acc < 0.066) return;
      it.rt.acc = 0;
      const lambda = 0.24 / it.state.f; // wave speed 0.24 m/s in shallow water
      it.obj.userData.setWave(lambda, it.rt.phase, it.state.on);
      if (it.state.on || it.rt.wasOn) markDirty();
      it.rt.wasOn = it.state.on;
      it.obj.userData.bar.position.y = 0.216 + (it.state.on ? Math.sin(it.rt.phase * 20) * 0.001 : 0);
    },
    controls: () => [
      { type: 'toggle', key: 'on', label: 'Motor and lamp on' },
      { type: 'range', key: 'f', label: 'Frequency', min: 4, max: 30, step: 1, fmt: (v) => `${v} Hz` },
    ],
    readout: () => 'Waves on the paper below. The lamp makes the wave crests show as bright lines.',
  },

  rayBox: {
    init: () => ({ on: false }),
    apply(it) { it.obj.userData.setBeam(false); },
    frame(it, w) { traceRay(it, w); },
    controls: () => [{ type: 'toggle', key: 'on', label: 'Lamp on' }],
  },
  glassBlock: {},

  laser: {
    init: () => ({ on: false, colour: 'red' }),
    frame(it, w) { traceLaser(it, w); },
    unmount(it) { it.rt.beams?.forEach((b) => b.parent?.remove(b)); },
    controls: () => [
      { type: 'toggle', key: 'on', label: 'Laser on' },
      { type: 'select', key: 'colour', label: 'Laser', options: [['red', 'Red, 650 nm'], ['green', 'Green, 532 nm']] },
    ],
  },
  doubleSlit: {
    init: () => ({ s: 0.3 }),
    apply(it) { it.obj.userData.setLabel(`SLITS ${it.state.s} mm`); },
    controls: () => [{ type: 'select', key: 's', label: 'Slit separation', num: true, options: [[0.2, '0.20 mm'], [0.3, '0.30 mm'], [0.5, '0.50 mm']] }],
  },
  diffractionGrating: {
    init: () => ({ N: 300 }),
    apply(it) { it.obj.userData.setLabel(`${it.state.N} lines/mm`); },
    controls: () => [{ type: 'select', key: 'N', label: 'Grating', num: true, options: [80, 100, 300, 600].map((n) => [n, `${n} lines per mm`]) }],
  },
  screen: {},

  // ---------------------------------------------------------------- gases
  boylesApparatus: {
    init: () => ({ p: 100, T: 293 }),
    update(it, w, dt) {
      const s = it.state;
      s.T += (293 - s.T) * Math.min(1, dt / 12);
      s.V = 40 * (100 / s.p) * (s.T / 293);
    },
    frame(it) { it.obj.userData.set(it.state.V ?? 40, it.state.p); },
    controls: (it) => [{
      type: 'buttons', items: [
        { label: 'Pump (increase pressure)', primary: true, disabled: it.state.p >= 300, run: () => { const s = it.state; const np = Math.min(300, s.p + 20); s.T *= Math.pow(np / s.p, 0.08); s.p = np; } },
        { label: 'Open the valve a little', disabled: it.state.p <= 100, run: () => { const s = it.state; const np = Math.max(100, s.p - 20); s.T *= Math.pow(np / s.p, 0.08); s.p = np; } },
      ],
    }],
    readout: () => 'Read the pressure from the gauge and the volume of air from the scale beside the tube (cm³). Wait for the oil level to settle after pumping.',
  },
  charlesApparatus: {
    init: () => ({ water: 20, gas: 20 }),
    update(it, w, dt) {
      const s = it.state;
      s.water += (20 - s.water) * dt / 900;
      s.gas += (s.water - s.gas) * Math.min(1, dt / (it.rt.stir > 0 ? 6 : 20));
      if (it.rt.stir > 0) it.rt.stir -= dt;
    },
    frame(it) { const s = it.state; it.obj.userData.set(60 * (s.gas + 273.15) / 293.15, s.water); },
    controls: (it) => [{
      type: 'buttons', items: [
        { label: 'Add hot water', primary: true, disabled: it.state.water > 92, run: () => { it.state.water += (98 - it.state.water) * 0.25; } },
        { label: 'Add ice', disabled: it.state.water < 2, run: () => { it.state.water = Math.max(0.5, it.state.water - 8); } },
        { label: 'Stir', run: () => { it.rt.stir = 5; } },
      ],
    }],
    readout: () => 'Read the temperature from the thermometer and the length of trapped air (below the bead) from the ruler. Stir and wait before each reading.',
  },

  // --------------------------------------------------------------- fields
  magnetYoke: {
    plug: { types: ['pan'], offset: [0, 0, 0] },
    init: () => ({ pairs: 2 }),
    mass: (it) => 180 + 35 * it.state.pairs,
    apply(it) { it.obj.userData.setPairs(it.state.pairs); },
    controls: () => [{ type: 'range', key: 'pairs', label: 'Pairs of magnets', min: 1, max: 4, step: 1, fmt: (v) => `${v}` }],
  },
  wireHolder: {
    terminals: [{ id: 'a', pos: [-0.08, 0.151, -0.15] }, { id: 'b', pos: [0.08, 0.151, -0.15] }],
    init: () => ({ h: 0.1 }),
    apply(it) { it.obj.userData.setHeight(it.state.h); },
    circuit: () => [{ type: 'R', a: 'a', b: 'b', R: 0.04 }],
    controls: () => [{ type: 'range', key: 'h', label: 'Wire height', min: 0.06, max: 0.2, step: 0.002, fmt: (v) => `${Math.round(v * 1000)} mm` }],
  },
  fieldCoil: {
    terminals: [{ id: 'a', pos: [0.027, 0.066, 0.075] }, { id: 'b', pos: [0.057, 0.066, 0.075] }],
    circuit: () => [{ type: 'R', a: 'a', b: 'b', R: 8 }],
    frame(it, w) {
      const d = w.acDrive(it, 'a', 'b');
      it.rt.B0 = d ? 0.0016 * (d.amp / 8) : 0;
      it.rt.f = d ? d.f : 0;
    },
  },
  searchCoil: {
    fits: ['fieldCoil'],
    terminals: [{ id: 'a', pos: [-0.018, 0.028, 0.03] }, { id: 'b', pos: [0.018, 0.028, 0.03] }],
    init: () => ({ angle: 0 }),
    apply(it) { it.obj.userData.setAngle((it.state.angle * PI) / 180); },
    circuit: () => [{ type: 'R', a: 'a', b: 'b', R: 60 }],
    frame(it, w) {
      it.rt.emf = 0; it.rt.f = 0;
      const c = it.obj.localToWorld(it.obj.userData.coilCenter.clone());
      const axis = V(Math.cos((it.state.angle * PI) / 180), 0, -Math.sin((it.state.angle * PI) / 180)).transformDirection(it.obj.matrixWorld); // coil axis turns with the spindle
      for (const fc of w.all('fieldCoil')) {
        if (!fc.rt.B0) continue;
        const fcC = fc.obj.localToWorld(V(0, 0.1, 0));
        const d = c.distanceTo(fcC);
        const fall = d < 0.045 ? 1 : Math.pow(0.045 / d, 3);
        const fAxis = V(1, 0, 0).transformDirection(fc.obj.matrixWorld);
        const N = 500, A = PI * 0.012 ** 2;
        it.rt.emf += N * A * 2 * PI * fc.rt.f * fc.rt.B0 * fall * axis.dot(fAxis);
        it.rt.f = fc.rt.f;
      }
    },
    controls: () => [{ type: 'range', key: 'angle', label: 'Turn the search coil', min: 0, max: 360, step: 5, fmt: () => 'read the protractor' }],
  },

  // -------------------------------------------------------------- nuclear
  gmTube: { terminals: [{ id: 'sig', pos: [0.075, 0.076, 0], kind: 'signal', label: 'signal' }] },
  counter: {
    terminals: [{ id: 'sig', pos: [0.06, 0.02, 0.076], dir: FRONT, kind: 'signal', label: 'GM tube' }],
    init: () => ({ running: false, counts: 0, t: 0 }),
    update(it, w, dt) {
      const s = it.state;
      if (!s.running) return;
      s.t += dt;
      const gm = w.all('gmTube').find((g) => w.joined(it, 'sig', g, 'sig'));
      if (!gm) return;
      s.counts += poisson(countRate(gm, w) * dt);
    },
    frame(it) { lcdText(it, String(it.state.counts)); },
    controls: (it) => [{
      type: 'buttons', items: [
        { label: it.state.running ? 'Stop' : 'Start counting', primary: true, run: () => { it.state.running = !it.state.running; } },
        { label: 'Reset', disabled: it.state.running, run: () => { it.state.counts = 0; it.state.t = 0; } },
      ],
    }],
    readout: (it) => `Counting time: <b>${it.state.t.toFixed(1)} s</b>`,
  },
  gammaSource: {},
};

// ------------------------------------------------------------- helpers

/** How far the string has been pulled over a pulley by a moving trolley. */
export function pulleyExtra(pulley, w) {
  const l = w.leads.find((x) => x.kind === 'mech' && (x.a.uid === pulley.uid || x.b.uid === pulley.uid));
  if (!l) return 0;
  const other = w.get(l.a.uid === pulley.uid ? l.b.uid : l.a.uid);
  if (other?.type !== 'trolley') return 0;
  return Math.max(0, Math.min(0.8, (other.state.s ?? 0) - (other.state.s0 ?? other.state.s ?? 0)));
}

function countRate(gm, w) {
  let rate = 0.45; // background
  const win = gm.obj.localToWorld(V(-0.057, 0.06, 0));
  const facing = V(-1, 0, 0).transformDirection(gm.obj.matrixWorld);
  for (const src of w.all('gammaSource')) {
    const tip = src.obj.localToWorld(V(-0.016, 0.06, 0));
    const to = tip.clone().sub(win);
    const d = to.length();
    const f = Math.max(0.15, to.clone().normalize().dot(facing));
    // absorbers between the source and the tube
    let att = 1;
    for (const ab of w.all('absorber')) {
      const c = ab.obj.localToWorld(V(0, 0.071, 0));
      const along = c.clone().sub(win).dot(to) / (d * d);
      if (along <= 0 || along >= 1) continue;
      const closest = win.clone().addScaledVector(to, along);
      if (closest.distanceTo(c) > 0.03) continue;
      att *= Math.exp(-({ lead: 0.058, aluminium: 0.016, paper: 0.0005 }[ab.state.mat] || 0) * ab.state.mm);
    }
    rate += (0.25 * f * att) / (d + 0.009) ** 2;
  }
  // protactinium in the top layer of its bottle decays away
  for (const pa of w.all('protactinium')) {
    const to = pa.obj.localToWorld(V(0, 0.0605, 0)).sub(win);
    const d = Math.max(0.005, to.length() - 0.026);
    rate += (pa.state.A * 0.0012 * Math.max(0.15, to.normalize().dot(facing))) / (d + 0.02) ** 2;
  }
  return rate;
}

export function forceOnYoke(w, yoke) {
  let F = 0;
  const gapC = yoke.obj.localToWorld(V(0, yoke.obj.userData.gapY, 0));
  const fieldDir = V(0, 0, 1).transformDirection(yoke.obj.matrixWorld);
  for (const wh of w.all('wireHolder')) {
    const I = wh.elec?.main?.I || 0;
    if (!I) continue;
    const mid = wh.obj.localToWorld(wh.obj.userData.wireMid());
    const local = yoke.obj.worldToLocal(mid.clone());
    if (Math.abs(local.y - yoke.obj.userData.gapY) > 0.015 || Math.abs(local.z) > 0.014 || Math.abs(local.x) > 0.06) continue;
    const wireDir = V(1, 0, 0).transformDirection(wh.obj.matrixWorld);
    const L = 0.02 * yoke.state.pairs;
    const B = 0.07;
    // force on wire = I L x B ; on the magnets it is equal and opposite
    const f = wireDir.clone().multiplyScalar(I * L).cross(fieldDir.clone().multiplyScalar(B));
    F += -f.y;
  }
  return F;
}

// ---------------------------------------------------------------- optics

function beamMesh(color, width = 0.0018) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(width, width, 1, 8, 1, true),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9, depthWrite: false, toneMapped: false }));
  m.userData.picker = true;
  return m;
}

function setSegment(m, a, b) {
  const d = b.clone().sub(a);
  const len = d.length();
  m.visible = len > 1e-4;
  if (!m.visible) return;
  m.scale.set(1, len, 1);
  m.position.copy(a).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
}

function pool(it, w, n, color, width) {
  it.rt.beams = it.rt.beams || [];
  while (it.rt.beams.length < n) { const m = beamMesh(color, width); w.fx.add(m); it.rt.beams.push(m); }
  it.rt.beams.forEach((m, i) => { m.visible = i < n; m.material.color.setHex(color); });
  return it.rt.beams;
}

function traceLaser(it, w) {
  const s = it.state;
  const lambda = s.nm ? s.nm * 1e-9 : s.colour === 'green' ? 532e-9 : 650e-9;
  const color = s.colour === 'green' ? 0x30ff60 : 0xff2a1a;
  it.obj.userData.dot.material.color.setHex(s.on ? color : 0x330000);
  const screens = w.all('screen');
  if (!s.on) { pool(it, w, 0, color); clearScreens(it, screens); return; }
  const O = it.obj.localToWorld(V(it.obj.userData.exitX, it.obj.userData.beamHeight, 0));
  const D = V(1, 0, 0).transformDirection(it.obj.matrixWorld);
  const hitTest = (origin, types, skip) => {
    let best = null;
    for (const el of w.all()) {
      if (!types.includes(el.type) || el === skip || el.parent) continue;
      const n = V(1, 0, 0).transformDirection(el.obj.matrixWorld);
      const dn = D.dot(n);
      if (Math.abs(dn) < 0.3) continue;
      const cy = el.type === 'screen' ? 0.1 : 0.07;
      const P0 = el.obj.localToWorld(V(el.type === 'screen' ? -0.0005 : 0, cy, 0));
      const t = P0.clone().sub(origin).dot(n) / dn;
      if (t < 0.005) continue;
      const hit = origin.clone().addScaledVector(D, t);
      const loc = el.obj.worldToLocal(hit.clone());
      const hw = el.type === 'screen' ? 0.25 : 0.02, hh = el.type === 'screen' ? 0.08 : 0.02;
      if (Math.abs(loc.z) > hw || Math.abs(loc.y - cy) > hh) continue;
      if (!best || t < best.t) best = { el, t, hit, loc };
    }
    return best;
  };
  const first = hitTest(O, ['doubleSlit', 'diffractionGrating', 'screen']);
  const beams = pool(it, w, 2, color);
  const far = (o) => o.clone().addScaledVector(D, 1.5);
  if (!first) { setSegment(beams[0], O, far(O)); beams[1].visible = false; clearScreens(it, screens); return; }
  setSegment(beams[0], O, first.hit);
  let pattern = null, scr = null, zc = 0;
  if (first.el.type === 'screen') {
    scr = first; zc = first.loc.z;
    pattern = (z) => Math.exp(-(((z - zc) / 0.0018) ** 2));
    beams[1].visible = false;
  } else {
    const second = hitTest(first.hit, ['screen'], first.el);
    if (second) {
      setSegment(beams[1], first.hit, second.hit);
      beams[1].material.opacity = 0.3;
      scr = second; zc = second.loc.z;
      const Dist = second.t;
      if (first.el.type === 'doubleSlit') {
        const sep = first.el.state.s * 1e-3, a = 0.07e-3;
        pattern = (z) => {
          const y = z - zc;
          const b = (PI * a * y) / (lambda * Dist);
          const env = b === 0 ? 1 : (Math.sin(b) / b) ** 2;
          return 1.2 * Math.cos((PI * sep * y) / (lambda * Dist)) ** 2 * env * Math.exp(-((y / 0.06) ** 2));
        };
      } else {
        const d = 1e-3 / first.el.state.N;
        const spots = [];
        for (let n = -6; n <= 6; n++) {
          const sn = (n * lambda) / d;
          if (Math.abs(sn) >= 1) continue;
          spots.push({ z: Dist * Math.tan(Math.asin(sn)), I: n === 0 ? 1 : 0.75 / Math.sqrt(Math.abs(n)) });
        }
        pattern = (z) => spots.reduce((acc, sp) => acc + sp.I * Math.exp(-(((z - zc - sp.z) / 0.0017) ** 2)), 0);
      }
    } else { setSegment(beams[1], first.hit, far(first.hit)); beams[1].material.opacity = 0.3; }
  }
  for (const sc of screens) {
    const key = sc === scr?.el ? `${it.uid}|${first.el.uid}|${first.el.type}|${JSON.stringify(first.el.state)}|${zc.toFixed(4)}|${scr.loc.y.toFixed(3)}|${(scr.t).toFixed(4)}|${first.t.toFixed(4)}|${s.colour}` : 'blank';
    if (sc.rt.key === key) continue;
    sc.rt.key = key;
    sc.obj.userData.draw(sc === scr?.el ? pattern : null, s.colour === 'green' ? [40, 230, 80] : [255, 40, 30], scr?.loc.y ?? 0.1);
    markDirty();
  }
}

function clearScreens(it, screens) {
  for (const sc of screens) if (sc.rt.key !== 'blank') { sc.rt.key = 'blank'; sc.obj.userData.draw(null); markDirty(); }
}

function traceRay(it, w) {
  if (!it.state.on) { pool(it, w, 0, 0xffc21a); it.rt.hit = null; it.rt.segs = []; return; }
  const y = w.Y + 0.004;
  it.rt.hitsTmp = null;
  let O = it.obj.localToWorld(V(0.066, 0, 0)); O.y = y;
  let D = V(1, 0, 0).transformDirection(it.obj.matrixWorld); D.y = 0; D.normalize();
  const blocks = w.all('glassBlock').filter((b) => !b.parent);
  const segs = [];
  let inside = null;
  for (let k = 0; k < 8; k++) {
    let best = null;
    for (const b of blocks) {
      const inv = b.obj.matrixWorld.clone().invert();
      const o = O.clone().applyMatrix4(inv), d = D.clone().transformDirection(inv);
      const hx = 0.055, hz = 0.0325;
      for (const [axis, val, nrm] of [['x', hx, V(1, 0, 0)], ['x', -hx, V(-1, 0, 0)], ['z', hz, V(0, 0, 1)], ['z', -hz, V(0, 0, -1)]]) {
        if (Math.abs(d[axis]) < 1e-9) continue;
        const t = (val - o[axis]) / d[axis];
        if (t < 1e-5) continue;
        const p = o.clone().addScaledVector(d, t);
        const other = axis === 'x' ? 'z' : 'x', lim = axis === 'x' ? hz : hx;
        if (Math.abs(p[other]) > lim + 1e-6) continue;
        const tw = p.clone().applyMatrix4(b.obj.matrixWorld).sub(O).length();
        if (!best || tw < best.t) best = { t: tw, b, n: nrm.clone().transformDirection(b.obj.matrixWorld).setY(0).normalize() };
      }
    }
    // plane mirrors: a reflecting segment along local x at z = 0
    for (const m of w.all('planeMirror')) {
      if (m.parent) continue;
      const inv = m.obj.matrixWorld.clone().invert();
      const o = O.clone().applyMatrix4(inv), d = D.clone().transformDirection(inv);
      if (Math.abs(d.z) < 1e-9) continue;
      const t = -o.z / d.z;
      if (t < 1e-5) continue;
      const p = o.clone().addScaledVector(d, t);
      if (Math.abs(p.x) > 0.05) continue;
      const tw = p.clone().applyMatrix4(m.obj.matrixWorld).sub(O).length();
      if (!best || tw < best.t) best = { t: tw, b: m, mirror: true, n: V(0, 0, 1).transformDirection(m.obj.matrixWorld).setY(0).normalize() };
    }
    if (!best) { segs.push([O, O.clone().addScaledVector(D, 0.8)]); break; }
    if (best.mirror) {
      const P = O.clone().addScaledVector(D, best.t); P.y = y;
      segs.push([O, P]);
      let n = best.n.clone(); if (n.dot(D) > 0) n.negate();
      if (!it.rt.hitsTmp) it.rt.hitsTmp = { block: best.b.uid, point: P.clone(), normal: n.clone() };
      D = D.clone().addScaledVector(n, -2 * D.dot(n)).normalize();
      O = P.clone().addScaledVector(D, 1e-4);
      continue;
    }
    const P = O.clone().addScaledVector(D, best.t); P.y = y;
    segs.push([O, P]);
    // refraction at the surface
    let n = best.n.clone();
    if (n.dot(D) > 0) n.negate();
    const entering = !inside;
    if (entering && !it.rt.hitsTmp) it.rt.hitsTmp = { block: best.b.uid, point: P.clone(), normal: n.clone() };
    const N = best.b.state.n || 1.5, n1 = entering ? 1 : N, n2 = entering ? N : 1;
    const cosi = -n.dot(D);
    const eta = n1 / n2;
    const k2 = 1 - eta * eta * (1 - cosi * cosi);
    if (k2 < 0) { D = D.clone().addScaledVector(n, 2 * cosi).normalize(); }
    else { D = D.clone().multiplyScalar(eta).addScaledVector(n, eta * cosi - Math.sqrt(k2)).normalize(); inside = entering ? best.b : null; }
    O = P.clone().addScaledVector(D, 1e-4);
  }
  const beams = pool(it, w, segs.length, 0xffc21a, 0.0014);
  segs.forEach(([a, b], i) => setSegment(beams[i], a, b));
  const k = segs.map(([a, b]) => `${b.x.toFixed(4)},${b.z.toFixed(4)}`).join('|');
  if (k !== it.rt.segKey) { it.rt.segKey = k; markDirty(); }
  it.rt.segs = segs;
  it.rt.hit = it.rt.hitsTmp;
}
