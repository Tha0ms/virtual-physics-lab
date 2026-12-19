// More apparatus models: components, waves & optics, fields, gases, nuclear.
// Origin = centre of the base resting on y = 0 unless noted.
import {
  THREE, std, metal, plastic, rubber, glass, mesh, box, cyl, sphere, rodX, rodZ, at, group,
  canvasTexture, panel, lcd, labelTexture, scaleTexture, faceBox, lead, terminal, knob,
} from './kit.js';
import { button } from './panels.js';
import { rule } from './models.js';

const PI = Math.PI;

function frontTerminal(color, x, y, z) {
  const t = terminal(color);
  t.rotation.x = PI / 2;
  t.position.set(x, y, z);
  return t;
}

/** Small label plate facing +z. Returns mesh with userData.setText. */
function plate(w, h, text, { bg = '#f4f4f0', fg = '#1d2733', px = 64 } = {}) {
  const W = 256, H = Math.max(48, Math.round((W * h) / w));
  const tex = canvasTexture(W, H);
  const ctx = tex.userData.ctx;
  const draw = (t) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `bold ${Math.min(px, H * 0.7)}px system-ui, sans-serif`;
    ctx.fillText(t, W / 2, H / 2 + 2);
    tex.needsUpdate = true;
  };
  draw(text);
  const m = panel(w, h, tex);
  m.userData.setText = draw;
  return m;
}

/** Black component board with two 4 mm terminals (a = left/red, b = right/black). */
export function componentBase(len = 0.11, { label } = {}) {
  const base = box(len, 0.016, 0.045, plastic(0x24272c), 0.003);
  base.position.y = 0.008;
  const g = group(base,
    at(terminal(0xd23b3b), -len / 2 + 0.014, 0.016, 0),
    at(terminal(0x1b1b1b), len / 2 - 0.014, 0.016, 0));
  if (label) {
    const p = plate(0.05, 0.011, label, { bg: '#24272c', fg: '#f2f2f2' });
    p.position.set(0, 0.008, 0.0226);
    g.add(p);
    g.userData.setLabel = p.userData.setText;
  }
  return g;
}

export function fixedResistor({ label = '10 Ω' } = {}) {
  const g = componentBase(0.11, { label });
  const body = rodX(0.0042, 0.02, std(0xd9c39a, { roughness: 0.6 }), 20);
  body.position.y = 0.04;
  g.add(body);
  [0x8b4513, 0x111111, 0x111111, 0xd4af37].forEach((c, i) => {
    const b = rodX(0.0044, 0.0018, std(c), 20);
    b.position.set(-0.007 + i * 0.0045 + (i === 3 ? 0.003 : 0), 0.04, 0);
    g.add(b);
  });
  g.add(lead([[-0.041, 0.03, 0], [-0.03, 0.04, 0], [-0.01, 0.04, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }));
  g.add(lead([[0.01, 0.04, 0], [0.03, 0.04, 0], [0.041, 0.03, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }));
  return g;
}

export function diode() {
  const g = componentBase(0.11, { label: 'DIODE ▶|' });
  const body = rodX(0.004, 0.018, std(0x1b1b1b, { roughness: 0.4 }), 20); body.position.y = 0.04;
  const band = rodX(0.0042, 0.003, std(0xd9d9d9), 20); band.position.set(0.006, 0.04, 0);
  g.add(body, band,
    lead([[-0.041, 0.03, 0], [-0.03, 0.04, 0], [-0.009, 0.04, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }),
    lead([[0.009, 0.04, 0], [0.03, 0.04, 0], [0.041, 0.03, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }));
  return g;
}

export function thermistor() {
  const g = componentBase(0.11, { label: 'THERMISTOR' });
  const bead = sphere(0.0065, std(0x6b3a1e, { roughness: 0.5 }), 16); bead.position.y = 0.05; bead.scale.set(1, 1, 0.5);
  g.add(bead,
    lead([[-0.041, 0.03, 0], [-0.02, 0.035, 0], [-0.003, 0.046, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }),
    lead([[0.003, 0.046, 0], [0.02, 0.035, 0], [0.041, 0.03, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }));
  return g;
}

export function ldr() {
  const g = componentBase(0.11, { label: 'LDR' });
  const tex = canvasTexture(128, 128, (ctx) => {
    ctx.fillStyle = '#e8d9b0'; ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#b5341c'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(20, 24);
    for (let i = 0; i < 6; i++) { ctx.lineTo(108, 24 + i * 16); ctx.lineTo(20, 32 + i * 16); }
    ctx.stroke();
  });
  const disc = cyl(0.009, 0.009, 0.004, std(0xffffff, { map: tex }), 24);
  disc.rotation.x = PI / 2; disc.position.set(0, 0.05, 0);
  g.add(disc,
    lead([[-0.041, 0.03, 0], [-0.02, 0.035, 0], [-0.004, 0.042, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }),
    lead([[0.004, 0.042, 0], [0.02, 0.035, 0], [0.041, 0.03, 0]], 0xb8bcc2, { r: 0.0006, plugs: false }));
  return g;
}

export function capacitor({ label = '1000 µF' } = {}) {
  const g = componentBase(0.11, { label });
  const can = cyl(0.009, 0.009, 0.028, std(0x2f5fa8, { roughness: 0.35 }), 28); can.position.y = 0.032;
  const top = cyl(0.0088, 0.0088, 0.001, metal(0xc8ccd2), 28); top.position.y = 0.0465;
  const stripe = box(0.004, 0.026, 0.001, std(0xe8ecf0)); stripe.position.set(0.004, 0.032, 0.0089);
  g.add(can, top, stripe);
  return g;
}

/** Single-pole switch. userData.setClosed(bool). */
export function switchSPST() {
  const g = componentBase(0.11, { label: 'SWITCH' });
  const contact = box(0.012, 0.006, 0.012, metal(0xc8a24a)); contact.position.set(0.02, 0.019, 0);
  const pivot = new THREE.Group(); pivot.position.set(-0.022, 0.022, 0);
  const lever = box(0.05, 0.004, 0.008, metal(0xc8a24a)); lever.position.x = 0.025;
  const handle = box(0.012, 0.012, 0.012, plastic(0xd23b3b), 0.003); handle.position.set(0.05, 0.004, 0);
  pivot.add(lever, handle); pivot.userData.ctl = { key: 'closed', kind: 'toggle', label: 'Switch' };
  g.add(contact, pivot, at(box(0.008, 0.012, 0.01, metal(0x888888)), -0.022, 0.019, 0));
  g.userData.setClosed = (c) => { pivot.rotation.z = c ? -0.04 : 0.6; };
  g.userData.setClosed(false);
  return g;
}

/** Two-way switch: terminals A (left), C (common, middle back), B (right). userData.setPosition('A'|'B'). */
export function switchSPDT() {
  const base = box(0.12, 0.016, 0.06, plastic(0x24272c), 0.003); base.position.y = 0.008;
  const g = group(base,
    at(terminal(0xd23b3b), -0.045, 0.016, 0.012),
    at(terminal(0x1b1b1b), 0.0, 0.016, -0.018),
    at(terminal(0x2f6fde), 0.045, 0.016, 0.012));
  const pA = box(0.01, 0.006, 0.01, metal(0xc8a24a)); pA.position.set(-0.03, 0.019, 0.01);
  const pB = box(0.01, 0.006, 0.01, metal(0xc8a24a)); pB.position.set(0.03, 0.019, 0.01);
  const pivot = new THREE.Group(); pivot.position.set(0, 0.024, -0.008);
  const lever = box(0.004, 0.004, 0.034, metal(0xc8a24a)); lever.position.z = 0.017;
  const handle = box(0.012, 0.012, 0.012, plastic(0xf2c230), 0.003); handle.position.z = 0.036;
  pivot.add(lever, handle); pivot.userData.ctl = { key: 'pos', kind: 'toggle', label: 'Switch', values: ['A', 'B'] };
  const lbl = plate(0.05, 0.01, 'A   ·   B', { bg: '#24272c', fg: '#f2f2f2' }); lbl.position.set(0, 0.008, 0.0302);
  g.add(pA, pB, pivot, lbl);
  g.userData.setPosition = (p) => { pivot.rotation.y = p === 'A' ? 0.75 : p === 'B' ? -0.75 : 0; };
  g.userData.setPosition('A');
  return g;
}

/** 1.5 V cell in a holder: + on the right. */
export function cellHolder({ label = '1.5 V' } = {}) {
  const base = box(0.1, 0.014, 0.04, plastic(0x24272c), 0.003); base.position.y = 0.007;
  const cell = rodX(0.0072, 0.05, std(0x2b9a4b, { roughness: 0.35 }), 24); cell.position.y = 0.023;
  const capP = rodX(0.0028, 0.004, metal(), 12); capP.position.set(0.027, 0.023, 0);
  const wrap = rodX(0.0074, 0.016, std(0xe9e9e9), 24); wrap.position.set(-0.012, 0.023, 0);
  const lbl = plate(0.03, 0.008, label, { bg: '#2b9a4b', fg: '#ffffff' }); lbl.position.set(0.006, 0.023, 0.0074);
  const clipM = metal(0xc0c4ca);
  return group(base, cell, capP, wrap, lbl,
    at(box(0.004, 0.022, 0.018, clipM), 0.032, 0.022, 0), at(box(0.004, 0.022, 0.018, clipM), -0.03, 0.022, 0),
    at(terminal(0x1b1b1b), -0.043, 0.014, 0), at(terminal(0xd23b3b), 0.043, 0.014, 0));
}

/** Resistance wire stretched along a metre rule; crocodile clip lead slides. userData.setClip(L). */
export function resistanceWire() {
  const r = rule({ length: 1.0 });
  const g = group(r);
  const blockM = plastic(0x24272c);
  g.add(at(box(0.03, 0.03, 0.05, blockM, 0.004), -0.525, 0.015, 0), at(box(0.03, 0.03, 0.05, blockM, 0.004), 0.525, 0.015, 0));
  const wire = rodX(0.0005, 1.05, metal(0xd6b37a, { roughness: 0.3 }), 6);
  wire.position.set(0, 0.012, 0.004);
  g.add(wire);
  g.add(at(terminal(0xd23b3b), -0.525, 0.03, 0.012));
  const clip = group(
    at(box(0.012, 0.012, 0.03, plastic(0x1b1b1b), 0.003), 0, 0.02, -0.004),
    at(box(0.004, 0.006, 0.02, metal(0xc0c4ca)), 0, 0.012, 0.006),
  );
  g.add(clip);
  g.userData.setClip = (L) => { clip.position.x = -0.5 + L; };
  g.userData.setClip(0.5);
  return g;
}

// ------------------------------------------------------------------ waves

export function vibrationGenerator() {
  const body = box(0.1, 0.1, 0.09, plastic(0x2b2f36), 0.01); body.position.y = 0.05;
  const cone = cyl(0.03, 0.03, 0.004, plastic(0x3d434b), 28); cone.position.y = 0.102;
  const peg = group(
    at(cyl(0.003, 0.003, 0.05, metal(), 12), 0, 0.025, 0),
    at(box(0.012, 0.012, 0.004, metal()), 0, 0.05, 0),
  );
  peg.position.y = 0.104;
  const lbl = plate(0.08, 0.016, 'VIBRATION GENERATOR', { bg: '#2b2f36', fg: '#d6dde5', px: 22 });
  lbl.position.set(0, 0.07, 0.0451);
  const g = group(body, cone, peg, lbl,
    frontTerminal(0xd23b3b, -0.02, 0.025, 0.045), frontTerminal(0x1b1b1b, 0.02, 0.025, 0.045));
  g.userData.peg = peg;
  return g;
}

/** Pulley that clamps onto the bench edge. Local +x points out over the edge. */
export function benchPulley() {
  const clampM = std(0x3d4148, { metalness: 0.5, roughness: 0.4 });
  const g = group(
    at(box(0.05, 0.012, 0.04, clampM), -0.01, 0.006, 0),
    at(box(0.012, 0.07, 0.04, clampM), 0.021, -0.028, 0),
    at(box(0.05, 0.012, 0.04, clampM), -0.01, -0.06, 0),
    at(cyl(0.004, 0.004, 0.05, metal(), 10), -0.02, -0.04, 0),
    at(box(0.06, 0.008, 0.01, clampM), 0.05, 0.03, 0.012),
    at(box(0.008, 0.05, 0.01, clampM), 0.02, 0.012, 0.012),
  );
  const wheel = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.008, 32), plastic(0xe6e8eb));
  wheel.rotation.x = PI / 2; wheel.position.set(0.07, 0.03, 0);
  const axle = rodZ(0.003, 0.026, metal()); axle.position.set(0.07, 0.03, 0.006);
  g.add(wheel, axle);
  // vertical string section from the wheel down to the hook
  const drop = cyl(0.0006, 0.0006, 1, std(0xf4f1e8), 6);
  drop.visible = false;
  g.add(drop);
  g.userData.wheel = wheel;
  g.userData.setDrop = (len) => {
    drop.visible = len > 0;
    drop.scale.y = Math.max(0.001, len);
    drop.position.set(0.092, 0.03 - len / 2, 0);
  };
  return g;
}

export function laser() {
  const base = box(0.08, 0.012, 0.06, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.005, 0.005, 0.05, metal(), 12); post.position.y = 0.035;
  const body = rodX(0.009, 0.09, metal(0x2b2f36, { roughness: 0.35 }), 20); body.position.set(-0.01, 0.07, 0);
  const tip = rodX(0.006, 0.01, metal(0x9aa0a6), 16); tip.position.set(0.04, 0.07, 0);
  const warn = plate(0.03, 0.012, '⚠ LASER', { bg: '#f2c230', fg: '#111' });
  warn.position.set(-0.01, 0.07, 0.0092);
  const dot = sphere(0.0025, new THREE.MeshBasicMaterial({ color: 0x330000 }), 10); dot.position.set(0.0452, 0.07, 0);
  const sw = button({ key: 'on', kind: 'toggle', label: 'Laser' }, 0.0042, 0xd2322a); sw.rotation.y = -PI / 2; sw.position.set(-0.055, 0.07, 0);
  const g = group(base, post, body, tip, warn, dot, sw);
  g.userData.sync = (s) => sw.userData.dip(s.on ? 1 : 0);
  g.userData.dot = dot;
  g.userData.beamHeight = 0.07;
  g.userData.exitX = 0.046;
  return g;
}

/** Slide holder with a slide whose plane is perpendicular to local x. */
function slideHolder(label, draw) {
  const base = box(0.06, 0.012, 0.06, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.004, 0.004, 0.035, metal(), 12); post.position.y = 0.03;
  const frame = box(0.006, 0.05, 0.06, plastic(0x1d2025)); frame.position.y = 0.07;
  const tex = canvasTexture(256, 256, draw);
  const slide = panel(0.04, 0.04, tex);
  slide.rotation.y = -PI / 2; slide.position.set(-0.0035, 0.07, 0);
  const slide2 = panel(0.04, 0.04, tex);
  slide2.rotation.y = PI / 2; slide2.position.set(0.0035, 0.07, 0);
  const lbl = plate(0.05, 0.009, label, { bg: '#1d2025', fg: '#e8ecf0', px: 30 });
  lbl.rotation.y = -PI / 2; lbl.position.set(-0.0036, 0.04, 0);
  const g = group(base, post, frame, slide, slide2, lbl);
  g.userData.setLabel = lbl.userData.setText;
  g.userData.beamHeight = 0.07;
  return g;
}

export function doubleSlit() {
  return slideHolder('DOUBLE SLIT', (ctx) => {
    ctx.fillStyle = '#111'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = '#cfd8e0'; ctx.fillRect(118, 60, 5, 136); ctx.fillRect(134, 60, 5, 136);
  });
}

export function diffractionGrating() {
  return slideHolder('GRATING', (ctx) => {
    ctx.fillStyle = '#9fb3c4'; ctx.fillRect(0, 0, 256, 256);
    ctx.fillStyle = 'rgba(30,40,50,0.35)';
    for (let x = 40; x < 216; x += 3) ctx.fillRect(x, 40, 1, 176);
  });
}

/** White screen; its face is perpendicular to local x and faces -x. userData.draw(fn). */
export function screen() {
  // face: 0.5 m wide, 0.16 m high, centred 0.1 m above the bench; perpendicular to local x, facing -x
  const base = box(0.08, 0.012, 0.14, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.005, 0.005, 0.02, metal(), 12); post.position.y = 0.017;
  const board = box(0.008, 0.16, 0.5, std(0xe6e9ec)); board.position.set(0.004, 0.1, 0);
  const W = 2048, H = 655, TOP = 0.18, HT = 0.16;
  const tex = canvasTexture(W, H, null, { k: 1 });
  const face = panel(0.5, HT, tex, { basic: true });
  face.rotation.y = -PI / 2; face.position.set(-0.0005, 0.1, 0);
  const g = group(base, post, board, face);
  const ctx = tex.userData.ctx;
  // pattern(z) -> intensity (z in metres along the screen); yLocal = height of the beam on the screen
  g.userData.draw = (pattern, color = [255, 40, 30], yLocal = 0.1) => {
    ctx.fillStyle = '#fbfbf8'; ctx.fillRect(0, 0, W, H);
    if (pattern) {
      const img = ctx.getImageData(0, 0, W, H);
      const yc = ((TOP - yLocal) / HT) * H;
      for (let x = 0; x < W; x++) {
        const zm = -0.25 + (x / W) * 0.5;
        const I = Math.min(1, pattern(zm));
        if (I < 0.01) continue;
        for (let y = Math.max(0, Math.round(yc - 60)); y < Math.min(H, yc + 60); y++) {
          const a = I * Math.exp(-(((y - yc) / 34) ** 2));
          const i = (y * W + x) * 4;
          img.data[i] = img.data[i] * (1 - a) + color[0] * a;
          img.data[i + 1] = img.data[i + 1] * (1 - a) + color[1] * a;
          img.data[i + 2] = img.data[i + 2] * (1 - a) + color[2] * a;
        }
      }
      ctx.putImageData(img, 0, 0);
    }
    ctx.fillStyle = '#222'; ctx.strokeStyle = '#222';
    ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center';
    for (let mm = 0; mm <= 500; mm++) {
      const x = (mm / 500) * W;
      const len = mm % 10 === 0 ? 40 : mm % 5 === 0 ? 26 : 14;
      ctx.lineWidth = mm % 10 === 0 ? 3 : 1.5;
      ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, H - len); ctx.stroke();
      if (mm % 50 === 0) ctx.fillText(String(mm / 10), Math.min(W - 20, Math.max(20, x)), H - 48);
    }
    ctx.fillText('cm', W - 40, H - 90);
    tex.needsUpdate = true;
  };
  g.userData.draw(null);
  return g;
}

/** Ripple tank with lamp; the wave pattern is drawn on the paper below. userData.setWave(lambda, t, on). */
export function rippleTank() {
  const legM = metal(0x9aa0a6);
  const g = new THREE.Group();
  const paper = mesh(new THREE.PlaneGeometry(0.5, 0.36), std(0xffffff));
  const W = 640, H = 460;
  const tex = canvasTexture(W, H, null, { k: 1 });
  paper.material.map = tex;
  paper.rotation.x = -PI / 2; paper.position.y = 0.001;
  g.add(paper);
  const tank = box(0.42, 0.02, 0.3, glass(0xcfe8ff, { opacity: 0.25 }));
  tank.position.y = 0.2;
  const water = box(0.4, 0.008, 0.28, new THREE.MeshStandardMaterial({ color: 0x7fc4ff, transparent: true, opacity: 0.3, depthWrite: false }));
  water.position.y = 0.205;
  g.add(tank, water);
  for (const [x, z] of [[-0.2, -0.14], [0.2, -0.14], [-0.2, 0.14], [0.2, 0.14]]) g.add(at(cyl(0.005, 0.005, 0.2, legM, 8), x, 0.1, z));
  g.add(at(cyl(0.005, 0.005, 0.25, legM, 8), -0.22, 0.32, 0), at(rodX(0.004, 0.22, legM), -0.11, 0.44, 0));
  const lamp = group(at(cyl(0.02, 0.03, 0.03, plastic(0x2b2f36), 20), 0, 0, 0), at(sphere(0.012, std(0xfff2c0, { emissive: 0xffe9a0, emissiveIntensity: 1.2 }), 12), 0, -0.016, 0));
  lamp.position.set(0, 0.43, 0);
  const bar = box(0.012, 0.012, 0.26, plastic(0x2b2f36)); bar.position.set(-0.17, 0.216, 0);
  const motor = box(0.03, 0.025, 0.03, plastic(0x3d434b)); motor.position.set(-0.17, 0.235, 0);
  g.add(lamp, bar, motor);
  const ctx = tex.userData.ctx;
  g.userData.setWave = (lambda, phase, on) => {
    ctx.fillStyle = '#e9edf0'; ctx.fillRect(0, 0, W, H);
    const pxPerM = W / 0.5;
    if (on) {
      const img = ctx.createImageData(W, 1);
      for (let x = 0; x < W; x++) {
        const xm = x / pxPerM - 0.05;
        const v = xm < 0 ? 0 : Math.cos(2 * PI * (xm / lambda) - phase);
        const b = 200 + 55 * v * Math.exp(-xm * 2.2);
        img.data[x * 4] = b * 0.85; img.data[x * 4 + 1] = b * 0.92; img.data[x * 4 + 2] = b; img.data[x * 4 + 3] = 255;
      }
      for (let y = 30; y < H - 30; y++) ctx.putImageData(img, 0, y);
    }
    // 10 cm reference marks
    ctx.fillStyle = '#1d2733'; ctx.font = 'bold 18px Arial';
    for (let cm = 0; cm <= 40; cm += 1) {
      const x = (cm / 100 + 0.05) * pxPerM;
      const big = cm % 10 === 0;
      ctx.fillRect(x, H - (big ? 26 : 14), big ? 3 : 1.5, big ? 26 : 14);
      if (big) ctx.fillText(`${cm} cm`, x + 4, H - 30);
    }
    tex.needsUpdate = true;
  };
  g.userData.setWave(0.02, 0, false);
  g.userData.bar = bar;
  return g;
}

// ------------------------------------------------------------- mechanics

/** Simple pendulum hanging from its origin. userData.set(length, angle). */
export function pendulum({ length = 0.5 } = {}) {
  const corks = group(at(box(0.016, 0.02, 0.01, std(0xb98a5a, { roughness: 0.95 })), 0, -0.01, -0.006), at(box(0.016, 0.02, 0.01, std(0xb98a5a, { roughness: 0.95 })), 0, -0.01, 0.006));
  const arm = new THREE.Group();
  const string = cyl(0.0005, 0.0005, 1, std(0xf4f1e8), 6);
  const bob = sphere(0.0125, metal(0xc8a24a, { roughness: 0.3 }), 24);
  const hookb = mesh(new THREE.TorusGeometry(0.003, 0.0008, 6, 12), metal());
  arm.add(string, bob, hookb);
  const g = group(corks, arm);
  g.userData.set = (L, angle = 0) => {
    string.scale.y = L; string.position.y = -L / 2;
    bob.position.y = -L - 0.0125;
    hookb.position.y = -L;
    arm.rotation.z = angle;
  };
  g.userData.set(length, 0);
  return g;
}

/** Electromagnet that hangs from a clamp; ball held underneath. */
export function electromagnet() {
  const core = cyl(0.006, 0.006, 0.06, metal(0x9aa0a6), 16); core.position.y = -0.03;
  const coil = cyl(0.016, 0.016, 0.04, std(0xb5651d, { roughness: 0.45, metalness: 0.4 }), 28); coil.position.y = -0.03;
  const top = box(0.05, 0.012, 0.03, plastic(0x24272c), 0.003); top.position.y = -0.003;
  const g = group(core, coil, top, at(terminal(0xd23b3b), -0.017, 0.003, 0), at(terminal(0x1b1b1b), 0.017, 0.003, 0));
  const ball = sphere(0.0095, metal(0xdfe3e8, { roughness: 0.15 }), 24);
  ball.position.y = -0.0695;
  g.add(ball);
  g.userData.ball = ball;
  g.userData.ballRest = -0.0695;
  return g;
}

/** Trapdoor switch: a hinged flap that the ball knocks open. */
export function trapdoor() {
  const base = box(0.12, 0.02, 0.1, plastic(0x24272c), 0.004); base.position.y = 0.01;
  const hinge = new THREE.Group(); hinge.position.set(-0.03, 0.022, 0);
  const flap = box(0.06, 0.004, 0.06, metal(0xc0c4ca)); flap.position.x = 0.03;
  hinge.add(flap);
  const g = group(base, hinge, at(terminal(0xd23b3b), 0.045, 0.02, -0.035), at(terminal(0x1b1b1b), 0.045, 0.02, 0.035));
  g.userData.setOpen = (o) => { hinge.rotation.z = o ? -1.2 : 0; };
  g.userData.top = 0.024;
  return g;
}

export function digitalTimer() {
  const body = box(0.17, 0.08, 0.12, plastic(0xe6e8eb), 0.008); body.position.y = 0.04;
  const face = panel(0.16, 0.07, labelTexture([{ text: 'TIMER', font: 'bold 36px system-ui' }, '', { text: 'MAGNET        STOP', font: 'bold 26px system-ui' }], { w: 512, h: 224, bg: '#3a4048', fg: '#e8ecf0' }));
  face.position.set(0, 0.04, 0.0605);
  const disp = lcd(0.09, 0.024, '0.000 s', { bg: '#0f1a12', fg: '#5dff8a' });
  disp.position.set(0, 0.052, 0.061);
  const g = group(body, face, disp,
    frontTerminal(0xd23b3b, -0.065, 0.016, 0.06), frontTerminal(0x1b1b1b, -0.04, 0.016, 0.06),
    frontTerminal(0xd23b3b, 0.04, 0.016, 0.06), frontTerminal(0x1b1b1b, 0.065, 0.016, 0.06));
  g.userData.setText = disp.userData.setText;
  return g;
}

/** Long wire for the Young modulus: clamped at -x end, over a pulley at +x (bench edge). */
export function youngModulusRig() {
  const L = 2.0;
  const wood = std(0x8b6a43, { roughness: 0.8 });
  const g = new THREE.Group();
  // clamp block at the far end
  g.add(at(box(0.08, 0.06, 0.08, wood, 0.004), -L, 0.03, 0));
  g.add(at(box(0.05, 0.02, 0.05, metal(0x9aa0a6)), -L, 0.065, 0));
  // wire
  const wire = rodX(0.0005, L + 0.07, metal(0xd6a36a, { roughness: 0.3 }), 6);
  wire.position.set(-L / 2 + 0.035, 0.05, 0);
  g.add(wire);
  // scale + marker near the pulley
  const sc = rule({ length: 0.3 });
  sc.position.set(-0.2, 0.0, -0.025);
  g.add(sc);
  const marker = group(at(box(0.003, 0.016, 0.03, std(0xd23b3b)), 0, 0.042, -0.012));
  g.add(marker);
  g.userData.setMarker = (ext) => { marker.position.x = -0.2 + 0.1 + ext; }; // reading 0.100 m + extension
  g.userData.setMarker(0);
  // pulley at bench edge (x = 0 is the edge)
  const clampM = std(0x3d4148, { metalness: 0.5, roughness: 0.4 });
  g.add(at(box(0.05, 0.012, 0.04, clampM), -0.01, 0.006, 0), at(box(0.012, 0.07, 0.04, clampM), 0.021, -0.028, 0),
    at(box(0.05, 0.012, 0.04, clampM), -0.01, -0.06, 0), at(box(0.008, 0.05, 0.01, clampM), 0.04, 0.025, 0.012));
  const wheel = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.008, 32), plastic(0xe6e8eb));
  wheel.rotation.x = PI / 2; wheel.position.set(0.04, 0.03, 0);
  g.add(wheel);
  const drop = cyl(0.0005, 0.0005, 0.2, metal(0xd6a36a), 6); drop.position.set(0.06, -0.07, 0);
  g.add(drop);
  g.userData.hook = new THREE.Vector3(0.06, -0.17, 0);
  return g;
}

/** Boyle's law apparatus: oil column in a sealed tube with a pressure gauge and pump. */
export function boylesApparatus() {
  const g = new THREE.Group();
  const base = box(0.22, 0.02, 0.16, std(0x2a3a52, { metalness: 0.3 }), 0.005); base.position.y = 0.01;
  const back = box(0.06, 0.5, 0.012, std(0xdcd2bd)); back.position.set(0, 0.27, -0.02);
  const sc = scaleTexture({ lengthMm: 50, pxPerMm: 40, height: 180, bg: '#fbf6e9', label: (v) => String(v), labelEvery: 5 });
  sc.center.set(0.5, 0.5); sc.rotation = PI / 2;
  const scale = panel(0.025, 0.4, sc); scale.position.set(-0.016, 0.27, -0.0135);
  const tube = cyl(0.008, 0.008, 0.42, glass(0xeaf6ff, { opacity: 0.35 }), 20); tube.position.set(0.012, 0.28, -0.005);
  const air = cyl(0.0068, 0.0068, 1, std(0xf3f6f9, { transparent: true, opacity: 0.25, depthWrite: false }), 16);
  const oil = cyl(0.0068, 0.0068, 1, std(0xd9a21b, { roughness: 0.3, transparent: true, opacity: 0.9 }), 16);
  const tap = rodZ(0.004, 0.03, metal()); tap.position.set(0.012, 0.495, 0.0);
  // gauge
  const gTex = canvasTexture(256, 256);
  const gctx = gTex.userData.ctx;
  const gauge = rodZ(0.04, 0.02, metal(0xc0c4ca), 32); gauge.position.set(0.07, 0.42, 0.0);
  const dial = panel(0.074, 0.074, gTex); dial.position.set(0.07, 0.42, 0.0101);
  const reservoir = cyl(0.025, 0.025, 0.06, metal(0x9aa0a6), 24); reservoir.position.set(0.06, 0.06, 0.02);
  const hose = lead([[0.06, 0.09, 0.02], [0.1, 0.12, 0.06], [0.16, 0.03, 0.1], [0.24, 0.003, 0.12]], 0x2b2f36, { r: 0.004, plugs: false });
  const pump = group(at(box(0.08, 0.03, 0.12, plastic(0x2b2f36), 0.01), 0, 0.015, 0), at(box(0.06, 0.02, 0.1, plastic(0x3d434b), 0.008), 0, 0.04, 0));
  pump.position.set(0.3, 0, 0.12);
  g.add(base, back, scale, tube, air, oil, tap, gauge, dial, reservoir, hose, pump);
  const tubeBottom = 0.07, tubeTop = 0.47; // scale 0 cm³ at top (0.47), 50 cm³ at 0.07
  g.userData.set = (volume, pressure) => {
    const h = (volume / 50) * (tubeTop - tubeBottom);
    air.scale.y = h; air.position.set(0.012, tubeTop - h / 2, -0.005);
    const oh = Math.max(0.001, tubeTop - tubeBottom - h);
    oil.scale.y = oh; oil.position.set(0.012, tubeBottom + oh / 2, -0.005);
    // dial
    gctx.fillStyle = '#ffffff'; gctx.fillRect(0, 0, 256, 256);
    gctx.strokeStyle = '#222'; gctx.fillStyle = '#222'; gctx.textAlign = 'center'; gctx.font = 'bold 20px Arial';
    for (let p = 0; p <= 400; p += 10) {
      const a = PI * 0.75 + (p / 400) * PI * 1.5;
      const r1 = p % 50 === 0 ? 92 : 102;
      gctx.lineWidth = p % 50 === 0 ? 3 : 1.5;
      gctx.beginPath(); gctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); gctx.lineTo(128 + Math.cos(a) * 112, 128 + Math.sin(a) * 112); gctx.stroke();
      if (p % 100 === 0) gctx.fillText(String(p), 128 + Math.cos(a) * 74, 134 + Math.sin(a) * 74);
    }
    gctx.font = '16px Arial'; gctx.fillText('kPa', 128, 190);
    const a = PI * 0.75 + (pressure / 400) * PI * 1.5;
    gctx.strokeStyle = '#c0392b'; gctx.lineWidth = 4;
    gctx.beginPath(); gctx.moveTo(128, 128); gctx.lineTo(128 + Math.cos(a) * 100, 128 + Math.sin(a) * 100); gctx.stroke();
    gctx.fillStyle = '#222'; gctx.beginPath(); gctx.arc(128, 128, 8, 0, 7); gctx.fill();
    gTex.needsUpdate = true;
  };
  g.userData.set(40, 100);
  return g;
}

/** Charles's law: capillary tube (with ruler) in a large beaker of water. */
export function charlesApparatus() {
  const g = new THREE.Group();
  const r = 0.06, h = 0.2;
  const prof = [[0, 0.0005], [r - 0.002, 0.0005], [r, 0.003], [r, h], [r + 0.002, h + 0.002]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 40), glass(0xe6f3ff, { opacity: 0.25 })));
  const waterM = new THREE.MeshStandardMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  const water = cyl(r - 0.002, r - 0.002, 0.17, waterM, 40); water.position.y = 0.087;
  g.add(water);
  const sc = scaleTexture({ lengthMm: 150, pxPerMm: 12, height: 200, bg: '#fbf6e9', label: (v) => String(v / 10), labelEvery: 10 });
  sc.center.set(0.5, 0.5); sc.rotation = PI / 2;
  const ruler = faceBox(0.018, 0.16, 0.003, std(0xe2c88f), std(0xffffff, { map: sc }));
  ruler.position.set(-0.008, 0.1, 0.0);
  const cap = cyl(0.003, 0.003, 0.16, glass(0xeaf6ff, { opacity: 0.45 }), 12); cap.position.set(0.006, 0.1, 0.004);
  const air = cyl(0.0012, 0.0012, 1, std(0xf3f6f9), 8);
  const bead = cyl(0.0014, 0.0014, 0.006, std(0x7a1f1f), 8);
  const therm = group(at(cyl(0.004, 0.004, 0.26, glass(0xeaf6ff, { opacity: 0.4 }), 12), 0, 0.13, 0), at(sphere(0.005, std(0xc0392b)), 0, 0.005, 0));
  const liquid = cyl(0.001, 0.001, 1, std(0xd0312d), 8);
  therm.add(liquid);
  therm.position.set(0.03, 0.01, -0.02);
  const stirrer = cyl(0.002, 0.002, 0.24, metal(), 8); stirrer.position.set(-0.03, 0.12, -0.02);
  g.add(ruler, cap, air, bead, therm, stirrer);
  g.userData.set = (lenMm, tempC) => {
    const L = lenMm / 1000;
    air.scale.y = L; air.position.set(0.006, 0.02 + L / 2, 0.004);
    bead.position.set(0.006, 0.02 + L + 0.003, 0.004);
    const tl = 0.02 + ((tempC + 10) / 120) * 0.24;
    liquid.scale.y = tl; liquid.position.y = tl / 2;
    waterM.color.setHSL(0.58 - Math.min(0.5, tempC / 200), 0.7, 0.62);
  };
  g.userData.set(60, 20);
  return g;
}

// --------------------------------------------------------------- fields

export function magnetYoke({ pairs = 2 } = {}) {
  const steel = metal(0x5f656c, { roughness: 0.4 });
  const g = group(
    at(box(0.08, 0.008, 0.05, steel), 0, 0.004, 0),
    at(box(0.08, 0.05, 0.006, steel), 0, 0.029, -0.022),
    at(box(0.08, 0.05, 0.006, steel), 0, 0.029, 0.022),
  );
  const mags = [];
  for (let i = 0; i < 4; i++) {
    const n = box(0.018, 0.025, 0.006, std(0xc0392b));
    const s = box(0.018, 0.025, 0.006, std(0x2f6fde));
    n.position.set(-0.03 + i * 0.02, 0.035, -0.016);
    s.position.set(-0.03 + i * 0.02, 0.035, 0.016);
    g.add(n, s); mags.push([n, s]);
  }
  g.userData.setPairs = (p) => mags.forEach(([n, s], i) => { n.visible = s.visible = i < p; });
  g.userData.setPairs(pairs);
  g.userData.gapY = 0.035;
  return g;
}

/** Stiff copper wire held horizontally (along local x, at local z = 0.02) from posts behind it. */
export function wireHolder() {
  const baseM = std(0x2a3a52, { metalness: 0.3 });
  const g = group(at(box(0.22, 0.012, 0.05, baseM, 0.004), 0, 0.006, -0.16));
  for (const x of [-0.08, 0.08]) {
    g.add(at(cyl(0.006, 0.006, 0.11, plastic(0x24272c), 12), x, 0.066, -0.16));
    g.add(at(box(0.014, 0.014, 0.08, plastic(0x24272c)), x, 0.128, -0.13));
  }
  const cu = metal(0xc8743a);
  const wire = group(
    at(rodZ(0.0015, 0.13, cu), -0.08, 0.11, -0.045),
    at(rodZ(0.0015, 0.13, cu), 0.08, 0.11, -0.045),
    at(rodX(0.0015, 0.16, cu), 0, 0.11, 0.02),
  );
  g.add(wire);
  g.add(at(terminal(0xd23b3b), -0.08, 0.135, -0.15), at(terminal(0x1b1b1b), 0.08, 0.135, -0.15));
  g.userData.wire = wire;
  g.userData.setHeight = (y) => { wire.position.y = y - 0.11; };
  g.userData.wireMid = () => new THREE.Vector3(0, wire.position.y + 0.11, 0.02);
  return g;
}

/** Large field coil with its axis along local x. */
export function fieldCoil() {
  const tex = canvasTexture(64, 512, (ctx) => {
    ctx.fillStyle = '#8a4a1c'; ctx.fillRect(0, 0, 64, 512);
    for (let y = 0; y < 512; y += 4) { ctx.fillStyle = '#d58a46'; ctx.fillRect(0, y, 64, 2); }
  });
  const coil = mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 48, 1, true), std(0xffffff, { map: tex, metalness: 0.4, roughness: 0.4, side: THREE.DoubleSide }));
  coil.rotation.z = PI / 2; coil.position.y = 0.1;
  const rings = [-0.042, 0.042].map((x) => { const r = mesh(new THREE.TorusGeometry(0.077, 0.006, 8, 48), plastic(0x24272c)); r.rotation.y = PI / 2; r.position.set(x, 0.1, 0); return r; });
  const feet = [-0.042, 0.042].map((x) => at(box(0.02, 0.03, 0.18, std(0x2a3a52, { metalness: 0.3 }), 0.004), x, 0.015, 0));
  const blk = box(0.05, 0.02, 0.03, plastic(0x24272c)); blk.position.set(0.042, 0.04, 0.075);
  return group(coil, ...rings, ...feet, blk, at(terminal(0xd23b3b), 0.027, 0.05, 0.075), at(terminal(0x1b1b1b), 0.057, 0.05, 0.075));
}

/** Search coil on a rotating stem over a protractor base. Coil axis along local x. userData.setAngle(rad). */
export function searchCoil() {
  const g = new THREE.Group();
  const base = mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.006, 40), std(0xe6eef6, { roughness: 0.4 }));
  base.position.y = 0.003;
  const tex = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#f4f8fc'; ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#123'; ctx.fillStyle = '#123'; ctx.font = 'bold 18px Arial'; ctx.textAlign = 'center';
    for (let d = 0; d < 360; d += 5) {
      const a = (d * PI) / 180, r1 = d % 30 === 0 ? 100 : 112;
      ctx.lineWidth = d % 30 === 0 ? 3 : 1.5;
      ctx.beginPath(); ctx.moveTo(128 + Math.cos(a) * r1, 128 - Math.sin(a) * r1); ctx.lineTo(128 + Math.cos(a) * 124, 128 - Math.sin(a) * 124); ctx.stroke();
      if (d % 30 === 0) ctx.fillText(String(d > 180 ? 360 - d : d), 128 + Math.cos(a) * 84, 134 - Math.sin(a) * 84);
    }
  });
  const top = panel(0.088, 0.088, tex); top.rotation.x = -PI / 2; top.position.y = 0.0062;
  const stem = new THREE.Group();
  stem.add(at(cyl(0.003, 0.003, 0.1, plastic(0xe9e3d6), 10), 0, 0.05, 0));
  const coilM = std(0xb5651d, { metalness: 0.4, roughness: 0.4 });
  const c = mesh(new THREE.TorusGeometry(0.012, 0.004, 10, 28), coilM);
  c.rotation.y = PI / 2; c.position.y = 0.11;
  stem.add(c, at(box(0.06, 0.003, 0.006, std(0xd23b3b)), 0.03, 0.008, 0));
  g.add(base, top, stem, at(terminal(0xd23b3b), -0.02, 0.006, 0.035), at(terminal(0x1b1b1b), 0.02, 0.006, 0.035));
  g.userData.setAngle = (a) => { stem.rotation.y = a; };
  g.userData.coilY = 0.11;
  return g;
}

// --------------------------------------------------------------- nuclear

export function gmTube() {
  const base = box(0.06, 0.012, 0.06, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.004, 0.004, 0.04, metal(), 10); post.position.y = 0.03;
  const tube = rodX(0.011, 0.11, metal(0xc8ccd2, { roughness: 0.3 }), 24); tube.position.set(0.0, 0.06, 0);
  const window_ = rodX(0.009, 0.002, std(0x2b2f36), 24); window_.position.set(-0.056, 0.06, 0);
  const cap = rodX(0.012, 0.02, plastic(0x1d2025), 24); cap.position.set(0.062, 0.06, 0);
  return group(base, post, tube, window_, cap, at(terminal(0xf2c230), 0.075, 0.06, 0));
}

export function counter() {
  const body = box(0.16, 0.07, 0.12, plastic(0xe6e8eb), 0.008); body.position.y = 0.035;
  const face = panel(0.15, 0.06, labelTexture([{ text: 'COUNTER', font: 'bold 34px system-ui' }, '', ''], { w: 512, h: 205, bg: '#3a4048', fg: '#e8ecf0' }));
  face.position.set(0, 0.035, 0.0605);
  const disp = lcd(0.1, 0.022, '0', { bg: '#0f1a12', fg: '#5dff8a' });
  disp.position.set(-0.015, 0.04, 0.061);
  const g = group(body, face, disp, frontTerminal(0xf2c230, 0.06, 0.02, 0.06));
  g.userData.setText = disp.userData.setText;
  return g;
}

/** Sealed gamma source in a holder; it emits along local -x. */
export function gammaSource() {
  const base = box(0.06, 0.012, 0.06, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.004, 0.004, 0.04, metal(), 10); post.position.y = 0.03;
  const holder = rodX(0.008, 0.04, metal(0x9aa0a6), 20); holder.position.set(0.01, 0.06, 0);
  const tip = rodX(0.005, 0.006, std(0x2b2f36), 16); tip.position.set(-0.013, 0.06, 0);
  const sym = plate(0.03, 0.03, '☢', { bg: '#f2c230', fg: '#111', px: 90 });
  sym.position.set(0.0, 0.02, 0.0301);
  return group(base, post, holder, tip, sym);
}

export function leadPot() {
  const pot = cyl(0.03, 0.03, 0.06, metal(0x5a5f66, { roughness: 0.6 }), 28); pot.position.y = 0.03;
  const lid = cyl(0.031, 0.031, 0.012, metal(0x4a4f56, { roughness: 0.6 }), 28); lid.position.y = 0.066;
  const sym = plate(0.03, 0.03, '☢', { bg: '#f2c230', fg: '#111', px: 90 }); sym.position.set(0, 0.03, 0.0302);
  return group(pot, lid, sym);
}

export function slottedMassSingle() {
  const R = 0.025, w = 0.0045;
  const x0 = Math.sqrt(R * R - w * w), th = Math.asin(w / R);
  const s = new THREE.Shape();
  s.moveTo(x0, w); s.absarc(0, 0, R, th, 2 * PI - th, false); s.lineTo(0, -w); s.absarc(0, 0, w, -PI / 2, PI / 2, true); s.lineTo(x0, w);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 32 });
  geo.rotateX(-PI / 2);
  return group(mesh(geo, metal(0x8b8f96, { roughness: 0.4, metalness: 0.6 })));
}

export function fiducialMarker() {
  const base = box(0.05, 0.012, 0.05, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.003, 0.003, 0.15, metal(), 10); post.position.y = 0.08;
  const flag = box(0.002, 0.03, 0.002, std(0xd23b3b)); flag.position.y = 0.15;
  const pin = cone();
  function cone() { const c = mesh(new THREE.ConeGeometry(0.004, 0.012, 12), std(0xd23b3b)); c.rotation.z = PI; c.position.y = 0.162; return c; }
  return group(base, post, flag, pin);
}
