// Hand-held and analogue instruments: the multimeter, moving-coil meters, a stop clock and a digital thermometer.
import { THREE, std, metal, plastic, rubber, mesh, box, cyl, sphere, rodZ, at, group, panel } from './kit.js';
import { dial, button, jack, digits, printed, screw } from './panels.js';
import { PI, v3, live, steel, turned, slab, spinX, label, type, stroke, ring, V2, SANS } from './parts.js';

// ------------------------------------------------------------ multimeter
const DC = '\u2393', AC = '\u223f';
/** The positions of the dial, clockwise from the top. k: what it measures; max: the top of the range. */
export const RANGES = [
  { k: 'off', t: 'OFF', name: 'Off' },
  { k: 'V', max: 200, dp: 1, t: '200', name: 'DC volts, up to 200 V' }, { k: 'V', max: 20, dp: 2, t: '20', name: 'DC volts, up to 20 V' }, { k: 'V', max: 2, dp: 3, t: '2', name: 'DC volts, up to 2 V' }, { k: 'V', max: 0.2, dp: 1, per: 1e-3, u: 'mV', t: '200m', name: 'DC volts, up to 200 mV' },
  { k: 'V~', max: 20, dp: 2, t: '20', name: 'AC volts, up to 20 V' }, { k: 'V~', max: 2, dp: 3, t: '2', name: 'AC volts, up to 2 V' },
  { k: 'diode', t: 'diode', name: 'Diode test' },
  { k: 'Ω', max: 200, dp: 1, t: '200', name: 'Resistance, up to 200 Ω' }, { k: 'Ω', max: 2e3, dp: 3, per: 1e3, u: 'kΩ', t: '2k', name: 'Resistance, up to 2 kΩ' }, { k: 'Ω', max: 2e4, dp: 2, per: 1e3, u: 'kΩ', t: '20k', name: 'Resistance, up to 20 kΩ' }, { k: 'Ω', max: 2e5, dp: 1, per: 1e3, u: 'kΩ', t: '200k', name: 'Resistance, up to 200 kΩ' }, { k: 'Ω', max: 2e6, dp: 3, per: 1e6, u: 'MΩ', t: '2M', name: 'Resistance, up to 2 MΩ' },
  { k: 'A', max: 2e-3, dp: 3, per: 1e-3, u: 'mA', R: 100, t: '2m', name: 'DC current, up to 2 mA' }, { k: 'A', max: 0.02, dp: 2, per: 1e-3, u: 'mA', R: 10, t: '20m', name: 'DC current, up to 20 mA' }, { k: 'A', max: 0.2, dp: 1, per: 1e-3, u: 'mA', R: 1, t: '200m', name: 'DC current, up to 200 mA' }, { k: 'A', max: 10, dp: 2, t: '10', name: 'DC current, up to 10 A' },
];
const STEP = (2 * PI) / 18, TIP = 0.7, LIFT = 0.078; // TIP: how far back it leans
const onFace = (x, y, z) => [x, y * Math.cos(TIP) + z * Math.sin(TIP) + LIFT, -y * Math.sin(TIP) + z * Math.cos(TIP)];
const SOCK = [['10A', -0.026], ['-', 0], ['+', 0.026]], LOW = -0.0665;
export const MULTI_TERMS = SOCK.map(([id, x]) => ({ id, pos: onFace(x, LOW, 0.0335), dir: [0, Math.sin(TIP), Math.cos(TIP)], label: { '10A': '10 A', '-': 'COM', '+': 'VΩmA' }[id] }));

export function multimeter() {
  const b = new THREE.Group(), yellow = rubber(0xf7b516), dark = plastic(0x24282e), Z = 0.0166; yellow.roughness = 0.72;
  b.add(slab(0.09, 0.176, 0.03, 0.016, yellow, { bevel: 0.0045 }), at(slab(0.0785, 0.163, 0.008, 0.009, dark, { bevel: 0.001 }), 0, 0, 0.0125));
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.add(at(box(0.0022, 0.004, 0.02, rubber(0xdf9c08), 0.001), s * 0.0452, -0.028 + i * 0.0085, 0)); // grips
  const C = { V: '#ffffff', 'V~': '#ffd24a', diode: '#c8d0d8', 'Ω': '#7fe0a8', A: '#ff8f7d', off: '#ffffff' }, cy = -12;
  b.add(at(printed(76, 160, '#24282e', (c) => {
    type(c, 'DIGITAL MULTIMETER', 0, 76.4, 3.1, { colour: '#f7b516' }); type(c, 'HOLD', -22, 33.2, 2.5); type(c, 'LIGHT', 22, 33.2, 2.5);
    c.fillStyle = '#30353c'; c.beginPath(); c.arc(0, -cy, 36.6, 0, 7); c.fill();
    const p = (i, r) => { const a = i * STEP; return [Math.sin(a) * r, cy + Math.cos(a) * r]; };
    const arc = (i, j, col) => { c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath(); c.arc(0, -cy, 35, -PI / 2 + (i - 0.42) * STEP, -PI / 2 + (j + 0.42) * STEP); c.stroke(); };
    arc(1, 4, C.V); arc(5, 6, C['V~']); arc(8, 12, C['Ω']); arc(13, 16, C.A);
    RANGES.forEach((r, i) => { stroke(c, [p(i, 19.2), p(i, 21.4)], 0.55, C[r.k]); if (r.k === 'diode') { const [x, y] = p(i, 27); stroke(c, [[x - 3.4, y], [x + 3.4, y]], 0.45, '#fff'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x - 1.6, -y - 1.7); c.lineTo(x + 1.4, -y); c.lineTo(x - 1.6, -y + 1.7); c.fill(); stroke(c, [[x + 1.5, y - 1.7], [x + 1.5, y + 1.7]], 0.45, '#fff'); } else type(c, r.t, ...p(i, 27.2), 3.5, { colour: C[r.k] }); });
    type(c, `V ${DC}`, 33, 17.5, 4.6, { colour: C.V }); type(c, `V ${AC}`, 33.4, -35, 4.2, { colour: C['V~'] }); type(c, 'Ω', -32.5, -38.5, 5.2, { colour: C['Ω'] }); type(c, `A ${DC}`, -33, 17.5, 4.6, { colour: C.A });
    c.strokeStyle = '#69727c'; c.lineWidth = 0.35; c.beginPath(); c.roundRect(-36.5, 51.6, 73, 27, 2.5); c.stroke();
    for (const [t, x] of [['10 A', -26], ['COM', 0], ['VΩmA', 26]]) type(c, t, x, -54.6, 3.2); type(c, 'max 10 A', -26, -77.2, 2, { colour: '#aab4be' }); type(c, 'fused 500 mA', 26, -77.2, 2, { colour: '#aab4be' });
  }), 0, 0, Z));
  const d = digits(0.062, 0.027, { led: null, places: 4 }), glow = panel(0.062, 0.027, null); glow.material = new THREE.MeshBasicMaterial({ color: 0x9dff6a, transparent: true, opacity: 0, depthWrite: false, toneMapped: false }); glow.userData.soft = true; live(glow);
  const knob = dial({ key: 'pos', label: 'Dial', detents: RANGES.map((_, i) => i), sweep: STEP * (RANGES.length - 1), reach: 0.034 }, 0.0155, { colour: 0x14161a, capMat: plastic(0x2e343b) }), hold = button({ press: 0, label: 'Hold the reading' }, 0.0042, 0xf7b516), light = button({ press: 1, label: 'Light' }, 0.0042, 0x5b6b7c);
  b.add(at(live(d), 0, 0.0555, Z), at(glow, 0, 0.0555, Z + 0.0022), at(knob, 0, cy / 1000, Z), at(hold, -0.013, 0.0333, Z), at(light, 0.0125, 0.0333, Z));
  for (const [id, x] of SOCK) { const j = jack(id === '-' ? 0x15171a : 0xd2322a); j.scale.set(0.86, 1, 0.86); b.add(at(j, x, LOW, Z - 0.0002)); }
  b.rotation.x = -TIP; b.position.y = LIFT;
  const leg = slab(0.05, 0.12, 0.004, 0.01, plastic(0x30353c), { bevel: 0.0008 }); leg.rotation.x = 0.42; leg.position.set(0, 0.0548, -0.083); // the fold-out stand
  const g = group(b, leg); g.userData.setText = d.userData.setText;
  g.userData.sync = (s) => { knob.userData.turn(-s.pos * STEP); const o = s.light && s.pos ? 0.3 : 0; if (glow.material.opacity !== o) { glow.material.opacity = o; return true; } return false; };
  return g;
}

// ------------------------------------------------------------ moving coil
/** What is printed on each moving-coil meter. ranges: full-scale values; n: small divisions; every: divisions between numbers. */
export const COILS = {
  analogueAmmeter: { unit: 'A', name: 'AMPERES', ranges: [1, 5], n: 50, every: 10, colour: '#c62f26' },
  analogueVoltmeter: { unit: 'V', name: 'VOLTS', ranges: [5, 15], n: 50, every: 10, colour: '#2257c4' },
  galvanometer: { unit: 'mA', name: 'MILLIAMPERES', ranges: [5], n: 50, every: 10, centre: true, colour: '#0c7852' },
};
const SWEEP = PI / 2, LEAN = 0.3, PIV = -33, RAD = 57; // the needle swings 90°; sizes in millimetres
const swing = (f) => SWEEP * (0.5 - f);
export function coilMeter(kind) {
  const K = COILS[kind], g = new THREE.Group(), black = plastic(0x1b1d21, { roughness: 0.38 }), w = 0.14;
  const side = new THREE.Shape([[0.052, 0.004], [0.052, 0.03], [0.0245, 0.121], [0.018, 0.125], [-0.046, 0.125], [-0.052, 0.119], [-0.052, 0.004]].map(V2)), geo = new THREE.ExtrudeGeometry(side, { depth: w - 0.004, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 3, steps: 1 });
  geo.translate(0, 0, -(w - 0.004) / 2); geo.rotateY(-PI / 2);
  geo.type = 'BoxGeometry'; g.add(mesh(geo, black)); for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(at(cyl(0.007, 0.006, 0.005, rubber(0x15171a), 24), x * 0.055, 0.0025, z * 0.038));
  const F = new THREE.Group(); F.position.set(0, 0.0757, 0.0402); F.rotation.x = -LEAN; g.add(F); const W = 124, H = 82, ink = '#17191d';
  F.add(at(box(0.128, 0.086, 0.002, plastic(0x0e0f12)), 0, 0, 0.0002), at(printed(W, H, '#fbfaf4', (c) => {
    const P = (f, r) => { const a = swing(f); return [-Math.sin(a) * r, PIV + Math.cos(a) * r]; }, show = (i, top) => +(K.centre ? ((i / K.n) * 2 - 1) * top : (i / K.n) * top).toFixed(3);
    c.strokeStyle = '#b9c6d2'; c.lineWidth = 3.4; c.beginPath(); c.arc(0, -PIV, RAD - 5.4, -PI / 2 - SWEEP / 2, -PI / 2 + SWEEP / 2); c.stroke(); c.strokeStyle = '#eef3f7'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -PIV, RAD - 5, -PI / 2 - SWEEP / 2, -PI / 2 + SWEEP / 2); c.stroke(); // the mirror, for lining up your eye
    c.strokeStyle = ink; c.lineWidth = 0.4; c.beginPath(); c.arc(0, -PIV, RAD, -PI / 2 - SWEEP / 2, -PI / 2 + SWEEP / 2); c.stroke();
    for (let i = 0; i <= K.n; i++) { const big = i % K.every === 0, mid = i % (K.every / 2) === 0; stroke(c, [P(i / K.n, RAD), P(i / K.n, RAD + (big ? 5.2 : mid ? 3.8 : 2.6))], big ? 0.6 : 0.28, ink); if (big) { type(c, String(show(i, K.ranges.at(-1))).replace('-', '−'), ...P(i / K.n, RAD + 8.6), 4.6, { colour: ink }); if (K.ranges[1]) type(c, String(show(i, K.ranges[0])), ...P(i / K.n, RAD - 10.6), 3.7, { colour: K.colour }); } }
    type(c, K.unit, 0, 1, 14, { colour: K.colour, weight: 800 }); type(c, K.name, 0, -10, 2.9, { colour: ink }); type(c, 'class 2.5', -53, -36.6, 2.1, { colour: '#69727c', align: 'left', weight: 600 }); type(c, K.centre ? 'centre zero' : 'DC', 53, -36.6, 2.1, { colour: '#69727c', align: 'right', weight: 600 });
  }, { rough: 0.85 }), 0, 0, 0.0014));
  const needle = live(new THREE.Group()), red = std(0x15171a); needle.position.set(0, PIV / 1000, 0.0042); needle.add(at(box(0.0007, 0.052, 0.0006, red), 0, 0.028, 0), at(box(0.00035, 0.011, 0.0005, red), 0, 0.0575, 0), at(box(0.0024, 0.012, 0.0008, red), 0, -0.006, 0)); F.add(needle);
  F.add(at(slab(0.128, 0.019, 0.007, 0.002, black, { bevel: 0.0008 }), 0, -0.0345, 0.0046), at(rodZ(0.0042, 0.0016, metal(0x8c949c), 32), 0, PIV / 1000, 0.0086), at(box(0.0056, 0.0009, 0.0004, std(0x1b1d21)), 0, PIV / 1000, 0.0095)); // the zero screw
  const rim = plastic(0x14161a, { roughness: 0.35 }); for (const [x, y, a, b] of [[0, 0.0425, 0.13, 0.004], [0, -0.0425, 0.13, 0.004], [0.0635, 0, 0.004, 0.086], [-0.0635, 0, 0.004, 0.086]]) F.add(at(box(a, b, 0.009, rim, 0.0012), x, y, 0.0036));
  const pane = panel(0.124, 0.082, null); pane.material = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.02, metalness: 0.3, depthWrite: false }); pane.userData.soft = true; F.add(at(pane, 0, 0, 0.0078));
  g.add(at(printed(134, 24, '#1b1d21', (c) => { type(c, '+', -32, 0, 7, { colour: '#ff7a6b' }); type(c, '−', 32, 0, 7); if (K.ranges[1]) K.ranges.forEach((r, i) => { const s = i ? 1 : -1; type(c, `${r} ${K.unit}`, s * 18.5, 5.2, 3.9, { colour: i ? '#fff' : '#ff9d90' }); stroke(c, [[s * 8.6, 4.4], [s * 10.9, 5.5]], 0.5, '#fff'); }); else type(c, 'CENTRE-ZERO GALVANOMETER', 0, 0, 2.6, { colour: '#c9d1d9' }); }), 0, 0.0172, 0.0542));
  g.add(at(jack(0xd2322a), -0.048, 0.017, 0.0545), at(jack(0x17191c), 0.048, 0.017, 0.0545)); let knob; if (K.ranges[1]) g.add(at((knob = dial({ key: 'r', label: 'Range', detents: K.ranges, sweep: 2.24 }, 0.0068)), 0, 0.0172, 0.0543));
  g.userData.setNeedle = (f) => { needle.rotation.z = swing(f); }; g.userData.setNeedle(K.centre ? 0.5 : 0); if (knob) g.userData.sync = (s) => knob.userData.turn(s.r === K.ranges[0] ? 1.12 : -1.12);
  return g;
}

// ------------------------------------------------------------- stop clock
/** A mechanical bench stop clock. The long hand goes round once a minute; the small dial counts the minutes. */
export function stopClock() {
  const g = new THREE.Group(), R = 0.055, f = new THREE.Group(), body = plastic(0x1c3a5e, { roughness: 0.36 }), ink = '#17191d'; f.position.set(0, 0.073, 0); f.rotation.x = -0.16;
  const can = turned([[0, -0.019], [0.046, -0.019], [0.0535, -0.014], [0.0575, -0.004], [0.0585, 0.01], [0.0575, 0.0155], [0.0545, 0.0168], [0.0535, 0.0125], [0, 0.0125]], body); can.rotation.x = PI / 2; f.add(can); const lip = ring(0.0562, 0.0016, steel(), 2 * PI, 80); lip.position.z = 0.0166; f.add(lip);
  f.add(at(label(107, 107, null, (c) => {
    c.fillStyle = '#fcfbf6'; c.beginPath(); c.arc(0, 0, 53.4, 0, 7); c.fill(); const P = (t, r, x = 0, y = 0) => [x + Math.sin(t * 2 * PI) * r, y + Math.cos(t * 2 * PI) * r];
    for (let i = 0; i < 300; i++) { const s = i % 5 === 0, five = i % 25 === 0; stroke(c, [P(i / 300, 51), P(i / 300, 51 - (five ? 6 : s ? 4.4 : 2))], five ? 0.8 : s ? 0.4 : 0.16, ink); } for (let i = 5; i <= 60; i += 5) type(c, String(i), ...P(i / 60, 40), 6.2, { colour: ink, weight: 800 });
    c.strokeStyle = '#69727c'; c.lineWidth = 0.3; c.beginPath(); c.arc(0, -17, 12, 0, 7); c.stroke(); for (let i = 0; i < 30; i++) stroke(c, [P(i / 30, 12, 0, 17), P(i / 30, i % 5 ? 10.8 : 9.8, 0, 17)], i % 5 ? 0.2 : 0.45, ink); for (let i = 5; i <= 30; i += 5) type(c, String(i), ...P(i / 30, 7.6, 0, 17), 2.8, { colour: '#c62f26' });
    type(c, 'STOP CLOCK', 0, -14.5, 3.4, { colour: ink }); type(c, '1 division = 0.2 s', 0, -19.4, 2.4, { colour: '#69727c', weight: 600 });
  }), 0, 0, 0.0128));
  const hand = (len, w, c, tail) => live(group(at(box(w, len, 0.0007, std(c)), 0, len / 2, 0), at(box(w * 1.6, tail, 0.0007, std(c)), 0, -tail / 2, 0), rodZ(w * 1.5, 0.0012, std(c), 24))), sec = at(hand(0.0485, 0.0011, 0x17191d, 0.013), 0, 0, 0.0158), min = at(hand(0.0095, 0.0007, 0xc62f26, 0.002), 0, 0.017, 0.0146); f.add(sec, min);
  const glass = mesh(new THREE.CircleGeometry(0.054, 64), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.08, roughness: 0.02, metalness: 0.3, depthWrite: false }), { shadow: false }); glass.userData.soft = true; f.add(at(glass, 0, 0, 0.0172));
  const top = (x, c, ctl) => { const b = button(ctl, 0.0052, c), a = Math.asin(x / R); b.rotation.order = 'ZXY'; b.rotation.set(-PI / 2, 0, -a); b.position.set(Math.sin(a) * 0.0575, Math.cos(a) * 0.0575, 0); return b; }; f.add(top(-0.02, 0xd2322a, { press: 0, label: 'Start or stop' }), top(0.02, 0xb9c1c9, { press: 1, label: 'Back to zero' }));
  const handle = ring(0.0105, 0.0017, steel(), PI); handle.position.set(0, 0.0575, 0); f.add(handle); g.add(f);
  for (const s of [-1, 1]) { const foot = at(turned([[0, 0], [0.006, 0], [0.0072, 0.004], [0.005, 0.02], [0.0052, 0.034]], body), s * 0.031, 0, 0.004); foot.rotation.z = s * 0.18; g.add(foot); } g.add(at(box(0.05, 0.005, 0.034, body, 0.002), 0, 0.0026, -0.006), at(box(0.012, 0.022, 0.012, body, 0.002), 0, 0.013, -0.008));
  g.userData.setTime = (t) => { sec.rotation.z = -((Math.round(t * 5) / 5) % 60) * (PI / 30); min.rotation.z = -(t / 1800) * 2 * PI; }; g.userData.setTime(0); return g;
}

// ---------------------------------------------------- digital thermometer
/** A probe thermometer. The tip is at the origin and it stands upwards, like the glass one. */
export function digitalThermometer() {
  const body = plastic(0xf2f4f6, { roughness: 0.4 }), dark = plastic(0x2b6f73), d = digits(0.0205, 0.0095, { led: null, places: 4 }); d.rotation.z = 0; live(d);
  const g = group(turned([[0, 0], [0.0009, 0.0012], [0.0019, 0.007], [0.0019, 0.15]], steel(), { seg: 28 }), at(turned([[0, 0], [0.0032, 0], [0.0058, 0.006], [0.0058, 0.014], [0, 0.014]], dark), 0, 0.15, 0), at(slab(0.03, 0.062, 0.013, 0.007, body, { bevel: 0.002 }), 0, 0.192, 0), at(slab(0.0262, 0.0165, 0.002, 0.002, dark), 0, 0.206, 0.0064), at(d, 0, 0.206, 0.0076), at(label(22, 8, null, (c) => { type(c, '−50 to 200 °C', 0, 0, 2.5, { colour: '#454b53' }); }), 0, 0.1905, 0.00665));
  const hold = button({ press: 0, label: 'Hold the reading' }, 0.0036, 0x2b6f73); g.add(at(hold, 0, 0.1775, 0.0063), at(label(16, 4, null, (c) => type(c, 'HOLD', 0, 0, 2.3, { colour: '#454b53' })), 0, 0.1686, 0.00665)); g.userData.setText = d.userData.setText; return g;
}
