// Apparatus models, part 3: dynamics (trolley, runway, light gates, data logger), density,
// refraction, infrared, and reworked search coil and newton meter.
import {
  THREE, std, metal, plastic, rubber, glass, mesh, box, cyl, sphere, rodX, rodZ, at, group,
  canvasTexture, panel, lcd, labelTexture, scaleTexture, terminal,
} from './kit.js';

const PI = Math.PI;

function frontTerminal(color, x, y, z) {
  const t = terminal(color);
  t.rotation.x = PI / 2;
  t.position.set(x, y, z);
  return t;
}

// ------------------------------------------------------------- newton meter
/** Upright newton meter hanging from its origin (the top ring). userData.setForce(F). */
export function newtonMeter({ max = 10 } = {}) {
  const L = 0.2;
  const tube = cyl(0.011, 0.011, L, std(0xffffff, { transparent: true, opacity: 0.35, roughness: 0.15, depthWrite: false }), 24);
  tube.position.y = -0.02 - L / 2;
  const capT = cyl(0.0115, 0.0115, 0.02, plastic(0x2f6fde), 24); capT.position.y = -0.02;
  const capB = cyl(0.0115, 0.0115, 0.012, plastic(0x2f6fde), 24); capB.position.y = -0.02 - L;
  const ring = mesh(new THREE.TorusGeometry(0.009, 0.002, 8, 20), metal()); ring.position.y = -0.002;
  const W = 256, H = 2048;
  const tex = canvasTexture(W, H);
  const strip = panel(0.016, 0.16, tex); strip.position.set(0, -0.045 - 0.08, 0.0112);
  const pointer = box(0.022, 0.0025, 0.004, std(0xd23b3b)); pointer.position.z = 0.012;
  const rod = cyl(0.0015, 0.0015, 1, metal(), 8);
  const hook = mesh(new THREE.TorusGeometry(0.007, 0.0016, 8, 20, PI * 1.4), metal()); hook.rotation.set(0, PI / 2, PI * 0.8);
  const g = group(tube, capT, capB, ring, strip, pointer, rod, hook);
  let maxN = max;
  const drawScale = () => {
    const ctx = tex.userData.ctx;
    ctx.fillStyle = '#fff7d6'; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1a1a1a'; ctx.strokeStyle = '#1a1a1a'; ctx.font = 'bold 64px Arial'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    const divs = maxN <= 1 ? 100 : 50;
    for (let i = 0; i <= divs; i++) {
      const y = 40 + (i / divs) * (H - 80);
      const big = i % (divs / 10) === 0;
      ctx.lineWidth = big ? 8 : 4;
      ctx.beginPath(); ctx.moveTo(W, y); ctx.lineTo(W - (big ? 110 : 60), y); ctx.stroke();
      if (big) ctx.fillText(String(+((i / divs) * maxN).toFixed(2)), W - 120, y);
    }
    tex.needsUpdate = true;
  };
  drawScale();
  g.userData.setMax = (m) => { maxN = m; drawScale(); };
  g.userData.setForce = (F) => {
    const f = Math.max(0, Math.min(1.05, F / maxN));
    const y = -0.045 - 0.16 * (40 / H) - f * 0.16 * ((H - 80) / H);
    pointer.position.y = y;
    const hy = -0.02 - L - 0.006 - f * 0.012;
    rod.scale.y = Math.max(0.001, -0.02 - L - hy + 0.01); rod.position.y = (hy + (-0.02 - L)) / 2;
    hook.position.y = hy - 0.007;
    g.userData.hookY = hy - 0.014;
  };
  g.userData.setForce(0);
  return g;
}

// ------------------------------------------------------------ dynamics
/** Runway that pivots at its +x (low) end; the high end is at −x. userData.setAngle(deg), deckPoint(s). */
export function ramp({ length = 1.0 } = {}) {
  const L = length;
  const wood = std(0xc79a62, { roughness: 0.75 });
  const tilt = new THREE.Group();
  tilt.add(at(box(L, 0.018, 0.16, wood, 0.003), -L / 2, 0.009, 0));
  for (const z of [-0.082, 0.082]) tilt.add(at(box(L, 0.024, 0.006, std(0x8b6a43)), -L / 2, 0.022, z));
  // centimetre marks along one rail
  const marks = scaleTexture({ lengthMm: 1000, pxPerMm: 2, height: 24, bg: '#8b6a43', fg: '#f5ecd8', label: (v) => (v % 100 === 0 ? String(v / 10) : ''), labelEvery: 100 });
  const strip = panel(L, 0.012, marks); strip.rotation.x = -PI / 2; strip.position.set(-L / 2, 0.0345, 0.082);
  tilt.add(strip);
  tilt.position.x = L / 2;
  const block = box(0.08, 1, 0.12, std(0x6d4c2f, { roughness: 0.8 }));
  const g = group(tilt, block);
  let a = 0;
  g.userData.setAngle = (deg) => {
    a = (deg * PI) / 180;
    tilt.rotation.z = -a;
    const d = L - 0.05;
    const h = Math.max(0.0005, d * Math.sin(a));
    block.scale.y = h; block.position.set(L / 2 - d * Math.cos(a), h / 2, 0);
    block.visible = deg > 0.05;
  };
  /** Point on the deck surface, s metres from the high end. */
  g.userData.deckPoint = (s) => {
    const r = L - s;
    return new THREE.Vector3(L / 2 - r * Math.cos(a) + 0.018 * Math.sin(a), r * Math.sin(a) + 0.018 * Math.cos(a), 0);
  };
  g.userData.length = L;
  g.userData.setAngle(2);
  return g;
}

/** Dynamics trolley; front (hook) at +x. userData.setLoad(n) shows n 100 g masses on it. */
export function trolley({ colour = 0xc8362f } = {}) {
  const body = box(0.2, 0.035, 0.09, plastic(colour), 0.006);
  body.position.y = 0.032;
  const g = group(body);
  for (const x of [-0.07, 0.07]) for (const z of [-0.05, 0.05]) {
    g.add(at(rodZ(0.016, 0.008, rubber(), 24), x, 0.016, z), at(rodZ(0.006, 0.009, metal(), 12), x, 0.016, z));
  }
  const card = box(0.1, 0.05, 0.002, std(0x15171a, { roughness: 0.9 })); card.position.set(0, 0.075, 0);
  const holder = box(0.02, 0.012, 0.012, plastic(0x333333)); holder.position.set(0, 0.0545, 0);
  const hook = mesh(new THREE.TorusGeometry(0.006, 0.0015, 6, 16), metal()); hook.rotation.y = PI / 2; hook.position.set(0.106, 0.034, 0);
  g.add(card, holder, hook);
  const loads = [];
  for (let i = 0; i < 6; i++) {
    const d = cyl(0.016, 0.016, 0.008, metal(0x8b8f96, { roughness: 0.4, metalness: 0.6 }), 24);
    d.position.set(-0.07 + (i % 2) * 0.13, 0.0535 + Math.floor(i / 2) * 0.0085, 0);
    d.visible = false; loads.push(d); g.add(d);
  }
  g.userData.setLoad = (n) => loads.forEach((d, i) => { d.visible = i < n; });
  return g;
}

/** Light gate: two posts straddling the track, beam across local z at height h. */
export function lightGate() {
  const baseM = std(0x2a3a52, { metalness: 0.3 });
  const g = new THREE.Group();
  for (const z of [-0.11, 0.11]) {
    g.add(at(box(0.06, 0.01, 0.05, baseM, 0.003), 0, 0.005, z));
    g.add(at(cyl(0.004, 0.004, 0.3, metal(), 10), 0, 0.15, z));
  }
  g.add(at(rodZ(0.004, 0.23, metal()), 0, 0.3, 0));
  const head = (z, col) => group(at(box(0.024, 0.024, 0.02, plastic(0x1e2227), 0.003), 0, 0, z), at(sphere(0.003, std(col, { emissive: col, emissiveIntensity: 1.2 }), 8), 0, 0, z * 0.88));
  const heads = new THREE.Group(); heads.userData.ctl = { key: 'h', kind: 'slide', axis: 'y', label: 'Beam height' };
  heads.add(head(-0.1, 0xff2010), head(0.1, 0x222222));
  const beam = mesh(new THREE.CylinderGeometry(0.0008, 0.0008, 0.18, 6), new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }), { shadow: false });
  beam.rotation.x = PI / 2;
  beam.userData.picker = beam.userData.soft = true;
  heads.add(beam);
  g.add(heads, at(terminal(0xf2c230), 0, 0.304, 0.05));
  g.userData.setHeight = (h) => { heads.position.y = h; };
  g.userData.beam = beam;
  g.userData.setHeight(0.1);
  return g;
}

export function dataLogger() {
  const body = box(0.16, 0.06, 0.12, plastic(0x2b2f36), 0.008); body.position.y = 0.03;
  const face = panel(0.15, 0.052, labelTexture([{ text: 'DATA LOGGER', font: 'bold 30px system-ui' }, '', { text: 'A                B', font: 'bold 26px system-ui' }], { w: 512, h: 178, bg: '#3a4048', fg: '#e8ecf0' }));
  face.position.set(0, 0.03, 0.0605);
  const disp = lcd(0.11, 0.02, '', { bg: '#0f1a12', fg: '#5dff8a', align: 'center' });
  disp.position.set(0, 0.04, 0.061);
  const g = group(body, face, disp, frontTerminal(0xf2c230, -0.05, 0.014, 0.06), frontTerminal(0xf2c230, 0.05, 0.014, 0.06));
  g.userData.setText = disp.userData.setText;
  return g;
}

// --------------------------------------------------------------- fields
/** Search coil held on an arm, so it can sit inside a large coil. Coil centre at local (−0.12, 0.1, 0). */
export function searchCoil() {
  const g = new THREE.Group();
  const baseM = std(0x2a3a52, { metalness: 0.3 });
  g.add(at(box(0.07, 0.012, 0.08, baseM, 0.004), 0, 0.006, 0));
  g.add(at(cyl(0.004, 0.004, 0.08, metal(), 10), 0, 0.05, 0));
  g.add(at(rodX(0.003, 0.1, plastic(0xe9e3d6)), -0.05, 0.084, 0));
  // dial under the coil
  const tex = canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#f4f8fc'; ctx.beginPath(); ctx.arc(128, 128, 126, 0, 7); ctx.fill();
    ctx.strokeStyle = '#123'; ctx.fillStyle = '#123'; ctx.font = 'bold 22px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let d = 0; d < 360; d += 5) {
      const a = (d * PI) / 180, r1 = d % 30 === 0 ? 96 : 110;
      ctx.lineWidth = d % 30 === 0 ? 4 : 2;
      ctx.beginPath(); ctx.moveTo(128 + Math.cos(a) * r1, 128 - Math.sin(a) * r1); ctx.lineTo(128 + Math.cos(a) * 124, 128 - Math.sin(a) * 124); ctx.stroke();
      if (d % 30 === 0) ctx.fillText(String(d > 180 ? 360 - d : d), 128 + Math.cos(a) * 74, 128 - Math.sin(a) * 74);
    }
  });
  const dial = mesh(new THREE.CircleGeometry(0.024, 40), std(0xffffff, { map: tex, transparent: true }), { shadow: false });
  dial.rotation.x = -PI / 2; dial.position.set(-0.12, 0.0855, 0);
  const dialBack = cyl(0.025, 0.025, 0.003, plastic(0x24272c), 32); dialBack.position.set(-0.12, 0.0838, 0);
  g.add(dialBack, dial);
  const spin = new THREE.Group(); spin.position.set(-0.12, 0, 0);
  spin.add(at(cyl(0.0018, 0.0018, 0.016, plastic(0xe9e3d6), 8), 0, 0.093, 0));
  const c = mesh(new THREE.TorusGeometry(0.012, 0.004, 10, 28), std(0xb5651d, { metalness: 0.4, roughness: 0.4 }));
  c.rotation.y = PI / 2; c.position.y = 0.1;
  spin.add(c, at(box(0.024, 0.0015, 0.003, std(0xd23b3b)), 0.012, 0.0875, 0));
  g.add(spin);
  g.add(at(terminal(0xd23b3b), -0.018, 0.012, 0.03), at(terminal(0x1b1b1b), 0.018, 0.012, 0.03));
  g.userData.setAngle = (a) => { spin.rotation.y = a; };
  g.userData.coilCenter = new THREE.Vector3(-0.12, 0.1, 0);
  return g;
}

// ----------------------------------------------------------------- density
/** 100 ml measuring cylinder. userData.set(ml). */
export function measuringCylinder() {
  const rIn = 0.0155, h100 = 100e-6 / (PI * rIn * rIn); // height of 100 ml
  const H = h100 + 0.03;
  const prof = [[0, 0.0005], [0.0165, 0.0005], [0.017, 0.003], [0.017, H], [0.019, H + 0.003]].map(([x, y]) => new THREE.Vector2(x, y));
  const shell = mesh(new THREE.LatheGeometry(prof, 36), glass(0xe6f3ff, { opacity: 0.3 }));
  shell.position.y = 0.012;
  const foot = cyl(0.03, 0.032, 0.012, plastic(0x2f6fde), 6); foot.position.y = 0.006;
  const water = cyl(rIn, rIn, 1, new THREE.MeshStandardMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }), 32);
  const W = 128, Hpx = 2048;
  const tex = canvasTexture(W, Hpx, (ctx) => {
    ctx.clearRect(0, 0, W, Hpx);
    ctx.fillStyle = '#ffffff'; ctx.strokeStyle = '#ffffff'; ctx.font = 'bold 30px Arial'; ctx.textBaseline = 'middle';
    for (let ml = 0; ml <= 100; ml++) {
      const y = Hpx - (ml / 100) * (Hpx - 20) - 10;
      const big = ml % 10 === 0, mid = ml % 5 === 0;
      ctx.lineWidth = big ? 5 : 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(big ? 64 : mid ? 46 : 28, y); ctx.stroke();
      if (big && ml) ctx.fillText(String(ml), 70, y);
    }
  });
  const scale = mesh(new THREE.PlaneGeometry(0.016, h100 * (Hpx / (Hpx - 20))), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), { shadow: false });
  scale.position.set(-0.002, 0.012 + 0.0005 + (h100 * (Hpx / (Hpx - 20))) / 2 - h100 * (10 / (Hpx - 20)), 0.0172);
  const g = group(foot, shell, water, scale);
  g.userData.set = (ml) => {
    const hh = Math.max(0.0002, (Math.max(0, ml) / 100) * h100);
    water.scale.y = hh; water.position.y = 0.0125 + hh / 2;
    water.visible = ml > 0.05;
  };
  g.userData.set(0);
  g.userData.h100 = h100;
  return g;
}

/** Eureka (displacement) can with a spout on the +x side. userData.setFull(bool). */
export function eurekaCan() {
  const r = 0.04, h = 0.13;
  const prof = [[0, 0.0005], [r, 0.0005], [r, h]].map(([x, y]) => new THREE.Vector2(x, y));
  const can = mesh(new THREE.LatheGeometry(prof, 40), std(0xc9ced4, { metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide }));
  const spout = cyl(0.005, 0.005, 0.07, std(0xc9ced4, { metalness: 0.5, roughness: 0.4 }), 12);
  spout.rotation.z = -1.1; spout.position.set(r + 0.028, h - 0.025, 0);
  const water = cyl(r - 0.001, r - 0.001, 1, new THREE.MeshStandardMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0.55, roughness: 0.1 }), 40);
  const g = group(can, spout, water);
  g.userData.setLevel = (f) => { const hh = Math.max(0.001, f * (h - 0.028)); water.scale.y = hh; water.position.y = hh / 2 + 0.001; water.visible = f > 0.01; };
  g.userData.setLevel(0);
  g.userData.spout = new THREE.Vector3(r + 0.058, 0.08, 0);
  return g;
}

export function stone() {
  const geo = new THREE.IcosahedronGeometry(0.018, 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const v = new THREE.Vector3().fromBufferAttribute(p, i);
    const n = 1 + 0.18 * Math.sin(v.x * 260 + 1.3) * Math.cos(v.y * 210) + 0.1 * Math.sin(v.z * 330);
    v.multiplyScalar(n); v.y *= 0.75; p.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  const m = mesh(geo, std(0x7b7369, { roughness: 0.95 }));
  m.position.y = 0.0135;
  const tag = mesh(new THREE.TorusGeometry(0.004, 0.0007, 6, 12), std(0xf4f1e8)); tag.position.y = 0.028;
  return group(m, tag);
}

export function metalCube() {
  const c = box(0.03, 0.03, 0.03, metal(0xc9a24a, { roughness: 0.35 }), 0.001);
  c.position.y = 0.015;
  return group(c);
}

// --------------------------------------------------------------- refraction
/** Full-circle angle measurer: 0° along the normal (both ways), 90° along the surface. */
export function protractor() {
  const tex = canvasTexture(1024, 1024, (ctx, w) => {
    const c = w / 2, R = w / 2 - 4;
    ctx.clearRect(0, 0, w, w);
    ctx.fillStyle = 'rgba(225,238,255,0.5)';
    ctx.beginPath(); ctx.arc(c, c, R, 0, PI * 2); ctx.fill();
    ctx.strokeStyle = '#123'; ctx.fillStyle = '#123';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let d = 0; d < 360; d++) {
      const a = (d * PI) / 180; // from the top (normal), clockwise
      const len = d % 10 === 0 ? 46 : d % 5 === 0 ? 32 : 20;
      ctx.lineWidth = d % 10 === 0 ? 3 : 1.5;
      const sx = Math.sin(a), sy = -Math.cos(a);
      ctx.beginPath(); ctx.moveTo(c + R * sx, c + R * sy); ctx.lineTo(c + (R - len) * sx, c + (R - len) * sy); ctx.stroke();
      if (d % 10 === 0) {
        const lab = [d, 180 - d, d - 180, 360 - d].find((x) => x >= 0 && x <= 90);
        ctx.font = 'bold 24px Arial';
        ctx.fillText(String(lab), c + (R - 66) * sx, c + (R - 66) * sy);
      }
    }
    ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(c, c - R); ctx.lineTo(c, c + R); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(c - R, c); ctx.lineTo(c + R, c); ctx.stroke();
    ctx.font = 'bold 22px Arial'; ctx.fillText('normal', c + 44, c - R + 90);
  });
  const m = mesh(new THREE.CircleGeometry(0.075, 72), std(0xffffff, { map: tex, transparent: true, roughness: 0.2, side: THREE.DoubleSide, depthWrite: false }), { shadow: false });
  m.rotation.x = -PI / 2; m.position.y = 0.0016;
  return group(m);
}

/** Sheet of paper with traced rays. Origin = where the ray entered the block; local +z = outward normal. */
export function tracingSheet() {
  const W = 1200, H = 960, SX = 0.3, SZ = 0.24;
  const tex = canvasTexture(W, H);
  const paper = mesh(new THREE.PlaneGeometry(SX, SZ), std(0xffffff, { map: tex, roughness: 0.95 }), { shadow: false });
  paper.rotation.x = -PI / 2; paper.position.y = 0.0006;
  const g = group(paper);
  const ctx = tex.userData.ctx;
  const px = (x, z) => [((x + SX / 2) / SX) * W, ((z + SZ / 2) / SZ) * H];
  g.userData.draw = ({ lines = [], outline = [] } = {}) => {
    ctx.fillStyle = '#fdfdfb'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#555'; ctx.lineWidth = 3;
    if (outline.length) { ctx.beginPath(); outline.forEach(([x, z], i) => { const [u, v] = px(x, z); i ? ctx.lineTo(u, v) : ctx.moveTo(u, v); }); ctx.closePath(); ctx.stroke(); }
    ctx.setLineDash([12, 10]); ctx.strokeStyle = '#777'; ctx.lineWidth = 2;
    const [n1u, n1v] = px(0, -0.1), [n2u, n2v] = px(0, 0.1);
    ctx.beginPath(); ctx.moveTo(n1u, n1v); ctx.lineTo(n2u, n2v); ctx.stroke(); ctx.setLineDash([]);
    ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = 3.5;
    for (const [[x1, z1], [x2, z2]] of lines) { const [a, b] = px(x1, z1), [c, d] = px(x2, z2); ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); }
    tex.needsUpdate = true;
  };
  g.userData.draw();
  return g;
}

// ----------------------------------------------------------------- infrared
/** Leslie cube: +x matt black, −x shiny silver, +z matt white, −z shiny black. */
export function leslieCube() {
  const s = 0.1;
  const mats = [
    std(0x111111, { roughness: 1 }), metal(0xe8ebef, { roughness: 0.08, metalness: 1 }),
    metal(0xb0b4b8), metal(0xb0b4b8),
    std(0xf4f4f2, { roughness: 1 }), std(0x0a0a0a, { roughness: 0.08, metalness: 0.2 }),
  ];
  const cube = mesh(new THREE.BoxGeometry(s, s, s), mats);
  cube.position.y = 0.01 + s / 2;
  const base = box(0.12, 0.01, 0.12, plastic(0x24272c), 0.003); base.position.y = 0.005;
  const cap = cyl(0.012, 0.012, 0.012, plastic(0x24272c), 16); cap.position.y = 0.01 + s + 0.006;
  const g = group(base, cube, cap);
  const labels = [['MATT BLACK', [s / 2 + 0.0006, 0.02, 0], PI / 2, '#111', '#fff'], ['SHINY SILVER', [-s / 2 - 0.0006, 0.02, 0], -PI / 2, '#e8ebef', '#111'], ['MATT WHITE', [0, 0.02, s / 2 + 0.0006], 0, '#f4f4f2', '#111'], ['SHINY BLACK', [0, 0.02, -s / 2 - 0.0006], PI, '#0a0a0a', '#fff']];
  for (const [t, p, ry, bg, fg] of labels) {
    const l = panel(0.06, 0.01, labelTexture(t, { w: 384, h: 64, bg, fg, font: 'bold 34px system-ui' }));
    l.position.set(p[0], p[1], p[2]); l.rotation.y = ry; g.add(l);
  }
  g.userData.centreY = 0.01 + s / 2;
  return g;
}

/** Infrared detector on a stand, looking along local −x, with a meter. */
export function irDetector() {
  const base = box(0.1, 0.03, 0.08, plastic(0xe6e8eb), 0.006); base.position.set(0.03, 0.015, 0);
  const post = cyl(0.004, 0.004, 0.04, metal(), 10); post.position.set(0, 0.05, 0);
  const sensor = rodX(0.011, 0.04, plastic(0x24272c), 20); sensor.position.set(0, 0.06, 0);
  const cone = mesh(new THREE.CylinderGeometry(0.008, 0.016, 0.02, 20, 1, true), metal(0xd8b46a, { side: THREE.DoubleSide }));
  cone.rotation.z = PI / 2; cone.position.set(-0.03, 0.06, 0);
  const disp = lcd(0.05, 0.016, '0.0 mV');
  disp.rotation.x = -0.6; disp.position.set(0.04, 0.031, 0.03);
  const g = group(base, post, sensor, cone, disp);
  g.userData.setText = disp.userData.setText;
  return g;
}
