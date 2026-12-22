// AQA A-level required practicals 7–12.
import * as THREE from 'three';
import { G, gauss, round, dist, all, until } from './helpers.js';

const A = ['A-level'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PI = Math.PI;

// ====================================================================  RP7a
export const rp7a = {
  id: 'a7-mass-spring', group: 'A-level', spec: 'AQA RP7', levels: A,
  title: 'SHM: mass on a spring',
  summary: 'Time the oscillations of a mass on a spring and find the spring constant.',
  aim: 'To investigate how the period of a mass–spring system depends on the mass, and to find the spring constant k.',
  theory: '<p>For a mass m oscillating on a spring of stiffness k, <b>T = 2π√(m/k)</b>. So T² = (4π²/k) m: a graph of T² against m is a straight line through the origin with gradient 4π²/k.</p>',
  variables: { independent: 'The mass m on the spring', dependent: 'The period T', control: ['the same spring', 'small amplitude oscillations'] },
  safety: ['Clamp the stand to the bench so it cannot topple.', 'Keep feet out from under the masses.', 'Do not overstretch the spring.'],
  kit: [{ id: 'clampStand' }, { id: 'spring' }, { id: 'massHanger' }, { id: 'slottedMasses' }, { id: 'stopwatch' }, { id: 'fiducialMarker' }],
  view: { position: [0.55, 1.5, 1.2], target: [0.0, 1.25, 0] },
  task: [
    'Hang a spring from a clamp, with a mass hanger on the spring.',
    'Pull the mass down a little and release it. Time 10 oscillations with a stopwatch, using a fiducial marker.',
    'Repeat for at least five masses (twice each), plot T² against m and find k.',
  ],
  steps: [
    {
      title: 'Hang the spring from a clamp',
      text: '<p>Set up a <b>clamp stand</b> with the clamp fairly high, and drag the <b>spring</b> onto the clamp.</p>',
      check: (c) => (c.attachedTo(c.find('spring'), 'clampStand') ? true : 'Drag the spring onto the clamp.'),
      demo: async (c) => { const st = c.role('stand', 'clampStand', { x: -0.2, z: 0, state: { h: 0.65, angle: 0 } }); const sp = c.role('spring', 'spring', { x: 0.25, z: 0.4 }); c.attach(sp, st, 'clamp'); },
    },
    {
      title: 'Hang the mass hanger on the spring',
      text: '<p>Drag the <b>mass hanger</b> onto the bottom of the spring. Put a set of <b>slotted masses</b> on the bench, then click the hanger and add one 100 g mass.</p>',
      check: (c) => (c.attachedTo(c.find('massHanger'), 'spring') ? true : 'Hang the mass hanger on the spring.'),
      demo: async (c) => {
        const stack = c.role('masses', 'slottedMasses', { x: 0.35, z: 0.45 });
        const h = c.role('hanger', 'massHanger', { x: 0.5, z: 0.45 }); c.attach(h, 'spring', 'hook');
        if (h.state.masses < 1) { h.state.masses = 1; stack.state.count--; c.w.B(h).apply(h, c.w); c.w.B(stack).apply(stack, c.w); }
        c.item('spring').rt.steady = true;
      },
    },
    {
      title: 'Put a fiducial marker at the centre of the oscillation',
      text: '<p>Place the <b>fiducial marker</b> just in front of the mass when it is at rest. You will start and stop timing as the mass passes it, where it is moving fastest.</p>',
      check: (c) => (c.find('fiducialMarker') ? true : 'Add a fiducial marker.'),
      demo: async (c) => { const h = c.item('hanger'); const p = h.obj.getWorldPosition(V(0, 0, 0)); c.role('marker', 'fiducialMarker', { x: p.x, z: p.z + 0.09 }); },
    },
    {
      phase: 'do',
      title: 'Time 10 oscillations',
      text: '<p>Click the spring and choose <b>Pull down 2 cm &amp; let go</b>. When the mass passes the marker, start the <b>stopwatch</b>; stop it after 10 complete oscillations. T = time ÷ 10.</p>',
      demo: async (c) => {
        const sp = c.item('spring'); const sw = c.role('watch', 'stopwatch', { x: 0.35, z: 0.25 });
        sp.state.x += 0.02; sp.state.v = 0; sp.rt.steady = false;
        sw.state.t = 0; sw.state.running = true;
        c.look({ position: [0.3, 1.35, 0.75], target: [0.0, 1.25, 0] });
        await c.wait(3000); sw.state.running = false;
      },
    },
    {
      phase: 'do',
      title: 'Change the mass and repeat',
      text: '<p>Add 100 g at a time and repeat the timing. Do each mass twice and average. Record the total mass (including the 100 g hanger) and the time for 10 oscillations.</p>',
      results: true,
      demo: async (c) => {
        const sp = c.item('spring'), h = c.item('hanger'), stack = c.item('masses');
        for (let n = 1; n <= 6; n++) {
          h.state.masses = n; c.w.B(h).apply(h, c.w);
          if (stack) { stack.state.count = Math.max(0, 9 - n); c.w.B(stack).apply(stack, c.w); }
          sp.rt.steady = true; await c.wait(500);
          sp.state.x += 0.015; sp.rt.steady = false;
          await c.wait(700);
          const m = 0.1 + 0.1 * n;
          const T = 2 * PI * Math.sqrt(m / sp.state.k);
          c.record({ m: m * 1000, t10: round(10 * T + gauss() * 0.12, 0.01) });
        }
      },
    },
  ],
  table: {
    rows: 6,
    columns: [
      { key: 'm', label: 'Mass m (g)' }, { key: 't10', label: 'Time for 10 (s)' },
      { key: 'T', label: 'T (s)', calc: (r) => r.t10 / 10, dp: 3 },
      { key: 'mk', label: 'm (kg)', calc: (r) => r.m / 1000, dp: 3 },
      { key: 'T2', label: 'T² (s²)', calc: (r) => (r.t10 / 10) ** 2, dp: 3 },
    ],
  },
  graph: {
    x: 'mk', y: 'T2', xLabel: 'm / kg', yLabel: 'T² / s²',
    describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(2)} s² kg⁻¹</b> = 4π²/k · so <b>k ≈ ${(4 * PI * PI / fit.gradient).toFixed(1)} N/m</b>` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>T² is proportional to m, so the system is simple harmonic. <b>k = 4π² / gradient</b>. Check k with a static method: measure the extension for a known load (F = ke).</p>',
  evaluation: '<ul><li>Timing 10 oscillations reduces the effect of reaction time (about 0.2 s) on T.</li><li>Part of the spring oscillates too, so a little more mass is moving than you hung on. That gives the line a small positive intercept on the T² axis. The gradient, and so k, isn\'t affected.</li><li>Keep the amplitude small and the oscillations vertical.</li></ul>',
};

// ====================================================================  RP7b
export const rp7b = {
  id: 'a7-pendulum', group: 'A-level', spec: 'AQA RP7', levels: ['A-level', 'GCSE'],
  title: 'SHM: simple pendulum',
  summary: 'Time a pendulum for different lengths and find g.',
  aim: 'To investigate how the period of a simple pendulum depends on its length, and to determine g.',
  theory: '<p>For small swings, <b>T = 2π√(L/g)</b>, so T² = (4π²/g) L. A graph of T² against L has gradient 4π²/g.</p>',
  variables: { independent: 'The length L (suspension point to centre of bob)', dependent: 'The period T', control: ['small amplitude (under 10°)', 'the same bob'] },
  safety: ['Clamp the stand securely.', 'Keep clear of the swinging bob.'],
  kit: [{ id: 'clampStand' }, { id: 'pendulum' }, { id: 'stopwatch' }, { id: 'metreRule' }, { id: 'fiducialMarker' }],
  view: { position: [0.6, 1.45, 1.4], target: [0.0, 1.2, 0] },
  task: ['Hang the pendulum from a clamp.', 'For at least six lengths, time 10 small oscillations.', 'Plot T² against L and find g from the gradient.'],
  steps: [
    {
      title: 'Hang the pendulum from a clamp',
      text: '<p>Set the <b>clamp</b> high up and drag the <b>pendulum</b> onto it. The string is held between two cork pads, so the point of suspension is fixed.</p>',
      check: (c) => (c.attachedTo(c.find('pendulum'), 'clampStand') ? true : 'Drag the pendulum onto the clamp.'),
      demo: async (c) => { const st = c.role('stand', 'clampStand', { x: -0.2, z: 0, state: { h: 0.75 } }); const p = c.role('pend', 'pendulum', { x: 0.3, z: 0.4 }); c.attach(p, st, 'clamp'); },
    },
    {
      phase: 'do',
      title: 'Set and measure the length',
      text: '<p>Click the <b>pendulum</b> and set its length with the slider. Then choose <b>Measure the length</b>, drag the red line to the <b>centre</b> of the bob and read the rule.</p>',
      demo: async (c) => { c.set('pend', 'L', 0.6); c.look({ position: [0.35, 1.35, 0.8], target: [0.0, 1.3, 0] }); },
    },
    {
      phase: 'do',
      title: 'Time 10 oscillations',
      text: '<p>Choose <b>Pull aside 10° &amp; let go</b>. Start the stopwatch as the bob passes the fiducial marker and stop it after 10 complete swings.</p>',
      demo: async (c) => {
        const p = c.item('pend'); const sw = c.role('watch', 'stopwatch', { x: 0.4, z: 0.3 });
        p.state.th = 10 * PI / 180; p.state.om = 0; sw.state.t = 0; sw.state.running = true;
        await c.wait(3000); sw.state.running = false;
      },
    },
    {
      phase: 'do',
      title: 'Change the length and repeat',
      text: '<p>Repeat for at least six lengths between 20 cm and 80 cm, timing each twice.</p>',
      results: true,
      demo: async (c) => {
        const p = c.item('pend');
        for (const L of [0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8]) {
          c.set(p, 'L', L); p.state.th = 10 * PI / 180; p.state.om = 0;
          await c.wait(600);
          c.record({ L: round(L + gauss() * 0.002, 0.001), t10: round(10 * 2 * PI * Math.sqrt(L / G) * 1.0019 + gauss() * 0.1, 0.01) });
        }
      },
    },
  ],
  table: {
    rows: 7,
    columns: [
      { key: 'L', label: 'Length L (m)' }, { key: 't10', label: 'Time for 10 (s)' },
      { key: 'T', label: 'T (s)', calc: (r) => r.t10 / 10, dp: 3 },
      { key: 'T2', label: 'T² (s²)', calc: (r) => (r.t10 / 10) ** 2, dp: 3 },
    ],
  },
  graph: {
    x: 'L', y: 'T2', xLabel: 'L / m', yLabel: 'T² / s²',
    describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(2)} s²/m</b> = 4π²/g · so <b>g ≈ ${(4 * PI * PI / fit.gradient).toFixed(2)} m s⁻²</b>` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p><b>g = 4π² / gradient</b>. Plotting T² against L, rather than calculating g from each reading, averages out random errors and reveals any systematic error in L.</p>',
  evaluation: '<ul><li>Measuring to the top of the bob instead of its centre gives a systematic error in L — the gradient is unaffected but there is an intercept.</li><li>Large angles make the period longer than 2π√(L/g).</li></ul>',
};

// ====================================================================  RP8a
export const rp8a = {
  id: 'a8-boyle', group: 'A-level', spec: 'AQA RP8', levels: A,
  title: "Boyle's law",
  summary: 'Compress a fixed mass of air at constant temperature and show pV is constant.',
  aim: 'To investigate how the volume of a fixed mass of gas depends on its pressure at constant temperature.',
  theory: '<p>For a fixed mass of ideal gas at constant temperature, <b>pV = constant</b>, so p is proportional to 1/V.</p>',
  variables: { independent: 'The pressure p', dependent: 'The volume V of the trapped air', control: ['temperature (wait after each change)', 'the mass of air (no leaks)'] },
  safety: ['Wear safety goggles — the glass tube is under pressure.', 'Do not exceed the maximum pressure on the gauge.'],
  kit: [{ id: 'boylesApparatus' }],
  view: { position: [0.35, 1.45, 0.75], target: [0, 1.15, 0] },
  task: ['Record the pressure and volume of the trapped air.', 'Pump to increase the pressure in steps, waiting each time for the temperature to settle.', 'Plot p against 1/V.'],
  steps: [
    {
      title: "Set up the Boyle's law apparatus",
      text: '<p>Put the <b>Boyle\'s law apparatus</b> on the bench. Air is trapped above a column of oil in the glass tube; the pump pushes oil up the tube.</p>',
      check: (c) => (c.find('boylesApparatus') ? true : "Add the Boyle's law apparatus."),
      demo: async (c) => { c.role('app', 'boylesApparatus', { x: 0, z: 0 }); },
    },
    {
      phase: 'do',
      title: 'Read the starting pressure and volume',
      text: '<p>Read the pressure on the <b>gauge</b> (kPa) and the volume of trapped air on the <b>scale</b> beside the tube (cm³), at eye level with the oil surface.</p>',
      demo: async (c) => { c.look({ position: [0.1, 1.35, 0.45], target: [0.02, 1.2, 0] }); },
    },
    {
      phase: 'do',
      title: 'Increase the pressure in steps',
      text: '<p>Click the apparatus and pump to increase the pressure. <b>Wait about 30 seconds</b> for the air to cool back to room temperature (the oil level stops moving), then read p and V. Repeat up to about 300 kPa.</p>',
      results: true,
      demo: async (c) => {
        const app = c.item('app');
        for (let p = 100; p <= 300; p += 40) {
          app.state.p = p; app.state.T = 293;
          await c.wait(700);
          c.record({ p: round(p + gauss() * 2, 5), V: round(40 * 100 / p + gauss() * 0.15, 0.5) });
        }
      },
    },
  ],
  table: {
    rows: 6,
    columns: [
      { key: 'p', label: 'Pressure p (kPa)' }, { key: 'V', label: 'Volume V (cm³)' },
      { key: 'inv', label: '1/V (cm⁻³)', calc: (r) => 1 / r.V, dp: 4 },
      { key: 'pV', label: 'pV (kPa cm³)', calc: (r) => r.p * r.V, dp: 0 },
    ],
  },
  graph: {
    x: 'inv', y: 'p', xLabel: '1/V / cm⁻³', yLabel: 'p / kPa',
    describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(0)} kPa cm³</b> (= pV) · intercept ${fit.intercept.toFixed(1)} kPa` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>p against 1/V is a straight line through the origin, so p ∝ 1/V: <b>pV is constant</b> (check the pV column). The gradient equals nRT for the trapped air.</p>',
  evaluation: '<ul><li>Compressing the air warms it — waiting for it to cool keeps T constant.</li><li>Parallax when reading the oil level is the main random error.</li></ul>',
};

// ====================================================================  RP8b
export const rp8b = {
  id: 'a8-charles', group: 'A-level', spec: 'AQA RP8', levels: A,
  title: "Charles's law",
  summary: 'Heat trapped air at constant pressure and estimate absolute zero.',
  aim: 'To investigate how the volume of a fixed mass of gas depends on its temperature at constant pressure, and estimate absolute zero.',
  theory: '<p>At constant pressure, <b>V/T = constant</b> (T in kelvin). The air column in the capillary has a uniform cross-section, so its length is proportional to its volume. Extrapolating the line back to zero length gives absolute zero.</p>',
  variables: { independent: 'The temperature of the water bath', dependent: 'The length of the air column', control: ['pressure (the tube is open to the atmosphere above the bead)', 'the mass of air'] },
  safety: ['Hot water can scald — take care when adding it.', 'Do not touch the beaker when it is hot.'],
  kit: [{ id: 'charlesApparatus' }],
  view: { position: [0.25, 1.25, 0.5], target: [0, 1.04, 0] },
  task: ['Record the temperature and the length of the air column.', 'Change the water temperature in steps from cold to hot, stirring and waiting each time.', 'Plot length against temperature and extrapolate to find absolute zero.'],
  steps: [
    {
      title: "Set up the Charles's law apparatus",
      text: '<p>Put the <b>Charles\'s law apparatus</b> on the bench: a capillary tube with a ruler, in a beaker of water with a thermometer.</p>',
      check: (c) => (c.find('charlesApparatus') ? true : "Add the Charles's law apparatus."),
      demo: async (c) => { c.role('app', 'charlesApparatus', { x: 0, z: 0 }); },
    },
    {
      phase: 'do',
      title: 'Start with cold water',
      text: '<p>Add ice to cool the water. Stir, wait, then read the thermometer and the length of air trapped below the bead.</p>',
      demo: async (c) => { c.set('app', 'water', 1); c.set('app', 'gas', 1); c.look({ position: [0.12, 1.1, 0.25], target: [0, 1.03, 0] }); },
    },
    {
      phase: 'do',
      title: 'Warm the water in steps',
      text: '<p>Add hot water to raise the temperature by about 10 °C at a time. <b>Stir and wait</b> until the bead stops moving before each reading. Continue to about 90 °C.</p>',
      results: true,
      demo: async (c) => {
        const app = c.item('app');
        for (const T of [2, 15, 28, 41, 55, 68, 81, 92]) {
          app.state.water = T; app.state.gas = T; await c.wait(500);
          c.record({ T: round(T + gauss() * 0.4, 1), L: round(60 * (T + 273.15) / 293.15 + gauss() * 0.25, 0.5) });
        }
      },
    },
  ],
  table: { rows: 8, columns: [{ key: 'T', label: 'Temperature θ (°C)' }, { key: 'L', label: 'Air column length (mm)' }] },
  graph: {
    x: 'T', y: 'L', xLabel: 'θ / °C', yLabel: 'length / mm', extrapolate: true,
    describe: (fit) => (fit ? `Gradient ${fit.gradient.toFixed(3)} mm/°C · the line meets zero length at <b>θ ≈ ${(-fit.intercept / fit.gradient).toFixed(0)} °C</b> (absolute zero is −273 °C)` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>The length (so the volume) increases linearly with temperature. Extrapolating to zero length gives an estimate of absolute zero, −273 °C.</p>',
  evaluation: '<ul><li>The air must reach the temperature of the water — stir and wait before each reading.</li><li>A long extrapolation magnifies small errors in the gradient.</li></ul>',
};

// =====================================================================  RP9
export const rp9 = {
  id: 'a9-capacitor', group: 'A-level', spec: 'AQA RP9', levels: A,
  title: 'Capacitor discharge',
  summary: 'Discharge a capacitor through a resistor and find the time constant from a log-linear graph.',
  aim: 'To investigate the discharge of a capacitor through a resistor and determine the time constant RC from a graph of ln V against t.',
  theory: '<p>During discharge <b>V = V₀ e^(−t/RC)</b>, so ln V = ln V₀ − t/RC. A graph of ln V against t is a straight line with gradient −1/RC.</p>',
  variables: { independent: 'Time t since the start of the discharge', dependent: 'The pd V across the capacitor', control: ['the same R and C', 'the same starting pd V₀'] },
  safety: ['Electrolytic capacitors must be connected the right way round.', 'Do not exceed the capacitor\'s voltage rating.'],
  kit: [{ id: 'powerSupply' }, { id: 'switchSPDT' }, { id: 'capacitor' }, { id: 'fixedResistor' }, { id: 'voltmeter' }, { id: 'stopwatch' }],
  view: { position: [0, 1.7, 1.25], target: [0, 0.95, 0.05] },
  task: [
    'Build a circuit where a two-way switch charges the capacitor from the supply (position A) and discharges it through a resistor (position B).',
    'Connect a voltmeter across the capacitor.',
    'Use R = 47 kΩ and C = 1000 µF. Charge it, then switch to B and record V every 10 s for 2 minutes.',
    'Plot ln V against t and find RC from the gradient.',
  ],
  steps: [
    {
      title: 'Build the charging circuit',
      text: '<p>Connect the supply <b>+</b> to switch terminal <b>A</b>, the switch\'s <b>common</b> terminal to the capacitor\'s <b>+</b> (left) terminal, and the capacitor\'s other terminal back to the supply <b>−</b>.</p>',
      check: (c) => {
        const ps = c.find('powerSupply'), sw = c.find('switchSPDT'), cap = c.find('capacitor');
        if (!ps || !sw || !cap) return 'You need a power supply, two-way switch and capacitor.';
        return c.joined(sw, 'A', ps, '+') && c.joined(sw, 'C', cap, 'a') && c.joined(cap, 'b', ps, '-') ? true : 'Supply + → switch A; switch common → capacitor +; capacitor − → supply −.';
      },
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.7, z: 0.2 }); c.role('sw', 'switchSPDT', { x: -0.25, z: 0.05 }); c.role('cap', 'capacitor', { x: 0.1, z: -0.15 });
        c.wire('psu', '+', 'sw', 'A', 'red'); c.wire('sw', 'C', 'cap', 'a', 'red'); c.wire('cap', 'b', 'psu', '-', 'black');
      },
    },
    {
      title: 'Add the discharge resistor',
      text: '<p>Connect switch terminal <b>B</b> to one end of a <b>resistor</b>, and the other end of the resistor to the capacitor\'s − terminal. Set the resistor to <b>47 kΩ</b>.</p>',
      check: (c) => {
        const sw = c.find('switchSPDT'), r = c.find('fixedResistor'), cap = c.find('capacitor');
        if (!r) return 'Add a resistor.';
        return (c.joined(sw, 'B', r, 'a') && c.joined(r, 'b', cap, 'b')) || (c.joined(sw, 'B', r, 'b') && c.joined(r, 'a', cap, 'b')) ? true : 'Switch B → resistor → capacitor −.';
      },
      demo: async (c) => { c.role('r', 'fixedResistor', { x: 0.1, z: 0.25, state: { R: 47000 } }); c.wire('sw', 'B', 'r', 'a', 'blue'); c.wire('r', 'b', 'cap', 'b', 'black'); },
    },
    {
      title: 'Connect the voltmeter across the capacitor',
      text: '<p>Connect the <b>voltmeter</b> across the capacitor (+ to +).</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('capacitor')) ? true : 'Put the voltmeter across the capacitor.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.5, z: 0.1 }); c.wire('vm', '+', 'cap', 'a', 'yellow'); c.wire('vm', '-', 'cap', 'b', 'black'); },
    },
    {
      phase: 'do',
      title: 'Charge the capacitor',
      text: '<p>Set the supply to <b>6 V</b>, switch it on and put the switch to <b>A</b>. The voltmeter should read about 6 V.</p>',
      check: (c) => (c.find('capacitor')?.state.v > 5 ? true : 'Charge it to about 6 V.'),
      demo: async (c) => { c.set('psu', 'V', 6); c.set('psu', 'on', true); c.set('sw', 'pos', 'A'); c.set('cap', 'C', 1000); c.set('r', 'R', 47000); await c.wait(600); },
    },
    {
      phase: 'do',
      title: 'Discharge and record V every 10 s',
      text: '<p>Switch to <b>B</b> and start the stopwatch at the same moment. Record the voltmeter reading every 10 s for at least 2 minutes. (You can use 10× time to speed this up — the stopwatch speeds up too.)</p>',
      results: true,
      demo: async (c) => {
        const sw = c.role('watch', 'stopwatch', { x: 0.55, z: 0.45 });
        sw.state.t = 0; sw.state.running = true; c.set('sw', 'pos', 'B');
        const old = c.w.timeScale; c.w.timeScale = 10;
        for (let k = 0; k <= 12; k++) {
          await until(() => sw.state.t >= k * 10, 20000);
          c.record({ t: k * 10, V: c.lcd('vm') });
        }
        sw.state.running = false; c.w.timeScale = old;
      },
    },
  ],
  table: {
    rows: 13,
    columns: [{ key: 't', label: 't (s)' }, { key: 'V', label: 'V (V)' }, { key: 'lnV', label: 'ln (V / V)', calc: (r) => Math.log(r.V), dp: 3 }],
  },
  graph: {
    x: 't', y: 'lnV', xLabel: 't / s', yLabel: 'ln (V / V)',
    describe: (fit, c) => {
      if (!fit) return '<span class="muted">Fill in at least two rows.</span>';
      const R = c.find('fixedResistor')?.state.R, C = c.find('capacitor')?.state.C;
      return `Gradient = <b>${fit.gradient.toFixed(4)} s⁻¹</b> = −1/RC · so <b>RC ≈ ${(-1 / fit.gradient).toFixed(1)} s</b>${R && C ? ` (R × C = ${((R * C) / 1e6).toFixed(1)} s)` : ''}`;
    },
  },
  analysis: '<p>The straight ln V–t graph confirms exponential decay. <b>Time constant RC = −1 / gradient.</b> After one time constant V has fallen to 37% of V₀.</p>',
  evaluation: '<ul><li>Reading the meter at exactly the right moment is hard — a data logger removes this error.</li><li>Component tolerances (often ±10% for electrolytic capacitors) mean RC may differ from the labelled values.</li></ul>',
};

// ====================================================================  RP10
function wireInGap(c) {
  const yoke = c.find('magnetYoke'), wh = c.find('wireHolder');
  if (!yoke || !wh) return 'You need the magnets and the stiff wire.';
  const mid = wh.obj.localToWorld(wh.obj.userData.wireMid());
  const loc = yoke.obj.worldToLocal(mid.clone());
  if (Math.abs(loc.x) > 0.06 || Math.abs(loc.z) > 0.014) return 'Move the wire stand so the wire passes through the middle of the magnet gap.';
  if (Math.abs(loc.y - yoke.obj.userData.gapY) > 0.015) return 'Adjust the wire height so it sits in the gap between the magnets.';
  return true;
}
export const rp10 = {
  id: 'a10-force-on-wire', group: 'A-level', spec: 'AQA RP10', levels: A,
  title: 'Force on a current-carrying wire',
  summary: 'Use a top-pan balance to measure the force on a wire in a magnetic field.',
  aim: 'To investigate how the force on a current-carrying wire in a magnetic field varies with the current, and to find the magnetic flux density B.',
  theory: '<p>The force on a wire of length L carrying current I at right angles to a field B is <b>F = BIL</b>. By Newton\'s third law the wire pushes back on the magnets, changing the balance reading by Δm, where F = Δm g.</p>',
  variables: { independent: 'The current I', dependent: 'The change in balance reading (force)', control: ['the length of wire in the field', 'the same magnets'] },
  safety: ['The wire can get hot at high currents — switch off between readings.'],
  kit: [{ id: 'balance' }, { id: 'magnetYoke' }, { id: 'wireHolder' }, { id: 'powerSupply' }, { id: 'ammeter' }, { id: 'rheostat' }],
  view: { position: [0.1, 1.45, 0.95], target: [0.0, 1.0, -0.05] },
  task: [
    'Put the magnets on the balance and zero it.',
    'Position the stiff wire so it runs through the magnetic field, at right angles to it.',
    'Connect the wire in series with an ammeter, a variable resistor and the supply.',
    'Record the balance reading for at least six currents. Plot F against I and find B.',
  ],
  steps: [
    {
      title: 'Put the magnets on the balance',
      text: '<p>Put the <b>top-pan balance</b> on the bench and drag the <b>magnets on the steel yoke</b> onto the pan.</p>',
      check: (c) => (c.attachedTo(c.find('magnetYoke'), 'balance') ? true : 'Put the magnets on the balance pan.'),
      demo: async (c) => { const b = c.role('bal', 'balance', { x: 0, z: 0.05 }); const y = c.role('yoke', 'magnetYoke', { x: 0.35, z: 0.4 }); c.attach(y, b, 'pan'); },
    },
    {
      title: 'Position the wire through the magnetic field',
      text: '<p>Place the <b>stiff wire on a stand</b> behind the balance so the horizontal wire passes through the gap between the magnets, without touching them. Adjust the wire height if needed.</p>',
      hint: 'The wire must be at right angles to the field, which goes straight across the gap.',
      check: wireInGap,
      demo: async (c) => {
        const b = c.item('bal');
        const pan = b.obj.localToWorld(V(0, 0.063, -0.025));
        c.role('wh', 'wireHolder', { x: pan.x, z: pan.z - 0.02, state: { h: 0.098 } });
      },
    },
    {
      title: 'Connect the circuit',
      text: '<p>Connect in series: supply <b>+</b> → <b>ammeter</b> → <b>stiff wire</b> → <b>variable resistor</b> (end + slider) → supply <b>−</b>.</p>',
      check: (c) => all(
        () => (c.series(c.find('ammeter'), c.find('wireHolder')) ? true : 'The ammeter must be in series with the wire.'),
        () => { const wh = c.find('wireHolder'), rh = c.find('rheostat'), ps = c.find('powerSupply'); return rh && ps && (['a', 'b'].some((t) => ['A', 'B', 'W'].some((u) => c.joined(wh, t, rh, u)))) ? true : 'Connect the wire to the variable resistor.'; },
        () => { const rh = c.find('rheostat'), ps = c.find('powerSupply'); return ['A', 'B', 'W'].some((u) => c.joined(rh, u, ps, '-') || c.joined(rh, u, ps, '+')) ? true : 'Complete the circuit back to the supply.'; },
      ),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.7, z: 0.3 }); c.role('am', 'ammeter', { x: -0.35, z: 0.35 }); c.role('rh', 'rheostat', { x: 0.55, z: 0.3 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'wh', 'a', 'red'); c.wire('wh', 'b', 'rh', 'A', 'black'); c.wire('rh', 'W', 'psu', '-', 'black');
      },
    },
    {
      phase: 'do',
      title: 'Zero the balance',
      text: '<p>With the current <b>off</b>, click the balance and press <b>Tare</b>, so it reads 0.00 g.</p>',
      demo: async (c) => { const b = c.item('bal'); b.state.tare = b.rt.raw || 0; c.look({ position: [0.05, 1.2, 0.55], target: [0, 0.98, 0.05] }); },
    },
    {
      phase: 'do',
      title: 'Vary the current and record the balance reading',
      text: '<p>Switch on the supply (about 6 V). Use the variable resistor to set at least six different currents, recording the current and the balance reading each time. Switch off between readings.</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'V', 6); c.set('psu', 'on', true);
        for (const f of [1, 0.6, 0.4, 0.28, 0.2, 0.14, 0.1]) {
          c.set('rh', 'f', f); await c.wait(500);
          c.record({ I: c.lcd('am'), m: parseFloat(c.lcd('bal')) });
        }
        c.set('psu', 'on', false);
      },
    },
  ],
  table: {
    rows: 7,
    columns: [
      { key: 'I', label: 'I (A)' }, { key: 'm', label: 'Balance reading (g)' },
      { key: 'F', label: 'Force F (N)', calc: (r) => (Math.abs(r.m) / 1000) * G, dp: 5 },
    ],
  },
  graph: {
    x: 'I', y: 'F', xLabel: 'I / A', yLabel: 'F / N',
    describe: (fit, c) => {
      if (!fit) return '<span class="muted">Fill in at least two rows.</span>';
      const L = 0.02 * (c.find('magnetYoke')?.state.pairs || 2);
      return `Gradient = <b>${fit.gradient.toExponential(2)} N/A</b> = BL · with L = ${(L * 100).toFixed(0)} cm of wire in the field: <b>B ≈ ${(fit.gradient / L).toFixed(3)} T</b>`;
    },
  },
  analysis: '<p>F is proportional to I, so the gradient is BL. <b>B = gradient ÷ L</b>, where L is the length of wire inside the field (measure the length of the magnets).</p>',
  evaluation: '<ul><li>The field is not perfectly uniform at the ends of the magnets, so the effective length is uncertain.</li><li>Heating changes the wire\'s resistance; the ammeter still measures the actual current, so this does not affect the result.</li></ul>',
};

// ====================================================================  RP11
export const rp11 = {
  id: 'a11-search-coil', group: 'A-level', spec: 'AQA RP11', levels: A,
  title: 'Search coil and flux linkage',
  summary: 'Rotate a search coil in an alternating field and show the induced emf ∝ cos θ.',
  aim: 'To investigate, using a search coil and oscilloscope, how the flux linkage (and so the induced emf) depends on the angle between the coil and the magnetic field.',
  theory: '<p>The flux linkage is NΦ = BAN cos θ. With an alternating field the peak induced emf is <b>ε = BANω cos θ</b>, so a graph of peak emf against cos θ is a straight line through the origin.</p>',
  variables: { independent: 'The angle θ between the coil axis and the field', dependent: 'The peak emf on the oscilloscope', control: ['the frequency and amplitude of the signal', 'the position of the search coil'] },
  safety: ['Keep the signal generator amplitude moderate so the coil does not overheat.'],
  kit: [{ id: 'fieldCoil' }, { id: 'signalGenerator' }, { id: 'searchCoil' }, { id: 'oscilloscope' }],
  view: { position: [0, 1.55, 1.15], target: [0, 1.0, 0] },
  task: ['Connect the large coil to the signal generator.', 'Put the search coil at the centre of the large coil and connect it to the oscilloscope.', 'Measure the peak emf for angles from 0° to 90° (and beyond).', 'Plot peak emf against cos θ.'],
  steps: [
    {
      title: 'Connect the large coil to the signal generator',
      text: '<p>Put the <b>large coil</b> on the bench and connect it to the output of the <b>signal generator</b>.</p>',
      check: (c) => { const fc = c.find('fieldCoil'), sg = c.find('signalGenerator'); return fc && sg && ((c.joined(fc, 'a', sg, '+') && c.joined(fc, 'b', sg, '-')) || (c.joined(fc, 'a', sg, '-') && c.joined(fc, 'b', sg, '+'))) ? true : 'Connect the coil to the signal generator.'; },
      demo: async (c) => { c.role('fc', 'fieldCoil', { x: 0, z: -0.05 }); c.role('sg', 'signalGenerator', { x: -0.5, z: 0.3 }); c.wire('sg', '+', 'fc', 'a', 'red'); c.wire('sg', '-', 'fc', 'b', 'black'); },
    },
    {
      title: 'Put the search coil at the centre',
      text: '<p>Place the <b>search coil</b> beside the large coil so that its arm reaches in through the open end and the small coil sits at the centre.</p>',
      check: (c) => {
        const fc = c.find('fieldCoil'), sc = c.find('searchCoil');
        if (!sc) return 'Add the search coil.';
        const a = sc.obj.localToWorld(sc.obj.userData.coilCenter.clone()), b = fc.obj.localToWorld(V(0, 0.1, 0));
        return a.distanceTo(b) < 0.045 ? true : 'Move the search coil to the centre of the large coil.';
      },
      demo: async (c) => { const fc = c.item('fc'); c.role('sc', 'searchCoil', { x: fc.obj.position.x + 0.12, z: fc.obj.position.z, state: { angle: 0 } }); },
    },
    {
      title: 'Connect the search coil to the oscilloscope',
      text: '<p>Connect the search coil terminals to the <b>oscilloscope</b> input.</p>',
      check: (c) => (c.across(c.find('oscilloscope'), c.find('searchCoil'), ['Y+', 'Y-'], ['a', 'b']) ? true : 'Connect the search coil to the oscilloscope input.'),
      demo: async (c) => { c.role('osc', 'oscilloscope', { x: 0.55, z: 0.25 }); c.wire('sc', 'a', 'osc', 'Y+', 'yellow'); c.wire('sc', 'b', 'osc', 'Y-', 'black'); },
    },
    {
      phase: 'do',
      title: 'Switch on and adjust the oscilloscope',
      text: '<p>Set the signal generator to about <b>1 kHz</b> and switch it on. Adjust the oscilloscope time-base (try 0.5 ms/div) and Y-gain (try 0.5 V/div) until you can see a few complete waves filling the screen.</p>',
      check: (c) => (Math.abs(c.find('searchCoil')?.rt.emf || 0) > 0.01 ? true : 'Switch on the signal generator.'),
      demo: async (c) => { c.set('sg', 'f', 1000); c.set('sg', 'amp', 5); c.set('sg', 'on', true); c.set('osc', 'tb', 0.5); c.set('osc', 'vd', 0.5); c.look({ position: [0.45, 1.2, 0.55], target: [0.5, 1.03, 0.05] }); },
    },
    {
      phase: 'do',
      title: 'Rotate the coil and measure the peak emf',
      text: '<p>Rotate the search coil in steps of 15° from 0° to 90°, reading the angle on its protractor. At each angle measure the <b>peak</b> voltage on the oscilloscope (number of divisions from the centre line × V/div).</p>',
      results: true,
      demo: async (c) => {
        const sc = c.item('sc');
        for (const a of [0, 15, 30, 45, 60, 75, 90]) {
          c.set(sc, 'angle', a); await c.wait(500);
          c.record({ th: a, V: round(Math.abs(sc.rt.emf) + gauss() * 0.02, 0.05) });
        }
      },
    },
  ],
  table: {
    rows: 7,
    columns: [{ key: 'th', label: 'Angle θ (°)' }, { key: 'V', label: 'Peak emf (V)' }, { key: 'cos', label: 'cos θ', calc: (r) => Math.cos((r.th * PI) / 180), dp: 3 }],
  },
  graph: {
    x: 'cos', y: 'V', xLabel: 'cos θ', yLabel: 'peak emf / V',
    describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(2)} V</b> (the peak emf at θ = 0) · intercept ${fit.intercept.toFixed(2)} V` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>The straight line through the origin shows emf ∝ cos θ, so the flux linkage is proportional to cos θ. The gradient is the maximum emf, BANω.</p>',
  evaluation: '<ul><li>Reading the peak height on the oscilloscope: measure peak-to-peak and halve it to reduce uncertainty.</li><li>The search coil must stay at the same point in the field as it rotates.</li></ul>',
};

// ====================================================================  RP12
export const rp12 = {
  id: 'a12-inverse-square', group: 'A-level', spec: 'AQA RP12', levels: A,
  title: 'Inverse-square law for gamma radiation',
  summary: 'Measure count rate at different distances from a gamma source.',
  aim: 'To investigate how the intensity of gamma radiation varies with the distance from a point source.',
  theory: '<p>Gamma radiation spreads out from a point source, so its intensity follows an inverse-square law: corrected count rate C = k/(d + δ)², where δ is the unknown distance from the front of the GM tube to where the rays are detected. So <b>1/√C = (d + δ)/√k</b>: a graph of 1/√C against d is a straight line, with x-intercept −δ.</p>',
  variables: { independent: 'The distance d from the source to the GM tube', dependent: 'The count rate', control: ['the same source and GM tube', 'the counting time'] },
  safety: ['Only handle the source with tongs, at arm\'s length.', 'Never point the source at anyone.', 'Keep the source in its lead pot when not in use. Wash your hands afterwards.'],
  kit: [{ id: 'gmTube' }, { id: 'counter' }, { id: 'gammaSource' }, { id: 'leadPot' }, { id: 'metreRule' }],
  view: { position: [0.1, 1.5, 1.1], target: [0.15, 0.97, 0] },
  task: [
    'Connect the GM tube to the counter and measure the background count rate.',
    'Place the gamma source facing the GM tube and measure the count rate at several distances.',
    'Correct for background, then plot 1/√(corrected rate) against d.',
  ],
  steps: [
    {
      title: 'Connect the GM tube to the counter',
      text: '<p>Put the <b>GM tube</b> on its stand and connect it to the <b>counter</b> with a lead.</p>',
      check: (c) => (c.joined(c.find('gmTube'), 'sig', c.find('counter'), 'sig') ? true : 'Connect the GM tube to the counter.'),
      demo: async (c) => { c.role('gm', 'gmTube', { x: 0.3, z: 0 }); c.role('ct', 'counter', { x: 0.55, z: 0.35 }); c.wire('gm', 'sig', 'ct', 'sig', 'yellow'); },
    },
    {
      phase: 'do',
      title: 'Measure the background count',
      text: '<p>With the source still in its <b>lead pot</b>, count for at least 2 minutes and work out the background count rate. Record it in the table with <b>d = 0</b>.</p>',
      demo: async (c) => {
        c.role('pot', 'leadPot', { x: -1.4, z: 0.4 });
        const ct = c.item('ct'); ct.state.counts = 0; ct.state.t = 0; ct.state.running = true;
        const old = c.w.timeScale; c.w.timeScale = 60; await until(() => ct.state.t >= 120, 15000); ct.state.running = false; c.w.timeScale = old;
        c.record({ d: 0, n: ct.state.counts, t: round(ct.state.t, 0.1) });
      },
    },
    {
      title: 'Place the source facing the GM tube',
      text: '<p>Using tongs, put the <b>gamma source</b> in its holder facing the window of the GM tube, in a straight line with it.</p>',
      check: (c) => {
        const gm = c.find('gmTube'), s = c.find('gammaSource');
        if (!gm || !s) return 'Add the gamma source.';
        const win = gm.obj.localToWorld(V(-0.057, 0.06, 0)), face = V(-1, 0, 0).transformDirection(gm.obj.matrixWorld);
        const to = s.obj.localToWorld(V(-0.016, 0.06, 0)).sub(win).normalize();
        return to.dot(face) > 0.95 ? true : 'Line the source up with the window of the GM tube.';
      },
      demo: async (c) => { c.role('src', 'gammaSource', { x: 0.227 - 0.1, z: 0, yaw: PI }); },
    },
    {
      phase: 'do',
      title: 'Measure the count rate at different distances',
      text: '<p>Measure d from the front of the source to the front of the GM tube with a rule. Count for at least 60 s at each distance, from about 5 cm to 30 cm, and for several minutes beyond 12 cm, where the rate is low. Use 60× time so you don\'t have to wait.</p>',
      results: true,
      demo: async (c) => {
        const ct = c.item('ct'), src = c.item('src');
        const old = c.w.timeScale; c.w.timeScale = 60;
        for (const d of [0.05, 0.075, 0.1, 0.15, 0.2, 0.25, 0.3]) {
          src.yaw = PI; c.w.place(src, 0.227 - d, 0);
          ct.state.counts = 0; ct.state.t = 0; ct.state.running = true;
          await until(() => ct.state.t >= (d > 0.12 ? 300 : 60), 20000); // count for longer when the rate is low
          ct.state.running = false;
          c.record({ d, n: ct.state.counts, t: round(ct.state.t, 0.1) });
        }
        c.w.timeScale = old;
      },
    },
  ],
  table: {
    rows: 8,
    columns: [
      { key: 'd', label: 'd (m) (0 = background)' }, { key: 'n', label: 'Counts' }, { key: 't', label: 'Time (s)' },
      { key: 'C', label: 'Rate − background (s⁻¹)', calc: (r, rows) => { const b = rows.find((q) => q.d === 0); const bg = b ? b.n / b.t : 0; return r.d === 0 ? NaN : r.n / r.t - bg; }, dp: 2 },
      { key: 'y', label: '1/√C (s^½)', calc: (r, rows) => { const b = rows.find((q) => q.d === 0); const bg = b ? b.n / b.t : 0; const C = r.n / r.t - bg; return r.d === 0 || C <= 0 ? NaN : 1 / Math.sqrt(C); }, dp: 3 },
    ],
  },
  graph: {
    x: 'd', y: 'y', xLabel: 'd / m', yLabel: '1/√C / s^½', extrapolate: true,
    describe: (fit) => (fit ? `Straight line: the inverse-square law holds · x-intercept = <b>${(-fit.intercept / fit.gradient * 100).toFixed(1)} cm</b> (= −δ)` : '<span class="muted">Fill in at least two rows (plus the background).</span>'),
  },
  analysis: '<p>A straight line confirms C ∝ 1/(d + δ)². The x-intercept is −δ: the extra distance inside the GM tube to where the gamma rays are detected.</p>',
  evaluation: '<ul><li>Radioactive decay is random: the uncertainty in N counts is about √N, so count for longer at large distances.</li><li>At very short distances the GM tube\'s dead time means some counts are missed.</li></ul>',
};
