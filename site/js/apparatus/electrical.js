// Circuit components on boards, with the circuit symbol printed beside each one.
import { THREE, std, metal, plastic, rubber, glass, mesh, box, cyl, sphere, rodX, at, group, terminal, canvasTexture } from './kit.js';
import { PI, v3, live, steel, brass, iron, clear, turned, turnedX, bent, ring, slab, spinX, cast, label, type, stroke, windings, bolt, hole, knurled } from './parts.js';
import { rule } from './mechanics.js';

const INK = '#1a1d21';
// ---------------------------------------------------------------- symbols (in millimetres, centred, 10 wide)
const SYMBOL = {
  resistor: (c) => stroke(c, [[-5, -1.9], [5, -1.9], [5, 1.9], [-5, 1.9]], 0.55, INK, true),
  lamp: (c) => { c.strokeStyle = INK; c.lineWidth = 0.55; c.beginPath(); c.arc(0, 0, 3.4, 0, 7); c.stroke(); for (const s of [-1, 1]) stroke(c, [[-2.4, 2.4 * s], [2.4, -2.4 * s]], 0.5, INK); stroke(c, [[-5, 0], [-3.4, 0]], 0.55, INK); stroke(c, [[3.4, 0], [5, 0]], 0.55, INK); },
  diode: (c) => { stroke(c, [[-5, 0], [5, 0]], 0.55, INK); c.fillStyle = INK; c.beginPath(); c.moveTo(-2, -2.5); c.lineTo(1.9, 0); c.lineTo(-2, 2.5); c.fill(); stroke(c, [[2.1, -2.5], [2.1, 2.5]], 0.7, INK); },
  led: (c) => { SYMBOL.diode(c); for (const x of [0.6, 2.8]) { stroke(c, [[x, 2.9], [x + 1.9, 4.6]], 0.4, INK); c.fillStyle = INK; c.beginPath(); c.moveTo(x + 2.5, -5.1); c.lineTo(x + 1.2, -4.6); c.lineTo(x + 2, -3.8); c.fill(); } },
  thermistor: (c) => { SYMBOL.resistor(c); stroke(c, [[-5, -4], [-3, -4], [3.6, 4]], 0.5, INK); },
  ldr: (c) => { SYMBOL.resistor(c); for (const x of [-3.4, -0.8]) { stroke(c, [[x - 1.6, 4.9], [x, 3]], 0.4, INK); c.fillStyle = INK; c.beginPath(); c.moveTo(x + 0.5, -2.4); c.lineTo(x - 0.8, -2.9); c.lineTo(x + 0.2, -3.8); c.fill(); } },
  capacitor: (c) => { stroke(c, [[-5, 0], [-1, 0]], 0.55, INK); stroke(c, [[1, 0], [5, 0]], 0.55, INK); for (const x of [-1, 1]) stroke(c, [[x, -3.2], [x, 3.2]], 0.8, INK); type(c, '+', -3.6, 2.4, 3.2, { colour: INK }); },
  switch: (c) => { for (const x of [-3.4, 3.4]) { c.fillStyle = INK; c.beginPath(); c.arc(x, 0, 0.7, 0, 7); c.fill(); } stroke(c, [[-5, 0], [-3.4, 0], [2.6, 2.6]], 0.55, INK); stroke(c, [[3.4, 0], [5, 0]], 0.55, INK); },
  cell: (c) => { stroke(c, [[-5, 0], [-0.9, 0]], 0.55, INK); stroke(c, [[0.9, 0], [5, 0]], 0.55, INK); stroke(c, [[-0.9, -1.7], [-0.9, 1.7]], 1, INK); stroke(c, [[0.9, -3.4], [0.9, 3.4]], 0.5, INK); type(c, '+', 3.4, 2.4, 3.2, { colour: INK }); },
};
/** A label you can change later. */
function nameplate(w, h, text, { bg = '#f4f2ea', fg = INK, size = h * 0.62 } = {}) {
  const S = 20, t = canvasTexture(w * S, h * S, null, { k: 1 }), c = t.userData.ctx, m = mesh(new THREE.PlaneGeometry(w / 1000, h / 1000), std(0xffffff, { map: t, roughness: 0.5 }), { shadow: false });
  m.userData.setText = (s) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = bg; c.fillRect(0, 0, w * S, h * S); c.translate((w * S) / 2, (h * S) / 2); c.scale(S, S); c.textBaseline = 'middle'; type(c, s, 0, 0, Math.min(size, (w * 1.7) / Math.max(1, s.length)), { colour: fg }); t.needsUpdate = true; }; m.userData.setText(text); return m;
}
/** A plastic board with two 4 mm sockets (a on the left, b on the right), its symbol on top and its name on the front. */
export function componentBase(len = 0.11, { label: text, symbol, top = 0xf1efe7 } = {}) {
  const g = group(at(spinX(slab(len, 0.045, 0.0125, 0.005, plastic(0x23272d), { bevel: 0.0014 })), 0, 0.0083, 0), at(spinX(slab(len - 0.006, 0.039, 0.002, 0.0035, plastic(top), { bevel: 0.0006 })), 0, 0.015, 0), at(terminal(0xd2322a), -len / 2 + 0.014, 0.016, 0), at(terminal(0x1b1d20), len / 2 - 0.014, 0.016, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.004, 0.0035, 0.0022, rubber(0x111316), 16), x * (len / 2 - 0.008), 0.0011, z * 0.014));
  const W = len * 1000 - 8, k = len * 500 - 14; g.add(at(spinX(label(W, 38, null, (c) => { for (const s of [-1, 1]) stroke(c, [[s * k, -8], [s * k, -13], [s * 5, -13]], 0.55, INK); if (symbol) { c.save(); c.translate(0, 13); SYMBOL[symbol](c); c.restore(); } })), 0, 0.01615, 0));
  if (text) { const p = nameplate(52, 8.4, text, { bg: '#23272d', fg: '#ffffff' }); p.position.set(0, 0.0082, 0.0226); g.add(p); g.userData.setLabel = p.userData.setText; } return g;
}
/** The bare wire ends of a component, from the sockets up to its body. */
const legs = (x, y, o = {}) => { const m = metal(0xc6ccd2, { roughness: 0.25 }); return [-1, 1].map((s) => bent([[s * 0.041, 0.0235, 0], [s * 0.0405, 0.031, 0], [s * 0.036, y - 0.001, 0], [s * (x + 0.008), y, 0], [s * x, y, 0]], o.r || 0.0005, m, { n: 8, seg: 8, tight: 0.3 })); };

// ------------------------------------------------------------ components
const BANDS = [0x17191c, 0x7a4120, 0xd0322a, 0xe8791e, 0xf2c82c, 0x2b9a4b, 0x2f5fc4, 0x7b4bb0, 0x8a9098, 0xf4f4f0];
export function fixedResistor() {
  const g = componentBase(0.11, { label: '10 Ω', symbol: 'resistor' }), y = 0.0375, body = turnedX([[0, -0.0115], [0.0016, -0.0115], [0.0042, -0.0102], [0.0047, -0.0082], [0.0043, -0.0056], [0.0037, -0.0042], [0.0037, 0.0042], [0.0043, 0.0056], [0.0047, 0.0082], [0.0042, 0.0102], [0.0016, 0.0115], [0, 0.0115]], std(0xdcc49a, { roughness: 0.45 })); body.position.y = y; g.add(body, ...legs(0.011, y));
  const rings = [-0.0072, -0.0026, 0.0004, 0.0074].map((x, i) => { const m = std(0xc99a35, { roughness: i === 3 ? 0.3 : 0.45, metalness: i === 3 ? 0.6 : 0 }), b = rodX(i === 0 || i === 3 ? 0.00475 : 0.00382, 0.0017, m, 32); b.position.set(x, y, 0); return live(b); }); g.add(...rings);
  const name = g.userData.setLabel; g.userData.setLabel = (t) => { name(t); const R = parseFloat(t) * (/k/.test(t) ? 1000 : 1); if (!(R > 0)) return; const e = Math.floor(Math.log10(R)) - 1, n = Math.round(R / 10 ** e); rings[0].material.color.setHex(BANDS[Math.floor(n / 10)]); rings[1].material.color.setHex(BANDS[n % 10]); rings[2].material.color.setHex(e < 0 ? 0xc99a35 : BANDS[e]); }; // the colour code is the real one for its value
  g.userData.setLabel('10 Ω'); g.userData.paintOver = () => { name('? Ω'); rings.forEach((r) => r.material.color.setHex(0x3b4450)); }; return g;
}
export function filamentLamp() {
  const g = componentBase(0.11, { label: '6 V  0.5 A', symbol: 'lamp' }), cream = plastic(0xece7da, { roughness: 0.35 }), threads = []; threads.push([0, 0.034]); for (let i = 0; i < 5; i++) threads.push([0.0071, 0.034 + i * 0.0022], [0.0079, 0.0351 + i * 0.0022]); threads.push([0.0071, 0.046], [0, 0.046]);
  g.add(turned([[0, 0.016], [0.0135, 0.016], [0.0135, 0.0182], [0.0118, 0.0196], [0.0118, 0.031], [0.0108, 0.0335], [0.0084, 0.0335], [0, 0.0335]], cream), turned(threads, metal(0xcfae6c, { roughness: 0.28 })));
  for (const s of [-1, 1]) g.add(bent([[s * 0.041, 0.0235, 0], [s * 0.032, 0.0215, 0.002], [s * 0.02, 0.0185, 0.002], [s * 0.012, 0.019, 0]], 0.0011, plastic(s < 0 ? 0xc5352b : 0x23272d)));
  const bulb = live(turned([[0.0064, 0.0455], [0.0066, 0.0475], [0.0105, 0.052], [0.0136, 0.0575], [0.0142, 0.062], [0.0128, 0.0675], [0.0088, 0.0722], [0.004, 0.0742], [0, 0.0745]], glass(0xfffdf2, { opacity: 0.2, roughness: 0.02, metalness: 0.2 }), { seg: 48, hollow: true }));
  const hot = std(0x3a2a1c, { emissive: 0xffab3a, emissiveIntensity: 0, roughness: 0.4 }), curl = []; for (let i = 0; i <= 90; i++) { const a = i / 90, t = a * 14 * 2 * PI; curl.push(v3(-0.0045 + 0.009 * a, 0.0625 + Math.sin(a * PI) * 0.0012 + Math.sin(t) * 0.0006, Math.cos(t) * 0.0006)); }
  const fil = live(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curl), 220, 0.00022, 6), hot)), halo = live(at(sphere(0.0095, new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 20), 0, 0.062, 0)); halo.userData.soft = true;
  g.add(bulb, fil, halo, at(turned([[0, 0], [0.0022, 0.0005], [0.0014, 0.006], [0, 0.0068]], clear({ opacity: 0.4 })), 0, 0.047, 0)); for (const s of [-1, 1]) g.add(bent([[s * 0.0009, 0.0475, 0], [s * 0.0016, 0.055, 0], [s * 0.0046, 0.0625, 0]], 0.0002, steel(), { seg: 6 }));
  g.userData.setBrightness = (b) => { hot.emissiveIntensity = b * 4; bulb.material.emissive.setHex(0xffd27a); bulb.material.emissiveIntensity = b * 0.7; halo.material.opacity = Math.min(0.75, b * 0.6); }; return g;
}
export function diode() {
  const g = componentBase(0.11, { label: 'DIODE 1N4001', symbol: 'diode' }), y = 0.0365, b = turnedX([[0, -0.0078], [0.0036, -0.0078], [0.0041, -0.0072], [0.0041, 0.0072], [0.0036, 0.0078], [0, 0.0078]], plastic(0x17191c, { roughness: 0.3 })); b.position.y = y; g.add(b, at(rodX(0.00418, 0.0022, std(0xd8dde2, { roughness: 0.35 }), 36), 0.0047, y, 0), ...legs(0.0075, y, { r: 0.0007 })); return g;
}
export function thermistor() {
  const g = componentBase(0.11, { label: 'THERMISTOR (NTC)', symbol: 'thermistor' }), m = metal(0xc6ccd2, { roughness: 0.25 }), disc = turned([[0, -0.0017], [0.0052, -0.0017], [0.0064, -0.0011], [0.0068, 0], [0.0064, 0.0011], [0.0052, 0.0017], [0, 0.0017]], std(0x2f6a4c, { roughness: 0.35 })); disc.rotation.x = PI / 2; disc.position.y = 0.05; g.add(disc);
  for (const s of [-1, 1]) g.add(bent([[s * 0.041, 0.0235, 0], [s * 0.039, 0.0295, 0], [s * 0.024, 0.0325, 0], [s * 0.0045, 0.0375, 0], [s * 0.0028, 0.046, 0]], 0.0005, m, { seg: 8 })); return g;
}
export function ldr() {
  const g = componentBase(0.11, { label: 'LDR', symbol: 'ldr' }), m = metal(0xc6ccd2, { roughness: 0.25 }), face = label(18, 18, null, (c) => { c.fillStyle = '#ead9ac'; c.beginPath(); c.arc(0, 0, 8.6, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(0, 0, 7.6, 0, 7); c.clip(); const z = []; for (let i = 0; i < 8; i++) z.push([i % 2 ? -5 : 5, 6.2 - i * 1.75], [i % 2 ? -5 : 5, 6.2 - (i + 1) * 1.75 + 0.4]); stroke(c, z, 0.85, '#b23a20'); c.restore(); c.fillStyle = '#c9cfd5'; for (const x of [-6.9, 6.9]) { c.beginPath(); c.arc(x, 0, 0.8, 0, 7); c.fill(); } });
  const head = group(spinX(turned([[0, -0.0016], [0.0087, -0.0016], [0.0092, -0.001], [0.0092, 0.0012], [0.0086, 0.0014], [0, 0.0014]], std(0xd9c690, { roughness: 0.35 })), PI / 2), at(face, 0, 0, 0.00148), spinX(at(turned([[0, 0.0015], [0.0089, 0.0015], [0.0091, 0.0019], [0, 0.0024]], clear({ opacity: 0.12 })), 0, 0, 0), PI / 2)); head.position.y = 0.0505; head.rotation.x = -0.25; g.add(head);
  for (const s of [-1, 1]) g.add(bent([[s * 0.041, 0.0235, 0], [s * 0.039, 0.0295, 0], [s * 0.024, 0.0325, -0.001], [s * 0.005, 0.0365, -0.002], [s * 0.004, 0.0455, -0.001]], 0.0005, m, { seg: 8 })); return g;
}
export function capacitor() {
  const g = componentBase(0.11, { label: '1000 µF', symbol: 'capacitor' }), sleeve = plastic(0x1f3f78, { roughness: 0.28 }), can = turned([[0, 0.018], [0.0084, 0.018], [0.0092, 0.0188], [0.0092, 0.0212], [0.0086, 0.0222], [0.0086, 0.0232], [0.0092, 0.0242], [0.0092, 0.0448], [0.0086, 0.0456], [0.0074, 0.0456]], sleeve);
  const strip = mesh(new THREE.CylinderGeometry(0.00928, 0.00928, 0.0262, 24, 1, true, 0.3, 0.62), std(0xd5dce4, { roughness: 0.4 })); strip.position.y = 0.0321; const vent = std(0x8f979f); g.add(can, strip, turned([[0, 0.0454], [0.0076, 0.0454]], metal(0xd0d5da, { roughness: 0.35 })), at(box(0.011, 0.0003, 0.0006, vent), 0, 0.0455, 0), at(box(0.0006, 0.0003, 0.011, vent), 0, 0.0455, 0));
  for (let i = 0; i < 4; i++) { const a = 0.61, m = box(0.0026, 0.0007, 0.0002, std(0x1f3f78)); m.position.set(Math.sin(a) * 0.00935, 0.0235 + i * 0.0058, Math.cos(a) * 0.00935); m.rotation.y = a; g.add(m); } // the stripe marks the negative leg
  for (const s of [-1, 1]) g.add(bent([[s * 0.041, 0.0235, 0], [s * 0.032, 0.0205, 0], [s * 0.016, 0.0178, 0], [s * 0.004, 0.0185, 0]], 0.0005, metal(0xc6ccd2, { roughness: 0.25 }), { seg: 8 })); return g;
}
const LED_COLOURS = { red: 0xff2a1a, amber: 0xffa020, yellow: 0xffe030, green: 0x30ff50, blue: 0x3060ff };
export function led() {
  const g = componentBase(0.11, { label: 'LED', symbol: 'led' }), lens = std(0xff2a1a, { transparent: true, opacity: 0.62, emissive: 0, roughness: 0.08, metalness: 0.1 }), y = 0.0385, dome = live(turned([[0, 0], [0.0062, 0], [0.0062, 0.0017], [0.0053, 0.0019], [0.0053, 0.0092], [0.0046, 0.0121], [0.0028, 0.0139], [0, 0.0145]], lens, { seg: 40 })); dome.position.y = y;
  const m = metal(0xd2d7dc, { roughness: 0.2 }), chip = live(at(box(0.0007, 0.0005, 0.0007, std(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0 })), -0.0006, y + 0.0062, 0)), halo = live(at(sphere(0.012, new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), 20), 0, y + 0.007, 0)); halo.userData.soft = true;
  g.add(dome, chip, halo, at(box(0.0034, 0.0022, 0.001, m), -0.001, y + 0.0048, 0), at(box(0.0012, 0.0026, 0.001, m), 0.0019, y + 0.0046, 0)); for (const s of [-1, 1]) g.add(bent([[s * 0.041, 0.0235, 0], [s * 0.034, 0.0225, 0], [s * 0.01, 0.0225, 0], [s * 0.0017, 0.026, 0], [s * 0.0017, y, 0]], 0.00035, m, { seg: 8 }));
  let col = 0xff2a1a; g.userData.setColour = (n) => { col = LED_COLOURS[n] || 0xffffff; lens.color.setHex(col); halo.material.color.setHex(col); }; g.userData.setGlow = (b) => { lens.emissive.setHex(col); lens.emissiveIntensity = Math.min(2, b * 2); chip.material.emissiveIntensity = Math.min(3, b * 4); halo.material.opacity = Math.min(0.5, b * 0.4); }; return g;
}

// -------------------------------------------------------------- switches
const jaw = (o = {}) => group(at(box(0.0022, 0.0105, 0.009, brass(), 0.0006), 0, 0.0052, 0.0022), at(box(0.0022, 0.0105, 0.009, brass(), 0.0006), 0, 0.0052, -0.0022), at(box(0.011, 0.0018, 0.012, brass(), 0.0006), 0, 0.0009, 0)); // spring contacts
export function switchSPST() {
  const g = componentBase(0.11, { label: 'SWITCH', symbol: 'switch' }), post = (x) => group(at(box(0.0085, 0.0018, 0.0125, brass(), 0.0005), x, 0.0168, 0), ...[-1, 1].map((s) => at(box(0.007, 0.01, 0.0014, brass(), 0.0005), x, 0.0215, s * 0.0034)));
  const pivot = new THREE.Group(); pivot.position.set(-0.022, 0.0235, 0); pivot.add(at(box(0.05, 0.0062, 0.0015, brass(), 0.0004), 0.0235, 0, 0), at(turnedX([[0, 0], [0.0032, 0], [0.0046, 0.0025], [0.0046, 0.0135], [0.0034, 0.0162], [0, 0.0168]], plastic(0xd2322a, { roughness: 0.32 })), 0.0465, 0, 0)); pivot.userData.ctl = { key: 'closed', kind: 'toggle', label: 'Switch' };
  g.add(post(-0.022), post(0.02), pivot, at(spinX(cyl(0.0014, 0.0014, 0.0105, steel(), 16), PI / 2), -0.022, 0.0235, 0)); for (const s of [-1, 1]) g.add(bent([[s * 0.041, 0.0215, 0.002], [s * 0.036, 0.0178, 0.002], [s * 0.026, 0.0176, 0.001]], 0.0009, brass(), { seg: 8 }));
  g.userData.setClosed = (c) => { pivot.rotation.z = c ? -0.02 : 0.62; }; g.userData.setClosed(false); return g;
}
export function switchSPDT() {
  const g = group(at(spinX(slab(0.12, 0.06, 0.0125, 0.005, plastic(0x23272d), { bevel: 0.0014 })), 0, 0.0083, 0), at(spinX(slab(0.114, 0.054, 0.002, 0.0035, plastic(0xf1efe7), { bevel: 0.0006 })), 0, 0.015, 0), at(terminal(0xd2322a), -0.045, 0.016, 0.012), at(terminal(0x1b1d20), 0, 0.016, -0.018), at(terminal(0x2f62cf), 0.045, 0.016, 0.012)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.004, 0.0035, 0.0022, rubber(0x111316), 16), x * 0.052, 0.0011, z * 0.022));
  for (const s of [-1, 1]) g.add(at(jaw(), s * 0.0243, 0.016, 0.0152)); g.children.slice(-2).forEach((j, i) => { j.rotation.y = (i ? -1 : 1) * (PI / 2 - 0.75) + PI / 2; });
  const pivot = new THREE.Group(); pivot.position.set(0, 0.0235, -0.008); pivot.add(at(box(0.0015, 0.0058, 0.036, brass(), 0.0004), 0, 0, 0.018), at(group(spinX(turned([[0, 0], [0.0032, 0], [0.0046, 0.0025], [0.0046, 0.0125], [0.0034, 0.0152], [0, 0.0158]], plastic(0xf2b91c, { roughness: 0.32 })), PI / 2)), 0, 0, 0.033), at(cyl(0.0042, 0.0042, 0.0095, brass(), 28), 0, -0.0025, 0), at(bolt(0.0018), 0, 0.0022, 0)); pivot.userData.ctl = { key: 'pos', kind: 'toggle', label: 'Switch', values: ['A', 'B'] }; g.add(pivot);
  g.add(at(spinX(label(112, 52, null, (c) => { type(c, 'A', -45, -20, 5.5, { colour: '#c0392b' }); type(c, 'B', 45, -20, 5.5, { colour: '#2f62cf' }); for (const s of [-1, 1]) stroke(c, [[s * 38, -12], [s * 29, -14]], 0.6, INK); type(c, 'COMMON', -19, 19, 3, { colour: INK }); })), 0, 0.01615, 0), at(nameplate(62, 8, 'TWO-WAY SWITCH', { bg: '#23272d', fg: '#fff' }), 0, 0.0082, 0.0301));
  g.userData.setPosition = (p) => { pivot.rotation.y = p === 'A' ? -0.75 : p === 'B' ? 0.75 : 0; }; g.userData.setPosition('A'); return g;
}

// ---------------------------------------------------------------- supply
export function cellHolder() {
  const body = plastic(0x1c1f24), cell = rodless(), g = group(at(spinX(slab(0.104, 0.042, 0.0095, 0.004, body, { bevel: 0.0012 })), 0, 0.0068, 0), at(box(0.06, 0.013, 0.0022, body, 0.0008), 0, 0.0175, 0.0098), at(box(0.06, 0.013, 0.0022, body, 0.0008), 0, 0.0175, -0.0098), at(box(0.003, 0.02, 0.0215, body, 0.0008), 0.0335, 0.0205, 0), at(box(0.003, 0.02, 0.0215, body, 0.0008), -0.0335, 0.0205, 0), at(terminal(0x1b1d20), -0.043, 0.014, 0), at(terminal(0xd2322a), 0.043, 0.014, 0)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.004, 0.0035, 0.0022, rubber(0x111316), 16), x * 0.045, 0.0011, z * 0.014));
  cell.position.y = 0.0235; g.add(cell, at(box(0.0006, 0.013, 0.008, steel()), 0.0317, 0.0235, 0)); const pts = []; for (let i = 0; i <= 60; i++) { const a = (i / 60) * 5 * 2 * PI, r = 0.0058 - (i / 60) * 0.003; pts.push(v3(-0.0318 + (i / 60) * 0.005, 0.0235 + Math.sin(a) * r, Math.cos(a) * r)); } g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.0004, 6), steel())); // the spring
  g.add(at(nameplate(44, 6.4, '+  1.5 V CELL  −', { bg: '#1c1f24', fg: '#ffffff' }), 0, 0.007, 0.0211)); g.children.at(-1).userData.setText('−   1.5 V CELL   +'); return g;
}
/** An AA cell with its printed sleeve. The + end points along +x. */
function rodless() {
  const t = canvasTexture(1000, 900, (c) => { c.fillStyle = '#1f9650'; c.fillRect(0, 0, 1000, 900); c.fillStyle = '#f3c32a'; c.fillRect(0, 0, 1000, 190); c.fillStyle = '#16181c'; c.fillRect(0, 180, 1000, 22); for (const x of [250, 750]) { c.save(); c.translate(x, 560); c.rotate(-PI / 2); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = '800 150px "Atkinson Next", Arial'; c.fillText('1.5 V', 40, -70); c.font = '700 66px "Atkinson Next", Arial'; c.fillText('AA  ALKALINE', 40, 60); c.restore(); c.fillStyle = '#16181c'; c.font = '800 150px "Atkinson Next", Arial'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('+', x, 95); } });
  const tube = mesh(new THREE.CylinderGeometry(0.00725, 0.00725, 0.0485, 48, 1, true), std(0xffffff, { map: t, roughness: 0.28, metalness: 0.25 })), g = group(tube, turned([[0, 0.0268], [0.0024, 0.0268], [0.0027, 0.0264], [0.0027, 0.0248], [0.0062, 0.0246], [0.0072, 0.0238]].reverse(), steel({ side: THREE.DoubleSide })), turned([[0, -0.0246], [0.0062, -0.0246], [0.0072, -0.0238]], steel({ side: THREE.DoubleSide }))); g.rotation.z = -PI / 2; g.rotation.y = 0; return group(g);
}

// ------------------------------------------------------------- resistors
export function rheostat({ slider = 0.5 } = {}) {
  const L = 0.26, y = 0.04, end = (x) => group(at(slabX(0.05, 0.068, 0.018, 0.005, iron(0x2a2f36)), x, 0.036, 0), at(box(0.026, 0.005, 0.062, iron(0x2a2f36), 0.002), x, 0.0045, 0), at(cyl(0.005, 0.0045, 0.002, rubber(0x111316), 16), x, 0.001, 0.025), at(cyl(0.005, 0.0045, 0.002, rubber(0x111316), 16), x, 0.001, -0.025));
  const w = windings(86), tube = rodX(0.0172, L - 0.034, w, 64); tube.position.y = y; const former = rodX(0.0158, L - 0.02, std(0xe9e2d2, { roughness: 0.8 }), 48); former.position.y = y;
  const bar = group(at(box(L - 0.01, 0.0076, 0.0076, steel(), 0.0008), 0, 0.074, 0)), slide = group(at(slab(0.03, 0.0175, 0.024, 0.004, plastic(0x17191d), { bevel: 0.0015 }), 0, 0.0745, 0)); for (let i = 0; i < 5; i++) slide.add(at(box(0.0012, 0.0016, 0.02, plastic(0x2c3138), 0.0004), -0.008 + i * 0.004, 0.0836, 0)); for (const s of [-1, 1]) slide.add(bent([[0, 0.067, s * 0.005], [0.001, 0.0622, s * 0.004], [0.004, 0.0577, s * 0.002]], 0.0012, brass(), { seg: 8 }));
  slide.add(at(box(0.009, 0.0016, 0.008, brass(), 0.0006), 0.004, 0.0577, 0)); slide.userData.ctl = { key: 'f', kind: 'slide', axis: 'x', label: 'Slider' };
  const g = group(end(-L / 2), end(L / 2), tube, former, bar, slide, at(terminal(0xd2322a), -L / 2, 0.07, 0.012), at(terminal(0x1b1d20), L / 2, 0.07, 0.012), at(terminal(0x2f62cf), -L / 2, 0.07, -0.012), at(label(30, 11, '#f4f2ea', (c) => { type(c, '15 Ω   5 A', 0, 0, 4.4, { colour: INK }); }, { r: 1 }), L / 2 + 0.0002, 0.04, 0)); const plate = g.children.at(-1); plate.rotation.y = PI / 2; plate.position.x = L / 2 + 0.0093; for (const s of [-1, 1]) g.add(at(spinZ(bolt(0.0032), s), s * (L / 2 + 0.0088), 0.055, 0));
  g.userData.setSlider = (f) => { slide.position.x = (f - 0.5) * (L - 0.06); }; g.userData.setSlider(slider); return g;
}
const slabX = (w, h, d, r, m) => { const s = slab(w, h, d, r, m, { bevel: 0.0015 }); s.rotation.y = PI / 2; return s; };
const spinZ = (o, s) => { o.rotation.z = -s * PI / 2; return o; };

export function resistanceWire() {
  const g = group(rule({ length: 1 })), wire = rodX(0.00045, 1.05, metal(0xdfc08a, { roughness: 0.22 }), 10); wire.position.set(0, 0.012, 0.004); g.add(wire);
  for (const s of [-1, 1]) g.add(at(spinX(slab(0.034, 0.052, 0.026, 0.004, plastic(0x23272d), { bevel: 0.0015 })), s * 0.525, 0.0165, 0), at(spinX(slab(0.03, 0.046, 0.0016, 0.003, plastic(0xf1efe7), { bevel: 0.0004 })), s * 0.525, 0.0298, 0), at(turned([[0, 0], [0.0052, 0], [0.0052, 0.002], [0.0036, 0.003], [0, 0.003]], brass()), s * 0.517, 0.0302, 0.004), at(bent([[s * 0.5175, 0.0308, 0.004], [s * 0.509, 0.0305, 0.004], [s * 0.505, 0.02, 0.004], [s * 0.497, 0.0125, 0.004]], 0.00045, metal(0xdfc08a), { seg: 8 }), 0, 0, 0));
  g.add(at(terminal(0xd2322a), -0.525, 0.03, 0.012));
  // a crocodile clip
  const red = rubber(0x1b1d20), clip = live(group(at(box(0.0075, 0.002, 0.021, steel(), 0.0007), 0, 0.0152, 0.0035), at(box(0.0075, 0.002, 0.021, steel(), 0.0007), 0, 0.0095, 0.0035), at(group(spinX(turned([[0, 0], [0.0046, 0], [0.0052, 0.003], [0.0052, 0.016], [0.0036, 0.021], [0.0027, 0.028], [0, 0.028]], red), -PI / 2)), 0, 0.0132, -0.004))); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) clip.add(at(box(0.0068, 0.0014, 0.001, steel()), 0, 0.0123 + s * 0.0016, 0.0035 + i * 0.0023)); clip.add(spinY(at(cyl(0.0032, 0.0032, 0.0085, steel(), 24), 0, 0.0124, -0.0052)));
  g.add(clip); g.userData.setClip = (L) => { clip.position.x = -0.5 + L; }; g.userData.setClip(0.5); return g;
}
const spinY = (o) => { o.rotation.z = PI / 2; return o; };
