// The close-up of the vernier calipers: outside jaws, inside jaws and the depth probe. As with the micrometer, the student
// slides it, reads both scales and types the reading, and the app never shows the number.
import { $, $$, esc } from './ui.js';

const DIVS = 10, LEAST = 0.1, LONGEST = 150; // ten divisions on the sliding scale, which together are 9 mm long
const r1 = (v) => Math.round(v * 10) / 10, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
const W = 520, H = 300, INK = '#1b2733', L = (x1, y1, x2, y2, w = 1.4, c = INK) => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`;
const T = (x, y, t, size = 15, a = 'middle', c = INK) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${size}" text-anchor="${a}" dominant-baseline="central" fill="${c}" font-weight="600">${t}</text>`;

// what can be measured, how, its true size in mm, and the shape to draw between the jaws
const ON = {
  metalCube: [['', 'Metal cube', 'out', 30, 'box']],
  glassBlock: [['l', 'Glass block: length', 'out', 110, 'glass'], ['w', 'Glass block: width', 'out', 65, 'glass'], ['h', 'Glass block: thickness', 'out', 30, 'glass']],
  barMagnet: [['l', 'Bar magnet: length', 'out', 75, 'magnet'], ['w', 'Bar magnet: width', 'out', 15.5, 'box']],
  pendulum: [['', 'Pendulum bob: diameter', 'out', 25, 'ball']],
  metalRod: [['', 'Metal rod: diameter', 'out', 12, 'ball']],
  unknownMass: [['', 'Unknown mass: diameter', 'out', 44, 'ball']],
  slottedMasses: [['d', 'A slotted mass: diameter', 'out', 50, 'ball'], ['t', 'A slotted mass: thickness', 'out', 8.6, 'box']],
  aluminiumBlock: [['d', 'Aluminium block: diameter', 'out', 100, 'ball'], ['h', 'Aluminium block: heater hole', 'in', 15, 'hole']],
  viscosityTube: [2, 3, 4, 5].map((d, i) => [String(d), `Ball bearing ${'ABCD'[i]}`, 'out', d, 'ball']),
  beaker: [['i', 'Beaker: inside diameter', 'in', 66.2, 'hole'], ['p', 'Beaker: depth', 'deep', 92.4, 'hole']],
  measuringCylinder: [['i', 'Measuring cylinder: inside diameter', 'in', 31, 'hole']],
};
export const calObjects = (w) => [{ id: 'none', name: 'Nothing (to check the zero)', how: 'out', size: 0 }, ...Object.entries(ON).filter(([k]) => w.find(k)).flatMap(([k, l]) => l.map(([part, name, how, size, shape]) => ({ id: k + part, name, how, size, shape })))];
/** What the scales say. The zero error is in every reading. */
export const reading = (ins) => r1(ins.gap + ins.item.state.zero);
/** The whole millimetres on the main scale, and which line on the sliding scale matches one above it. */
export const split = (t) => { const mm = Math.floor(t + 1e-6); return [mm, Math.round((t - mm) * 10)]; };

const HOW = { out: ['outside jaws', 'Close the jaws'], in: ['inside jaws', 'Open them out'], deep: ['depth probe', 'Push the probe down'] };
const now = (ins) => calObjects(ins.world).find((o) => o.id === ins.item.state.in) || calObjects(ins.world)[0];

export function start(ins) {
  const s = ins.item.state; s.zero ??= [-0.1, 0.1, 0.2][Math.floor(Math.random() * 3)]; s.log ||= {}; const objs = calObjects(ins.world); if (!objs.some((o) => o.id === s.in)) s.in = 'none';
  ins.frame({
    title: 'Vernier calipers', unit: 'mm',
    pick: `<label>Measure <select>${objs.map((o) => `<option value="${o.id}" ${o.id === s.in ? 'selected' : ''}>${esc(o.name)}</option>`).join('')}</select></label>`,
    controls: '<button type="button" class="btn sm" data-s="-1">Slide left</button><button type="button" class="btn sm" data-s="1">Slide right</button><button type="button" class="btn sm primary" data-touch></button><button type="button" class="btn sm" data-move>New place</button>',
    log: '<p class="ins-log"></p>',
    help: `<ol><li>Check the zero: close the empty jaws and read the scales. This is the <b>zero error</b>. Take it off every reading.</li>
      <li>Slide the jaws until they just touch. Use the big jaws for the outside of something, the small ones for the inside of a hole, and the thin rod for a depth.</li>
      <li>Read the <b>main scale</b> just to the left of the sliding scale’s <b>0</b>. That’s the whole millimetres.</li>
      <li>Find the one line on the <b>sliding scale</b> that matches up exactly with a line above it. Its number is the tenths of a millimetre.</li>
      <li>Add them. For example, 0 sitting just past 24, and line 7 matching, is 24 + 0.7 = 24.7 mm.</li>
      <li>If the sliding 0 is to the <b>left</b> of the main 0 when closed, the zero error is negative. Count back from 10: line 9 matching means −0.1 mm.</li></ol>`,
  });
  const place = (back = true) => { const o = now(ins); ins.size = o.id === 'none' ? 0 : r1(o.size + gauss() * 0.055); ins.seated = ins.done = false; ins.tries = 0; $('form input', ins.el).value = ''; if (back) ins.gap = o.how === 'out' ? Math.min(LONGEST, ins.size + 6 + Math.random() * 5) : Math.max(0, ins.size - 6 - Math.random() * 4); $('[data-touch]', ins.el).textContent = HOW[o.how][1]; draw(ins); };
  $('select', ins.el).onchange = (e) => { s.in = e.target.value; place(); const o = now(ins); ins.say(o.id === 'none' ? 'The jaws are empty. Close them.' : `Using the ${HOW[o.how][0]}. Slide until ${o.how === 'deep' ? 'the probe reaches the bottom' : 'the jaws just touch'}.`); };
  const slide = (mm) => { const o = now(ins), end = o.how === 'out' ? Math.max(ins.size, ins.gap + mm) : Math.min(ins.size, ins.gap + mm), hit = Math.abs(end - ins.size) < 1e-6; ins.gap = clamp(end, 0, LONGEST); if (hit && !ins.seated) { ins.seated = true; ins.say(touched(o)); } else if (!hit) ins.seated = false; draw(ins); };
  const glide = (done) => { cancelAnimationFrame(ins.raf); let last = performance.now(); const tick = () => { if (!ins.item) return; const t = performance.now(), dt = Math.min(0.1, (t - last) / 1000 + 0.001), left = ins.size - ins.gap; last = t; const step = Math.sign(left) * Math.min(Math.abs(left), Math.abs(left) * dt * 8 + dt * 4); ins.gap += step; if (Math.abs(ins.size - ins.gap) < 0.01) { ins.gap = ins.size; ins.seated = true; draw(ins); ins.say(touched(now(ins))); if (!done) $('form input', ins.el).focus(); done?.(); return; } draw(ins); ins.raf = requestAnimationFrame(tick); }; tick(); };
  const touched = (o) => (o.how === 'deep' ? 'The probe has reached the bottom. What does it read?' : o.id === 'none' ? 'The jaws are closed. What does it read?' : 'The jaws are just touching. What does it read?');
  $$('[data-s]', ins.el).forEach((b) => { let t = 0; const stop = () => { clearInterval(t); t = 0; }; b.onpointerdown = () => { stop(); slide(+b.dataset.s * 0.1); t = setInterval(() => (ins.item ? slide(+b.dataset.s * 0.3) : stop()), 40); }; b.onpointerup = b.onpointerleave = b.onpointercancel = stop; b.onclick = (e) => { if (e.detail === 0) slide(+b.dataset.s * 0.1); }; });
  $('[data-touch]', ins.el).onclick = () => glide(); $('[data-move]', ins.el).onclick = () => { place(); ins.say('Moved to a new place. Slide until it touches.'); };
  let grab = null; ins.svg.onpointerdown = (e) => { ins.svg.setPointerCapture(e.pointerId); grab = e.clientX; }; ins.svg.onpointermove = (e) => { if (grab === null) return; slide(((e.clientX - grab) / ins.svg.clientWidth) * 60); grab = e.clientX; }; ins.svg.onpointerup = ins.svg.onpointercancel = () => { grab = null; }; ins.svg.onwheel = (e) => { e.preventDefault(); slide(-Math.sign(e.deltaY) * 0.2); };
  place(); log(ins); ins.say(s.log.none?.length ? 'Choose what to measure, then slide the jaws.' : 'Start with empty jaws to find the zero error. Close them.');
}

function log(ins) { const names = Object.fromEntries(calObjects(ins.world).map((o) => [o.id, o.name])); $('.ins-log', ins.el).innerHTML = Object.entries(ins.item.state.log).filter(([k, v]) => v.length && names[k]).map(([k, v]) => `${k === 'none' ? 'Zero' : esc(names[k])}: ${v.map((x) => x.toFixed(1)).join(', ')} mm`).join('<br>'); }
const minus = (v) => v.toFixed(1).replace('-', '−');
const explain = (t) => { const [mm, n] = split(t); return t < 0 ? `The sliding 0 is to the left of the main 0, and line ${n} matches. Count back from 10: the reading is <b>${minus(t)} mm</b>.` : `The sliding 0 is ${n ? `just past ${mm}` : `level with ${mm}`} on the main scale, and line ${n} matches, so the reading is ${mm} + ${(n / 10).toFixed(1)} = <b>${t.toFixed(1)} mm</b>.`; };

/** What went wrong, for the mistakes people really make. */
export function why(t, v) {
  const [mm, n] = split(t), off = v - t, is = (a) => Math.abs(v - a) < 0.0501;
  if (t < 0 && is(-t)) return 'Right size, wrong sign. The sliding 0 is to the <b>left</b> of the main 0, so it’s reading below zero.';
  if (t < 0) return 'The sliding 0 is just to the <b>left</b> of the main 0, so this is a negative zero error. Find the line that matches and count back from 10.';
  if (is(t / 10) && t > 1) return 'That’s in centimetres. The numbers on the main scale are centimetres, but each small line is a millimetre. Give it in mm.';
  if (n && Math.abs(v - (mm + n / 100)) < 0.0051) return 'Each line on the sliding scale is worth <b>0.1 mm</b>, not 0.01 mm.';
  if (n && Math.abs(v - (t + n * 0.9)) < 0.051) return 'You’ve read the <b>main</b> scale where the lines match. You need the number on the <b>sliding</b> scale there.';
  if (n && Math.abs(v - mm) < 0.001) return 'That’s the whole millimetres. Now add the tenths: which line on the sliding scale matches one above it exactly?';
  if (Math.abs(off - Math.round(off)) < 0.001 && Math.abs(off) < 3) return 'The tenths are right. Look again at the whole millimetres: use the main scale line just to the <b>left</b> of the sliding 0.';
  if (Math.abs(off) < 1 && Math.floor(v + 1e-6) === mm) return `The whole millimetres are right. ${Math.abs(off) < 0.21 ? 'You’re one or two lines out: ' : ''}look for the line on the sliding scale that carries straight on into the one above.`;
  return 'Not quite. First read the main scale just left of the sliding 0. Then find the line on the sliding scale that matches exactly, and add that many tenths.';
}

export function check(ins, v, text) {
  const s = ins.item.state, t = reading(ins), o = now(ins); if (!ins.seated) { ins.say(`It isn’t touching yet. Slide until ${o.how === 'deep' ? 'the probe reaches the bottom' : 'the jaws just touch'}.`, 'bad'); return; }
  if (ins.done) { ins.say('You’ve written that one down. Choose “New place” for another reading.'); return; }
  const keep = () => { (s.log[s.in] ||= []).push(v); ins.done = true; log(ins); ins.world.changed('state'); ins.onChange?.(); }, next = o.id === 'none' ? ' Now choose something to measure.' : ' Choose “New place” to repeat it.';
  if (ins.mode() === 'independent') { keep(); ins.say(`Written down: ${minus(v)} mm.${next}${o.id === 'none' ? '' : ins.offer(text, 'mm', 'cal')}`); return; }
  if (Math.abs(v - t) < 0.0501) { keep(); ins.say(o.id === 'none' ? `Right: the zero error is <b>${minus(t)} mm</b>. ${t < 0 ? 'Add 0.1 mm to' : `Take ${t.toFixed(1)} mm off`} every reading you make with these calipers.${next}` : `Right, <b>${t.toFixed(1)} mm</b>. ${s.log.none?.length ? 'Don’t forget the zero error.' : 'You haven’t checked the zero yet.'}${next}${ins.offer(text, 'mm', 'cal')}`, 'good'); return; }
  ins.tries += 1; ins.say(why(t, v) + (ins.tries >= 3 ? ' <button type="button" class="btn sm" data-tell>Talk me through this one</button>' : ''), 'bad'); const b = $('[data-tell]', ins.el); if (b) b.onclick = () => { ins.done = true; ins.say(`${explain(t)} Now try one yourself: choose “New place”.`); };
}

export function draw(ins) {
  const o = now(ins), g = ins.gap, r = g + ins.item.state.zero, k = 1.45, X = 74, y0 = 46, steel = '#c6cdd5', dark = '#8d98a4', j = X + g * k, end = X + 162 * k; let s = '<rect width="520" height="300" fill="#eef2f6"/>';
  // the whole instrument
  if (o.how === 'deep') s += `<rect x="${end}" y="${y0 + 5}" width="${(g * k).toFixed(1)}" height="4" fill="${dark}"/><path d="M${end} ${y0 - 24}H${end + ins.size * k}V${y0 + 38}H${end}" fill="none" stroke="#5fa9cf" stroke-width="3"/>`;
  if (ins.size && o.how === 'out') { const w = ins.size * k, h = Math.min(44, Math.max(12, w)), x = X, fill = { box: '#d2a24c', ball: '#cfa04a', glass: '#bfe3ea', magnet: '#c8352b' }[o.shape]; s += o.shape === 'ball' ? `<ellipse cx="${x + w / 2}" cy="${y0 + 34}" rx="${w / 2}" ry="${Math.min(24, w / 2)}" fill="${fill}" stroke="#7a5a1c"/>` : `<rect x="${x}" y="${y0 + 34 - h / 2 + 4}" width="${w}" height="${h - 8}" fill="${fill}" stroke="#5a6a7b"/>${o.shape === 'magnet' ? `<rect x="${x}" y="${y0 + 34 - h / 2 + 4}" width="${w / 2}" height="${h - 8}" fill="#2459b8" stroke="#5a6a7b"/>` : ''}`; }
  if (o.how === 'in') { const w = ins.size * k; s += `<path d="M${X - 13} ${y0 - 31}H${X}V${y0 - 8}M${X + w} ${y0 - 8}V${y0 - 31}H${X + w + 13}" fill="none" stroke="#5fa9cf" stroke-width="4"/>`; }
  s += `<rect x="${X - 26}" y="${y0}" width="${end - X + 26}" height="14" rx="1" fill="${steel}" stroke="${dark}"/><path d="M${X} ${y0 + 14}V${y0 + 58}L${X - 6} ${y0 + 58}L${X - 26} ${y0 + 26}V${y0 + 14}Z" fill="${steel}" stroke="${dark}"/><path d="M${X} ${y0}V${y0 - 24}L${X + 3} ${y0 - 24}L${X + 13} ${y0}Z" fill="${steel}" stroke="${dark}"/>`;
  for (let m = 0; m <= 150; m += 10) s += L(X + 10 + m * k, y0 + 14, X + 10 + m * k, y0 + 7, 0.8);
  s += `<path d="M${j} ${y0 + 13}V${y0 + 58}L${j + 6} ${y0 + 58}L${j + 26} ${y0 + 26}H${j + 62}V${y0 - 5}H${j}V${y0 - 24}L${j - 3} ${y0 - 24}L${j - 12} ${y0 - 5}V${y0 + 13}Z" fill="#dfe4ea" fill-opacity=".93" stroke="${dark}"/><rect x="${j + 8}" y="${y0 + 1}" width="46" height="12" fill="#f4f6f8" stroke="${dark}" stroke-width=".7"/>`;
  s += T(12, 14, `Using the ${HOW[o.how][0]}`, 13, 'start', '#5a6a7b') + `<path d="M${j + 8} ${y0 + 27}L6 128H514L${j + 54} ${y0 + 27}" fill="#5a6a7b" fill-opacity=".09"/>`;
  // the scales, enlarged. The sliding 0 stays still and the main scale moves behind it.
  const P = 38, Z = 76, top = 128, mid = 206, x = (mm) => Z + (mm - r) * P; s += `<rect x="6" y="${top}" width="508" height="${mid - top}" fill="#f8fafb" stroke="${dark}"/><rect x="6" y="${mid}" width="508" height="76" fill="#dde3e9" stroke="${dark}"/>`;
  for (let m = Math.max(0, Math.ceil(r - 1.8)); m <= Math.min(LONGEST, r + 11.5); m++) { const q = x(m); if (q < 10 || q > 511) continue; s += L(q, mid, q, mid - (m % 10 === 0 ? 44 : m % 5 === 0 ? 34 : 23), 2); if (m % 10 === 0) s += T(q, mid - 58, m / 10, 20); }
  s += T(506, top + 13, 'cm', 13, 'end', '#5a6a7b'); for (let i = 0; i <= DIVS; i++) { const q = Z + i * 0.9 * P; s += L(q, mid, q, mid + (i % 5 === 0 ? 32 : 22), 2); if (i % 5 === 0) s += T(q, mid + 46, i, 18); } s += T(506, mid + 63, '0.1 mm', 13, 'end', '#5a6a7b');
  ins.svg.innerHTML = s;
}
/** The jaws of the one on the bench stay where they were left. */
export const leave = (ins) => { const s = ins.item?.state; if (s && ins.gap !== undefined) s.open = Math.round(ins.gap * 10) / 10; };
