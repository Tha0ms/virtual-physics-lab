// Close-up views of measuring instruments. The student works the instrument, reads the scale and types the reading.
// The app never shows the number: it only says whether the reading is right and, if not, what might have gone wrong.
import { $, $$, esc } from './ui.js';
import { readScale } from './stats.js';
import * as THREE from 'three';
import { hangingMass, BEHAVIOURS } from './sim/behaviours.js';
import { coilValue } from './sim/behaviours4.js';
import { COILS } from './apparatus/meters.js';
import * as cal from './calipers.js';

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
  measuringCylinder: () => [{ id: 'V', name: 'Volume', unit: 'ml', value: (x, w) => { const o = w.occupant(x, 'sink'); return Math.min(100, x.state.V + (o && x.state.V > 0 ? o.state.vol || BEHAVIOURS[o.type].volume || 0 : 0)); }, min: 0, max: 100, minor: 1, mid: 5, major: 10, kind: 'meniscus', span: 24, parallax: 1.8 }],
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
  pendulum: (it, w) => distances(w).filter((d) => d.of === it),
  metreRule: (it, w) => distances(w),
  stopClock: () => [{ id: 't', name: 'Seconds', unit: 's', value: (it) => Math.round(it.state.t * 5) / 5 % 60, min: 0, max: 60, minor: 0.2, mid: 1, major: 5, kind: 'dial', round: true, note: 'The long hand: seconds. Add 60 s for each whole minute on the small dial.' }],
};
for (const type of Object.keys(COILS)) SCALES[type] = (it) => { const K = COILS[type], r = it.state.r, span = K.centre ? 2 * r : r; return [{ id: K.unit, name: K.unit === 'V' ? 'Potential difference' : 'Current', unit: K.unit, value: coilValue, min: K.centre ? -r : 0, max: r, minor: span / K.n, mid: (span / K.n) * (K.every / 2), major: (span / K.n) * K.every, kind: 'arc', parallax: 1.6, coil: K, r }]; };

/**
 * Lengths on the bench that can be measured with a rule or tape, in mm from a zero that is lined up for you.
 *   marks – places the line clicks onto as you drag it. Only one of them is the right place to read.
 */
export function distances(w) {
  const out = [], at = (it, x = 0, y = 0, z = 0) => it.obj.localToWorld(new THREE.Vector3(x, y, z));
  const add = (o) => { if (Number.isFinite(o.value) && o.value > 5 && o.value < 3600) out.push({ unit: 'mm', kind: 'tape', minor: 1, mid: 5, major: 10, marks: [], ...o }); };
  const p = w.find('pendulum');
  if (p?.parent) { const L = p.state.L * 1000; add({ of: p, id: 'L', name: 'Pendulum length', from: 'the bottom of the cork pads', to: 'the centre of the bob', value: L, shape: 'bob', tall: true, marks: [[L - 12.5, 'top of the bob'], [L, 'centre of the bob'], [L + 12.5, 'bottom of the bob']] }); }
  const rule = w.all('metreRule').find((m) => m.parent), sp = w.find('spring');
  if (rule && sp?.parent && sp.obj.userData.pointerY) { const v = (at(rule, -0.5).y - at(sp, 0.065, sp.obj.userData.pointerY()).y) * 1000; add({ id: 'x', name: 'Pointer position', from: 'the zero of the rule', to: 'the pointer', value: v, shape: 'pointer', tall: true, marks: [[v, 'pointer']] }); }
  const em = w.find('electromagnet'), door = w.find('trapdoor');
  if (em?.parent && door && em.state.ball === 'held') { const v = (at(em, 0, em.obj.userData.ballRest).y - 0.0095 - at(door, 0, door.obj.userData.top).y) * 1000; add({ id: 'h', name: 'Drop height', from: 'the trapdoor', to: 'the bottom of the ball', value: v, shape: 'ball', tall: true, up: true, marks: [[v, 'bottom of the ball'], [v + 9.5, 'centre of the ball']] }); }
  const vg = w.find('vibrationGenerator');
  if (vg?.rt.info?.L) { const v = vg.rt.info.L * 1000; add({ id: 'L', name: 'Vibrating length', from: 'the peg', to: 'the top of the pulley', value: v, shape: 'wheel', marks: [[v, 'top of the pulley'], [v + 20, 'edge of the pulley']] }); }
  const slit = w.find('doubleSlit') || w.find('diffractionGrating'), screen = w.find('screen');
  const line = [w.find('diffractionGrating'), w.find('doubleSlit')].find((s) => s && screen && Math.abs(s.obj.position.z - screen.obj.position.z) < 0.15);
  if (slit && screen && line) { const v = Math.abs(screen.obj.position.x - line.obj.position.x) * 1000; add({ id: 'D', name: 'Distance to the screen', from: line.type === 'doubleSlit' ? 'the slits' : 'the grating', to: 'the front of the screen', value: v, shape: 'face', marks: [[v, 'front of the screen']] }); }
  const src = w.find('gammaSource'), gm = w.find('gmTube');
  if (src && gm) { const v = (Math.abs(gm.obj.position.x - src.obj.position.x) - 0.073) * 1000; add({ id: 'd', name: 'Source to tube', from: 'the front of the source', to: 'the window of the tube', value: v, shape: 'face', marks: [[v, 'window of the tube']] }); }
  const lamp = w.find('filamentLamp'), ldr = w.find('ldr');
  if (lamp && ldr) { const v = Math.hypot(lamp.obj.position.x - ldr.obj.position.x, lamp.obj.position.z - ldr.obj.position.z) * 1000; add({ id: 'd', name: 'Lamp to LDR', from: 'the centre of the LDR', to: 'the centre of the lamp', value: v, shape: 'ball', marks: [[v - 10, 'edge of the lamp'], [v, 'centre of the lamp']] }); }
  const rod = w.find('metalRod');
  if (rod) add({ id: 'L', name: 'Length of the rod', from: 'one end', to: 'the other end', value: 1000, shape: 'end', marks: [[1000, 'end of the rod']] });
  return out;
}

const ACTION = { micrometer: 'Use the micrometer', vernierCaliper: 'Use the calipers', metreRule: 'Measure a length', resistanceWire: 'Read the rule', youngModulusRig: 'Read the marker', pendulum: 'Measure the length', metalCube: 'Measure its sides', viscosityTube: 'Read the bands', thermometer: 'Read the thermometer', measuringCylinder: 'Read the volume', newtonMeter: 'Read the newton meter', analogueAmmeter: 'Read the meter', analogueVoltmeter: 'Read the meter', galvanometer: 'Read the meter', stopClock: 'Read the clock' };

export const instrumentAction = (it, w) => (it.type === 'micrometer' || it.type === 'vernierCaliper' || SCALES[it.type] ? ((it.type === 'metreRule' || it.type === 'pendulum') && !SCALES[it.type](it, w).length ? null : ACTION[it.type] || 'Read the scales') : null);

const W = 520, H = 300;
const line = (x1, y1, x2, y2, w = 1.4, c = '#1b2733') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`;
const label = (x, y, t, size = 17, anchor = 'middle', c = '#1b2733') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" text-anchor="${anchor}" dominant-baseline="central" fill="${c}" font-weight="600">${t}</text>`;
const tidy = (v) => String(+v.toFixed(4));

const JAWS = new Set(['micrometer', 'vernierCaliper']);

export class Instruments {
  constructor({ world, el, mode, onChange }) {
    Object.assign(this, { world, el, mode, onChange });
    this.item = null;
    document.addEventListener('keydown', (e) => { if (e.key !== 'Escape' || !this.item || document.querySelector('.modal:not([hidden])')) return; e.preventDefault(); e.stopImmediatePropagation(); this.close(); }, true); // wherever the focus has gone
    setInterval(() => { if (this.item && !JAWS.has(this.item.type) && this.scale?.kind !== 'tape') this.draw(); }, 200);
  }

  get open() { return !!this.item; }

  show(it) {
    this.close();
    this.scale = null;
    this.item = it;
    this.back = document.activeElement;
    this.tries = 0; this.part = 0; this.eye = 0; this.missed = false;
    if (it.type === 'micrometer') this.startMic(); else if (it.type === 'vernierCaliper') cal.start(this); else this.startScale();
    this.el.hidden = false;
    $('.close', this.el).onclick = () => this.close();
    $('h2', this.el).focus();
  }

  close() {
    if (!this.item) return;
    cancelAnimationFrame(this.raf);
    if (this.item.type === 'vernierCaliper') { cal.leave(this); BEHAVIOURS.vernierCaliper.apply(this.item); this.world.changed('state'); }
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
    $('.ins-say', this.el).onclick = (e) => { const b = e.target.closest('[data-put]'); if (!b) return; const msg = this.sink.put(b.dataset.put, b.dataset.v, b.dataset.u); b.parentNode.outerHTML = ` ${esc(msg)}`; $('h2', this.el).focus({ preventScroll: true }); };
    $('form', this.el).onsubmit = (e) => { e.preventDefault(); this.submit($('form input', this.el).value); };
  }

  /** Buttons that copy a reading into the results table, converted to the units the table uses. */
  offer(text, unit, id) {
    const to = this.sink?.options(unit, id) || [];
    if (!to.length) return this.sink?.any() ? ' Write it in your results table.' : '';
    const other = to.find((o) => o.unit && o.unit !== unit && o.as);
    return `${other ? ` Your table is in ${esc(other.unit)}, so that’s ${esc(this.sink.as(text.trim().replace(',', '.'), unit, other.unit))} ${esc(other.unit)}.` : ''}<span class="ins-put">${to.map((o) => `<button type="button" class="btn sm" data-put="${esc(o.key)}" data-v="${esc(text.trim().replace(',', '.'))}" data-u="${esc(unit)}">${to.length === 1 ? 'Put it in my table' : `Put it under ${esc(o.label)}`}</button>`).join('')}</span>`;
  }

  say(html, kind = '') { const p = $('.ins-say', this.el); p.className = `ins-say ${kind}`; p.innerHTML = html; }
  number(text) { const t = text.trim().replace(',', '.').replace(/[−–]/g, '-'); return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN; }
  submit(text) {
    const v = this.number(text);
    if (!Number.isFinite(v)) { this.say('Type a number, such as 12.5.'); return; }
    if (this.item.type === 'micrometer') this.checkMic(v); else if (this.item.type === 'vernierCaliper') cal.check(this, v, text); else this.checkScale(v, text);
    // keep a tally of how often readings are right first time
    const said = $('.ins-say', this.el)?.classList;
    if (said?.contains('bad')) this.missed = true; else if (said?.contains('good')) { readScale(!this.missed); this.missed = false; }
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
    const it = this.item, list = SCALES[it.type](it, this.world), sc = (this.scale = list[this.part]);
    if (sc.kind === 'tape') { this.startTape(list); return; }
    const lacks = sc.needs && !this.world.find(sc.needs);
    this.eye = sc.parallax ? (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.4) : 0;
    this.frame({
      title: it.def.name, unit: sc.unit,
      pick: list.length > 1 ? `<div class="seg" role="group" aria-label="Scale">${list.map((x, i) => `<button type="button" data-part="${i}" aria-pressed="${i === this.part}">${esc(x.name)}</button>`).join('')}</div>` : `<span class="muted">${esc(sc.note || sc.name)}</span>`,
      controls: sc.parallax ? `<label class="ins-eye">Move your eye <input type="range" min="-1" max="1" step="0.02" value="${this.eye}" aria-label="Move your eye"></label>` : '',
      help: `<ol>${sc.parallax ? `<li>${sc.kind === 'arc' ? 'Look straight at it. When the needle hides its reflection in the mirror strip, there is no parallax error.' : sc.kind === 'meniscus' ? 'Get your eye level with the surface. When it looks like a line rather than an oval, you are level. Read the <b>bottom</b> of the curve.' : 'Look straight at it. When the pointer hides its own shadow, you are lined up and there is no parallax error.'}</li>` : ''}
        ${sc.from ? '<li>Read the scale at <b>both</b> ends, then subtract. Starting from a whole number avoids using the worn end of the ruler.</li>' : ''}<li>Find the numbers either side${sc.kind === 'dial' || sc.kind === 'arc' ? ' of the needle' : ''}.</li><li>Work out what one small division is worth: share the gap between two numbers by the number of divisions.</li>
        <li>Count on from the lower number. If it’s between two marks, give the nearer one or the half.</li></ol>`,
    });
    $$('[data-part]', this.el).forEach((b) => { b.onclick = () => { this.part = +b.dataset.part; this.tries = 0; this.startScale(); $('.close', this.el).onclick = () => this.close(); }; });
    const eye = $('.ins-eye input', this.el); if (eye) eye.oninput = () => { this.eye = +eye.value; this.draw(); };
    if (lacks) { this.svg.setAttribute('hidden', ''); $('form', this.el).hidden = true; this.say(`You need ${sc.needsName || 'a metre rule'} on the bench to measure this.`, 'bad'); this.scale = null; return; }
    this.draw();
  }

  // ---------------------------------------------------------- rule and tape
  /** The zero end is already lined up. The student drags the line to the other end, then reads it in the magnified view. */
  startTape(list) {
    const sc = this.scale, cm = this.unit || 'cm';
    this.max = Math.max(300, Math.ceil((sc.value * 1.18) / 100) * 100);
    this.line = this.max * 0.5 + (Math.random() - 0.5) * 20;
    if (Math.abs(this.line - sc.value) < 40) this.line = this.max * 0.25;
    this.frame({
      title: sc.name, unit: '',
      pick: `${list.length > 1 ? `<div class="seg" role="group" aria-label="What to measure">${list.map((x, i) => `<button type="button" data-part="${i}" aria-pressed="${i === this.part}">${esc(x.name)}</button>`).join('')}</div>` : ''}<p class="tape-ask">Measure from ${esc(sc.from)} to <b>${esc(sc.to)}</b>.</p>`,
      controls: `<button type="button" class="btn sm" data-nudge="${sc.tall && !sc.up ? -1 : 1}" aria-label="Move the line ${sc.tall ? 'up' : 'right'} 1 mm">${sc.tall ? '↑' : '→'} 1 mm</button><button type="button" class="btn sm" data-nudge="${sc.tall && !sc.up ? 1 : -1}" aria-label="Move the line ${sc.tall ? 'down' : 'left'} 1 mm">${sc.tall ? '↓' : '←'} 1 mm</button><span class="tape-where" aria-live="polite"></span>`,
      help: `<ol><li>The zero of the ${this.max > 1000 ? 'tape' : 'rule'} is already lined up with ${esc(sc.from)}.</li><li>Drag the red line to ${esc(sc.to)}. It clicks into place when you’re close.</li><li>Read the magnified scale where the red line crosses it. The numbers are <b>centimetres</b>, and each small mark is 1 mm, or 0.1 cm.</li><li>So three small marks past 47 is 47.3 cm, which is 473 mm or 0.473 m.</li></ol>`,
    });
    const label = $('.ins-read label', this.el);
    label.insertAdjacentHTML('beforeend', `<select aria-label="Unit">${['cm', 'mm', 'm'].map((u) => `<option ${u === cm ? 'selected' : ''}>${u}</option>`).join('')}</select>`);
    $('select', label).onchange = (e) => { this.unit = e.target.value; };
    $$('[data-part]', this.el).forEach((b) => { b.onclick = () => { this.part = +b.dataset.part; this.tries = 0; this.startScale(); $('.close', this.el).onclick = () => this.close(); }; });
    $$('[data-nudge]', this.el).forEach((b) => { b.onclick = () => this.moveLine(Math.round(this.line) + +b.dataset.nudge); });
    const svg = this.svg, point = (e) => { const r = svg.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
    svg.classList.add('drag');
    svg.onpointerdown = (e) => {
      const p = point(e); svg.setPointerCapture(e.pointerId);
      // press on the small picture to go there; drag in the magnified view for fine control
      this.fine = sc.tall ? p.x > 200 : p.y > 118;
      this.hold = { p, line: this.line }; if (!this.fine) this.moveLine(this.toMm(p), true);
    };
    svg.onpointermove = (e) => {
      if (!this.hold) return;
      const p = point(e), d = sc.tall ? (p.y - this.hold.p.y) * (sc.up ? -1 : 1) : p.x - this.hold.p.x;
      this.moveLine(this.fine ? this.hold.line + d / this.zoom : this.toMm(p), true);
    };
    svg.onpointerup = svg.onpointercancel = () => { this.hold = null; };
    svg.setAttribute('tabindex', '0');
    svg.setAttribute('aria-label', `A rule beside the thing you are measuring. Use the arrow keys to move the line to ${sc.to}.`);
    svg.onkeydown = (e) => { const k = { ArrowUp: sc.up ? 1 : -1, ArrowDown: sc.up ? -1 : 1, ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { e.preventDefault(); this.moveLine(Math.round(this.line) + k * (e.shiftKey ? 10 : 1)); } };
    this.say(`Drag the red line to ${esc(sc.to)}.`);
    this.draw();
  }

  toMm(p) { const s = this.scale, f = s.tall ? (p.y - 16) / (H - 32) : (p.x - 16) / (W - 32); return (s.up ? 1 - f : f) * this.max; }

  moveLine(mm, drag = false) {
    const near = drag && this.scale.marks.map(([v]) => v).sort((a, b) => Math.abs(a - mm) - Math.abs(b - mm))[0];
    const pull = this.fine ? 1.6 : Math.max(4, this.max / 110);
    this.line = clamp(near && Math.abs(near - mm) < pull ? near : mm, 0, this.max);
    this.draw();
  }

  /** What the line is touching, if anything. */
  get touching() { return this.scale.marks.find(([v]) => Math.abs(v - this.line) < 0.8)?.[1] || ''; }

  checkTape(v, text) {
    const s = this.scale, unit = $('.ins-read select', this.el).value, mm = v * { mm: 1, cm: 10, m: 1000 }[unit], said = `${esc(text.trim())} ${unit}`;
    if (this.mode() === 'independent') { this.say(`Written down: ${said}.${this.offer(text, unit, s.id)}`); return; }
    const read = Math.abs(mm - this.line) <= 1.1, right = Math.abs(this.line - s.value) <= 2;
    if (read && right) { this.tries = 0; this.say(`Right, <b>${said}</b>.${this.offer(text, unit, s.id)}`, 'good'); return; }
    if (read) { this.say(`You read that correctly, but the line is ${this.touching ? `at the ${esc(this.touching)}` : 'not there yet'}. Move it to <b>${esc(s.to)}</b>.`, 'bad'); return; }
    this.tries += 1;
    const times = mm / this.line, cm = this.line / 10, lo = Math.floor(cm + 1e-6);
    let why = `Not quite. Find the number just before the red line, then count the small marks after it. Each one is 0.1 cm.`;
    if ([10, 0.1, 100, 0.01, 1000, 0.001].some((k) => Math.abs(times / k - 1) < 0.02)) why = 'The digits are right, but check the unit. The numbers on the rule are <b>centimetres</b>.';
    else if (Math.abs(mm - this.line) < 2.2) why = 'Very close: you’re one or two small marks out. Each one is 0.1 cm.';
    else if (this.tries >= 2) why = `The number just before the red line is <b>${lo}</b>. Count ${Math.round((cm - lo) * 10)} small marks on from it, at 0.1 cm each.`;
    this.say(why, 'bad');
  }

  tape() {
    const s = this.scale, L = this.line, t = s.tall, red = '#d0311f', wood = '#f4dfae', len = t ? H - 32 : W - 32;
    const pos = (mm) => 16 + (s.up ? 1 - mm / this.max : mm / this.max) * len; // small picture
    const z = (this.zoom = t ? 6.4 : 7.4), mid = t ? H / 2 : 200 + (W - 200) / 2 - 100, near = (mm) => mid + (mm - L) * z * (s.up ? -1 : 1); // magnified
    const rect = (x, y, w, h, c, o = '') => `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(0, w).toFixed(1)}" height="${Math.max(0, h).toFixed(1)}" fill="${c}" ${o}/>`;
    const span = (a, b) => [Math.min(a, b), Math.abs(a - b)];
    let g = rect(0, 0, W, H, '#eef2f6');
    // the whole thing, small, with the rule beside it
    const step = this.max > 1200 ? 500 : this.max > 600 ? 100 : 50, v = s.value;
    if (t) {
      g += rect(26, 16, 40, len, wood);
      for (let m = 0; m <= this.max; m += step / 5) { const y = pos(m), big = m % step === 0; g += line(66, y, 66 - (big ? 17 : 9), y, big ? 1.6 : 0.9); if (big) g += label(45, y + (m === 0 ? 8 : m === this.max ? -8 : 0), m / 10, 11, 'end'); }
      g += this.thing(s.shape, 104, pos, Math.max(1, len / this.max), 1);
      g += `${line(20, pos(L), 178, pos(L), 2.5, red)}<circle cx="178" cy="${pos(L).toFixed(1)}" r="10" fill="${red}" stroke="#fff" stroke-width="2.5"/>`;
      g += `<path d="M196 0 V${H}" stroke="#c3ccd6" stroke-width="2"/>`;
      // magnified
      g += rect(200, 0, 150, H, wood);
      for (let m = Math.max(0, Math.floor(L - 26)); m <= Math.min(this.max, L + 26); m++) { const y = near(m), big = m % 10 === 0, half = m % 5 === 0; g += line(350, y, 350 - (big ? 46 : half ? 34 : 22), y, big ? 2.4 : 1.4); if (big) g += label(286, y, m / 10, 24); }
      g += `<g clip-path="url(#loupe)">${this.thing(s.shape, 430, near, z, z)}</g><clipPath id="loupe"><rect x="350" y="0" width="170" height="${H}"/></clipPath>`;
      g += line(306, near(L), W, near(L), 2.5, red);
    } else {
      g += rect(16, 74, len, 34, wood);
      for (let m = 0; m <= this.max; m += step / 5) { const x = pos(m), big = m % step === 0; g += line(x, 74, x, 74 + (big ? 15 : 8), big ? 1.6 : 0.9); if (big) g += label(x + (m === 0 ? 8 : m === this.max ? -12 : 0), 99, m / 10, 11); }
      g += this.thing(s.shape, 46, pos, Math.max(1, len / this.max), 1);
      g += `${line(pos(L), 18, pos(L), 110, 2.5, red)}<circle cx="${pos(L).toFixed(1)}" cy="16" r="10" fill="${red}" stroke="#fff" stroke-width="2.5"/><path d="M0 118 H${W}" stroke="#c3ccd6" stroke-width="2"/>`;
      g += rect(0, 208, W, H - 208, wood);
      for (let m = Math.max(0, Math.floor(L - 38)); m <= Math.min(this.max, L + 38); m++) { const x = near(m), big = m % 10 === 0, half = m % 5 === 0; g += line(x, 208, x, 208 + (big ? 42 : half ? 31 : 20), big ? 2.4 : 1.4); if (big) g += label(x, 272, m / 10, 24); }
      g += `<g clip-path="url(#loupe)">${this.thing(s.shape, 166, near, z, z)}</g><clipPath id="loupe"><rect x="0" y="120" width="${W}" height="88"/></clipPath>`;
      g += line(near(L), 122, near(L), 262, 2.5, red);
    }
    const w = $('.tape-where', this.el); if (w) { const at = this.touching ? `On the ${this.touching}` : ''; if (w.textContent !== at) w.textContent = at; }
    return g;
  }

  /** The thing being measured, drawn along the scale. c: where its middle sits across it. k: px per mm. */
  thing(shape, c, at, k, big) {
    const s = this.scale, v = s.value, t = s.tall, a = at(0), b = at(v), x = (along, across) => (t ? [across, along] : [along, across]);
    const seg = (p, q, r, u, w, col) => line(...x(p, q), ...x(r, u), w, col), dot = (p, q, r, col, o = '') => { const [cx, cy] = x(p, q); return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" ${o}/>`; };
    const size = big > 1 ? 1 : 0.55, dir = s.up ? -1 : 1;
    switch (shape) {
      case 'bob': { const r = Math.max(6, 12.5 * k); return `${seg(a, c - 12 * size, a, c + 12 * size, 8, '#b98a5a')}${seg(a, c, b - r, c, 1.8, '#5d6b78')}${dot(b, c, r, '#d3a83f')}${big > 1 ? `${seg(b, c - r * 0.5, b, c + r * 0.5, 1.5, '#6e5518')}${seg(b - r * 0.5, c, b + r * 0.5, c, 1.5, '#6e5518')}` : ''}`; }
      case 'pointer': return `${seg(Math.min(a, b) - 20, c + 22 * size, b - 6, c + 22 * size, 3, '#8b97a3')}${seg(b, c - 80 * size, b, c + 26 * size, big > 1 ? 5 : 3, '#e0762a')}`;
      case 'ball': { const r = Math.max(5, 9.5 * k), up = s.up ? b - r : b; return `${seg(a, c - 34 * size, a, c + 34 * size, 6, '#4a5b6d')}${dot(up, c, r, '#8d99a5')}`; }
      case 'wheel': { const r = Math.max(7, 20 * k); return `${dot(a, c + 14 * size, 6 * size + 2, '#26313d')}${seg(a, c - 10 * size, b, c - 10 * size, 1.8, '#2b3a4d')}${dot(b, c - 10 * size + r, r, '#cfd6dd', 'stroke="#69757f" stroke-width="2"')}`; }
      case 'face': return `${seg(a, c - 30 * size, a, c + 30 * size, 6, '#26313d')}${t ? '' : `<rect x="${b.toFixed(1)}" y="${(c - 34 * size).toFixed(1)}" width="${Math.max(6, 6 * k).toFixed(1)}" height="${68 * size}" fill="#fff" stroke="#69757f" stroke-width="1.5"/>`}`;
      default: return `${seg(a, c, b, c, 16 * size + 4, '#9aa5b0')}`;
    }
  }

  seen() { const s = this.scale; return s.value(this.item, this.world) + (s.parallax ? this.eye * s.parallax * s.minor : 0); }

  checkScale(v, text) {
    if (this.scale.kind === 'tape') { this.checkTape(v, text); return; }
    const s = this.scale, t = this.seen(), real = s.value(this.item, this.world), tol = s.minor * 0.55;
    if (this.mode() === 'independent') { this.say(`Written down: ${esc(text.trim())} ${s.unit}.${this.offer(text, s.unit, s.id)}`); return; }
    const level = Math.abs(this.eye) < 0.12;
    if (Math.abs(v - real) <= tol && (level || !s.parallax)) { this.tries = 0; this.say(`Right, <b>${esc(text.trim())} ${s.unit}</b>.${this.offer(text, s.unit, s.id)}`, 'good'); return; }
    if (!level && s.parallax) { this.say(s.kind === 'arc' ? 'You’re looking from one side, which gives a parallax error. Move your eye until the needle hides its reflection in the mirror.' : s.kind === 'meniscus' ? 'You’re looking at the surface from an angle, so the reading is off. Move your eye until the surface looks like a line.' : 'You’re looking from one side, which gives a parallax error. Move your eye until the pointer covers its shadow.', 'bad'); return; }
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

  draw() { if (this.scale && this.item) this.svg.innerHTML = this.scale.kind === 'tape' ? this.tape() : this.scale.kind === 'arc' ? this.arc() : this.scale.kind === 'dial' ? this.dial() : this.linear(); }

  /** The face of a moving-coil meter. The mirror behind the needle shows whether your eye is straight in front of it. */
  arc() {
    const s = this.scale, K = s.coil, cx = 260, cy = 330, R = 262, SW = 1.5, at = (f, r) => { const a = -Math.PI / 2 + (f - 0.5) * SW; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; }, frac = (v) => (v - s.min) / (s.max - s.min), sweep = (r, w, c) => { const [x0, y0] = at(0, r), [x1, y1] = at(1, r); return `<path d="M${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}" fill="none" stroke="${c}" stroke-width="${w}"/>`; };
    let g = `<rect width="520" height="300" fill="#fbfaf4"/>${sweep(R - 26, 15, '#b9c6d2')}${sweep(R - 23, 5, '#e6edf3')}${sweep(R, 1.5, '#1b2733')}`;
    for (let i = 0; i <= K.n; i++) { const f = i / K.n, big = i % K.every === 0, mid = i % (K.every / 2) === 0; g += line(...at(f, R), ...at(f, R + (big ? 21 : mid ? 16 : 11)), big ? 2.6 : 1.3); if (big) { const show = (top) => tidy(K.centre ? (f * 2 - 1) * top : f * top).replace('-', '−'), [x, y] = at(f, R + 33), [u, v] = at(f, R - 50), dim = (r) => (K.ranges[1] && r !== s.r ? 0.35 : 1); g += `<g opacity="${dim(K.ranges.at(-1))}">${label(x, y, show(K.ranges.at(-1)), 18)}</g>`; if (K.ranges[1]) g += `<g opacity="${dim(K.ranges[0])}">${label(u, v, show(K.ranges[0]), 16, 'middle', K.colour)}</g>`; } }
    const v = s.value(this.item, this.world), n = at(frac(this.seen()), R - 4), b = at(frac(this.seen()), 60), back = v - (this.seen() - v) * 0.9, m0 = at(frac(back), R - 34), m1 = at(frac(back), R - 19);
    return `${g}${line(...m0, ...m1, 3, '#6b7885')}${line(...b, ...n, 3, '#15171a')}${label(cx, 208, s.unit, 34, 'middle', K.colour)}${label(16, 258, K.ranges[1] ? `on the ${s.r} ${K.unit} range` : 'centre zero', 15, 'start', '#5a6a7b')}<rect y="276" width="520" height="24" fill="#1b1d21"/>`;
  }

  dial() {
    const s = this.scale, cx = 260, cy = 152, R = 136, a0 = s.round ? -Math.PI / 2 : Math.PI * 0.75, sweep = s.round ? Math.PI * 2 : Math.PI * 1.5;
    const at = (v, r) => { const a = a0 + ((v - s.min) / (s.max - s.min)) * sweep; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
    let g = `<rect width="520" height="300" fill="#eef2f6"/><circle cx="${cx}" cy="${cy}" r="${R + 8}" fill="#fff" stroke="#a6b0bb" stroke-width="7"/>`;
    for (let i = 0; i <= Math.round((s.max - s.min) / s.minor); i++) {
      const v = s.min + i * s.minor, big = Math.abs(v / s.major - Math.round(v / s.major)) < 1e-6, mid = Math.abs(v / s.mid - Math.round(v / s.mid)) < 1e-6;
      g += line(...at(v, R), ...at(v, R - (big ? 24 : mid ? 17 : 11)), big ? 2.6 : 1.4);
      if (big && !(s.round && v === 0)) g += label(...at(v, R - 42), tidy(v), 17);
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
