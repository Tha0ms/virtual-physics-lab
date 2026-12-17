// Practical: force and extension of a spring (Hooke's law).
// This file is also the worked example for writing new practicals — see README.md.
import * as THREE from 'three';

const G = 9.8;             // N/kg
const MASS_STEP = 100;     // g per load
const MAX_LOADS = 7;       // hanger + 6 slotted masses
const RULE_LEN = 1.0;
const RULE_BASE = 0.005;   // rule stands just above the bench

// rig layout (metres, relative to bench centre / bench top)
const SPRING_X = 0.03, SPRING_Z = 0.0, CLAMP_H = 0.85;
const RULE_X = 0.113, RULE_Z = -0.006;

const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

export default {
  id: 'force-extension',
  title: 'Force and extension of a spring',
  kicker: 'Required practical · Forces',
  levels: ['GCSE', 'A-level'],
  reference: 'Hooke\'s law',
  summary: 'Hang masses on a spring, measure how far it stretches, and use a graph to find the spring constant.',
  aim: 'To investigate how the extension of a spring depends on the force applied to it, and to find the spring constant <i>k</i>.',
  apparatus: [
    { id: 'clampStand', qty: 2, label: 'Clamp stands, bosses and clamps' },
    { id: 'spring', label: 'Spring with pointer' },
    { id: 'metreRule' },
    { id: 'massHanger', label: '100 g mass hanger' },
    { id: 'slottedMasses', label: '100 g slotted masses' },
    { id: 'setSquare' },
    { id: 'goggles' },
  ],
  variables: {
    independent: 'The force (weight) on the spring, changed by adding 100 g masses.',
    dependent: 'The extension of the spring.',
    control: ['the same spring', 'the pointer position on the spring', 'reading from the same position, at eye level'],
  },
  safety: [
    'Wear safety goggles — an overstretched spring can snap or fly off.',
    'Clamp the stand to the bench (or put a heavy weight on its base) so it cannot topple.',
    'Keep your feet out from under the hanging masses; a tray of sand underneath catches anything that falls.',
  ],
  theory: `<p>Hooke's law says the extension <i>e</i> of a spring is directly proportional to the force <i>F</i> on it, as long as the limit of proportionality is not passed:</p>
    <p style="text-align:center;font-size:18px;color:var(--ink)"><b>F = k e</b></p>
    <p>where <i>k</i> is the spring constant in N/m. A stiffer spring has a larger <i>k</i>. The weight of a mass is <i>W = m g</i>, with <i>g</i> = 9.8 N/kg.</p>`,
  overview: { position: [0.8, 1.75, 2.0], target: [0.06, 1.38, 0] },

  results: {
    key: 'mass',
    columns: [
      { key: 'mass', label: 'Mass (g)' },
      { key: 'force', label: 'Force (N)', calc: (r) => (r.mass / 1000) * G, format: (v) => v.toFixed(2) },
      { key: 'reading', label: 'Pointer reading (mm)' },
      { key: 'extension', label: 'Extension (mm)', calc: (r, rows) => { const z = rows.find((x) => x.mass === 0); return z ? r.reading - z.reading : NaN; } },
    ],
  },
  graph: {
    x: { key: 'extension', label: 'Extension e (m)', scale: 0.001 },
    y: { key: 'force', label: 'Force F (N)' },
    describe: (fit, rows) => {
      if (!fit) return '<span class="muted">You need at least two readings (including the original length) to draw a line.</span>';
      return `Gradient of best-fit line: <b>k = ${fit.gradient.toFixed(1)} N/m</b> &nbsp;<span class="muted">(from ${fit.n} points)</span>`;
    },
  },

  setup({ add, Y, lab }) {
    const k = 22 + Math.random() * 8; // every student gets a slightly different spring
    const s = { k, loads: 0, settled: true, osc: null };

    s.springStand = add('clampStand', { rodHeight: 1.0, clamps: [{ height: CLAMP_H, angle: 0, reach: 0.18 }] }, [SPRING_X - 0.2, 0, SPRING_Z]);
    s.ruleStand = add('clampStand', { rodHeight: 1.0, clamps: [{ height: 0.62, angle: Math.PI, reach: 0.16, grip: 'vertical' }] }, [RULE_X + 0.18, 0, RULE_Z]);
    s.rule = add('metreRule', { vertical: true }, [RULE_X, RULE_BASE, RULE_Z]);
    s.spring = add('spring', { pointer: true, pointerLength: 0.07 }, [SPRING_X, CLAMP_H - 0.004, SPRING_Z]);
    s.spring.userData.apparatusId = 'spring';
    s.hanger = add('massHanger', { masses: 0 }, [-0.25, 0.137, 0.35]);
    s.spare = add('slottedMasses', { count: 6 }, [-0.12, 0, 0.35]);
    add('setSquare', {}, [0.38, 0, 0.3], 0.4);
    add('goggles', {}, [-0.45, 0, 0.32], 0.5);

    const natural = 0.05;
    s.length = natural;
    s.target = natural;
    s.natural = natural;

    // spring physics: damped oscillation towards the target length
    s.vel = 0;
    lab.tick((dt) => {
      if (s.settled) return;
      const w = 2 * Math.PI * 1.6, gamma = 2.4;
      const acc = -w * w * (s.length - s.target) - 2 * gamma * s.vel;
      s.vel += acc * dt; s.length += s.vel * dt;
      if (Math.abs(s.length - s.target) < 0.0002 && Math.abs(s.vel) < 0.002) {
        s.length = s.target; s.vel = 0; s.settled = true;
        s.onSettle?.();
      }
      applyLength(s, Y);
    });
    applyLength(s, Y);
    return s;
  },

  steps: [
    {
      title: 'Set up the clamp stand and spring',
      view: { position: [0.42, 1.9, 0.75], target: [-0.02, 1.62, 0] },
      highlight: ['springStand', 'spring'],
      body: `<p>Clamp a stand to the bench and hang the spring from the clamp so that it hangs freely, without touching the stand.</p>
        <p>A thin pointer (a straw or wire) is taped horizontally to the bottom of the spring. You will read its position against a metre rule.</p>
        <div class="callout safety"><strong>Safety</strong>Put a G-clamp or heavy weight on the base so the stand cannot topple when masses are added.</div>`,
    },
    {
      title: 'Clamp the metre rule next to the spring',
      view: { position: [0.55, 1.55, 0.9], target: [0.1, 1.4, 0] },
      highlight: ['rule', 'ruleStand'],
      body: `<p>Use a second clamp stand to hold the metre rule <b>vertically</b>, right next to the spring, with the zero end at the top.</p>
        <p>The pointer should almost touch the scale so you can read it clearly.</p>
        <div class="callout tip"><strong>Check it is vertical</strong>Stand a set square on the bench against the rule. If the rule is tilted, your readings of the pointer will be wrong.</div>`,
    },
    {
      title: 'Measure the original length',
      view: (s, lab) => eyeLevelView(s, lab),
      highlight: ['spring'],
      body: (s) => `<p>Before adding any masses, read the position of the pointer on the metre rule. This is the reading for <b>zero force</b>.</p>
        <div class="callout tip"><strong>Avoid parallax error</strong>Get your eye level with the pointer and look straight at the scale. Looking from above or below makes the reading appear to shift.</div>
        <p>The camera has moved to eye level. Press <b>Take reading</b> to record the pointer position.</p>`,
      actions: [
        {
          label: 'Take reading', primary: true,
          enabled: (s) => s.loads === 0,
          run: (s, ctx) => takeReading(s, ctx),
        },
      ],
      status: (s, ctx) => (ctx.rows.some((r) => r.mass === 0) ? '✓ Original reading recorded.' : s.loads > 0 ? 'Remove the masses first (go to the next step and press “Remove all”).' : ''),
      show: ['table'],
    },
    {
      title: 'Add masses and take readings',
      view: { position: [0.55, 1.6, 1.25], target: [0.06, 1.42, 0] },
      highlight: ['hanger'],
      body: `<p>Hang the 100 g mass hanger on the spring. Wait for it to stop bouncing, then read the pointer at eye level.</p>
        <p>Add one 100 g slotted mass at a time, taking a reading after each, until the hanger holds 700 g in total.</p>
        <div class="callout tip"><strong>Good practice</strong>Turn each slotted mass so its slot faces a different way, so the masses do not slide off.</div>`,
      actions: [
        {
          label: (s) => (s.loads === 0 ? 'Hang the mass hanger (100 g)' : 'Add a 100 g mass'), primary: true,
          enabled: (s) => s.loads < MAX_LOADS && s.settled,
          run: (s, ctx) => setLoads(s, ctx, s.loads + 1),
        },
        {
          label: 'Take reading',
          enabled: (s, ctx) => s.settled && !ctx.rows.some((r) => r.mass === s.loads * MASS_STEP),
          run: (s, ctx) => takeReading(s, ctx),
        },
        {
          label: 'Remove all',
          enabled: (s) => s.loads > 0 && s.settled,
          run: (s, ctx) => setLoads(s, ctx, 0),
        },
      ],
      status: (s, ctx) => {
        if (!s.settled) return 'The spring is still bouncing… wait for it to stop.';
        const load = s.loads * MASS_STEP;
        if (!ctx.rows.some((r) => r.mass === 0)) return 'Tip: go back a step and record the original reading first.';
        if (ctx.rows.some((r) => r.mass === load)) return s.loads >= MAX_LOADS ? '✓ All readings taken. Go on to the next step.' : `✓ Reading for ${load} g recorded. Add the next mass.`;
        return `Load on the spring: ${load} g. Take a reading.`;
      },
      show: ['table'],
      onLeave: (s, ctx) => ctx.hideBubble(),
    },
    {
      title: 'Calculate the extensions',
      view: { position: [0.8, 1.75, 2.0], target: [0.06, 1.38, 0] },
      body: `<p>The <b>extension</b> is how much longer the spring is than its original length:</p>
        <p style="text-align:center;font-size:16px;color:var(--ink)"><b>extension = pointer reading − original reading</b></p>
        <p>The <b>force</b> on the spring is the weight of the masses: <i>W = m g</i>. Remember to convert grams to kilograms: 100 g = 0.1 kg, so the force is 0.1 × 9.8 = 0.98 N.</p>
        <p>The table below has worked these out from your readings. Check one or two yourself.</p>`,
      show: ['table'],
    },
    {
      title: 'Plot a graph of force against extension',
      body: `<p>Plot <b>force</b> on the y-axis against <b>extension</b> (in metres) on the x-axis, then draw a straight line of best fit.</p>
        <p>The gradient of the line is the spring constant <i>k</i>, because <i>F = k e</i>.</p>`,
      show: ['graph'],
    },
    {
      title: 'Conclusion and evaluation',
      body: (s, ctx) => {
        const fit = ctx.fit();
        const k = fit ? fit.gradient.toFixed(1) : null;
        return `${k ? `<div class="callout ok"><strong>Your result</strong>Spring constant k ≈ ${k} N/m</div>` : '<div class="callout tip">Take your readings in the earlier steps to get a value for k.</div>'}
          <h3>Conclusion</h3>
          <p>The graph is a straight line through the origin, so the extension is <b>directly proportional</b> to the force — the spring obeys Hooke's law over this range.</p>
          <h3>Evaluation</h3>
          <ul>
            <li><b>Random error:</b> reading the pointer is uncertain to about ±1 mm. Repeating the experiment and averaging reduces this.</li>
            <li><b>Systematic error:</b> a rule that is not vertical, or reading from above the pointer (parallax), shifts every reading.</li>
            <li><b>Check for permanent stretch:</b> remove the masses one at a time, taking readings on the way down. If the readings don't match, the spring went past its elastic limit.</li>
          </ul>
          <h3>Going further (A-level)</h3>
          <p>Replace the spring with a long wire and a vernier scale to find the <b>Young modulus</b>: stress ÷ strain = (F/A) ÷ (e/L).</p>`;
      },
    },
  ],
};

// ---------------------------------------------------------------- helpers

function ruleTopY(Y) { return Y + RULE_BASE + RULE_LEN; }

function pointerWorld(s) {
  const v = new THREE.Vector3(0.07, s.spring.userData.pointerY(), 0);
  return s.spring.localToWorld(v);
}

/** Pointer reading in mm (true value). */
function trueReading(s, Y) {
  return (ruleTopY(Y) - (s.spring.position.y + s.spring.userData.pointerY())) * 1000;
}

function applyLength(s, Y) {
  s.spring.userData.setLength(s.length);
  if (s.loads > 0) {
    const bottom = s.spring.position.y + s.spring.userData.bottom();
    s.hanger.position.set(SPRING_X, bottom, SPRING_Z);
  }
}

function eyeLevelView(s) {
  const p = pointerWorld(s);
  return { position: [p.x - 0.02, p.y, p.z + 0.32], target: [p.x, p.y, p.z] };
}

function setLoads(s, ctx, n) {
  const { Y } = ctx;
  ctx.hideBubble();
  const wasEmpty = s.loads === 0;
  s.loads = n;
  if (n === 0) {
    s.hanger.position.set(-0.25, Y + 0.137, 0.35);
    s.hanger.userData.setMasses(0);
    s.spare.visible = true;
  } else {
    s.hanger.userData.setMasses(n - 1);
    s.spare.children.forEach((d, i) => { d.visible = i < 6 - (n - 1); });
  }
  const force = ((n * MASS_STEP) / 1000) * G;
  s.target = s.natural + force / s.k;
  s.settled = false;
  if (wasEmpty && n > 0) { s.vel = 0; }
  s.onSettle = () => ctx.refresh();
  applyLength(s, Y);
}

function takeReading(s, ctx) {
  const truth = trueReading(s, ctx.Y);
  const reading = Math.round(truth + gauss() * 0.5);
  const mass = s.loads * MASS_STEP;
  ctx.bubble(`${reading} mm`, pointerWorld(s).add(new THREE.Vector3(0.075, 0.004, 0))); // to the right of the rule
  ctx.record({ mass, reading });
  ctx.toast(`Recorded: ${mass} g → pointer at ${reading} mm`);
}
