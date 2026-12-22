// Small helpers for building apparatus out of simple shapes.
// Units are metres. Every material is created fresh so each piece of
// apparatus can be highlighted on its own.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export { THREE };

export const std = (color, o = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, ...o });
/** Fine surface detail: moulded plastic is never perfectly smooth, and turned metal has faint lines. */
let grain, brushed;
const surface = (lines) => { const n = 256, t = canvasTexture(n, n, (c) => { const d = c.createImageData(n, n); for (let y = 0; y < n; y++) { const l = Math.random(); for (let x = 0; x < n; x++) { const v = 255 * (lines ? 0.72 + 0.28 * (0.75 * l + 0.25 * Math.random()) : 0.78 + 0.22 * Math.random()), i = (y * n + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } } c.putImageData(d, 0, 0); }, { k: 1 }); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 2); t.userData.shared = true; return t; };
export const metal = (color = 0xb9bec5, o = {}) => std(color, { metalness: 0.9, roughness: 0.36, roughnessMap: (brushed ||= surface(true)), ...o });
export const plastic = (color, o = {}) => std(color, { roughness: 0.48, roughnessMap: (grain ||= surface(false)), ...o });
export const rubber = (color = 0x222222) => std(color, { roughness: 0.9 });
/** Clear when you look straight through it, brighter towards the edges, and its reflections stay bright however clear it is. */
class Glass extends THREE.MeshStandardMaterial {
  get isGlass() { return true; }
  onBeforeCompile(sh) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', `float edge = pow(1.0 - abs(dot(normalize(vViewPosition), normal)), 3.0);
  diffuseColor.a = clamp(diffuseColor.a + edge * 0.34 + dot(totalSpecular, vec3(0.3)), 0.0, 1.0);
  #include <opaque_fragment>`);
  }
  customProgramCacheKey() { return 'glass'; }
}
export const glass = (color = 0xd8ecff, o = {}) =>
  new Glass({ color, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide, ...o });
export const screen = (map) => new THREE.MeshBasicMaterial({ map, toneMapped: false });

export function mesh(geo, material, { shadow = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.castShadow = shadow && !material.transparent;
  m.receiveShadow = true;
  return m;
}

/** Mark something that moves, changes colour or is hidden later on, so it is left as it is. */
export const live = (o) => { o.userData.live = true; return o; };

export function box(w, h, d, material, radius = 0) {
  const g = radius > 0 ? new RoundedBoxGeometry(w, h, d, radius > 0.004 ? 4 : radius > 0.0025 ? 3 : 2, Math.min(radius, w / 2, h / 2, d / 2))
                       : new THREE.BoxGeometry(w, h, d);
  return mesh(g, material);
}

export function cyl(rTop, rBottom, h, material, seg = 32) {
  if (seg >= 10) seg = Math.max(seg, Math.min(72, Math.round(28 + Math.max(rTop, rBottom) * 900))); // rounder the bigger it is
  return mesh(new THREE.CylinderGeometry(rTop, rBottom, h, seg), material);
}

export function sphere(r, material, seg = 24) {
  seg = Math.max(seg, Math.min(64, Math.round(20 + r * 1400)));
  return mesh(new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75)), material);
}

/** Cylinder lying along the x axis. */
export function rodX(r, length, material, seg = 20) {
  const m = cyl(r, r, length, material, seg);
  m.rotation.z = Math.PI / 2;
  return m;
}
/** Cylinder lying along the z axis. */
export function rodZ(r, length, material, seg = 20) {
  const m = cyl(r, r, length, material, seg);
  m.rotation.x = Math.PI / 2;
  return m;
}

export function at(obj, x = 0, y = 0, z = 0) {
  obj.position.set(x, y, z);
  return obj;
}

export function group(...children) {
  const g = new THREE.Group();
  for (const c of children) if (c) g.add(c);
  return g;
}

/**
 * Light a pushed-out shape as if its curves were really curved, instead of showing every little flat piece. Corners sharper than
 * `crease` stay sharp, and the large flat faces stay flat. The surface grain is laid on at the same scale everywhere (5 cm a tile).
 */
export function smooth(geo, crease = 0.7) {
  if (geo.index) geo = geo.toNonIndexed(); const P = geo.attributes.position, n = P.count, F = n / 3, fn = new Float32Array(n), wt = new Float32Array(F), at_ = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), key = new Float64Array(n), min = Math.cos(crease);
  for (let f = 0; f < F; f++) {
    a.fromBufferAttribute(P, f * 3); b.fromBufferAttribute(P, f * 3 + 1).sub(a); c.fromBufferAttribute(P, f * 3 + 2).sub(a); b.cross(c); const area = b.length(); if (area > 0) b.divideScalar(area); b.toArray(fn, f * 3);
    wt[f] = area * (Math.abs(b.z) > 0.9999 ? 1e4 : Math.abs(b.z) < 1e-3 ? 40 : 1); // a bevel runs smoothly into the faces on each side of it
    for (let i = f * 3; i < f * 3 + 3; i++) { const k = (key[i] = ((Math.round(P.getX(i) * 1e5) + 65536) * 131072 + Math.round(P.getY(i) * 1e5) + 65536) * 131072 + Math.round(P.getZ(i) * 1e5) + 65536); (at_.get(k) || at_.set(k, []).get(k)).push(f); }
  }
  const N = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const f = Math.floor(i / 3) * 3; let x = 0, y = 0, z = 0; for (const g of at_.get(key[i])) if (fn[g * 3] * fn[f] + fn[g * 3 + 1] * fn[f + 1] + fn[g * 3 + 2] * fn[f + 2] > min) { x += fn[g * 3] * wt[g]; y += fn[g * 3 + 1] * wt[g]; z += fn[g * 3 + 2] * wt[g]; }
    const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l;
    const side = Math.abs(fn[f + 2]) < 0.6, wide = Math.abs(fn[f]) > Math.abs(fn[f + 1]); uv[i * 2] = (side && wide ? P.getY(i) : P.getX(i)) * 20; uv[i * 2 + 1] = (side ? P.getZ(i) : P.getY(i)) * 20;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
/** An outline through some points, with its corners rounded off. */
export function soft(points, r) {
  const s = new THREE.Shape(), n = points.length, p = points.map((q) => new THREE.Vector2(...(q.isVector2 ? [q.x, q.y] : q)));
  p.forEach((q, i) => { const u = p[(i + n - 1) % n].clone().sub(q), v = p[(i + 1) % n].clone().sub(q), k = Math.min(r, u.length() * 0.45, v.length() * 0.45), A = q.clone().add(u.setLength(k)), B = q.clone().add(v.setLength(k)); s[i ? 'lineTo' : 'moveTo'](A.x, A.y); s.quadraticCurveTo(q.x, q.y, B.x, B.y); }); return s;
}
// It starts half way along an edge: if it ended a hair away from where it began, the soft edge would have a nick in it.
const roundRect = (s, x, y, r) => { s.moveTo(0, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -Math.PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, Math.PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5); return s; };
const made = new Map(); // shapes are worked out once, then copied
/** A rounded rectangle pushed out to thickness d, facing +z, with soft edges. */
export function slab(w, h, d, r, mat, { bevel = 0.0012, holes = [] } = {}) {
  const id = holes.length ? '' : [w, h, d, r, bevel].join(), old = made.get(id); if (old) { const g = old.clone(); g.type = 'BoxGeometry'; return mesh(g, mat); }
  const x = w / 2 - bevel, y = h / 2 - bevel; r = Math.min(r, x, y); const s = roundRect(new THREE.Shape(), x, y, r); s.holes = holes;
  let g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: bevel > 0.003 ? 6 : bevel > 0.0016 ? 3 : 2, curveSegments: r > 0.007 ? 12 : r > 0.003 ? 8 : 5 });
  g.translate(0, 0, bevel - d / 2); g = smooth(g); g.type = 'BoxGeometry'; if (id) made.set(id, g.clone()); return mesh(g, mat);
}
/** A frame with rounded corners round an opening w by h, edge b wide and d deep. */
export const bezel = (w, h, b, d, mat, r = b) => slab(w + 2 * b, h + 2 * b, d, r, mat, { bevel: Math.min(0.0007, b * 0.3), holes: [roundRect(new THREE.Path(), w / 2 + Math.min(0.0007, b * 0.3), h / 2 + Math.min(0.0007, b * 0.3), 0.0004)] });

/** Phones and tablets have small screens and little memory, so they get smaller pictures. */
export const SHARP = globalThis.matchMedia?.('(pointer: coarse)').matches ? 1 : 2;
/** A picture to paint on something. It is drawn at k times the size asked for, so it stays sharp close up. */
export function canvasTexture(w, h, draw, { k = Math.max(1, Math.min(SHARP, 8192 / w, 8192 / h)) } = {}) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  const ctx = c.getContext('2d'); if (k !== 1) ctx.scale(k, k);
  draw?.(ctx, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 16;
  t.userData.ctx = ctx;
  return t;
}

/** A flat panel with a texture (faces +z). r: how rounded its corners are. */
export function panel(w, h, texture, { basic = false, r = 0 } = {}) {
  const mat = basic ? screen(texture) : std(0xffffff, { map: texture, roughness: 0.6 });
  if (!r) return mesh(new THREE.PlaneGeometry(w, h), mat, { shadow: false });
  const g = new THREE.ShapeGeometry(roundRect(new THREE.Shape(), w / 2, h / 2, r), 10), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5); return mesh(g, mat, { shadow: false });
}

/**
 * A digital read-out. Returns a plane facing +z with userData.setText(text).
 */
export function lcd(w, h, text = '', { bg = '#bfcca8', fg = '#16200f', align = 'right' } = {}) {
  const W = 320, H = Math.max(32, Math.round((W * h) / w));
  const tex = canvasTexture(W, H);
  const ctx = tex.userData.ctx;
  const draw = (txt) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    const grd = ctx.createLinearGradient(0, 0, 0, H);
    grd.addColorStop(0, 'rgba(255,255,255,0.18)'); grd.addColorStop(1, 'rgba(0,0,0,0.08)');
    ctx.fillStyle = grd; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = fg;
    ctx.font = `bold ${Math.round(H * 0.6)}px "Courier New", Menlo, monospace`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = align;
    ctx.fillText(txt, align === 'right' ? W - 14 : align === 'center' ? W / 2 : 14, H / 2 + 2);
    tex.needsUpdate = true;
  };
  draw(text);
  const m = panel(w, h, tex, { basic: true });
  m.userData.setText = draw;
  return m;
}

/** Text label texture on a coloured background. */
export function labelTexture(lines, { w = 512, h = 256, bg = '#2b2f36', fg = '#ffffff', font = 'bold 60px system-ui, sans-serif' } = {}) {
  return canvasTexture(w, h, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const arr = Array.isArray(lines) ? lines : [lines];
    arr.forEach((ln, i) => {
      const f = typeof ln === 'object' ? ln.font : font;
      ctx.font = f;
      ctx.fillText(typeof ln === 'object' ? ln.text : ln, w / 2, (h / (arr.length + 1)) * (i + 1));
    });
  });
}

/**
 * Ruler-style scale. The scale runs left to right along the texture; ticks hang
 * from the bottom edge (v = 0). Returns a CanvasTexture.
 */
export function scaleTexture({
  lengthMm = 1000, pxPerMm = 4, height = 120, bg = '#efd9a6', fg = '#1a1a1a',
  label = (mm) => String(mm / 10), labelEvery = 10, startMm = 0, edge = 'bottom',
} = {}) {
  const W = Math.round(lengthMm * pxPerMm);
  const H = height;
  return canvasTexture(W, H, (ctx) => {
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = fg; ctx.strokeStyle = fg;
    ctx.textAlign = 'center'; ctx.textBaseline = edge === 'bottom' ? 'bottom' : 'top';
    ctx.font = `bold ${Math.round(H * 0.28)}px Arial, sans-serif`;
    for (let mm = 0; mm <= lengthMm; mm++) {
      const x = Math.min(W - 1, Math.max(1, mm * pxPerMm));
      const big = (mm + startMm) % 10 === 0, mid = (mm + startMm) % 5 === 0;
      const len = big ? H * 0.42 : mid ? H * 0.3 : H * 0.18;
      ctx.lineWidth = big ? 2.2 : 1.4;
      ctx.beginPath();
      if (edge === 'bottom') { ctx.moveTo(x, H); ctx.lineTo(x, H - len); }
      else { ctx.moveTo(x, 0); ctx.lineTo(x, len); }
      ctx.stroke();
      if ((mm + startMm) % labelEvery === 0) {
        const tx = Math.min(W - 24, Math.max(24, x));
        if (edge === 'bottom') ctx.fillText(label(mm + startMm), tx, H - H * 0.46);
        else ctx.fillText(label(mm + startMm), tx, H * 0.46);
      }
    }
  });
}

/** Box with a different material on its +z face. */
export function faceBox(w, h, d, sideMat, frontMat) {
  return mesh(new THREE.BoxGeometry(w, h, d), [sideMat, sideMat, sideMat, sideMat, frontMat, sideMat]);
}

/** A connecting lead following a list of points, with 4 mm plugs on the ends. */
export function lead(points, color = 0xd23b3b, { r = 0.0025, plugs = true } = {}) {
  const pts = points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p)));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.35);
  const g = group(mesh(new THREE.TubeGeometry(curve, Math.max(24, pts.length * 14), r, 8, false), plastic(color, { roughness: 0.5 })));
  if (plugs) {
    for (const [p, t] of [[pts[0], 0], [pts[pts.length - 1], 1]]) {
      const dir = curve.getTangent(t).multiplyScalar(t === 0 ? -1 : 1);
      const prof = [[r, -0.005], [r * 1.35, -0.001], [r * 1.9, 0.002], [r * 1.9, 0.005], [r * 1.65, 0.0056], [r * 1.65, 0.0068], [r * 1.9, 0.0074], [r * 1.9, 0.0086], [r * 1.65, 0.0092], [r * 1.65, 0.0104], [r * 1.9, 0.011], [r * 1.9, 0.0205], [r * 1.6, 0.022], [0, 0.022]].map((q) => new THREE.Vector2(...q));
      const plug = group(mesh(new THREE.LatheGeometry(prof, 28), plastic(color, { roughness: 0.38 })), at(cyl(0.0016, 0.0018, 0.013, metal(0xd9b45a), 16), 0, 0.028, 0));
      plug.position.copy(p);
      plug.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      g.add(plug);
    }
  }
  return g;
}

/** 4 mm terminal socket (sticks up from a surface along +y): a collar, a ribbed body and a brass sleeve. */
export function terminal(color = 0xd23b3b) {
  const prof = [[0, 0], [0.0078, 0], [0.0078, 0.0016], [0.0069, 0.0024], [0.0069, 0.0052], [0.0063, 0.0058], [0.0069, 0.0064], [0.0069, 0.0092], [0.0063, 0.0098], [0.0066, 0.0104], [0.0062, 0.0146], [0.0054, 0.0162], [0.0029, 0.0162], [0.0027, 0.006]].map((p) => new THREE.Vector2(...p));
  const body = mesh(new THREE.LatheGeometry(prof, 40), plastic(color, { roughness: 0.34, side: THREE.DoubleSide }));
  const sleeve = mesh(new THREE.CylinderGeometry(0.0029, 0.0029, 0.011, 24, 1, true), metal(0xd9b45a, { side: THREE.DoubleSide })); sleeve.position.y = 0.0108;
  return group(body, sleeve, at(cyl(0.0027, 0.0027, 0.0004, std(0x050505), 20), 0, 0.0062, 0));
}

/** Knob (axis along +z). */
export function knob(r = 0.012, color = 0x2a2d33) {
  const k = group(
    at(rodZ(r, 0.012, plastic(color), 28), 0, 0, 0.006),
    at(box(0.002, r * 1.3, 0.002, std(0xffffff)), 0, r * 0.35, 0.0125),
  );
  return k;
}
