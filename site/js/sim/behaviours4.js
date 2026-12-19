// The multimeter, analogue meters, stop clock and digital thermometer.
// as(): what the item is being used as, so a practical that asks for an ammeter is happy with a multimeter set to amps.
import { BEHAVIOURS } from './behaviours.js';
import { markDirty } from './render.js';
import { RANGES, MULTI_TERMS, COILS } from '../apparatus/meters.js';

const lcdText = (it, t) => { if (it.rt.lastText !== t) { it.rt.lastText = t; it.obj.userData.setText?.(t); markDirty(); } };
const used = (w, it, id) => w.leadsAt(it, id).length > 0;

// ------------------------------------------------------------ multimeter
const FUSE = 0.5; // amps
BEHAVIOURS.multimeter = {
  terminals: MULTI_TERMS,
  mass: 310,
  init: () => ({ pos: 0, hold: false, light: false, blown: false }),
  as: (it) => ({ V: 'voltmeter', 'V~': 'voltmeter', A: 'ammeter', 'Ω': 'ohmmeter' })[RANGES[it.state.pos].k],
  circuit(it) {
    const m = RANGES[it.state.pos], ten = m.k === 'A' && m.max === 10, out = [{ type: 'R', a: '10A', b: '-', R: 0.01, key: ten ? 'main' : 'ten' }]; // the 10 A socket is always almost a short circuit
    if (m.k === 'V' || m.k === 'V~') out.push({ type: 'R', a: '+', b: '-', R: 1e7 });
    else if (m.k === 'A' && !ten) out.push({ type: 'R', a: '+', b: '-', R: it.state.blown ? 1e9 : m.R });
    else if (m.k === 'Ω') out.push({ type: 'V', p: '+', n: '-', V: 1, r: 1000 });
    else if (m.k === 'diode') out.push({ type: 'V', p: '+', n: '-', V: 3, r: 2000 });
    return out;
  },
  update(it) { const m = RANGES[it.state.pos]; if (m.k === 'A' && m.max < 10 && !it.state.blown && Math.abs(it.elec?.main?.I || 0) > FUSE) { it.state.blown = true; it.state.hold = false; } },
  frame(it, w) {
    const m = RANGES[it.state.pos], { I = 0, V: pd = 0 } = it.elec?.main || {}; if (m.k === 'off') { lcdText(it, ''); return; } if (it.state.hold) return;
    let v = m.k === 'A' ? I : pd, t;
    if (m.k === 'V~') { const ac = w.acDrive(it, '+', '-'); v = ac ? ac.amp : 0; if (!ac) for (const c of w.all('searchCoil')) if (w.joined(it, '+', c, 'a') && w.joined(it, '-', c, 'b') || w.joined(it, '+', c, 'b') && w.joined(it, '-', c, 'a')) v = Math.abs(c.rt.emf || 0); v /= Math.SQRT2; } // it shows the r.m.s. value
    if (m.k === 'Ω') v = Math.abs(I) < 1e-8 ? Infinity : Math.max(0, pd / I);
    if (m.k === 'diode') t = pd > 2.9 ? 'OL' : `${pd.toFixed(3)} V`;
    else if (Math.abs(v) >= m.max) t = 'OL'; else { t = (v / (m.per || 1)).toFixed(m.dp); if (Number(t) === 0) t = t.replace('-', ''); t += ` ${m.u || m.k.replace('~', '')}`; }
    lcdText(it, t);
  },
  controls: (it, w) => [
    { type: 'select', key: 'pos', label: 'Dial', num: true, options: RANGES.map((r, i) => [i, r.name]), onChange: (x) => { x.state.hold = false; } },
    { type: 'buttons', items: [
      { label: it.state.hold ? 'Release the reading' : 'Hold the reading', disabled: !it.state.pos, run: () => { it.state.hold = !it.state.hold; } }, { label: it.state.light ? 'Light off' : 'Light on', disabled: !it.state.pos, run: () => { it.state.light = !it.state.light; } },
      ...(it.state.blown ? [{ label: 'Fit a new fuse', primary: true, run: () => { it.state.blown = false; w.changed('state'); } }] : []),
    ] },
  ],
  readout(it, w) {
    const m = RANGES[it.state.pos], ten = m.k === 'A' && m.max === 10, at10 = used(w, it, '10A'), atV = used(w, it, '+'); const { V: pd = 0 } = it.elec?.main || {};
    if (it.state.blown) return '⚠ <b>The fuse has blown.</b> Too much current went through the VΩmA socket, so every mA range reads zero. For more than 200 mA use the 10 A socket, and never connect an ammeter straight across a supply.';
    if (!it.state.pos) return 'Turn the dial to choose what to measure. Start on the highest range, then turn it down for more decimal places.';
    if (ten && atV && !at10) return '⚠ The dial is on 10 A, so the red lead must go in the <b>10 A</b> socket.';
    if (!ten && at10 && !atV) return m.k === 'A' ? '⚠ For the mA ranges the red lead goes in the <b>VΩmA</b> socket.' : '⚠ The red lead is in the 10 A socket. Move it to <b>VΩmA</b>, or it will short out whatever you connect it across.';
    if (it.state.hold) return 'The reading is held. Press Hold again to carry on measuring.';
    if (it.rt.lastText === 'OL') return m.k === 'Ω' ? 'OL: more than this range can show, or the circuit is broken. Try a higher range.' : m.k === 'diode' ? 'OL: no current this way round.' : 'OL: overload. Turn the dial to a higher range.';
    if (m.k === 'Ω') return 'Only measure a component that is disconnected from any supply.'; if (m.k === 'V~') return 'AC readings are r.m.s. values: the peak divided by √2.'; if (m.k === 'diode') return 'It shows the pd across the diode when a small current flows.';
    if (m.k === 'V' && Math.abs(pd) > 0.0005) { const b = RANGES.findLastIndex((r) => r.k === 'V' && r.max > Math.abs(pd) * 1.05); if (b > it.state.pos) return 'Turn down to a lower range to see more decimal places.'; } return '';
  },
};

// ------------------------------------------------------------ moving coil
/** Resistance of each range. A real coil meter takes a little current to move, so a voltmeter like this can change what it measures. */
const OHMS = { analogueAmmeter: (r) => 0.075 / r, analogueVoltmeter: (r) => 20000 * r, galvanometer: () => 25 }, ROLE = { analogueAmmeter: 'ammeter', analogueVoltmeter: 'voltmeter' };
/** What the needle points to, in the meter's own unit. */
export const coilValue = (it) => { const K = COILS[it.type], e = it.elec?.main || {}, r = it.state.r, v = K.unit === 'V' ? e.V || 0 : K.unit === 'mA' ? (e.I || 0) * 1000 : e.I || 0; return Math.max(K.centre ? -r * 1.04 : -r * 0.03, Math.min(r * 1.04, v)); };
for (const type of Object.keys(COILS)) {
  const K = COILS[type];
  BEHAVIOURS[type] = {
    terminals: [{ id: '+', pos: [-0.048, 0.017, 0.0712], dir: [0, 0, 1], label: '+' }, { id: '-', pos: [0.048, 0.017, 0.0712], dir: [0, 0, 1], label: '−' }],
    mass: 420, as: () => ROLE[type], init: () => ({ r: K.ranges.at(-1) }), circuit: (it) => [{ type: 'R', a: '+', b: '-', R: OHMS[type](it.state.r) }],
    frame(it, w, dt) { // the needle has weight: it swings to the reading and settles
      const n = (it.rt.n ||= { x: K.centre ? 0.5 : 0, v: 0 }), f = coilValue(it) / it.state.r, to = K.centre ? (f + 1) / 2 : f, d = Math.min(dt, 0.1); for (let i = 0; i < 4; i++) { n.v += ((to - n.x) * 170 - n.v * 17) * (d / 4); n.x += n.v * (d / 4); }
      if (Math.abs(n.x - to) < 2e-5 && Math.abs(n.v) < 2e-4) { n.x = to; n.v = 0; } if (it.rt.shown !== n.x) { it.rt.shown = n.x; it.obj.userData.setNeedle(n.x); markDirty(); }
    },
    controls: () => (K.ranges[1] ? [{ type: 'select', key: 'r', label: 'Range', num: true, options: K.ranges.map((r) => [r, `0 to ${r} ${K.unit}`]) }] : []),
    readout(it) {
      const e = it.elec?.main || {}, v = K.unit === 'V' ? e.V || 0 : K.unit === 'mA' ? (e.I || 0) * 1000 : e.I || 0, r = it.state.r;
      if (Math.abs(v) > r * 1.02 && (K.centre || v > 0)) return K.ranges[1] && r < K.ranges[1] ? '⚠ The needle is hard against the stop. Switch to the higher range.' : '⚠ The needle is hard against the stop: too much for this meter.';
      if (!K.centre && v < -r * 0.012) return '⚠ The needle is trying to go backwards. Swap the two leads over.'; if (K.ranges[1] && r > K.ranges[0] && v > r * 0.02 && v < K.ranges[0] * 0.95) return 'The lower range would spread this reading over more of the scale.';
      return K.ranges[1] ? `Use the ${r === K.ranges[0] ? 'coloured' : 'black'} numbers on this range.` : 'The needle swings either way, so it shows the direction of the current too.';
    },
  };
}

// ----------------------------------------------- stop clock, thermometer
BEHAVIOURS.stopClock = { ...BEHAVIOURS.stopwatch, as: () => 'stopwatch', mass: 260, frame(it) { const t = Math.round(it.state.t * 5) / 5; if (it.rt.shown !== t) { it.rt.shown = t; it.obj.userData.setTime(t); markDirty(); } } };
BEHAVIOURS.digitalThermometer = {
  ...BEHAVIOURS.thermometer, as: () => 'thermometer', init: () => ({ T: 20, hold: false }),
  frame(it) { if (!it.state.hold) lcdText(it, `${it.state.T.toFixed(1)} °C`); },
  controls: (it) => [{ type: 'buttons', items: [{ label: it.state.hold ? 'Release the reading' : 'Hold the reading', run: () => { it.state.hold = !it.state.hold; } }] }],
};
