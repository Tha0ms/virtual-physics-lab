// AQA GCSE physics required practicals.
import * as THREE from 'three';
import { G, gauss, round, all, simWait, until } from './helpers.js';

const GC = ['GCSE'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------- Hooke's law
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
    'Record the position of the pointer at the bottom of the spring.',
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
        const st2 = c.role('stand2', 'clampStand', { x: p.x + 0.19, z: -0.006, state: { h: 0.6, angle: 180 } });
        const r = c.role('rule', 'metreRule', { x: 0.5, z: 0.45 });
        c.attach(r, st2, 'clamp');
      },
    },
    {
      phase: 'do',
      title: 'Record the starting position of the pointer',
      text: '<p>Read where the pointer lines up on the rule, with your eye level with the pointer (to avoid parallax). Use <b>Look closely</b> on the rule if you need to.</p>',
      demo: async (c) => { const sp = c.item('spring'); const p = sp.obj.localToWorld(V(0.065, sp.obj.userData.pointerY(), 0)); c.look({ position: [p.x - 0.02, p.y, p.z + 0.32], target: [p.x, p.y, p.z] }); },
    },
    {
      title: 'Hang the mass hanger on the spring',
      text: '<p>Drag the <b>mass hanger</b> onto the bottom of the spring, and put a set of slotted masses on the bench.</p>',
      check: (c) => (c.attachedTo(c.find('massHanger'), 'spring') ? true : 'Hang the mass hanger on the spring.'),
      demo: async (c) => { c.role('masses', 'slottedMasses', { x: 0.45, z: 0.45 }); const h = c.role('hanger', 'massHanger', { x: 0.6, z: 0.45 }); c.attach(h, 'spring', 'hook'); c.item('spring').rt.steady = true; },
    },
    {
      phase: 'do',
      title: 'Add masses and record the pointer each time',
      text: '<p>Record the pointer position with just the hanger (100 g). Then add 100 g at a time, up to 700 g. Wait for the spring to stop bouncing (or steady it) before each reading.</p>',
      results: true,
      demo: async (c) => {
        const sp = c.item('spring'), h = c.item('hanger'), r = c.item('rule'), stack = c.item('masses');
        const top = r.obj.localToWorld(V(-0.5, 0, 0)).y;
        const read = () => { const p = sp.obj.localToWorld(V(0.065, sp.obj.userData.pointerY(), 0)); return Math.round((top - p.y) * 1000 + gauss() * 0.4); };
        h.state.masses = 0; c.w.B(h).apply(h, c.w); sp.state.x = 0;
        // the pointer reading with no load (spring alone): calculated as the unloaded length
        for (let n = 0; n <= 6; n++) {
          h.state.masses = n; c.w.B(h).apply(h, c.w);
          if (stack) { stack.state.count = Math.max(0, 9 - n); c.w.B(stack).apply(stack, c.w); }
          sp.rt.steady = true; await c.wait(500);
          sp.state.x = ((0.1 + 0.1 * n) * 9.81) / sp.state.k; sp.state.v = 0; // settled
          await c.wait(120);
          c.record({ m: 100 + 100 * n, x: read() });
        }
      },
    },
  ],
  table: {
    rows: 7,
    columns: [
      { key: 'm', label: 'Total mass (g)' },
      { key: 'F', label: 'Force (N)', calc: (r) => (r.m / 1000) * 9.8, dp: 2 },
      { key: 'x', label: 'Pointer reading (mm)' },
      { key: 'e', label: 'Extension (mm)', calc: (r, rows) => { const f = rows.find((q) => Number.isFinite(q.x)); return f ? r.x - f.x : NaN; }, dp: 0 },
    ],
  },
  graph: {
    x: 'e', y: 'F', xLabel: 'Extension / mm', yLabel: 'Force / N',
    describe: (fit) => (fit ? `Gradient = ${fit.gradient.toFixed(3)} N/mm · <b>k ≈ ${(fit.gradient * 1000).toFixed(0)} N/m</b> (extension measured from the 100 g reading)` : '<span class="muted">Fill in at least two rows.</span>'),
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
      text: '<p>Record the starting temperature. Set the supply to <b>12 V</b>, switch on and start the stopwatch. Record the temperature, V and I every 60 s for 10 minutes. (Use ×10 or ×60 time to save waiting.)</p>',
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
        const comp = c.find('fixedResistor') || c.find('filamentLamp') || c.find('diode');
        return comp && c.series(c.find('ammeter'), comp) ? true : 'Put the ammeter in series with the component.';
      },
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.65, z: 0.2 }); c.role('am', 'ammeter', { x: -0.25, z: 0.3 }); c.role('comp', 'fixedResistor', { x: 0.15, z: 0.0, state: { R: 22 } });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'comp', 'a', 'red'); c.wire('comp', 'b', 'psu', '-', 'black');
      },
    },
    {
      title: 'Connect the voltmeter across the component',
      text: '<p>Connect the <b>voltmeter</b> across the resistor.</p>',
      check: (c) => { const comp = c.find('fixedResistor') || c.find('filamentLamp') || c.find('diode'); return c.across(c.find('voltmeter'), comp) ? true : 'Connect the voltmeter across the component.'; },
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.5, z: 0.25 }); c.wire('vm', '+', 'comp', 'a', 'yellow'); c.wire('vm', '-', 'comp', 'b', 'blue'); },
    },
    {
      phase: 'do',
      title: 'Record I for a range of V',
      text: '<p>Switch on and increase the supply voltage in steps of 1 V up to 6 V, recording V and I each time. Then swap the supply leads and repeat to get negative values. Repeat with the <b>filament lamp</b> and the <b>diode</b> (with a protective resistor).</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'on', true);
        for (const v of [0, 1, 2, 3, 4, 5, 6]) { c.set('psu', 'V', v); await c.wait(350); c.record({ V: c.lcd('vm'), I: c.lcd('am') }); }
      },
    },
  ],
  table: { rows: 10, columns: [{ key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' }] },
  graph: { x: 'V', y: 'I', xLabel: 'V / V', yLabel: 'I / A', describe: (fit) => (fit ? `If this is a straight line through the origin, the component is ohmic · gradient = 1/R ≈ ${fit.gradient.toFixed(4)} A/V (R ≈ ${(1 / fit.gradient).toFixed(1)} Ω)` : '<span class="muted">Fill in at least two rows.</span>') },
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
  task: ['Switch on the ripple tank.', 'Measure the length of 10 waves on the paper below the tank and divide by 10.', 'Repeat for several frequencies and calculate v = f λ for each.'],
  steps: [
    {
      title: 'Set up the ripple tank',
      text: '<p>Put the <b>ripple tank</b> on the bench and switch on the motor and lamp. Wave crests show as bright lines on the paper underneath.</p>',
      check: (c) => (c.find('rippleTank')?.state.on ? true : 'Add the ripple tank and switch it on.'),
      demo: async (c) => { c.role('tank', 'rippleTank', { x: 0, z: -0.1, state: { on: true, f: 8 } }); },
    },
    {
      phase: 'do',
      title: 'Measure the wavelength',
      text: '<p>Use the centimetre marks on the paper to measure across <b>10 wavelengths</b> (10 bright lines), then divide by 10.</p>',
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
