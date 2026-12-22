// AQA GCSE physics required practicals.
import * as THREE from 'three';
import { G, gauss, round, all, simWait, until } from './helpers.js';
import { groupNames } from '../graph.js';

const GC = ['GCSE'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------- Hooke's law
/** Settle the spring with this load (kg) and read its pointer, in mm down the rule. */
function pointerAt(c, load) {
  const sp = c.item('spring'), top = c.item('rule').obj.localToWorld(V(-0.5, 0, 0)).y;
  sp.state.x = (load * 9.81) / sp.state.k; sp.state.v = 0;
  sp.obj.userData.setLength(0.05 + sp.state.x); sp.obj.updateMatrixWorld(true);
  return Math.round((top - sp.obj.localToWorld(V(0.065, sp.obj.userData.pointerY(), 0)).y) * 1000 + gauss() * 0.4);
}
/** The row the extensions are measured from: no load, or else the first reading. */
const unloaded = (rows) => rows.find((q) => q.m === 0 && Number.isFinite(q.x)) || rows.find((q) => Number.isFinite(q.x));
export const gHooke = {
  id: 'g-force-extension', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE', 'A-level'],
  title: 'Force and extension of a spring',
  summary: 'Hang masses on a spring, measure the extension and find the spring constant.',
  aim: 'To investigate how the extension of a spring depends on the force applied to it, and find the spring constant k.',
  theory: '<p>Hooke\'s law: <b>F = k e</b>, up to the limit of proportionality. The weight of a mass is W = mg, with g = 9.8 N/kg.</p>',
  variables: { independent: 'The force (weight) on the spring', dependent: 'The extension of the spring', control: ['the same spring', 'reading from the same point, at eye level'] },
  safety: ['Wear safety goggles in case the spring snaps or flies off.', 'Clamp the stand so it cannot topple.', 'Keep your feet out from under the masses.'],
  kit: [{ id: 'clampStand', qty: 2 }, { id: 'spring' }, { id: 'metreRule' }, { id: 'massHanger' }, { id: 'slottedMasses' }, { id: 'setSquare' }],
  view: { position: [0.55, 1.6, 1.35], target: [0.05, 1.3, 0] },
  task: [
    'Hang a spring from a clamp, with a metre rule clamped vertically next to it.',
    'Record the position of the pointer at the bottom of the spring with nothing on it (0 g).',
    'Hang the mass hanger, then add 100 g at a time, recording the pointer position each time.',
    'Calculate the extensions and plot force against extension.',
  ],
  steps: [
    {
      title: 'Hang the spring from a clamp',
      text: '<p>Set up a <b>clamp stand</b> with the clamp high up, and drag the <b>spring</b> onto the clamp. It has a red pointer at the bottom.</p>',
      check: (c) => (c.attachedTo(c.find('spring'), 'clampStand') ? true : 'Drag the spring onto the clamp.'),
      demo: async (c) => { const st = c.role('stand', 'clampStand', { x: -0.2, z: 0, state: { h: 0.75 } }); const sp = c.role('spring', 'spring', { x: 0.3, z: 0.4 }); c.attach(sp, st, 'clamp'); },
    },
    {
      title: 'Clamp a metre rule vertically next to the spring',
      text: '<p>Use a second <b>clamp stand</b>. Turn its clamp arm to face the spring, and drag the <b>metre rule</b> onto the clamp — it hangs vertically with zero at the top. Move the stand so the rule is just behind the pointer.</p>',
      hint: 'Turn the clamp arm 180° in the stand\'s controls so it points back towards the spring.',
      check: (c) => {
        const r = c.find('metreRule'), sp = c.find('spring');
        if (!c.attachedTo(r, 'clampStand')) return 'Clamp the metre rule to a second clamp stand.';
        const p = sp.obj.localToWorld(V(0.065, sp.obj.userData.pointerY(), 0));
        const rp = r.obj.getWorldPosition(V(0, 0, 0));
        return Math.abs(rp.x - p.x) < 0.06 && Math.abs(rp.z - p.z) < 0.05 ? true : 'Move the rule so the pointer is right next to its scale.';
      },
      demo: async (c) => {
        const sp = c.item('spring');
        const p = sp.obj.localToWorld(V(0.075, 0, 0));
        const st2 = c.role('stand2', 'clampStand', { x: p.x, z: p.z - 0.196, state: { h: 0.68, angle: -90 } });
        const r = c.role('rule', 'metreRule', { x: 0.5, z: 0.45 });
        c.attach(r, st2, 'clamp');
      },
    },
    {
      phase: 'do',
      title: 'Record the starting position of the pointer',
      text: '<p>Read where the pointer lines up on the rule, with your eye level with the pointer (to avoid parallax). Use <b>Look closely</b> on the rule if you need to. Write it in the first row of your table, with a mass of <b>0 g</b>: every extension is measured from here.</p>',
      results: true,
      demo: async (c) => {
        const sp = c.item('spring'), on = c.all('massHanger').find((h) => h.parent?.uid === sp.uid);
        if (on) { c.w.detach(on); c.w.place(on, 0.64, 0.47); }
        const p = sp.obj.localToWorld(V(0.065, sp.obj.userData.pointerY(), 0)); c.look({ position: [p.x - 0.02, p.y, p.z + 0.32], target: [p.x, p.y, p.z] });
        await c.wait(500); c.record({ m: 0, x: pointerAt(c, 0) });
      },
    },
    {
      title: 'Hang the mass hanger on the spring',
      text: '<p>Drag the <b>mass hanger</b> onto the bottom of the spring, and put a set of slotted masses on the bench.</p>',
      check: (c) => (c.attachedTo(c.find('massHanger'), 'spring') ? true : 'Hang the mass hanger on the spring.'),
      demo: async (c) => { c.role('masses', 'slottedMasses', { x: 0.64, z: 0.3 }); const h = c.role('hanger', 'massHanger', { x: 0.64, z: 0.47 }); c.attach(h, 'spring', 'hook'); c.item('spring').rt.steady = true; },
    },
    {
      phase: 'do',
      title: 'Add masses and record the pointer each time',
      text: '<p>Record the pointer position with just the hanger (100 g). Then add 100 g at a time, up to 700 g. Wait for the spring to stop bouncing (or steady it) before each reading.</p>',
      results: true,
      demo: async (c) => {
        const sp = c.item('spring'), h = c.item('hanger'), stack = c.item('masses');
        for (let n = 0; n <= 6; n++) {
          h.state.masses = n; c.w.B(h).apply(h, c.w);
          if (stack) { stack.state.count = Math.max(0, 9 - n); c.w.B(stack).apply(stack, c.w); }
          sp.rt.steady = true; await c.wait(500);
          await c.wait(120);
          c.record({ m: 100 + 100 * n, x: pointerAt(c, 0.1 + 0.1 * n) });
        }
      },
    },
  ],
  table: {
    rows: 8,
    columns: [
      { key: 'm', label: 'Total mass (g)' },
      { key: 'F', label: 'Force (N)', calc: (r) => (r.m / 1000) * 9.8, dp: 2 },
      { key: 'x', label: 'Pointer reading (mm)' },
      { key: 'e', label: 'Extension (mm)', calc: (r, rows) => { const f = unloaded(rows); return f ? r.x - f.x : NaN; }, dp: 0 },
    ],
  },
  graph: {
    x: 'e', y: 'F', xLabel: 'Extension / mm', yLabel: 'Force / N',
    describe: (fit, c) => (fit ? `Gradient = ${fit.gradient.toFixed(3)} N/mm · <b>k ≈ ${(fit.gradient * 1000).toFixed(0)} N/m</b>${c && unloaded(c.rows)?.m > 0 ? ' (add the 0 g reading, so that extensions are measured from the unloaded spring)' : ''}` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>A straight line means extension is directly proportional to force (Hooke\'s law). The gradient is the spring constant k (convert mm to m). If the line curves at the top, the spring has passed its limit of proportionality.</p>',
  evaluation: '<ul><li>Parallax: read the pointer at eye level.</li><li>Check the rule is vertical with a set square.</li><li>Unload the masses one at a time to check the spring returns to its original length.</li></ul>',
};

// ------------------------------------------------------ specific heat capacity
export const gSHC = {
  id: 'g-shc', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Specific heat capacity',
  summary: 'Heat an aluminium block electrically and find its specific heat capacity.',
  aim: 'To determine the specific heat capacity of aluminium by heating a 1 kg block with an electric heater.',
  theory: '<p>Energy supplied E = V I t. The temperature rise Δθ is related by <b>E = m c Δθ</b>. A graph of temperature against energy has gradient 1/(mc).</p>',
  variables: { independent: 'The energy supplied (time of heating)', dependent: 'The temperature of the block', control: ['the mass of the block', 'the power of the heater'] },
  safety: ['The heater and block get hot — do not touch them.', 'Only switch the heater on when it is inside the block.', 'Use a low-voltage supply.'],
  kit: [{ id: 'aluminiumBlock' }, { id: 'immersionHeater' }, { id: 'thermometer' }, { id: 'powerSupply' }, { id: 'ammeter' }, { id: 'voltmeter' }, { id: 'stopwatch' }],
  view: { position: [0, 1.6, 1.15], target: [0, 0.98, 0] },
  task: ['Put the heater and thermometer in the block and wrap it in insulation.', 'Connect the heater to the supply with an ammeter in series and a voltmeter across it.', 'Switch on and record the temperature every minute for 10 minutes, with V and I.', 'Plot temperature against energy and find c.'],
  steps: [
    {
      title: 'Put the heater and thermometer in the block',
      text: '<p>Put the <b>aluminium block</b> on the bench. Drag the <b>immersion heater</b> into the larger hole and the <b>thermometer</b> into the smaller hole.</p>',
      check: (c) => all(
        () => (c.attachedTo(c.find('immersionHeater'), 'aluminiumBlock') ? true : 'Put the heater in the block.'),
        () => (c.attachedTo(c.find('thermometer'), 'aluminiumBlock') ? true : 'Put the thermometer in the block.'),
      ),
      demo: async (c) => {
        const b = c.role('block', 'aluminiumBlock', { x: 0, z: -0.1 });
        const h = c.role('heater', 'immersionHeater', { x: 0.3, z: 0.4 }); c.attach(h, b, 'heater');
        const t = c.role('therm', 'thermometer', { x: -0.3, z: 0.4 }); c.attach(t, b, 'thermo');
      },
    },
    {
      title: 'Wrap the block in insulation',
      text: '<p>Click the block and turn on <b>Wrapped in insulation</b>, to reduce energy lost to the surroundings.</p>',
      check: (c) => (c.find('aluminiumBlock')?.state.insulated ? true : 'Wrap the block in insulation.'),
      demo: async (c) => { c.set('block', 'insulated', true); },
    },
    {
      title: 'Connect the circuit',
      text: '<p>Connect the heater to the <b>power supply</b> with an <b>ammeter in series</b>, and a <b>voltmeter across the heater</b>.</p>',
      check: (c) => all(
        () => (c.series(c.find('ammeter'), c.find('immersionHeater')) ? true : 'Put the ammeter in series with the heater.'),
        () => (c.across(c.find('voltmeter'), c.find('immersionHeater')) ? true : 'Connect the voltmeter across the heater.'),
        () => { const h = c.find('immersionHeater'), p = c.find('powerSupply'); return p && (['+', '-'].some((t) => c.joined(h, t, p, '+') || c.joined(h, t, p, '-'))) ? true : 'Connect the heater back to the supply.'; },
      ),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.7, z: 0.25 }); c.role('am', 'ammeter', { x: -0.35, z: 0.3 }); c.role('vm', 'voltmeter', { x: 0.4, z: 0.25 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'heater', '+', 'red'); c.wire('heater', '-', 'psu', '-', 'black');
        c.wire('vm', '+', 'heater', '+', 'yellow'); c.wire('vm', '-', 'heater', '-', 'blue');
      },
    },
    {
      phase: 'do',
      title: 'Switch on and record the temperature every minute',
      text: '<p>Record the starting temperature. Set the supply to <b>12 V</b>, switch on and start the stopwatch. Record the temperature, V and I every 60 s for 10 minutes. (Use ×10 or 60× time to save waiting.)</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'V', 12); c.set('psu', 'on', true);
        const sw = c.role('watch', 'stopwatch', { x: 0.6, z: 0.45 });
        sw.state.t = 0; sw.state.running = true;
        const old = c.w.timeScale; c.w.timeScale = 60;
        const block = c.item('block');
        for (let k = 0; k <= 10; k++) {
          await until(() => sw.state.t >= k * 60, 20000);
          c.record({ t: k * 60, T: round(block.state.T + gauss() * 0.2, 0.5), V: c.lcd('vm'), I: c.lcd('am') });
        }
        sw.state.running = false; c.w.timeScale = old; c.set('psu', 'on', false);
      },
    },
  ],
  table: {
    rows: 11,
    columns: [
      { key: 't', label: 'Time (s)' }, { key: 'T', label: 'Temperature (°C)' }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' },
      { key: 'E', label: 'Energy E = VIt (J)', calc: (r) => r.V * r.I * r.t, dp: 0 },
    ],
  },
  graph: {
    x: 'E', y: 'T', xLabel: 'Energy / J', yLabel: 'Temperature / °C', fromOrigin: false,
    describe: (fit) => (fit ? `Gradient = ${fit.gradient.toExponential(2)} °C/J = 1/(mc) · with m = 1.0 kg: <b>c ≈ ${(1 / fit.gradient).toFixed(0)} J/kg °C</b>` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p><b>c = 1 / (m × gradient)</b>. The accepted value for aluminium is about 900 J/kg °C. Your value is likely to be higher, because some energy is lost to the surroundings.</p>',
  evaluation: '<ul><li>Energy lost to the surroundings makes the temperature rise smaller, so c comes out too big — insulation reduces this.</li><li>The thermometer lags behind the block: it keeps rising after the heater is switched off.</li><li>A drop of oil in the thermometer hole improves thermal contact.</li></ul>',
};

// ------------------------------------------------------- resistance of a wire
export const gResistance = {
  id: 'g-resistance', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Resistance of a wire',
  summary: 'How does the length of a wire affect its resistance?',
  aim: 'To investigate how the length of a wire affects its resistance.',
  theory: '<p>Resistance R = V / I. For a uniform wire, R is directly proportional to its length.</p>',
  variables: { independent: 'The length of the wire', dependent: 'The resistance (from V and I)', control: ['the same wire (same material and thickness)', 'temperature (keep the current small)'] },
  safety: ['The wire can get hot — use a low voltage and switch off between readings.'],
  kit: [{ id: 'resistanceWire' }, { id: 'powerSupply' }, { id: 'ammeter' }, { id: 'voltmeter' }],
  view: { position: [0, 1.75, 1.3], target: [0, 0.95, 0] },
  task: ['Build a circuit with an ammeter in series with the wire and a voltmeter across the length being tested.', 'Measure V and I for at least six lengths.', 'Calculate R and plot R against length.'],
  steps: [
    {
      title: 'Put the resistance wire on the bench',
      text: '<p>Add the <b>resistance wire on a metre rule</b>. The crocodile clip sets the length of wire in the circuit.</p>',
      check: (c) => (c.find('resistanceWire') ? true : 'Add the resistance wire.'),
      demo: async (c) => { c.role('rw', 'resistanceWire', { x: 0.15, z: -0.3 }); },
    },
    {
      title: 'Connect the ammeter in series',
      text: '<p>Connect: power supply <b>+</b> → <b>ammeter</b> → the <b>fixed end</b> of the wire; then the <b>crocodile clip</b> → power supply <b>−</b>.</p>',
      check: (c) => all(
        () => (c.series(c.find('ammeter'), c.find('resistanceWire')) ? true : 'The ammeter must be in series with the wire.'),
        () => { const rw = c.find('resistanceWire'), p = c.find('powerSupply'); return p && (c.joined(rw, 'clip', p, '-') || c.joined(rw, 'clip', p, '+') || c.joined(rw, 'end', p, '-')) ? true : 'Complete the circuit back to the supply.'; },
      ),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.75, z: 0.25 }); c.role('am', 'ammeter', { x: -0.35, z: 0.25 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'rw', 'end', 'red'); c.wire('rw', 'clip', 'psu', '-', 'black');
      },
    },
    {
      title: 'Connect the voltmeter across the wire',
      text: '<p>Connect the <b>voltmeter</b> across the wire being tested: one lead to the fixed end, one to the crocodile clip.</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('resistanceWire'), ['+', '-'], ['end', 'clip']) ? true : 'The voltmeter goes across the wire.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.55, z: 0.25 }); c.wire('vm', '+', 'rw', 'end', 'yellow'); c.wire('vm', '-', 'rw', 'clip', 'blue'); },
    },
    {
      phase: 'do',
      title: 'Take readings for different lengths',
      text: '<p>Set the supply to about 1.5 V and switch on. Move the clip to 10 cm, 20 cm … 90 cm, recording V and I each time.</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'V', 1.5); c.set('psu', 'on', true);
        for (const L of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) { c.set('rw', 'L', L); await c.wait(400); c.record({ L: L * 100, V: c.lcd('vm'), I: c.lcd('am') }); }
      },
    },
  ],
  table: { rows: 9, columns: [{ key: 'L', label: 'Length (cm)' }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' }, { key: 'R', label: 'R (Ω)', calc: (r) => r.V / r.I, dp: 2 }] },
  graph: { x: 'L', y: 'R', xLabel: 'Length / cm', yLabel: 'R / Ω', describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(3)} Ω/cm</b>` : '<span class="muted">Fill in at least two rows.</span>') },
  analysis: '<p>A straight line through (or near) the origin shows resistance is directly proportional to length: double the length, double the resistance.</p>',
  evaluation: '<ul><li>The wire heats up if the current is large, increasing its resistance.</li><li>A small intercept comes from the resistance of the clip contact.</li></ul>',
};

// ------------------------------------------------------- I–V characteristics
const PARTS_IV = ['fixedResistor', 'filamentLamp', 'diode'], IS_LAMP = /lamp|bulb|filament/i, IS_DIODE = /diode|led/i, IS_RESISTOR = /resist/i;
/** The component being tested: the one the voltmeter is across, or else one in line with the ammeter. */
const testing = (c) => { const has = PARTS_IV.map((t) => c.find(t)).filter(Boolean); return has.find((x) => c.across(c.find('voltmeter'), x)) || has.find((x) => c.series(c.find('ammeter'), x)) || has[0]; };
/** Move the ends of leads from one terminal to another: swap(lead end) gives the new end, or nothing to leave it alone. */
function rewire(c, swap) {
  for (const l of [...c.w.leads]) {
    const a = swap(l.a, l.b), b = swap(l.b, l.a); if (!a && !b) continue;
    const { color } = l; c.w.removeLead(l); c.w.addLead(a || l.a, b || l.b, color);
  }
}
const reverse = (c) => { const u = c.item('psu').uid; rewire(c, (e) => (e.uid === u ? { uid: u, id: e.id === '+' ? '-' : '+' } : null)); };
export const gIV = {
  id: 'g-iv', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE', 'A-level'],
  title: 'I–V characteristics',
  summary: 'Plot current–voltage graphs for a resistor, a filament lamp and a diode.',
  aim: 'To investigate the I–V characteristics of a fixed resistor, a filament lamp and a diode.',
  theory: '<p>For an ohmic resistor I ∝ V (a straight line). A filament lamp\'s resistance rises as it gets hotter, so its graph curves. A diode only conducts in one direction, above about 0.6 V.</p>',
  variables: { independent: 'The potential difference V across the component', dependent: 'The current I through it', control: ['the same component', 'temperature (for the resistor)'] },
  safety: ['The lamp gets hot.', 'Always use a protective resistor in series with a diode.'],
  kit: [{ id: 'powerSupply' }, { id: 'ammeter' }, { id: 'voltmeter' }, { id: 'fixedResistor' }, { id: 'filamentLamp' }, { id: 'diode' }],
  view: { position: [0, 1.7, 1.2], target: [0, 0.95, 0.05] },
  task: ['Connect the component in series with an ammeter and a variable supply, with a voltmeter across the component.', 'Record I for a range of V, then reverse the supply connections and repeat for negative values.', 'Plot I against V for each component.'],
  steps: [
    {
      title: 'Connect the component in series with the ammeter',
      text: '<p>Start with the <b>fixed resistor</b>. Connect: supply <b>+</b> → <b>ammeter</b> → resistor → supply <b>−</b>.</p>',
      check: (c) => {
        const am = c.find('ammeter');
        return PARTS_IV.some((t) => c.find(t) && c.series(am, c.find(t))) ? true : 'Put the ammeter in series with the component.';
      },
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.65, z: 0.2 }); c.role('am', 'ammeter', { x: -0.25, z: 0.3 }); c.role('comp', 'fixedResistor', { x: 0.15, z: 0.0, state: { R: 22 } });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'comp', 'a', 'red'); c.wire('comp', 'b', 'psu', '-', 'black');
      },
    },
    {
      title: 'Connect the voltmeter across the component',
      text: '<p>Connect the <b>voltmeter</b> across the resistor.</p>',
      check: (c) => (c.across(c.find('voltmeter'), testing(c)) ? true : 'Connect the voltmeter across the component.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.5, z: 0.25 }); c.wire('vm', '+', 'comp', 'a', 'yellow'); c.wire('vm', '-', 'comp', 'b', 'blue'); },
    },
    {
      phase: 'do',
      title: 'Test the resistor, the lamp and the diode',
      text: '<p>Switch on and raise the supply voltage 1 V at a time up to 6 V, recording V and I each time. Then swap the supply leads over and repeat, for negative values. Do the same for the <b>filament lamp</b>, and for the <b>diode</b> with the resistor in series to protect it. Take readings closer together near 0.6 V for the diode. Write which component it is in the first column.</p>',
      check: (c) => {
        const names = groupNames(c.said, 'comp'), n = (re) => c.rows.filter((r, i) => re.test(names[i]) && Number.isFinite(r.V) && Number.isFinite(r.I)).length;
        for (const [re, name] of [[IS_RESISTOR, 'fixed resistor'], [IS_LAMP, 'filament lamp'], [IS_DIODE, 'diode']]) if (n(re) < 4) return n(re) ? `Take at least four readings for the ${name}.` : `Now test the ${name}.`;
        return true;
      },
      results: true,
      demo: async (c) => {
        const take = async (comp, volts, sign = 1) => { for (const v of volts) { c.set('psu', 'V', v); await c.wait(300); c.record({ comp, V: sign * Math.abs(parseFloat(c.lcd('vm'))), I: sign * Math.abs(parseFloat(c.lcd('am'))) }); } };
        c.set('psu', 'on', true);
        await take('Resistor', [0, 1, 2, 3, 4, 5, 6]); reverse(c); await take('Resistor', [2, 4, 6], -1); reverse(c);
        // the lamp takes the resistor's place
        const r = c.item('comp'), vm = c.item('vm'), lamp = c.role('lamp', 'filamentLamp', { x: 0.15, z: 0 });
        if (r.obj.position.distanceTo(lamp.obj.position) < 0.2) c.role('comp', 'fixedResistor', { x: -0.1, z: -0.3 });
        rewire(c, (e) => (e.uid === r.uid ? { uid: lamp.uid, id: e.id } : null));
        await take('Lamp', [0, 0.5, 1, 2, 3, 4, 5, 6]); reverse(c); await take('Lamp', [0.5, 1, 2, 4, 6], -1); reverse(c);
        // then the diode, with the resistor back in the loop to protect it
        c.role('lamp', 'filamentLamp', { x: 0.55, z: -0.3 }); const d = c.role('diode', 'diode', { x: 0.15, z: 0 });
        rewire(c, (e, other) => (e.uid !== lamp.uid ? null : e.id === 'a' && other.uid !== vm.uid ? { uid: r.uid, id: 'a' } : { uid: d.uid, id: e.id }));
        c.wire(r, 'b', d, 'a', 'red');
        await take('Diode', [0.4, 0.6, 0.7, 0.8, 1, 2, 4, 6]); reverse(c); await take('Diode', [2, 4, 6], -1); reverse(c);
      },
    },
  ],
  table: { rows: 18, want: 12, columns: [{ key: 'comp', label: 'Component', text: true }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' }] },
  graph: {
    x: 'V', y: 'I', xLabel: 'V / V', yLabel: 'I / A', split: 'comp', straight: (name) => !IS_LAMP.test(name) && !IS_DIODE.test(name), line: 'Draw a <b>straight line</b> for the resistor, and <b>smooth curves</b> for the lamp and the diode.',
    describe: (fit) => (fit ? `Resistor: gradient = 1/R ≈ ${fit.gradient.toFixed(4)} A/V, so <b>R ≈ ${(1 / fit.gradient).toFixed(1)} Ω</b> · the lamp and the diode give curves, because their resistance changes` : '<span class="muted">Fill in at least two rows for the resistor to work out its resistance.</span>'),
  },
  analysis: '<p>Resistor: straight line through the origin (ohmic). Lamp: the gradient gets smaller as V increases — its resistance rises as it heats up. Diode: almost no current until about 0.6 V forward, and none in reverse.</p>',
  evaluation: '<ul><li>Switch off between readings so the resistor does not heat up.</li><li>Take more readings where the graph curves (lamp near 0 V, diode near 0.6 V).</li></ul>',
};

// ------------------------------------------------------------- ripple tank
export const gWaves = {
  id: 'g-waves', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Waves in a ripple tank',
  summary: 'Measure the wavelength and frequency of water waves and calculate their speed.',
  aim: 'To measure the frequency and wavelength of water waves in a ripple tank and calculate their speed.',
  theory: '<p>Wave speed <b>v = f λ</b>. If the depth of water stays the same, the speed stays the same, so a higher frequency gives a shorter wavelength.</p>',
  variables: { independent: 'The frequency of the motor', dependent: 'The wavelength', control: ['the depth of the water'] },
  safety: ['Mop up any spilled water — it is a slip hazard and a danger near the electrical supply.'],
  kit: [{ id: 'rippleTank' }],
  view: { position: [0, 1.55, 0.75], target: [0, 0.95, -0.05] },
  task: ['Switch on the ripple tank.', 'Measure the length of 10 waves on the paper below the tank (11 bright lines) and divide by 10.', 'Repeat for several frequencies and calculate v = f λ for each.'],
  steps: [
    {
      title: 'Set up the ripple tank',
      text: '<p>Put the <b>ripple tank</b> on the bench and switch on the motor and lamp. Each wave crest acts like a lens and focuses the light, so it shows as a bright line on the paper underneath.</p>',
      check: (c) => (c.find('rippleTank')?.state.on ? true : 'Add the ripple tank and switch it on.'),
      demo: async (c) => { c.role('tank', 'rippleTank', { x: 0, z: -0.1, state: { on: true, f: 8 } }); },
    },
    {
      phase: 'do',
      title: 'Measure the wavelength',
      text: '<p>Use the centimetre marks on the paper to measure across <b>10 wavelengths</b>, then divide by 10. That\'s from the first bright line to the <b>eleventh</b>: count the first one as zero.</p>',
      demo: async (c) => { c.look({ position: [0, 1.4, 0.3], target: [0, 0.93, -0.1] }); },
    },
    {
      phase: 'do',
      title: 'Change the frequency and repeat',
      text: '<p>Set different frequencies and repeat. Calculate the wave speed each time.</p>',
      results: true,
      demo: async (c) => {
        for (const f of [6, 8, 10, 12, 15]) { c.set('tank', 'f', f); await c.wait(600); c.record({ f, x: round((10 * 0.24 / f) * 100 * (1 + 0.02 * gauss()), 0.1) }); }
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'f', label: 'Frequency (Hz)' }, { key: 'x', label: 'Length of 10 waves (cm)' },
      { key: 'lam', label: 'λ (m)', calc: (r) => r.x / 1000, dp: 4 },
      { key: 'v', label: 'v = fλ (m/s)', calc: (r) => (r.f * r.x) / 1000, dp: 3 },
      { key: 'invf', label: '1/f (s)', calc: (r) => 1 / r.f, dp: 3 },
    ],
  },
  graph: { x: 'invf', y: 'lam', xLabel: '1/f / s', yLabel: 'λ / m', describe: (fit) => (fit ? `Gradient = <b>v ≈ ${fit.gradient.toFixed(3)} m/s</b>` : '<span class="muted">Fill in at least two rows.</span>') },
  analysis: '<p>v = fλ is about the same at every frequency: the speed depends on the depth of the water, not the frequency. λ against 1/f is a straight line with gradient v.</p>',
  evaluation: '<ul><li>The waves move, which makes them hard to measure — a stroboscope or a photo freezes the pattern.</li><li>Measuring across 10 waves reduces the uncertainty in λ.</li></ul>',
};

// ------------------------------------------------- acceleration: force and mass
function loggerA(c) {
  const lg = c.find('dataLogger');
  const txt = lg?.rt.lastText || '';
  const m = txt.match(/a = (-?[\d.]+)/);
  return m ? parseFloat(m[1]) : NaN;
}
export const gAccel = {
  id: 'g-acceleration', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Acceleration: force and mass',
  summary: 'Pull a trolley with hanging masses and use light gates to measure its acceleration.',
  aim: 'To investigate how the acceleration of a trolley depends on the resultant force on it, keeping the total mass constant.',
  theory: '<p>Newton\'s second law: <b>F = m a</b>. The falling masses pull the whole system (trolley + hanging masses), so with the total mass kept constant, acceleration should be directly proportional to the force. The gradient of a against F is 1/m.</p>',
  variables: { independent: 'The accelerating force (weight of the hanging masses)', dependent: 'The acceleration of the trolley', control: ['the total mass (move masses from the trolley to the hanger)', 'friction compensated by tilting the runway', 'the start position'] },
  safety: ['Put something soft on the floor to catch the falling masses.', 'Stop the trolley before it hits the pulley.'],
  kit: [{ id: 'ramp' }, { id: 'trolley' }, { id: 'benchPulley' }, { id: 'massHanger' }, { id: 'slottedMasses' }, { id: 'lightGate', qty: 2 }, { id: 'dataLogger' }],
  view: { position: [1.05, 1.5, 1.3], target: [1.2, 0.98, 0] },
  task: [
    'Set up a runway with a pulley at the end, and a trolley on it.',
    'Place two light gates across the runway and connect them to a data logger.',
    'Tilt the runway to compensate for friction.',
    'Pull the trolley with a hanging mass. Move masses from the trolley to the hanger one at a time, measuring the acceleration each time.',
    'Plot acceleration against force.',
  ],
  steps: [
    {
      title: 'Set up the runway at the end of the bench',
      text: '<p>Put the <b>runway</b> on the bench with its low end near the right-hand end of the bench.</p>',
      check: (c) => (c.find('ramp') ? true : 'Add the runway.'),
      demo: async (c) => { c.role('ramp', 'ramp', { x: 1.2, z: 0, state: { angle: 0 } }); },
    },
    {
      title: 'Clamp a pulley to the end of the bench',
      text: '<p>Clamp a <b>bench pulley</b> to the edge of the bench, in line with the runway.</p>',
      check: (c) => { const p = c.find('benchPulley'), r = c.find('ramp'); return p && r && Math.abs(p.obj.position.z - r.obj.position.z) < 0.06 ? true : 'Clamp a pulley in line with the runway.'; },
      demo: async (c) => { c.role('pulley', 'benchPulley', { x: 1.8, z: 0 }); },
    },
    {
      title: 'Put the trolley on the runway',
      text: '<p>Drag the <b>trolley</b> onto the high end of the runway, facing the pulley.</p>',
      check: (c) => (c.attachedTo(c.find('trolley'), 'ramp') ? true : 'Drag the trolley onto the runway.'),
      demo: async (c) => { const t = c.role('trolley', 'trolley', { x: 0.4, z: 0.45, state: { load: 5 } }); c.attach(t, 'ramp', 'deck'); },
    },
    {
      title: 'Place two light gates across the runway',
      text: '<p>Stand two <b>light gates</b> across the runway, about 40 cm apart, so the card on top of the trolley will break each beam. Adjust the beam height if needed.</p>',
      check: (c) => { const gs = c.all('lightGate'); return gs.length >= 2 ? true : 'You need two light gates.'; },
      demo: async (c) => { c.role('gateA', 'lightGate', { x: 1.02, z: 0 }); c.role('gateB', 'lightGate', { x: 1.45, z: 0 }); },
    },
    {
      title: 'Connect the light gates to the data logger',
      text: '<p>Connect the gate nearer the start to input <b>A</b> of the <b>data logger</b> and the other to input <b>B</b>. Check the card length is set to 10 cm.</p>',
      check: (c) => { const lg = c.find('dataLogger'); if (!lg) return 'Add a data logger.'; const gs = c.all('lightGate'); return gs.some((g) => c.joined(g, 'sig', lg, 'A')) && gs.some((g) => c.joined(g, 'sig', lg, 'B')) ? true : 'Connect one gate to A and the other to B.'; },
      demo: async (c) => { c.role('logger', 'dataLogger', { x: 0.8, z: 0.45 }); c.wire('gateA', 'sig', 'logger', 'A', 'yellow'); c.wire('gateB', 'sig', 'logger', 'B', 'yellow'); },
    },
    {
      phase: 'do',
      title: 'Compensate for friction',
      text: '<p>With nothing pulling the trolley, give it a small push. Increase the runway angle until the speeds at gates A and B are the same — the trolley then rolls at a steady speed, so friction is balanced. Then put the trolley back at the start.</p>',
      hint: 'You need less than 1°. Compare the two speeds shown on the data logger.',
      check: (c) => (Math.abs((c.find('ramp')?.state.angle ?? 0) - 0.86) < 0.25 ? true : 'Adjust the angle until both speeds are the same.'),
      demo: async (c) => {
        const r = c.item('ramp'), t = c.item('trolley');
        c.set(r, 'angle', 0.9);
        t.state.s = 0.12; t.state.s0 = 0.12; t.state.v = 0.45; t.state.moving = true;
        c.look({ position: [1.25, 1.3, 0.75], target: [1.2, 0.98, 0] });
        await c.wait(2500);
        t.state.moving = false; t.state.s = 0.12; t.state.v = 0; c.w.updateAttached(t);
      },
    },
    {
      title: 'Attach the string and the mass hanger',
      text: '<p>Click the trolley\'s <b>hook</b>, then the <b>pulley</b>, to tie a string between them. Hang the <b>mass hanger</b> on the string. Put 5 × 100 g on the trolley so you can move them to the hanger later.</p>',
      check: (c) => { const t = c.find('trolley'), p = c.find('benchPulley'); const tied = t && p && c.w.leads.some((l) => l.kind === 'mech' && [l.a.uid, l.b.uid].includes(t.uid) && [l.a.uid, l.b.uid].includes(p.uid)); return tied && c.attachedTo(c.find('massHanger'), 'benchPulley') ? true : tied ? 'Hang the mass hanger on the string.' : 'Tie the string from the trolley to the pulley.'; },
      demo: async (c) => { c.wire('trolley', 'hook', 'pulley', 'top'); const h = c.role('hanger', 'massHanger', { x: 1.3, z: 0.45 }); c.attach(h, 'pulley', 'hook'); c.set('trolley', 'load', 5); },
    },
    {
      phase: 'do',
      title: 'Measure the acceleration for different forces',
      text: '<p>Release the trolley from the start and read the acceleration on the data logger. Then move one 100 g mass from the trolley to the hanger (so the total mass stays the same) and repeat, up to 500 g on the hanger. The force is the weight of the hanging masses.</p>',
      results: true,
      demo: async (c) => {
        const t = c.item('trolley'), h = c.item('hanger'), lg = c.item('logger');
        for (let n = 0; n <= 4; n++) {
          h.state.masses = n; c.w.B(h).apply(h, c.w); c.set(t, 'load', 5 - n);
          t.state.s = 0.12; t.state.s0 = 0.12; t.state.v = 0; c.w.updateAttached(t);
          lg.rt.clearAt = c.w.t;
          await c.wait(300);
          t.state.moving = true;
          await until(() => !t.state.moving, 8000); await c.wait(200);
          c.record({ m: 100 + 100 * n, a: round(loggerA(c), 0.01) });
          t.state.s = 0.12; t.state.v = 0; c.w.updateAttached(t);
        }
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'm', label: 'Hanging mass (g)' },
      { key: 'F', label: 'Force F (N)', calc: (r) => (r.m / 1000) * 9.8, dp: 2 },
      { key: 'a', label: 'Acceleration a (m/s²)' },
    ],
  },
  graph: { x: 'F', y: 'a', xLabel: 'F / N', yLabel: 'a / m/s²', describe: (fit) => (fit ? `Gradient = ${fit.gradient.toFixed(3)} /kg = 1/m · so the total mass m ≈ <b>${(1 / fit.gradient).toFixed(2)} kg</b>` : '<span class="muted">Fill in at least two rows.</span>') },
  analysis: '<p>A straight line through the origin shows acceleration is directly proportional to force (with mass constant): F = ma. The gradient is 1 / (total mass of trolley + hanger + masses).</p>',
  evaluation: '<ul><li>If friction is not fully compensated, the line will not pass through the origin.</li><li>Light gates remove reaction-time errors; using a stopwatch instead would give much less precise results.</li></ul>',
};

// ---------------------------------------------------------------- density
function underSpout(c) {
  const can = c.find('eurekaCan'), cyl = c.find('measuringCylinder');
  if (!can || !cyl) return false;
  const sp = can.obj.localToWorld(can.obj.userData.spout.clone());
  return Math.hypot(cyl.obj.position.x - sp.x, cyl.obj.position.z - sp.z) < 0.04;
}
export const gDensity = {
  id: 'g-density', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Density',
  summary: 'Find the density of a regular solid, an irregular object and water.',
  aim: 'To determine the densities of a regular solid, an irregularly shaped object and a liquid.',
  theory: '<p><b>Density ρ = mass ÷ volume</b>. For a regular solid, calculate the volume from its dimensions. For an irregular object, measure the volume of water it displaces.</p>',
  variables: { independent: 'The object or material', dependent: 'Its density', control: ['using the same balance and measuring cylinder'] },
  safety: ['Wipe up spilled water straight away.', 'Lower objects gently so the glass does not break.'],
  kit: [{ id: 'balance' }, { id: 'ruler30' }, { id: 'metalCube' }, { id: 'stone' }, { id: 'eurekaCan' }, { id: 'measuringCylinder' }],
  view: { position: [0, 1.5, 0.9], target: [0, 0.97, 0] },
  task: [
    'Regular solid: measure the sides of the metal cube and weigh it.',
    'Irregular object: weigh the stone, then find its volume with a eureka can and a measuring cylinder.',
    'Liquid: weigh a measuring cylinder, then add 50 ml of water and weigh it again.',
    'Calculate each density.',
  ],
  steps: [
    {
      title: 'Measure the sides of the cube',
      text: '<p>Put the <b>metal cube</b> on the bench and measure its length, width and height with a <b>30 cm ruler</b>. Volume = length × width × height.</p>',
      check: (c) => (c.find('metalCube') && c.find('ruler30') ? true : 'You need the cube and a ruler.'),
      demo: async (c) => { const cube = c.role('cube', 'metalCube', { x: -0.35, z: 0.15 }); c.role('ruler', 'ruler30', { x: -0.35, z: 0.2 }); c.look({ position: [-0.35, 1.15, 0.35], target: [-0.35, 0.93, 0.17] }); },
    },
    {
      title: 'Weigh the cube',
      text: '<p>Put the <b>top-pan balance</b> on the bench, press Tare, then put the cube on the pan and record its mass.</p>',
      check: (c) => (c.attachedTo(c.find('metalCube'), 'balance') ? true : 'Put the cube on the balance.'),
      demo: async (c) => { const b = c.role('bal', 'balance', { x: 0, z: 0.1 }); c.attach('cube', b, 'pan'); c.look({ position: [0, 1.2, 0.45], target: [0, 0.97, 0.1] }); await c.wait(500); c.record({ obj: 'Metal cube', m: parseFloat(c.lcd(b)), V: 27.0 }); },
    },
    {
      title: 'Weigh the stone',
      text: '<p>Take the cube off and weigh the <b>stone</b>.</p>',
      check: (c) => (c.attachedTo(c.find('stone'), 'balance') ? true : 'Put the stone on the balance.'),
      demo: async (c) => { const cube = c.item('cube'); c.w.detach(cube); c.w.place(cube, -0.35, 0.15); const s = c.role('stone', 'stone', { x: 0.25, z: 0.4 }); c.attach(s, 'bal', 'pan'); await c.wait(500); },
    },
    {
      title: 'Fill the eureka can',
      text: '<p>Put the <b>eureka can</b> on the bench and fill it until water drips from the spout. Wait for the dripping to stop.</p>',
      check: (c) => (c.find('eurekaCan')?.state.full ? true : 'Fill the eureka can to the spout.'),
      demo: async (c) => { const can = c.role('can', 'eurekaCan', { x: 0.35, z: -0.2 }); c.set(can, 'full', true); },
    },
    {
      title: 'Put a measuring cylinder under the spout',
      text: '<p>Put an empty <b>measuring cylinder</b> under the spout to catch the water.</p>',
      check: (c) => (underSpout(c) ? true : 'Move the measuring cylinder right under the spout.'),
      demo: async (c) => { const can = c.item('can'); const sp = can.obj.localToWorld(can.obj.userData.spout.clone()); c.role('cyl', 'measuringCylinder', { x: sp.x, z: sp.z, state: { V: 0 } }); },
    },
    {
      title: 'Lower the stone into the can',
      text: '<p>Drag the stone into the eureka can. The water it pushes out flows into the measuring cylinder: that is the volume of the stone. Read it at eye level.</p>',
      check: (c) => (c.attachedTo(c.find('stone'), 'eurekaCan') ? true : 'Lower the stone into the eureka can.'),
      demo: async (c) => {
        const s = c.item('stone'); c.attach(s, 'can', 'sink');
        await c.wait(400); const cyl = c.item('cyl');
        c.look({ position: [cyl.obj.position.x, 1.07, cyl.obj.position.z + 0.25], target: [cyl.obj.position.x, 1.0, cyl.obj.position.z] });
        c.record({ obj: 'Stone', m: 52.6, V: round(cyl.state.V, 0.5) });
      },
    },
    {
      phase: 'do',
      title: 'Find the density of water',
      text: '<p>Put the empty measuring cylinder on the balance and press Tare. Add 50 ml of water, read the exact volume and the mass.</p>',
      results: true,
      demo: async (c) => {
        const s = c.item('stone'); c.w.detach(s); c.w.place(s, 0.25, 0.4);
        const cyl = c.item('cyl'); cyl.state.V = 0; c.attach(cyl, 'bal', 'pan');
        const b = c.item('bal'); await c.wait(300); b.state.tare = b.rt.raw || 0;
        cyl.state.V = 50; await c.wait(400);
        c.record({ obj: 'Water', m: parseFloat(c.lcd(b)), V: 50 });
      },
    },
  ],
  table: {
    rows: 4,
    columns: [
      { key: 'obj', label: 'Object', text: true },
      { key: 'm', label: 'Mass (g)' }, { key: 'V', label: 'Volume (cm³)' },
      { key: 'rho', label: 'Density (g/cm³)', calc: (r) => r.m / r.V, dp: 2 },
    ],
  },
  analysis: '<p>Density = mass ÷ volume. Multiply g/cm³ by 1000 to get kg/m³. Water is about 1.0 g/cm³; the stone is about 2.7 g/cm³ (like granite) and the cube about 8.5 g/cm³ (brass).</p>',
  evaluation: '<ul><li>The smallest volumes have the largest percentage uncertainty — use the smallest measuring cylinder that fits.</li><li>Some water stays in the spout of the eureka can, so the measured volume can be slightly too small.</li><li>Read the bottom of the meniscus at eye level.</li></ul>',
};

// ----------------------------------------------------------- thermal insulation
const INS = [['none', 'No insulation'], ['newspaper', 'Newspaper'], ['bubble', 'Bubble wrap'], ['cotton', 'Cotton wool'], ['foam', 'Foam']];
const INS_K = { none: 0.55 / 727, newspaper: 0.38 / 727, bubble: 0.31 / 727, cotton: 0.24 / 727, foam: 0.18 / 727 }; // h / heat capacity
export const gInsulation = {
  id: 'g-insulation', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Thermal insulation',
  summary: 'Compare how well different materials keep a beaker of hot water warm.',
  aim: 'To investigate how effective different materials are as thermal insulators, by measuring how quickly a beaker of hot water cools.',
  theory: '<p>Hot water loses energy to the surroundings by conduction, convection and evaporation. A good insulator traps air and reduces the rate of energy transfer, so the water cools more slowly.</p>',
  variables: { independent: 'The insulating material', dependent: 'The temperature drop in 10 minutes', control: ['the volume and starting temperature of the water', 'the thickness of insulation', 'using a lid (or not) each time'] },
  safety: ['Take care with hot water — it can scald.', 'Stand the beaker on a heat-proof mat and do not carry it while full.'],
  kit: [{ id: 'beaker' }, { id: 'thermometer' }, { id: 'stopwatch' }],
  view: { position: [0, 1.4, 0.75], target: [0, 1.0, 0] },
  task: ['Wrap the beaker in one of the materials.', 'Fill it with hot water, put the thermometer in, and record the temperature at the start and after 10 minutes.', 'Repeat with each material, and with no insulation.', 'Compare the temperature drops.'],
  steps: [
    {
      title: 'Put a thermometer in the beaker',
      text: '<p>Put a <b>beaker</b> on the bench and drag a <b>thermometer</b> into it.</p>',
      check: (c) => (c.attachedTo(c.find('thermometer'), 'beaker') ? true : 'Put the thermometer in the beaker.'),
      demo: async (c) => { const b = c.role('beaker', 'beaker', { x: 0, z: 0 }); const t = c.role('therm', 'thermometer', { x: 0.25, z: 0.3 }); c.attach(t, b, 'thermo'); },
    },
    {
      title: 'Wrap the beaker and fill it with hot water',
      text: '<p>Click the beaker, choose an <b>insulating material</b> and fill it with hot water. Start the <b>stopwatch</b> and record the starting temperature.</p>',
      check: (c) => { const b = c.find('beaker'); return (b?.state.ins || 'none') === 'none' ? 'Click the beaker and wrap it in one of the materials.' : b.state.T > 50 ? true : 'Fill the beaker with hot water.'; },
      demo: async (c) => { c.set('beaker', 'ins', 'newspaper'); c.set('beaker', 'T', 80); c.role('watch', 'stopwatch', { x: 0.3, z: 0.1 }); c.look({ position: [0.05, 1.12, 0.3], target: [0, 1.05, 0] }); },
    },
    {
      phase: 'do',
      title: 'Record the temperature after 10 minutes',
      text: '<p>After 10 minutes, read the thermometer again. (Use 60× time so you only wait 10 seconds.) Then repeat with each of the other materials, starting from the same temperature.</p>',
      results: true,
      demo: async (c) => {
        const b = c.item('beaker'), th = c.item('therm');
        for (const [k, name] of INS) {
          c.set(b, 'ins', k); b.state.T = 80; th.state.T = 80;
          await c.wait(500);
          const T10 = 20 + 60 * Math.exp(-INS_K[k] * 600);
          b.state.T = T10; th.state.T = T10;
          await c.wait(400);
          c.record({ mat: name, T0: 80, T10: round(T10 + gauss() * 0.3, 0.5) });
        }
      },
    },
  ],
  table: { rows: 5, columns: [{ key: 'mat', label: 'Material', text: true }, { key: 'T0', label: 'Start temp (°C)' }, { key: 'T10', label: 'After 10 min (°C)' }, { key: 'drop', label: 'Drop (°C)', calc: (r) => r.T0 - r.T10, dp: 1 }] },
  analysis: '<p>The smaller the temperature drop, the better the insulator. Materials that trap air (cotton wool, foam, bubble wrap) are the best insulators. A lid reduces energy loss by evaporation and convection from the surface.</p>',
  evaluation: '<ul><li>Keep the thickness of each material the same for a fair test.</li><li>Starting temperatures should be the same, because water cools faster when it is hotter.</li></ul>',
};

// --------------------------------------------------------------- refraction
function sheetAngles(c) {
  const sh = c.find('tracingSheet');
  if (!sh || sh.state.lines.length < 2) return null;
  const ang = ([[x1, z1], [x2, z2]]) => (Math.atan2(Math.abs(x2 - x1), Math.abs(z2 - z1)) * 180) / Math.PI;
  return { i: ang(sh.state.lines[0]), r: ang(sh.state.lines[1]) };
}
export const gRefraction = {
  id: 'g-refraction', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE', 'A-level'],
  title: 'Refraction of light',
  summary: 'Trace rays through a glass block and measure angles of incidence and refraction.',
  aim: 'To investigate how the angle of refraction depends on the angle of incidence for light entering a glass block, and find the refractive index.',
  theory: '<p>Light slows down and bends towards the normal as it enters glass. Snell\'s law: <b>n = sin i ÷ sin r</b>. A graph of sin i against sin r is a straight line with gradient n.</p>',
  variables: { independent: 'The angle of incidence i', dependent: 'The angle of refraction r', control: ['the same glass block', 'the same colour of light'] },
  safety: ['The ray box gets hot — let it cool before moving it.', 'Work in a dim room but keep the floor clear.'],
  kit: [{ id: 'rayBox' }, { id: 'glassBlock' }, { id: 'protractor' }],
  view: { position: [0.35, 1.35, 0.45], target: [0.4, 0.93, -0.25] },
  task: ['Shine a ray from a ray box into a glass block at an angle.', 'Mark the rays and the outline, lift the block off, and measure i and r from the normal with a protractor.', 'Repeat for at least five angles. Plot sin i against sin r.'],
  steps: [
    {
      title: 'Put the glass block on the bench',
      text: '<p>Put the <b>glass block</b> on the bench (in real life, on a sheet of paper so you can draw round it).</p>',
      check: (c) => (c.find('glassBlock') ? true : 'Add a glass block.'),
      demo: async (c) => { c.role('block', 'glassBlock', { x: 0.55, z: -0.3, yaw: Math.PI / 2 + 0.52 }); },
    },
    {
      title: 'Shine a ray into the block at an angle',
      text: '<p>Put the <b>ray box</b> a little way from the block, switch it on and aim the ray at the long side of the block, at an angle to it. Rotate the ray box (or the block) with <kbd>R</kbd>.</p>',
      check: (c) => (c.all('rayBox').some((r) => r.rt.hit) || c.find('tracingSheet') ? true : 'Aim the ray at the glass block and switch the ray box on.'),
      demo: async (c) => { c.role('ray', 'rayBox', { x: 0.2, z: -0.3, yaw: 0, state: { on: true } }); },
    },
    {
      title: 'Mark the rays and lift the block off',
      text: '<p>Click the block and choose <b>Mark the rays, then lift the block off</b>. The outline, the rays and the normal (dashed) are drawn on the paper.</p>',
      check: (c) => (c.find('tracingSheet') ? true : 'Mark the rays and lift the block.'),
      demo: async (c) => { const b = c.item('block'); const ray = c.item('ray'); await c.wait(200); c.w.B(b).controls(b, c.w)[0].items[0].run(); },
    },
    {
      title: 'Put the protractor on the tracing',
      text: '<p>Drag the <b>protractor</b> onto the tracing. It snaps to the point where the ray entered the block, with its dashed 0° line along the normal.</p>',
      check: (c) => (c.attachedTo(c.find('protractor'), 'tracingSheet') ? true : 'Put the protractor on the tracing.'),
      demo: async (c) => { const p = c.role('prot', 'protractor', { x: 0.1, z: 0.3 }); c.attach(p, c.find('tracingSheet'), 'centre'); const s = c.find('tracingSheet'); c.look({ position: [s.obj.position.x, 1.18, s.obj.position.z + 0.08], target: [s.obj.position.x, 0.92, s.obj.position.z] }); },
    },
    {
      phase: 'do',
      title: 'Measure i and r, then repeat',
      text: '<p>Read the angle of incidence <b>i</b> (between the incoming ray and the normal) and the angle of refraction <b>r</b> (between the ray inside the block and the normal). Put the block back, change the angle and repeat for at least five angles.</p>',
      results: true,
      demo: async (c) => {
        const b = c.item('block'), ray = c.item('ray');
        for (const deg of [10, 20, 30, 40, 50, 55]) {
          for (const s of c.all('tracingSheet')) c.w.remove(s);
          if (b.state.lifted) { b.state.lifted = false; }
          b.yaw = Math.PI / 2 + (deg * Math.PI) / 180; c.w.place(b, 0.55, -0.3);
          c.set(ray, 'on', true);
          await c.wait(350);
          if (!ray.rt.hit) continue;
          c.w.B(b).controls(b, c.w)[0].items[0].run();
          await c.wait(200);
          const a = sheetAngles(c);
          if (a) c.record({ i: Math.round(a.i), r: Math.round(a.r + gauss() * 0.4) });
        }
        const p = c.item('prot'); const s = c.find('tracingSheet'); if (p && s) c.attach(p, s, 'centre');
      },
    },
  ],
  table: {
    rows: 6,
    columns: [
      { key: 'i', label: 'i (°)' }, { key: 'r', label: 'r (°)' },
      { key: 'si', label: 'sin i', calc: (r) => Math.sin((r.i * Math.PI) / 180), dp: 3 },
      { key: 'sr', label: 'sin r', calc: (r) => Math.sin((r.r * Math.PI) / 180), dp: 3 },
    ],
  },
  graph: { x: 'sr', y: 'si', xLabel: 'sin r', yLabel: 'sin i', describe: (fit) => (fit ? `Gradient = refractive index <b>n ≈ ${fit.gradient.toFixed(2)}</b>` : '<span class="muted">Fill in at least two rows.</span>') },
  analysis: '<p>r is always smaller than i: light bends towards the normal entering glass. sin i ÷ sin r is constant — the refractive index n (about 1.5 for glass).</p>',
  evaluation: '<ul><li>A thin ray and a sharp pencil make the angles more precise (±1°).</li><li>Small angles have a large percentage uncertainty, so use a range up to about 60°.</li></ul>',
};

// ----------------------------------------------------------------- infrared
const FACES = ['Matt black', 'Matt white', 'Shiny silver', 'Shiny black'];
export const gInfrared = {
  id: 'g-infrared', group: 'GCSE', spec: 'AQA GCSE RP', levels: ['GCSE'],
  title: 'Infrared radiation from surfaces',
  summary: 'Use a Leslie cube to compare the infrared emitted by different surfaces.',
  aim: 'To investigate how the amount of infrared radiation emitted by a surface depends on the nature of that surface.',
  theory: '<p>All objects emit infrared radiation; hotter objects emit more. At the same temperature, <b>matt black</b> surfaces are the best emitters and <b>shiny silver</b> surfaces the worst.</p>',
  variables: { independent: 'The type of surface', dependent: 'The infrared detector reading', control: ['the water temperature', 'the distance from the detector to the surface'] },
  safety: ['The Leslie cube is full of very hot water — do not touch it or knock it over.'],
  kit: [{ id: 'leslieCube' }, { id: 'irDetector' }, { id: 'ruler30' }],
  view: { position: [0.15, 1.3, 0.55], target: [0.1, 0.98, 0] },
  task: ['Fill the Leslie cube with very hot water.', 'Point the infrared detector at one face from 10 cm away and record the reading.', 'Turn the cube to each face in turn, keeping the distance the same.', 'Compare the readings.'],
  steps: [
    {
      title: 'Fill the Leslie cube with hot water',
      text: '<p>Put the <b>Leslie cube</b> on the bench and fill it with very hot water.</p>',
      check: (c) => (c.find('leslieCube')?.state.T > 60 ? true : 'Fill the cube with hot water.'),
      demo: async (c) => { const lc = c.role('cube', 'leslieCube', { x: 0, z: 0 }); c.set(lc, 'T', 85); },
    },
    {
      title: 'Point the detector at a face, 10 cm away',
      text: '<p>Place the <b>infrared detector</b> 10 cm from one face, pointing straight at it. Measure the distance with a ruler.</p>',
      check: (c) => (parseFloat(c.lcd(c.find('irDetector'))) > 0.5 ? true : 'Point the detector at a face of the cube.'),
      demo: async (c) => { const cube = c.item('cube'); c.role('det', 'irDetector', { x: cube.obj.position.x + 0.19, z: cube.obj.position.z, yaw: 0 }); c.role('ruler', 'ruler30', { x: 0.12, z: 0.09 }); await c.wait(500); },
    },
    {
      phase: 'do',
      title: 'Measure each face in turn',
      text: '<p>Record the reading, then rotate the cube (<kbd>R</kbd> three times = 45°, so six times for 90°) to bring the next face round. Keep the detector in the same place.</p>',
      results: true,
      demo: async (c) => {
        const cube = c.item('cube');
        for (let k = 0; k < 4; k++) {
          cube.yaw = (k * Math.PI) / 2; c.w.place(cube, cube.obj.position.x, cube.obj.position.z);
          await c.wait(1600);
          c.record({ face: FACES[k], mV: parseFloat(c.lcd('det')) });
        }
      },
    },
  ],
  table: { rows: 4, columns: [{ key: 'face', label: 'Surface', text: true }, { key: 'mV', label: 'Detector reading (mV)' }] },
  analysis: '<p>Matt black emits the most infrared and shiny silver the least. Dull, dark surfaces are good emitters (and good absorbers); light, shiny surfaces are poor emitters (and good reflectors).</p>',
  evaluation: '<ul><li>The water cools during the experiment, so take the readings quickly or repeat in a different order.</li><li>Keep the detector the same distance away and pointing straight at the centre of each face.</li></ul>',
};
