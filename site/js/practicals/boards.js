// Practicals that appear in the Edexcel and OCR specifications (but not AQA's).
import * as THREE from 'three';
import { G, gauss, round, all, until } from './helpers.js';
import { gAccel, gRefraction } from './gcse.js';
import { micCheck, micResult } from '../instruments.js';
import { BEHAVIOURS } from '../sim/behaviours.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const nofit = '<span class="muted">Fill in at least two rows.</span>';

// =========================================================== viscosity (Edexcel CP4)
const ETA = 1.4, RHO_S = 7800, RHO_F = 1260;
const vTerm = (dmm) => (2 * (dmm / 2000) ** 2 * G * (RHO_S - RHO_F)) / (9 * ETA);
export const eViscosity = {
  id: 'e-viscosity', levels: ['A-level'],
  title: 'Viscosity by the falling-ball method',
  summary: 'Time ball bearings falling through glycerol and use Stokes\' law to find its viscosity.',
  aim: 'To determine the viscosity of glycerol by measuring the terminal velocity of ball bearings of different sizes falling through it.',
  theory: '<p>At terminal velocity, weight = upthrust + viscous drag, where drag = 6πηrv (Stokes\' law). So <b>v = 2r²g(ρ<sub>s</sub> − ρ<sub>f</sub>) / 9η</b>: a graph of v against r² is a straight line with gradient 2g(ρ<sub>s</sub> − ρ<sub>f</sub>)/9η.</p>',
  variables: { independent: 'The radius r of the ball bearing', dependent: 'Its terminal velocity v', control: ['the liquid and its temperature', 'the distance between the bands'] },
  safety: ['Wipe up spilled glycerol straight away — it is very slippery.', 'Use a magnet to get the ball bearings out.'],
  kit: [{ id: 'viscosityTube' }, { id: 'stopwatch' }, { id: 'micrometer' }],
  view: { position: [0.35, 1.45, 0.75], target: [0, 1.2, 0] },
  task: ['Set two rubber bands on the tube, the upper one far enough down for the ball to have reached terminal velocity.', 'Time ball bearings of different diameters between the bands.', 'Plot v against r² and find η from the gradient.'],
  steps: [
    { title: 'Set up the tube of glycerol', text: '<p>Put the <b>viscosity tube</b> on the bench. It has a scale and two rubber bands you can move.</p>', check: (c) => (c.find('viscosityTube') ? true : 'Add the viscosity tube.'), demo: async (c) => { c.role('tube', 'viscosityTube', { x: 0, z: 0 }); } },
    {
      title: 'Position the rubber bands',
      text: '<p>Put the upper band at least 10 cm below the surface, so the ball is already at terminal velocity when it passes it, and the lower band near the bottom. Read both positions on the scale.</p>',
      check: (c) => { const t = c.find('viscosityTube'); if (!t) return 'Add the tube.'; return t.state.bandA < 0.5 && t.state.bandA - t.state.bandB >= 0.15 ? true : 'Move the upper band lower, and keep the bands at least 15 cm apart.'; },
      demo: async (c) => { c.set('tube', 'bandA', 0.45); c.set('tube', 'bandB', 0.15); c.look({ position: [0.12, 1.3, 0.45], target: [0, 1.22, 0] }); },
    },
    { phase: 'do', title: 'Measure the ball bearings', text: '<p>There are four ball bearings, A to D. Check the zero of the <b>micrometer</b>, then measure the diameter of each ball. Take the zero error off every reading before you use it.</p>',
      check: (c) => { for (const [k, n] of [['ball2', 'ball A'], ['ball3', 'ball B'], ['ball4', 'ball C'], ['ball5', 'ball D']]) { const r = micCheck(c.w, k, n, 1); if (r !== true) return r; } return true; },
      demo: async (c) => { c.role('mic', 'micrometer', { x: -0.3, z: 0.3 }); await c.measure('mic', ['ball2', 'ball3', 'ball4', 'ball5'], 1); } },
    {
      phase: 'do', title: 'Drop each ball and time it between the bands',
      text: '<p>Drop a ball bearing into the centre of the tube. Start the stopwatch as it passes the upper band and stop it at the lower band. Repeat three times for each size. (Use 10× time for the small ones.)</p>',
      results: true,
      demo: async (c) => {
        const t = c.item('tube');
        c.role('watch', 'stopwatch', { x: 0.25, z: 0.2 });
        for (const d of [2, 3, 4, 5]) {
          c.set(t, 'd', d); Object.assign(t.state, { y: t.obj.userData.top, v: 0, dropping: true });
          await c.wait(800);
          const x = t.state.bandA - t.state.bandB;
          c.record({ d: round(micResult(c.w, `ball${d}`)?.d ?? d, 0.01), x: round(x, 0.001), t: round(x / vTerm(d) + gauss() * 0.15, 0.01) });
        }
      },
    },
  ],
  table: {
    rows: 4,
    columns: [
      { key: 'd', label: 'Diameter (mm)' }, { key: 'x', label: 'Distance between bands (m)' }, { key: 't', label: 'Time (s)' },
      { key: 'v', label: 'v (m/s)', calc: (r) => r.x / r.t, dp: 4 },
      { key: 'r2', label: 'r² (m²)', calc: (r) => (r.d / 2000) ** 2, dp: 8 },
    ],
  },
  graph: { x: 'r2', y: 'v', xLabel: 'r² / m²', yLabel: 'v / m s⁻¹', describe: (fit) => (fit ? `Gradient = ${fit.gradient.toExponential(3)} m⁻¹ s⁻¹ · η = 2g(ρs − ρf) / (9 × gradient) ≈ <b>${((2 * G * (RHO_S - RHO_F)) / (9 * fit.gradient)).toFixed(2)} Pa s</b>` : nofit) },
  analysis: '<p><b>η = 2g(ρ<sub>s</sub> − ρ<sub>f</sub>) / (9 × gradient)</b>. Glycerol at 20 °C has η ≈ 1.4 Pa s. Viscosity falls sharply as temperature rises, so measure the temperature.</p>',
  evaluation: '<ul><li>Reaction time matters most for the fast, large balls: use longer distances or a video recording.</li><li>The tube wall slows balls that are large compared with the tube (a correction can be applied).</li><li>Parallax when judging the ball passing a band: view at eye level.</li></ul>',
};

// ====================================================== speed of sound (Edexcel CP6)
export const eSound = {
  id: 'e-speed-of-sound', levels: ['A-level'],
  title: 'Speed of sound with a two-beam oscilloscope',
  summary: 'Compare a signal-generator trace with a microphone trace to measure the wavelength of sound.',
  aim: 'To determine the speed of sound in air using a two-beam oscilloscope, a signal generator, a loudspeaker and a microphone.',
  theory: '<p>Channel 1 shows the signal driving the loudspeaker; channel 2 shows the sound picked up by the microphone. Moving the microphone one wavelength further away brings the traces back into phase. Then <b>v = fλ</b>.</p>',
  variables: { independent: 'The frequency f', dependent: 'The wavelength λ', control: ['the air temperature'] },
  safety: ['Keep the volume low to protect your hearing.'],
  kit: [{ id: 'signalGenerator' }, { id: 'loudspeaker' }, { id: 'microphone' }, { id: 'oscilloscope' }, { id: 'metreRule' }],
  view: { position: [-0.1, 1.5, 0.95], target: [-0.1, 0.98, 0.05] },
  task: ['Connect the signal generator to the loudspeaker and to channel 1 of the oscilloscope.', 'Connect the microphone to channel 2.', 'Find two microphone positions where the traces are in phase; the distance between them is λ.', 'Repeat for several frequencies; plot λ against 1/f.'],
  steps: [
    {
      title: 'Connect the signal generator to the loudspeaker',
      text: '<p>Connect the <b>signal generator</b> output to the <b>loudspeaker</b>, and point the loudspeaker along the bench.</p>',
      check: (c) => { const sp = c.find('loudspeaker'), sg = c.find('signalGenerator'); return sp && sg && ((c.joined(sp, '+', sg, '+') && c.joined(sp, '-', sg, '-')) || (c.joined(sp, '+', sg, '-') && c.joined(sp, '-', sg, '+'))) ? true : 'Connect the loudspeaker to the signal generator.'; },
      demo: async (c) => { c.role('sg', 'signalGenerator', { x: -0.7, z: 0.3 }); c.role('spk', 'loudspeaker', { x: -0.45, z: -0.05 }); c.wire('sg', '+', 'spk', '+', 'red'); c.wire('sg', '-', 'spk', '-', 'black'); },
    },
    {
      title: 'Show the signal on channel 1',
      text: '<p>Also connect the signal generator output to <b>channel 1</b> (green) of the <b>oscilloscope</b>.</p>',
      check: (c) => { const o = c.find('oscilloscope'), sg = c.find('signalGenerator'); return o && sg && c.joined(o, 'Y+', sg, '+') && c.joined(o, 'Y-', sg, '-') ? true : 'Connect channel 1 to the signal generator.'; },
      demo: async (c) => { c.role('osc', 'oscilloscope', { x: 0.4, z: 0.3 }); c.wire('sg', '+', 'osc', 'Y+', 'yellow'); c.wire('sg', '-', 'osc', 'Y-', 'black'); },
    },
    {
      title: 'Connect the microphone to channel 2',
      text: '<p>Put the <b>microphone</b> in front of the loudspeaker, facing it, and connect it to <b>channel 2</b> (yellow).</p>',
      check: (c) => (c.across(c.find('oscilloscope'), c.find('microphone'), ['Y2+', 'Y2-'], ['+', '-']) ? true : 'Connect the microphone to channel 2.'),
      demo: async (c) => { c.role('mic', 'microphone', { x: -0.15, z: -0.05 }); c.wire('mic', '+', 'osc', 'Y2+', 'blue'); c.wire('mic', '-', 'osc', 'Y2-', 'black'); },
    },
    {
      phase: 'do', title: 'Set up the traces',
      text: '<p>Set the signal generator to about <b>2 kHz</b> and switch it on. Set the time-base to <b>0.1 ms/div</b> and adjust the Y-gains so you can see both traces clearly.</p>',
      check: (c) => (c.find('microphone')?.rt.sig ? true : 'Switch on the signal generator.'),
      demo: async (c) => { c.set('sg', 'f', 2000); c.set('sg', 'amp', 4); c.set('sg', 'on', true); c.set('osc', 'tb', 0.1); c.set('osc', 'vd', 1); c.set('osc', 'vd2', 0.05); const o = c.item('osc'); c.look({ position: [0.45, 1.22, 0.75], target: [0.35, 1.0, 0.3] }); },
    },
    {
      phase: 'do', title: 'Move the microphone and measure the wavelength',
      text: '<p>Move the microphone until the two traces are exactly in phase (peaks lined up). Then move it away slowly, counting until they come back into phase several times. The distance moved ÷ the number of times = λ. Repeat at other frequencies.</p>',
      results: true,
      demo: async (c) => {
        const mic = c.item('mic');
        for (const f of [1500, 2000, 2500, 3000, 4000]) {
          c.set('sg', 'f', f);
          const lam = 343 / f;
          c.w.place(mic, -0.15, -0.05); await c.wait(300);
          c.w.place(mic, -0.15 + 3 * lam, -0.05); await c.wait(400);
          c.record({ f, n: 3, x: round((3 * lam + gauss() * 0.003) * 100, 0.1) });
        }
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'f', label: 'f (Hz)' }, { key: 'n', label: 'Wavelengths moved' }, { key: 'x', label: 'Distance moved (cm)' },
      { key: 'lam', label: 'λ (m)', calc: (r) => r.x / 100 / r.n, dp: 4 },
      { key: 'invf', label: '1/f (s)', calc: (r) => 1 / r.f, dp: 6 },
    ],
  },
  graph: { x: 'invf', y: 'lam', xLabel: '1/f / s', yLabel: 'λ / m', describe: (fit) => (fit ? `Gradient = <b>v ≈ ${fit.gradient.toFixed(0)} m/s</b>` : nofit) },
  analysis: '<p>λ against 1/f is a straight line through the origin, with gradient v (about 340 m/s at room temperature).</p>',
  evaluation: '<ul><li>Moving through several wavelengths reduces the uncertainty in λ.</li><li>Reflections from the bench and walls can distort the microphone trace.</li></ul>',
};

// =================================================== force and momentum (Edexcel CP9)
const loggerOf = (c) => { const lg = c.find('dataLogger'); return lg ? BEHAVIOURS.dataLogger.results(lg, c.w) : null; };
export const eMomentum = {
  ...gAccel,
  id: 'e-momentum', levels: ['A-level'],
  title: 'Force and change of momentum',
  summary: 'Use light gates to show that force equals the rate of change of momentum.',
  aim: 'To investigate the relationship between the force exerted on a trolley and its rate of change of momentum.',
  theory: '<p>Newton\'s second law in terms of momentum: <b>F = Δp / Δt</b>. With light gates you can measure the trolley\'s velocity at two points and the time between them, so Δp = m(v − u).</p>',
  variables: { independent: 'The accelerating force (weight of the hanging masses)', dependent: 'The rate of change of momentum', control: ['the total mass of the system', 'friction compensated'] },
  task: ['Set up the trolley, runway, pulley and two light gates as for the acceleration experiment.', 'For several hanging masses, record u at gate A, v at gate B and the time between the gates.', 'Calculate Δp/Δt and plot it against the force.'],
  steps: [
    ...gAccel.steps.slice(0, -1),
    {
      phase: 'do', title: 'Record the velocities and the time between the gates',
      text: '<p>For each hanging mass (moving masses from the trolley to the hanger so the total stays 1.1 kg), release the trolley and record the speed at gate A, the speed at gate B and the time between them from the data logger.</p>',
      results: true,
      demo: async (c) => {
        const t = c.item('trolley'), h = c.item('hanger'), lg = c.item('logger');
        for (let n = 0; n <= 4; n++) {
          h.state.masses = n; c.w.B(h).apply(h, c.w); c.set(t, 'load', 5 - n);
          t.state.s = 0.12; t.state.s0 = 0.12; t.state.v = 0; c.w.updateAttached(t);
          lg.rt.clearAt = c.w.t; await c.wait(300);
          t.state.moving = true; await until(() => !t.state.moving, 8000); await c.wait(200);
          const r = loggerOf(c);
          if (r?.vA) c.record({ m: 100 + 100 * n, u: round(r.vA, 0.001), v: round(r.vB, 0.001), t: round(r.tAB, 0.001) });
          t.state.s = 0.12; t.state.v = 0; c.w.updateAttached(t);
        }
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'm', label: 'Hanging mass (g)' }, { key: 'F', label: 'F (N)', calc: (r) => (r.m / 1000) * G, dp: 3 },
      { key: 'u', label: 'u at A (m/s)' }, { key: 'v', label: 'v at B (m/s)' }, { key: 't', label: 'Time A→B (s)' },
      { key: 'dp', label: 'Δp/Δt (N)', calc: (r) => (1.1 * (r.v - r.u)) / r.t, dp: 3 },
    ],
  },
  graph: { x: 'F', y: 'dp', xLabel: 'F / N', yLabel: 'Δp/Δt / N', describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(2)}</b> (should be 1: force = rate of change of momentum)` : nofit) },
  analysis: '<p>The rate of change of momentum of the whole system (1.1 kg) equals the resultant force, so the gradient should be 1 and the line should pass through the origin.</p>',
  evaluation: '<ul><li>Any friction not compensated makes Δp/Δt smaller than F.</li><li>The speeds at the gates are averages over the card length — a shorter card gives more instantaneous values.</li></ul>',
};

// ====================================================== collisions (Edexcel CP10)
const BALL_M = 0.0335;
function analyseFrames(rows) {
  // rows: [t, Ax, Ay, Bx, By] in cm. Find the collision frame from ball B starting to move.
  const moved = rows.findIndex((r, i) => i > 0 && Math.hypot(r[3] - rows[0][3], r[4] - rows[0][4]) > 0.05);
  const k = Math.max(3, moved);
  const vel = (i0, i1, ix, iy) => [(rows[i1][ix] - rows[i0][ix]) / 100 / (rows[i1][0] - rows[i0][0]), (rows[i1][iy] - rows[i0][iy]) / 100 / (rows[i1][0] - rows[i0][0])];
  const before = vel(Math.max(0, k - 6), k - 1, 1, 2);
  const after = Math.min(rows.length - 1, k + 6);
  const a = vel(k + 1, after, 1, 2), b = vel(k + 1, after, 3, 4);
  return { u: before[0], vAx: a[0], vAy: a[1], vBx: b[0], vBy: b[1] };
}
export const eCollisions = {
  id: 'e-collisions', levels: ['A-level'],
  title: 'Collisions between spheres (video analysis)',
  summary: 'Film collisions between ball bearings and use the video frames to check momentum is conserved.',
  aim: 'To use ICT (video analysis) to analyse collisions between small spheres and test the conservation of momentum, including in two dimensions.',
  theory: '<p>In any collision the total momentum is conserved. In two dimensions this is true separately for the x- and y-components. Kinetic energy is only conserved if the collision is elastic.</p>',
  variables: { independent: 'How off-centre the collision is', dependent: 'The velocities after the collision', control: ['the masses of the balls', 'the release point on the ramp'] },
  safety: ['Ball bearings on the floor are a slip hazard — keep them on the table.'],
  kit: [{ id: 'collisionTable' }],
  view: { position: [0, 1.6, 0.6], target: [0, 0.93, 0] },
  task: ['Record a head-on collision and two glancing collisions.', 'From the video frames, find the velocity of ball A before, and of both balls after, each collision (x and y components).', 'Compare the total momentum before and after, in each direction.'],
  steps: [
    { title: 'Set up the collision table', text: '<p>Put the <b>collision table</b> on the bench. Ball A rolls down the ramp and hits ball B; a camera above records the motion at 25 frames per second.</p>', check: (c) => (c.find('collisionTable') ? true : 'Add the collision table.'), demo: async (c) => { c.role('table', 'collisionTable', { x: 0, z: 0 }); c.look({ position: [0, 1.55, 0.45], target: [0, 0.93, 0] }); } },
    {
      phase: 'do', title: 'Record collisions and analyse the video',
      text: '<p>Click the table and <b>roll ball A and record video</b>. The positions of both balls in each frame are listed in its card (in cm), and shown as dots on the table. Work out the velocity of A before the collision and of A and B after it (x and y components): velocity = distance between frames ÷ 0.04 s. Do a head-on collision and at least two glancing ones.</p>',
      results: true,
      demo: async (c) => {
        const tb = c.item('table');
        for (const b of [0, 0.35, 0.65]) {
          c.set(tb, 'b', b);
          c.w.B(tb).controls(tb, c.w)[3].items[0].run();
          await until(() => !tb.rt.anim, 6000); await c.wait(300);
          const r = analyseFrames(tb.state.rows);
          c.record({ name: b ? `Glancing (${Math.round(b * 100)}%)` : 'Head-on', u: round(r.u, 0.001), vAx: round(r.vAx, 0.001), vAy: round(r.vAy, 0.001), vBx: round(r.vBx, 0.001), vBy: round(r.vBy, 0.001) });
        }
      },
    },
  ],
  table: {
    rows: 3,
    columns: [
      { key: 'name', label: 'Collision', text: true },
      { key: 'u', label: 'A before (m/s)' }, { key: 'vAx', label: 'A after x' }, { key: 'vAy', label: 'A after y' }, { key: 'vBx', label: 'B after x' }, { key: 'vBy', label: 'B after y' },
      { key: 'p0', label: 'p before (kg m/s)', calc: (r) => BALL_M * r.u, dp: 4 },
      { key: 'px', label: 'p after x', calc: (r) => BALL_M * (r.vAx + r.vBx), dp: 4 },
      { key: 'py', label: 'p after y', calc: (r) => BALL_M * (r.vAy + r.vBy), dp: 4 },
    ],
  },
  analysis: '<p>For equal 33.5 g balls, the x-momentum after ≈ the momentum before, and the y-momenta of the two balls cancel. Compare ½mv² before and after to decide whether the collision was elastic.</p>',
  evaluation: '<ul><li>Rolling friction slows the balls slightly between frames.</li><li>Measuring positions over several frames before and after reduces uncertainty.</li><li>The balls also spin, so some kinetic energy is rotational.</li></ul>',
};

// =================================================== thermistor (Edexcel CP12, OCR PAG4)
export const eThermistor = {
  id: 'e-thermistor', levels: ['A-level'],
  title: 'Calibrating a thermistor in a potential divider',
  summary: 'Use a thermistor in a potential divider as a thermometer, and calibrate it against a thermometer.',
  aim: 'To calibrate a thermistor in a potential divider circuit so it can be used as a thermostat or thermometer.',
  theory: '<p>In a potential divider the output pd is shared in proportion to the resistances: V<sub>out</sub> = V × R<sub>therm</sub> / (R<sub>therm</sub> + R). As the thermistor warms, its resistance falls, so the pd across it falls.</p>',
  variables: { independent: 'The temperature of the water', dependent: 'The pd across the thermistor', control: ['the supply voltage', 'the fixed resistor'] },
  safety: ['Take care with hot water.', 'Keep the electrical connections out of the water.'],
  kit: [{ id: 'beaker' }, { id: 'thermistor' }, { id: 'thermometer' }, { id: 'fixedResistor' }, { id: 'powerSupply' }, { id: 'voltmeter' }],
  view: { position: [0, 1.5, 0.9], target: [0, 0.98, 0.05] },
  task: ['Put a thermistor and a thermometer in a beaker of water.', 'Build a potential divider: supply → fixed resistor → thermistor → supply, with a voltmeter across the thermistor.', 'Record the pd for temperatures from 0 °C to about 80 °C.', 'Plot the calibration curve.'],
  steps: [
    {
      title: 'Put the thermistor and thermometer in the water',
      text: '<p>Put a <b>beaker</b> on the bench. Drag the <b>thermistor</b> onto the beaker (its bead goes into the water) and the <b>thermometer</b> into the beaker.</p>',
      check: (c) => all(() => (c.attachedTo(c.find('thermistor'), 'beaker') ? true : 'Put the thermistor in the beaker.'), () => (c.attachedTo(c.find('thermometer'), 'beaker') ? true : 'Put the thermometer in the beaker.')),
      demo: async (c) => { const b = c.role('beaker', 'beaker', { x: 0, z: -0.15 }); c.attach(c.role('th', 'thermistor', { x: 0.3, z: 0.4 }), b, 'probe'); c.attach(c.role('therm', 'thermometer', { x: -0.3, z: 0.4 }), b, 'thermo'); },
    },
    {
      title: 'Build the potential divider',
      text: '<p>Connect: supply <b>+</b> → <b>fixed resistor</b> (4.7 kΩ) → <b>thermistor</b> → supply <b>−</b>.</p>',
      check: (c) => all(() => (c.series(c.find('fixedResistor'), c.find('thermistor')) ? true : 'The resistor and thermistor go in series.'), () => { const p = c.find('powerSupply'), r = c.find('fixedResistor'), t = c.find('thermistor'); return p && ['a', 'b'].some((x) => c.joined(r, x, p, '+') || c.joined(r, x, p, '-')) && ['a', 'b'].some((x) => c.joined(t, x, p, '+') || c.joined(t, x, p, '-')) ? true : 'Connect both ends to the supply.'; }),
      demo: async (c) => { c.role('psu', 'powerSupply', { x: -0.65, z: 0.25 }); c.role('r', 'fixedResistor', { x: -0.3, z: 0.3, state: { R: 4700 } }); c.wire('psu', '+', 'r', 'a', 'red'); c.wire('r', 'b', 'th', 'a', 'red'); c.wire('th', 'b', 'psu', '-', 'black'); },
    },
    {
      title: 'Connect the voltmeter across the thermistor',
      text: '<p>Connect the <b>voltmeter</b> across the thermistor, set the supply to 5 V and switch on.</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('thermistor')) ? true : 'Put the voltmeter across the thermistor.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.4, z: 0.3 }); c.wire('vm', '+', 'th', 'a', 'yellow'); c.wire('vm', '-', 'th', 'b', 'blue'); c.set('psu', 'V', 5); c.set('psu', 'on', true); },
    },
    {
      phase: 'do', title: 'Record the pd at different temperatures',
      text: '<p>Start with ice and water (0 °C). Record the temperature and the pd, then add hot water a little at a time, stirring, up to about 80 °C.</p>',
      results: true,
      demo: async (c) => {
        const b = c.item('beaker'), th = c.item('therm');
        for (const T of [0, 10, 20, 30, 40, 50, 60, 70, 80]) {
          Object.assign(b.state, { T, ice: 0, water: 150 }); th.state.T = T;
          await c.wait(450);
          c.record({ T, V: c.lcd('vm') });
        }
      },
    },
  ],
  table: { rows: 9, columns: [{ key: 'T', label: 'Temperature (°C)' }, { key: 'V', label: 'pd across thermistor (V)' }] },
  graph: { x: 'T', y: 'V', xLabel: 'θ / °C', yLabel: 'V / V', fit: false, describe: () => 'This is your calibration curve: read the temperature for any pd from it. A thermostat switches at a chosen pd.' },
  analysis: '<p>The pd falls as the temperature rises, because the thermistor\'s resistance falls. The curve is steepest where the thermistor\'s resistance is close to the fixed resistor — choose R to match the temperature range you want to measure.</p>',
  evaluation: '<ul><li>The thermistor and thermometer must be at the same temperature: stir and wait.</li><li>Self-heating of the thermistor: keep the current small.</li></ul>',
};

// ===================================================== latent heat (Edexcel CP13)
export const eLatent = {
  id: 'e-latent-heat', levels: ['A-level'],
  title: 'Specific latent heat of vaporisation of water',
  summary: 'Boil water on a balance with an immersion heater and measure the mass lost.',
  aim: 'To determine the specific latent heat of vaporisation of water.',
  theory: '<p>Once the water is boiling, the energy supplied by the heater, E = VIt, turns water into steam: <b>E = mL</b>. A graph of mass against time has gradient −P/L.</p>',
  variables: { independent: 'Time of heating', dependent: 'The mass of water remaining', control: ['the heater power', 'insulation and lid'] },
  safety: ['Steam scalds: keep hands away from the top of the beaker.', 'Only switch the heater on when it is in the water.'],
  kit: [{ id: 'beaker' }, { id: 'immersionHeater' }, { id: 'balance' }, { id: 'powerSupply' }, { id: 'ammeter' }, { id: 'voltmeter' }, { id: 'stopwatch' }],
  view: { position: [0, 1.45, 0.85], target: [0, 1.0, 0] },
  task: ['Put an insulated beaker of hot water on a balance with an immersion heater in it.', 'Connect the heater with an ammeter in series and a voltmeter across it.', 'Once the water boils, record the mass every minute for at least 5 minutes, with V and I.', 'Plot mass against time and find L.'],
  steps: [
    {
      title: 'Put a beaker of hot water on the balance',
      text: '<p>Put the <b>beaker</b> on the <b>top-pan balance</b>, fill it with hot water, wrap it in foam insulation and add the lid.</p>',
      check: (c) => all(() => (c.attachedTo(c.find('beaker'), 'balance') ? true : 'Put the beaker on the balance.'), () => (c.find('beaker').state.T > 50 ? true : 'Fill it with hot water.')),
      demo: async (c) => { const bal = c.role('bal', 'balance', { x: 0, z: 0 }); const b = c.role('beaker', 'beaker', { x: 0.3, z: 0.4 }); c.attach(b, bal, 'pan'); Object.assign(b.state, { T: 80, water: 150, ice: 0, ins: 'foam', lid: true }); c.w.B(b).apply(b, c.w); },
    },
    {
      title: 'Put the heater in and connect it',
      text: '<p>Drag the <b>immersion heater</b> into the beaker. Connect it to the supply with an <b>ammeter</b> in series and a <b>voltmeter</b> across it.</p>',
      check: (c) => all(() => (c.attachedTo(c.find('immersionHeater'), 'beaker') ? true : 'Put the heater in the beaker.'), () => (c.series(c.find('ammeter'), c.find('immersionHeater')) ? true : 'Ammeter in series with the heater.'), () => (c.across(c.find('voltmeter'), c.find('immersionHeater')) ? true : 'Voltmeter across the heater.')),
      demo: async (c) => {
        c.attach(c.role('heater', 'immersionHeater', { x: 0.4, z: 0.45 }), 'beaker', 'heater');
        c.role('psu', 'powerSupply', { x: -0.7, z: 0.25 }); c.role('am', 'ammeter', { x: -0.35, z: 0.3 }); c.role('vm', 'voltmeter', { x: 0.4, z: 0.3 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'heater', '+', 'red'); c.wire('heater', '-', 'psu', '-', 'black');
        c.wire('vm', '+', 'heater', '+', 'yellow'); c.wire('vm', '-', 'heater', '-', 'blue');
      },
    },
    {
      phase: 'do', title: 'Bring it to the boil',
      text: '<p>Set the supply to 12 V and switch on. Wait until the water is boiling steadily (use 60× time).</p>',
      check: (c) => (c.find('beaker')?.state.T >= 99.9 ? true : 'Wait for the water to boil.'),
      demo: async (c) => { c.set('psu', 'V', 12); c.set('psu', 'on', true); const old = c.w.timeScale; c.w.timeScale = 60; await until(() => c.item('beaker').state.T >= 99.9, 20000); c.w.timeScale = old; },
    },
    {
      phase: 'do', title: 'Record the mass every minute',
      text: '<p>Start the stopwatch. Record the balance reading, V and I every 60 s for at least 5 minutes.</p>',
      results: true,
      demo: async (c) => {
        const sw = c.role('watch', 'stopwatch', { x: 0.55, z: 0.45 }); sw.state.t = 0; sw.state.running = true;
        const old = c.w.timeScale; c.w.timeScale = 60;
        for (let k = 0; k <= 6; k++) { await until(() => sw.state.t >= k * 60, 20000); c.record({ t: k * 60, m: parseFloat(c.lcd('bal')), V: c.lcd('vm'), I: c.lcd('am') }); }
        c.w.timeScale = old; sw.state.running = false; c.set('psu', 'on', false);
      },
    },
  ],
  table: { rows: 7, columns: [{ key: 't', label: 'Time (s)' }, { key: 'm', label: 'Balance reading (g)' }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' }] },
  graph: {
    x: 't', y: 'm', xLabel: 't / s', yLabel: 'mass / g', fromOrigin: false,
    describe: (fit, c) => {
      if (!fit) return nofit;
      const rows = c.rows.filter((r) => Number.isFinite(r.V) && Number.isFinite(r.I));
      const P = rows.length ? rows.reduce((a, r) => a + r.V * r.I, 0) / rows.length : NaN;
      return `Gradient = ${fit.gradient.toFixed(4)} g/s${Number.isFinite(P) ? ` · P = VI ≈ ${P.toFixed(1)} W · <b>L = P / |gradient| ≈ ${((P / Math.abs(fit.gradient / 1000)) / 1e6).toFixed(2)} × 10⁶ J/kg</b>` : ''}`;
    },
  },
  analysis: '<p><b>L = P ÷ (mass lost per second)</b>. The accepted value is 2.26 × 10⁶ J/kg. Some of the heater\'s energy is lost to the surroundings instead of boiling water, so your value will be too high, perhaps by a quarter.</p>',
  evaluation: '<ul><li>Energy losses make L too large; a second run at a different power lets you eliminate them (the loss is the same at 100 °C).</li><li>Start timing only once the water is boiling steadily.</li></ul>',
};

// ================================================ gamma absorption (Edexcel CP15, OCR PAG7)
export const eAbsorption = {
  id: 'e-gamma-absorption', levels: ['A-level'],
  title: 'Absorption of gamma radiation by lead',
  summary: 'Put increasing thicknesses of lead between a gamma source and a GM tube.',
  aim: 'To investigate how the count rate of gamma radiation depends on the thickness of lead it passes through, and find the half-thickness of lead.',
  theory: '<p>Gamma radiation is absorbed exponentially: <b>C = C₀ e<sup>−μx</sup></b>. A graph of ln C against x is a straight line with gradient −μ. The half-thickness is x<sub>½</sub> = ln 2 / μ.</p>',
  variables: { independent: 'The thickness x of lead', dependent: 'The corrected count rate C', control: ['the source-to-tube distance', 'counting time'] },
  safety: ['Handle the source only with tongs and keep it pointed away from people.', 'Return it to the lead pot as soon as you have finished.', 'Wash your hands after handling lead.'],
  kit: [{ id: 'gmTube' }, { id: 'counter' }, { id: 'gammaSource' }, { id: 'absorber' }, { id: 'leadPot' }],
  view: { position: [0.15, 1.4, 0.75], target: [0.15, 0.97, 0] },
  task: ['Measure the background count rate.', 'Fix the source about 10 cm from the GM tube with the absorber holder between them.', 'Count for 60 s with 0, 5, 10 … 25 mm of lead.', 'Plot ln(corrected count rate) against thickness.'],
  steps: [
    { title: 'Connect the GM tube to the counter', text: '<p>Set up the <b>GM tube</b> and connect it to the <b>counter</b>.</p>', check: (c) => (c.joined(c.find('gmTube'), 'sig', c.find('counter'), 'sig') ? true : 'Connect the GM tube to the counter.'), demo: async (c) => { c.role('gm', 'gmTube', { x: 0.35, z: 0 }); c.role('ct', 'counter', { x: 0.6, z: 0.35 }); c.wire('gm', 'sig', 'ct', 'sig', 'yellow'); } },
    { phase: 'do', title: 'Measure the background count', text: '<p>With the source in its lead pot, count for 60 s. Record this in the background column of the first row.</p>', demo: async (c) => { c.role('pot', 'leadPot', { x: -1.4, z: 0.4 }); const ct = c.item('ct'); Object.assign(ct.state, { counts: 0, t: 0, running: true }); const old = c.w.timeScale; c.w.timeScale = 60; await until(() => ct.state.t >= 60, 15000); ct.state.running = false; c.w.timeScale = old; c.memo.bg = Math.round((ct.state.counts * 60) / ct.state.t); } },
    {
      title: 'Place the source and the absorber holder',
      text: '<p>Using tongs, put the <b>gamma source</b> about 10 cm from the GM tube, facing it. Put the <b>absorber holder</b> in line between them.</p>',
      check: (c) => (c.find('gammaSource') && c.find('absorber') ? true : 'Add the source and the absorber holder.'),
      demo: async (c) => { c.role('src', 'gammaSource', { x: 0.35 - 0.057 - 0.016 - 0.1, z: 0, yaw: PI }); c.role('abs', 'absorber', { x: 0.24, z: 0, state: { mat: 'lead', mm: 0 } }); },
    },
    {
      phase: 'do', title: 'Count with different thicknesses of lead',
      text: '<p>Count for 60 s with no lead, then 5, 10, 15, 20 and 25 mm of lead. (Use 60× time.)</p>',
      results: true,
      demo: async (c) => {
        const ct = c.item('ct'), ab = c.item('abs');
        const old = c.w.timeScale; c.w.timeScale = 60;
        for (const mm of [0, 5, 10, 15, 20, 25]) {
          c.set(ab, 'mm', mm);
          Object.assign(ct.state, { counts: 0, t: 0, running: true });
          await until(() => ct.state.t >= 60, 15000); ct.state.running = false;
          c.record({ x: mm, n: Math.round((ct.state.counts * 60) / ct.state.t), bg: mm === 0 ? c.memo.bg ?? 27 : '' });
        }
        c.w.timeScale = old;
      },
    },
  ],
  table: {
    rows: 6,
    columns: [
      { key: 'x', label: 'Lead thickness (mm)' }, { key: 'n', label: 'Counts in 60 s' }, { key: 'bg', label: 'Background in 60 s (row 1)' },
      { key: 'C', label: 'Corrected rate (s⁻¹)', calc: (r, rows) => r.n / 60 - (Number.isFinite(rows[0]?.bg) ? rows[0].bg / 60 : 0), dp: 2 },
      { key: 'lnC', label: 'ln C', calc: (r, rows) => Math.log(r.n / 60 - (Number.isFinite(rows[0]?.bg) ? rows[0].bg / 60 : 0)), dp: 3 },
    ],
  },
  graph: { x: 'x', y: 'lnC', xLabel: 'x / mm', yLabel: 'ln C', fromOrigin: false, describe: (fit) => (fit ? `Gradient = −μ = ${fit.gradient.toFixed(4)} mm⁻¹ · <b>half-thickness = ln 2 / μ ≈ ${(Math.log(2) / -fit.gradient).toFixed(1)} mm</b> of lead` : nofit) },
  analysis: '<p>The straight ln C–x line shows exponential absorption. For cobalt-60 gamma rays the half-thickness of lead is about 1 cm.</p>',
  evaluation: '<ul><li>Decay is random: the uncertainty in N counts is about √N, so count for longer when the rate is low.</li><li>Keep the geometry exactly the same while changing the lead.</li></ul>',
};

// ====================================================== unknown mass (Edexcel CP16)
export const eUnknownMass = {
  id: 'e-unknown-mass', levels: ['A-level'],
  title: 'Finding an unknown mass from oscillations',
  summary: 'Calibrate a spring with known masses, then find an unknown mass from its frequency of oscillation.',
  aim: 'To determine the value of an unknown mass using the resonant (natural) frequencies of oscillation of known masses on a spring.',
  theory: '<p>A mass on a spring oscillates at its natural frequency f = (1/2π)√(k/m) — the frequency at which it would resonate if driven. So T² = (4π²/k) m: plot T² against m for known masses, then read off the unknown mass from its period.</p>',
  variables: { independent: 'The mass on the spring', dependent: 'The period (or frequency) of oscillation', control: ['the same spring', 'small amplitude'] },
  safety: ['Clamp the stand to the bench.', 'Keep feet clear of the masses.'],
  kit: [{ id: 'clampStand' }, { id: 'spring' }, { id: 'massHanger' }, { id: 'slottedMasses' }, { id: 'unknownMass' }, { id: 'stopwatch' }],
  view: { position: [0.55, 1.5, 1.2], target: [0.0, 1.25, 0] },
  task: ['Time 10 oscillations for known masses from 100 g to 600 g.', 'Time 10 oscillations for the unknown mass X.', 'Plot T² against m and use it to find X.'],
  steps: [
    { title: 'Hang the spring from a clamp', text: '<p>Set up a <b>clamp stand</b> and drag the <b>spring</b> onto the clamp.</p>', check: (c) => (c.attachedTo(c.find('spring'), 'clampStand') ? true : 'Drag the spring onto the clamp.'), demo: async (c) => { const st = c.role('stand', 'clampStand', { x: -0.2, z: 0, state: { h: 0.65 } }); c.attach(c.role('spring', 'spring', { x: 0.25, z: 0.4 }), st, 'clamp'); } },
    { title: 'Hang the mass hanger on the spring', text: '<p>Hang the <b>mass hanger</b> on the spring, with slotted masses nearby.</p>', check: (c) => (c.attachedTo(c.find('massHanger'), 'spring') ? true : 'Hang the mass hanger on the spring.'), demo: async (c) => { c.role('masses', 'slottedMasses', { x: 0.35, z: 0.45 }); c.attach(c.role('hanger', 'massHanger', { x: 0.5, z: 0.45 }), 'spring', 'hook'); } },
    {
      phase: 'do', title: 'Time oscillations for known masses',
      text: '<p>For each mass from 100 g to 600 g, pull the mass down a little, let go, and time 10 oscillations.</p>',
      results: true,
      demo: async (c) => {
        const sp = c.item('spring'), h = c.item('hanger');
        for (let n = 0; n <= 5; n++) { h.state.masses = n; c.w.B(h).apply(h, c.w); sp.state.x += 0.015; await c.wait(500); const m = 0.1 + 0.1 * n; c.record({ m: m * 1000, t10: round(20 * PI * Math.sqrt(m / sp.state.k) + gauss() * 0.04, 0.01) }); }
      },
    },
    {
      title: 'Replace the hanger with the unknown mass',
      text: '<p>Take the hanger off and hang the <b>unknown mass X</b> on the spring.</p>',
      check: (c) => (c.attachedTo(c.find('unknownMass'), 'spring') ? true : 'Hang the unknown mass on the spring.'),
      demo: async (c) => { const h = c.item('hanger'); c.w.detach(h); const x = c.role('X', 'unknownMass', { x: 0.55, z: 0.3 }); c.attach(x, 'spring', 'hook'); },
    },
    {
      phase: 'do', title: 'Time the unknown mass',
      text: '<p>Time 10 oscillations of X. Record it in a new row and leave the mass blank — the graph will tell you X.</p>',
      results: true,
      demo: async (c) => { const sp = c.item('spring'); sp.state.x += 0.015; await c.wait(600); c.record({ m: '', t10: round(20 * PI * Math.sqrt(0.34 / sp.state.k) + gauss() * 0.04, 0.01) }); },
    },
  ],
  table: {
    rows: 7,
    columns: [
      { key: 'm', label: 'Mass (g) (blank for X)' }, { key: 't10', label: 'Time for 10 (s)' },
      { key: 'T2', label: 'T² (s²)', calc: (r) => (r.t10 / 10) ** 2, dp: 4 },
    ],
  },
  graph: {
    x: 'm', y: 'T2', xLabel: 'm / g', yLabel: 'T² / s²',
    describe: (fit, c) => {
      if (!fit) return nofit;
      const x = c.rows.find((r) => !Number.isFinite(r.m) && Number.isFinite(r.T2));
      return `Gradient = ${fit.gradient.toExponential(3)} s²/g${x ? ` · for X, T² = ${x.T2.toFixed(3)} s², so <b>X ≈ ${((x.T2 - fit.intercept) / fit.gradient).toFixed(0)} g</b>` : ' · add a row for X with the mass left blank'}`;
    },
  },
  analysis: '<p>Use the straight-line graph of T² against m to read off the mass that has the same period as X. Astronauts are \'weighed\' this way in orbit, where ordinary scales read zero: they\'re strapped to a device on a spring, and the period of its oscillation gives their mass.</p>',
  evaluation: '<ul><li>Timing 10 oscillations reduces the effect of reaction time.</li><li>The spring\'s own mass adds a constant to the effective mass — the graph method removes its effect.</li></ul>',
};

// ============================================================ Planck (OCR PAG6)
const LED_NM = { red: 633, amber: 590, yellow: 580, green: 525, blue: 470 };
export const oPlanck = {
  id: 'o-planck', levels: ['A-level'],
  title: 'Planck constant using LEDs',
  summary: 'Find the voltage at which LEDs of different colours just light, and use it to find h.',
  aim: 'To determine the Planck constant from the threshold pd of LEDs of different wavelengths.',
  theory: '<p>An LED emits a photon when an electron loses energy eV crossing the junction, so at the threshold <b>eV = hc/λ</b>. A graph of V against 1/λ has gradient hc/e, so <b>h = gradient × e / c</b>.</p>',
  variables: { independent: 'The wavelength of the LED', dependent: 'The threshold pd', control: ['the same judgement of "just lit"', 'temperature'] },
  safety: ['Never connect an LED without a protective resistor.'],
  kit: [{ id: 'powerSupply' }, { id: 'fixedResistor' }, { id: 'led' }, { id: 'voltmeter' }],
  view: { position: [0, 1.4, 0.8], target: [0, 0.97, 0.05] },
  task: ['Connect an LED in series with a protective resistor across a variable supply, with a voltmeter across the LED.', 'For each colour, increase the pd until the LED just lights and record it.', 'Plot V against 1/λ and find h.'],
  steps: [
    {
      title: 'Connect the LED with a protective resistor',
      text: '<p>Connect: supply <b>+</b> → <b>resistor</b> (470 Ω) → LED <b>anode</b> (left) → LED cathode → supply <b>−</b>.</p>',
      check: (c) => all(() => (c.series(c.find('fixedResistor'), c.find('led')) ? true : 'The resistor and LED go in series.'), () => { const p = c.find('powerSupply'), l = c.find('led'), r = c.find('fixedResistor'); return p && ['a', 'b'].some((x) => c.joined(r, x, p, '+')) && c.joined(l, 'b', p, '-') ? true : 'Resistor to supply +, LED cathode to supply −.'; }),
      demo: async (c) => { c.role('psu', 'powerSupply', { x: -0.55, z: 0.2 }); c.role('r', 'fixedResistor', { x: -0.15, z: 0.25, state: { R: 470 } }); c.role('led', 'led', { x: 0.2, z: 0.1 }); c.wire('psu', '+', 'r', 'a', 'red'); c.wire('r', 'b', 'led', 'a', 'red'); c.wire('led', 'b', 'psu', '-', 'black'); },
    },
    {
      title: 'Connect the voltmeter across the LED',
      text: '<p>Connect the <b>voltmeter</b> across the LED.</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('led')) ? true : 'Put the voltmeter across the LED.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.45, z: 0.25 }); c.wire('vm', '+', 'led', 'a', 'yellow'); c.wire('vm', '-', 'led', 'b', 'blue'); },
    },
    {
      phase: 'do', title: 'Find the threshold pd for each colour',
      text: '<p>Switch on at 0 V. Increase the supply slowly until the LED <b>just</b> starts to glow (look closely, in a dim room) and record the voltmeter reading. Repeat for each colour.</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'on', true); const led = c.item('led');
        c.look({ position: [0.25, 1.1, 0.35], target: [0.2, 0.97, 0.1] });
        for (const col of Object.keys(LED_NM)) {
          c.set(led, 'colour', col);
          let th = null;
          for (let v = 1.0; v <= 6; v += 0.05) { c.set('psu', 'V', +v.toFixed(2)); await c.wait(40); if ((led.rt.glow || 0) > 0.002) { await c.wait(80); th = c.lcd('vm'); break; } }
          c.record({ colour: col, nm: LED_NM[col], V: th });
          c.set('psu', 'V', 0); await c.wait(100);
        }
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'colour', label: 'Colour', text: true }, { key: 'nm', label: 'λ (nm)' }, { key: 'V', label: 'Threshold pd (V)' },
      { key: 'inv', label: '1/λ (10⁶ m⁻¹)', calc: (r) => 1000 / r.nm, dp: 3 },
    ],
  },
  graph: { x: 'inv', y: 'V', xLabel: '1/λ / 10⁶ m⁻¹', yLabel: 'V / V', fromOrigin: false, describe: (fit) => (fit ? `Gradient = ${(fit.gradient * 1e-6).toExponential(3)} V m = hc/e · <b>h ≈ ${((fit.gradient * 1e-6 * 1.602e-19) / 3.0e8).toExponential(2)} J s</b> (accepted 6.63 × 10⁻³⁴)` : nofit) },
  analysis: '<p><b>h = gradient × e / c</b>. Judging the moment the LED "just lights" is subjective — use a tube to shield it from room light, and the same judgement each time.</p>',
  evaluation: '<ul><li>LEDs emit a range of wavelengths, not a single λ.</li><li>The threshold also depends on the LED\'s internal resistance and temperature, giving a non-zero intercept.</li></ul>',
};

// ==================================================== pressure law (OCR PAG8)
export const oPressure = {
  id: 'o-pressure-law', levels: ['A-level'],
  title: 'Gas pressure and temperature (absolute zero)',
  summary: 'Heat a fixed volume of air and extrapolate pressure to zero to estimate absolute zero.',
  aim: 'To investigate how the pressure of a fixed mass of gas at constant volume depends on temperature, and estimate absolute zero.',
  theory: '<p>At constant volume, <b>p / T = constant</b> (T in kelvin). Extrapolating the straight line of p against θ (°C) back to p = 0 gives absolute zero.</p>',
  variables: { independent: 'The temperature of the water bath', dependent: 'The pressure of the air', control: ['the volume and mass of air'] },
  safety: ['Take care with hot water.'],
  kit: [{ id: 'pressureLaw' }],
  view: { position: [0.25, 1.35, 0.55], target: [0, 1.1, 0] },
  task: ['Read the pressure and temperature with the water cold.', 'Warm the water in steps to about 90 °C, stirring and waiting each time.', 'Plot p against θ and extrapolate to p = 0.'],
  steps: [
    { title: 'Set up the apparatus', text: '<p>Put the <b>pressure law apparatus</b> on the bench: a flask of air in a water bath, connected to a pressure gauge.</p>', check: (c) => (c.find('pressureLaw') ? true : 'Add the pressure law apparatus.'), demo: async (c) => { c.role('app', 'pressureLaw', { x: 0, z: 0 }); } },
    { phase: 'do', title: 'Start with cold water', text: '<p>Add ice, stir and wait, then read the gauge and the thermometer.</p>', demo: async (c) => { c.set('app', 'water', 2); c.set('app', 'gas', 2); c.look({ position: [0.1, 1.3, 0.4], target: [0, 1.22, 0] }); } },
    {
      phase: 'do', title: 'Warm the water in steps',
      text: '<p>Add hot water to raise the temperature by about 10 °C at a time. Stir and wait for the gauge to settle before each reading.</p>',
      results: true,
      demo: async (c) => { const app = c.item('app'); for (const T of [2, 14, 27, 40, 53, 66, 79, 91]) { app.state.water = T; app.state.gas = T; await c.wait(450); c.record({ T: round(T + gauss() * 0.4, 1), p: round(101.3 * (T + 273.15) / 293.15 + gauss() * 0.3, 0.5) }); } },
    },
  ],
  table: { rows: 8, columns: [{ key: 'T', label: 'Temperature θ (°C)' }, { key: 'p', label: 'Pressure p (kPa)' }] },
  graph: { x: 'T', y: 'p', xLabel: 'θ / °C', yLabel: 'p / kPa', extrapolate: true, describe: (fit) => (fit ? `The line reaches p = 0 at <b>θ ≈ ${(-fit.intercept / fit.gradient).toFixed(0)} °C</b> (absolute zero is −273 °C)` : nofit) },
  analysis: '<p>p increases linearly with θ. Extrapolating to zero pressure gives absolute zero, about −273 °C — the temperature at which the particles would have no kinetic energy.</p>',
  evaluation: '<ul><li>The air in the tube to the gauge is not all in the water bath, so it is not all at the measured temperature.</li><li>A long extrapolation magnifies errors in the gradient.</li></ul>',
};

// ============================================ series and parallel (Edexcel 10.17, OCR P7)
const lampsSeries = (c) => { const [a, b] = c.all('filamentLamp'); return a && b && c.series(a, b); };
const lampsParallel = (c) => { const [a, b] = c.all('filamentLamp'); return a && b && c.across(a, b, ['a', 'b'], ['a', 'b']); };
export const gSeriesParallel = {
  id: 'g-series-parallel', levels: ['GCSE'],
  title: 'Series and parallel circuits',
  summary: 'Compare currents, voltages and brightness for two lamps in series and in parallel.',
  aim: 'To investigate how current and potential difference are shared between two lamps connected in series and in parallel.',
  theory: '<p><b>Series:</b> the same current flows through each lamp and the supply pd is shared between them. <b>Parallel:</b> each lamp gets the full supply pd and the currents add up.</p>',
  variables: { independent: 'How the lamps are connected', dependent: 'Current, pd and brightness', control: ['the supply pd', 'identical lamps'] },
  safety: ['Lamps get hot.', 'Switch off before changing the circuit.'],
  kit: [{ id: 'powerSupply' }, { id: 'filamentLamp', qty: 2 }, { id: 'ammeter' }, { id: 'voltmeter' }],
  view: { position: [0, 1.6, 1.05], target: [0, 0.96, 0.05] },
  task: ['Connect two lamps in series with an ammeter. Measure the current and the pd across each lamp.', 'Reconnect them in parallel. Measure the total current and the pd across each lamp.', 'Compare the brightness.'],
  steps: [
    {
      title: 'Connect two lamps in series',
      text: '<p>Connect: supply <b>+</b> → <b>ammeter</b> → lamp 1 → lamp 2 → supply <b>−</b>.</p>',
      check: (c) => {
        const lamps = c.all('filamentLamp'), am = c.find('ammeter');
        if (lamps.length < 2 || !am) return 'You need two lamps and an ammeter.';
        if (!lampsSeries(c)) return 'Connect the lamps one after the other.';
        return lamps.some((l) => c.series(am, l)) ? true : 'Put the ammeter in the same loop.';
      },
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.6, z: 0.2 }); c.role('am', 'ammeter', { x: -0.25, z: 0.3 });
        c.role('l1', 'filamentLamp', { x: 0.05, z: 0 }); c.role('l2', 'filamentLamp', { x: 0.3, z: 0 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'l1', 'a', 'red'); c.wire('l1', 'b', 'l2', 'a', 'blue'); c.wire('l2', 'b', 'psu', '-', 'black');
      },
    },
    {
      phase: 'do', title: 'Measure the current and the pd across each lamp',
      text: '<p>Set the supply to 6 V and switch on. Read the current, then use the <b>voltmeter</b> across each lamp in turn.</p>',
      results: true,
      demo: async (c) => {
        c.role('vm', 'voltmeter', { x: 0.5, z: 0.3 }); c.set('psu', 'V', 6); c.set('psu', 'on', true);
        c.wire('vm', '+', 'l1', 'a', 'yellow'); c.wire('vm', '-', 'l1', 'b', 'yellow'); await c.wait(400); const v1 = c.lcd('vm');
        for (const l of [...c.w.leads]) if (l.a.uid === c.item('vm').uid || l.b.uid === c.item('vm').uid) c.w.removeLead(l);
        c.wire('vm', '+', 'l2', 'a', 'yellow'); c.wire('vm', '-', 'l2', 'b', 'yellow'); await c.wait(400);
        c.record({ arr: 'Series', V: 6, I: c.lcd('am'), V1: v1, V2: c.lcd('vm') });
      },
    },
    {
      title: 'Reconnect the lamps in parallel',
      text: '<p>Switch off and rebuild: the ammeter in the main circuit, and the two lamps side by side, each connected across the supply.</p>',
      check: (c) => (lampsParallel(c) ? true : 'Connect each lamp across the same two points.'),
      demo: async (c) => {
        c.set('psu', 'on', false);
        for (const l of [...c.w.leads]) c.w.removeLead(l);
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'l1', 'a', 'red'); c.wire('l1', 'a', 'l2', 'a', 'red');
        c.wire('l1', 'b', 'psu', '-', 'black'); c.wire('l2', 'b', 'l1', 'b', 'black');
      },
    },
    {
      phase: 'do', title: 'Measure again',
      text: '<p>Switch on. Record the total current and the pd across each lamp. Which arrangement is brighter?</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'on', true);
        c.wire('vm', '+', 'l1', 'a', 'yellow'); c.wire('vm', '-', 'l1', 'b', 'yellow'); await c.wait(400);
        const v = c.lcd('vm');
        c.record({ arr: 'Parallel', V: 6, I: c.lcd('am'), V1: v, V2: v });
      },
    },
  ],
  table: { rows: 2, columns: [{ key: 'arr', label: 'Arrangement', text: true }, { key: 'V', label: 'Supply (V)' }, { key: 'I', label: 'Current (A)' }, { key: 'V1', label: 'pd lamp 1 (V)' }, { key: 'V2', label: 'pd lamp 2 (V)' }] },
  analysis: '<p>In series the two pds add up to the supply pd and the lamps are dim. In parallel each lamp has the full supply pd, so they are brighter, and the total current is larger (the currents in the branches add up).</p>',
  evaluation: '<ul><li>Filament lamps are not ohmic, so the series current is more than half the single-lamp current.</li><li>Switch off between readings so the lamps do not overheat.</li></ul>',
};

// ============================================= waves in a solid (Edexcel 4.17)
export const gWavesSolid = {
  id: 'g-waves-solid', levels: ['GCSE'],
  title: 'Waves in a solid',
  summary: 'Strike a metal rod and measure the frequency of the sound to find the speed of waves in steel.',
  aim: 'To investigate the suitability of equipment to measure the speed, frequency and wavelength of a wave in a solid (and compare with waves in a fluid using the ripple tank).',
  theory: '<p>When a rod clamped at its centre is struck on the end, it vibrates with a wavelength equal to <b>twice its length</b>. Measuring the frequency of the sound gives the wave speed: <b>v = f λ</b>.</p>',
  variables: { independent: 'The material and length of the rod', dependent: 'The frequency of the note', control: ['clamping at the centre'] },
  safety: ['The rod rings loudly — don\'t strike it near anyone\'s ear.'],
  kit: [{ id: 'clampStand' }, { id: 'metalRod' }, { id: 'hammer' }, { id: 'microphone' }, { id: 'oscilloscope' }, { id: 'metreRule' }],
  view: { position: [0.3, 1.5, 1.2], target: [0.1, 1.2, 0] },
  task: ['Clamp the rod at its centre and measure its length.', 'Strike the end and record the sound with a microphone and oscilloscope.', 'Find the frequency from the period on the screen, then v = f × 2L.'],
  steps: [
    { title: 'Clamp the rod at its centre', text: '<p>Set up a <b>clamp stand</b> and drag the <b>metal rod</b> onto the clamp — it is held at its centre.</p>', check: (c) => (c.attachedTo(c.find('metalRod'), 'clampStand') ? true : 'Clamp the rod.'), demo: async (c) => { const st = c.role('stand', 'clampStand', { x: -0.1, z: -0.2, state: { h: 0.4 } }); c.attach(c.role('rod', 'metalRod', { x: 0.4, z: 0.45 }), st, 'clamp'); c.role('hammer', 'hammer', { x: 0.5, z: 0.5 }); } },
    {
      title: 'Put the microphone near one end',
      text: '<p>Put the <b>microphone</b> close to one end of the rod and connect it to the <b>oscilloscope</b>.</p>',
      check: (c) => { const o = c.find('oscilloscope'), m = c.find('microphone'); return o && m && (c.across(o, m, ['Y+', 'Y-'], ['+', '-']) || c.across(o, m, ['Y2+', 'Y2-'], ['+', '-'])) ? true : 'Connect the microphone to the oscilloscope.'; },
      demo: async (c) => {
        const rod = c.item('rod'); const end = rod.obj.localToWorld(V(0.5, 0, 0));
        c.role('mic', 'microphone', { x: end.x, z: end.z + 0.08, yaw: -PI / 2 }); c.role('osc', 'oscilloscope', { x: 0.55, z: 0.3 });
        c.wire('mic', '+', 'osc', 'Y+', 'yellow'); c.wire('mic', '-', 'osc', 'Y-', 'black');
      },
    },
    {
      phase: 'do', title: 'Strike the rod and measure the frequency',
      text: '<p>Strike the end of the rod with the hammer. Set the time-base so you can see a few cycles (try 0.1 ms/div), count divisions for one period, and calculate f = 1/T. Measure the rod length L with a metre rule.</p>',
      results: true,
      demo: async (c) => { c.set('osc', 'tb', 0.1); c.set('osc', 'vd', 0.2); c.item('rod').rt.ring = 1; c.look({ position: [0.55, 1.22, 0.75], target: [0.55, 1.0, 0.3] }); await c.wait(800); c.record({ L: 1.0, f: round(2550 + gauss() * 15, 10) }); },
    },
  ],
  table: { max: 1, rows: 3, columns: [{ key: 'L', label: 'Rod length L (m)' }, { key: 'f', label: 'Frequency (Hz)' }, { key: 'lam', label: 'λ = 2L (m)', calc: (r) => 2 * r.L, dp: 2 }, { key: 'v', label: 'v = fλ (m/s)', calc: (r) => 2 * r.L * r.f, dp: 0 }] },
  analysis: '<p>Sound travels at about 5000 m/s in steel — over 10 times faster than in air (340 m/s) and much faster than ripples on water (about 0.2 m/s, from the ripple tank practical). An oscilloscope (or a frequency app) is suitable for measuring the high frequency; a stopwatch could not.</p>',
  evaluation: '<ul><li>Measure the period across several cycles on the screen.</li><li>The note dies away quickly, so read the screen promptly (or freeze it).</li></ul>',
};

// ============================================= properties of water (Edexcel 14.11)
export const gWaterIce = {
  id: 'g-water-ice', levels: ['GCSE'],
  title: 'Properties of water: melting ice and specific heat capacity',
  summary: 'Heat crushed ice and record a temperature–time graph through melting, then find the SHC of water.',
  aim: 'To obtain a temperature–time graph for melting ice, and to determine the specific heat capacity of water.',
  theory: '<p>While ice melts, the temperature stays at 0 °C: the energy breaks bonds instead of raising the temperature (latent heat). Once it has all melted, the water warms steadily: <b>E = m c Δθ</b>, so the gradient of temperature against time is P / (mc).</p>',
  variables: { independent: 'Time of heating', dependent: 'Temperature', control: ['the heater power', 'the mass of ice/water'] },
  safety: ['The heater and water get hot.', 'Only switch the heater on when it is in the ice or water.'],
  kit: [{ id: 'beaker' }, { id: 'immersionHeater' }, { id: 'thermometer' }, { id: 'powerSupply' }, { id: 'ammeter' }, { id: 'voltmeter' }, { id: 'stopwatch' }],
  view: { position: [0, 1.45, 0.85], target: [0, 1.0, 0] },
  task: ['Fill a beaker with 150 g of crushed ice and put a heater and thermometer in it.', 'Heat it, recording the temperature every minute (with V and I) until it reaches about 60 °C.', 'Plot temperature against time; find c of water from the gradient of the straight part.'],
  steps: [
    {
      title: 'Fill a beaker with crushed ice',
      text: '<p>Put a <b>beaker</b> on the bench and fill it with <b>crushed ice</b> (150 g). Put in the <b>immersion heater</b> and the <b>thermometer</b>, and wrap it in insulation.</p>',
      check: (c) => all(() => (c.attachedTo(c.find('immersionHeater'), 'beaker') ? true : 'Put the heater in the beaker.'), () => (c.attachedTo(c.find('thermometer'), 'beaker') ? true : 'Put the thermometer in the beaker.'), () => (c.find('beaker').state.ice > 0 || c.rows.length > 1 ? true : 'Fill it with crushed ice.')),
      demo: async (c) => {
        const b = c.role('beaker', 'beaker', { x: 0, z: -0.1 }); Object.assign(b.state, { T: -10, ice: 150, water: 0, ins: 'foam', lid: true }); c.w.B(b).apply(b, c.w);
        c.attach(c.role('heater', 'immersionHeater', { x: 0.3, z: 0.4 }), b, 'heater'); c.attach(c.role('therm', 'thermometer', { x: -0.3, z: 0.4 }), b, 'thermo');
      },
    },
    {
      title: 'Connect the heater',
      text: '<p>Connect the heater to the supply with an <b>ammeter</b> in series and a <b>voltmeter</b> across it.</p>',
      check: (c) => all(() => (c.series(c.find('ammeter'), c.find('immersionHeater')) ? true : 'Ammeter in series with the heater.'), () => (c.across(c.find('voltmeter'), c.find('immersionHeater')) ? true : 'Voltmeter across the heater.')),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.7, z: 0.25 }); c.role('am', 'ammeter', { x: -0.35, z: 0.3 }); c.role('vm', 'voltmeter', { x: 0.4, z: 0.3 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'heater', '+', 'red'); c.wire('heater', '-', 'psu', '-', 'black');
        c.wire('vm', '+', 'heater', '+', 'yellow'); c.wire('vm', '-', 'heater', '-', 'blue');
      },
    },
    {
      phase: 'do', title: 'Heat it and record the temperature every minute',
      text: '<p>Set the supply to 12 V, switch on and start the stopwatch. Record the temperature, V and I every minute until the water reaches about 60 °C. (Use 60× time.)</p>',
      results: true,
      demo: async (c) => {
        c.set('psu', 'V', 12); c.set('psu', 'on', true);
        const sw = c.role('watch', 'stopwatch', { x: 0.55, z: 0.45 }); sw.state.t = 0; sw.state.running = true;
        const old = c.w.timeScale; c.w.timeScale = 120;
        const b = c.item('beaker');
        for (let k = 0; k <= 30; k += 2) { await until(() => sw.state.t >= k * 60, 20000); c.record({ t: k * 60, T: round(b.state.T + gauss() * 0.2, 0.5), V: c.lcd('vm'), I: c.lcd('am') }); if (b.state.T > 60) break; }
        c.w.timeScale = old; sw.state.running = false; c.set('psu', 'on', false);
      },
    },
  ],
  table: { rows: 16, columns: [{ key: 't', label: 'Time (s)' }, { key: 'T', label: 'Temperature (°C)' }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' }] },
  graph: { x: 't', y: 'T', xLabel: 't / s', yLabel: 'θ / °C', fit: false, fromOrigin: false, describe: () => 'Look for the flat section at 0 °C while the ice melts. For c of water, use the gradient of the straight rising part: c = P / (m × gradient), with P = VI and m = 0.150 kg.' },
  analysis: '<p>The temperature rises to 0 °C, stays there while the ice melts, then rises steadily. From the steady part: <b>c = VI / (m × gradient)</b> (about 4200 J/kg °C).</p>',
  evaluation: '<ul><li>Stir so the temperature is the same throughout.</li><li>Energy gained from or lost to the room changes the gradient — insulation reduces this.</li></ul>',
};

// ================================================== reflection (OCR P8)
export const gReflection = {
  ...gRefraction,
  id: 'g-reflection', levels: ['GCSE'],
  title: 'Reflection from a plane mirror',
  summary: 'Trace rays reflected from a plane mirror and compare the angles of incidence and reflection.',
  aim: 'To investigate the reflection of light by a plane mirror.',
  theory: '<p>The law of reflection: the angle of incidence equals the angle of reflection, both measured from the <b>normal</b>.</p>',
  variables: { independent: 'The angle of incidence i', dependent: 'The angle of reflection r', control: ['the same mirror'] },
  kit: [{ id: 'rayBox' }, { id: 'planeMirror' }, { id: 'protractor' }],
  task: ['Shine a ray at a plane mirror.', 'Mark the rays, lift the mirror off, and measure i and r from the normal with a protractor.', 'Repeat for several angles.'],
  steps: [
    { title: 'Put the mirror on the bench', text: '<p>Stand the <b>plane mirror</b> on the bench (on paper, in real life).</p>', check: (c) => (c.find('planeMirror') ? true : 'Add a plane mirror.'), demo: async (c) => { c.role('mirror', 'planeMirror', { x: 0.55, z: -0.3, yaw: PI / 2 + 0.5 }); } },
    { title: 'Shine a ray at the mirror', text: '<p>Put the <b>ray box</b> a little way away, switch it on and aim the ray at the mirror at an angle.</p>', check: (c) => (c.all('rayBox').some((r) => r.rt.hit) || c.find('tracingSheet') ? true : 'Aim the ray at the mirror and switch on.'), demo: async (c) => { c.role('ray', 'rayBox', { x: 0.2, z: -0.3, yaw: 0, state: { on: true } }); } },
    { title: 'Mark the rays and lift the mirror off', text: '<p>Click the mirror and choose <b>Mark the rays, then lift it off</b>.</p>', check: (c) => (c.find('tracingSheet') ? true : 'Mark the rays.'), demo: async (c) => { const m = c.item('mirror'); await c.wait(200); c.w.B(m).controls(m, c.w)[0].items[0].run(); } },
    { title: 'Put the protractor on the tracing', text: '<p>Drag the <b>protractor</b> onto the tracing; its dashed line is the normal.</p>', check: (c) => (c.attachedTo(c.find('protractor'), 'tracingSheet') ? true : 'Put the protractor on the tracing.'), demo: async (c) => { const p = c.role('prot', 'protractor', { x: 0.1, z: 0.3 }); c.attach(p, c.find('tracingSheet'), 'centre'); const s = c.find('tracingSheet'); c.look({ position: [s.obj.position.x, 1.18, s.obj.position.z + 0.08], target: [s.obj.position.x, 0.92, s.obj.position.z] }); } },
    {
      phase: 'do', title: 'Measure i and r, then repeat',
      text: '<p>Read the angle of incidence and the angle of reflection from the normal. Put the mirror back, change the angle and repeat.</p>',
      results: true,
      demo: async (c) => {
        const m = c.item('mirror'), ray = c.item('ray');
        for (const deg of [15, 25, 35, 45, 55, 65]) {
          for (const s of c.all('tracingSheet')) c.w.remove(s);
          m.state.lifted = false; m.yaw = PI / 2 + (deg * PI) / 180; c.w.place(m, 0.55, -0.3); c.set(ray, 'on', true);
          await c.wait(350);
          if (!ray.rt.hit) continue;
          c.w.B(m).controls(m, c.w)[0].items[0].run(); await c.wait(200);
          const sh = c.find('tracingSheet');
          const ang = ([[x1, z1], [x2, z2]]) => (Math.atan2(Math.abs(x2 - x1), Math.abs(z2 - z1)) * 180) / PI;
          c.record({ i: Math.round(ang(sh.state.lines[0])), r: Math.round(ang(sh.state.lines[1]) + gauss() * 0.4) });
        }
        const p = c.item('prot'); const s = c.find('tracingSheet'); if (p && s) c.attach(p, s, 'centre');
      },
    },
  ],
  table: { rows: 6, columns: [{ key: 'i', label: 'Angle of incidence (°)' }, { key: 'r', label: 'Angle of reflection (°)' }] },
  graph: { x: 'i', y: 'r', xLabel: 'i / °', yLabel: 'r / °', describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(2)}</b> (1.00 means i = r)` : nofit) },
  analysis: '<p>The angle of reflection equals the angle of incidence (gradient 1, through the origin). Both are measured from the normal, not from the mirror.</p>',
  evaluation: '<ul><li>A thin ray and sharp pencil lines improve precision.</li><li>The reflecting surface is at the back of a glass mirror, so mark the silvered surface.</li></ul>',
};
