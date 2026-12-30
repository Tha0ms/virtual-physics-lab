// Bar magnets and plotting compasses. A magnet is treated as a pole near each end, following the inverse square law. The
// fields of all the magnets add together, and the Earth's is always there, so a compass far from a magnet points north.
import * as THREE from 'three';
import { BEHAVIOURS } from './behaviours.js';
import { markDirty } from './render.js';
import { SHEET } from '../apparatus/fields.js';
import { GAP, touch } from './solid.js';

const POLE = 1.6e-6, EARTH = 1.9e-5, REACH = 0.031; // T m², T (across the ground in Britain), and how far each pole is from the middle (m)
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), P = V();

const ends = (it) => [1, -1].map((s) => { it.obj.localToWorld(P.set(s * REACH, 0, 0)); return { x: P.x, z: P.z, q: s * POLE }; });
export const poles = (w) => w.all('barMagnet').flatMap(ends);
/** The field across the bench at a point, in tesla: [towards the right, towards you]. North is the whiteboard. */
export function fieldAt(list, x, z, earth = EARTH) {
  let bx = 0, bz = -earth;
  for (const p of list) { const dx = x - p.x, dz = z - p.z, r = Math.max(0.006, Math.hypot(dx, dz)), k = p.q / r ** 3; bx += k * dx; bz += k * dz; }
  return [bx, bz];
}
/** Follow the field from a point until it reaches a pole or leaves the bench. */
export function lineFrom(list, x, z, { way = 1, step = 0.004, most = 420, far = 0.62 } = {}) {
  const out = [[x, z]], dir = (a, b) => { const [u, v] = fieldAt(list, a, b, 0), m = Math.hypot(u, v) || 1; return [(way * u) / m, (way * v) / m]; }, x0 = x, z0 = z;
  for (let i = 0; i < most; i++) {
    const [a, b] = dir(x, z), [c, d] = dir(x + (a * step) / 2, z + (b * step) / 2); x += c * step; z += d * step; out.push([x, z]);
    if (Math.hypot(x - x0, z - z0) > far || list.some((p) => p.q * way < 0 && Math.hypot(x - p.x, z - p.z) < 0.006)) break;
  }
  return out;
}

// ------------------------------------------------- magnets pushing and pulling
// Each pole pushes or pulls every pole of the other magnets, so magnets slide, turn round and snap together. Friction is kept
// low, as on a polished bench, so that the pull can be seen from about 2 cm away. Beyond that they stay where they are put.
const KG = 0.062, LEN = 0.075, WIDE = 0.0155, TALL = 0.011, SPIN = (KG * (LEN ** 2 + WIDE ** 2)) / 12, RUB = 0.025 * KG * 9.81, TWIST = (RUB * LEN) / 4, STEP = 0.004, LEVEL = 0.008, SKIN = 0.002; // SKIN: how close two things are before we watch for them touching
const motion = new WeakMap(), polesOf = (b) => [1, -1].map((s) => ({ x: b.x + s * REACH * Math.cos(b.yaw), z: b.z - s * REACH * Math.sin(b.yaw), q: s * POLE }));
/** The force on one magnet from the others, in newtons, and how hard it is being turned, in N m. */
export function forceOn(b, others) {
  let fx = 0, fz = 0, turn = 0; const mine = polesOf(b);
  for (const o of others) for (const q of polesOf(o)) for (const p of mine) {
    const dx = p.x - q.x, dz = p.z - q.z, r = Math.max(0.006, Math.hypot(dx, dz)), k = (p.q * q.q) / 1e-7 / r ** 3, u = k * dx, v = k * dz;
    fx += u; fz += v; turn += (p.z - b.z) * u - (p.x - b.x) * v;
  }
  return { fx, fz, turn };
}
const slower = (v, by) => Math.sign(v) * Math.max(0, Math.abs(v) - by);
/** Move every magnet that is free to slide. One in the student's hand pulls the others but goes where the hand goes. */
function attract(w, dt) {
  const all = w.all('barMagnet'), m = motion.get(w) || { key: '', still: 0, moved: false }; motion.set(w, m); if (all.length < 2) { m.key = ''; return; }
  const hand = w.grip?.(), bodies = [];
  for (const it of all) {
    const p = it.obj.position, held = hand?.item === it, was = it.rt.was, here = [p.x, p.y, p.z, it.yaw || 0]; if (it.parent || (it === w.inHand && !held)) continue;
    const steady = !!was && here.every((v, i) => v === was[i]); if (!steady) it.rt.vel = [0, 0, 0]; it.rt.was = here; // picked up, put down or still gliding into place
    bodies.push({ it, x: p.x, z: p.z, y: held ? hand.y : p.y - GAP, yaw: it.yaw || 0, v: (it.rt.vel ||= [0, 0, 0]), free: steady && !held && it.on === null && !w.riders(it, false).length });
  }
  const rest = w.all().filter((o) => o.type !== 'barMagnet').map((o) => `${o.uid},${o.obj.position.x},${o.obj.position.z},${o.yaw || 0}`).join(' ') + (hand?.item.uid ?? '');
  const place = () => `${bodies.map((b) => `${b.x},${b.y},${b.z},${b.yaw},${b.free}`).join(' ')}|${rest}`; if (place() === m.key) return; // nothing has changed since they settled
  const near = (b) => bodies.filter((o) => o !== b && Math.abs(o.y - b.y) < LEVEL), mags = new Set(all); if (hand) mags.add(hand.item);
  if (m.rest !== rest) { m.rest = rest; m.things = null; }
  const free = bodies.filter((b) => b.free), E = w.bounds; let went = false; if (free.length) m.things ||= w.solid.others(free[0].it, mags).flatMap((o) => o.list);
  const box = (b) => ({ x: b.x, z: b.z, yaw: b.yaw, hx: LEN / 2, hz: WIDE / 2 }), walls = (b) => m.things.filter((q) => q.y0 < b.y + GAP + TALL && q.y1 > b.y + GAP + 1e-4);
  /** Stop two things going into each other where they touch. b has no `v` if it is something that won't budge. */
  const meet = (a, b, { n: [nx, nz], pts, depth }, h) => {
    const A = a.free ? 1 : 0, B = b.free ? 1 : 0;
    for (const c of pts) {
      const [x, z, gap, had = 0] = c; const ra = (z - a.z) * nx - (x - a.x) * nz, rb = (z - b.z) * nx - (x - b.x) * nz, into = (A ? a.v[0] * nx + a.v[1] * nz + a.v[2] * ra : 0) - (B ? b.v[0] * nx + b.v[1] * nz + b.v[2] * rb : 0) - gap / h; // it may close the gap, but no more
      const J = Math.max(-had, into / ((A + B) / KG + (A * ra * ra + B * rb * rb) / SPIN)); if (!J) continue; c[3] = had + J; // later corners can take back some of an earlier one's push
      if (A) { a.v[0] -= (J * nx) / KG; a.v[1] -= (J * nz) / KG; a.v[2] -= (J * ra) / SPIN; } if (B) { b.v[0] += (J * nx) / KG; b.v[1] += (J * nz) / KG; b.v[2] += (J * rb) / SPIN; }
    }
    const out = (Math.max(0, depth) * 0.3) / (A + B); if (out) { a.x -= A * nx * out; a.z -= A * nz * out; if (B) { b.x += nx * out; b.z += nz * out; } } // ease apart anything that overlaps
  };
  if (free.length) for (let left = dt; left > 1e-9; left -= STEP) {
    const h = Math.min(left, STEP), pushes = free.map((b) => forceOn(b, near(b)));
    free.forEach((b, i) => { const { fx, fz, turn } = pushes[i]; b.v[0] += (fx / KG) * h; b.v[1] += (fz / KG) * h; b.v[2] += (turn / SPIN) * h; });
    const hits = []; bodies.forEach((a, i) => {
      for (const b of bodies.slice(i + 1)) if ((a.free || b.free) && Math.abs(a.y - b.y) < LEVEL) { const t = touch(box(a), box(b), SKIN); if (t) hits.push([a, b, t]); }
      if (a.free) for (const q of walls(a)) { const t = touch(box(a), q, SKIN); if (t) hits.push([a, q, t]); }
    });
    for (let i = 0; i < 12; i++) for (const [a, b, t] of hits) { meet(a, b, t, h); t.depth = 0; }
    for (const b of free) {
      // friction comes last, so that it slows how things really move and not the push behind it
      const v = b.v, s = Math.hypot(v[0], v[1]), k = s && slower(s, (RUB / KG) * h) / s; v[0] *= k; v[1] *= k; v[2] = slower(v[2], (TWIST / SPIN) * h);
      const x = b.x + b.v[0] * h, z = b.z + b.v[1] * h; b.yaw += b.v[2] * h; b.x = Math.min(E.x1, Math.max(E.x0, x)); b.z = Math.min(E.z1, Math.max(E.z0, z)); if (b.x !== x) b.v[0] = 0; if (b.z !== z) b.v[1] = 0;
    }
  }
  for (const b of free) {
    const p = b.it.obj.position; if (b.x === p.x && b.z === p.z && b.yaw === (b.it.yaw || 0)) continue;
    p.x = b.x; p.z = b.z; b.it.yaw = b.yaw; w.applyRestPose(b.it); b.it.rt.was = [p.x, p.y, p.z, b.yaw]; went = true;
  }
  if (went) { m.moved = true; w.shifts = (w.shifts || 0) + 1; markDirty(); }
  // settled, once they have all but stopped for a moment: leave them there until something changes, and save where they ended up
  const spots = bodies.flatMap((b) => [b.x * 1000, b.z * 1000, b.yaw * 60]), far = m.spots?.length === spots.length ? Math.max(...spots.map((v, k) => Math.abs(v - m.spots[k]))) : Infinity;
  if (far > 0.5) { m.spots = spots; m.still = 0; return; }
  m.still += dt; if (m.still < 0.4) return;
  m.still = 0; m.spots = null; for (const b of bodies) b.v.fill(0); m.key = place(); if (m.moved) { m.moved = false; w.changed('move'); }
}
BEHAVIOURS.barMagnet = {
  mass: () => 62, readout: () => 'Red is the north pole. Bring another magnet close: opposite poles attract and like poles repel. Turn on <b>Invisible</b> to see the field.',
  update(it, w, dt) { if (w.find('barMagnet') === it) attract(w, dt); }, // once for all of them
};

// ------------------------------------------------------------ plotting compass
const LONG = 0.036, turn = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/** Which way the needle's north end points, as a turn from north. */
export const heading = (it) => { const a = -(it.rt.a ?? 0) * (180 / Math.PI); return Math.round(((a % 360) + 360) % 360) % 360; };
const tips = (it) => { const a = it.rt.a ?? 0, { x, z } = it.obj.position, dx = -Math.sin(a) * (LONG / 2), dz = -Math.cos(a) * (LONG / 2); return [[x - dx, z - dz], [x + dx, z + dz]]; };
function redraw(it, w) {
  const g = it.rt.paper; if (!g) return; for (const c of [...g.children]) { c.removeFromParent(); c.geometry.dispose(); }
  const m = it.rt.marks, y = w.Y + 0.0012, dots = new THREE.CircleGeometry(0.0021, 14); dots.rotateX(-Math.PI / 2);
  m.forEach(([x, z, joined], i) => { const d = new THREE.Mesh(dots.clone(), it.rt.pencil); d.position.set(x, y, z); g.add(d); if (!joined) return; const [a, b] = m[i - 1], n = Math.hypot(x - a, z - b), l = new THREE.Mesh(new THREE.PlaneGeometry(n, 0.0011), it.rt.pencil); l.rotation.set(-Math.PI / 2, 0, -Math.atan2(z - b, x - a)); l.position.set((x + a) / 2, y, (z + b) / 2); g.add(l); });
  dots.dispose(); markDirty();
}
/** A dot at each end of the needle, as you would with a pencil. If the tail is on the last dot, the two are joined. */
function mark(it, w) { const m = it.rt.marks, [tail, tip] = tips(it), last = m.at(-1), on = last && Math.hypot(last[0] - tail[0], last[1] - tail[1]) < 0.007; if (!on) m.push([...tail, false]); m.push([...tip, true]); redraw(it, w); }
/** Slide the compass along until its tail sits on the last dot. */
function along(it, w) {
  const last = it.rt.marks.at(-1); if (!last) { mark(it, w); return along(it, w); }
  const list = poles(w); let [x, z] = last; for (let i = 0; i < 4; i++) { const [bx, bz] = fieldAt(list, x, z), b = Math.hypot(bx, bz) || 1; x = last[0] + (bx / b) * (LONG / 2); z = last[1] + (bz / b) * (LONG / 2); }
  const p = it.obj.position, was = p.clone(), low = p.y; w.place(it, x, z, { nudge: true });
  if (Math.hypot(p.x - x, p.z - z) > 0.0015 || p.y > low + 0.0015) { w.place(it, was.x, was.z); w.warn('There’s no room to go on. The line has reached a magnet, something else or the edge of the bench.'); return false; }
  const [bx, bz] = fieldAt(list, p.x, p.z); it.rt.a = Math.atan2(-bx, -bz); it.rt.v = 0; mark(it, w); return true;
}
BEHAVIOURS.plottingCompass = {
  mass: () => 14,
  mount(it, w) { it.rt.marks = []; it.rt.a = 0; it.rt.v = 0; it.rt.pencil = new THREE.MeshBasicMaterial({ color: 0x1c2a55 }); it.rt.paper = new THREE.Group(); w.lab.scene.add(it.rt.paper); },
  unmount(it) { const g = it.rt.paper; g?.removeFromParent(); g?.children.forEach((c) => c.geometry.dispose()); it.rt.pencil?.dispose(); },
  controls: (it) => [{ type: 'buttons', items: [
    { label: 'Mark both ends', primary: true, run: (w) => mark(it, w) },
    { label: 'Move along and mark', run: (w) => along(it, w) },
    { label: 'Rub out', disabled: !it.rt.marks?.length, run: (w) => { it.rt.marks = []; redraw(it, w); } },
  ] }],
  readout(it) { const h = heading(it); return `The needle points <b>${h === 0 ? 'north' : `${h}°`}</b>${h === 0 ? '' : ' clockwise from north'}.`; },
  // the needle swings past, comes back and settles; a stronger field pulls it round faster
  frame(it, w, dt) {
    const p = it.obj.position, [bx, bz] = fieldAt(poles(w), p.x, p.z), B = Math.hypot(bx, bz), aim = Math.atan2(-bx, -bz), pull = Math.min(900, 60 + B * 9e5); let left = Math.min(dt, 0.05);
    if (Math.abs(turn(aim - it.rt.a)) < 0.002 && Math.abs(it.rt.v) < 0.02) { if (it.rt.a !== aim) { it.rt.a = aim; it.rt.v = 0; markDirty(); } } else { while (left > 0) { const h = Math.min(left, 0.004); it.rt.v += (pull * Math.sin(aim - it.rt.a) - 5.5 * it.rt.v) * h; it.rt.a += it.rt.v * h; left -= h; } markDirty(); }
    it.obj.userData.needle.rotation.y = it.rt.a - it.obj.rotation.y;
  },
};

// ------------------------------------------------------------ iron filings
const LOAD = 2600, OVER = 0.0105, CHAIN = 7, rnd = () => Math.random() - 0.5, bell = () => (rnd() + rnd() + rnd()) * 1.15; // how many in one sprinkle, and how far the sheet is above the middle of a magnet
const soft = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
/** The field at the sheet, in its own directions: along it, and straight up through it. */
function through(list, x, z) { let bx = 0, by = 0, bz = 0; for (const p of list) { const dx = x - p.x, dz = z - p.z, k = p.q / Math.max(1e-6, dx * dx + dz * dz + OVER * OVER) ** 1.5; bx += k * dx; by += k * OVER; bz += k * dz; } return [bx, by, bz]; }
/** The poles, as seen from the sheet. */
const under = (it, w) => { it.obj.updateWorldMatrix(true, false); return poles(w).map((p) => { P.set(p.x, 0, p.z); it.obj.worldToLocal(P); return { x: P.x, z: P.z, q: p.q }; }).filter((p) => Math.abs(p.x) < 0.34 && Math.abs(p.z) < 0.3); };
const inside = (v, m) => Math.min(m, Math.max(-m, v)), DUMMY = new THREE.Object3D();
function draw(it) {
  const m = it.obj.userData.bits, F = it.rt.bits; m.count = F.length;
  F.forEach((f, i) => { DUMMY.position.set(f.x, SHEET.y + 0.0002 + f.up * SHEET.long * 0.5 + f.fall, f.z); DUMMY.rotation.set(0, f.a, f.up * 1.45, 'YXZ'); DUMMY.scale.set(f.s, 1, 1); DUMMY.updateMatrix(); m.setMatrixAt(i, DUMMY.matrix); });
  m.instanceMatrix.needsUpdate = true; markDirty();
}
/** Where each filing would like to be: turned along the field, and end to end with its neighbours where the field is strong enough to hold them. */
function pull(it, w, how) {
  const list = under(it, w), F = it.rt.bits, X = SHEET.w / 2 - 0.004, Z = SHEET.d / 2 - 0.004;
  for (let i = 0; i < F.length; i += CHAIN) {
    const L = F[i]; let [bx, by, bz] = through(list, L.x, L.z); const flat = Math.hypot(bx, bz), grip = soft((Math.hypot(bx, by, bz) - 2.5e-5) / 2.2e-4);
    let x = inside(L.x + rnd() * 0.0015, X), z = inside(L.z + rnd() * 0.0015, Z), near = null, best = 1; for (const p of list) { const r = Math.hypot(p.x - x, p.z - z); if (r < best) { best = r; near = p; } }
    if (near) { const k = 0.2 * how * soft(1 - best / 0.045); x += (near.x - x) * k; z += (near.z - z) * k; } // the ends collect the most
    let u = x, v = z; for (let j = i; j < Math.min(i + CHAIN, F.length); j++) {
      const f = F[j]; [bx, by, bz] = through(list, u, v); const h = Math.hypot(bx, bz), B = Math.hypot(h, by), on = soft((B - 2.5e-5) / 2.2e-4) * how, side = j % 2 ? 1 : -1; f.x0 = f.x; f.z0 = f.z; f.a0 = f.a; f.up0 = f.up;
      f.x1 = inside(f.x + (u - f.x) * on * 0.85 + rnd() * 0.0012, X); f.z1 = inside(f.z + (v - f.z) * on * 0.85 + rnd() * 0.0012, Z); let a = h > 1e-9 ? Math.atan2(-bz, bx) : f.a; a += Math.round((f.a - a) / Math.PI) * Math.PI; // either way round will do
      f.a1 = f.a + (a - f.a) * on + rnd() * 0.5 * (1 - on); f.up1 = f.up + (soft((by * by) / (B * B || 1) * 1.25 - 0.35) * grip - f.up) * on; if (h > 1e-9) { const n = SHEET.long * 0.93 * (j === i ? 0.5 : 1); u = x + ((bx / h) * n * (Math.floor((j - i) / 2) + 1)) * side; v = z + ((bz / h) * n * (Math.floor((j - i) / 2) + 1)) * side; }
    }
  }
}
const RUN = { sprinkle: 1.5, tap: 0.34, pour: 0.7 };
function begin(it, w, what) {
  const F = it.rt.bits; if (it.rt.doing) finish(it, w);
  if (what === 'sprinkle') { const n = Math.min(LOAD, SHEET.most - F.length); it.rt.from = F.length; for (let i = 0; i < n; i += CHAIN) { const x = rnd() * (SHEET.w - 0.016), z = rnd() * (SHEET.d - 0.016); for (let j = i; j < Math.min(n, i + CHAIN); j++) F.push({ x: inside(x + (j > i ? bell() * 0.0085 : 0), SHEET.w / 2 - 0.004), z: inside(z + (j > i ? bell() * 0.0085 : 0), SHEET.d / 2 - 0.004), a: rnd() * 6.283, up: 0, s: 0.62 + Math.random() * 0.6, fall: 0.3, wait: 0 }); } for (let i = it.rt.from; i < F.length; i++) F[i].wait = 0.12 + ((F[i].x / SHEET.w + 0.5) * 0.75 + Math.random() * 0.18) * 1.1; }
  if (what === 'tap') pull(it, w, 0.62); it.rt.doing = what; it.rt.t = 0; it.state.n = what === 'pour' ? 0 : Math.ceil(F.length / LOAD); w.changed('state');
}
function finish(it, w) { const { doing, bits: F } = it.rt; it.rt.doing = null; if (doing === 'pour') F.length = 0; for (const f of F) { f.fall = 0; if (doing === 'tap') { f.x = f.x1; f.z = f.z1; f.a = f.a1; f.up = f.up1; } } it.obj.userData.pot.visible = false; if (doing === 'sprinkle') { pull(it, w, 0.3); it.rt.doing = 'tap'; it.rt.t = 0.1; } draw(it); }
BEHAVIOURS.ironFilings = {
  init: () => ({ n: 0 }), mass: () => 210,
  mount(it, w) { it.rt.bits = []; it.rt.doing = null; const n = Math.min(3, Math.max(0, Math.round(it.state.n || 0))); for (let i = 0; i < n; i++) { begin(it, w, 'sprinkle'); finish(it, w); it.rt.doing = null; } if (n) it.rt.settle = 3; },
  controls: (it) => [{ type: 'buttons', items: [
    { label: 'Sprinkle', primary: !it.state.n, disabled: it.state.n >= 3, run: (w) => begin(it, w, 'sprinkle') },
    { label: 'Tap the sheet', primary: it.state.n > 0, disabled: !it.state.n, run: (w) => begin(it, w, 'tap') },
    { label: 'Pour them back', disabled: !it.state.n, run: (w) => begin(it, w, 'pour') },
  ] }],
  readout: (it) => (!it.state.n ? 'Slide a magnet underneath, then sprinkle.' : 'Tap it a few times to let the filings turn.'),
  frame(it, w, dt) {
    if (it.rt.settle && poles(w).length) { for (; it.rt.settle; it.rt.settle--) { pull(it, w, 0.62); it.rt.doing = 'tap'; finish(it, w); } } // a saved lab opens with its pattern
    if (!it.rt.doing) return; const { doing, bits: F } = it.rt, pot = it.obj.userData.pot; it.rt.t += Math.min(dt, 0.05); const k = it.rt.t / RUN[doing];
    if (k >= 1) { finish(it, w); return; }
    if (doing === 'tap') { const e = soft(k), hop = Math.sin(Math.PI * k) * 0.0022; for (const f of F) { f.x = f.x0 + (f.x1 - f.x0) * e; f.z = f.z0 + (f.z1 - f.z0) * e; f.a = f.a0 + (f.a1 - f.a0) * e; f.up = f.up0 + (f.up1 - f.up0) * e; f.fall = hop * f.s; } }
    if (doing === 'sprinkle') { const t = it.rt.t; for (let i = it.rt.from; i < F.length; i++) { const u = t - F[i].wait; F[i].fall = u < 0 ? 9 : Math.max(0, 0.13 - 4.9 * u * u); } pot.visible = true; pot.position.set((k - 0.5) * SHEET.w * 0.95, 0.2 + Math.sin(t * 34) * 0.004, Math.sin(t * 11) * 0.05); pot.rotation.set(0, 0, Math.PI * 0.86); }
    if (doing === 'pour') for (const f of F) { f.x = inside(f.x + dt * 0.9 * (0.6 + f.s), SHEET.w); f.fall = f.x > SHEET.w / 2 ? 9 : 0; }
    draw(it);
  },
};
