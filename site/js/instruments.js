// Close-up views of measuring instruments. The student works the instrument, reads the scale and types the reading.
// The app never shows the number: it only says whether the reading is right and, if not, what might have gone wrong.
import { $, $$, esc } from './ui.js';
import { hangingMass, BEHAVIOURS } from './sim/behaviours.js';

const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r2 = (v) => Math.round(v * 100) / 100;
const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;

// ------------------------------------------------------------- micrometer
/** Things on the bench that fit between the jaws, with their true size in mm. */
export function micObjects(w) {
  const out = [['none', 'Nothing (to check the zero)', 0, 0]];
  if (w.find('resistanceWire')) out.push(['resistanceWire', 'Resistance wire', 0.274, 0.004]);
  if (w.find('youngModulusRig')) out.push(['youngModulusRig', 'Wire under test', 0.152, 0.003]);
  if (w.find('viscosityTube')) [2, 3, 4, 5].forEach((d, i) => out.push([`ball${d}`, `Ball bearing ${'ABCD'[i]}`, d, 0.003]));
  const ab = w.find('absorber');
  if (ab && ab.state.mm > 0 && ab.state.mm <= 20) out.push(['absorber', 'Absorber sheets', ab.state.mm, 0.01]);
  return out;
}

/** Mean diameter in mm from the student's own readings, corrected for the zero error they found. Null if not measured. */
export function micResult(w, key) {
  const m = w.find('micrometer'), log = m?.state.log || {};
  if (!log[key]?.length) return null;
  return { d: avg(log[key]) - (log.none?.length ? avg(log.none) : 0), n: log[key].length, zero: !!log.none?.length };
}

/** For guided steps: true, or what to do next. */
export function micCheck(w, key, what, times = 3) {
  const m = w.find('micrometer');
  if (!m) return 'Get the micrometer out.';
  const log = m.state.log || {};
  if (!log.none?.length) return 'Click the micrometer, choose “Use the micrometer”, and check its zero first.';
  const n = log[key]?.length || 0;
  if (n < times) return n ? `Good. Take ${times - n} more reading${times - n > 1 ? 's' : ''} of ${what}${times > 1 ? ', each at a new place' : ''}.` : `Zero checked. Now measure ${what}.`;
  return true;
}

// ------------------------------------------------------------ other scales
const thermo = (get) => ({ id: 'T', name: 'Temperature', unit: '°C', value: get, min: -10, max: 110, minor: 1, mid: 5, major: 10, kind: 'liquid', span: 26 });
const SCALES = {
  thermometer: () => [thermo((it) => it.state.T)],
  newtonMeter: (it) => { const m = it.state.max; return [{ id: 'F', name: 'Force', unit: 'N', value: (x, w) => clamp(x.parent ? (hangingMass(w, x, 'hook') * 9.81) : 0, 0, m), min: 0, max: m, minor: m / (m <= 1 ? 100 : 50), major: m / 10, mid: m <= 1 ? 0.05 : m / 10, kind: 'pointer', down: true, span: m * 0.42 }]; },
  measuringCylinder: () => [{ id: 'V', name: 'Volume', unit: 'ml', value: (x, w) => { const o = w.occupant(x, 'sink'); return Math.min(100, x.state.V + (o && x.state.V > 0 ? BEHAVIOURS[o.type].volume || 0 : 0)); }, min: 0, max: 100, minor: 1, mid: 5, major: 10, kind: 'meniscus', span: 24, parallax: 1.8 }],
  boylesApparatus: () => [
    { id: 'p', name: 'Pressure', unit: 'kPa', value: (it) => it.state.p, min: 0, max: 400, minor: 10, mid: 50, major: 100, kind: 'dial' },
    { id: 'V', name: 'Volume of air', unit: 'cm³', value: (it) => it.state.V ?? 40, min: 0, max: 50, minor: 1, mid: 5, major: 5, kind: 'oil', down: true, span: 16 },
  ],
  charlesApparatus: () => [thermo((it) => it.state.water), { id: 'L', name: 'Length of air', unit: 'mm', value: (it) => (60 * (it.state.gas + 273.15)) / 293.15, min: 0, max: 150, minor: 1, mid: 5, major: 10, kind: 'bead', span: 26 }],
  pressureLaw: () => [{ id: 'p', name: 'Pressure', unit: 'kPa', value: (it) => (101.3 * (it.state.gas + 273.15)) / 293.15, min: 80, max: 140, minor: 1, mid: 5, major: 10, kind: 'dial' }, thermo((it) => it.state.water)],
  resistanceWire: () => [{ id: 'L', name: 'Position of the clip', unit: 'mm', value: (it) => it.state.L * 1000, min: 0, max: 1000, minor: 1, mid: 5, major: 10, kind: 'clip', flat: true, span: 46 }],
  youngModulusRig: () => [{ id: 'x', name: 'Marker', unit: 'mm', value: (it) => 100 + (it.state.ext || 0) * 1000, min: 0, max: 300, minor: 1, mid: 5, major: 10, kind: 'clip', flat: true, span: 30, parallax: 2.2 }],
  viscosityTube: () => [['bandA', 'Upper band'], ['bandB', 'Lower band']].map(([k, name]) => ({ id: k, name, unit: 'mm', value: (it) => (it.state[k] - 0.017) * 1000, min: 0, max: 600, minor: 1, mid: 5, major: 10, kind: 'band', span: 34, parallax: 2 })),
  metalCube: () => [['a', 'Length', 20], ['b', 'Width', 70], ['c', 'Height', 40]].map(([id, name, from]) => ({ id, name, unit: 'mm', value: () => 30, from, min: 0, max: 300, minor: 1, mid: 5, major: 10, kind: 'block', flat: true, span: 56, needs: 'ruler30', needsName: 'a 30 cm ruler' })),
  pendulum: () => [{ id: 'L', name: 'Length', unit: 'mm', value: (it) => it.state.L * 1000, min: 0, max: 1000, minor: 1, mid: 5, major: 10, kind: 'bob', down: true, span: 40, needs: 'metreRule', note: 'The zero of the metre rule is level with the bottom of the cork pads. Read the middle of the bob.' }],
};
const ACTION = { micrometer: 'Use the micrometer', resistanceWire: 'Read the rule', youngModulusRig: 'Read the marker', pendulum: 'Measure the length', metalCube: 'Measure its sides', viscosityTube: 'Read the bands', thermometer: 'Read the thermometer', measuringCylinder: 'Read the volume', newtonMeter: 'Read the newton meter' };

export const instrumentAction = (it) => (it.type === 'micrometer' || SCALES[it.type] ? ACTION[it.type] || 'Read the scales' : null);

const W = 520, H = 300;
const line = (x1, y1, x2, y2, w = 1.4, c = '#1b2733') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`;
const label = (x, y, t, size = 17, anchor = 'middle', c = '#1b2733') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" fill="${c}" font-weight="600">${t}</text>`;
const tidy = (v) => String(+v.toFixed(4));

export class Instruments {
  constructor({ world, el, mode, onChange }) {
    Object.assign(this, { world, el, mode, onChange });
    this.item = null;
    setInterval(() => { if (this.item && this.item.type !== 'micrometer') this.draw(); }, 200);
  }

  get open() { return !!this.item; }

  show(it) {
    this.close();
    this.item = it;
    this.back = document.activeElement;
    this.tries = 0; this.part = 0; this.eye = 0;
    if (it.type === 'micrometer') this.startMic(); else this.startScale();
    this.el.hidden = false;
    $('.close', this.el).onclick = () => this.close();
    this.el.onkeydown = (e) => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } };
    $('h2', this.el).focus();
  }

  close() {
    if (!this.item) return;
    cancelAnimationFrame(this.raf);
    this.item = null;
    this.el.hidden = true;
    const waiting = this.onSeated; this.onSeated = null; waiting?.(); // let a demo carry on without the close-up
    this.back?.isConnected && this.back.focus?.();
  }

  frame({ title, pick, controls, help, unit, log = '' }) {
    this.el.innerHTML = `<button type="button" class="close" aria-label="Close">&times;</button>
      <h2 tabindex="-1">${esc(title)}</h2>
      <div class="ins-pick">${pick}</div>
      <svg class="ins-view" viewBox="0 0 ${W} ${H}" role="img" aria-label="Close-up of the instrument. Read the scale."></svg>
      <div class="ins-controls">${controls}</div>
      <form class="ins-read"><label>Your reading <input type="text" inputmode="text" autocomplete="off" size="8" aria-describedby="ins-say"> ${esc(unit)}</label><button class="btn primary">${this.mode() === 'independent' ? 'Write it down' : 'Check my reading'}</button></form>
      <p class="ins-say" id="ins-say" aria-live="polite"></p>
      ${log}
      <details class="ins-help"><summary>How to read it</summary>${help}</details>`;
    this.svg = $('.ins-view', this.el);
    $('form', this.el).onsubmit = (e) => { e.preventDefault(); this.submit($('form input', this.el).value); };
  }

  say(html, kind = '') { const p = $('.ins-say', this.el); p.className = `ins-say ${kind}`; p.innerHTML = html; }
  number(text) { const t = text.trim().replace(',', '.').replace(/[−–]/g, '-'); return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN; }
  submit(text) {
    const v = this.number(text);
    if (!Number.isFinite(v)) { this.say('Type a number, such as 12.5.'); return; }
    if (this.item.type === 'micrometer') this.checkMic(v); else this.checkScale(v, text);
  }

  // ------------------------------------------------------------ micrometer
  startMic() {
    const s = this.item.state;
    s.zero ??= [-0.03, -0.02, 0.02, 0.03, 0.04][Math.floor(Math.random() * 5)]; // every instrument has its own zero error
    s.log ||= {};
    const objs = micObjects(this.world);
    if (!objs.some((o) => o[0] === s.in)) s.in = 'none';
    this.frame({
      title: 'Micrometer screw gauge', unit: 'mm',
      pick: `<label>Between the jaws <select>${objs.map(([id, n]) => `<option value="${id}" ${id === s.in ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`,
      controls: `<button type="button" class="btn sm" data-t="1">Open</button><button type="button" class="btn sm" data-t="-1">Close</button><button type="button" class="btn sm primary" data-ratchet>Turn the ratchet</button><button type="button" class="btn sm" data-move>New place</button>`,
      log: '<p class="ins-log"></p>',
      help: `<ol><li>Check the zero: close the empty jaws with the ratchet and read the scale. This is the <b>zero error</b>.</li>
        <li>Put the object in, and turn the ratchet until it clicks. The ratchet gives the same gentle squeeze every time.</li>
        <li>Read the <b>sleeve</b>: the last mark you can see. Marks above the line are whole millimetres; marks below are the half millimetres between them.</li>
        <li>Read the <b>thimble</b>: the mark level with the line, in hundredths of a millimetre (0.01 mm).</li>
        <li>Add them. For example, 5.5 on the sleeve and 28 on the thimble is 5.5 + 0.28 = 5.78 mm.</li>
        <li>If the thimble stops just short of 0 when the jaws are closed, count back from 0: 48 means −0.02 mm.</li></ol>`,
    });
    $('select', this.el).onchange = (e) => { s.in = e.target.value; this.place(); this.gap = this.size + 1.2; this.drawMic(); this.say(s.in === 'none' ? 'The jaws are empty. Turn the ratchet to close them.' : 'It’s in the jaws. Turn the ratchet to close them onto it.'); };
    $$('[data-t]', this.el).forEach((b) => {
      const stop = () => { this.turning = 0; };
      b.onpointerdown = () => { this.turning = +b.dataset.t; this.spin(); };
      b.onpointerup = b.onpointerleave = b.onpointercancel = stop;
      b.onclick = (e) => { if (e.detail === 0) this.turn(+b.dataset.t * 0.05); }; // keyboard
    });
    $('[data-ratchet]', this.el).onclick = () => this.ratchet();
    $('[data-move]', this.el).onclick = () => { this.place(); this.gap = Math.max(this.gap, this.size + 0.6); this.drawMic(); this.say(s.in === 'none' ? 'The jaws are empty.' : 'Jaws opened and moved to a new place. Turn the ratchet to close them.'); };
    // drag the thimble up or down to turn it
    this.svg.onpointerdown = (e) => { this.svg.setPointerCapture(e.pointerId); this.grab = e.clientY; };
    this.svg.onpointermove = (e) => { if (this.grab == null) return; this.turn((e.clientY - this.grab) * 0.0016); this.grab = e.clientY; };
    this.svg.onpointerup = this.svg.onpointercancel = () => { this.grab = null; };
    this.svg.onwheel = (e) => { e.preventDefault(); this.turn(-Math.sign(e.deltaY) * 0.02); };
    this.place(); this.gap = this.size + 1.2;
    this.drawMic(); this.drawLog();
    this.say(s.log.none?.length ? 'Choose what to measure, then turn the ratchet.' : 'Start with empty jaws to find the zero error. Turn the ratchet to close them.');
  }

  /** Wires aren't perfectly even, so each new place is slightly different. */
  place() {
    const [id,, d, vary] = micObjects(this.world).find((o) => o[0] === this.item.state.in);
    this.size = id === 'none' ? 0 : Math.max(0.01, d + gauss() * vary);
    this.seated = false; this.done = false; this.tries = 0;
    $('form input', this.el).value = '';
  }

  turn(mm) {
    if (!this.item) return;
    this.seated = false;
    const floor = this.size - (this.size ? 0.04 : 0.02);
    this.gap = clamp(this.gap + mm, floor, 25);
    if (this.gap <= floor + 1e-6) this.say('That’s too tight: you’re squashing it. Open the jaws a little and use the ratchet.', 'bad');
    this.drawMic();
  }

  spin(last = performance.now()) {
    if (!this.turning || !this.item) return;
    const now = performance.now();
    this.turn(this.turning * Math.min(0.1, (now - last) / 1000) * 0.7);
    this.raf = requestAnimationFrame(() => this.spin(now));
  }

  ratchet(done) {
    cancelAnimationFrame(this.raf);
    if (this.gap < this.size) this.gap = this.size + 0.05;
    this.onSeated = done;
    let last = performance.now();
    const tick = () => {
      if (!this.item) return;
      const now = performance.now(), dt = Math.min(0.25, (now - last) / 1000 + 0.001), left = this.gap - this.size; last = now;
      const next = left * Math.exp(-dt * 9) - dt * 0.25; // the same speed however slow the computer is
      this.gap = next < 0.002 ? this.size : this.size + next;
      this.drawMic();
      if (this.gap > this.size) { this.raf = requestAnimationFrame(tick); return; }
      this.seated = true;
      this.say('Click, click. The jaws are closed properly. What does it read?');
      if (!done) $('form input', this.el).focus();
      this.onSeated = null;
      done?.();
    };
    tick();
  }

  get micReading() { return r2(Math.max(0, this.gap) + this.item.state.zero); }

  checkMic(v) {
    const s = this.item.state, t = this.micReading, off = v - t, near = (a) => Math.abs(off - a) < 0.0151;
    if (!this.seated) { this.say('The jaws aren’t closed on anything yet. Turn the ratchet until it clicks.', 'bad'); return; }
    if (this.done) { this.say('You’ve written that one down. Choose “New place” for another reading.'); return; }
    const keep = () => { (s.log[s.in] ||= []).push(v); this.done = true; this.drawLog(); this.world.changed('state'); this.onChange?.(); };
    const next = s.in === 'none' ? ' Now choose the object to measure.' : s.in.startsWith('ball') ? ' Choose the next ball, or a new place on this one.' : ' Choose “New place” and measure it again.';
    if (this.mode() === 'independent') { keep(); this.say(`Written down: ${v.toFixed(2)} mm.${next}`); return; }
    if (Math.abs(off) < 0.0101) {
      keep();
      this.say(s.in === 'none' ? `Right: the zero error is <b>${v.toFixed(2)} mm</b>. It gets taken off every reading you make with this micrometer.${next}` : `Right, <b>${v.toFixed(2)} mm</b>.${next}`, 'good');
      return;
    }
    this.tries += 1;
    let why = 'Not quite. Read the last mark showing on the sleeve first, then add the thimble mark that is level with the line.';
    if (t < 0 && near(0.5)) why = 'The thimble has stopped just short of 0, so this is a <b>negative</b> zero error. Count back from 0.';
    else if (near(-0.5)) why = 'Look below the line on the sleeve: there’s a half-millimetre mark showing. You’ve missed 0.5 mm.';
    else if (near(0.5)) why = 'You’ve added an extra 0.5 mm. Is that half-millimetre mark really uncovered by the thimble?';
    else if (Math.abs(v - t * 100) < 1.1 && v) why = 'The thimble is marked in <b>hundredths</b> of a millimetre, so 28 on it means 0.28 mm.';
    else if (Math.abs(v - t * 10) < 0.12 && v) why = 'Check the decimal point. Each thimble mark is 0.01 mm.';
    else if (t < 0 && Math.abs(v + t) < 0.0101) why = 'Right size, wrong sign. The thimble hasn’t reached 0, so it’s reading below zero.';
    else if (Math.abs(off) < 0.06) why = 'Very close. Look again at which thimble mark is level with the line, and count in ones from the nearest number.';
    else if (Math.abs(off - Math.round(off)) < 0.0151) why = 'The thimble part is right, but count the whole millimetres on the sleeve again.';
    if (this.tries >= 3) why += ` <button type="button" class="btn sm" data-tell>Talk me through this one</button>`;
    this.say(why, 'bad');
    const b = $('[data-tell]', this.el); if (b) b.onclick = () => this.tellMic();
  }

  explainMic() {
    const t = this.micReading;
    if (t < 0) return `The thimble reads ${Math.round((t + 0.5) * 100)}, which is ${Math.round(-t * 100)} below 0, so the reading is <b>${t.toFixed(2).replace('-', '−')} mm</b>.`;
    const half = Math.floor(t / 0.5 + 1e-6) * 0.5, th = Math.round((t - half) * 100);
    return `Sleeve ${half.toFixed(1)} mm, thimble ${th} (0.${String(th).padStart(2, '0')} mm), so the reading is <b>${t.toFixed(2)} mm</b>.`;
  }

  tellMic() { this.done = true; this.say(`${this.explainMic()} Now try one yourself: choose “New place”.`); }

  drawLog() {
    const log = this.item.state.log, names = Object.fromEntries(micObjects(this.world).map((o) => [o[0], o[1]]));
    const rows = Object.entries(log).filter(([k, v]) => v.length && names[k]).map(([k, v]) => `${k === 'none' ? 'Zero' : esc(names[k])}: ${v.map((x) => x.toFixed(2)).join(', ')} mm`);
    $('.ins-log', this.el).innerHTML = rows.join('<br>');
  }

  drawMic() {
    const r = this.gap + this.item.state.zero;
    const cy = 196, edge = 330, px = 27, R = 88; // the thimble's edge stays put and the sleeve slides under it
    let s = '<rect width="520" height="300" fill="#eef2f6"/>';
    // the jaws, greatly enlarged
    const k = Math.min(34, 60 / Math.max(this.size, 0.1)), jx = 96, w = clamp(this.gap * k, 0, 190), d = this.size * k, ow = clamp(d, 0, 180);
    s += `<rect x="20" y="30" width="${jx - 20}" height="62" rx="3" fill="#aeb7c1"/><rect x="${jx + w}" y="30" width="${Math.max(0, 330 - jx - w)}" height="62" rx="3" fill="#aeb7c1"/>`;
    if (this.size) s += ow > 40 ? `<circle cx="${jx + ow / 2}" cy="61" r="${ow / 2}" fill="#dfe5ea" stroke="#78838f" stroke-width="1.5"/>` : `<circle cx="${jx + ow / 2}" cy="61" r="${Math.max(1.5, ow / 2)}" fill="#c98d4b"/>`;
    s += label(20, 14, 'The jaws, enlarged', 13, 'start', '#5a6a7b');
    // sleeve
    s += `<rect x="0" y="${cy - 44}" width="${edge}" height="88" fill="#f8fafb"/>${line(0, cy - 44, edge, cy - 44, 1, '#9aa6b2')}${line(0, cy + 44, edge, cy + 44, 1, '#9aa6b2')}`;
    s += line(Math.max(0, edge - r * px - 6), cy, edge, cy, 2);
    for (let h = 0; h <= 50; h++) {
      const mm = h / 2, x = edge - (r - mm) * px;
      if (x < -2 || x > edge + 0.4) continue;
      if (h % 2) s += line(x, cy, x, cy + 17, 1.8);
      else { s += line(x, cy, x, cy - (mm % 5 ? 15 : 22), 1.8); if (mm % 5 === 0) s += label(x, cy - 32, mm, 17); }
    }
    // thimble: 50 divisions round, 0.5 mm per turn
    s += `<path d="M${edge} ${cy - R} L${edge + 26} ${cy - R - 8} H520 V${cy + R + 8} H${edge + 26} L${edge} ${cy + R} Z" fill="#c3cad2"/><rect x="${edge + 130}" y="${cy - R - 8}" width="60" height="${2 * R + 16}" fill="#a3adb8"/>${line(edge, cy - R, edge, cy + R, 1.5, '#69757f')}`;
    const div = ((((r % 0.5) + 0.5) % 0.5) / 0.01);
    for (let n = 0; n < 50; n++) {
      let a = n - div; if (a > 25) a -= 50; if (a < -25) a += 50;
      const th = (a * 2 * Math.PI) / 50;
      if (Math.abs(th) > 1.35) continue;
      const y = cy - R * Math.sin(th), big = n % 5 === 0, fade = Math.cos(th);
      s += `<g opacity="${(0.25 + 0.75 * fade).toFixed(2)}">${line(edge, y, edge + (big ? 34 : 20), y, 1.8)}${big ? label(edge + 54, y, n, 17 * Math.max(0.5, fade)) : ''}</g>`;
    }
    this.svg.innerHTML = s;
  }

  // ---------------------------------------------------------- simple scales
  startScale() {
    const it = this.item, list = SCALES[it.type](it), sc = (this.scale = list[this.part]);
    const lacks = sc.needs && !this.world.find(sc.needs);
    this.eye = sc.parallax ? (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.4) : 0;
    this.frame({
      title: it.def.name, unit: sc.unit,
      pick: list.length > 1 ? `<div class="seg" role="group" aria-label="Scale">${list.map((x, i) => `<button type="button" data-part="${i}" aria-pressed="${i === this.part}">${esc(x.name)}</button>`).join('')}</div>` : `<span class="muted">${esc(sc.note || sc.name)}</span>`,
      controls: sc.parallax ? `<label class="ins-eye">Move your eye <input type="range" min="-1" max="1" step="0.02" value="${this.eye}" aria-label="Move your eye"></label>` : '',
      help: `<ol>${sc.parallax ? `<li>${sc.kind === 'meniscus' ? 'Get your eye level with the surface. When it looks like a line rather than an oval, you are level. Read the <b>bottom</b> of the curve.' : 'Look straight at it. When the pointer hides its own shadow, you are lined up and there is no parallax error.'}</li>` : ''}
        ${sc.from ? '<li>Read the scale at <b>both</b> ends, then subtract. Starting from a whole number avoids using the worn end of the ruler.</li>' : ''}<li>Find the numbers either side${sc.kind === 'dial' ? ' of the needle' : ''}.</li><li>Work out what one small division is worth: share the gap between two numbers by the number of divisions.</li>
        <li>Count on from the lower number. If it’s between two marks, give the nearer one or the half.</li></ol>`,
    });
    $$('[data-part]', this.el).forEach((b) => { b.onclick = () => { this.part = +b.dataset.part; this.tries = 0; this.startScale(); $('.close', this.el).onclick = () => this.close(); }; });
    const eye = $('.ins-eye input', this.el); if (eye) eye.oninput = () => { this.eye = +eye.value; this.draw(); };
    if (lacks) { this.svg.setAttribute('hidden', ''); $('form', this.el).hidden = true; this.say(`You need ${sc.needsName || 'a metre rule'} on the bench to measure this.`, 'bad'); this.scale = null; return; }
    this.draw();
  }

  seen() { const s = this.scale; return s.value(this.item, this.world) + (s.parallax ? this.eye * s.parallax * s.minor : 0); }

  checkScale(v, text) {
    const s = this.scale, t = this.seen(), real = s.value(this.item, this.world), tol = s.minor * 0.55;
    if (this.mode() === 'independent') { this.say(`Written down: ${esc(text.trim())} ${s.unit}. Put it in your results table.`); return; }
    const level = Math.abs(this.eye) < 0.12;
    if (Math.abs(v - real) <= tol && (level || !s.parallax)) { this.tries = 0; this.say(`Right, <b>${esc(text.trim())} ${s.unit}</b>. Put it in your results table.`, 'good'); return; }
    if (!level && s.parallax) { this.say(s.kind === 'meniscus' ? 'You’re looking at the surface from an angle, so the reading is off. Move your eye until the surface looks like a line.' : 'You’re looking from one side, which gives a parallax error. Move your eye until the pointer covers its shadow.', 'bad'); return; }
    this.tries += 1;
    const step = (s.major / s.minor), small = tidy(s.minor);
    let why = `Not quite. Between two numbers there are ${step} small divisions, so each one is worth ${small} ${s.unit}.`;
    if (s.from && Math.abs(v - real - s.from) <= tol) why = 'That’s the reading at the right-hand end, but the block doesn’t start at 0. Take away the reading at the left-hand end.';
    else if (Math.abs(v * 10 - real) <= s.minor * 0.6 && s.unit === 'mm') why = 'That’s the right number in centimetres. The answer here is in <b>millimetres</b>.';
    else if (Math.abs(v - real) <= s.minor * 1.6) why = `Very close: you’re one small division out. Each division is ${small} ${s.unit}.`;
    else if (s.down && Math.abs((Math.floor(real / s.major) * s.major) - (real - Math.floor(real / s.major) * s.major) + s.major - v) < tol) why = 'Check which way the numbers go: this scale increases downwards.';
    if (this.tries >= 3 && !s.from) { const lo = Math.floor(real / s.major + 1e-6) * s.major; why += ` Start at ${tidy(lo)} and count ${tidy(Math.round((real - lo) / s.minor * 2) / 2)} divisions on.`; }
    this.say(why, 'bad');
  }

  draw() { if (this.scale && this.item) this.svg.innerHTML = this.scale.kind === 'dial' ? this.dial() : this.linear(); }

  dial() {
    const s = this.scale, cx = 260, cy = 152, R = 136, a0 = Math.PI * 0.75, sweep = Math.PI * 1.5;
    const at = (v, r) => { const a = a0 + ((v - s.min) / (s.max - s.min)) * sweep; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    let g = `<rect width="520" height="300" fill="#eef2f6"/><circle cx="${cx}" cy="${cy}" r="${R + 8}" fill="#fff" stroke="#a6b0bb" stroke-width="7"/>`;
    for (let i = 0; i <= Math.round((s.max - s.min) / s.minor); i++) {
      const v = s.min + i * s.minor, big = Math.abs(v / s.major - Math.round(v / s.major)) < 1e-6, mid = Math.abs(v / s.mid - Math.round(v / s.mid)) < 1e-6;
      g += line(...at(v, R), ...at(v, R - (big ? 24 : mid ? 17 : 11)), big ? 2.6 : 1.4);
      if (big) g += label(...at(v, R - 42), tidy(v), 17);
    }
    const [x, y] = at(clamp(s.value(this.item, this.world), s.min, s.max), R - 14);
    return `${g}${label(cx, cy + 62, s.unit, 16)}${line(cx, cy, x, y, 3, '#c0392b')}<circle cx="${cx}" cy="${cy}" r="8" fill="#26323f"/>`;
  }

  linear() {
    const s = this.scale, v = s.value(this.item, this.world), shown = this.seen(), flat = !!s.flat;
    const len = flat ? W : H, px = len / s.span;
    // keep the view still while the value drifts a little, with a labelled mark always in sight
    const mid = s.from ? s.from + v / 2 : clamp(Math.round(v / s.major) * s.major, s.min + s.span * 0.35, s.max - s.span * 0.35);
    const pos = (u) => len / 2 + (u - mid) * px * (flat || s.down ? 1 : -1);
    const edge = flat ? 150 : 250; // where the scale meets the thing being measured
    let g = '<rect width="520" height="300" fill="#eef2f6"/>';
    g += flat ? `<rect y="${edge}" width="${W}" height="112" fill="#f1ddb0"/>` : `<rect x="${edge - 112}" width="112" height="${H}" fill="${s.kind === 'meniscus' ? '#e3eefb' : '#fbf6e4'}"/>`;
    for (let i = Math.round(s.min / s.minor); i <= Math.round(s.max / s.minor); i++) {
      const u = i * s.minor, p = pos(u);
      if (p < -20 || p > len + 20) continue;
      const big = Math.abs(u / s.major - Math.round(u / s.major)) < 1e-6, half = Math.abs(u / s.mid - Math.round(u / s.mid)) < 1e-6, L = big ? 40 : half ? 29 : 19;
      g += flat ? line(p, edge, p, edge + L, big ? 2.2 : 1.3) : line(edge, p, edge - L, p, big ? 2.2 : 1.3);
      if (big) g += flat ? label(p, edge + 58, tidy(u)) : label(edge - 64, p, tidy(u));
    }
    const p = pos(v), q = pos(shown), red = '#c8352b';
    switch (s.kind) {
      case 'liquid': g += `<rect x="${edge}" width="46" height="${H}" fill="#e6eef6"/><rect x="${edge + 17}" y="${p}" width="12" height="${Math.max(0, H - p)}" fill="${red}"/>`; break;
      case 'pointer': g += `<rect x="${edge - 46}" y="${p - 1.5}" width="120" height="3" fill="${red}"/><rect x="${edge + 60}" y="${p - 11}" width="60" height="22" rx="3" fill="${red}"/>`; break;
      case 'oil': g += `<rect x="${edge}" width="60" height="${H}" fill="#f3f7fa"/><rect x="${edge}" y="${p}" width="60" height="${Math.max(0, H - p)}" fill="#d9a21b"/>`; break;
      case 'bead': g += `<rect x="${edge}" width="40" height="${H}" fill="#f3f7fa"/><rect x="${edge}" y="${p - 34}" width="40" height="34" fill="#7a1f1f"/>${label(edge + 60, p - 17, 'bead', 14, 'start', '#5a6a7b')}`; break;
      case 'bob': g += `${line(edge + 70, 0, edge + 70, p, 1.5, '#69757f')}<circle cx="${edge + 70}" cy="${p}" r="62" fill="#c8a24a"/>${line(edge, p, edge + 12, p, 1, '#c8a24a')}${line(edge + 58, p, edge + 82, p, 1.5, '#6e5518')}${line(edge + 70, p - 12, edge + 70, p + 12, 1.5, '#6e5518')}`; break;
      case 'meniscus': {
        const o = Math.abs(this.eye) * 15, bow = 9;
        g += `<rect x="${edge}" width="190" height="${H}" fill="#f5f9fd"/><path d="M${edge} ${q - bow} Q${edge + 95} ${q + bow} ${edge + 190} ${q - bow} V${H} H${edge} Z" fill="#8cc4f7"/>`;
        if (o > 1.8) g += `<ellipse cx="${edge + 95}" cy="${q - (this.eye > 0 ? o * 0.4 : -o * 0.4)}" rx="95" ry="${o}" fill="#b9dcfb" stroke="#5b9bd8" stroke-width="1.5"/>`;
        else g += `<path d="M${edge} ${q - bow} Q${edge + 95} ${q + bow} ${edge + 190} ${q - bow}" fill="none" stroke="#3f86c8" stroke-width="2"/>`;
        break;
      }
      case 'block': g += `<rect x="${pos(s.from)}" y="${edge - 120}" width="${v * px}" height="120" fill="#b5852f"/>`; break;
      default: { // a marker just in front of the scale, with its shadow on the scale behind
        const shadow = '#8a7a5a', m = (c, at, w) => (flat ? `<rect x="${at - w / 2}" y="${edge - 96}" width="${w}" height="112" fill="${c}"/>` : `<rect x="${edge - 24}" y="${at - w / 2}" width="200" height="${w}" fill="${c}"/>`);
        if (s.parallax) g += m(shadow, p - (q - p) * 0.35, 3);
        g += m(s.kind === 'clip' && !s.parallax ? '#26323f' : red, q, 3);
      }
    }
    return g;
  }

  // ------------------------------------------------------------------ demo
  /** Used by demos: work the micrometer in front of the student and talk through each reading. */
  async demoMic(it, key, times, wait) {
    this.show(it);
    const s = it.state, pick = (k) => { $('select', this.el).value = k; $('select', this.el).onchange({ target: { value: k } }); };
    const one = async (k, first) => {
      if (!this.item) { // closed early: take the remaining readings quietly
        const [,, d, vary] = micObjects(this.world).find((o) => o[0] === k);
        (s.log[k] ||= []).push(r2(d + (d ? gauss() * vary : 0) + s.zero));
        return;
      }
      if (first) pick(k); else $('[data-move]', this.el).onclick();
      await wait(350);
      if (this.item) await new Promise((r) => { this.ratchet(r); });
      await wait(500);
      if (!this.item) { await one(k, first); return; }
      const v = this.micReading;
      (s.log[k] ||= []).push(v); this.done = true;
      this.drawLog(); this.say(this.explainMic());
      await wait(first ? 2600 : 1300);
    };
    try {
      if (!s.log.none?.length) await one('none', true);
      for (const k of [].concat(key)) for (let i = s.log[k]?.length || 0; i < times; i++) await one(k, i === 0);
    } finally { this.close(); this.world.changed('state'); }
  }
}
