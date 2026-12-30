// Solid apparatus. Every item has hitboxes made from the shape of each of its parts, so a light gate is hollow in the middle,
// there is room under a clamp, and things can't pass through each other. Things can stand on top of other things if
// there is a flat enough surface and they are balanced on it.
import * as THREE from 'three';

const GAP = 0.0012, SLOP = 0.0025, FLAT = 0.0009, FEET = 0.006; // metres: the gap left between things, how far they may touch, the smallest top that can hold something up, and the gap under rubber feet, which nothing fits into
const V = new THREE.Vector3(), M = new THREE.Matrix4(), INV = new THREE.Matrix4();
const CURVY = /Torus|Tube|Lathe|Extrude|Shape/;

/** Boxes round one mesh, in its own space. Rings, pipes and bent shapes are cut into pieces so that their holes stay open. */
function pieces(geo) {
  if (geo.userData.solid) return geo.userData.solid;
  if (!geo.boundingBox) geo.computeBoundingBox();
  const b = geo.boundingBox, size = b.getSize(new THREE.Vector3()), big = Math.max(size.x, size.y, size.z);
  let out = [b.clone()];
  if (CURVY.test(geo.type) && big > 0.09) {
    const cell = Math.max(0.012, big / 9), cells = new Map(), p = geo.attributes.position;
    const add = (v) => { const k = `${Math.floor((v.x - b.min.x) / cell)},${Math.floor((v.y - b.min.y) / cell)},${Math.floor((v.z - b.min.z) / cell)}`; (cells.get(k) || cells.set(k, new THREE.Box3()).get(k)).expandByPoint(v); };
    for (let i = 0; i < p.count; i++) add(V.fromBufferAttribute(p, i));
    // a plain side, such as a can's, has corners only at its ends, so fill in along its long triangles too
    const ix = geo.index, n = ix ? ix.count : p.count, t = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i + 2 < n; i += 3) {
      t.forEach((v, j) => v.fromBufferAttribute(p, ix ? ix.getX(i + j) : i + j)); const long = Math.max(t[0].distanceTo(t[1]), t[1].distanceTo(t[2]), t[2].distanceTo(t[0])), m = Math.ceil(long / cell); if (long < cell) continue;
      for (let u = 0; u <= m; u++) for (let v = 0; u + v <= m; v++) add(V.copy(t[0]).multiplyScalar(1 - (u + v) / m).addScaledVector(t[1], u / m).addScaledVector(t[2], v / m));
    }
    out = [...cells.values()];
  }
  return (geo.userData.solid = out);
}

/** A sloping part, such as a tilted runway, is cut into short lengths so that its hitbox follows the slope. */
function sliced(b, m) {
  const e = m.elements, square = [0, 1, 2, 4, 5, 6, 8, 9, 10].every((i) => { const l = Math.hypot(e[i - (i % 4)], e[i - (i % 4) + 1], e[i - (i % 4) + 2]) || 1, v = Math.abs(e[i]) / l; return v < 0.02 || v > 0.98; }); if (square) return [b];
  const s = b.getSize(new THREE.Vector3()), k = s.x >= s.y && s.x >= s.z ? 'x' : s.y >= s.z ? 'y' : 'z', n = Math.min(24, Math.ceil(s[k] / 0.03)); if (n < 2) return [b];
  return Array.from({ length: n }, (_, i) => { const c = b.clone(); c.min[k] = b.min[k] + (s[k] * i) / n; c.max[k] = b.min[k] + (s[k] * (i + 1)) / n; return c; });
}

const cornersOf = (b) => [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z));
const spin = (x, z, yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return [x * c + z * s, -x * s + z * c]; }; // the same way round as rotation.y

/** Do two turned rectangles overlap by more than `slop`? a, b: { x, z, hx, hz, yaw } */
function rects(a, b, slop) {
  const dx = b.x - a.x, dz = b.z - a.z; if (Math.hypot(dx, dz) > Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz)) return false;
  for (const t of [a.yaw, a.yaw + Math.PI / 2, b.yaw, b.yaw + Math.PI / 2]) {
    const [ux, uz] = spin(1, 0, t), reach = (r) => { const [ex, ez] = spin(1, 0, r.yaw), [fx, fz] = spin(0, 1, r.yaw); return r.hx * Math.abs(ex * ux + ez * uz) + r.hz * Math.abs(fx * ux + fz * uz); };
    if (Math.abs(dx * ux + dz * uz) > reach(a) + reach(b) - slop) return false;
  }
  return true;
}
/**
 * Where two turned rectangles touch, or null if they are more than `skin` apart. depth: how far they are into each other;
 * n: the way from a to b, straight across where they touch; pts: the ends of the edge that is touching, [x, z, how far each has to go].
 */
export function touch(a, b, skin) {
  const dx = b.x - a.x, dz = b.z - a.z; if (Math.hypot(dx, dz) > Math.hypot(a.hx, a.hz) + Math.hypot(b.hx, b.hz) + skin) return null;
  const axes = (r) => [[...spin(1, 0, r.yaw), r.hx, r.hz], [...spin(0, 1, r.yaw), r.hz, r.hx]], reach = (r, x, z) => axes(r).reduce((t, [u, v, h]) => t + h * Math.abs(u * x + v * z), 0); let depth = Infinity, face = null;
  for (const [r, o] of [[a, b], [b, a]]) for (const [x, z, h, wide] of axes(r)) {
    const far = (o.x - r.x) * x + (o.z - r.z) * z, d = h + reach(o, x, z) - Math.abs(far), way = far < 0 ? -1 : 1; if (d < -skin) return null;
    if (d < depth - 1e-6) { depth = d; face = { r, o, x: x * way, z: z * way, h, wide }; } // the flat side that is being touched, facing out of r
  }
  const { r, o, x, z, h, wide } = face, n = r === a ? [x, z] : [-x, -z], [u, v, eh, ew] = axes(o).flatMap(([p, q, k, l]) => [[p, q, k, l], [-p, -q, k, l]]).reduce((m, e) => (e[0] * x + e[1] * z < m[0] * x + m[1] * z ? e : m)); // the side of o that faces it
  const mx = o.x + u * eh, mz = o.z + v * eh, side = (mx - r.x) * -z + (mz - r.z) * x, slope = -v * -z + u * x, ends = [-ew, ew].map((k) => (Math.abs(slope) < 1e-6 ? k : Math.min(ew, Math.max(-ew, (Math.min(wide, Math.max(-wide, side + k * slope)) - side) / slope)))); // only the part of it that is opposite r
  const pts = ends.map((k) => { const X = mx - v * k, Z = mz + u * k; return [X, Z, Math.max(0, (X - r.x) * x + (Z - r.z) * z - h)]; });
  return { depth, n, pts };
}
/** Where the corners of one rectangle fall inside the other, and where their edges cross: the area they share. */
function shared(a, b) {
  const pts = [], ring = (r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const [x, z] = spin(i * r.hx, j * r.hz, r.yaw); return [r.x + x, r.z + z]; });
  const inside = (p, r) => { const [x, z] = spin(p[0] - r.x, p[1] - r.z, -r.yaw); return Math.abs(x) <= r.hx + 1e-6 && Math.abs(z) <= r.hz + 1e-6; }, A = ring(a), B = ring(b);
  for (const p of A) if (inside(p, b)) pts.push(p); for (const p of B) if (inside(p, a)) pts.push(p);
  for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
    const [p, q, r, s] = [A[i], A[(i + 1) % 4], B[j], B[(j + 1) % 4]], d = (q[0] - p[0]) * (s[1] - r[1]) - (q[1] - p[1]) * (s[0] - r[0]); if (Math.abs(d) < 1e-12) continue;
    const t = ((r[0] - p[0]) * (s[1] - r[1]) - (r[1] - p[1]) * (s[0] - r[0])) / d, u = ((r[0] - p[0]) * (q[1] - p[1]) - (r[1] - p[1]) * (q[0] - p[0])) / d;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) pts.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
  }
  return pts;
}
/** Is (x, z) inside the outline round these points? If so it is balanced. */
function balanced(pts, x, z) {
  if (pts.length < 3) return false;
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), half = (l) => { const h = []; for (const p of l) { while (h.length > 1 && side(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; };
  const hull = [...half(s), ...half([...s].reverse())]; if (hull.length < 3) return false;
  return hull.every((p, i) => side(p, hull[(i + 1) % hull.length], [x, z]) >= -1e-7);
}

export class Solids {
  constructor(world) { this.w = world; }

  /** The hitboxes of an item and everything fixed to it, measured from its own position and turned with it. base: its lowest point. */
  parts(item) {
    const o = item.obj; o.updateWorldMatrix(true, true);
    const yaw = item.yaw || 0; INV.makeRotationY(-yaw).multiply(M.makeTranslation(-o.position.x, -o.position.y, -o.position.z));
    const out = [];
    let own = Infinity; // it stands on its own feet, whatever is hanging from it
    const walk = (n, mine) => {
      if (!n.visible || n.userData.soft) return;
      if (n !== o && n.userData.uid !== undefined) { mine = false; const c = this.w.get(n.userData.uid); if (c && this.w.B(c).edge || c?.type === 'gClamp') return; } // a G-clamp reaches under the bench
      if (n.isMesh && !n.userData.picker && !n.userData.hull && !n.isInstancedMesh) {
        const here = new THREE.Matrix4().multiplyMatrices(INV, n.matrixWorld), m = new THREE.Matrix4();
        for (const part of n.geometry.userData.parts || [{ geo: n.geometry }]) for (const b of pieces(part.geo).flatMap((q) => sliced(q, part.m ? m.multiplyMatrices(here, part.m) : m.copy(here)))) { const t = new THREE.Box3(); for (const c of cornersOf(b)) t.expandByPoint(c.applyMatrix4(m)); out.push(t); if (mine) own = Math.min(own, t.min.y); }
      }
      n.children.forEach((c) => walk(c, mine));
    };
    walk(o, true);
    // drop anything completely inside something bigger: screws, labels and knobs add nothing
    const keep = out.filter((a, i) => !out.some((b, j) => j !== i && b.min.x <= a.min.x + 1e-4 && b.max.x >= a.max.x - 1e-4 && b.min.y <= a.min.y + 1e-4 && b.max.y >= a.max.y - 1e-4 && b.min.z <= a.min.z + 1e-4 && b.max.z >= a.max.z - 1e-4 && (j < i || !a.equals(b))));
    const base = Number.isFinite(own) ? own : 0;
    return { base, yaw, list: keep.map((b) => ({ cx: (b.min.x + b.max.x) / 2, cz: (b.min.z + b.max.z) / 2, hx: (b.max.x - b.min.x) / 2, hz: (b.max.z - b.min.z) / 2, y0: b.min.y - base < FEET ? Math.min(0, b.min.y - base) : b.min.y - base, y1: b.max.y - base })) };
  }

  /** The same, as it would be with its lowest point at height y. */
  at(p, x, y, z) { return p.list.map((b) => { const [dx, dz] = spin(b.cx, b.cz, p.yaw); return { x: x + dx, z: z + dz, hx: b.hx, hz: b.hz, yaw: p.yaw, y0: y + b.y0, y1: y + b.y1 }; }); }

  /** Everything else on the bench that this could bump into. skip: things moving with it. */
  others(item, skip = new Set()) {
    const inside = (a, b) => this.w.B(a).fits?.includes(b.type); // made to go inside, such as a search coil in a field coil
    return this.w.all().filter((o) => !inside(item, o) && !inside(o, item) && o !== item && !o.parent && !skip.has(o) && !this.w.B(o).edge && !o.lifted).map((o) => { const p = this.parts(o); return { item: o, list: this.at(p, o.obj.position.x, o.obj.position.y + p.base, o.obj.position.z) }; });
  }

  /** The lowest height it can rest at here. { y, ok, on }: on is what holds it up, or null for the bench. */
  rest(item, x, z, { p = this.parts(item), others = this.others(item) } = {}) {
    const Y = this.w.Y, me = this.at(p, x, 0, z), near = [];
    for (const o of others) for (const q of o.list) { const hit = me.filter((m) => rects(m, q, SLOP)); if (hit.length) near.push({ o, q, hit }); }
    const heights = [Y, ...new Set(near.map((n) => +n.q.y1.toFixed(4)))].filter((h) => h >= Y - 1e-6).sort((a, b) => a - b);
    for (const h of heights) {
      if (near.some(({ q, hit }) => hit.some((m) => h + m.y0 < q.y1 - SLOP && h + GAP + m.y1 > q.y0 + SLOP))) continue;
      if (h <= Y + 1e-6) return { y: Y, ok: true, on: null };
      const feet = me.filter((m) => m.y0 < 0.004), pts = []; let best = null, most = 0;
      for (const { o, q } of near) {
        if (Math.abs(q.y1 - h) > 0.003 || 4 * q.hx * q.hz < FLAT) continue;
        for (const f of feet) if (rects(f, q, 0)) { const s = shared(f, q); pts.push(...s); if (s.length > most) { most = s.length; best = o.item; } }
      }
      const cx = feet.reduce((t, f) => t + f.x * f.hx * f.hz, 0) / feet.reduce((t, f) => t + f.hx * f.hz, 0), cz = feet.reduce((t, f) => t + f.z * f.hx * f.hz, 0) / feet.reduce((t, f) => t + f.hx * f.hz, 0);
      return { y: h, ok: balanced(pts, cx, cz), on: best };
    }
    return { y: heights.at(-1) ?? Y, ok: false, on: null };
  }

  /** The nearest place to (x, z) where it fits: on the bench, or standing safely on something. */
  settle(item, x, z, opts = {}) {
    const p = opts.p || this.parts(item), others = opts.others || this.others(item), b = this.w.bounds, see = (u, v) => ({ x: u, z: v, ...this.rest(item, u, v, { p, others }) });
    const fit = (v, lo, hi) => Math.min(hi, Math.max(lo, v)); x = fit(x, b.x0, b.x1); z = fit(z, b.z0, b.z1);
    const here = see(x, z); if (here.ok) return here;
    for (let r = 0.01; r < 1.2; r += r < 0.1 ? 0.01 : 0.02) {
      const n = Math.max(8, Math.round(r * 140)); let best = null;
      for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, u = x + Math.cos(a) * r, v = z + Math.sin(a) * r; if (u < b.x0 || u > b.x1 || v < b.z0 || v > b.z1) continue; const s = see(u, v); if (s.ok && (!best || s.y < best.y - 1e-4)) best = s; if (best && best.y <= this.w.Y + 1e-6) break; }
      if (best) return best;
    }
    return here;
  }

  /** The height of whatever something falling straight down at (x, z) from height y would land on. */
  under(x, z, y) {
    let top = this.w.Y;
    for (const o of this.w.all()) {
      if (o.parent || o.lifted || this.w.B(o).edge) continue; const p = this.parts(o);
      for (const q of this.at(p, o.obj.position.x, o.obj.position.y + p.base, o.obj.position.z)) { const [u, v] = spin(x - q.x, z - q.z, -q.yaw); if (q.y1 < y && q.y1 > top && Math.abs(u) <= q.hx && Math.abs(v) <= q.hz) top = q.y1; }
    }
    return top;
  }

  /** Is it inside anything where it is now? */
  clash(item) {
    const p = this.parts(item), me = this.at(p, item.obj.position.x, item.obj.position.y + p.base, item.obj.position.z);
    for (const o of this.others(item, new Set(this.w.riders(item)))) for (const q of o.list) if (me.some((m) => m.y0 < q.y1 - SLOP && m.y1 > q.y0 + SLOP && rects(m, q, SLOP))) return o.item;
    return null;
  }
}
export { GAP };
