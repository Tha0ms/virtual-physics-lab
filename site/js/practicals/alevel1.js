// AQA A-level required practicals 1–6.
import * as THREE from 'three';
import { micCheck, micResult } from '../instruments.js';
import { G, gauss, round, dist, all, until } from './helpers.js';

const A = ['A-level'];
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// =====================================================================  RP1
export const rp1 = {
  id: 'a1-stationary-waves', group: 'A-level', spec: 'AQA RP1', levels: A,
  title: 'Stationary waves on a string',
  summary: 'How does the frequency of the first harmonic depend on the tension in the string?',
  aim: 'To investigate how the frequency of the first harmonic on a stretched string depends on the tension, and use it to find the mass per unit length μ of the string.',
  theory: `<p>A stationary wave forms when waves reflected from the pulley overlap the waves sent out by the vibration generator. For the <b>first harmonic</b> there is one loop, so the length of vibrating string is half a wavelength (L = λ/2).</p>
    <p>The wave speed on a string is v = √(T/μ), so <b>f = (1 / 2L) √(T / μ)</b>. A graph of f against √T is a straight line through the origin, with gradient 1 / (2L√μ).</p>`,
  variables: {
    independent: 'The tension T (the weight of the hanging masses)',
    dependent: 'The frequency f of the first harmonic',
    control: ['the length L of vibrating string', 'the same string (same μ)', 'the amplitude of the signal'],
  },
  safety: ['Wear safety goggles — a string under tension can snap.', 'Keep your feet away from under the hanging masses.', 'Keep the signal generator amplitude low.'],
  kit: [{ id: 'vibrationGenerator' }, { id: 'signalGenerator' }, { id: 'benchPulley' }, { id: 'massHanger' }, { id: 'slottedMasses' }, { id: 'metreRule' }],
  view: { position: [1.05, 1.6, 1.7], target: [1.15, 0.98, 0] },
  task: [
    'Set up a string from the vibration generator, over a pulley at the edge of the bench, with a mass hanger on the end.',
    'Drive the vibration generator with the signal generator.',
    'For at least five different tensions, find the frequency of the first harmonic (one loop).',
    'Measure the length of vibrating string.',
    'Plot f against √T and use the gradient to find μ.',
  ],
  steps: [
    {
      title: 'Clamp a pulley to the end of the bench',
      text: '<p>Take a <b>bench pulley</b> from the apparatus list. It clamps onto the nearest edge of the bench — drag it to the right-hand end.</p>',
      check: (c) => (c.find('benchPulley') ? true : 'Add a bench pulley.'),
      demo: async (c) => { c.role('pulley', 'benchPulley', { x: 1.8, z: 0 }); c.look({ position: [1.3, 1.4, 0.9], target: [1.7, 0.95, 0] }); },
      view: { position: [1.05, 1.6, 1.7], target: [1.15, 0.98, 0] },
    },
    {
      title: 'Place the vibration generator about 1 m from the pulley',
      text: '<p>Put the <b>vibration generator</b> on the bench, in line with the pulley and roughly a metre away from it.</p>',
      hint: 'Drag it until it is level with the pulley (same distance from the front of the bench).',
      check: (c) => {
        const vg = c.find('vibrationGenerator'), p = c.find('benchPulley');
        if (!vg) return 'Add a vibration generator.';
        if (!p) return 'Add the pulley first.';
        const d = dist(vg, p);
        return d < 0.5 ? 'Move it further from the pulley (about 1 m).' : d > 1.6 ? 'Move it a little closer to the pulley.' : true;
      },
      demo: async (c) => { c.role('vg', 'vibrationGenerator', { x: 0.7, z: 0 }); },
    },
    {
      title: 'Tie the string from the peg over the pulley',
      text: '<p>Click the <b>peg</b> on top of the vibration generator, then click the <b>pulley</b>. The string runs from the peg, over the pulley and down over the edge of the bench.</p>',
      check: (c) => {
        const vg = c.find('vibrationGenerator'), p = c.find('benchPulley');
        return vg && p && c.w.leads.some((l) => l.kind === 'mech' && [l.a.uid, l.b.uid].includes(vg.uid) && [l.a.uid, l.b.uid].includes(p.uid)) ? true : 'Click the peg, then the pulley.';
      },
      demo: async (c) => { c.wire('vg', 'peg', 'pulley', 'top'); },
    },
    {
      title: 'Hang masses on the end of the string',
      text: '<p>Drag the <b>mass hanger</b> onto the string hanging over the pulley. Put a <b>set of slotted masses</b> on the bench, then click the hanger and add 100 g. The weight of the hanger and masses sets the tension: T = mg.</p>',
      check: (c) => {
        const h = c.find('massHanger');
        if (!h || !c.attachedTo(h, 'benchPulley')) return 'Hang the mass hanger from the pulley string.';
        return true;
      },
      demo: async (c) => {
        const stack = c.role('masses', 'slottedMasses', { x: 1.35, z: 0.45 });
        const h = c.role('hanger', 'massHanger', { x: 1.5, z: 0.45 });
        c.attach(h, 'pulley', 'hook');
        if (h.state.masses < 1 && stack.state.count > 0) { h.state.masses = 1; stack.state.count--; c.w.B(h).apply(h, c.w); c.w.B(stack).apply(stack, c.w); }
      },
    },
    {
      title: 'Connect the signal generator to the vibration generator',
      text: '<p>Use two leads to connect the output terminals of the <b>signal generator</b> to the terminals on the front of the vibration generator.</p>',
      check: (c) => {
        const vg = c.find('vibrationGenerator'), sg = c.find('signalGenerator');
        if (!vg || !sg) return 'You need a signal generator.';
        const ok = (c.joined(vg, '+', sg, '+') && c.joined(vg, '-', sg, '-')) || (c.joined(vg, '+', sg, '-') && c.joined(vg, '-', sg, '+'));
        return ok ? true : 'Connect both output terminals to the vibration generator.';
      },
      demo: async (c) => {
        c.role('sg', 'signalGenerator', { x: 0.65, z: 0.42 });
        c.wire('sg', '+', 'vg', '+', 'red'); c.wire('sg', '-', 'vg', '-', 'black');
      },
    },
    {
      phase: 'do',
      title: 'Find the first harmonic',
      text: `<p>Switch on the signal generator with a small amplitude. Starting from a low frequency, slowly increase it until the string vibrates in <b>one large loop</b> — the first harmonic. Fine-tune the frequency to get the biggest loop.</p>
        <p>Record the frequency and the total hanging mass.</p>`,
      hint: 'The first harmonic for 200 g on the medium string is somewhere between 10 Hz and 40 Hz. Use the −1 / +1 buttons to fine-tune.',
      check: (c) => {
        const vg = c.find('vibrationGenerator'), sg = c.find('signalGenerator');
        const info = vg?.rt.info;
        if (!sg?.state.on || !info?.T) return 'Switch the signal generator on.';
        const f1 = Math.sqrt(info.T / BEH_MU(vg)) / (2 * info.L);
        return Math.abs(sg.state.f / f1 - 1) < 0.04 ? true : 'Adjust the frequency until you see one big loop.';
      },
      demo: async (c) => {
        const sg = c.item('sg'), vg = c.item('vg');
        c.set(sg, 'amp', 3); c.set(sg, 'on', true);
        await c.wait(300);
        const info = vg.rt.info;
        for (const k of [0.5, 0.8, 0.95, 1]) { c.set(sg, 'f', round(k * Math.sqrt(info.T / BEH_MU(vg)) / (2 * info.L), 0.1)); await c.wait(500); }
        c.look({ position: [1.2, 1.35, 1.05], target: [1.2, 1.0, 0] });
      },
      view: { position: [1.2, 1.35, 1.05], target: [1.2, 1.0, 0] },
    },
    {
      phase: 'do',
      title: 'Measure the vibrating length L',
      text: '<p>Measure the length of string from the peg to the top of the pulley with a <b>metre rule</b> (you may need to measure in two parts). This stays the same for the whole experiment.</p>',
      demo: async (c) => {
        const vg = c.item('vg');
        c.role('rule', 'metreRule', { x: vg.obj.position.x + 0.52, z: 0.06 });
        c.look({ position: [1.0, 1.3, 0.5], target: [1.0, 0.95, 0] });
      },
    },
    {
      phase: 'do',
      title: 'Change the tension and repeat',
      text: '<p>Add another 100 g and find the new first harmonic. Repeat until you have at least five readings. Record each one in the results table.</p>',
      results: true,
      demo: async (c) => {
        const h = c.item('hanger'), sg = c.item('sg'), vg = c.item('vg'), stack = c.item('masses');
        for (let n = 1; n <= 6; n++) {
          if (stack && h.state.masses < n && stack.state.count > 0) { stack.state.count--; c.w.B(stack).apply(stack, c.w); }
          h.state.masses = n; c.w.B(h).apply(h, c.w);
          await c.wait(400);
          const info = vg.rt.info;
          const f1 = Math.sqrt(info.T / BEH_MU(vg)) / (2 * info.L);
          c.set(sg, 'f', round(f1 * (1 + 0.006 * gauss()), 0.1));
          await c.wait(700);
          c.record({ m: 100 + 100 * n, f: sg.state.f });
        }
      },
    },
  ],
  table: {
    rows: 6,
    columns: [
      { key: 'm', label: 'Hanging mass (g)' },
      { key: 'T', label: 'Tension T (N)', calc: (r) => (r.m / 1000) * G, dp: 3 },
      { key: 'f', label: 'f (Hz)' },
      { key: 'rt', label: '√T (N^½)', calc: (r) => Math.sqrt((r.m / 1000) * G), dp: 3 },
    ],
  },
  graph: {
    x: 'rt', y: 'f', xLabel: '√T / N^½', yLabel: 'f / Hz',
    describe: (fit, c) => {
      if (!fit) return '<span class="muted">Fill in at least two rows to draw the line of best fit.</span>';
      const L = c.find('vibrationGenerator')?.rt.info?.L;
      const mu = L ? 1 / (2 * L * fit.gradient) ** 2 : NaN;
      return `Gradient = <b>${fit.gradient.toFixed(2)} Hz N<sup>−½</sup></b>${L ? ` · with L ≈ ${L.toFixed(2)} m, μ = 1/(2L × gradient)² ≈ <b>${(mu * 1000).toFixed(2)} g/m</b>` : ''}`;
    },
  },
  analysis: '<p>f is directly proportional to √T, as predicted by f = (1/2L)√(T/μ). Rearranging the gradient gives the mass per unit length: <b>μ = 1 / (2L × gradient)²</b>. Check your answer by weighing a known length of the same string.</p>',
  evaluation: '<ul><li>Judging exactly when the loop is largest is the biggest uncertainty: approach the resonance from above and below and average.</li><li>The vibrating end is not a perfect node, so the true L is slightly different from the peg-to-pulley length.</li><li>Friction in the pulley means the tension may not equal mg exactly.</li></ul>',
};
function BEH_MU(vg) { return { thin: 0.00045, medium: 0.0011, thick: 0.0028 }[vg.state.string]; }

// =====================================================================  RP2
const lam = (laser) => (laser?.state.colour === 'green' ? 532e-9 : 650e-9);
export const rp2 = {
  id: 'a2-interference', group: 'A-level', spec: 'AQA RP2', levels: A,
  title: "Young's double slits and the diffraction grating",
  summary: 'Use interference fringes to measure the wavelength of laser light.',
  aim: 'To investigate how the fringe spacing w of a double-slit interference pattern depends on the slit-to-screen distance D, and to find the wavelength of the laser light. Then to use a diffraction grating to measure it again.',
  theory: `<p>Light from the two slits overlaps and interferes. Bright fringes appear where the path difference is a whole number of wavelengths. The fringe spacing is <b>w = λD / s</b>, where s is the slit separation.</p>
    <p>For a diffraction grating with slit spacing d, the bright orders are at angles given by <b>d sin θ = nλ</b>.</p>`,
  variables: { independent: 'The slit-to-screen distance D', dependent: 'The fringe spacing w', control: ['the same laser (same λ)', 'the same double slit (same s)'] },
  safety: ['Never look into the laser beam or point it at anyone.', 'Keep the beam at bench height, away from eye level.', 'Remove watches and rings that could reflect the beam.'],
  kit: [{ id: 'laser' }, { id: 'doubleSlit' }, { id: 'diffractionGrating' }, { id: 'screen' }, { id: 'metreRule' }],
  view: { position: [0, 1.9, 2.2], target: [0, 0.95, 0] },
  task: [
    'Set up the laser, a double slit and a screen in a straight line along the bench.',
    'Measure the slit-to-screen distance D and the fringe spacing w (measure across several fringes).',
    'Repeat for at least four values of D, plot w against D and find λ from the gradient.',
    'Replace the double slit with a diffraction grating and use d sin θ = nλ to find λ again.',
  ],
  steps: [
    {
      title: 'Place the laser at one end of the bench',
      text: '<p>Put the <b>laser</b> at the left-hand end of the bench, pointing along the bench. Rotate it with <kbd>R</kbd> if you need to.</p>',
      check: (c) => (c.find('laser') ? true : 'Add a laser.'),
      demo: async (c) => { c.role('laser', 'laser', { x: -1.6, z: 0, yaw: 0 }); },
    },
    {
      title: 'Place the screen at the other end, facing the laser',
      text: '<p>Put the <b>screen</b> near the far end of the bench, turned so its white face looks back towards the laser.</p>',
      check: (c) => {
        const L = c.find('laser'), s = c.find('screen');
        if (!L || !s) return 'Add a screen.';
        const dl = V(1, 0, 0).transformDirection(L.obj.matrixWorld), ds = V(1, 0, 0).transformDirection(s.obj.matrixWorld);
        return dl.dot(ds) > 0.85 ? true : 'Turn the screen so it faces the laser.';
      },
      demo: async (c) => { c.role('screen', 'screen', { x: 1.2, z: 0, yaw: 0 }); },
    },
    {
      title: 'Switch on and line up the beam',
      text: '<p>Click the laser and switch it on. Move or rotate it until the red spot lands near the middle of the screen.</p>',
      check: (c) => { const L = c.find('laser'), s = c.find('screen'); return L?.state.on && s && s.rt.key && s.rt.key !== 'blank' ? true : 'Switch the laser on and aim it at the screen.'; },
      demo: async (c) => { c.set('laser', 'on', true); },
    },
    {
      title: 'Put the double slit in the beam',
      text: '<p>Place the <b>double slit</b> close to the laser, in the beam, so the beam passes through the slits. An interference pattern appears on the screen.</p>',
      hint: 'If the pattern does not appear, the slide may not be square to the beam — rotate it.',
      check: (c) => { const s = c.find('screen'); return s?.rt.key?.includes('doubleSlit') ? true : 'Put the double slit in the path of the beam.'; },
      demo: async (c) => { c.role('slit', 'doubleSlit', { x: -1.35, z: 0, yaw: 0 }); await c.wait(300); const s = c.item('screen'); c.look({ position: [s.obj.position.x - 0.45, 1.15, 0.12], target: [s.obj.position.x, 1.0, 0] }); },
    },
    {
      phase: 'do',
      title: 'Measure D and the fringe spacing',
      text: `<p>Measure <b>D</b>, the distance from the slits to the screen, with a metre rule.</p>
        <p>Use the scale on the screen to measure across as many bright fringes as you can see clearly (e.g. from the centre of one fringe to the centre of the 10th fringe along) and divide to get the fringe spacing <b>w</b>.</p>`,
      hint: 'Use "Look closely" on the screen to read the scale. Measuring across 10 fringes makes the uncertainty in w ten times smaller.',
      demo: async (c) => {
        const sl = c.item('slit');
        c.role('rule', 'metreRule', { x: sl.obj.position.x + 0.52, z: 0.07 });
        const s = c.item('screen'); c.look({ position: [s.obj.position.x - 0.4, 1.12, 0.08], target: [s.obj.position.x, 1.0, 0] });
      },
    },
    {
      phase: 'do',
      title: 'Change D and repeat',
      text: '<p>Move the screen to at least four different distances and measure w each time. Record D, the number of fringes and the width across them in the results table.</p>',
      results: true,
      demo: async (c) => {
        const sl = c.item('slit'), sc = c.item('screen'), L = c.item('laser');
        for (const D of [1.2, 1.6, 2.0, 2.4, 2.8]) {
          if (sl.obj.position.x + D > 1.7) continue;
          c.w.place(sc, sl.obj.position.x + D, 0);
          await c.wait(500);
          const w = (lam(L) * D) / (sl.state.s * 1e-3) * 1000;
          c.record({ D: round(D + gauss() * 0.002, 0.001), n: 10, x: round(10 * w * (1 + 0.01 * gauss()), 0.5) });
          await c.wait(300);
        }
      },
    },
    {
      phase: 'do',
      title: 'Now use a diffraction grating',
      text: `<p>Replace the double slit with the <b>diffraction grating</b>. You will see widely spaced bright spots (orders).</p>
        <p>Measure the distance x from the central spot to the first-order spot, and the grating-to-screen distance D. Then θ = tan⁻¹(x/D) and <b>λ = d sin θ</b>, where d = 1 mm ÷ (lines per mm).</p>`,
      check: (c) => (c.find('screen')?.rt.key?.includes('diffractionGrating') ? true : 'Put the grating in the beam instead of the slits.'),
      demo: async (c) => {
        const sl = c.item('slit');
        const x = sl.obj.position.x;
        c.w.place(sl, x, 0.5); // put the slits aside
        c.role('grating', 'diffractionGrating', { x, z: 0, yaw: 0, state: { N: 100 } });
        await c.wait(300);
        const s = c.item('screen'); c.look({ position: [s.obj.position.x - 0.6, 1.15, 0.1], target: [s.obj.position.x, 1.0, 0] });
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'D', label: 'D (m)' },
      { key: 'n', label: 'Fringes measured across' },
      { key: 'x', label: 'Width across them (mm)' },
      { key: 'w', label: 'Fringe spacing w (mm)', calc: (r) => r.x / r.n, dp: 2 },
    ],
  },
  graph: {
    x: 'D', y: 'w', xLabel: 'D / m', yLabel: 'w / mm',
    describe: (fit, c) => {
      if (!fit) return '<span class="muted">Fill in at least two rows.</span>';
      const s = c.find('doubleSlit')?.state.s;
      return `Gradient = <b>${fit.gradient.toFixed(3)} mm/m</b> = λ/s${s ? ` · with s = ${s} mm: λ = gradient × s ≈ <b>${(fit.gradient * 1e-3 * s * 1e-3 * 1e9).toFixed(0)} nm</b>` : ''}`;
    },
  },
  analysis: '<p>w is directly proportional to D, so the gradient of w against D is λ/s. <b>λ = gradient × s</b> (convert both to metres). Compare with your grating result: λ = d sin θ.</p>',
  evaluation: '<ul><li>Fringes have fuzzy edges: measure from the centre of one bright fringe to the centre of another, across as many as possible.</li><li>D is large, so its percentage uncertainty is small; the fringe width usually dominates.</li><li>The grating gives a more precise λ because its orders are sharp and far apart.</li></ul>',
};

// =====================================================================  RP3
export const rp3 = {
  id: 'a3-free-fall', group: 'A-level', spec: 'AQA RP3', levels: A,
  title: 'Determination of g by free fall',
  summary: 'Time a steel ball falling from different heights to measure g.',
  aim: 'To determine the acceleration due to gravity, g, by timing a steel ball falling through different measured heights.',
  theory: '<p>Released from rest, a ball falling a height h in time t obeys <b>h = ½ g t²</b>. A graph of h against t² is a straight line with gradient g/2.</p>',
  variables: { independent: 'The drop height h', dependent: 'The fall time t', control: ['the same ball', 'releasing from rest each time'] },
  safety: ['Make sure the clamp stand is stable and clamped to the bench.', 'Catch or stop the ball so it does not roll off the bench.'],
  kit: [{ id: 'clampStand' }, { id: 'electromagnet' }, { id: 'trapdoor' }, { id: 'digitalTimer' }, { id: 'metreRule' }],
  view: { position: [0.7, 1.55, 1.4], target: [0.0, 1.2, 0] },
  task: [
    'Hang an electromagnet from a clamp, holding a steel ball, above a trapdoor switch.',
    'Wire the electromagnet to the MAGNET terminals and the trapdoor to the STOP terminals of the timer.',
    'Measure the drop height h, release the ball and record the time. Repeat three times for each height.',
    'Use at least five heights. Plot h against t² and find g from the gradient.',
  ],
  steps: [
    {
      title: 'Clamp the electromagnet high above the bench',
      text: '<p>Set up a <b>clamp stand</b> with the clamp near the top of the rod. Drag the <b>electromagnet</b> onto the clamp.</p>',
      check: (c) => (c.attachedTo(c.find('electromagnet'), 'clampStand') ? true : 'Drag the electromagnet onto the clamp.'),
      demo: async (c) => { const st = c.role('stand', 'clampStand', { x: -0.2, z: 0, state: { h: 0.72, angle: 0 } }); const em = c.role('em', 'electromagnet', { x: 0.25, z: 0.4 }); c.attach(em, st, 'clamp'); },
    },
    {
      title: 'Wire the electromagnet to the timer',
      text: '<p>Connect the two terminals on top of the electromagnet to the <b>MAGNET</b> terminals of the digital timer. The timer powers the magnet, and starts timing when the magnet is switched off.</p>',
      check: (c) => { const em = c.find('electromagnet'), t = c.find('digitalTimer'); return em && t && ((c.joined(em, '+', t, 'M+') && c.joined(em, '-', t, 'M-')) || (c.joined(em, '+', t, 'M-') && c.joined(em, '-', t, 'M+'))) ? true : 'Connect both magnet terminals to the timer.'; },
      demo: async (c) => { c.role('timer', 'digitalTimer', { x: 0.35, z: 0.35 }); c.wire('em', '+', 'timer', 'M+', 'red'); c.wire('em', '-', 'timer', 'M-', 'black'); },
    },
    {
      title: 'Put the trapdoor directly under the ball',
      text: '<p>Stand the <b>trapdoor</b> on the base of the clamp stand, so its flap is directly below the ball.</p>',
      hint: 'Look from the front and from the side to check it is directly underneath.',
      check: (c) => {
        const em = c.find('electromagnet'), td = c.find('trapdoor');
        if (!em || !td) return 'Add a trapdoor.';
        const b = em.obj.localToWorld(V(0, em.obj.userData.ballRest, 0)), f = td.obj.localToWorld(V(0, td.obj.userData.top, 0));
        return Math.hypot(b.x - f.x, b.z - f.z) < 0.035 ? true : 'Move the trapdoor so the flap is right under the ball.';
      },
      demo: async (c) => {
        const em = c.item('em'); const b = em.obj.localToWorld(V(0, -0.07, 0));
        c.role('door', 'trapdoor', { x: b.x, z: b.z });
      },
    },
    {
      title: 'Wire the trapdoor to the STOP terminals',
      text: '<p>Connect the trapdoor to the <b>STOP</b> terminals of the timer. When the ball knocks the flap open, this circuit breaks and the timer stops.</p>',
      check: (c) => { const td = c.find('trapdoor'), t = c.find('digitalTimer'); return td && t && ((c.joined(td, '+', t, 'S+') && c.joined(td, '-', t, 'S-')) || (c.joined(td, '+', t, 'S-') && c.joined(td, '-', t, 'S+'))) ? true : 'Connect the trapdoor to the STOP terminals.'; },
      demo: async (c) => { c.wire('door', '+', 'timer', 'S+', 'yellow'); c.wire('door', '-', 'timer', 'S-', 'blue'); },
    },
    {
      title: 'Hang the ball on the magnet',
      text: '<p>Make sure the timer\'s magnet is <b>on</b> and the ball is held. Close the trapdoor.</p>',
      check: (c) => { const em = c.find('electromagnet'), td = c.find('trapdoor'); return em?.state.ball === 'held' && td && !td.state.open ? true : 'The ball should be on the magnet and the trapdoor closed.'; },
      demo: async (c) => { const t = c.item('timer'); c.set(t, 'magnet', true); await c.wait(200); c.set('em', 'ball', 'held'); c.set('em', 'drop', 0); c.set('door', 'open', false); },
    },
    {
      phase: 'do',
      title: 'Measure the height h',
      text: '<p>Measure the height from the <b>bottom of the ball</b> to the <b>top of the trapdoor</b> with a metre rule. Hold the rule vertically (you can clamp it to a second stand) and read at eye level.</p>',
      demo: async (c) => { c.look({ position: [0.35, 1.3, 0.55], target: [0.0, 1.25, 0] }); },
    },
    {
      phase: 'do',
      title: 'Release the ball and record the time',
      text: '<p>Click the timer and press <b>Switch magnet off</b>. The ball falls and the time appears on the timer. Repeat three times, then change the height (move the clamp) and repeat. Use at least five heights.</p>',
      results: true,
      demo: async (c) => {
        const st = c.item('stand'), em = c.item('em'), t = c.item('timer'), d = c.item('door');
        for (const h of [0.72, 0.62, 0.52, 0.42, 0.32]) {
          c.set(st, 'h', h); await c.wait(150); // the magnet has to get there first
          const drop = em.obj.localToWorld(V(0, em.obj.userData.ballRest, 0)).y - 0.0095 - d.obj.localToWorld(V(0, d.obj.userData.top, 0)).y; // from the bottom of the ball to the flap
          const row = { h: round(drop + gauss() * 0.001, 0.001) };
          for (const k of ['t1', 't2', 't3']) {
            c.set(t, 'magnet', true); await c.wait(150);
            em.state.ball = 'held'; em.state.drop = 0; c.set(d, 'open', false);
            await c.wait(250);
            t.state.magnet = false; t.state.running = true; t.state.t = 0; t.state.startT = c.w.t; c.w.releaseAt = c.w.t; c.w.lastBreakT = null; t.rt.armed = true;
            await c.wait(300);
            await until(() => !t.state.running, 6000);
            row[k] = t.state.t.toFixed(3);
          }
          c.record(row);
        }
        c.set(t, 'magnet', true);
      },
    },
  ],
  table: {
    rows: 5,
    columns: [
      { key: 'h', label: 'h (m)' }, { key: 't1', label: 't₁ (s)' }, { key: 't2', label: 't₂ (s)' }, { key: 't3', label: 't₃ (s)' },
      { key: 't', label: 'Mean t (s)', calc: (r) => (r.t1 + r.t2 + r.t3) / 3, dp: 3 },
      { key: 't2s', label: 't² (s²)', calc: (r) => ((r.t1 + r.t2 + r.t3) / 3) ** 2, dp: 4 },
    ],
  },
  graph: {
    x: 't2s', y: 'h', xLabel: 't² / s²', yLabel: 'h / m',
    describe: (fit) => (fit ? `Gradient = <b>${fit.gradient.toFixed(2)} m s⁻²</b> = g/2 · so <b>g ≈ ${(2 * fit.gradient).toFixed(2)} m s⁻²</b>` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>The graph of h against t² is a straight line: g = 2 × gradient. If the line misses the origin, look for a systematic error, such as a mistake in measuring h or a delay before the ball is released.</p>',
  evaluation: '<ul><li>Residual magnetism delays the release a little, so every time is slightly too long and g comes out too small. This is a systematic error, and the gradient of h against t² doesn\'t remove it. A graph of √h against t does: the delay moves the line sideways, but its gradient is still √(g/2).</li><li>Measure h to the bottom of the ball, not its centre.</li><li>Air resistance is negligible for a small, dense steel ball.</li></ul>',
};

// =====================================================================  RP4
export const rp4 = {
  id: 'a4-young-modulus', group: 'A-level', spec: 'AQA RP4', levels: A,
  title: 'Young modulus of a wire',
  summary: 'Stretch a long steel wire with masses and find its Young modulus.',
  aim: 'To determine the Young modulus of steel by loading a long wire and measuring its extension.',
  theory: '<p>Young modulus E = stress ÷ strain = (F/A) ÷ (e/L) = FL / (Ae). A graph of F against e has gradient EA/L, so <b>E = gradient × L / A</b>, where A = πd²/4.</p>',
  variables: { independent: 'The load F on the wire', dependent: 'The extension e', control: ['the same wire (same original length L and diameter d)'] },
  safety: ['Wear safety goggles: the wire could snap under tension.', 'Put a box or sand tray under the masses, and keep feet clear.'],
  kit: [{ id: 'youngModulusRig' }, { id: 'massHanger' }, { id: 'slottedMasses' }, { id: 'micrometer' }, { id: 'metreRule' }],
  view: { position: [1.2, 1.5, 1.2], target: [1.55, 0.95, 0.1] },
  task: [
    'Set up the long wire along the bench with its end over a pulley.',
    'Measure the original length L of the wire and its diameter d (micrometer, several places).',
    'Hang a mass hanger on the wire and record the marker position. Add 100 g at a time, recording the marker each time.',
    'Plot F against extension e and use the gradient to find E.',
  ],
  steps: [
    {
      title: 'Set up the wire along the bench',
      text: '<p>Add the <b>Young modulus wire</b>. It snaps onto the end of the bench, with the wire running along the bench and over the pulley.</p>',
      check: (c) => (c.find('youngModulusRig') ? true : 'Add the Young modulus wire.'),
      demo: async (c) => { c.role('rig', 'youngModulusRig', { x: 1.8, z: 0.2 }); },
    },
    {
      title: 'Measure the diameter of the wire',
      text: '<p>Use the <b>micrometer</b>: first check its zero with nothing between the jaws, then measure the wire. Take readings at several points along the wire, in two directions at right angles, and average.</p>',
      check: (c) => micCheck(c.w, 'youngModulusRig', 'the wire'),
      demo: async (c) => { const m = c.role('mic', 'micrometer', { x: 1.3, z: 0.45 }); await c.measure('mic', 'youngModulusRig'); },
    },
    {
      title: 'Hang the mass hanger on the wire',
      text: '<p>Drag the <b>mass hanger</b> onto the end of the wire below the pulley. The 100 g hanger keeps the wire taut. Put a set of slotted masses nearby.</p>',
      check: (c) => (c.attachedTo(c.find('massHanger'), 'youngModulusRig') ? true : 'Hang the mass hanger on the end of the wire.'),
      demo: async (c) => { c.role('masses', 'slottedMasses', { x: 1.15, z: 0.5 }); const h = c.role('hanger', 'massHanger', { x: 1.4, z: 0.5 }); c.attach(h, 'rig', 'hook'); },
    },
    {
      phase: 'do',
      title: 'Read the marker',
      text: '<p>Read the position of the red <b>marker</b> on the scale, looking straight down at it. This is your reading for the hanger alone (100 g).</p>',
      demo: async (c) => { const r = c.item('rig'); c.look({ position: [r.obj.position.x - 0.1, 1.2, 0.35], target: [r.obj.position.x - 0.12, 0.95, 0.2] }); },
    },
    {
      phase: 'do',
      title: 'Add masses and record the marker each time',
      text: '<p>Add 100 g at a time, up to 1 kg in total, reading the marker after each one. Then remove them one at a time and read again, to check the wire has not been permanently stretched.</p>',
      results: true,
      demo: async (c) => {
        const h = c.item('hanger'), rig = c.item('rig'), stack = c.item('masses');
        for (let n = 0; n <= 9; n++) {
          h.state.masses = n; c.w.B(h).apply(h, c.w);
          if (stack) { stack.state.count = Math.max(0, 9 - n); c.w.B(stack).apply(stack, c.w); }
          await c.wait(450);
          c.record({ m: 100 + 100 * n, x: round(100 + rig.state.ext * 1000 + gauss() * 0.15, 0.5) });
        }
      },
    },
  ],
  table: {
    rows: 10,
    columns: [
      { key: 'm', label: 'Total mass (g)' },
      { key: 'F', label: 'Load F (N)', calc: (r) => (r.m / 1000) * G, dp: 2 },
      { key: 'x', label: 'Marker reading (mm)' },
      { key: 'e', label: 'Extension e (mm)', calc: (r, rows) => { const f = rows.find((q) => Number.isFinite(q.x)); return f ? r.x - f.x : NaN; }, dp: 1 },
    ],
  },
  graph: {
    x: 'e', y: 'F', xLabel: 'Extension e / mm', yLabel: 'F / N',
    describe: (fit, c) => {
      if (!fit) return '<span class="muted">Fill in at least two rows.</span>';
      const m = micResult(c.w, 'youngModulusRig');
      if (!m) return `Gradient = <b>${fit.gradient.toFixed(2)} N/mm</b>. Measure the wire with the micrometer to work out E.`;
      const A = Math.PI * (m.d * 1e-3) ** 2 / 4;
      return `Gradient = <b>${fit.gradient.toFixed(2)} N/mm</b> = ${(fit.gradient * 1000).toFixed(0)} N/m · with L = 2.00 m and your d = ${m.d.toFixed(3)} mm${m.zero ? '' : ' (zero error not checked)'}: E = gradient × L / A ≈ <b>${((fit.gradient * 1000 * 2.0) / A / 1e9).toFixed(0)} GPa</b>`;
    },
  },
  analysis: '<p>Within the elastic region, F is proportional to e. <b>E = gradient × L / A</b>, with A = πd²/4. Use your own micrometer reading for d — the diameter has the largest percentage uncertainty because it is squared.</p>',
  evaluation: '<ul><li>The extension is small, so reading the scale to ±0.5 mm gives a large percentage uncertainty. A vernier scale or a longer wire would help.</li><li>Kinks in the wire straighten out at first — use the hanger to make the wire taut before taking the first reading.</li><li>Check the wire returns to its original length when unloaded.</li></ul>',
};

// =====================================================================  RP5
export const rp5 = {
  id: 'a5-resistivity', group: 'A-level', spec: 'AQA RP5', levels: A,
  title: 'Resistivity of a wire',
  summary: 'Measure how resistance varies with length, and use a micrometer to find the resistivity.',
  aim: 'To determine the resistivity of constantan using a micrometer, an ammeter and a voltmeter.',
  theory: '<p>R = ρL / A, so a graph of R against L is a straight line through the origin with gradient ρ/A. <b>ρ = gradient × A</b>, where A = πd²/4.</p>',
  variables: { independent: 'The length L of wire in the circuit', dependent: 'The resistance R = V / I', control: ['the same wire (same material and diameter)', 'a small current so the temperature stays the same'] },
  safety: ['The wire can get hot — keep the current low and switch off between readings.'],
  kit: [{ id: 'resistanceWire' }, { id: 'powerSupply' }, { id: 'ammeter' }, { id: 'voltmeter' }, { id: 'micrometer' }],
  view: { position: [0, 1.75, 1.3], target: [0, 0.95, 0] },
  task: [
    'Measure the diameter of the wire with a micrometer in several places.',
    'Build a circuit with the ammeter in series with the wire and the voltmeter across the length of wire being tested.',
    'Measure V and I for at least six lengths and calculate R each time.',
    'Plot R against L and use the gradient to find the resistivity.',
  ],
  steps: [
    {
      title: 'Put the resistance wire on the bench',
      text: '<p>Add the <b>resistance wire on a metre rule</b>. The crocodile clip can be moved along the wire to change the length in the circuit.</p>',
      check: (c) => (c.find('resistanceWire') ? true : 'Add the resistance wire.'),
      demo: async (c) => { c.role('rw', 'resistanceWire', { x: 0.15, z: -0.3 }); },
    },
    {
      title: 'Measure the diameter',
      text: '<p>Check the <b>micrometer</b> for a zero error, then measure the diameter of the wire in several places and average. Correct for any zero error.</p>',
      check: (c) => micCheck(c.w, 'resistanceWire', 'the wire'),
      demo: async (c) => { const m = c.role('mic', 'micrometer', { x: 0.85, z: 0.45 }); await c.measure('mic', 'resistanceWire'); },
    },
    {
      title: 'Connect the supply and ammeter in series with the wire',
      text: '<p>Connect the <b>+ terminal of the power supply</b> to the + terminal of the <b>ammeter</b>, and the ammeter\'s COM terminal to the <b>fixed end</b> of the wire.</p>',
      check: (c) => all(
        () => (c.find('ammeter') && c.find('powerSupply') ? true : 'You need a power supply and an ammeter.'),
        () => (c.series(c.find('ammeter'), c.find('resistanceWire')) ? true : 'The ammeter should connect straight to the wire, in series.'),
        () => (c.joined(c.find('ammeter'), '+', c.find('powerSupply'), '+') || c.joined(c.find('ammeter'), '-', c.find('powerSupply'), '+') ? true : 'Connect the ammeter to the power supply.'),
      ),
      demo: async (c) => {
        c.role('psu', 'powerSupply', { x: -0.75, z: 0.25 }); c.role('am', 'ammeter', { x: -0.35, z: 0.25 });
        c.wire('psu', '+', 'am', '+', 'red'); c.wire('am', '-', 'rw', 'end', 'red');
      },
    },
    {
      title: 'Complete the circuit from the crocodile clip',
      text: '<p>Connect the <b>crocodile clip</b> back to the <b>− terminal</b> of the power supply.</p>',
      check: (c) => (c.joined(c.find('resistanceWire'), 'clip', c.find('powerSupply'), '-') || c.joined(c.find('resistanceWire'), 'end', c.find('powerSupply'), '-') ? true : 'Connect the clip to the supply.'),
      demo: async (c) => { c.wire('rw', 'clip', 'psu', '-', 'black'); },
    },
    {
      title: 'Connect the voltmeter across the wire',
      text: '<p>Connect the <b>voltmeter</b> in parallel with the length of wire being tested: one lead to the fixed end, the other to the crocodile clip.</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('resistanceWire'), ['+', '-'], ['end', 'clip']) ? true : 'The voltmeter goes across the wire: fixed end and clip.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: 0.55, z: 0.25 }); c.wire('vm', '+', 'rw', 'end', 'yellow'); c.wire('vm', '-', 'rw', 'clip', 'blue'); },
    },
    {
      phase: 'do',
      title: 'Switch on at a low voltage',
      text: '<p>Set the supply to about <b>1.5 V</b> and switch on. Both meters should show a reading.</p>',
      check: (c) => (c.current(c.find('ammeter')) > 0.01 ? true : 'Switch on the supply.'),
      demo: async (c) => { c.set('psu', 'V', 1.5); c.set('psu', 'on', true); c.look({ position: [0, 1.4, 0.9], target: [0, 0.95, 0.1] }); },
    },
    {
      phase: 'do',
      title: 'Move the clip and take readings',
      text: '<p>Move the crocodile clip to give lengths of 10 cm, 20 cm, … 90 cm (read the length on the rule). Record V and I each time, and switch off between readings so the wire stays cool.</p>',
      results: true,
      demo: async (c) => {
        for (const L of [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) {
          c.set('rw', 'L', L); await c.wait(450);
          c.record({ L, V: c.lcd('vm'), I: c.lcd('am') });
        }
      },
    },
  ],
  table: {
    rows: 9,
    columns: [
      { key: 'L', label: 'Length L (m)' }, { key: 'V', label: 'V (V)' }, { key: 'I', label: 'I (A)' },
      { key: 'R', label: 'R = V/I (Ω)', calc: (r) => r.V / r.I, dp: 2 },
    ],
  },
  graph: {
    x: 'L', y: 'R', xLabel: 'L / m', yLabel: 'R / Ω',
    describe: (fit, c) => {
      if (!fit) return '<span class="muted">Fill in at least two rows.</span>';
      const m = micResult(c.w, 'resistanceWire');
      if (!m) return `Gradient = <b>${fit.gradient.toFixed(2)} Ω/m</b> = ρ/A. Measure the wire with the micrometer to get A.`;
      const d = m.d * 1e-3;
      const A = Math.PI * d * d / 4;
      return `Gradient = <b>${fit.gradient.toFixed(2)} Ω/m</b> = ρ/A · with your d = ${m.d.toFixed(3)} mm${m.zero ? '' : ' (zero error not checked)'}: <b>ρ ≈ ${(fit.gradient * A).toExponential(2)} Ω m</b>`;
    },
  },
  analysis: '<p>R is proportional to L. <b>ρ = gradient × A</b>, with A = πd²/4 (remember to convert d to metres). The accepted value for constantan is about 4.9 × 10⁻⁷ Ω m.</p>',
  evaluation: '<ul><li>The diameter has the largest percentage uncertainty, and it is squared — measure it in several places.</li><li>A non-zero intercept shows contact resistance at the clip or a zero error on the rule — the gradient method removes it.</li><li>Large currents heat the wire and increase its resistance.</li></ul>',
};

// =====================================================================  RP6
export const rp6 = {
  id: 'a6-emf-internal-resistance', group: 'A-level', spec: 'AQA RP6', levels: A,
  title: 'emf and internal resistance of a cell',
  summary: 'Vary the current drawn from a cell and plot terminal pd against current.',
  aim: 'To find the emf ε and internal resistance r of a cell by measuring how its terminal pd varies with the current drawn from it.',
  theory: '<p>The terminal pd is V = ε − Ir. A graph of V against I is a straight line: the <b>y-intercept is ε</b> and the <b>gradient is −r</b>.</p>',
  variables: { independent: 'The current I (changed with the variable resistor)', dependent: 'The terminal pd V', control: ['the same cell', 'switching off between readings so the cell does not run down'] },
  safety: ['Never connect the cell terminals directly together.', 'Open the switch between readings.'],
  kit: [{ id: 'cellHolder' }, { id: 'switchSPST' }, { id: 'ammeter' }, { id: 'rheostat' }, { id: 'voltmeter' }],
  view: { position: [0, 1.7, 1.2], target: [0, 0.95, 0.05] },
  task: [
    'Build a series circuit: cell, switch, ammeter and variable resistor.',
    'Connect a voltmeter across the cell.',
    'Record V and I for at least six settings of the variable resistor.',
    'Plot V against I: the intercept is the emf and the gradient is −r.',
  ],
  steps: [
    {
      title: 'Connect the cell, switch, ammeter and variable resistor in series',
      text: '<p>Make one loop: <b>cell +</b> → <b>switch</b> → <b>ammeter</b> (+ in, COM out) → <b>variable resistor</b> (one end and the slider) → back to <b>cell −</b>.</p>',
      hint: 'Use the slider terminal and one end terminal of the variable resistor, so moving the slider changes its resistance.',
      check: (c) => all(
        () => (c.find('cellHolder') && c.find('switchSPST') && c.find('ammeter') && c.find('rheostat') ? true : 'You need a cell, switch, ammeter and variable resistor.'),
        () => (c.series(c.find('cellHolder'), c.find('switchSPST')) || c.series(c.find('cellHolder'), c.find('rheostat')) || c.series(c.find('cellHolder'), c.find('ammeter')) ? true : 'Start the loop at the cell.'),
        () => (c.series(c.find('ammeter'), c.find('rheostat')) || c.series(c.find('ammeter'), c.find('switchSPST')) ? true : 'The ammeter must be in series in the loop.'),
        () => { const cl = c.find('cellHolder'), rh = c.find('rheostat'); return ['A', 'B', 'W'].some((t) => c.joined(rh, t, cl, '-') || c.joined(rh, t, cl, '+')) || c.series(c.find('switchSPST'), rh) ? true : 'Close the loop back to the cell.'; },
      ),
      demo: async (c) => {
        c.role('cell', 'cellHolder', { x: -0.55, z: 0.0 }); c.role('sw', 'switchSPST', { x: -0.2, z: 0.25 });
        c.role('am', 'ammeter', { x: 0.15, z: 0.3 }); c.role('rh', 'rheostat', { x: 0.25, z: -0.15 });
        c.wire('cell', '+', 'sw', 'a', 'red'); c.wire('sw', 'b', 'am', '+', 'red'); c.wire('am', '-', 'rh', 'A', 'red'); c.wire('rh', 'W', 'cell', '-', 'black');
      },
    },
    {
      title: 'Connect the voltmeter across the cell',
      text: '<p>Connect the <b>voltmeter</b> directly across the cell\'s terminals (+ to +). It measures the terminal pd.</p>',
      check: (c) => (c.across(c.find('voltmeter'), c.find('cellHolder'), ['+', '-'], ['+', '-']) ? true : 'Connect the voltmeter across the cell.'),
      demo: async (c) => { c.role('vm', 'voltmeter', { x: -0.65, z: 0.3 }); c.wire('vm', '+', 'cell', '+', 'yellow'); c.wire('vm', '-', 'cell', '-', 'blue'); },
    },
    {
      phase: 'do',
      title: 'Close the switch and take readings',
      text: '<p>Close the switch, read V and I, then open it again. Move the slider to change the current and repeat for at least six settings.</p>',
      check: (c) => (c.current(c.find('ammeter')) > 0.005 ? true : 'Close the switch to take a reading.'),
      results: true,
      demo: async (c) => {
        for (const f of [1, 0.75, 0.55, 0.4, 0.28, 0.18, 0.1]) {
          c.set('rh', 'f', f); c.set('sw', 'closed', true); await c.wait(500);
          c.record({ I: c.lcd('am'), V: c.lcd('vm') });
          c.set('sw', 'closed', false); await c.wait(200);
        }
      },
    },
  ],
  table: { rows: 7, columns: [{ key: 'I', label: 'I (A)' }, { key: 'V', label: 'Terminal pd V (V)' }] },
  graph: {
    x: 'I', y: 'V', xLabel: 'I / A', yLabel: 'V / V',
    describe: (fit) => (fit ? `Intercept: <b>ε ≈ ${fit.intercept.toFixed(2)} V</b> · gradient = ${fit.gradient.toFixed(2)} V/A, so <b>r ≈ ${(-fit.gradient).toFixed(2)} Ω</b>` : '<span class="muted">Fill in at least two rows.</span>'),
  },
  analysis: '<p>V = ε − Ir: the y-intercept (V when I = 0) is the emf, and the gradient is −r. Try an old cell — its internal resistance is much larger.</p>',
  evaluation: '<ul><li>The cell\'s emf and r change as it warms or runs down — open the switch between readings.</li><li>A digital voltmeter draws almost no current, so it measures the terminal pd accurately.</li></ul>',
};
