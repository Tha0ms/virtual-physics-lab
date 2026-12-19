// More practicals: alternative routes through the specifications, plus extra practice
// that uses the same apparatus in a new way.
import { G, gauss, round, all, until } from './helpers.js';
import { gAccel } from './gcse.js';
import { rp1, rp2 } from './alevel1.js';
import { rp9, rp10, rp11, rp12 } from './alevel2.js';
import { BEHAVIOURS } from '../sim/behaviours.js';

const PI = Math.PI;
const nofit = '<span class="muted">Fill in at least two rows.</span>';

const spin = (c, role, n) => { const it = c.item(role); it.state.masses = n; c.w.B(it).apply(it, c.w); c.w.changed('state'); };
const unwire = (c) => { for (const l of [...c.w.leads]) c.w.removeLead(l); };
/** Let the trolley go from the start and return what the data logger shows. */
async function runTrolley(c) {
  const t = c.item('trolley'), lg = c.item('logger');
  Object.assign(t.state, { s: 0.12, s0: 0.12, v: 0, moving: false }); c.w.updateAttached(t);
  lg.rt.clearAt = c.w.t;
  await c.wait(350);
  t.state.moving = true; c.w.changed('state');
  await until(() => !t.state.moving, 9000);
  await c.wait(250);
  const r = BEHAVIOURS.dataLogger.results(lg, c.w);
  Object.assign(t.state, { s: 0.12, s0: 0.12, v: 0 }); c.w.updateAttached(t);
  return r;
}
/** Speed time up for a slow part of a demo, then put it back. */
async function atSpeed(c, speed, fn) { const old = c.w.timeScale; c.w.timeScale = speed; try { await fn(); } finally { c.w.timeScale = old; } }

// ============================================= resistors in series and parallel
const RES = [['r1', 0.0, -0.12], ['r2', 0.2, -0.12], ['r3', 0.4, -0.12]];
async function arrange(c, kind, n) {
  c.set('psu', 'on', false);
  unwire(c);
  const ids = RES.slice(0, n).map((r) => r[0]);
  c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', ids[0], 'a', 'red');
  for (let i = 1; i < n; i++) {
    if (kind === 'series') c.wire(ids[i - 1], 'b', ids[i], 'a', 'blue');
    else { c.wire(ids[i - 1], 'a', ids[i], 'a', 'red'); c.wire(ids[i - 1], 'b', ids[i], 'b', 'black'); }
  }
  c.wire(ids[kind === 'series' ? n - 1 : 0], 'b', 'psu', '-', 'black');
  c.wire('vm', '+', ids[0], 'a', 'yellow'); c.wire('vm', '-', ids[kind === 'series' ? n - 1 : 0], 'b', 'blue');
  c.set('psu', 'on', true);
  await c.wait(600);
  c.record({ arr: n === 1 ? 'One resistor' : `${n} in ${kind}`, V: c.lcd('vm'), I: c.lcd('am') });
}
export const gResistorNetworks = {
  id: 'g-resistor-networks', levels: ['GCSE'], topic: 'Electricity',
  title: 'Resistors in series and parallel',
  summary: 'Find the total resistance when you add resistors one after another, and side by side.',
  aim: 'To investigate how the total resistance changes when identical resistors are added in series and in parallel.',
  theory: '<p><b>Series:</b> R<sub>total</sub> = R₁ + R₂ + … Adding a resistor makes the total bigger, because the current has to pass through all of them.</p><p><b>Parallel:</b> adding a resistor makes the total smaller than the smallest resistor, because there are more paths for the current.</p>',
  variables: { independent: 'The number of resistors, and how they are connected', dependent: 'The total resistance (V ÷ I)', control: ['identical resistors', 'the supply pd'] },
  safety: ['Switch off before changing the circuit.', 'Keep the pd low so the resistors do not heat up.'],
  kit: [{ id: 'powerSupply' }, { id: 'fixedResistor', qty: 3 }, { id: 'ammeter' }, { id: 'voltmeter' }],
  view: { position: [0.0, 1.65, 1.0], target: [0.0, 0.95, 0.03] },
  task: ['Measure V and I for one 10 Ω resistor and calculate its resistance.', 'Add a second and then a third resistor in series, measuring V and I each time.', 'Repeat with two and three resistors in parallel.', 'Compare the totals with the rules for series and parallel.'],
  steps: [
    {
      title: 'Build a circuit with one resistor',
      text: '<p>Connect supply <b>+</b> → <b>ammeter</b> → a <b>10 Ω resistor</b> → supply <b>−</b>.</p>',
      check: (c) => (c.all('fixedResistor').some((r) => c.series(c.find('ammeter'), r)) ? true : 'Put the ammeter and a resistor in one loop.'),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.6, z: 0.2, state: { V: 3 } }); c.role('am', 'ammeter', { x: -0.22, z: 0.28 });
        c.role('r1', 'fixedResistor', { x: 0, z: -0.12, state: { R: 10 } });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'r1', 'a', 'red'); c.wire('r1', 'b', 'psu', '-', 'black');
      },
    },
    {
      title: 'Connect the voltmeter across it',
      text: '<p>Connect the <b>voltmeter</b> across the resistor. You will keep it across the whole group of resistors each time.</p>',
      check: (c) => { const v = c.find('voltmeter'); return v && v.terms.every((t) => c.w.leadsAt(v, t.id).length) ? true : 'Connect both voltmeter leads.'; },
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.45, z: 0.28 }); c.wire('vm', '+', 'r1', 'a', 'yellow'); c.wire('vm', '-', 'r1', 'b', 'blue'); },
    },
    {
      phase: 'do', title: 'Add resistors in series', results: true,
      text: '<p>Set the supply to 3 V, switch on and record V and I. Then add a second and a third 10 Ω resistor <b>end to end</b>, recording V and I across the whole group each time.</p>',
      demo: async (c) => { for (const [id, x, z] of RES.slice(1)) c.role(id, 'fixedResistor', { x, z, state: { R: 10 } }); for (const n of [1, 2, 3]) await arrange(c, 'series', n); },
    },
    {
      phase: 'do', title: 'Now connect them in parallel', results: true,
      text: '<p>Reconnect two resistors <b>side by side</b>: join their left-hand terminals together, and their right-hand terminals together. Record V and I, then add the third.</p>',
      demo: async (c) => { for (const n of [2, 3]) await arrange(c, 'parallel', n); c.set('psu', 'on', false); },
    },
  ],
  table: { rows: 5, columns: [{ key: 'arr', label: 'Arrangement', text: true }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' }, { key: 'R', label: 'R = V/I (Ω)', calc: (r) => r.V / r.I, dp: 2 }] },
  analysis: '<p>In series the resistances add up: 10 Ω, 20 Ω, 30 Ω. In parallel the total is <b>less</b> than 10 Ω: two identical resistors give half the resistance, and three give a third.</p>',
  evaluation: '<ul><li>The ammeter and leads have a small resistance of their own, which matters most when the total is small.</li><li>Real resistors have a tolerance (often ±5%), so three "identical" ones will not be exactly equal.</li></ul>',
};

// ================================================= waves on a string (GCSE)
const f1Of = (c) => { const i = c.item('vg').rt.info; return Math.sqrt(i.T / i.mu) / (2 * i.L); };
export const gString = {
  ...rp1,
  id: 'g-string-waves', levels: ['GCSE'], topic: 'Waves',
  title: 'Waves on a string',
  summary: 'Make a string vibrate in loops, measure the wavelength and work out the speed of the wave.',
  aim: 'To measure the frequency and wavelength of waves on a stretched string and use them to find the wave speed.',
  theory: '<p>At certain frequencies the string vibrates in a steady pattern of loops. Each loop is <b>half a wavelength</b>, so λ = 2 × length ÷ number of loops. Then <b>v = f λ</b>.</p>',
  variables: { independent: 'The number of loops', dependent: 'The frequency that produces them', control: ['the same string', 'the same hanging mass', 'the same length'] },
  task: ['Set up a string from a vibration generator over a pulley, with 200 g hanging from it.', 'Find the frequencies that give one, two, three and four loops.', 'Work out the wavelength for each, and calculate the wave speed.'],
  steps: [
    ...rp1.steps.slice(0, 5),
    {
      phase: 'do', title: 'Find one, two, three and four loops', results: true,
      text: '<p>Switch on the signal generator and raise the frequency slowly until you see <b>one</b> large, steady loop. Record the frequency. Keep going to find two, three and four loops.</p>',
      hint: 'If one loop appears at some frequency, look for two loops at about twice that frequency.',
      demo: async (c) => {
        c.set('sg', 'amp', 3); c.set('sg', 'on', true); await c.wait(400);
        c.look({ position: [1.2, 1.35, 1.15], target: [1.2, 1.0, 0] });
        const L = round(c.item('vg').rt.info.L, 0.01);
        for (const n of [1, 2, 3, 4]) { c.set('sg', 'f', round(n * f1Of(c) * (1 + 0.005 * gauss()), 0.1)); await c.wait(1100); c.record({ n, L, f: c.item('sg').state.f }); }
      },
    },
  ],
  table: {
    rows: 4,
    columns: [
      { key: 'n', label: 'Number of loops' }, { key: 'L', label: 'String length (m)' }, { key: 'f', label: 'Frequency (Hz)' },
      { key: 'lam', label: 'λ (m)', calc: (r) => (2 * r.L) / r.n, dp: 3 }, { key: 'v', label: 'v = fλ (m/s)', calc: (r) => (r.f * 2 * r.L) / r.n, dp: 1 },
    ],
  },
  graph: null,
  analysis: '<p>The speed comes out the same every time. Doubling the number of loops halves the wavelength and doubles the frequency, so <b>f × λ stays constant</b>. The speed depends on the string and how tight it is.</p>',
  evaluation: '<ul><li>It is hard to judge exactly when a loop is largest: approach it from below and above and take the middle.</li><li>Measuring the whole string and dividing by the number of loops is more accurate than measuring one loop.</li></ul>',
};

// ================================================== string: effect of length (A-level)
export const aStringLength = {
  ...rp1,
  id: 'a-string-length', levels: ['A-level'], topic: 'Waves',
  title: 'Stationary waves: the effect of length',
  summary: 'Keep the tension fixed, change the length of the string and follow the first harmonic.',
  aim: 'To investigate how the first-harmonic frequency of a stretched string depends on its length.',
  theory: '<p>f = (1 / 2L) √(T / μ), so at constant tension f is proportional to <b>1/L</b>. The gradient of f against 1/L is ½√(T/μ), which is half the wave speed.</p>',
  variables: { independent: 'The vibrating length L', dependent: 'The first-harmonic frequency f', control: ['the tension (same hanging mass)', 'the same string'] },
  task: ['Set up the string with a fixed hanging mass.', 'Find the first harmonic for at least five different lengths, moving the vibration generator each time.', 'Plot f against 1/L and find the wave speed from the gradient.'],
  steps: [
    ...rp1.steps.slice(0, 5),
    {
      phase: 'do', title: 'Find the first harmonic at each length', results: true,
      text: '<p>Measure the length L from the peg to the top of the pulley and find the first harmonic (one loop). Then move the <b>vibration generator</b> to change L and find it again. Use at least five lengths.</p>',
      demo: async (c) => {
        c.set('sg', 'amp', 3); c.set('sg', 'on', true);
        c.look({ position: [0.9, 1.6, 1.7], target: [0.95, 1.0, 0] });
        for (const x of [1.15, 0.95, 0.75, 0.5, 0.25, 0]) {
          c.w.place(c.item('vg'), x, 0); await c.wait(500);
          c.set('sg', 'f', round(f1Of(c) * (1 + 0.005 * gauss()), 0.1)); await c.wait(800);
          c.record({ L: round(c.item('vg').rt.info.L, 0.005), f: c.item('sg').state.f });
        }
      },
    },
  ],
  table: { rows: 6, columns: [{ key: 'L', label: 'L (m)' }, { key: 'f', label: 'f (Hz)' }, { key: 'inv', label: '1/L (m⁻¹)', calc: (r) => 1 / r.L, dp: 3 }] },
  graph: { x: 'inv', y: 'f', xLabel: '1/L / m⁻¹', yLabel: 'f / Hz', describe: (fit) => (fit ? `Gradient = ${fit.gradient.toFixed(1)} m/s = v/2 · wave speed <b>v ≈ ${(2 * fit.gradient).toFixed(1)} m/s</b>` : nofit) },
  analysis: '<p>The straight line through the origin shows f ∝ 1/L. Compare your wave speed with √(T/μ), using T = mg and the mass per unit length given for the string.</p>',
  evaluation: rp1.evaluation,
};

// ================================================= acceleration: changing the mass
export const gAccelMass = {
  ...gAccel,
  id: 'g-acceleration-mass', levels: ['GCSE'], topic: 'Forces and motion',
  title: 'Acceleration: changing the mass',
  summary: 'Pull trolleys of different mass with the same force and compare their accelerations.',
  aim: 'To investigate how the acceleration of a trolley depends on its mass when the force stays the same.',
  theory: '<p>From F = ma, with the force constant, <b>a = F ÷ m</b>: acceleration is inversely proportional to mass. A graph of a against 1/m is a straight line whose gradient is the force.</p>',
  variables: { independent: 'The total mass being accelerated', dependent: 'The acceleration', control: ['the hanging mass (so the force is constant)', 'friction compensated', 'the start position'] },
  kit: [...gAccel.kit, { id: 'balance' }],
  task: ['Find the mass of the trolley with a balance.', 'Set up the trolley, runway, pulley and light gates.', 'Keep the hanging mass at 200 g.', 'Measure the acceleration with 0 to 5 masses on the trolley.', 'Plot a against 1/m.'],
  steps: [
    ...gAccel.steps.slice(0, 2),
    {
      title: 'Find the mass of the trolley',
      text: '<p>Put the <b>top-pan balance</b> on the bench and check that it reads zero. Take any extra masses off the trolley, then put the <b>trolley</b> on the pan and note its mass. You need it to work out the total mass.</p>',
      hint: 'Click the trolley to set the number of 100 g masses on it to 0.',
      check: (c) => { const t = c.find('trolley'); return !c.find('balance') ? 'Add a balance.' : !t ? 'Add a trolley.' : t.state.weighed ? true : 'Put the empty trolley on the balance.'; },
      demo: async (c) => {
        c.role('bal', 'balance', { x: -0.5, z: 0.3 });
        c.attach(c.role('trolley', 'trolley', { x: -0.1, z: 0.45, state: { load: 0 } }), 'bal', 'pan');
        await c.wait(900);
        c.memo.trolley = parseFloat(c.lcd('bal')) || 500;
      },
    },
    ...gAccel.steps.slice(2, 7),
    {
      phase: 'do', title: 'Change the mass on the trolley', results: true,
      text: '<p>Put <b>200 g</b> on the string and leave it there. Release the trolley with no extra masses on it and read the acceleration. Then add 100 g to the trolley at a time, up to 500 g.</p><p>The total mass is the trolley (from the balance) + the masses on it + the hanging 200 g.</p>',
      demo: async (c) => { spin(c, 'hanger', 1); for (let n = 0; n <= 5; n++) { c.set('trolley', 'load', n); const r = await runTrolley(c); c.record({ m: Math.round(c.memo.trolley ?? 500) + 200 + 100 * n, a: round(r.a, 0.01) }); } },
    },
  ],
  table: { rows: 6, columns: [{ key: 'm', label: 'Total mass (g)', sum: true }, { key: 'a', label: 'a (m/s²)' }, { key: 'inv', label: '1/m (kg⁻¹)', calc: (r) => 1000 / r.m, dp: 3 }] },
  graph: { x: 'inv', y: 'a', xLabel: '1/m / kg⁻¹', yLabel: 'a / m s⁻²', describe: (fit) => (fit ? `Gradient = the force = <b>${fit.gradient.toFixed(2)} N</b> (the 200 g hanging mass weighs 1.96 N)` : nofit) },
  analysis: '<p>The line passes through the origin, so a is proportional to 1/m: doubling the mass halves the acceleration. The gradient equals the pulling force, as F = ma predicts.</p>',
  evaluation: '<ul><li>The hanging mass accelerates too, so it must be included in the total mass.</li><li>Check the balance reads zero before you weigh the trolley, or every total will be wrong by the same amount (a systematic error).</li><li>Friction changes with the mass of the trolley, so check the compensation when you add masses.</li></ul>',
};

// ================================================= trolley down a ramp
export const gRamp = {
  ...gAccel,
  id: 'g-ramp', levels: ['GCSE', 'A-level'], topic: 'Forces and motion',
  title: 'Acceleration down a ramp',
  summary: 'Let a trolley roll down a slope and see how its acceleration depends on the angle.',
  aim: 'To investigate how the acceleration of a trolley down a ramp depends on the angle of the ramp.',
  theory: '<p>The component of the weight down the slope is mg sin θ, so without friction <b>a = g sin θ</b>. A graph of a against sin θ has gradient g, and friction gives a small negative intercept.</p>',
  variables: { independent: 'The angle of the ramp', dependent: 'The acceleration', control: ['the same trolley', 'the same release point'] },
  safety: ['Stop the trolley before it runs off the end of the bench.'],
  kit: [{ id: 'ramp' }, { id: 'trolley' }, { id: 'lightGate', qty: 2 }, { id: 'dataLogger' }],
  task: ['Set up a trolley on a runway with two light gates and a data logger.', 'Measure the acceleration for at least five angles up to 10°.', 'Plot a against sin θ and find g.'],
  steps: [
    gAccel.steps[0], gAccel.steps[2], gAccel.steps[3], gAccel.steps[4],
    {
      phase: 'do', title: 'Measure the acceleration at each angle', results: true,
      text: '<p>Set the runway to <b>2°</b>, let the trolley go from the top and read the acceleration. Repeat at 4°, 6°, 8° and 10°. If the card misses a beam at steep angles, raise that gate\'s beam.</p>',
      demo: async (c) => {
        c.set('trolley', 'load', 0);
        for (const deg of [2, 4, 6, 8, 10]) {
          c.set('ramp', 'angle', deg);
          // keep each beam level with the card as the track rises
          for (const [g, x] of [['gateA', 1.02], ['gateB', 1.45]]) c.set(g, 'h', Math.min(0.28, 0.093 + (1.7 - x) * Math.tan((deg * PI) / 180)));
          const r = await runTrolley(c);
          c.record({ deg, a: round(r.a, 0.01) });
        }
      },
    },
  ],
  table: { rows: 5, columns: [{ key: 'deg', label: 'Angle (°)' }, { key: 'a', label: 'a (m/s²)' }, { key: 'sin', label: 'sin θ', calc: (r) => Math.sin((r.deg * PI) / 180), dp: 4 }] },
  graph: { x: 'sin', y: 'a', xLabel: 'sin θ', yLabel: 'a / m s⁻²', describe: (fit) => (fit ? `Gradient = <b>g ≈ ${fit.gradient.toFixed(2)} m/s²</b> · intercept ${fit.intercept.toFixed(2)} m/s² (friction)` : nofit) },
  analysis: '<p>The steeper the ramp, the bigger the acceleration. The gradient gives g, and the line does not quite pass through the origin because friction has to be overcome before the trolley moves.</p>',
  evaluation: '<ul><li>Small angles are hard to measure: calculate sin θ from the height and length of the ramp instead.</li><li>The wheels take some of the energy as they spin, so a real result is slightly below g.</li></ul>',
};

// ================================================= charging a capacitor
const V0 = 6;
export const aCharging = {
  ...rp9,
  id: 'a-capacitor-charging', levels: ['A-level'], topic: 'Electricity',
  title: 'Charging a capacitor',
  summary: 'Charge a capacitor through a resistor and find the time constant from the growth curve.',
  aim: 'To investigate how the pd across a capacitor grows as it charges through a resistor, and to find the time constant.',
  theory: '<p>While charging, <b>V = V₀(1 − e<sup>−t/RC</sup>)</b>, so ln(V₀ − V) = ln V₀ − t/RC. A graph of ln(V₀ − V) against t is a straight line with gradient −1/RC.</p>',
  variables: { independent: 'Time since the switch was closed', dependent: 'The pd across the capacitor', control: ['the same R and C', 'the supply pd V₀'] },
  kit: [{ id: 'powerSupply' }, { id: 'switchSPST' }, { id: 'fixedResistor' }, { id: 'capacitor' }, { id: 'voltmeter' }, { id: 'stopwatch' }],
  task: ['Connect a supply, switch, 47 kΩ resistor and 1000 µF capacitor in series.', 'Connect a voltmeter across the capacitor, and make sure it starts uncharged.', 'Close the switch and record V every 10 s for two minutes.', 'Plot ln(V₀ − V) against t and find RC.'],
  steps: [
    {
      title: 'Connect the charging circuit',
      text: '<p>Connect supply <b>+</b> → <b>switch</b> → <b>47 kΩ resistor</b> → <b>capacitor</b> (+ is on the left) → supply <b>−</b>. Leave the switch open.</p>',
      check: (c) => all(
        () => (c.series(c.find('switchSPST'), c.find('fixedResistor')) ? true : 'The switch and the resistor go in series.'),
        () => (c.series(c.find('fixedResistor'), c.find('capacitor')) ? true : 'The resistor connects to the capacitor.'),
        () => (c.joined(c.find('capacitor'), 'b', c.find('powerSupply'), '-') ? true : 'The right-hand side of the capacitor goes back to supply −.'),
      ),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.7, z: 0.2, state: { V: V0 } }); c.role('sw', 'switchSPST', { x: -0.35, z: -0.1 });
        c.role('r', 'fixedResistor', { x: -0.08, z: -0.15, state: { R: 47000 } }); c.role('cap', 'capacitor', { x: 0.2, z: -0.1, state: { C: 1000, v: 0 } });
        c.wire('psu', '+', 'sw', 'a', 'red'); c.wire('sw', 'b', 'r', 'a', 'red'); c.wire('r', 'b', 'cap', 'a', 'red'); c.wire('cap', 'b', 'psu', '-', 'black');
      },
    },
    { title: 'Connect the voltmeter across the capacitor', text: rp9.steps[2].text, check: rp9.steps[2].check, demo: rp9.steps[2].demo },
    {
      phase: 'do', title: 'Close the switch and record V every 10 s', results: true,
      text: '<p>Set the supply to <b>6 V</b> and switch it on. Make sure the capacitor is discharged. Close the switch and start the stopwatch together, then record V every 10 s for two minutes.</p>',
      demo: async (c) => {
        const w = c.role('watch', 'stopwatch', { x: 0.55, z: 0.45 });
        c.set('psu', 'on', true); c.set('cap', 'v', 0); await c.wait(300);
        w.state.t = 0; w.state.running = true; c.set('sw', 'closed', true);
        await atSpeed(c, 10, async () => { for (let k = 0; k <= 12; k++) { await until(() => w.state.t >= k * 10, 20000); c.record({ t: round(w.state.t, 0.1), V: c.lcd('vm') }); } });
        w.state.running = false;
      },
    },
  ],
  table: { rows: 13, columns: [{ key: 't', label: 't (s)' }, { key: 'V', label: 'V (V)' }, { key: 'ln', label: 'ln(6.0 − V)', calc: (r) => Math.log(V0 - r.V), dp: 3 }] },
  graph: {
    x: 't', y: 'ln', xLabel: 't / s', yLabel: 'ln(V₀ − V)', fromOrigin: false,
    describe: (fit) => (fit ? `Gradient = ${fit.gradient.toFixed(4)} s⁻¹ · time constant <b>RC ≈ ${(-1 / fit.gradient).toFixed(1)} s</b> (47 kΩ × 1000 µF = 47 s)` : nofit),
  },
  analysis: '<p>The pd rises quickly at first and then levels off as it approaches the supply pd, because the charging current falls. After one time constant the capacitor has reached 63% of the supply pd.</p>',
  evaluation: '<ul><li>Near the end, V₀ − V is a small difference between two similar readings, so those points have the largest uncertainty.</li><li>A voltmeter with too low a resistance would draw current and stop the capacitor charging fully.</li></ul>',
};

// ================================================= half-life
export const aHalfLife = {
  id: 'a-half-life', levels: ['A-level', 'GCSE'], topic: 'Radioactivity',
  title: 'Half-life of protactinium',
  summary: 'Follow the count rate from a protactinium generator as it decays, and find its half-life.',
  aim: 'To measure the half-life of protactinium-234 from the fall in its count rate.',
  theory: '<p>The corrected count rate falls exponentially: <b>C = C₀ e<sup>−λt</sup></b>. A graph of ln C against t is a straight line with gradient −λ, and the half-life is <b>ln 2 ÷ λ</b>.</p>',
  variables: { independent: 'Time since shaking', dependent: 'The corrected count rate', control: ['the position of the bottle and GM tube', 'the counting time'] },
  safety: ['Never open the bottle, and stand it in a tray.', 'Wear gloves and wash your hands afterwards.', 'Keep it at arm\'s length and put it away as soon as you finish.'],
  kit: [{ id: 'protactinium' }, { id: 'gmTube' }, { id: 'counter' }, { id: 'stopwatch' }],
  view: { position: [0.25, 1.35, 0.8], target: [0.2, 0.98, 0.08] },
  task: ['Measure the background count for 60 s.', 'Put the bottle close to the GM tube window and shake it.', 'Count for 10 s, starting every 20 s, for about five minutes.', 'Subtract the background, plot ln C against t and find the half-life.'],
  steps: [
    { title: rp12.steps[0].title, text: rp12.steps[0].text, check: rp12.steps[0].check, demo: rp12.steps[0].demo },
    {
      phase: 'do', title: 'Measure the background count',
      text: '<p>Before you shake the bottle, count for <b>60 s</b>. Type this number in the background column of the first row.</p>',
      demo: async (c) => { const ct = c.item('ct'); Object.assign(ct.state, { counts: 0, t: 0, running: true }); await atSpeed(c, 60, () => until(() => ct.state.t >= 60, 15000)); ct.state.running = false; c.memo.bg = Math.round((ct.state.counts * 60) / ct.state.t); },
    },
    {
      title: 'Put the bottle in front of the GM tube',
      text: '<p>Stand the <b>protactinium generator</b> right in front of the window of the GM tube, as close as you can.</p>',
      check: (c) => { const p = c.find('protactinium'), g = c.find('gmTube'); if (!p || !g) return 'Add the protactinium generator.'; const d = g.obj.worldToLocal(p.obj.position.clone()); return d.x < -0.06 && d.x > -0.16 && Math.abs(d.z) < 0.03 ? true : 'Move the bottle closer to the dark window end of the GM tube.'; },
      demo: async (c) => { const g = c.item('gm'); c.role('pa', 'protactinium', { x: g.obj.position.x - 0.12, z: g.obj.position.z }); },
    },
    {
      phase: 'do', title: 'Shake, then count for 10 s at a time', results: true,
      text: '<p>Shake the bottle and start the stopwatch. Reset the counter, count for 10 s and record the counts. Start a new 10 s count every 20 s for about five minutes.</p>',
      demo: async (c) => {
        const ct = c.item('ct'), w = c.role('watch', 'stopwatch', { x: 0.25, z: 0.35 });
        c.set('pa', 'A', 100); w.state.t = 0; w.state.running = true;
        await atSpeed(c, 5, async () => {
          for (let k = 0; k < 15; k++) {
            await until(() => w.state.t >= k * 20, 20000);
            const t0 = w.state.t;
            Object.assign(ct.state, { counts: 0, t: 0, running: true });
            await until(() => ct.state.t >= 10, 8000); ct.state.running = false;
            c.record({ t: round(t0 + ct.state.t / 2, 0.1), n: ct.state.counts, s: round(ct.state.t, 0.1), bg: k ? '' : c.memo.bg ?? 27 });
          }
        });
        w.state.running = false;
      },
    },
  ],
  table: {
    rows: 15,
    columns: [
      { key: 't', label: 'Time at middle of count (s)' }, { key: 'n', label: 'Counts' }, { key: 's', label: 'Counted for (s)' }, { key: 'bg', label: 'Background in 60 s (row 1)' },
      { key: 'C', label: 'Corrected rate (s⁻¹)', calc: (r, rows) => r.n / r.s - (Number.isFinite(rows[0]?.bg) ? rows[0].bg / 60 : 0), dp: 2 },
      { key: 'ln', label: 'ln C', calc: (r, rows) => { const C = r.n / r.s - (Number.isFinite(rows[0]?.bg) ? rows[0].bg / 60 : 0); return C > 0 ? Math.log(C) : NaN; }, dp: 3 },
    ],
  },
  graph: { x: 't', y: 'ln', xLabel: 't / s', yLabel: 'ln C', fromOrigin: false, describe: (fit) => (fit ? `Gradient = −λ = ${fit.gradient.toFixed(5)} s⁻¹ · <b>half-life = ln 2 / λ ≈ ${(Math.LN2 / -fit.gradient).toFixed(0)} s</b>` : nofit) },
  analysis: '<p>The straight line shows the decay is exponential. The accepted half-life of protactinium-234m is about <b>70 s</b>. At GCSE, plot the corrected count rate against time instead and read off how long it takes to halve.</p>',
  evaluation: '<ul><li>Decay is random: a count of N has an uncertainty of about √N, so the later points scatter more.</li><li>The count rate falls during each 10 s count, so plot it at the middle of the interval.</li></ul>',
};

// ================================================= diffraction grating
export const aGrating = {
  ...rp2,
  id: 'a-grating', levels: ['A-level'], topic: 'Waves',
  title: 'Wavelength with a diffraction grating',
  summary: 'Measure the positions of several diffraction orders to find the wavelength of a laser.',
  aim: 'To determine the wavelength of laser light using a diffraction grating.',
  theory: '<p>A grating with N lines per metre has spacing d = 1/N. Bright orders appear where <b>d sin θ = nλ</b>, so sin θ = λ × nN: a graph of sin θ against nN has gradient λ.</p>',
  variables: { independent: 'The order n and the number of lines per metre N', dependent: 'The angle θ of each order', control: ['the same laser', 'the grating at right angles to the beam'] },
  kit: [{ id: 'laser' }, { id: 'diffractionGrating' }, { id: 'screen' }, { id: 'metreRule' }],
  task: ['Line up a laser, grating and screen, with the screen 1 m from the grating.', 'Measure the distance from the central spot to each order you can see.', 'Repeat with a different grating.', 'Calculate sin θ, plot it against nN and find λ.'],
  steps: [
    rp2.steps[0], rp2.steps[1], rp2.steps[2],
    {
      title: 'Put the grating in the beam',
      text: '<p>Place the <b>diffraction grating</b> in the beam, 1.00 m from the screen. Start with <b>100 lines per mm</b>.</p>',
      check: (c) => (c.find('screen')?.rt.key?.includes('diffractionGrating') ? true : 'Put the grating in the path of the beam.'),
      demo: async (c) => { const s = c.item('screen'); c.role('grating', 'diffractionGrating', { x: s.obj.position.x - 1, z: 0, state: { N: 100 } }); await c.wait(400); c.look({ position: [s.obj.position.x - 0.62, 1.2, 0.12], target: [s.obj.position.x, 1.0, 0] }); },
    },
    {
      phase: 'do', title: 'Measure the orders', results: true,
      text: '<p>Use the scale on the screen to measure <b>x</b>, the distance from the central spot to each order. (Measure between the two spots of the same order and halve it.) Then repeat with the 80 and 300 lines per mm gratings.</p>',
      demo: async (c) => {
        const D = 1, lam = 650e-9;
        for (const [N, orders] of [[80, [1, 2, 3]], [100, [1, 2, 3]], [300, [1]]]) {
          c.set('grating', 'N', N); await c.wait(900);
          for (const n of orders) { const x = D * Math.tan(Math.asin(n * lam * N * 1000)); c.record({ N, n, D, x: round(x * 1000 + gauss() * 0.4, 0.5) }); }
        }
      },
    },
  ],
  table: {
    rows: 7,
    columns: [
      { key: 'N', label: 'Lines per mm' }, { key: 'n', label: 'Order n' }, { key: 'D', label: 'D (m)' }, { key: 'x', label: 'x (mm)' },
      { key: 'sin', label: 'sin θ', calc: (r) => Math.sin(Math.atan(r.x / 1000 / r.D)), dp: 4 },
      { key: 'nN', label: 'nN (10⁵ m⁻¹)', calc: (r) => (r.n * r.N) / 100, dp: 2 },
    ],
  },
  graph: { x: 'nN', y: 'sin', xLabel: 'nN / 10⁵ m⁻¹', yLabel: 'sin θ', describe: (fit) => (fit ? `Gradient × 10⁻⁵ = <b>λ ≈ ${((fit.gradient / 1e5) * 1e9).toFixed(0)} nm</b>` : nofit) },
  analysis: '<p>All the orders from every grating fall on one straight line through the origin, and its gradient is the wavelength. Check it against the value marked on the laser.</p>',
  evaluation: '<ul><li>Higher orders are further out, so their percentage uncertainty in x is smaller.</li><li>If the grating is not at right angles to the beam, the orders on each side are at different distances: average the two sides.</li></ul>',
};

// ================================================= force on a wire: length
export const aForceLength = {
  ...rp10,
  id: 'a-force-length', levels: ['A-level'], topic: 'Fields',
  title: 'Force on a wire: changing the length',
  summary: 'Keep the current fixed and change how much of the wire is in the magnetic field.',
  aim: 'To investigate how the force on a current-carrying wire depends on the length of wire in the field.',
  theory: '<p><b>F = BIL</b>. With B and I constant, a graph of force against length is a straight line through the origin with gradient BI.</p>',
  variables: { independent: 'The length L of wire in the field (2 cm per pair of magnets)', dependent: 'The force on the magnets', control: ['the current', 'the type of magnet'] },
  task: ['Set up the magnets, balance, stiff wire and circuit.', 'For one, two, three and four pairs of magnets, zero the balance with the current off.', 'Switch on, keep the current the same, and record the balance reading.', 'Plot F against L and find B.'],
  steps: [
    ...rp10.steps.slice(0, 3),
    {
      phase: 'do', title: 'Change the number of magnets', results: true,
      text: '<p>With the current off, set <b>one pair</b> of magnets and tare the balance. Switch on, adjust the current to about 2 A and record the current and the balance reading. Repeat for two, three and four pairs, taring with the current off each time.</p>',
      demo: async (c) => {
        c.set('psu', 'V', 6); c.set('rh', 'f', 0.14);
        for (const n of [1, 2, 3, 4]) {
          c.set('psu', 'on', false); c.set('yoke', 'pairs', n); await c.wait(400);
          const b = c.item('bal'); b.state.tare = b.rt.raw || 0;
          c.set('psu', 'on', true); await c.wait(600);
          c.record({ L: 2 * n, I: c.lcd('am'), m: parseFloat(c.lcd('bal')) });
        }
        c.set('psu', 'on', false);
      },
    },
  ],
  table: { rows: 4, columns: [{ key: 'L', label: 'Length in field (cm)' }, { key: 'I', label: 'I (A)' }, { key: 'm', label: 'Balance reading (g)' }, { key: 'F', label: 'F (N)', calc: (r) => (Math.abs(r.m) / 1000) * G, dp: 5 }] },
  graph: {
    x: 'L', y: 'F', xLabel: 'L / cm', yLabel: 'F / N',
    describe: (fit, c) => { if (!fit) return nofit; const I = c.rows.find((r) => Number.isFinite(r.I))?.I; return `Gradient = ${(fit.gradient * 100).toFixed(3)} N/m = BI${I ? ` · <b>B ≈ ${((fit.gradient * 100) / I).toFixed(3)} T</b>` : ''}`; },
  },
  analysis: '<p>Force is proportional to the length of wire in the field. Dividing the gradient by the current gives the flux density B.</p>',
  evaluation: '<ul><li>The field spreads out beyond the ends of the magnets, so the effective length is a little more than the magnets themselves.</li><li>Keep the current constant as the wire warms up.</li></ul>',
};

// ================================================= induced emf and frequency
export const aEmfFrequency = {
  ...rp11,
  id: 'a-emf-frequency', levels: ['A-level'], topic: 'Fields',
  title: 'Induced emf and frequency',
  summary: 'Change the frequency of an alternating field and watch the emf in a search coil grow.',
  aim: 'To investigate how the peak emf induced in a search coil depends on the frequency of the magnetic field.',
  theory: '<p>The peak emf is ε = BANω = <b>2πf BAN</b>. It depends on how quickly the flux changes, so it is proportional to the frequency.</p>',
  variables: { independent: 'The frequency f', dependent: 'The peak emf', control: ['the amplitude of the signal', 'the angle and position of the search coil'] },
  task: ['Set up the large coil, search coil, signal generator and oscilloscope.', 'Keep the search coil at 0°.', 'Measure the peak emf for at least six frequencies.', 'Plot peak emf against frequency.'],
  steps: [
    ...rp11.steps.slice(0, 4),
    {
      phase: 'do', title: 'Change the frequency', results: true,
      text: '<p>Keep the search coil at 0°. Set the frequency to 200 Hz and measure the peak voltage (divisions from the centre line × V/div). Repeat up to about 1200 Hz, changing the time-base when you need to.</p>',
      demo: async (c) => {
        c.set('sc', 'angle', 0);
        for (const f of [200, 400, 600, 800, 1000, 1200]) { c.set('sg', 'f', f); await c.wait(700); c.record({ f, V: round(Math.abs(c.item('sc').rt.emf) + gauss() * 0.015, 0.05) }); }
      },
    },
  ],
  table: { rows: 6, columns: [{ key: 'f', label: 'f (Hz)' }, { key: 'V', label: 'Peak emf (V)' }] },
  graph: { x: 'f', y: 'V', xLabel: 'f / Hz', yLabel: 'peak emf / V', describe: (fit) => (fit ? `Gradient = ${fit.gradient.toExponential(2)} V s = 2πBAN · flux linkage <b>BAN ≈ ${(fit.gradient / (2 * PI)).toExponential(2)} Wb turns</b>` : nofit) },
  analysis: '<p>The straight line through the origin shows that the emf is proportional to the rate of change of flux linkage: Faraday\'s law.</p>',
  evaluation: '<ul><li>In a real coil the current falls at high frequency because of its inductance, so check the signal amplitude as you go.</li><li>Measure peak to peak and halve it to reduce the reading uncertainty.</li></ul>',
};

// ================================================= LDR
export const gLDR = {
  id: 'g-ldr', levels: ['GCSE', 'A-level'], topic: 'Electricity',
  title: 'Light-dependent resistor',
  summary: 'Move a lamp towards an LDR and see what the light does to its resistance.',
  aim: 'To investigate how the resistance of a light-dependent resistor depends on how brightly it is lit.',
  theory: '<p>Light frees electrons in the LDR, so more light means more charge carriers and <b>less resistance</b>. Moving a lamp closer increases the light reaching it.</p>',
  variables: { independent: 'The distance from the lamp to the LDR', dependent: 'The resistance of the LDR', control: ['the pd across the lamp', 'the background light (blinds closed)'] },
  safety: ['The lamp gets hot: let it cool before you touch it.'],
  kit: [{ id: 'ldr' }, { id: 'ohmmeter' }, { id: 'filamentLamp' }, { id: 'powerSupply' }, { id: 'metreRule' }],
  view: { position: [0.05, 1.5, 0.95], target: [0.05, 0.96, 0.05] },
  task: ['Connect an LDR to an ohmmeter, and a lamp to a 6 V supply.', 'Darken the room.', 'Measure the resistance with the lamp 5 cm to 50 cm away.', 'Plot resistance against distance and describe the pattern.'],
  steps: [
    { title: 'Connect the LDR to the ohmmeter', text: '<p>Connect the two ends of the <b>LDR</b> to the <b>ohmmeter</b>.</p>', check: (c) => (c.across(c.find('ohmmeter'), c.find('ldr')) ? true : 'Connect the ohmmeter across the LDR.'), demo: async (c) => { c.role('ldr', 'ldr', { x: -0.2, z: -0.1, state: { light: 10 } }); c.role('om', 'ohmmeter', { x: -0.3, z: 0.25 }); c.wire('om', '+', 'ldr', 'a', 'red'); c.wire('om', '-', 'ldr', 'b', 'black'); } },
    {
      title: 'Light the lamp',
      text: '<p>Connect a <b>filament lamp</b> to the <b>power supply</b>, set it to 6 V and switch on.</p>',
      check: (c) => (c.current(c.find('filamentLamp')) > 0.2 ? true : 'Connect the lamp to the supply and switch on at 6 V.'),
      demo: async (c) => { c.role('lamp', 'filamentLamp', { x: 0.3, z: -0.1 }); c.role('psu', 'powerSupply', { x: 0.35, z: 0.3, state: { V: 6 } }); c.wire('psu', '+', 'lamp', 'a', 'red'); c.wire('psu', '-', 'lamp', 'b', 'black'); c.set('psu', 'on', true); },
    },
    {
      title: 'Darken the room',
      text: '<p>Click the LDR and turn the <b>room light</b> right down, so that nearly all the light comes from the lamp.</p>',
      check: (c) => ((c.find('ldr')?.state.light ?? 100) <= 12 ? true : 'Turn the room light down.'),
      demo: async (c) => { c.set('ldr', 'light', 5); },
    },
    {
      phase: 'do', title: 'Change the distance', results: true,
      text: '<p>Measure the distance between the lamp and the LDR. Record the resistance at 10 cm, then move the lamp away in steps of 10 cm.</p>',
      demo: async (c) => {
        const l = c.item('ldr');
        for (const d of [0.12, 0.2, 0.3, 0.4, 0.5, 0.6]) { c.w.place(c.item('lamp'), l.obj.position.x + d, l.obj.position.z); await c.wait(600); c.record({ d: d * 100, R: round(c.item('om').rt.R / 1000, 0.01) }); }
      },
    },
  ],
  table: { rows: 6, columns: [{ key: 'd', label: 'Distance (cm)' }, { key: 'R', label: 'Resistance (kΩ)' }] },
  graph: { x: 'd', y: 'R', xLabel: 'distance / cm', yLabel: 'R / kΩ', fit: false, describe: () => 'The line curves, so draw a smooth curve through your points rather than a straight line.' },
  analysis: '<p>The further away the lamp, the dimmer the light and the greater the resistance. This is why LDRs are used in automatic night lights: as it gets dark, the pd across the LDR rises and can switch the light on.</p>',
  evaluation: '<ul><li>Light from the room adds to the light from the lamp, so keep it dark and constant.</li><li>A light meter would let you plot resistance against light intensity directly.</li></ul>',
};

// ================================================= thermistor R against T
export const aThermistorR = {
  id: 'a-thermistor-resistance', levels: ['GCSE', 'A-level'], topic: 'Electricity',
  title: 'Resistance of a thermistor',
  summary: 'Warm a thermistor in water and record how quickly its resistance falls.',
  aim: 'To investigate how the resistance of an NTC thermistor depends on temperature.',
  theory: '<p>As an NTC thermistor gets hotter, more charge carriers are released and its resistance <b>falls</b>. At A-level: R = A e<sup>B/T</sup>, so ln R against 1/T (in kelvin) is a straight line with gradient B.</p>',
  variables: { independent: 'The temperature of the water', dependent: 'The resistance of the thermistor', control: ['the same thermistor', 'stirring before each reading'] },
  safety: ['Take care with hot water.'],
  kit: [{ id: 'beaker' }, { id: 'thermistor' }, { id: 'thermometer' }, { id: 'ohmmeter' }],
  view: { position: [0.05, 1.45, 0.8], target: [0.05, 0.99, 0.05] },
  task: ['Put a thermistor and thermometer in a beaker of iced water.', 'Connect the thermistor to an ohmmeter.', 'Record the resistance from 0 °C to 80 °C.', 'Plot the results (A-level: plot ln R against 1/T).'],
  steps: [
    {
      title: 'Put the thermistor and thermometer in the beaker',
      text: '<p>Put a <b>beaker</b> on the bench and drag the <b>thermistor</b> and the <b>thermometer</b> onto it.</p>',
      check: (c) => all(() => (c.attachedTo(c.find('thermistor'), 'beaker') ? true : 'Put the thermistor in the beaker.'), () => (c.attachedTo(c.find('thermometer'), 'beaker') ? true : 'Put the thermometer in the beaker.')),
      demo: async (c) => { const b = c.role('beaker', 'beaker', { x: 0, z: -0.05 }); c.attach(c.role('th', 'thermistor', { x: 0.3, z: 0.4 }), b, 'probe'); c.attach(c.role('therm', 'thermometer', { x: -0.3, z: 0.4 }), b, 'thermo'); },
    },
    { title: 'Connect the ohmmeter', text: '<p>Connect the <b>ohmmeter</b> to the two terminals of the thermistor.</p>', check: (c) => (c.across(c.find('ohmmeter'), c.find('thermistor')) ? true : 'Connect the ohmmeter across the thermistor.'), demo: async (c) => { c.role('om', 'ohmmeter', { x: 0.3, z: 0.2 }); c.wire('om', '+', 'th', 'a', 'red'); c.wire('om', '-', 'th', 'b', 'black'); } },
    {
      phase: 'do', title: 'Warm the water in steps', results: true,
      text: '<p>Start with ice and water at 0 °C. Record the temperature and resistance, then add a little hot water, wait for the reading to settle, and repeat up to about 80 °C.</p>',
      demo: async (c) => {
        const b = c.item('beaker'), th = c.item('therm');
        for (const T of [0, 10, 20, 30, 40, 50, 60, 70, 80]) { Object.assign(b.state, { T, ice: 0, water: 150 }); th.state.T = T; await c.wait(500); c.record({ T: round(b.state.T, 0.5), R: round(c.item('om').rt.R, 1) }); }
      },
    },
  ],
  table: { rows: 9, columns: [{ key: 'T', label: 'Temperature (°C)' }, { key: 'R', label: 'Resistance (Ω)' }, { key: 'inv', label: '1/T (10⁻³ K⁻¹)', calc: (r) => 1000 / (r.T + 273.15), dp: 3 }, { key: 'ln', label: 'ln R', calc: (r) => Math.log(r.R), dp: 3 }] },
  graph: { x: 'inv', y: 'ln', xLabel: '1/T / 10⁻³ K⁻¹', yLabel: 'ln R', fromOrigin: false, describe: (fit) => (fit ? `Gradient: <b>B ≈ ${(fit.gradient * 1000).toFixed(0)} K</b>` : nofit) },
  analysis: '<p>The resistance falls steeply at low temperatures and more gently when hot. The straight line of ln R against 1/T confirms the exponential relationship.</p>',
  evaluation: '<ul><li>The thermistor and the thermometer must be at the same temperature: stir and wait.</li><li>The ohmmeter\'s own current warms the thermistor very slightly.</li></ul>',
};

// ================================================= cooling curve
export const aCooling = {
  id: 'a-cooling-curve', levels: ['GCSE', 'A-level'], topic: 'Thermal physics',
  title: 'Cooling curve of hot water',
  summary: 'Record how a beaker of hot water cools, and find how the rate depends on its temperature.',
  aim: 'To investigate how the temperature of hot water falls with time.',
  theory: '<p>The rate of cooling is proportional to how much hotter the water is than the room (Newton\'s law of cooling), so the temperature difference Δθ falls exponentially: a graph of <b>ln Δθ</b> against time is a straight line.</p>',
  variables: { independent: 'Time', dependent: 'The temperature of the water', control: ['the volume of water', 'room temperature (20 °C)', 'no draughts'] },
  safety: ['Take care with hot water, and stand the beaker well back from the edge.'],
  kit: [{ id: 'beaker' }, { id: 'thermometer' }, { id: 'stopwatch' }],
  view: { position: [0.1, 1.4, 0.7], target: [0.08, 1.0, 0.03] },
  task: ['Fill a beaker with water at 80 °C and put a thermometer in it.', 'Record the temperature every 3 minutes for 30 minutes.', 'Plot temperature against time (A-level: ln Δθ against time).'],
  steps: [
    { title: 'Put a thermometer in the beaker', text: '<p>Put a <b>beaker</b> on the bench and drag a <b>thermometer</b> into it.</p>', check: (c) => (c.attachedTo(c.find('thermometer'), 'beaker') ? true : 'Put the thermometer in the beaker.'), demo: async (c) => { const b = c.role('beaker', 'beaker', { x: 0, z: 0 }); c.attach(c.role('therm', 'thermometer', { x: 0.3, z: 0.3 }), b, 'thermo'); } },
    { title: 'Fill it with hot water', text: '<p>Click the beaker and fill it with <b>hot water</b> at 80 °C. Put a <b>stopwatch</b> beside it.</p>', check: (c) => (c.find('beaker')?.state.T > 45 ? true : 'Fill the beaker with hot water.'), demo: async (c) => { Object.assign(c.item('beaker').state, { T: 80, water: 150, ice: 0 }); c.role('watch', 'stopwatch', { x: 0.2, z: 0.12 }); c.w.changed('state'); } },
    {
      phase: 'do', title: 'Record the temperature every 3 minutes', results: true,
      text: '<p>Wait for the thermometer to settle, start the stopwatch and record the temperature. Take a reading every 3 minutes for 30 minutes. Speed time up to ×60 so you are not waiting.</p>',
      demo: async (c) => {
        const b = c.item('beaker'), th = c.item('therm'), w = c.item('watch');
        b.state.T = 80; th.state.T = 80; w.state.t = 0; w.state.running = true;
        await atSpeed(c, 120, async () => { for (let k = 0; k <= 10; k++) { await until(() => w.state.t >= k * 180, 20000); c.record({ t: round(w.state.t, 1), T: round(th.state.T, 0.5) }); } });
        w.state.running = false;
      },
    },
  ],
  table: { rows: 11, columns: [{ key: 't', label: 'Time (s)' }, { key: 'T', label: 'Temperature (°C)' }, { key: 'd', label: 'Above room (°C)', calc: (r) => r.T - 20, dp: 1 }, { key: 'ln', label: 'ln Δθ', calc: (r) => Math.log(r.T - 20), dp: 3 }] },
  graph: { x: 't', y: 'ln', xLabel: 't / s', yLabel: 'ln Δθ', fromOrigin: false, describe: (fit) => (fit ? `Gradient = ${fit.gradient.toExponential(2)} s⁻¹ · the temperature difference halves every <b>${(Math.LN2 / -fit.gradient / 60).toFixed(1)} minutes</b>` : nofit) },
  analysis: '<p>The water cools quickly at first, then more and more slowly as it gets closer to room temperature. The straight line of ln Δθ against time shows the fall is exponential, just like a discharging capacitor or radioactive decay.</p>',
  evaluation: '<ul><li>Evaporation cools very hot water faster than the simple model predicts: a lid reduces this.</li><li>Stir before each reading, because the water near the surface is cooler.</li></ul>',
};

// ================================================= weight and mass
export const gWeight = {
  id: 'g-weight-mass', levels: ['GCSE'], topic: 'Forces and motion',
  title: 'Weight and mass',
  summary: 'Hang masses from a newton meter and find the gravitational field strength.',
  aim: 'To investigate the relationship between the mass of an object and its weight.',
  theory: '<p>Weight is the force of gravity on an object: <b>W = m g</b>. The gradient of weight (in N) against mass (in kg) is g, the gravitational field strength.</p>',
  variables: { independent: 'The mass', dependent: 'The weight', control: ['the same newton meter'] },
  safety: ['Keep your feet away from under the masses.', 'Do not overload the newton meter.'],
  kit: [{ id: 'clampStand' }, { id: 'newtonMeter' }, { id: 'massHanger' }, { id: 'slottedMasses' }],
  view: { position: [0.35, 1.5, 0.95], target: [0.0, 1.2, 0] },
  task: ['Hang a newton meter from a clamp and check that it reads zero.', 'Measure the weight of 100 g to 800 g.', 'Plot weight against mass and find g.'],
  steps: [
    { title: 'Hang the newton meter from a clamp', text: '<p>Set up a <b>clamp stand</b> with the clamp high up and drag the <b>newton meter</b> onto it. Check that it reads zero.</p>', check: (c) => (c.attachedTo(c.find('newtonMeter'), 'clampStand') ? true : 'Drag the newton meter onto the clamp.'), demo: async (c) => { const s = c.role('stand', 'clampStand', { x: -0.2, z: 0, state: { h: 0.65 } }); c.attach(c.role('nm', 'newtonMeter', { x: 0.3, z: 0.3 }), s, 'clamp'); } },
    { title: 'Hang the mass hanger on the hook', text: '<p>Drag the <b>mass hanger</b> (100 g) onto the hook, and put the <b>slotted masses</b> nearby.</p>', check: (c) => (c.attachedTo(c.find('massHanger'), 'newtonMeter') ? true : 'Hang the mass hanger from the newton meter.'), demo: async (c) => { c.role('masses', 'slottedMasses', { x: 0.35, z: 0.3 }); c.attach(c.role('hanger', 'massHanger', { x: 0.5, z: 0.3 }), 'nm', 'hook'); const p = c.item('nm').obj; c.look(p, { distance: 0.5, elevation: 0.08 }); } },
    {
      phase: 'do', title: 'Read the weight of each mass', results: true,
      text: '<p>Look closely at the scale, with your eye level with the pointer, and record the weight. Add 100 g at a time and repeat.</p>',
      demo: async (c) => { for (let n = 0; n <= 7; n++) { spin(c, 'hanger', n); await c.wait(500); c.record({ m: 100 + 100 * n, W: round((0.1 + 0.1 * n) * G + gauss() * 0.03, 0.1) }); } },
    },
  ],
  table: { rows: 8, columns: [{ key: 'm', label: 'Mass (g)' }, { key: 'W', label: 'Weight (N)' }, { key: 'kg', label: 'Mass (kg)', calc: (r) => r.m / 1000, dp: 2 }] },
  graph: { x: 'kg', y: 'W', xLabel: 'mass / kg', yLabel: 'weight / N', describe: (fit) => (fit ? `Gradient = <b>g ≈ ${fit.gradient.toFixed(1)} N/kg</b>` : nofit) },
  analysis: '<p>Weight is directly proportional to mass. On the Moon the line would still be straight, but with a gradient of only 1.6 N/kg.</p>',
  evaluation: '<ul><li>Read the scale at eye level to avoid parallax.</li><li>If the newton meter does not read zero with nothing on it, subtract that reading from every result.</li></ul>',
};

// ================================================= potential divider
export const aDivider = {
  id: 'a-potential-divider', levels: ['A-level'], topic: 'Electricity',
  title: 'Potential divider',
  summary: 'Use a sliding contact to tap off any pd you like from a fixed supply.',
  aim: 'To investigate how the output pd of a potential divider depends on the position of its slider.',
  theory: '<p>The supply pd is shared along the resistance wire. If the slider is a fraction x of the way from A, the pd between A and the slider is <b>V<sub>out</sub> = x V<sub>in</sub></b>.</p>',
  variables: { independent: 'The slider position', dependent: 'The output pd', control: ['the supply pd'] },
  safety: ['The resistance coil can get warm: switch off between readings.'],
  kit: [{ id: 'powerSupply' }, { id: 'rheostat' }, { id: 'voltmeter' }],
  view: { position: [0, 1.45, 0.85], target: [0, 0.97, 0.05] },
  task: ['Connect the two ends of a variable resistor across a 6 V supply.', 'Connect a voltmeter between one end and the slider.', 'Record the output pd for slider positions from 0% to 100%.', 'Plot V against position.'],
  steps: [
    {
      title: 'Connect both ends to the supply',
      text: '<p>Connect supply <b>−</b> to <b>end A</b> of the <b>variable resistor</b> and supply <b>+</b> to <b>end B</b>.</p>',
      check: (c) => (c.across(c.find('powerSupply'), c.find('rheostat'), ['+', '-'], ['A', 'B']) ? true : 'Connect the supply across the two ends, A and B.'),
      demo: async (c) => { c.role('psu', 'powerSupply', { x: -0.45, z: 0.15, state: { V: 6 } }); c.role('rh', 'rheostat', { x: 0.1, z: -0.12 }); c.wire('psu', '-', 'rh', 'A', 'black'); c.wire('psu', '+', 'rh', 'B', 'red'); },
    },
    {
      title: 'Connect the voltmeter to the slider',
      text: '<p>Connect the <b>voltmeter</b> between <b>end A</b> and the <b>slider</b> terminal.</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('rheostat'), ['+', '-'], ['W', 'A']) ? true : 'Connect the voltmeter between end A and the slider.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.3, z: 0.25 }); c.wire('vm', '+', 'rh', 'W', 'yellow'); c.wire('vm', '-', 'rh', 'A', 'blue'); },
    },
    {
      phase: 'do', title: 'Move the slider and record the pd', results: true,
      text: '<p>Switch the supply on at 6 V. Move the slider from 0% to 100% in steps of 10 or 20, recording the output pd each time.</p>',
      demo: async (c) => { c.set('psu', 'on', true); for (const f of [0, 0.2, 0.4, 0.6, 0.8, 1]) { c.set('rh', 'f', f); await c.wait(500); c.record({ x: f * 100, V: c.lcd('vm') }); } c.set('psu', 'on', false); },
    },
  ],
  table: { rows: 6, columns: [{ key: 'x', label: 'Slider position (%)' }, { key: 'V', label: 'Output pd (V)' }] },
  graph: { x: 'x', y: 'V', xLabel: 'position / %', yLabel: 'V / V', describe: (fit) => (fit ? `Gradient × 100 = <b>${(fit.gradient * 100).toFixed(2)} V</b>, the supply pd` : nofit) },
  analysis: '<p>The output rises in proportion to the slider position, from zero right up to the supply pd. A variable resistor in series cannot do this: it can never bring the pd down to zero.</p>',
  evaluation: '<ul><li>If you connect a component that draws current to the output, the pd falls: the divider is "loaded".</li><li>A digital voltmeter has a very high resistance, so it barely affects the reading.</li></ul>',
};

// ================================================= using an oscilloscope
export const aScope = {
  id: 'a-oscilloscope', levels: ['A-level'], topic: 'Waves',
  title: 'Measuring with an oscilloscope',
  summary: 'Read the period and peak voltage of a signal from the screen, and check the frequency.',
  aim: 'To use an oscilloscope to measure the frequency and amplitude of an alternating signal.',
  theory: '<p>The <b>time-base</b> sets the time for each horizontal division. Period T = divisions for one cycle × time-base, and <b>f = 1/T</b>. Peak voltage = height in divisions × Y-gain.</p>',
  variables: { independent: 'The frequency set on the signal generator', dependent: 'The frequency measured on the screen', control: ['the amplitude of the signal'] },
  safety: ['Keep the signal below 10 V.'],
  kit: [{ id: 'signalGenerator' }, { id: 'oscilloscope' }],
  view: { position: [0.1, 1.35, 0.95], target: [0.1, 1.0, 0.05] },
  task: ['Connect a signal generator to channel 1 of an oscilloscope.', 'For at least five frequencies, choose a time-base that shows two to five cycles.', 'Measure the width of several cycles and calculate the frequency.', 'Compare with the setting on the signal generator.'],
  steps: [
    { title: 'Connect the signal generator to channel 1', text: '<p>Connect the output of the <b>signal generator</b> to <b>channel 1</b> of the <b>oscilloscope</b>.</p>', check: (c) => (c.across(c.find('oscilloscope'), c.find('signalGenerator'), ['Y+', 'Y-'], ['+', '-']) ? true : 'Connect both leads to channel 1.'), demo: async (c) => { c.role('sg', 'signalGenerator', { x: -0.25, z: 0.15 }); c.role('osc', 'oscilloscope', { x: 0.25, z: 0 }); c.wire('sg', '+', 'osc', 'Y+', 'red'); c.wire('sg', '-', 'osc', 'Y-', 'black'); } },
    { phase: 'do', title: 'Get a clear trace', text: '<p>Switch the output on. Adjust the time-base until you can see two to five complete waves, and the Y-gain until they nearly fill the screen.</p>', check: (c) => (c.find('signalGenerator')?.state.on ? true : 'Switch on the signal generator.'), demo: async (c) => { c.set('sg', 'f', 50); c.set('sg', 'amp', 3); c.set('sg', 'on', true); c.set('osc', 'tb', 5); c.set('osc', 'vd', 1); const p = c.item('osc').obj.position; c.look({ position: [p.x - 0.05, 1.08, p.z + 0.62], target: [p.x - 0.03, 1.0, p.z + 0.1] }); } },
    {
      phase: 'do', title: 'Measure several frequencies', results: true,
      text: '<p>Measure the total width of as many complete cycles as you can see, in divisions. Record it with the number of cycles and the time-base. Repeat for at least five frequencies.</p>',
      demo: async (c) => {
        for (const [f, tb] of [[50, 5], [100, 5], [200, 2], [400, 1], [800, 0.5], [1000, 0.5]]) {
          c.set('sg', 'f', f); c.set('osc', 'tb', tb); await c.wait(900);
          const per = 1000 / f / tb, n = Math.floor(10 / per);
          c.record({ set: f, n, w: round(n * per + gauss() * 0.05, 0.1), tb });
        }
      },
    },
  ],
  table: { rows: 6, columns: [{ key: 'set', label: 'Generator setting (Hz)' }, { key: 'n', label: 'Cycles' }, { key: 'w', label: 'Width (divisions)' }, { key: 'tb', label: 'Time-base (ms/div)' }, { key: 'f', label: 'Measured f (Hz)', calc: (r) => (1000 * r.n) / (r.w * r.tb), dp: 1 }] },
  graph: { x: 'set', y: 'f', xLabel: 'generator / Hz', yLabel: 'measured / Hz', describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(3)}</b> (1.000 means the two agree exactly)` : nofit) },
  analysis: '<p>The points lie on a line of gradient 1, so the generator\'s dial and the oscilloscope agree. Any steady difference would be a calibration error in one of them.</p>',
  evaluation: '<ul><li>Measuring several cycles and dividing reduces the uncertainty in the period.</li><li>Choose the time-base that spreads the cycles across as much of the screen as possible.</li></ul>',
};
