// Bench instruments with real controls. Every knob, switch and button you can see does something.
// A control carries userData.ctl, which interact.js reads: { key, kind: 'knob' | 'toggle' | 'button' | 'slide', label, … }.
import { THREE, std, metal, plastic, rubber, mesh, box, cyl, rodZ, sphere, at, group, live, canvasTexture, panel, SHARP } from './kit.js';

const PI = Math.PI, SWEEP = 1.5 * PI, MM = 0.001, S = SHARP * 5; // S: pixels for each millimetre of a printed panel
export const SANS = '"Atkinson Next", "Helvetica Neue", Arial, sans-serif';

/** A printed front panel. draw(ctx) works in millimetres from the middle, with y upwards like the rest of the model. */
export function printed(w, h, colour, draw, { rough = 0.55 } = {}) {
  const t = canvasTexture(w * S, h * S, (c) => {
    c.fillStyle = colour; c.fillRect(0, 0, w * S, h * S); c.save(); c.translate((w * S) / 2, (h * S) / 2); c.scale(S, S);
    c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c); c.restore();
  }, { k: 1 });
  const m = panel(w * MM, h * MM, t); m.material.roughness = rough; return m;
}
const text = (c, t, x, y, size, { weight = 700, colour, align = 'center' } = {}) => { if (colour) c.fillStyle = colour; c.textAlign = align; c.font = `${weight} ${size}px ${SANS}`; c.fillText(t, x, -y); };
const line = (c, x1, y1, x2, y2, w, colour) => { c.strokeStyle = colour; c.lineWidth = w; c.beginPath(); c.moveTo(x1, -y1); c.lineTo(x2, -y2); c.stroke(); };
const frame = (c, x, y, w, h, r, colour, lw = 0.5) => { c.strokeStyle = colour; c.lineWidth = lw; c.beginPath(); c.roundRect(x - w / 2, -y - h / 2, w, h, r); c.stroke(); };
/** Ticks and numbers round a knob. marks: [fraction, label] */
function scaleRound(c, x, y, r, marks, colour, { minor = 0, size = 3.4 } = {}) {
  const p = (f, d) => { const a = (0.75 - 1.5 * f) * PI + 0; return [x + Math.sin(-a) * d, y + Math.cos(a) * d]; };
  for (let i = 0; i <= minor; i++) line(c, ...p(i / minor, r), ...p(i / minor, r + 1.4), 0.25, colour);
  for (const [f, t] of marks) { line(c, ...p(f, r), ...p(f, r + 2.2), 0.5, colour); if (t !== '') text(c, t, ...p(f, r + 2.6 + size * 0.75), size, { colour }); }
}

// ----------------------------------------------------------------- parts
const ridged = new Map();
export function ridgeGeo(r, h, n) {
  const k = `${r},${h},${n}`; if (ridged.has(k)) return ridged.get(k).clone();
  const s = new THREE.Shape(), N = n * 4; for (let i = 0; i <= N; i++) { const a = (i / N) * 2 * PI, d = r * (i % 4 < 2 ? 1 : 0.945); s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); }
  const g = new THREE.ExtrudeGeometry(s, { depth: h - r * 0.1, bevelEnabled: true, bevelThickness: r * 0.05, bevelSize: r * 0.05, bevelSegments: 2, steps: 1 }); g.translate(0, 0, r * 0.05); ridged.set(k, g); return g.clone();
}
/** A ridged knob on a skirt, with a spun metal cap and a white line. r in metres. */
export function dial(ctl, r = 0.014, { colour = 0x1c1f24, cap = 0xc9ced4, capMat = metal(cap, { roughness: 0.28 }) } = {}) {
  const top = r * 0.95, turn = group(mesh(ridgeGeo(r, top, Math.round(18 + r * 900)), plastic(colour, { roughness: 0.5 })), at(rodZ(r * 0.8, 0.0006, capMat, 48), 0, 0, top + 0.0002), at(box(r * 0.11, r * 0.62, 0.0005, std(0xffffff)), 0, r * 0.55, top + 0.0007), at(box(r * 0.11, 0.0008, top * 0.8, std(0xffffff)), 0, r * 1.0, top * 0.5));
  const g = group(at(rodZ(r * 1.16, 0.0022, plastic(0x2a2e35), 48), 0, 0, 0.0011), live(turn)); turn.position.z = 0.0022;
  g.userData.ctl = { kind: 'knob', r, sweep: 1.5 * Math.PI, ...ctl }; g.userData.turn = (a) => { turn.rotation.z = a; }; return g;
}
/** A lit rocker switch. */
export function rocker(ctl, { w = 0.013, h = 0.021, colour = 0xd2322a } = {}) {
  const m = plastic(colour, { roughness: 0.35, emissive: colour, emissiveIntensity: 0 }), key = group(box(w * 0.8, h * 0.86, 0.006, m, 0.0012), at(box(w * 0.07, h * 0.2, 0.0003, std(0xffffff)), 0, h * 0.24, 0.0031), at(mesh(new THREE.TorusGeometry(w * 0.14, w * 0.035, 8, 28), std(0xffffff)), 0, -h * 0.24, 0.0031));
  key.position.z = 0.0035; const g = group(box(w, h, 0.003, plastic(0x14161a), 0.001), live(key));
  g.userData.ctl = { kind: 'toggle', ...ctl }; g.userData.set = (on) => { key.rotation.x = on ? -0.2 : 0.2; m.emissiveIntensity = on ? 0.75 : 0; }; g.userData.set(false); return g;
}
/** A push button that dips when it is pressed. */
export function button(ctl, r = 0.0055, colour = 0xd2322a) {
  const cap = group(at(rodZ(r, 0.005, plastic(colour, { roughness: 0.35 }), 40), 0, 0, 0.0025), at(rodZ(r * 0.8, 0.0006, plastic(colour, { roughness: 0.5 }), 40), 0, 0, 0.0053));
  const g = group(at(rodZ(r * 1.28, 0.0024, metal(0xb4bac2), 48), 0, 0, 0.0012), live(cap)); cap.position.z = 0.0012;
  g.userData.ctl = { kind: 'button', ...ctl }; g.userData.dip = (k) => { cap.position.z = 0.0012 - 0.0026 * k; }; return g;
}
export function lamp(colour, r = 0.0022) { const m = std(colour, { emissive: colour, emissiveIntensity: 0, roughness: 0.2 }), g = group(at(rodZ(r * 1.4, 0.0014, plastic(0x14161a), 28), 0, 0, 0.0007), at(sphere(r, m, 24), 0, 0, 0.0012)); g.userData.live = true; g.userData.set = (on) => { m.emissiveIntensity = on ? 2.2 : 0; m.color.setHex(colour).multiplyScalar(on ? 1 : 0.28); }; g.userData.set(false); return g; }
/** A 4 mm safety socket pointing out of the panel: a collar, a metal sleeve and a dark hole. 16 mm long, so leads meet it as before. */
export function jack(colour) {
  const prof = [[0, 0], [0.0082, 0], [0.0082, 0.0016], [0.0071, 0.0026], [0.0071, 0.0128], [0.0062, 0.0146], [0.0036, 0.0146], [0.0034, 0.003]].map((p) => new THREE.Vector2(...p));
  const body = mesh(new THREE.LatheGeometry(prof, 48), plastic(colour, { roughness: 0.32, side: THREE.DoubleSide })), sleeve = cyl(0.0034, 0.0034, 0.012, metal(0xd9b45a, { side: THREE.DoubleSide }), 32), hole = at(cyl(0.0022, 0.0022, 0.0004, std(0x050505), 24), 0, 0.0144, 0);
  sleeve.geometry = new THREE.CylinderGeometry(0.0034, 0.0034, 0.011, 32, 1, true); sleeve.position.y = 0.0088;
  const nut = at(cyl(0.0094, 0.0094, 0.0014, metal(0xaab0b8), 6), 0, 0.0007, 0), g = group(nut, body, sleeve, hole); g.rotation.x = PI / 2; return g;
}
export function screw() { const g = group(at(rodZ(0.0021, 0.0012, metal(0xb9bec5), 24), 0, 0, 0.0006)); for (const a of [0, PI / 2]) { const s = at(box(0.0028, 0.0005, 0.0003, std(0x2a2d33)), 0, 0, 0.0012); s.rotation.z = a + 0.5; g.add(s); } return g; }

// --------------------------------------------------------------- displays
const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g', '−': 'g', O: 'abcdef', L: 'fed', ' ': '', o: 'gcde' };
/** A seven-segment display. Anything after the number, such as a unit, is printed small beside it. */
export function digits(w, h, { led = '#ff4b33', places = 5, start = '' } = {}) {
  const lcd = !led, W = Math.round(w * 9000), H = Math.round(h * 9000), tex = canvasTexture(W, H, null, { k: 1 }), c = tex.userData.ctx;
  const ink = lcd ? '#17210f' : led, ghost = lcd ? 'rgba(20,30,12,.07)' : 'rgba(255,255,255,.045)';
  const draw = (raw) => {
    const t = String(raw ?? ''), m = t.match(/^([-−\d.: OLo]*)(.*)$/), num = m[1].trim(), unit = m[2].trim();
    if (lcd) { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#aebd97'); g.addColorStop(0.5, '#c3d0ac'); g.addColorStop(1, '#b4c39d'); c.fillStyle = g; } else c.fillStyle = '#0b0c0e'; c.fillRect(0, 0, W, H);
    if (!num && unit) { c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; let z = H * 0.5; do { c.font = `700 ${z}px ${SANS}`; z *= 0.94; } while (c.measureText(unit).width > W * 0.92); c.fillText(unit, W / 2, H / 2); tex.needsUpdate = true; return; }
    const big = H * 0.7, uw = unit ? H * 0.3 + unit.length * H * 0.12 : H * 0.12, cells = [...num].filter((x) => !'.:'.includes(x)).length, n = Math.max(places, cells), dots = [...num].filter((x) => x === ':').length, cw = Math.min(big * 0.62, (W - uw - H * 0.12) / (n + dots * 0.4)), dw = cw * 0.74, dh = Math.min(big, dw * 1.95), y0 = (H - dh) / 2, th = dw * 0.17, sl = 0.09;
    let x = W - uw - cw;
    const bar = (k, gx, col) => { const mid = y0 + dh / 2, q = th / 2, e = th * 0.62, X = (px, py) => gx + px + (mid - py) * sl; const P = { a: [[e, y0], [dw - e, y0], [dw - e - q, y0 + th], [e + q, y0 + th]], d: [[e + q, y0 + dh - th], [dw - e - q, y0 + dh - th], [dw - e, y0 + dh], [e, y0 + dh]], g: [[e, mid], [e + q, mid - q], [dw - e - q, mid - q], [dw - e, mid], [dw - e - q, mid + q], [e + q, mid + q]], f: [[0, y0 + e], [th, y0 + e + q], [th, mid - q - 1], [q, mid - 2], [0, mid - q]], e: [[0, mid + q], [q, mid + 2], [th, mid + q + 1], [th, y0 + dh - e - q], [0, y0 + dh - e]], b: [[dw, y0 + e], [dw - th, y0 + e + q], [dw - th, mid - q - 1], [dw - q, mid - 2], [dw, mid - q]], c: [[dw, mid + q], [dw - q, mid + 2], [dw - th, mid + q + 1], [dw - th, y0 + dh - e - q], [dw, y0 + dh - e]] }[k]; c.fillStyle = col; c.beginPath(); P.forEach(([px, py], i) => c[i ? 'lineTo' : 'moveTo'](X(px, py), py)); c.closePath(); c.fill(); };
    if (!lcd && num) { c.shadowColor = led; }
    const chars = [...num].reverse(); let used = 0, point = false;
    for (const ch of chars) {
      if (ch === '.') { point = true; continue; }
      if (ch === ':') { c.fillStyle = ink; x += cw * 0.6; for (const f of [0.32, 0.68]) { c.beginPath(); c.arc(x + dw * 0.1, y0 + dh * f, th * 0.6, 0, 7); c.fill(); } x -= cw; continue; }
      for (const k of 'abcdefg') bar(k, x, ghost); c.shadowBlur = lcd ? 0 : H * 0.07; for (const k of SEG[ch] || '') bar(k, x, ink);
      if (point) { c.fillStyle = ink; c.beginPath(); c.arc(x + dw + th * 0.75, y0 + dh - th * 0.45, th * 0.62, 0, 7); c.fill(); point = false; } c.shadowBlur = 0; x -= cw; used += 1;
    }
    if (num) for (; used < places; used++) { for (const k of 'abcdefg') bar(k, x, ghost); x -= cw; }
    if (unit) { c.fillStyle = ink; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.font = `700 ${H * 0.3}px ${SANS}`; c.fillText(unit, W - uw + H * 0.1, y0 + dh); }
    tex.needsUpdate = true;
  };
  draw(start); const scr = panel(w, h, tex, { basic: true }), pane = panel(w, h, null); pane.material = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, roughness: 0.05, metalness: 0.2, depthWrite: false }); pane.position.z = 0.0012; pane.userData.soft = true;
  const b = 0.0022, dark = plastic(0x101215, { roughness: 0.45 }), g = group(scr, pane); for (const [x, y, bw, bh] of [[0, h / 2 + b / 2, w + 2 * b, b], [0, -h / 2 - b / 2, w + 2 * b, b], [w / 2 + b / 2, 0, b, h], [-w / 2 - b / 2, 0, b, h]]) g.add(at(box(bw, bh, 0.003, dark), x, y, 0.0008));
  const out = group(g); g.position.z = 0.0012; out.userData.setText = draw; return out; // clear of the panel behind it
}

// ------------------------------------------------------------------ cases
/** An instrument case: a painted metal cover on a darker chassis, with feet, side vents, screws and a bezel round the front. Its top is flat, so other things can stand on it. */
export function housing(w, h, d, colour, { bezel = 0x22262c, vents = true } = {}) {
  const g = new THREE.Group(), cover = std(colour, { roughness: 0.48, metalness: 0.25 }), dark = plastic(bezel), foot = 0.004, H = h - foot;
  g.add(at(box(w, H * 0.985, d - 0.008, cover, 0.005), 0, foot + H / 2, -0.004), at(box(w * 0.985, 0.006, d * 0.97, dark, 0.002), 0, foot + 0.003, -0.002));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.007, 0.006, foot + 0.001, rubber(0x15171a), 28), x * (w / 2 - 0.016), foot / 2, z * (d / 2 - 0.018)));
  const t = 0.005, zf = d / 2 - 0.004; for (const [x, y, bw, bh] of [[0, h - t / 2 - 0.0004, w, t], [0, foot + t / 2, w, t], [w / 2 - t / 2, foot + H / 2, t, H], [-w / 2 + t / 2, foot + H / 2, t, H]]) g.add(at(box(bw, bh, 0.009, dark, 0.0016), x, y, zf));
  g.add(at(box(w - 0.004, H - 0.004, 0.004, dark), 0, foot + H / 2, d / 2 - 0.0036));
  if (vents) { const slot = std(0x0b0c0e, { roughness: 0.9 }), n = Math.round(d / 0.016) - 3; for (const s of [-1, 1]) for (let i = 0; i < n; i++) g.add(at(box(0.0006, h * 0.4, 0.0045, slot), s * (w / 2 + 0.0001), h * 0.52, -d / 2 + 0.03 + i * 0.012)); }
  return g;
}
const corners = (g, w, h, y, z) => { for (const i of [-1, 1]) for (const j of [-1, 1]) g.add(at(screw(), i * (w / 2 - 0.005), y + j * (h / 2 - 0.005), z)); };

// ------------------------------------------------------------ instruments
export function powerSupply() {
  const g = housing(0.24, 0.12, 0.18, 0x2c5f94), Z = 0.0892, ink = '#22303f', mid = 0.061;
  const face = printed(228, 106, '#e6eaee', (c) => {
    c.fillStyle = '#2c5f94'; c.fillRect(-114, -53, 228, 9.5); text(c, 'DC POWER SUPPLY', -101, 48.2, 5, { colour: '#fff', align: 'left' }); text(c, '0 – 12 V   5 A max', 101, 48.2, 4, { colour: '#dbe8f5', align: 'right', weight: 600 });
    for (const [t, y] of [['VOLTS', 39.6], ['AMPS', 6.8]]) text(c, t, -104, y, 3.2, { colour: ink, align: 'left' });
    scaleRound(c, 6, 13, 19, [0, 2, 4, 6, 8, 10, 12].map((v) => [v / 12, String(v)]), ink, { minor: 24, size: 4 }); text(c, 'VOLTAGE', 6, -12.5, 4, { colour: ink });
    text(c, 'FINE', 52, -7, 3.6, { colour: ink }); text(c, '−', 39.2, 7, 5, { colour: ink }); text(c, '+', 64.8, 7, 5, { colour: ink });
    text(c, 'POWER', 92, 35, 3.6, { colour: ink }); text(c, 'OVERLOAD', -87, -28.5, 3.3, { colour: ink, align: 'left' }); text(c, 'OUTPUT ON', -87, -38, 3.3, { colour: ink, align: 'left' });
    frame(c, 52.5, -33, 78, 23, 3, '#8b98a6'); text(c, 'DC OUTPUT', 52.5, -19.2, 3.4, { colour: ink }); text(c, '+', 16.5, -33, 7, { colour: '#c62f26' }); text(c, '−', 90, -33, 7, { colour: '#111' });
  });
  g.add(at(face, 0, mid, Z)); corners(g, 0.228, 0.106, mid, Z);
  const volts = digits(0.07, 0.022, { places: 4 }), amps = digits(0.07, 0.022, { led: '#37e07a', places: 4 }); g.add(at(volts, -0.069, mid + 0.023, Z), at(amps, -0.069, mid - 0.0095, Z));
  const V = dial({ key: 'V', label: 'Voltage' }, 0.015), fine = dial({ key: 'V', label: 'Fine voltage', fine: true, per: 2.4 }, 0.0085), sw = rocker({ key: 'on', label: 'Power' }), over = lamp(0xff3020), on = lamp(0x2fe070);
  g.add(at(V, 0.006, mid + 0.013, Z), at(fine, 0.052, mid + 0.0085, Z), at(sw, 0.092, mid + 0.017, Z + 0.0015), at(over, -0.094, mid - 0.0285, Z), at(on, -0.094, mid - 0.038, Z), at(jack(0xd2322a), 0.03, 0.028, 0.0895), at(jack(0x17191c), 0.075, 0.028, 0.0895));
  g.userData.setText = (t) => volts.userData.setText(t);
  let last = ''; g.userData.sync = (s, it) => { V.userData.turn((0.75 - (1.5 * s.V) / 12) * PI); fine.userData.turn(-s.V * 2.4); sw.userData.set(s.on); over.userData.set(s.on && s.tripped); on.userData.set(s.on && !s.tripped); const I = Math.abs(it?.elec?.main?.I || 0), a = !s.on ? '' : s.tripped ? 'OL' : `${I.toFixed(2)} A`; if (a !== last) { last = a; amps.userData.setText(a); return true; } return false; };
  return g;
}

export function signalGenerator() {
  const g = housing(0.22, 0.09, 0.2, 0xcfd5db), Z = 0.0992, mid = 0.046, ink = '#e9eef3';
  const face = printed(208, 77, '#2d3239', (c) => {
    text(c, 'SIGNAL GENERATOR', -93, 33.5, 4.4, { colour: ink, align: 'left' }); text(c, 'sine wave', 93, 33.5, 3.4, { colour: '#aab6c2', align: 'right', weight: 600 });
    scaleRound(c, 2, 8, 15.5, [[0, '1'], [0.27, '10'], [0.54, '100'], [0.81, '1k'], [1, '5k']], ink, { size: 3.6 }); text(c, 'FREQUENCY (Hz)', 2, -13, 3.4, { colour: ink });
    text(c, 'FINE', 39, -13, 3.4, { colour: ink }); text(c, '−', 28.5, 6, 4.5, { colour: ink }); text(c, '+', 49.5, 6, 4.5, { colour: ink });
    scaleRound(c, 70, 8, 11.5, [[0, '0'], [0.5, '5'], [1, '10']], ink, { minor: 10, size: 3.4 }); text(c, 'AMPLITUDE (V)', 70, -9, 3.2, { colour: ink }); text(c, 'OUTPUT', 95, 24, 3, { colour: ink });
    frame(c, 72.5, -27, 46, 17, 2.5, '#7b8794'); text(c, 'OUTPUT', 35, -27, 3.4, { colour: ink });
  });
  g.add(at(face, 0, mid, Z)); corners(g, 0.208, 0.077, mid, Z);
  const d = digits(0.066, 0.021, { places: 5 }), F = dial({ key: 'f', label: 'Frequency', log: true }, 0.0125), fine = dial({ key: 'f', label: 'Fine frequency', fine: true, per: 0.35 }, 0.008), A = dial({ key: 'amp', label: 'Amplitude' }, 0.009), sw = rocker({ key: 'on', label: 'Output' }, { w: 0.011, h: 0.018 });
  g.add(at(d, -0.063, mid + 0.011, Z), at(F, 0.002, mid + 0.008, Z), at(fine, 0.039, mid + 0.006, Z), at(A, 0.07, mid + 0.008, Z), at(sw, 0.095, mid + 0.01, Z + 0.0015), at(jack(0xd2322a), 0.06, 0.018, 0.0995), at(jack(0x17191c), 0.085, 0.018, 0.0995));
  g.userData.setText = d.userData.setText; g.userData.setFreq = (f) => d.userData.setText(`${f.toFixed(1)} Hz`);
  g.userData.sync = (s) => { F.userData.turn((0.75 - 1.5 * (Math.log(s.f) / Math.log(5000))) * PI); fine.userData.turn(-s.f * 0.35); A.userData.turn((0.75 - 0.15 * s.amp) * PI); sw.userData.set(s.on); };
  return g;
}

export function oscilloscope() {
  const g = housing(0.3, 0.17, 0.26, 0xc6ccd2), Z = 0.1292, mid = 0.0865, ink = '#26303b', TB = [0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50], VD = [0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5];
  const K = SHARP * 2, W = 400, H = 320, tex = canvasTexture(W * K, H * K, null, { k: 1 }), x = tex.userData.ctx; x.scale(K, K);
  const face = printed(288, 157, '#dfe3e7', (c) => {
    c.fillStyle = '#c3ccd4'; c.beginPath(); c.roundRect(44, -74, 96, 148, 3); c.fill(); text(c, 'DUAL TRACE OSCILLOSCOPE', -132, 72, 4.6, { colour: ink, align: 'left' });
    const list = (v) => v.map((q, i) => [i / (v.length - 1), q < 0.1 && q >= 0.01 ? `.0${Math.round(q * 100)}` : q < 1 ? `.${String(q).split('.')[1]}` : String(q)]);
    scaleRound(c, 92, 44, 16.5, list(TB), ink, { size: 3.6 }); text(c, 'TIME-BASE  ms / div', 92, 68.5, 3.8, { colour: ink });
    scaleRound(c, 68, -8, 12.5, list(VD), ink, { size: 3 }); scaleRound(c, 116, -8, 12.5, list(VD), ink, { size: 3 }); text(c, 'CH 1  V / div', 68, 12.5, 3.6, { colour: '#0d7a45' }); text(c, 'CH 2  V / div', 116, 12.5, 3.6, { colour: '#9a6b00' });
    for (const [t, a, b] of [['INPUT 1', 60, 90], ['INPUT 2', 105, 130]]) text(c, t, (a + b) / 2, -48, 3.4, { colour: ink }); line(c, 97.5, -46, 97.5, -72, 0.4, '#8593a1');
  });
  g.add(at(face, 0, mid, Z)); corners(g, 0.288, 0.157, mid, Z);
  const drawTraces = (traces = []) => {
    const bg = x.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, W * 0.62); bg.addColorStop(0, '#0c2a1c'); bg.addColorStop(1, '#04120b'); x.fillStyle = bg; x.fillRect(0, 0, W, H); x.strokeStyle = 'rgba(140,230,180,.3)'; x.lineWidth = 0.7;
    for (let i = 0; i <= 10; i++) { x.beginPath(); x.moveTo((i * W) / 10, 0); x.lineTo((i * W) / 10, H); x.stroke(); } for (let i = 0; i <= 8; i++) { x.beginPath(); x.moveTo(0, (i * H) / 8); x.lineTo(W, (i * H) / 8); x.stroke(); }
    x.lineWidth = 0.9; for (let i = 0; i <= 50; i++) { x.beginPath(); x.moveTo((i * W) / 50, H / 2 - 3); x.lineTo((i * W) / 50, H / 2 + 3); x.stroke(); } for (let i = 0; i <= 40; i++) { x.beginPath(); x.moveTo(W / 2 - 3, (i * H) / 40); x.lineTo(W / 2 + 3, (i * H) / 40); x.stroke(); }
    for (const tr of traces) {
      if (!tr || tr.on === false) continue; const { cycles = 0, amp = 0, offset = 0, phase = 0, decay = 0, color = '#6dffb0' } = tr; x.strokeStyle = color; x.shadowColor = color;
      for (const [lw, blur, al] of [[4.5, 10, 0.25], [1.7, 4, 1]]) { x.globalAlpha = al; x.lineWidth = lw; x.shadowBlur = blur * K; x.beginPath(); const step = cycles > 40 ? 0.25 : 0.8; for (let u = 0; u <= W; u += step) { const f = u / W, y = Math.max(1, Math.min(H - 1, H / 2 - (offset + Math.sin(f * cycles * PI * 2 - phase) * amp * Math.exp(-decay * f)) * (H / 2))); x[u ? 'lineTo' : 'moveTo'](u, y); } x.stroke(); } x.globalAlpha = 1; x.shadowBlur = 0;
    }
    tex.needsUpdate = true;
  };
  const draw = (one = { cycles: 2.5, amp: 0.6 }) => drawTraces([one]); draw();
  const sw = 0.162, sh = 0.1296, scr = panel(sw, sh, tex, { basic: true }), pane = panel(sw, sh, null); pane.material = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.09, roughness: 0.04, metalness: 0.2, depthWrite: false }); pane.userData.soft = true;
  const hood = plastic(0x1b1e23, { roughness: 0.5 }), sx = -0.05, sy = mid - 0.005; g.add(at(scr, sx, sy, Z + 0.0016), at(pane, sx, sy, Z + 0.0036)); for (const [a, b, w, h] of [[0, sh / 2 + 0.003, sw + 0.012, 0.006], [0, -sh / 2 - 0.003, sw + 0.012, 0.006], [sw / 2 + 0.003, 0, 0.006, sh], [-sw / 2 - 0.003, 0, 0.006, sh]]) g.add(at(box(w, h, 0.009, hood, 0.0018), sx + a, sy + b, Z + 0.003));
  const T = dial({ key: 'tb', label: 'Time-base', detents: TB }, 0.0135), A = dial({ key: 'vd', label: 'Channel 1 gain', detents: VD }, 0.01), B = dial({ key: 'vd2', label: 'Channel 2 gain', detents: VD }, 0.01);
  g.add(at(T, 0.092, mid + 0.044, Z), at(A, 0.068, mid - 0.008, Z), at(B, 0.116, mid - 0.008, Z)); for (const [c, px] of [[0xd2322a, 0.06], [0x17191c, 0.09], [0xe8b21c, 0.105], [0x17191c, 0.13]]) { const j = jack(c); j.scale.setScalar(0.82); g.add(at(j, px, 0.022, 0.1322)); }
  const near = (l, v) => { let b = 0; l.forEach((q, i) => { if (Math.abs(q - v) < Math.abs(l[b] - v)) b = i; }); return b / (l.length - 1); };
  g.userData.setWave = draw; g.userData.setTraces = drawTraces; g.userData.sync = (s) => { T.userData.turn((0.75 - 1.5 * near(TB, s.tb)) * PI); A.userData.turn((0.75 - 1.5 * near(VD, s.vd)) * PI); B.userData.turn((0.75 - 1.5 * near(VD, s.vd2 ?? s.vd)) * PI); };
  return g;
}

export function meter(unit, name, range) {
  const g = housing(0.13, 0.075, 0.11, 0x3a424c, { vents: false }), Z = 0.0542, mid = 0.0385, colour = { A: '#e4572e', V: '#2f7fe0', 'Ω': '#2aa56b' }[unit] || '#f2c230';
  const face = printed(120, 62, '#20242a', (c) => {
    c.fillStyle = colour; c.beginPath(); c.arc(43, -11, 12.5, 0, 7); c.fill(); text(c, unit, 43, 10.4, 15, { colour: '#fff' }); text(c, name, 43, -9, 3.7, { colour: '#f1f5f8' }); text(c, range, 43, -14.6, 3.1, { colour: '#a9b6c2', weight: 600 });
    frame(c, -20, -20.5, 60, 18, 2.5, '#6b7783'); text(c, '+', -45, -20.5, 6.5, { colour: '#ff6a5c' }); text(c, 'COM', 8, -20.5, 3.8, { colour: '#dfe6ec' }); if (unit === 'V' || unit === 'A') line(c, 24, 26, 24, -27, 0.3, '#48525d');
  });
  g.add(at(face, 0, mid, Z)); corners(g, 0.12, 0.062, mid, Z); const d = digits(0.074, 0.029, { led: null, places: 5, start: '0.00' });
  g.add(at(d, -0.0165, mid + 0.0095, Z), at(jack(0xd2322a), -0.035, 0.017, 0.0545), at(jack(0x17191c), -0.005, 0.017, 0.0545)); const grip = rubber(0x14161a); for (const s of [-1, 1]) g.add(at(box(0.003, 0.05, 0.08, grip, 0.0014), s * 0.0655, 0.039, 0));
  g.userData.setText = d.userData.setText; return g;
}

export function digitalTimer() {
  const g = housing(0.17, 0.08, 0.12, 0xdfe3e7), Z = 0.0592, mid = 0.041, ink = '#e9eef3';
  g.add(at(printed(160, 67, '#2d3239', (c) => { text(c, 'TIMER', -69, 28.5, 4.6, { colour: ink, align: 'left' }); text(c, '0.001 s', 69, 28.5, 3.4, { colour: '#aab6c2', align: 'right', weight: 600 }); for (const [x, t] of [[-52.5, 'MAGNET'], [52.5, 'TRAPDOOR']]) { frame(c, x, -25, 46, 15.5, 2.5, '#7b8794'); text(c, t, x, -13.3, 3.2, { colour: ink }); } text(c, 'RELEASE', -13, -13.3, 3.2, { colour: ink }); text(c, 'RESET', 13, -13.3, 3.2, { colour: ink }); }), 0, mid, Z)); corners(g, 0.16, 0.067, mid, Z);
  const d = digits(0.1, 0.027, { places: 5 }); g.add(at(d, 0, mid + 0.0085, Z), at(button({ press: 0, label: 'Switch the magnet off' }, 0.0052, 0xd2322a), -0.013, mid - 0.0235, Z), at(button({ press: 1, label: 'Reset' }, 0.0052, 0x4b5563), 0.013, mid - 0.0235, Z));
  for (const [c, x] of [[0xd2322a, -0.065], [0x17191c, -0.04], [0xd2322a, 0.04], [0x17191c, 0.065]]) g.add(at(jack(c), x, 0.016, 0.0595)); g.userData.setText = d.userData.setText; return g;
}

export function counter() {
  const g = housing(0.16, 0.07, 0.12, 0xdfe3e7), Z = 0.0592, mid = 0.036, ink = '#e9eef3';
  g.add(at(printed(150, 57, '#2d3239', (c) => { text(c, 'COUNTER', -64, 23.6, 4.4, { colour: ink, align: 'left' }); text(c, 'GM TUBE', 60, -5.5, 3.2, { colour: ink }); text(c, 'START', -52, -23.5, 3.2, { colour: ink }); text(c, 'RESET', -26, -23.5, 3.2, { colour: ink }); }), 0, mid, Z)); corners(g, 0.15, 0.057, mid, Z);
  const d = digits(0.098, 0.023, { places: 6, start: '0' }); g.add(at(d, -0.018, mid + 0.0055, Z), at(button({ press: 0, label: 'Start counting' }, 0.0048, 0x2aa56b), -0.052, mid - 0.0155, Z), at(button({ press: 1, label: 'Reset' }, 0.0048, 0x4b5563), -0.026, mid - 0.0155, Z), at(jack(0xe8b21c), 0.06, 0.02, 0.0595)); g.userData.setText = d.userData.setText; return g;
}

export function dataLogger() {
  const g = housing(0.16, 0.06, 0.12, 0x2f6f73, { vents: false }), Z = 0.0592, mid = 0.031, ink = '#eaf6f5';
  g.add(at(printed(150, 47, '#1d3436', (c) => { text(c, 'DATA LOGGER', -64, 19.5, 3.9, { colour: ink, align: 'left' }); text(c, 'GATE A', -50, -5, 3, { colour: ink }); text(c, 'GATE B', 50, -5, 3, { colour: ink }); text(c, 'CLEAR', 14, -17, 3, { colour: ink }); }), 0, mid, Z)); corners(g, 0.15, 0.047, mid, Z);
  const d = digits(0.12, 0.016, { led: '#5dffb0', places: 5 }); g.add(at(d, 0, mid + 0.0075, Z), at(button({ press: 0, label: 'Clear readings' }, 0.0046, 0xe8b21c), 0, mid - 0.0165, Z), at(jack(0xe8b21c), -0.05, 0.014, 0.0595), at(jack(0xe8b21c), 0.05, 0.014, 0.0595)); g.userData.setText = d.userData.setText; return g;
}

export function balance() {
  const g = new THREE.Group(), cream = plastic(0xe9ecef, { roughness: 0.42 }), dark = plastic(0x2a2f36); g.add(at(box(0.19, 0.042, 0.23, cream, 0.011), 0, 0.025, 0), at(box(0.184, 0.004, 0.224, dark, 0.0015), 0, 0.005, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.008, 0.007, 0.005, rubber(0x15171a), 28), x * 0.078, 0.0025, z * 0.098));
  g.add(at(cyl(0.07, 0.07, 0.004, dark, 72), 0, 0.048, -0.025), at(cyl(0.012, 0.012, 0.012, metal(), 32), 0, 0.053, -0.025)); const rim = mesh(new THREE.LatheGeometry([[0, 0], [0.0645, 0], [0.0665, 0.0012], [0.067, 0.0032], [0.0655, 0.004], [0, 0.004]].map((p) => new THREE.Vector2(...p)), 96), metal(0xd9dde2, { roughness: 0.22 })); rim.geometry.type = 'CylinderGeometry'; g.add(at(rim, 0, 0.059, -0.025));
  const slope = new THREE.Group(); slope.position.set(0, 0.0505, 0.084); slope.rotation.x = -(PI / 2 - 0.35); g.add(slope); slope.add(at(box(0.172, 0.056, 0.016, dark, 0.004), 0, 0, -0.008));
  slope.add(at(printed(166, 50, '#252a31', (c) => { text(c, 'TARE', 62, -11, 3.8, { colour: '#fff' }); text(c, 'g', 62, 20, 4, { colour: '#8fa0b0' }); text(c, 'max 5000 g    d = 0.01 g', -24, -20, 3.2, { colour: '#aab6c2', weight: 600 }); }), 0, 0, 0.0003)); const d = digits(0.096, 0.025, { led: null, places: 6, start: '0.00 g' }); slope.add(at(d, -0.024, 0.004, 0.0006), at(button({ press: 0, label: 'Tare: set to zero' }, 0.0078, 0x2f7fe0), 0.062, 0.006, 0.0006));
  g.userData.setText = d.userData.setText; g.userData.panTop = 0.063; return g;
}

export function stopwatch() {
  const g = new THREE.Group(), y = plastic(0xf0b91e, { roughness: 0.4 }), k = plastic(0x1a1d22, { roughness: 0.45 }), lathe = (pts, m) => mesh(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(...p)), 96), m), body = lathe([[0, 0], [0.031, 0], [0.0345, 0.002], [0.0352, 0.007], [0.034, 0.0122], [0.0305, 0.0142], [0, 0.0142]], k), rim = lathe([[0.0335, 0.0035], [0.037, 0.0052], [0.0372, 0.0088], [0.0335, 0.0105]], y);
  body.geometry.type = rim.geometry.type = 'CylinderGeometry'; g.add(body, rim); const top = new THREE.Group(); top.rotation.x = -PI / 2; top.position.y = 0.0143; g.add(top);
  top.add(at(printed(50, 38, '#1a1d22', (c) => { c.fillStyle = '#262b32'; c.beginPath(); c.roundRect(-24, -17, 48, 34, 6); c.fill(); text(c, 'START / STOP', -12, 14.4, 2.4, { colour: '#f0b91e' }); text(c, 'RESET', 14.5, 14.4, 2.4, { colour: '#dfe6ec' }); text(c, 'DIGITAL STOPWATCH', 0, -13.6, 2.5, { colour: '#aab6c2' }); }), 0, -0.001, 0.0002)); const d = digits(0.043, 0.0158, { led: null, places: 6, start: '00:00.00' }); top.add(at(d, 0, -0.0005, 0.0004));
  const push = (x, c, ctl) => { const b = button(ctl, 0.0048, c); b.rotation.y = PI; const a = Math.atan2(x, 0.034); b.position.set(Math.sin(a) * 0.0345, 0.0072, -Math.cos(a) * 0.0345); b.rotation.y = PI - a; g.add(b); }; push(-0.017, 0xd2322a, { press: 0, label: 'Start or stop' }); push(0.017, 0x9aa3ad, { press: 1, label: 'Reset' });
  const loop = mesh(new THREE.TorusGeometry(0.0062, 0.0014, 12, 36), metal()); loop.rotation.x = PI / 2; loop.position.set(0, 0.0072, -0.0405); g.add(loop); g.userData.setText = d.userData.setText; return g;
}
