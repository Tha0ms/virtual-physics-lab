// Bar magnets and plotting compasses. A magnet is treated as a pole near each end, following the inverse square law. The
// fields of all the magnets add together, and the Earth's is always there, so a compass far from a magnet points north.
import * as THREE from 'three';
import { BEHAVIOURS } from './behaviours.js';
import { markDirty } from './render.js';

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

BEHAVIOURS.barMagnet = { mass: () => 62, readout: () => 'Red is the north pole. Turn on <b>Invisible</b> to see its field.' };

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
