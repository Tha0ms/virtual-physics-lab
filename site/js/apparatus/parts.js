// Pieces that many models share: castings, rods, glassware, wood, coils and labels. It also joins a model's fixed
// pieces together, so that a detailed model costs the graphics card no more than a plain one.
import { THREE, std, metal, plastic, rubber, glass, mesh, box, cyl, rodZ, at, group, live, slab, canvasTexture, panel } from './kit.js';
export { live, slab };
import { SANS, ridgeGeo } from './panels.js';

export const PI = Math.PI;
export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

// --------------------------------------------------------------- joining
const loose = (o) => o.userData.live || o.userData.ctl || o.userData.picker || o.userData.noPick || o.userData.soft || o.userData.hull;
function kindOf(n) {
  const m = n.material, tint = !m.map && !m.transparent; // plain colours are painted onto the corners, so different colours can share one piece
  return [m.type, m.isGlass, tint ? '' : m.color?.getHex(), Math.round((m.roughness ?? 0) * 12), Math.round((m.metalness ?? 0) * 8), m.map?.uuid, m.roughnessMap?.uuid, m.transparent, m.opacity, m.side, m.depthWrite, m.toneMapped, m.emissive?.getHex(), n.castShadow, n.receiveShadow, n.renderOrder].join();
}
/** Join all the fixed pieces under `root` that are made of the same stuff. */
export function fuse(root) {
  root.updateWorldMatrix(true, true); const inv = root.matrixWorld.clone().invert(), bins = new Map(), later = [];
  const walk = (n) => { for (const c of n.children) { if (loose(c) || !c.visible) { later.push(c); continue; } if (c.isMesh && !c.isInstancedMesh && !Array.isArray(c.material) && !c.children.length) { const k = kindOf(c); (bins.get(k) || bins.set(k, []).get(k)).push(c); } else walk(c); } };
  walk(root);
  for (const list of bins.values()) {
    if (list.length < 2) continue;
    let nv = 0, ni = 0; for (const n of list) { nv += n.geometry.attributes.position.count; ni += n.geometry.index ? n.geometry.index.count : n.geometry.attributes.position.count; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), first = list[0].material, tint = !first.map && !first.transparent, col = tint ? new Float32Array(nv * 3) : null, idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), parts = [], p = v3(), nm = new THREE.Matrix3(); let a = 0, b = 0;
    for (const n of list) {
      const g = n.geometry, m = new THREE.Matrix4().multiplyMatrices(inv, n.matrixWorld), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, flip = m.determinant() < 0, from = a, c = n.material.color; nm.getNormalMatrix(m); parts.push({ geo: g, m });
      for (let i = 0; i < P.count; i++, a++) { p.fromBufferAttribute(P, i).applyMatrix4(m).toArray(pos, a * 3); if (N) p.fromBufferAttribute(N, i).applyMatrix3(nm).normalize().toArray(nor, a * 3); if (U) { uv[a * 2] = U.getX(i); uv[a * 2 + 1] = U.getY(i); } if (col) { col[a * 3] = c.r; col[a * 3 + 1] = c.g; col[a * 3 + 2] = c.b; } }
      const count = g.index ? g.index.count : P.count; for (let i = 0; i < count; i++) { const j = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i; idx[b++] = from + (g.index ? g.index.getX(j) : j); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.userData.parts = parts;
    const mat = first.clone(); if (col) { mat.color.setRGB(1, 1, 1); mat.vertexColors = true; } const one = new THREE.Mesh(geo, mat); one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; one.renderOrder = list[0].renderOrder;
    for (const n of list) n.parent.remove(n); root.add(one);
  }
  for (const c of later) if (!c.isMesh && !c.userData.hull) fuse(c);
  return root;
}

// ------------------------------------------------------------- materials
export const paint = (c = 0x2c4a6e, o = {}) => plastic(c, { roughness: 0.5, metalness: 0.3, ...o }); // sprayed metal
export const steel = (o = {}) => metal(0xcfd4da, { roughness: 0.28, ...o });
export const brass = (o = {}) => metal(0xe9c678, { roughness: 0.26, ...o });
export const copper = (o = {}) => metal(0xc9763c, { roughness: 0.32, ...o });
export const iron = (c = 0x4a5058) => metal(c, { roughness: 0.55, metalness: 0.7 });
export const clear = (o = {}) => glass(0xe9f5ff, { opacity: 0.16, roughness: 0.02, metalness: 0.25, ...o });
export const water = (c = 0x62b4f5, o = {}) => glass(c, { opacity: 0.4, roughness: 0.05, side: THREE.FrontSide, ...o });
/** A solid block of glass, w by h by d. Each ray of sight is bent by Snell's law on the way in, followed to the face it leaves by, and reflected there if it is past the critical angle. */
export function solidGlass(w, h, d, { tint = 0xbfe6da, n = 1.5 } = {}) {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { wide: { value: new THREE.Vector3(w / 2, h / 2, d / 2) }, tint: { value: new THREE.Color(tint) }, index: { value: n } },
    vertexShader: 'varying vec3 at; varying vec3 look; varying vec3 up; void main() { at = position; up = normal; look = position - (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec3 at; varying vec3 look; varying vec3 up; uniform vec3 wide; uniform vec3 tint; uniform float index;
      float bar(float x, float a, float b) { return smoothstep(a - 0.05, a + 0.05, x) * (1.0 - smoothstep(b - 0.05, b + 0.05, x)); }
      vec3 room(vec3 r) { vec3 c = mix(vec3(0.34, 0.40, 0.40), vec3(0.78, 0.76, 0.70), smoothstep(-0.12, 0.3, r.y)); c = mix(c, vec3(0.83, 0.86, 0.9), smoothstep(0.55, 0.8, r.y));
        c += vec3(1.5, 1.55, 1.6) * bar(-r.x, 0.72, 1.2) * bar(r.y, 0.06, 0.5) * step(0.12, abs(fract(r.z * 1.7) - 0.5)); c += vec3(1.5, 1.45, 1.3) * bar(r.y, 0.74, 0.9) * bar(abs(r.x), 0.2, 0.55); return c; }
      void main() { vec3 v = normalize(look), N = normalize(up), p = at, col = vec3(0.0), keep = vec3(1.0); float c0 = max(0.0, -dot(v, N)), F = 0.04 + 0.96 * pow(1.0 - c0, 5.0); vec3 r = refract(v, N, 1.0 / index); float seen = 0.0, path = 0.0;
        for (int i = 0; i < 4; i++) { vec3 s = sign(r + 1e-6), t3 = (s * wide - p) / (r + s * 1e-6); float t = min(t3.x, min(t3.y, t3.z)); p += r * t; path += t; vec3 m = vec3(0.0); if (t == t3.x) m.x = -s.x; else if (t == t3.y) m.y = -s.y; else m.z = -s.z;
          keep = exp(-path * (vec3(1.0) - tint) * 26.0); if (m.y > 0.5) { col = vec3(0.72, 0.78, 0.77); seen = 0.3; break; } vec3 q = refract(r, m, index); if (dot(q, q) > 0.0) { col = room(q); seen = 0.62; break; } r = reflect(r, m); col = vec3(0.62, 0.72, 0.69); seen = 0.75; }
        vec3 e = wide - abs(at); float a = min(max(e.x, e.y), min(max(e.y, e.z), max(e.x, e.z))), rim = 1.0 - smoothstep(0.0005, 0.0013, a);
        vec3 out_ = mix(col * keep, room(reflect(v, N)), F); out_ = mix(out_, vec3(0.55, 0.8, 0.73), rim * 0.55); gl_FragColor = vec4(out_, clamp(max(seen, rim * 0.8) + F, 0.0, 1.0));
      #include <colorspace_fragment>
      }` });
}
const planks = new Map();
/** Wood with the grain along x. */
export function wood(c = '#c99a5e', o = {}) {
  let t = planks.get(c); if (!t) {
    let s = 5; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    t = canvasTexture(1024, 160, (x) => { x.fillStyle = c; x.fillRect(0, 0, 1024, 160); for (let i = 0; i < 42; i++) { const y = r() * 160, a = r() * 5, f = 1 + Math.floor(r() * 3), q = r() * 6; x.strokeStyle = `rgba(80,42,10,${0.05 + r() * 0.16})`; x.lineWidth = 0.5 + r() * 2; x.beginPath(); for (let u = 0; u <= 1024; u += 16) x.lineTo(u, y + Math.sin((u / 1024) * PI * 2 * f + q) * a); x.stroke(); } for (let i = 0; i < 900; i++) { x.fillStyle = r() > 0.35 ? `rgba(70,36,8,${r() * 0.16})` : `rgba(255,238,205,${r() * 0.16})`; x.fillRect(r() * 1024, r() * 160, 8 + r() * 44, 0.6); } });
    t.wrapS = t.wrapT = THREE.RepeatWrapping; planks.set(c, t);
  }
  return std(0xffffff, { map: t, roughness: 0.62, ...o });
}

// ---------------------------------------------------------------- shapes
export const V2 = (p) => new THREE.Vector2(...p);
/** Repeat a point wherever the outline turns a sharp corner, so that a lid is lit as flat and its edge as an edge. */
export const edged = (pts) => pts.flatMap((p, i) => { const o = pts[i - 1], q = pts[i + 1]; if (!o || !q) return [p]; const u = Math.atan2(p[1] - o[1], p[0] - o[0]), v = Math.atan2(q[1] - p[1], q[0] - p[0]), t = Math.abs(((v - u + 3 * PI) % (2 * PI)) - PI); return t > 0.95 ? [p, p] : [p]; });
/** Something turned on a lathe, about the y axis. pts: [radius, height]. hollow: things can go inside it. */
export function turned(pts, mat, { seg = 56, hollow = false } = {}) { const line = edged(pts), g = new THREE.LatheGeometry(line.map(V2), seg), m = line.length - 1; if (line.length > pts.length) g.setIndex([...g.index.array].filter((_, i) => { const j = Math.floor(i / 6) % m; return line[j] !== line[j + 1]; })); // nothing to draw between two copies of a point
  if (!hollow) g.type = 'CylinderGeometry'; return mesh(g, mat); }
/** The same, lying along x or z. */
export const turnedX = (pts, mat, o) => { const m = turned(pts, mat, o); m.rotation.z = -PI / 2; return group(m); };
export const turnedZ = (pts, mat, o) => { const m = turned(pts, mat, o); m.rotation.x = PI / 2; return group(m); };
/** A bent rod or wire through some points. */
export function bent(pts, r, mat, { n = 12, seg = 12, closed = false, tight = 0.5 } = {}) { const c = new THREE.CatmullRomCurve3(pts.map((p) => (p.isVector3 ? p : v3(...p))), closed, 'catmullrom', tight); return mesh(new THREE.TubeGeometry(c, pts.length * n, r, seg, closed), mat); }
export const ring = (R, r, mat, arc = 2 * PI, seg = 40) => mesh(new THREE.TorusGeometry(R, r, 12, seg, arc), mat);
/** A ridged grip, along z from 0 to h. */
export const knurled = (r, h, mat, n = Math.round(16 + r * 1400)) => mesh(ridgeGeo(r, h, n), mat);
export const hole = (x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, 2 * PI, true); return p; };
export const spinX = (o, a = -PI / 2) => { o.rotation.x = a; return o; };
/** A dome-headed bolt pointing up. */
export const bolt = (r = 0.003, c = 0xc5cad0) => group(at(cyl(r * 1.5, r * 1.5, r * 0.25, metal(c), 24), 0, r * 0.125, 0), at(cyl(r, r, r * 0.8, metal(c), 6), 0, r * 0.6, 0));
/** A cast base with a bevelled edge, rubber feet, and a boss where a rod screws in. */
export function cast(w, d, { h = 0.012, c = 0x2c4a6e, rod = null, r = 0.005, x = 0, z = 0 } = {}) {
  const g = group(at(spinX(slab(w, d, h - 0.002, 0.008, paint(c), { bevel: 0.002 })), x, 0.002 + (h - 0.002) / 2, z)); for (const i of [-1, 1]) for (const j of [-1, 1]) g.add(at(cyl(0.0055, 0.005, 0.003, rubber(0x17191c), 20), x + i * (w / 2 - 0.011), 0.0015, z + j * (d / 2 - 0.011)));
  if (rod) g.add(at(turned([[0, 0], [r * 2.3, 0], [r * 2.3, 0.0015], [r * 1.6, 0.005], [r, 0.0055]], paint(c)), rod[0], h - 0.0004, rod[1] || 0)); return g;
}
/** A polished rod standing up from y0 to y1, with a rounded top. */
export const upright = (r, y0, y1, mat = steel()) => at(turned([[0, 0], [r, 0], [r, y1 - y0 - r * 0.5], [r * 0.75, y1 - y0 - r * 0.1], [0, y1 - y0]], mat, { seg: 32 }), 0, y0, 0);
/** A printed label. draw(ctx) works in millimetres from the middle, y upwards. */
export function label(w, h, colour, draw, { rough = 0.55, r = 0 } = {}) {
  const S = Math.min(24, 900 / Math.max(w, h) + 8), t = canvasTexture(w * S, h * S, (c) => { if (colour) { c.fillStyle = colour; c.beginPath(); c.roundRect(0, 0, w * S, h * S, r * S); c.fill(); } c.translate((w * S) / 2, (h * S) / 2); c.scale(S, S); c.textAlign = 'center'; c.textBaseline = 'middle'; draw(c); }, { k: 1 });
  const m = panel(w / 1000, h / 1000, t); m.material.roughness = rough; if (r || !colour) { m.material.transparent = true; m.material.depthWrite = false; } return m;
}
export const type = (c, t, x, y, size, { colour = '#fff', weight = 700, align = 'center', font = SANS } = {}) => { c.fillStyle = colour; c.textAlign = align; c.font = `${weight} ${size}px ${font}`; c.fillText(t, x, -y); };
export const stroke = (c, pts, w, colour, close) => { c.strokeStyle = colour; c.lineWidth = w; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, y], i) => c[i ? 'lineTo' : 'moveTo'](x, -y)); if (close) c.closePath(); c.stroke(); };
/** The yellow and black radiation warning sign. */
export const trefoil = (c, x, y, R, dark = '#17191d') => { c.fillStyle = dark; for (let i = 0; i < 3; i++) { const a = -PI / 2 + PI / 3 + (i * 2 * PI) / 3; c.beginPath(); c.arc(x, -y, R, a, a + PI / 3); c.arc(x, -y, R * 0.3, a + PI / 3, a, true); c.fill(); } c.beginPath(); c.arc(x, -y, R * 0.19, 0, 7); c.fill(); };
/** A scale printed on something. Runs upwards (or along x). from..to in units; px(v) gives millimetres from the middle. */
export function ruled(c, { from, to, minor, mid, major, at: px, edge, dir = 1, lens = [2, 3, 4.5], w = 0.16, size = 3, text = String, colour = '#17191d', across = false, gap = 1 }) {
  const n = Math.round((to - from) / minor), is = (v, s) => s && Math.abs(v / s - Math.round(v / s)) < 1e-6; c.fillStyle = colour;
  for (let i = 0; i <= n; i++) { const v = from + i * minor, big = is(v, major), L = big ? lens[2] : is(v, mid) ? lens[1] : lens[0], p = px(v), t = big ? w * 1.5 : w; if (across) c.fillRect(p - t / 2, dir > 0 ? -edge - L : -edge, t, L); else c.fillRect(dir > 0 ? edge : edge - L, -p - t / 2, L, t); if (big) { const s = text(+v.toFixed(6)); if (s !== '') type(c, s, across ? p : edge + dir * (lens[2] + gap), across ? edge + dir * (lens[2] + gap + size * 0.45) : p, size, { colour, align: across ? 'center' : dir > 0 ? 'left' : 'right' }); } }
}
/** Glassware. pts: the outside, [radius, height], from the middle of the base up to the rim. t: how thick the glass is. */
export function glassware(pts, { t = 0.0016, rim = 0.0012, seg = 64, mat = clear() } = {}) {
  const [R, H] = pts.at(-1), inner = pts.slice(1).map(([r, y], i) => [Math.max(0, r - t), i === 0 ? y + t * 1.6 : y]), g = group(turned(pts, mat, { seg, hollow: true }), turned([[0, inner[0][1]], ...inner], mat.clone(), { seg, hollow: true })); // an outside and an inside, so you can see the thickness
  const lip = ring(R - t / 2, rim, clear({ opacity: 0.42 }), 2 * PI, seg); lip.rotation.x = PI / 2; lip.position.y = H; g.add(lip); return g;
}
/** Enamelled wire wound on something: a texture of fine turns. n: how many turns show. */
export function windings(n = 90, c = ['#8c4617', '#e39a52', '#a7571f']) { const t = canvasTexture(16, 1024, (x) => { const g = x.createLinearGradient(0, 0, 0, 1024 / n); g.addColorStop(0, c[0]); g.addColorStop(0.45, c[1]); g.addColorStop(1, c[2]); for (let i = 0; i < n; i++) { x.save(); x.translate(0, (i * 1024) / n); x.fillStyle = g; x.fillRect(0, 0, 16, 1024 / n + 1); x.fillStyle = 'rgba(30,10,0,.5)'; x.fillRect(0, 0, 16, 0.14 * 1024 / n); x.restore(); } }); return std(0xffffff, { map: t, metalness: 0.45, roughness: 0.34 }); }
/** Wood, plastic or metal with a printed long face: rulers and boards. */
export { THREE, SANS };
