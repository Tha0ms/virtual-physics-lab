// 3D models of lab apparatus, built from simple shapes.
// Convention: the origin of each model is the centre of its base, resting on y = 0,
// unless noted (springs and mass hangers hang from their origin).
import {
  THREE, std, metal, plastic, rubber, glass, mesh, box, cyl, sphere, rodX, rodZ, at, group,
  canvasTexture, panel, lcd, labelTexture, scaleTexture, faceBox, lead, terminal, knob,
} from './kit.js';
import { rocker } from './panels.js';

const PI = Math.PI;

/** Terminal on a front (+z) face. */
function frontTerminal(color, x, y, z) {
  const t = terminal(color);
  t.rotation.x = PI / 2;
  t.position.set(x, y, z);
  return t;
}

function arcTube(r, y, a0, a1, tubeR, material, n = 24) {
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    pts.push(new THREE.Vector3(r * Math.sin(a), y, r * Math.cos(a)));
  }
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n * 2, tubeR, 8, false), material);
}

// ------------------------------------------------------------------ measuring

export function rule({ length = 1, vertical = false, colour = 0xe2c88f, bg = '#efd9a6', width = 0.028, thick = 0.005 } = {}) {
  const mm = Math.round(length * 1000);
  const ppm = mm > 500 ? 4 : 8;
  const tex = scaleTexture({ lengthMm: mm, pxPerMm: ppm, height: Math.round(ppm * width * 1000), bg });
  const bar = faceBox(length, width, thick, std(colour, { roughness: 0.75 }), std(0xffffff, { map: tex, roughness: 0.6 }));
  const g = group(bar);
  if (vertical) { bar.rotation.z = -PI / 2; bar.position.y = length / 2; }
  else { bar.rotation.x = -PI / 2; bar.position.y = thick / 2; }
  g.userData.length = length;
  return g;
}

export function setSquare() {
  const s = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0.16, 0), new THREE.Vector2(0, 0.12)]);
  s.holes.push(new THREE.Path([new THREE.Vector2(0.03, 0.025), new THREE.Vector2(0.09, 0.025), new THREE.Vector2(0.03, 0.07)]));
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.003, bevelEnabled: false });
  geo.translate(-0.06, -0.045, 0);
  const m = mesh(geo, std(0x7fd3a0, { transparent: true, opacity: 0.55, roughness: 0.2 }));
  m.rotation.x = -PI / 2;
  return group(m);
}

export function protractor() {
  const tex = canvasTexture(1024, 1024, (ctx, w) => {
    const c = w / 2, R = w / 2 - 4;
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = 'rgba(225,238,255,0.6)';
    ctx.beginPath(); ctx.arc(c, c, R, PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#123'; ctx.fillStyle = '#123';
    ctx.font = 'bold 26px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let d = 0; d <= 180; d++) {
      const a = (d * PI) / 180;
      const len = d % 10 === 0 ? 46 : d % 5 === 0 ? 32 : 20;
      ctx.lineWidth = d % 10 === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(c + R * Math.cos(a), c - R * Math.sin(a));
      ctx.lineTo(c + (R - len) * Math.cos(a), c - (R - len) * Math.sin(a));
      ctx.stroke();
      if (d % 10 === 0) {
        ctx.fillText(String(d), c + (R - 70) * Math.cos(a), c - (R - 70) * Math.sin(a));
        ctx.font = '20px Arial';
        ctx.fillText(String(180 - d), c + (R - 104) * Math.cos(a), c - (R - 104) * Math.sin(a));
        ctx.font = 'bold 26px Arial';
      }
    }
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(c - R, c - 2); ctx.lineTo(c + R, c - 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c, c); ctx.lineTo(c, c - 60); ctx.stroke();
  });
  const m = mesh(new THREE.CircleGeometry(0.075, 64, 0, PI),
    std(0xffffff, { map: tex, transparent: true, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  m.rotation.x = -PI / 2;
  m.position.y = 0.001;
  return group(m);
}

export function micrometer() {
  const frameM = std(0x2f4a7a, { roughness: 0.5 });
  const steel = metal(0xcfd3d8);
  const frame = mesh(new THREE.TorusGeometry(0.03, 0.0065, 12, 40, PI), frameM);
  frame.rotation.z = PI;
  const sleeveTex = scaleTexture({ lengthMm: 25, pxPerMm: 24, height: 160, bg: '#d9dde2', label: (m) => String(m), labelEvery: 5 });
  sleeveTex.rotation = PI / 2;
  const inner = group(
    frame,
    at(rodX(0.0034, 0.012, steel), -0.024, 0, 0),
    at(rodX(0.0031, 0.03, steel), 0.001, 0, 0),
    at(rodX(0.0052, 0.03, std(0xffffff, { map: sleeveTex, metalness: 0.4, roughness: 0.4 })), 0.043, 0, 0),
    at(rodX(0.0072, 0.026, metal(0xb4b9bf, { roughness: 0.45 }), 32), 0.065, 0, 0),
    at(rodX(0.0045, 0.012, metal(0x9aa0a6)), 0.084, 0, 0),
    at(box(0.006, 0.006, 0.004, steel), 0.025, -0.004, 0.006),
  );
  inner.rotation.x = -PI / 2;
  inner.position.y = 0.0075;
  return group(inner);
}

export function stopwatch() {
  const body = cyl(0.034, 0.034, 0.015, plastic(0x1b1d22), 40);
  body.position.y = 0.0075;
  const rim = mesh(new THREE.TorusGeometry(0.034, 0.003, 10, 48), plastic(0xf2c230));
  rim.rotation.x = PI / 2; rim.position.y = 0.012;
  const disp = lcd(0.044, 0.016, '00:00.00', { align: 'center' });
  disp.rotation.x = -PI / 2; disp.position.set(0, 0.0152, 0.002);
  const g = group(body, rim, disp);
  for (const x of [-0.016, 0, 0.016]) {
    const b = cyl(0.0045, 0.0045, 0.008, plastic(x === 0 ? 0xd23b3b : 0x9aa0a6), 16);
    b.rotation.x = PI / 2;
    b.position.set(x, 0.0075, -0.036 + Math.abs(x) * 0.25);
    g.add(b);
  }
  const loop = mesh(new THREE.TorusGeometry(0.006, 0.0015, 6, 16), metal());
  loop.rotation.x = PI / 2; loop.position.set(0, 0.0075, -0.043);
  g.add(loop);
  g.userData.setText = disp.userData.setText;
  return g;
}

export function thermometer({ temp = 20 } = {}) {
  // upright, bulb at the origin; the scale faces +z
  const L = 0.3, scaleStart = 0.022, scaleLen = 0.25;
  const tex = scaleTexture({ lengthMm: 120, pxPerMm: 16, height: 96, bg: '#ffffff', label: (d) => String(d - 10), labelEvery: 10 });
  tex.center.set(0.5, 0.5); tex.rotation = PI / 2;
  const strip = panel(0.0062, scaleLen, tex);
  strip.position.set(0, scaleStart + scaleLen / 2, -0.0005);
  const tube = cyl(0.0042, 0.0042, L, glass(0xeaf6ff, { opacity: 0.35 }), 16);
  tube.position.y = L / 2;
  const bulb = sphere(0.0052, std(0xc0392b, { roughness: 0.3 }));
  bulb.position.y = 0.002;
  const liquid = cyl(0.0009, 0.0009, 1, std(0xd0312d, { roughness: 0.3 }), 8);
  liquid.position.z = 0.0012;
  const cap = sphere(0.0042, glass(0xeaf6ff, { opacity: 0.35 }), 12);
  cap.position.y = L;
  const g = group(strip, tube, bulb, liquid, cap);
  g.userData.setTemp = (T) => {
    const end = scaleStart + ((Math.max(-12, Math.min(112, T)) + 10) / 120) * scaleLen;
    liquid.scale.y = end;
    liquid.position.y = end / 2;
  };
  g.userData.setTemp(temp);
  return g;
}

export function newtonMeter({ max = 10 } = {}) {
  const tex = scaleTexture({ lengthMm: 100, pxPerMm: 12, height: 110, bg: '#fff7d6', label: (v) => String((v / 100) * max), labelEvery: 10 });
  const strip = panel(0.15, 0.009, tex);
  strip.position.set(0, 0, 0.0);
  const tube = rodX(0.011, 0.2, std(0xffffff, { transparent: true, opacity: 0.35, roughness: 0.15, depthWrite: false }), 24);
  const endA = rodX(0.0115, 0.02, plastic(0x2f6fde), 24); endA.position.x = -0.1;
  const endB = rodX(0.0115, 0.012, plastic(0x2f6fde), 24); endB.position.x = 0.1;
  const ring = mesh(new THREE.TorusGeometry(0.011, 0.0022, 8, 20), metal()); ring.position.x = -0.123;
  const hook = mesh(new THREE.TorusGeometry(0.008, 0.0016, 8, 20, PI * 1.4), metal()); hook.position.x = 0.12;
  const rod = rodX(0.0015, 0.02, metal()); rod.position.x = 0.11;
  const pointer = box(0.003, 0.024, 0.003, std(0xd23b3b)); pointer.position.set(-0.075, 0, 0.003);
  const inner = group(strip, tube, endA, endB, ring, hook, rod, pointer);
  inner.rotation.x = -PI / 2;
  inner.position.y = 0.0115;
  return group(inner);
}

export function balance({ reading = '0.00 g' } = {}) {
  const body = box(0.19, 0.055, 0.23, plastic(0xe8ebee), 0.012);
  body.position.y = 0.0275;
  const pan = cyl(0.065, 0.062, 0.006, metal(0xd5d9de, { roughness: 0.25 }), 48);
  pan.position.set(0, 0.06, -0.025);
  const stem = cyl(0.01, 0.01, 0.008, metal()); stem.position.set(0, 0.056, -0.025);
  const face = box(0.17, 0.022, 0.05, plastic(0x2b2f36), 0.005);
  face.position.set(0, 0.06, 0.085);
  face.rotation.x = 0.35;
  const disp = lcd(0.08, 0.018, reading);   // lies on the sloped face
  disp.rotation.x = -(PI / 2 - 0.35);
  disp.position.set(-0.02, 0.071, 0.089);
  const tare = box(0.022, 0.006, 0.012, plastic(0x2f6fde), 0.002);
  tare.rotation.x = -1.22 + PI / 2;
  tare.position.set(0.055, 0.071, 0.089);
  const g = group(body, stem, pan, face, disp, tare);
  g.userData.setText = disp.userData.setText;
  g.userData.panTop = 0.063;
  return g;
}

// ------------------------------------------------------------- forces & motion

/**
 * Clamp stand with one boss and clamp. userData.setClamp(height, angle) moves the clamp;
 * userData.clampPoint() gives the jaw position (local).
 */
export function clampStand({ rodHeight = 0.8, height = 0.5, angle = 0, reach = 0.17, baseLength = 0.3 } = {}) {
  const baseM = std(0x2a3a52, { roughness: 0.5, metalness: 0.3 });
  const rodM = metal(0xc9ced4);
  const base = box(baseLength, 0.02, 0.18, baseM, 0.006);
  base.position.set(baseLength / 2 - 0.04, 0.01, 0);
  const rod = cyl(0.0065, 0.0065, rodHeight, rodM, 20);
  rod.position.y = rodHeight / 2 + 0.02;
  const cap = cyl(0.007, 0.007, 0.004, rodM, 20); cap.position.y = rodHeight + 0.022;
  const g = group(base, rod, cap);
  const pivot = new THREE.Group();
  const boss = box(0.034, 0.034, 0.03, std(0x3d4148, { metalness: 0.5, roughness: 0.4 }), 0.004);
  boss.position.x = 0.006;
  const screw = rodZ(0.003, 0.03, rodM); screw.position.set(0.006, 0, -0.025);
  const screwHead = rodZ(0.008, 0.006, rubber(0x1d1f23)); screwHead.position.set(0.006, 0, -0.042);
  const arm = rodX(0.0048, reach, rodM); arm.position.x = reach / 2 + 0.02;
  const jawM = std(0x3d4148, { metalness: 0.5, roughness: 0.4 });
  const corkM = std(0xb98a5a, { roughness: 0.95 });
  const jawRod = at(rodZ(0.0025, 0.03, rodM), -0.006, 0, 0);
  const jaws = group(
    at(box(0.028, 0.004, 0.026, jawM), 0, 0.009, 0),
    at(box(0.028, 0.004, 0.026, jawM), 0, -0.009, 0),
    at(box(0.024, 0.0025, 0.022, corkM), 0, 0.0058, 0),
    at(box(0.024, 0.0025, 0.022, corkM), 0, -0.0058, 0),
    jawRod,
  );
  jaws.position.x = reach + 0.02;
  const grab = group(boss, screw, screwHead); grab.userData.ctl = { key: 'h', kind: 'slide', axis: 'y', label: 'Clamp height' }; // loosen the boss and slide it
  pivot.add(grab, arm, jaws);
  /** Turn the jaws to grip something flat and vertical (like a metre rule) instead of hanging things. */
  g.add(pivot);
  const r = reach + 0.02;
  g.userData.rodHeight = rodHeight;
  g.userData.setClamp = (h, a = 0) => { pivot.position.y = h; pivot.rotation.y = a; };
  g.userData.clampPoint = () => new THREE.Vector3(r * Math.cos(pivot.rotation.y), pivot.position.y, -r * Math.sin(pivot.rotation.y));
  g.userData.setClamp(height, angle);
  g.userData.setGrip = (vertical) => {
    jaws.rotation.x = vertical ? PI / 2 : 0;
    jawRod.visible = !vertical;
    jaws.position.x = reach + 0.02 + (vertical ? 0.004 : 0);
  };
  return g;
}

class Helix extends THREE.Curve {
  constructor(radius, turns, length) { super(); this.r = radius; this.turns = turns; this.len = length; }
  getPoint(t, target = new THREE.Vector3()) {
    const a = t * this.turns * PI * 2;
    return target.set(this.r * Math.cos(a), -t * this.len, this.r * Math.sin(a));
  }
}

/**
 * Helical spring hanging from its origin. userData.setLength(coilLength) stretches it;
 * userData.bottom() gives the local y of the bottom hook. Optional pointer.
 */
export function spring({ coilLength = 0.05, radius = 0.009, turns = 26, wire = 0.0009, pointer = true, pointerLength = 0.065 } = {}) {
  const m = metal(0xaab2bb, { roughness: 0.25 });
  const coil = mesh(new THREE.BufferGeometry(), m);
  const topLoop = mesh(new THREE.TorusGeometry(radius * 0.7, wire, 8, 24), m);
  topLoop.rotation.y = PI / 2; topLoop.position.y = -radius * 0.7;
  const botLoop = mesh(new THREE.TorusGeometry(radius * 0.7, wire, 8, 24), m);
  botLoop.rotation.y = PI / 2;
  const g = group(coil, topLoop, botLoop);
  let ptr;
  if (pointer) {
    ptr = group(
      at(rodX(0.0011, pointerLength, std(0xd23b3b)), pointerLength / 2, 0, 0),
      at(cyl(0.0035, 0.0035, 0.004, std(0xd23b3b)), 0, 0, 0),
    );
    g.add(ptr);
  }
  const top = radius * 1.4;
  let len = coilLength;
  g.userData.setLength = (L) => {
    len = L;
    coil.geometry.dispose();
    coil.geometry = new THREE.TubeGeometry(new Helix(radius, turns, L), turns * 14, wire, 6, false);
    coil.position.y = -top;
    botLoop.position.y = -top - L - radius * 0.7;
    if (ptr) ptr.position.y = -top - L;
  };
  g.userData.bottom = () => -top - len - radius * 1.4;
  g.userData.pointerY = () => -top - len;
  g.userData.setLength(coilLength);
  return g;
}

function slottedDiscGeometry(R = 0.025, w = 0.0045, depth = 0.008) {
  const x0 = Math.sqrt(R * R - w * w);
  const th = Math.asin(w / R);
  const s = new THREE.Shape();
  s.moveTo(x0, w);
  s.absarc(0, 0, R, th, 2 * PI - th, false);
  s.lineTo(0, -w);
  s.absarc(0, 0, w, -PI / 2, PI / 2, true);
  s.lineTo(x0, w);
  const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 1, curveSegments: 32 });
  geo.rotateX(-PI / 2);
  return geo;
}

const MASS_COLOURS = [0x8b8f96, 0x7d8189];

/**
 * Slotted mass hanger hanging from its origin (the top of the hook).
 * userData.setMasses(n) shows n slotted 100 g masses on it.
 */
export function massHanger({ masses = 0, maxMasses = 9 } = {}) {
  const m = metal(0x8f969e, { roughness: 0.35 });
  const hook = mesh(new THREE.TorusGeometry(0.007, 0.0016, 8, 20, PI * 1.5), m);
  hook.rotation.set(0, PI / 2, -PI / 4);
  hook.position.y = -0.007;
  const stem = cyl(0.0035, 0.0035, 0.12, m, 12);
  stem.position.y = -0.012 - 0.06;
  const plate = cyl(0.026, 0.026, 0.005, m, 40);
  plate.position.y = -0.134;
  const g = group(hook, stem, plate);
  const discs = [];
  for (let i = 0; i < maxMasses; i++) {
    const d = mesh(slottedDiscGeometry(), metal(MASS_COLOURS[i % 2], { roughness: 0.4, metalness: 0.6 }));
    d.position.y = -0.1315 + i * 0.0092;
    d.rotation.y = (i % 2 ? 0.25 : -0.25) + PI / 2;
    d.visible = false;
    discs.push(d);
    g.add(d);
  }
  g.userData.setMasses = (n) => discs.forEach((d, i) => { d.visible = i < n; });
  g.userData.setMasses(masses);
  g.userData.height = 0.137;
  return g;
}

export function slottedMasses({ count = 5 } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const d = mesh(slottedDiscGeometry(), metal(MASS_COLOURS[i % 2], { roughness: 0.4, metalness: 0.6 }));
    d.position.y = 0.0006 + i * 0.0092;
    d.rotation.y = i * 0.5;
    g.add(d);
  }
  return g;
}

export function trolley({ card = true, colour = 0xc8362f } = {}) {
  const body = box(0.2, 0.035, 0.09, plastic(colour), 0.006);
  body.position.y = 0.032;
  const g = group(body);
  for (const x of [-0.07, 0.07]) for (const z of [-0.05, 0.05]) {
    const w = rodZ(0.016, 0.008, rubber(), 24);
    w.position.set(x, 0.016, z);
    const hub = rodZ(0.006, 0.009, metal(), 12);
    hub.position.set(x, 0.016, z);
    g.add(w, hub);
  }
  const plunger = rodX(0.004, 0.03, metal()); plunger.position.set(0.112, 0.032, 0);
  const tip = rodX(0.007, 0.006, rubber(0x333333)); tip.position.set(0.13, 0.032, 0);
  g.add(plunger, tip);
  if (card) {
    const c = box(0.1, 0.05, 0.002, std(0x15171a, { roughness: 0.9 }));
    c.position.set(0, 0.075, 0);
    const holder = box(0.02, 0.012, 0.012, plastic(0x333333)); holder.position.set(0, 0.0545, 0);
    g.add(c, holder);
  }
  return g;
}

export function ramp({ length = 1.0, angle = 0.1 } = {}) {
  const plank = box(length, 0.018, 0.16, std(0xc79a62, { roughness: 0.75 }), 0.003);
  const g = new THREE.Group();
  const pivot = new THREE.Group();
  pivot.add(at(plank, length / 2, 0.009, 0));
  for (const z of [-0.082, 0.082]) pivot.add(at(box(length, 0.022, 0.006, std(0x8b6a43)), length / 2, 0.02, z));
  pivot.position.x = -length / 2 * Math.cos(angle);
  pivot.rotation.z = angle;
  g.add(pivot);
  const h = Math.sin(angle) * (length - 0.06);
  const block = box(0.08, h, 0.12, std(0x6d4c2f, { roughness: 0.8 }));
  block.position.set(Math.cos(angle) * (length - 0.06) - length / 2 * Math.cos(angle), h / 2, 0);
  g.add(block);
  return g;
}

export function lightGate() {
  const plasticM = plastic(0x1e2227);
  const base = box(0.08, 0.012, 0.08, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const rod = cyl(0.005, 0.005, 0.12, metal(), 12); rod.position.y = 0.072;
  const gate = group(
    at(box(0.11, 0.014, 0.026, plasticM, 0.003), 0, 0, 0),
    at(box(0.014, 0.075, 0.026, plasticM, 0.003), -0.048, 0.044, 0),
    at(box(0.014, 0.075, 0.026, plasticM, 0.003), 0.048, 0.044, 0),
  );
  gate.position.y = 0.135;
  const led = sphere(0.0035, std(0xff3b30, { emissive: 0xff2010, emissiveIntensity: 1.5 }), 12);
  led.position.set(-0.0405, 0.19, 0);
  const sensor = sphere(0.0035, std(0x111111), 12);
  sensor.position.set(0.0405, 0.19, 0);
  const cable = lead([[0.048, 0.14, -0.013], [0.06, 0.1, -0.05], [0.04, 0.01, -0.1], [0.0, 0.004, -0.16]], 0x1b1b1b, { r: 0.002, plugs: false });
  return group(base, rod, gate, led, sensor, cable);
}

// ------------------------------------------------------------------ electricity

export function powerSupply({ voltage = 6 } = {}) {
  const body = box(0.24, 0.12, 0.18, plastic(0x2f5d8a), 0.01);
  body.position.y = 0.06;
  const face = panel(0.22, 0.1, labelTexture([{ text: 'DC POWER SUPPLY', font: 'bold 34px system-ui' }, '', ''], { w: 512, h: 232, bg: '#e9edf2', fg: '#2b3440' }));
  face.position.set(0, 0.06, 0.0905);
  const disp = lcd(0.075, 0.03, `${voltage.toFixed(1)} V`, { bg: '#0f1a12', fg: '#5dff8a' });
  disp.position.set(-0.06, 0.07, 0.091);
  const k = knob(0.014); k.position.set(0.03, 0.07, 0.0905);
  const sw = box(0.018, 0.026, 0.01, plastic(0xd23b3b), 0.003); sw.position.set(0.085, 0.07, 0.094);
  const g = group(body, face, disp, k, sw,
    frontTerminal(0xd23b3b, 0.03, 0.028, 0.0905),
    frontTerminal(0x1b1b1b, 0.075, 0.028, 0.0905));
  for (let i = 0; i < 6; i++) g.add(at(box(0.16, 0.003, 0.004, plastic(0x24496d)), 0, 0.121, -0.06 + i * 0.02));
  g.userData.setText = disp.userData.setText;
  g.userData.terminals = { pos: new THREE.Vector3(0.03, 0.028, 0.105), neg: new THREE.Vector3(0.075, 0.028, 0.105) };
  return g;
}

function meter(unit, name) {
  const body = box(0.13, 0.075, 0.11, plastic(0x30353c), 0.01);
  body.position.y = 0.0375;
  const faceTex = canvasTexture(512, 300, (ctx, w, h) => {
    ctx.fillStyle = '#3a4048'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#f2c230'; ctx.beginPath(); ctx.arc(420, 150, 70, 0, 7); ctx.fill();
    ctx.fillStyle = '#1b1d22'; ctx.font = 'bold 100px system-ui'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(unit, 420, 156);
    ctx.fillStyle = '#c7ced6'; ctx.font = 'bold 30px system-ui'; ctx.textAlign = 'left';
    ctx.fillText(name, 30, 270);
  });
  const face = panel(0.12, 0.066, faceTex);
  face.position.set(0, 0.0375, 0.0552);
  const disp = lcd(0.07, 0.024, unit === 'A' ? '0.00' : '0.00');
  disp.position.set(-0.02, 0.05, 0.0556);
  const g = group(body, face, disp,
    frontTerminal(0xd23b3b, -0.035, 0.017, 0.0552),
    frontTerminal(0x1b1b1b, -0.005, 0.017, 0.0552));
  g.userData.setText = disp.userData.setText;
  return g;
}
export const ammeter = () => meter('A', 'DC AMMETER');
export const voltmeter = () => meter('V', 'DC VOLTMETER');
export const ohmmeter = () => meter('Ω', 'OHMMETER');

function componentBase(len = 0.11) {
  const base = box(len, 0.016, 0.045, plastic(0x24272c), 0.003);
  base.position.y = 0.008;
  const g = group(base);
  for (const x of [-len / 2 + 0.014, len / 2 - 0.014]) g.add(at(terminal(x < 0 ? 0xd23b3b : 0x1b1b1b), x, 0.016, 0));
  return g;
}

export function resistor({ bands = [0x8b4513, 0x111111, 0x111111, 0xd4af37] } = {}) {
  const g = componentBase();
  const body = rodX(0.0042, 0.02, std(0xd9c39a, { roughness: 0.6 }), 20);
  body.position.y = 0.04;
  g.add(body);
  bands.forEach((c, i) => {
    const b = rodX(0.0044, 0.0018, std(c), 20);
    b.position.set(-0.007 + i * 0.0045 + (i === 3 ? 0.003 : 0), 0.04, 0);
    g.add(b);
  });
  const legM = 0xb8bcc2;
  g.add(lead([[-0.041, 0.03, 0], [-0.03, 0.04, 0], [-0.01, 0.04, 0]], legM, { r: 0.0006, plugs: false }));
  g.add(lead([[0.01, 0.04, 0], [0.03, 0.04, 0], [0.041, 0.03, 0]], legM, { r: 0.0006, plugs: false }));
  return g;
}

export function filamentLamp() {
  const g = componentBase();
  const holder = cyl(0.011, 0.012, 0.02, plastic(0xe9e3d6), 24); holder.position.y = 0.026;
  const screwBase = cyl(0.0075, 0.0075, 0.01, metal(0xc8b07a), 20); screwBase.position.y = 0.041;
  const bulb = sphere(0.014, glass(0xfffbea, { opacity: 0.3 }), 28); bulb.position.y = 0.058;
  const filM = std(0x553311, { emissive: 0xffaa33, emissiveIntensity: 0 });
  const fil = mesh(new THREE.TorusGeometry(0.004, 0.0006, 6, 16, PI), filM); fil.position.y = 0.058;
  g.add(holder, screwBase, bulb, fil);
  g.userData.setBrightness = (b) => {
    filM.emissiveIntensity = b * 3;
    bulb.material.emissive = new THREE.Color(0xffd27a);
    bulb.material.emissiveIntensity = b * 0.8;
  };
  return g;
}

export function rheostat({ slider = 0.5 } = {}) {
  const L = 0.26;
  const coilTex = canvasTexture(64, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#7a4a24'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 6) { ctx.fillStyle = '#d18a4a'; ctx.fillRect(0, y, w, 3); }
  });
  const end = (x) => at(box(0.02, 0.07, 0.05, plastic(0x24272c), 0.003), x, 0.035, 0);
  const tube = rodX(0.017, L - 0.02, std(0xffffff, { map: coilTex, roughness: 0.5, metalness: 0.3 }), 32);
  tube.position.y = 0.04;
  const bar = box(L, 0.008, 0.008, metal()); bar.position.y = 0.074;
  const slide = group(
    at(box(0.026, 0.016, 0.024, plastic(0x24272c), 0.003), 0, 0.074, 0),
    at(box(0.004, 0.018, 0.004, metal(0xc8a24a)), 0, 0.063, 0),
  );
  slide.userData.ctl = { key: 'f', kind: 'slide', axis: 'x', label: 'Slider' };
  const g = group(end(-L / 2), end(L / 2), tube, bar, slide,
    at(terminal(0xd23b3b), -L / 2, 0.07, 0.012),
    at(terminal(0x1b1b1b), L / 2, 0.07, 0.012),
    at(terminal(0x2f6fde), -L / 2, 0.07, -0.012));
  g.userData.setSlider = (f) => { slide.position.x = (f - 0.5) * (L - 0.06); };
  g.userData.setSlider(slider);
  return g;
}

export function leads() {
  const y = 0.003;
  return group(
    lead([[-0.12, y, -0.04], [-0.04, y, -0.07], [0.05, y, -0.03], [0.12, y, -0.06]], 0xd23b3b),
    lead([[-0.12, y, 0.0], [-0.03, y, 0.03], [0.04, y, -0.01], [0.12, y, 0.02]], 0x1b1b1b),
    lead([[-0.12, y, 0.05], [-0.02, y, 0.08], [0.06, y, 0.04], [0.12, y, 0.07]], 0x2f6fde),
  );
}

export function signalGenerator({ freq = 50 } = {}) {
  const body = box(0.22, 0.09, 0.2, plastic(0xd8dce1), 0.01);
  body.position.y = 0.045;
  const face = panel(0.21, 0.08, labelTexture([{ text: 'SIGNAL GENERATOR', font: 'bold 30px system-ui' }, '', ''], { w: 512, h: 196, bg: '#3a4048', fg: '#e8ecf0' }));
  face.position.set(0, 0.045, 0.1005);
  const disp = lcd(0.075, 0.024, `${freq.toFixed(1)} Hz`, { bg: '#0f1a12', fg: '#5dff8a' });
  disp.position.set(-0.055, 0.05, 0.101);
  const g = group(body, face, disp,
    at(knob(0.013), 0.02, 0.05, 0.1005), at(knob(0.009), 0.06, 0.05, 0.1005),
    frontTerminal(0xd23b3b, 0.06, 0.018, 0.1005), frontTerminal(0x1b1b1b, 0.085, 0.018, 0.1005));
  g.userData.setFreq = (f) => disp.userData.setText(`${f.toFixed(1)} Hz`);
  return g;
}

export function oscilloscope() {
  const body = box(0.3, 0.17, 0.26, plastic(0xc9ced4), 0.012);
  body.position.y = 0.085;
  const W = 400, H = 300;
  const tex = canvasTexture(W, H);
  const ctx = tex.userData.ctx;
  // traces: [{ cycles, amp, offset, phase, decay, color }] — amp/offset in half-screen units
  const drawTraces = (traces = []) => {
    ctx.fillStyle = '#071a10'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(120,220,160,0.25)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 10; i++) { ctx.beginPath(); ctx.moveTo((i * W) / 10, 0); ctx.lineTo((i * W) / 10, H); ctx.stroke(); }
    for (let i = 0; i <= 8; i++) { ctx.beginPath(); ctx.moveTo(0, (i * H) / 8); ctx.lineTo(W, (i * H) / 8); ctx.stroke(); }
    for (const tr of traces) {
      if (!tr || tr.on === false) continue;
      const { cycles = 0, amp = 0, offset = 0, phase = 0, decay = 0, color = '#6dffb0' } = tr;
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = 8;
      ctx.beginPath();
      const step = cycles > 40 ? 0.5 : 2;
      for (let x = 0; x <= W; x += step) {
        const f = x / W;
        let y = H / 2 - (offset + Math.sin(f * cycles * PI * 2 - phase) * amp * Math.exp(-decay * f)) * (H / 2);
        y = Math.max(1, Math.min(H - 1, y));
        x ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
      ctx.stroke(); ctx.shadowBlur = 0;
    }
    tex.needsUpdate = true;
  };
  const draw = (single = { cycles: 2.5, amp: 0.6 }) => drawTraces([single]);
  draw();
  const bezel = box(0.17, 0.13, 0.01, plastic(0x2b2f36), 0.004); bezel.position.set(-0.05, 0.09, 0.13);
  const scr = panel(0.15, 0.112, tex, { basic: true }); scr.position.set(-0.05, 0.09, 0.1355);
  const g = group(body, bezel, scr);
  for (let i = 0; i < 6; i++) g.add(at(knob(i < 2 ? 0.011 : 0.008), 0.065 + (i % 2) * 0.04, 0.13 - Math.floor(i / 2) * 0.035, 0.13));
  g.add(frontTerminal(0xd23b3b, 0.05, 0.022, 0.13), frontTerminal(0x1b1b1b, 0.075, 0.022, 0.13));
  g.add(frontTerminal(0xf2c230, 0.105, 0.022, 0.13), frontTerminal(0x1b1b1b, 0.13, 0.022, 0.13));
  g.userData.setWave = draw;
  g.userData.setTraces = drawTraces;
  return g;
}

// --------------------------------------------------------------- waves & light

export function rayBox({ beam = false, beamLength = 0.25 } = {}) {
  const body = box(0.12, 0.07, 0.08, plastic(0x1d2025), 0.006);
  body.position.y = 0.035;
  const front = box(0.004, 0.05, 0.06, plastic(0x2b2f36)); front.position.set(0.062, 0.035, 0);
  const slit = panel(0.002, 0.03, null, { basic: true });
  slit.material = new THREE.MeshBasicMaterial({ color: beam ? 0xfff3b0 : 0x333333 });
  slit.rotation.y = PI / 2; slit.position.set(0.0645, 0.02, 0);
  const sw = rocker({ key: 'on', label: 'Lamp' }, { w: 0.011, h: 0.018 }); sw.position.set(-0.032, 0.04, 0.0415);
  const g = group(body, front, slit, sw); g.userData.sync = (s) => sw.userData.set(s.on);
  for (let i = 0; i < 5; i++) g.add(at(box(0.07, 0.0006, 0.004, std(0x08090b)), -0.01, 0.0701, -0.024 + i * 0.012));
  g.add(lead([[-0.06, 0.02, 0], [-0.1, 0.01, 0.02], [-0.16, 0.003, 0.05]], 0x1b1b1b, { r: 0.0025, plugs: false }));
  g.children.at(-1).userData.soft = true; // its cable gets out of the way
  const beamMesh = mesh(new THREE.PlaneGeometry(1, 0.004), new THREE.MeshBasicMaterial({
    color: 0xfff1a0, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }), { shadow: false });
  beamMesh.rotation.x = -PI / 2;
  beamMesh.position.y = 0.0012;
  beamMesh.userData.noPick = beamMesh.userData.soft = true;
  g.add(beamMesh);
  g.userData.setBeam = (on, len = beamLength) => {
    beamMesh.visible = on;
    beamMesh.scale.x = len;
    beamMesh.position.x = 0.065 + len / 2;
    slit.material.color.set(on ? 0xfff3b0 : 0x333333);
  };
  g.userData.setBeam(beam, beamLength);
  return g;
}

export function glassBlock() {
  const geo = new THREE.BoxGeometry(0.11, 0.03, 0.065);
  const m = mesh(geo, glass(0x8fd0f5, { opacity: 0.42 }));
  m.position.y = 0.015;
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x2f6f95 }));
  edges.position.y = 0.015;
  const frosted = mesh(new THREE.PlaneGeometry(0.11, 0.03), std(0xeef6fb, { transparent: true, opacity: 0.6, roughness: 1 }), { shadow: false });
  frosted.position.set(0, 0.015, -0.0326); frosted.rotation.y = PI;
  return group(m, edges, frosted);
}

// ---------------------------------------------------------------- thermal

export function beaker({ water = 0.6, volume = 250 } = {}) {
  const r = 0.035, h = 0.095;
  const prof = [[0.0, 0.0005], [r - 0.002, 0.0005], [r, 0.003], [r, h], [r + 0.002, h + 0.002]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = mesh(new THREE.LatheGeometry(prof, 40), glass(0xe6f3ff, { opacity: 0.28 }));
  const g = group(shell);
  for (let i = 1; i <= 5; i++) {
    const tick = box(i % 2 ? 0.008 : 0.014, 0.0012, 0.0006, std(0xffffff));
    tick.position.set(-0.012, 0.012 + i * 0.014, r + 0.0004);
    g.add(tick);
  }
  g.userData.volume = volume;
  if (water > 0) {
    const wh = (h - 0.006) * water;
    const w = cyl(r - 0.0015, r - 0.0015, wh, new THREE.MeshStandardMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0.35, roughness: 0.1, depthWrite: false }), 40);
    w.position.y = 0.002 + wh / 2;
    g.add(w);
    g.userData.setLevel = (f) => { const hh = Math.max(0.0005, (h - 0.006) * Math.min(1, f)); w.scale.y = hh / wh; w.position.y = 0.002 + hh / 2; w.visible = f > 0.005; };
  }
  return g;
}

export function aluminiumBlock() {
  const blk = cyl(0.05, 0.05, 0.1, metal(0xc5cad1, { roughness: 0.45 }), 48);
  blk.position.y = 0.05;
  const hole = (x, r) => at(cyl(r, r, 0.0006, std(0x0b0c0e, { roughness: 1 }), 20), x, 0.1003, 0);
  const lbl = panel(0.05, 0.02, labelTexture(['1 kg', { text: 'Aluminium', font: '40px system-ui' }], { w: 256, h: 112, bg: '#ffffff', fg: '#2b3440', font: 'bold 44px system-ui' }));
  lbl.position.set(0, 0.06, 0.0502);
  return group(blk, hole(-0.02, 0.0075), hole(0.022, 0.005), lbl);
}

export function immersionHeater() {
  // upright: element from y = 0 to 0.11, insulated cap above, terminals on top
  const rod = cyl(0.0065, 0.0065, 0.11, metal(0xb7bcc2, { roughness: 0.4 }), 20); rod.position.y = 0.055;
  const tip = sphere(0.0065, metal(0xb7bcc2), 12); tip.position.y = 0.0;
  const cap = cyl(0.0095, 0.0095, 0.03, plastic(0x1d2025), 20); cap.position.y = 0.125;
  const lbl = panel(0.016, 0.022, labelTexture(['12 V', '50 W'], { w: 128, h: 176, bg: '#1d2025', fg: '#f2c230', font: 'bold 44px system-ui' }));
  lbl.position.set(0, 0.125, 0.0096);
  return group(rod, tip, cap, lbl, at(terminal(0xd23b3b), -0.004, 0.14, 0), at(terminal(0x1b1b1b), 0.0045, 0.14, 0));
}

// ------------------------------------------------------------------- safety

export function goggles() {
  const lensM = std(0xcfe8ff, { transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const visor = mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.05, 32, 1, true, -0.75, 1.5), lensM);
  visor.position.y = 0.03;
  const frameM = plastic(0x2f6fde);
  const strapM = plastic(0x1d2025);
  return group(
    visor,
    arcTube(0.086, 0.055, -0.75, 0.75, 0.004, frameM),
    arcTube(0.086, 0.005, -0.75, 0.75, 0.004, frameM),
    arcTube(0.082, 0.03, 0.75, 2 * PI - 0.75, 0.004, strapM, 40),
  );
}
