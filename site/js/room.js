// The lab room: floor, walls, benches, stools, whiteboard and posters.
import * as THREE from 'three';
import { std, metal, box, cyl, at, group, canvasTexture, mesh, plastic } from './apparatus/kit.js';

export const BENCH_Y = 0.92;          // height of the main bench top surface
export const MAIN_BENCH = { w: 3.6, d: 1.4, x: 0, z: 0 };
/** The apparatus cupboards stand against the right-hand wall, next to the door, facing the bench (see cupboards.js). */
export const CUPBOARDS = { front: 4.06, d: 0.42, z: -0.56, length: 5.16 };
export const BACK_BENCH = { w: 7.0, d: 0.8, x: 0, z: -3.9 };

const ROOM = { w: 9, d: 10, h: 3.2 };
export const DOOR = { x: ROOM.w / 2, z: 2.62, w: 0.96, h: 2.08 };
const BENCH_TOP = 0x74878a; // mid blue-green, so dark leads, white paper, glass and shadows all stand out
const CREAM = '#f4ecdd', SAGE = '#86ab9b', BIRCH = '#dcbd8d';

// the same "random" speckles every time
const rnd = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Wood grain along x. */
export function woodTexture(base = BIRCH, { w = 512, h = 512, planks = 1, seed = 7, contrast = 1 } = {}) {
  const t = canvasTexture(w, h, (ctx) => {
    const r = rnd(seed), ph = h / planks;
    for (let i = 0; i < planks; i++) {
      ctx.fillStyle = base; ctx.fillRect(0, i * ph, w, ph);
      ctx.fillStyle = r() > 0.5 ? `rgba(70,35,0,${r() * 0.13 * contrast})` : `rgba(255,235,200,${r() * 0.16 * contrast})`; ctx.fillRect(0, i * ph, w, ph);
      ctx.save(); ctx.beginPath(); ctx.rect(0, i * ph, w, ph); ctx.clip();
      for (let k = 0; k < 34; k++) {
        const y = i * ph + r() * ph, a = r() * 5, f = 1 + Math.floor(r() * 2), o = r() * 6;
        ctx.strokeStyle = `rgba(95,52,14,${(0.04 + r() * 0.11) * contrast})`; ctx.lineWidth = 0.6 + r() * 2.2;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin((x / w) * Math.PI * 2 * f + o) * a);
        ctx.stroke();
      }
      // fine fibres and pores, which you notice close up
      for (let k = 0; k < (900 * ph) / 512; k++) { const len = 14 + r() * 70; ctx.fillStyle = r() > 0.35 ? `rgba(90,48,12,${(0.03 + r() * 0.1) * contrast})` : `rgba(255,240,212,${(0.04 + r() * 0.12) * contrast})`; ctx.fillRect(r() * w, i * ph + r() * ph, len, 0.5 + r() * 0.5); }
      ctx.restore();
      if (planks > 1) {
        ctx.fillStyle = 'rgba(50,26,8,.5)'; ctx.fillRect(0, i * ph, w, 1.6);
        ctx.fillRect(Math.floor(r() * w), i * ph, 1.6, ph);
      }
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Laminate: a plain colour with fine flecks. */
function laminateTexture() {
  const n = 1024, t = canvasTexture(n, n, (ctx) => {
    ctx.fillStyle = '#f4f6f6'; ctx.fillRect(0, 0, n, n);
    const r = rnd(11);
    for (let i = 0; i < 46000; i++) { // tiny flecks, drawn again across the edge so the pattern joins up
      ctx.fillStyle = r() > 0.55 ? `rgba(16,34,40,${0.05 + r() * 0.17})` : `rgba(255,255,255,${0.1 + r() * 0.5})`; const d = 0.5 + r() * r() * 1.7, x = r() * n, y = r() * n; ctx.fillRect(x, y, d, d * (0.6 + r())); if (x + d > n) ctx.fillRect(x - n, y, d, d);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 2);
  return t;
}

/** A painted wall: cream above, sage below a rail, with the soft shading you get near floors, ceilings and corners. */
function wallTexture() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const rail = h * (1 - 1.18 / ROOM.h);
    ctx.fillStyle = CREAM; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = SAGE; ctx.fillRect(0, rail, w, h - rail);
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(0, rail - 7, w, 10);
    ctx.fillStyle = 'rgba(40,50,45,.28)'; ctx.fillRect(0, rail + 3, w, 2);
    const r = rnd(23); for (let i = 0; i < 16000; i++) { ctx.fillStyle = r() > 0.5 ? `rgba(70,60,45,${r() * 0.05})` : `rgba(255,255,255,${r() * 0.1})`; ctx.fillRect(r() * w, r() * h, 1 + r(), 1 + r()); } // the slight texture of rolled paint
    const shade = (x0, y0, x1, y1, a) => { const g = ctx.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, `rgba(60,45,30,${a})`); g.addColorStop(1, 'rgba(60,45,30,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h); };
    shade(0, h, 0, h * 0.72, 0.34); shade(0, 0, 0, h * 0.2, 0.18); shade(0, 0, w * 0.09, 0, 0.2); shade(w, 0, w * 0.91, 0, 0.2);
    ctx.fillStyle = '#fbf7ee'; ctx.fillRect(0, h - 17, w, 17); ctx.fillStyle = 'rgba(40,40,40,.25)'; ctx.fillRect(0, h - 18, w, 1.5); // skirting board
  });
}

/** What you can see out of the windows. */
function viewTexture() {
  return canvasTexture(1024, 512, (ctx, w, h) => {
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.75); sky.addColorStop(0, '#6db3ee'); sky.addColorStop(1, '#e4f3fb');
    ctx.fillStyle = sky; ctx.fillRect(0, 0, w, h);
    const r = rnd(5);
    for (let i = 0; i < 7; i++) { const x = r() * w, y = 40 + r() * 130; for (let k = 0; k < 9; k++) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.ellipse(x + (r() - 0.5) * 130, y + (r() - 0.5) * 26, 24 + r() * 34, 11 + r() * 13, 0, 0, 7); ctx.fill(); } }
    const hill = (y, a, c, f) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(0, h); for (let x = 0; x <= w; x += 12) ctx.lineTo(x, y + Math.sin(x * f + a) * 16 + Math.sin(x * f * 2.3) * 8); ctx.lineTo(w, h); ctx.fill(); };
    hill(300, 1, '#a9cfae', 0.008); hill(338, 3, '#83b878', 0.011);
    for (let i = 0; i < 26; i++) { const x = r() * w, y = 350 + r() * 26, d = 22 + r() * 24; ctx.fillStyle = ['#4f8f4a', '#3f7d45', '#6aa653'][i % 3]; ctx.beginPath(); ctx.arc(x, y, d, 0, 7); ctx.arc(x + d * 0.7, y + 9, d * 0.7, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#7db65d'; ctx.fillRect(0, 384, w, h);
  });
}

function whiteboardTexture() {
  return canvasTexture(1600, 640, (ctx, w, h) => {
    ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f3a5f';
    ctx.font = 'bold 84px "Segoe Print", "Comic Sans MS", cursive';
    ctx.fillText('Physics Lab', 70, 130);
    ctx.font = '48px "Segoe Print", "Comic Sans MS", cursive';
    ctx.fillStyle = '#2f6fde';
    ctx.fillText('Today: practical skills', 74, 210);
    ctx.fillStyle = '#c0392b';
    const lines = ['F = k e', 'V = I R', 'ρ = R A / L', 'v = f λ', 'E = m c Δθ', 'n = sin i / sin r'];
    ctx.font = '50px "Segoe Print", "Comic Sans MS", cursive';
    lines.forEach((l, i) => ctx.fillText(l, 90 + (i % 2) * 520, 320 + Math.floor(i / 2) * 95));
    // little graph sketch
    ctx.strokeStyle = '#1f3a5f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(1180, 560); ctx.lineTo(1180, 230); ctx.moveTo(1180, 560); ctx.lineTo(1520, 560); ctx.stroke();
    ctx.strokeStyle = '#2f6fde';
    ctx.beginPath(); ctx.moveTo(1180, 560); ctx.lineTo(1480, 270); ctx.stroke();
    ctx.fillStyle = '#1f3a5f';
    [[1240, 505], [1300, 440], [1360, 390], [1420, 322]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); });
    ctx.font = '36px "Segoe Print", "Comic Sans MS", cursive';
    ctx.fillText('F / N', 1100, 230); ctx.fillText('e / m', 1440, 610);
  });
}

function posterTexture(title, color, items) {
  return canvasTexture(512, 720, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, 150);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 56px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 98);
    ctx.textAlign = 'left'; ctx.fillStyle = '#1d2733'; ctx.font = '34px system-ui, sans-serif';
    items.forEach((t, i) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(52, 228 + i * 96, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#1d2733'; ctx.fillText(t, 82, 240 + i * 96);
    });
  });
}

function bench({ w, d }, wood, top) {
  const g = new THREE.Group();
  const slab = box(w, 0.04, d, std(BENCH_TOP, { roughness: 0.38, map: top }), 0.008);
  slab.position.y = BENCH_Y - 0.02;
  slab.userData.benchTop = true;
  const lip = box(w - 0.012, 0.018, d - 0.012, std(0xb98a4f));
  lip.position.y = BENCH_Y - 0.049;
  const cab = box(w - 0.14, BENCH_Y - 0.13, d - 0.18, std(0xc09a66));
  cab.position.y = (BENCH_Y - 0.13) / 2 + 0.07;
  const kick = box(w - 0.22, 0.08, d - 0.28, std(0x3a3531));
  kick.position.y = 0.04;
  g.add(slab, lip, cab, kick);
  // doors with a drawer above each, on both long sides
  const doors = Math.max(2, Math.round(w / 0.6)), dw = (w - 0.14) / doors, low = 0.085, high = BENCH_Y - 0.065, split = high - 0.17;
  const face = (x, y0, y1, side) => { const f = box(dw - 0.012, y1 - y0 - 0.012, 0.016, std(0xffffff, { map: wood })); f.position.set(x, (y0 + y1) / 2, side * ((d - 0.18) / 2 + 0.008)); g.add(f); };
  const pull = (x, y, side) => { const h = box(0.12, 0.012, 0.016, metal(0xaab2b8), 0.004); h.position.set(x, y, side * ((d - 0.18) / 2 + 0.03)); g.add(h); };
  for (const side of [1, -1]) for (let i = 0; i < doors; i++) {
    const x = -(w - 0.14) / 2 + dw * (i + 0.5);
    face(x, low, split, side); face(x, split, high, side);
    pull(x, split - 0.045, side); pull(x, (split + high) / 2, side);
  }
  for (const side of [1, -1]) { const end = box(0.016, high - low, d - 0.18, std(0xffffff, { map: wood })); end.position.set(side * ((w - 0.14) / 2 + 0.006), (high + low) / 2, 0); g.add(end); }
  return g;
}

/** A soft dark patch on the floor, where furniture blocks the light. */
let softPatch;
let roundPatch;
export const roundTexture = () => (roundPatch ||= canvasTexture(128, 128, (ctx) => { const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 60); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.58, 'rgba(0,0,0,.95)'); g.addColorStop(0.75, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128); }));
export const patchTexture = () => (softPatch ||= canvasTexture(128, 128, (ctx) => { ctx.filter = 'blur(13px)'; ctx.fillStyle = '#000'; ctx.fillRect(24, 24, 80, 80); }));
function contact(w, d, x, z) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.6, d * 1.6), new THREE.MeshBasicMaterial({ map: patchTexture(), transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(x, 0.004, z);
  return m;
}

function stool() {
  const seatM = std(0xc98f4e, { roughness: 0.6 });
  const legM = std(0x5d6670);
  const g = group(at(cyl(0.17, 0.17, 0.05, seatM), 0, 0.66, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = cyl(0.012, 0.012, 0.66, legM, 10);
    leg.position.set(Math.cos(a) * 0.13, 0.33, Math.sin(a) * 0.13);
    leg.rotation.z = Math.cos(a) * 0.1;
    leg.rotation.x = -Math.sin(a) * 0.1;
    g.add(leg);
  }
  const ring = mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 32), legM);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
  g.add(ring);
  return g;
}

function socketTower() {
  const g = group(at(box(0.18, 0.12, 0.08, plastic(0xe9ecef), 0.01), 0, 0.06, 0));
  for (const s of [-1, 1]) {
    const plate = box(0.06, 0.06, 0.004, plastic(0xffffff));
    plate.position.set(s * 0.045, 0.065, 0.041);
    g.add(plate);
    const sw = box(0.012, 0.016, 0.006, plastic(0xd23b3b));
    sw.position.set(s * 0.045 + 0.018, 0.08, 0.044);
    g.add(sw);
  }
  return g;
}

/** Things that make it a lab rather than a box: all on the back bench, out of the way. */
function clutter() {
  const g = new THREE.Group(), y = BENCH_Y, z = BACK_BENCH.z;
  const put = (o, x, dy = 0, dz = 0, ry = 0) => { o.position.set(x, y + dy, z + dz); o.rotation.y = ry; g.add(o); return o; };
  // sink and tap
  const steel = std(0xc3cbd0), dark = std(0x59636a);
  put(box(0.62, 0.012, 0.44, steel, 0.004), -1.9, 0.006); put(box(0.54, 0.014, 0.36, dark), -1.9, 0.008);
  put(cyl(0.013, 0.013, 0.26, steel), -1.9, 0.13, -0.26);
  const neck = mesh(new THREE.TorusGeometry(0.07, 0.012, 8, 20, Math.PI), steel); neck.rotation.y = Math.PI / 2; neck.position.set(-1.9, y + 0.26, z - 0.19); g.add(neck);
  for (const s of [-1, 1]) put(cyl(0.02, 0.02, 0.018, std(s < 0 ? 0x2f6fde : 0xd23b3b)), -1.9 + s * 0.09, 0.02, -0.26);
  // bottles of coloured solutions
  [[0x2f7fd6, 0.2], [0xe0762a, 0.17], [0x38a169, 0.22], [0xb83280, 0.16], [0xe3b52c, 0.19]].forEach(([c, h], i) => {
    const x = 0.95 + i * 0.13, m = std(c, { transparent: true, opacity: 0.88 });
    put(cyl(0.042, 0.042, h * 0.72, m), x, h * 0.36, -0.2); put(cyl(0.016, 0.04, h * 0.16, m), x, h * 0.8, -0.2); put(cyl(0.018, 0.018, h * 0.14, std(0x2b2f33)), x, h * 0.95, -0.2);
    put(box(0.05, h * 0.28, 0.002, std(0xfaf7ef)), x, h * 0.36, -0.157);
  });
  // books
  let bx = 2.05;
  [[0xb5362c, 0.25, 0.045], [0x245a8d, 0.27, 0.05], [0xe0a526, 0.23, 0.032], [0x2f7d5b, 0.26, 0.042], [0x6b4596, 0.24, 0.036], [0xd9d2c3, 0.25, 0.03], [0xc2571a, 0.22, 0.04]].forEach(([c, h, t]) => { bx += t / 2; put(box(t - 0.003, h, 0.17, std(c), 0.003), bx, h / 2, -0.22); put(box(t - 0.002, 0.018, 0.172, std(0xf4ead0)), bx, h * 0.76, -0.22); bx += t / 2; });
  // plants
  for (const [x, k] of [[-3.1, 1], [2.95, 0.75]]) {
    const pot = group(at(cyl(0.085, 0.062, 0.15, std(0xc26a3d)), 0, 0.075, 0), at(cyl(0.092, 0.092, 0.025, std(0xcf7746)), 0, 0.145, 0), at(cyl(0.078, 0.078, 0.01, std(0x3d2a1d)), 0, 0.152, 0));
    const r = rnd(21), leaf = new THREE.SphereGeometry(1, 8, 6); leaf.scale(0.034, 0.008, 0.11); leaf.translate(0, 0, 0.1);
    for (let i = 0; i < 22; i++) { const l = mesh(leaf, std([0x3f8f4f, 0x58a85a, 0x2f7a45][i % 3])); l.position.y = 0.16 + r() * 0.1; l.rotation.set(-0.25 - r() * 1.0, r() * Math.PI * 2, 0, 'YXZ'); l.scale.setScalar(0.85 + r() * 0.8); pot.add(l); }
    pot.scale.setScalar(k * 1.25); put(pot, x, 0, -0.1);
  }
  // a globe
  const globe = mesh(new THREE.SphereGeometry(0.12, 24, 16), std(0xffffff, { map: canvasTexture(256, 128, (c) => { c.fillStyle = '#3f8fcf'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#69a85a'; const r = rnd(9); for (let i = 0; i < 16; i++) { c.beginPath(); c.ellipse(r() * 256, 24 + r() * 80, 10 + r() * 22, 7 + r() * 13, r() * 3, 0, 7); c.fill(); } c.fillStyle = '#f5f8fa'; c.fillRect(0, 0, 256, 9); c.fillRect(0, 119, 256, 9); }) }));
  globe.rotation.z = 0.4;
  put(group(at(globe, 0, 0.18, 0), at(cyl(0.07, 0.08, 0.02, std(0x6b4a2b)), 0, 0.01, 0), at(cyl(0.01, 0.01, 0.08, std(0xb08d4a)), 0, 0.05, 0)), -0.85, 0, -0.15);
  return g;
}

/** Someone very small, for anyone who looks closely. */
function visitor() {
  const g = new THREE.Group(), orange = std(0xd97757), black = std(0x1a1210);
  const part = (w, h, d, x, y, z, m = orange) => g.add(at(box(w, h, d, m), x, y, z));
  part(0.11, 0.066, 0.06, 0, 0.062, 0);
  for (const s of [-1, 1]) { part(0.02, 0.02, 0.03, s * 0.065, 0.058, 0); part(0.0095, 0.02, 0.003, s * 0.0275, 0.069, 0.0305, black); }
  for (const x of [-0.044, -0.021, 0.021, 0.044]) part(0.012, 0.03, 0.03, x, 0.015, 0);
  g.scale.setScalar(0.9);
  g.position.set(BACK_BENCH.x - BACK_BENCH.w / 2 + 0.11, BENCH_Y, BACK_BENCH.z + BACK_BENCH.d / 2 - 0.09);
  g.rotation.y = 0.45;
  return g;
}

function spectrumTexture() {
  return canvasTexture(2048, 340, (ctx, w, h) => {
    ctx.fillStyle = '#14202e'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 54px "Atkinson Next", system-ui, sans-serif'; ctx.fillText('The electromagnetic spectrum', 50, 74);
    const g = ctx.createLinearGradient(980, 0, 1200, 0); ['#c81e1e', '#ef8a1d', '#f5e02a', '#36b34a', '#2b7de0', '#7a35c9'].forEach((c, i) => g.addColorStop(i / 5, c));
    ctx.fillStyle = '#33465c'; ctx.fillRect(50, 112, w - 100, 104); ctx.fillStyle = g; ctx.fillRect(980, 112, 220, 104);
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 5; ctx.beginPath();
    let ph = 0; for (let x = 50; x < w - 50; x += 2) { ph += 0.02 * Math.exp((x / w) * 3.2); ctx.lineTo(x, 164 + Math.sin(ph) * 34); } ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = '600 38px "Atkinson Next", system-ui, sans-serif'; ctx.textAlign = 'center';
    ['Radio', 'Microwave', 'Infrared', 'Visible', 'Ultraviolet', 'X-ray', 'Gamma'].forEach((t, i) => ctx.fillText(t, [190, 480, 790, 1090, 1370, 1620, 1860][i], 280));
  });
}

function clockTexture() {
  return canvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(128, 128, 128, 0, 7); ctx.fill();
    ctx.translate(128, 128); ctx.strokeStyle = '#1b2733'; ctx.lineCap = 'round';
    for (let i = 0; i < 12; i++) { ctx.rotate(Math.PI / 6); ctx.lineWidth = i % 3 === 2 ? 9 : 4; ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(0, i % 3 === 2 ? -86 : -94); ctx.stroke(); }
  });
}

/** A cheap material with some glow of its own, standing in for light bouncing round the room. */
export const lit = ({ color = new THREE.Color(1, 1, 1), map = null, side = THREE.FrontSide, transparent = false, opacity = 1 }, glow = 0.36) =>
  new THREE.MeshLambertMaterial({ color, map, side, transparent, opacity, emissive: color.clone().multiplyScalar(glow), emissiveMap: map });

export function buildRoom(scene) {
  const room = new THREE.Group();
  room.name = 'room';
  const wood = woodTexture(BIRCH, { w: 512, h: 512 }), top = laminateTexture();
  const oak = woodTexture('#b98a56', { w: 1024, h: 1024, planks: 8, seed: 3 }); oak.repeat.set(ROOM.w / 2.4, ROOM.d / 2.4);

  const floor = mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), std(0xffffff, { map: oak, roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2;
  floor.userData.benchTop = true; // shadows fall on it
  room.add(floor);

  const paint = wallTexture();
  const mkWall = (w, x, z, ry) => {
    const wall = mesh(new THREE.PlaneGeometry(w, ROOM.h), std(0xffffff, { map: paint }), { shadow: false });
    wall.position.set(x, ROOM.h / 2, z); wall.rotation.y = ry;
    room.add(wall);
  };
  mkWall(ROOM.w, 0, -ROOM.d / 2, 0);
  mkWall(ROOM.w, 0, ROOM.d / 2, Math.PI);
  mkWall(ROOM.d, -ROOM.w / 2, 0, Math.PI / 2);
  mkWall(ROOM.d, ROOM.w / 2, 0, -Math.PI / 2);

  // suspended ceiling with light panels set into it
  const tiles = canvasTexture(256, 256, (ctx) => { ctx.fillStyle = '#fbfaf6'; ctx.fillRect(0, 0, 256, 256); const r = rnd(4); for (let i = 0; i < 700; i++) { ctx.fillStyle = `rgba(90,85,75,${r() * 0.25})`; ctx.fillRect(r() * 256, r() * 256, 1.6, 1.6); } ctx.strokeStyle = '#cfcbc0'; ctx.lineWidth = 6; ctx.strokeRect(0, 0, 256, 256); });
  tiles.wrapS = tiles.wrapT = THREE.RepeatWrapping; tiles.repeat.set(ROOM.w / 0.6, ROOM.d / 0.6);
  const ceiling = mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), new THREE.MeshBasicMaterial({ map: tiles, color: 0xe9e6de }), { shadow: false });
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = ROOM.h;
  room.add(ceiling);
  for (const x of [-2.4, 0, 2.4]) for (const z of [-2.5, 0, 2.5]) {
    const lp = mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), { shadow: false });
    lp.rotation.x = Math.PI / 2; lp.position.set(x, ROOM.h - 0.005, z);
    room.add(lp);
  }

  // Whiteboard on back wall
  const frame = std(0xb9c0c8);
  const wb = group(
    at(box(3.2, 1.3, 0.03, frame), 0, 0, 0),
    at(mesh(new THREE.PlaneGeometry(3.1, 1.2), std(0xffffff, { map: whiteboardTexture(), roughness: 0.3 }), { shadow: false }), 0, 0, 0.017),
    at(box(3.0, 0.03, 0.08, frame), 0, -0.66, 0.04),
    ...[0xc8352b, 0x2f6fde, 0x1e8a5a].map((c, i) => { const p = cyl(0.009, 0.009, 0.12, std(c), 8); p.rotation.z = Math.PI / 2; return at(p, 0.9 + i * 0.16, -0.638, 0.05); }),
  );
  wb.position.set(0, 1.95, -ROOM.d / 2 + 0.03);
  room.add(wb);

  const posters = [
    ['Lab safety', '#c0392b', ['Wear eye protection', 'Bags under benches', 'Report breakages', 'Hot ≠ looks hot', 'Clamp stands secure'], -3.3],
    ['Practical skills', '#1e8a5a', ['Read at eye level', 'Repeat & average', 'Check zero errors', 'Record units', 'Spot anomalies'], 2.75],
  ];
  for (const [title, col, items, x] of posters) {
    const p = mesh(new THREE.PlaneGeometry(0.7, 0.98), std(0xffffff, { map: posterTexture(title, col, items) }), { shadow: false });
    p.position.set(x, 1.95, -ROOM.d / 2 + 0.01);
    room.add(p);
  }
  const clock = group(at(mesh(new THREE.CircleGeometry(0.16, 32), std(0xffffff, { map: clockTexture() }), { shadow: false }), 0, 0, 0.022), (() => { const r = cyl(0.175, 0.175, 0.04, std(0x2b333b), 32); r.rotation.x = Math.PI / 2; return r; })());
  // hands that turn (see setClock)
  const hands = [[0.011, 0.075, 0x1b2733, 0.026], [0.008, 0.115, 0x1b2733, 0.029], [0.0035, 0.125, 0xc8352b, 0.032]].map(([w, l, c, z]) => { const h = group(at(box(w, l + 0.02, 0.002, std(c)), 0, l / 2 - 0.01, z)); clock.add(h); return h; });
  clock.position.set(3.65, 2.3, -ROOM.d / 2 + 0.02);
  room.add(clock);
  const em = mesh(new THREE.PlaneGeometry(4.2, 0.7), std(0xffffff, { map: spectrumTexture() }), { shadow: false });
  em.rotation.y = -Math.PI / 2; em.position.set(ROOM.w / 2 - 0.01, 2.62, CUPBOARDS.z);
  room.add(em);

  // Windows on the left wall, with sunlight coming through onto the floor
  const view = viewTexture(), white = std(0xffffff);
  [-2.7, 0, 2.7].forEach((z, i) => {
    const map = view.clone(); map.repeat.set(0.3, 1); map.offset.x = 0.02 + i * 0.33; map.needsUpdate = true;
    const pane = mesh(new THREE.PlaneGeometry(1.9, 1.5), new THREE.MeshBasicMaterial({ map, toneMapped: false }), { shadow: false });
    pane.rotation.y = Math.PI / 2; pane.position.set(-ROOM.w / 2 + 0.02, 1.95, z);
    room.add(pane);
    const bar = (h, d, y, dz) => { const b = box(0.07, h, d, white); b.position.set(-ROOM.w / 2 + 0.035, y, z + dz); room.add(b); };
    bar(0.07, 2.04, 2.72, 0); bar(0.07, 2.04, 1.18, 0); bar(1.6, 0.07, 1.95, -0.985); bar(1.6, 0.07, 1.95, 0.985); bar(1.5, 0.045, 1.95, 0); bar(0.045, 1.9, 2.3, 0);
    const sill = box(0.2, 0.035, 2.14, white); sill.position.set(-ROOM.w / 2 + 0.1, 1.13, z); room.add(sill);
    const blind = box(0.05, 0.2, 1.9, std(0xf0b64c)); blind.position.set(-ROOM.w / 2 + 0.06, 2.61, z); room.add(blind);
    const beam = mesh(new THREE.PlaneGeometry(1.5, 1.7), new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.2, depthWrite: false, toneMapped: false }), { shadow: false });
    beam.rotation.x = -Math.PI / 2; beam.rotation.z = 0.18; beam.position.set(-3.1, 0.006, z - 0.25); room.add(beam);
  });

  // The door, hinged on the side nearest the cupboards. (Try it.)
  const hinge = new THREE.Group(); hinge.name = 'door';
  const doorWood = woodTexture('#a8683a', { seed: 17 }); doorWood.rotation = Math.PI / 2; doorWood.center.set(0.5, 0.5);
  const leaf = group(
    at(box(0.05, DOOR.h, DOOR.w, std(0xffffff, { map: doorWood })), 0, DOOR.h / 2, DOOR.w / 2),
    at(box(0.056, 0.62, 0.2, std(0xbfd4dc)), 0, 1.5, DOOR.w * 0.7),
    at(box(0.054, 0.26, DOOR.w - 0.1, std(0xc3c9cd)), 0, 0.17, DOOR.w / 2),
    at(box(0.07, 0.2, 0.05, std(0xc3c9cd)), 0, 1.02, DOOR.w - 0.09),
    at(box(0.03, 0.022, 0.15, std(0xe1e5e8), 0.006), -0.06, 1.05, DOOR.w - 0.14),
  );
  hinge.add(leaf);
  hinge.position.set(DOOR.x - 0.03, 0, DOOR.z - DOOR.w / 2);
  const gap = mesh(new THREE.PlaneGeometry(DOOR.w, DOOR.h), new THREE.MeshBasicMaterial({ color: 0x2a0503, toneMapped: false }), { shadow: false });
  gap.rotation.y = -Math.PI / 2; gap.position.set(DOOR.x - 0.004, DOOR.h / 2, DOOR.z);
  const jamb = (h, d, y, dz) => { const b = box(0.09, h, d, white); b.position.set(DOOR.x - 0.045, y, DOOR.z + dz); room.add(b); };
  jamb(DOOR.h + 0.08, 0.08, DOOR.h / 2 + 0.04, -DOOR.w / 2 - 0.04); jamb(DOOR.h + 0.08, 0.08, DOOR.h / 2 + 0.04, DOOR.w / 2 + 0.04); jamb(0.08, DOOR.w + 0.16, DOOR.h + 0.04, 0);
  const exit = mesh(new THREE.PlaneGeometry(0.62, 0.21), new THREE.MeshBasicMaterial({ toneMapped: false, map: canvasTexture(384, 128, (c) => { c.fillStyle = '#12824c'; c.fillRect(0, 0, 384, 128); c.fillStyle = '#fff'; c.font = 'bold 76px "Atkinson Next", system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('Exit', 150, 90); c.lineWidth = 11; c.strokeStyle = '#fff'; c.beginPath(); c.moveTo(295, 26); c.lineTo(295, 100); c.moveTo(265, 72); c.lineTo(295, 102); c.lineTo(325, 72); c.stroke(); }) }), { shadow: false });
  exit.rotation.y = -Math.PI / 2; exit.position.set(DOOR.x - 0.02, DOOR.h + 0.28, DOOR.z);
  room.add(gap, hinge, exit);

  // Benches
  const main = bench(MAIN_BENCH, wood, top);
  main.position.set(MAIN_BENCH.x, 0, MAIN_BENCH.z);
  const back = bench(BACK_BENCH, wood, top);
  back.position.set(BACK_BENCH.x, 0, BACK_BENCH.z);
  room.add(main, back, clutter(), visitor(), contact(MAIN_BENCH.w, MAIN_BENCH.d, 0, 0), contact(BACK_BENCH.w, BACK_BENCH.d, 0, BACK_BENCH.z), contact(CUPBOARDS.d, CUPBOARDS.length, CUPBOARDS.front + CUPBOARDS.d / 2, CUPBOARDS.z));

  for (const x of [-0.2, 3.3]) {
    const tower = socketTower();
    tower.position.set(x, BENCH_Y, BACK_BENCH.z - 0.25);
    room.add(tower);
  }

  for (const [x, z] of [[-1.5, 1.1], [1.5, 1.1], [-1.1, -1.15], [1.1, -1.15]]) {
    const s = stool(); s.position.set(x, 0, z); room.add(s, contact(0.32, 0.32, x, z));
  }

  // The room is scenery: cheap (Lambert) materials, no shadow casting, and only the floor and
  // bench tops receive shadows. This keeps the GPU cost low on school laptops.
  const cheap = new Map();
  room.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.room = true;
    o.castShadow = false;
    o.receiveShadow = !!o.userData.benchTop;
    const m = o.material;
    if (m?.isMeshStandardMaterial && (!o.userData.benchTop || o === floor)) {
      // one material for each colour and texture, so there is less for the graphics card to switch between
      const key = `${m.color.getHex()}|${m.map?.uuid}|${m.opacity}`;
      if (!cheap.has(key)) cheap.set(key, lit(m));
      o.material = cheap.get(key);
      m.dispose();
    }
  });
  room.matrixAutoUpdate = false;
  room.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  for (const o of [hinge, ...hands]) o.matrixAutoUpdate = true; // the only parts that move
  /** Set the wall clock, in seconds since midnight. */
  room.userData.setClock = (t) => { hands[0].rotation.z = (-t / 43200) * Math.PI * 2; hands[1].rotation.z = (-t / 3600) * Math.PI * 2; hands[2].rotation.z = (-Math.floor(t) / 60) * Math.PI * 2; };
  room.updateMatrixWorld(true);
  scene.add(room);
  room.userData.door = hinge;
  return room;
}

export const ROOM_BOUNDS = { minX: -ROOM.w / 2 + 0.3, maxX: ROOM.w / 2 - 0.3, minZ: -ROOM.d / 2 + 0.3, maxZ: ROOM.d / 2 - 0.3, maxY: ROOM.h - 0.15 };
