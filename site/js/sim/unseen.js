// "Invisible": current moving round the leads, the forces on things, where the energy is, and magnetic fields.
// It only looks at the experiment. Nothing here changes how it behaves.
import * as THREE from 'three';
import { hangingMass, forceOnYoke } from './behaviours.js';
import { MU } from './behaviours2.js';
import { poles, lineFrom } from './magnets.js';
import { Motes } from './motes.js';

const G = 9.81, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), MOST = 900, GAP = 0.026;
const RED = 0xe2382d, BLUE = 0x2f7fe0, GREEN = 0x1f9d57, ORANGE = 0xf08a1c, PURPLE = 0x8b46d6;
const newtons = (F) => `${F >= 10 ? F.toFixed(1) : F >= 0.1 ? F.toFixed(2) : F.toFixed(3)} N`.replace(/^0\.00\d N$/, `${(F * 1000).toFixed(2)} mN`);

/** The current in every lead, from its first end to its second. Leads side by side share it equally. */
export function leadCurrents(w) {
  const out = new Map(), into = new Map(), add = (k, i) => into.set(k, (into.get(k) || 0) + i), nets = new Map();
  for (const it of w.items.values()) for (const { I, el } of Object.values(it.elec || {})) {
    const e = el?.ends; if (!e || !Number.isFinite(I)) continue;
    if (el.type === 'V') { add(`${it.uid}:${e.p}`, I); add(`${it.uid}:${e.n}`, -I); } else { add(`${it.uid}:${e.a}`, -I); add(`${it.uid}:${e.b}`, I); }
  }
  for (const l of w.leads) { if (l.kind !== 'elec') continue; const n = w.net(w.get(l.a.uid), l.a.id); (nets.get(n) || nets.set(n, []).get(n)).push(l); }
  for (const list of nets.values()) {
    const ends = [...new Set(list.flatMap((l) => [`${l.a.uid}:${l.a.id}`, `${l.b.uid}:${l.b.id}`]))], n = ends.length, at = new Map(ends.map((k, i) => [k, i]));
    const M = ends.map((k) => { const r = new Float64Array(n + 1); r[n] = into.get(k) || 0; return r; });
    for (const l of list) { const a = at.get(`${l.a.uid}:${l.a.id}`), b = at.get(`${l.b.uid}:${l.b.id}`); M[a][a] += 1; M[b][b] += 1; M[a][b] -= 1; M[b][a] -= 1; }
    M[0].fill(0); M[0][0] = 1; // one end is the reference
    for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r; [M[c], M[p]] = [M[p], M[c]]; if (Math.abs(M[c][c]) < 1e-12) continue; for (let r = 0; r < n; r++) { if (r === c) continue; const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k]; } }
    const v = (k) => { const i = at.get(k); return M[i][i] ? M[i][n] / M[i][i] : 0; };
    for (const l of list) out.set(l, v(`${l.a.uid}:${l.a.id}`) - v(`${l.b.uid}:${l.b.id}`));
  }
  return out;
}

/** The forces on things that hang, swing, roll or fall: [{ at, F: vector in newtons, name, colour }], and the energy stores of whatever is moving. */
export function mechanics(w) {
  const forces = [], energy = [], put = (at, F, name, colour) => { if (F.length() > 0.002) forces.push({ at, F, name, colour }); }, tiny = (at, F, name, colour) => { if (F.length() > 2e-6) forces.push({ at, F, name, colour, small: true }); };
  for (const it of w.items.values()) {
    const s = it.state;
    if ((it.type === 'spring' || it.type === 'newtonMeter') && it.parent) {
      const h = w.occupant(it, 'hook'), m = hangingMass(w, it, 'hook'); if (!h || !m) continue;
      const at = h.obj.getWorldPosition(V()).add(V(0, -0.1, 0)), spring = it.type === 'spring'; let T = m * G;
      if (spring) {
        let xq = T / s.k; if (xq > 0.2) xq += 0.6 * (xq - 0.2) ** 2; const A = Math.hypot(s.x - xq, s.v / Math.sqrt(s.k / m)); T = Math.max(0, T + s.k * (s.x - xq));
        if (A > 0.0015) { const ke = 0.5 * m * s.v * s.v, el = 0.5 * s.k * s.x * s.x; energy.push({ it, what: 'Mass on the spring', stores: [['Kinetic', ke, ORANGE], ['Elastic', el, PURPLE], ['Gravitational', m * G * (xq + A - s.x), BLUE]] }); }
      }
      put(at, V(0, -m * G, 0), 'Weight', RED); put(at.clone(), V(0, T, 0), spring ? 'Pull of the spring' : 'Pull of the meter', GREEN);
    }
    if (it.type === 'pendulum' && it.parent) {
      const m = 0.07, l = s.L + 0.0125, p = it.obj.localToWorld(V(l * Math.sin(s.th), -l * Math.cos(s.th), 0)), top = it.obj.getWorldPosition(V());
      put(p, V(0, -m * G, 0), 'Weight', RED); put(p.clone(), top.sub(p).normalize().multiplyScalar(m * (G * Math.cos(s.th) + l * s.om * s.om)), 'Tension', GREEN);
      const ke = 0.5 * m * (s.L * s.om) ** 2, pe = m * G * s.L * (1 - Math.cos(s.th)); if (ke + pe > 2e-5) energy.push({ it, what: 'Pendulum bob', stores: [['Kinetic', ke, ORANGE], ['Gravitational', pe, BLUE]] });
    }
    if (it.type === 'electromagnet' && it.parent && s.ball !== 'landed') {
      const m = 0.028, p = it.obj.userData.ball.getWorldPosition(V()); put(p, V(0, -m * G, 0), 'Weight', RED); if (s.ball === 'held') put(p.clone(), V(0, m * G, 0), 'Pull of the magnet', GREEN);
      else { const drop = Math.max(0.01, p.y - w.Y - 0.0095 - ((it.rt.floor ?? w.Y) - w.Y) + 0), ke = m * G * s.drop; energy.push({ it, what: 'Falling ball', stores: [['Kinetic', ke, ORANGE], ['Gravitational', m * G * drop, BLUE]] }); }
    }
    if (it.type === 'trolley') {
      const on = it.parent && w.get(it.parent.uid), ramp = on?.type === 'ramp' ? on : null; if (on && !ramp) continue;
      const th = ramp ? (ramp.state.angle * Math.PI) / 180 : 0, M = 0.5 + 0.1 * s.load, q = it.obj.getWorldQuaternion(new THREE.Quaternion()), along = V(1, 0, 0).applyQuaternion(q), off = V(0, 1, 0).applyQuaternion(q), p = it.obj.getWorldPosition(V()).addScaledVector(off, 0.035);
      const lead = w.leads.find((l) => l.kind === 'mech' && (l.a.uid === it.uid || l.b.uid === it.uid)), pulley = lead && w.get(lead.a.uid === it.uid ? lead.b.uid : lead.a.uid), mh = pulley?.type === 'benchPulley' ? hangingMass(w, pulley, 'hook') : 0;
      const pull = M * G * Math.sin(th) + mh * G, rub = MU * M * G * Math.cos(th), a = s.moving ? (pull - (s.v > 0 || pull > rub ? rub : pull)) / (M + mh) : 0;
      put(p, V(0, -M * G, 0), 'Weight', RED); put(p.clone(), off.clone().multiplyScalar(M * G * Math.cos(th)), 'Normal contact force', BLUE);
      if (mh) put(p.clone().addScaledVector(along, 0.1), along.clone().multiplyScalar(mh * (G - a)), 'Tension', GREEN);
      const back = s.moving && (s.v > 0 || pull > rub) ? rub : pull; put(p.clone().addScaledVector(off, -0.03), along.clone().multiplyScalar(-back), s.moving ? 'Friction' : 'Holding it still', ORANGE);
      if (s.moving || s.v > 0) {
        const end = ramp ? ramp.obj.userData.length - 0.11 : s.s0 + 0.8, far = Math.max(0, Math.min(end, s.s0 + 0.8) - s.s), ke = 0.5 * (M + mh) * s.v * s.v, warm = rub * (s.s - s.s0);
        energy.push({ it, what: mh ? 'Trolley and hanging mass' : 'Trolley', stores: [['Kinetic', ke, ORANGE], ['Gravitational', pull * far, BLUE], ['Thermal', Math.max(0, warm), RED]] });
      }
    }
    if (it.type === 'viscosityTube' && s.dropping) { // as it speeds up, the drag grows until the three balance
      const rad = s.d / 2000, vol = (4 / 3) * Math.PI * rad ** 3, p = it.obj.localToWorld(V(0, s.y, 0)), far = 0.012; tiny(p, V(0, -7800 * vol * G, 0), 'Weight', RED); tiny(p.clone().add(V(-far, 0, 0)), V(0, 1260 * vol * G, 0), 'Upthrust', BLUE); tiny(p.clone().add(V(far, 0, 0)), V(0, 6 * Math.PI * 1.4 * rad * s.v, 0), 'Drag', ORANGE);
    }
    if (it.type === 'magnetYoke') {
      const F = forceOnYoke(w, it); if (Math.abs(F) > 1e-4) { const p = it.obj.localToWorld(V(0, it.obj.userData.gapY, 0)); forces.push({ at: p, F: V(0, -F, 0), name: 'Force on the wire', colour: GREEN, small: true }, { at: it.obj.localToWorld(V(0.05, 0.03, 0)), F: V(0, F, 0), name: 'Force on the magnets', colour: PURPLE, small: true }); }
    }
  }
  return { forces, energy };
}

function arrow() {
  const m = new THREE.MeshBasicMaterial({ toneMapped: false, depthTest: false, transparent: true, opacity: 0.95 }), g = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.0034, 0.0034, 1, 16).translate(0, 0.5, 0), m), head = new THREE.Mesh(new THREE.ConeGeometry(0.0098, 0.022, 20).translate(0, 0.011, 0), m);
  g.add(shaft, head); g.traverse((o) => { o.renderOrder = 20; }); g.userData = { m, set(len) { const l = Math.max(0.004, len - 0.022); shaft.scale.y = l; head.position.y = l; } }; return g;
}

export class Unseen {
  /** labels: where the names of forces go. key: the card that says what you are looking at. */
  constructor(world, lab, labels, key) {
    Object.assign(this, { w: world, lab, labels, key, on: false, phase: 0, lines: new Map(), arrows: [], tags: [], fields: new Map() });
    this.group = new THREE.Group(); this.group.visible = false; lab.scene.add(this.group);
    this.beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd21f, toneMapped: false }), MOST); this.beads.frustumCulled = false; this.beads.count = 0; this.group.add(this.beads);
    this.motes = new Motes(world, this.group);
    lab.tick((dt) => this.tick(dt), { workspace: false }); lab.afterDraw.add(() => this.place());
  }
  show(on) { this.on = on; this.group.visible = on; this.said = ''; if (!on) { this.clear(); this.key.hidden = true; } this.lab.invalidate(); }
  clear() { this.labels.replaceChildren(); this.tags = []; this.arrows.forEach((a) => { a.visible = false; }); this.motes.clear(); }

  /** Points along a lead, evenly spaced, worked out again only when it moves. */
  path(l) {
    const had = this.lines.get(l.id); if (had?.key === l.key) return had.p; const c = l.mesh?.children?.[0]?.geometry?.parameters?.path; if (!c) return null;
    const len = c.getLength(), p = c.getSpacedPoints(Math.max(2, Math.ceil(len / 0.006))); p.len = len; this.lines.set(l.id, { key: l.key, p }); return p;
  }
  tick(dt) {
    if (!this.on) return; const w = this.w, still = w.paused, M = new THREE.Matrix4(); if (!still) this.phase += dt;
    const I = (this.I = leadCurrents(w)), gen = w.all('signalGenerator').filter((g) => g.state.on && g.state.amp > 0), wave = new Set(gen.flatMap((g) => [w.net(g, '+'), w.net(g, '-')])); let n = 0, flows = false, ac = false;
    for (const l of w.leads) {
      if (l.kind !== 'elec') continue; const i = I.get(l) || 0, sways = wave.has(w.net(w.get(l.a.uid), l.a.id)); if (Math.abs(i) < 2e-6 && !sways) { l.run = 0; continue; } const p = this.path(l); if (!p) continue;
      if (sways) { ac = true; l.run = 0.008 * Math.sin(this.phase * 7); } else { flows = true; if (!still) l.run = ((l.run || 0) + Math.sign(i) * Math.min(0.34, Math.max(0.018, 0.3 * Math.sqrt(Math.abs(i)))) * dt) % GAP; }
      for (let d = (((l.run || 0) % GAP) + GAP) % GAP; d < p.len && n < MOST; d += GAP) { const f = (d / p.len) * (p.length - 1), k = Math.min(p.length - 2, Math.floor(f)), q = p[k].clone().lerp(p[k + 1], f - k); M.makeTranslation(q.x, q.y, q.z); this.beads.setMatrixAt(n++, M); }
    }
    this.beads.count = n; this.beads.instanceMatrix.needsUpdate = true; if (n && !still) this.lab.invalidate();
    const dots = this.motes.tick(dt, still); if (dots.moving || dots.gas + dots.rays + dots.sound + dots.heat !== this.shown) { this.shown = dots.gas + dots.rays + dots.sound + dots.heat; this.lab.invalidate(); }
    if (this.lines.size > 300) this.lines.clear();
    const { forces, energy } = mechanics(w), top = Math.max(0.0001, ...forces.filter((f) => !f.small).map((f) => f.F.length())), tiny = Math.max(0.0001, ...forces.filter((f) => f.small).map((f) => f.F.length()));
    forces.forEach((f, i) => {
      const a = (this.arrows[i] ||= (() => { const x = arrow(); this.group.add(x); return x; })()), F = f.F.length(), len = Math.max(0.03, (f.small ? 0.06 : 0.15) * (F / (f.small ? tiny : top)));
      a.visible = true; a.position.copy(f.at); a.quaternion.setFromUnitVectors(UP, f.F.clone().normalize()); a.userData.set(len); a.userData.m.color.setHex(f.colour); f.tip = f.at.clone().addScaledVector(f.F.clone().normalize(), len + 0.012);
    });
    for (let i = forces.length; i < this.arrows.length; i++) this.arrows[i].visible = false;
    const key = forces.map((f) => f.name).join(); if (key !== this.tagged) { this.tagged = key; this.labels.replaceChildren(...forces.map((f) => { const e = document.createElement('span'); e.style.setProperty('--c', `#${f.colour.toString(16).padStart(6, '0')}`); return e; })); this.lab.invalidate(); }
    this.forces = forces; const now = performance.now(); if (now - (this.wrote || 0) > 110) { this.wrote = now; forces.forEach((f, i) => { const t = `${f.name} ${newtons(f.F.length())}`, e = this.labels.children[i]; if (e && e.textContent !== t) { e.textContent = t; this.lab.invalidate(); } }); this.card(energy, { flows, ac, forces: forces.length, ...dots }); }
    this.field();
  }
  /** Magnetic field: straight across the gap between the magnets, and looping through a coil. */
  field() {
    const seen = new Set();
    for (const it of this.w.items.values()) {
      const yoke = it.type === 'magnetYoke', coil = it.type === 'fieldCoil' && Math.abs(it.rt.B0 || 0) > 0; if (!yoke && !coil) continue; seen.add(it.uid);
      const k = yoke ? it.state.pairs : 1; let f = this.fields.get(it.uid);
      if (!f || f.userData.k !== k) {
        f?.removeFromParent(); f = new THREE.Group(); f.userData.k = k; const pts = [], m = new THREE.LineBasicMaterial({ color: 0x9b4dff, toneMapped: false, depthTest: false, transparent: true, opacity: 0.9 }), tip = new THREE.MeshBasicMaterial({ color: 0x9b4dff, toneMapped: false, depthTest: false, transparent: true }), cone = (p, d) => { const c = new THREE.Mesh(new THREE.ConeGeometry(yoke ? 0.0016 : 0.0038, yoke ? 0.005 : 0.011, 10), tip); c.position.copy(p); c.quaternion.setFromUnitVectors(UP, d.normalize()); c.renderOrder = 19; f.add(c); };
        if (yoke) for (let i = 0; i < k; i++) for (const dx of [-0.005, 0.005]) for (const dy of [-0.008, 0, 0.008]) { const x = -0.03 + i * 0.02 + dx, y = 0.035 + dy; pts.push(V(x, y, -0.0125), V(x, y, 0.0125)); cone(V(x, y, 0.002), V(0, 0, 1)); }
        else for (let a = 0; a < 6; a++) for (const r of [0.018, 0.042]) { const u = V(0, Math.cos((a * Math.PI) / 3), Math.sin((a * Math.PI) / 3)), out = 0.05 + r * 2.6, P = (t) => V(0.12 * Math.sin(t) * (0.6 + r * 6), 0.1, 0).addScaledVector(u, r + (out * (1 - Math.cos(t))) / 2); for (let i = 0; i < 40; i++) pts.push(P((i * Math.PI) / 20), P(((i + 1) * Math.PI) / 20)); cone(P(0), V(1, 0, 0)); cone(P(Math.PI), V(-1, 0, 0)); }
        const L = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), m); L.renderOrder = 19; f.add(L); this.fields.set(it.uid, f); this.group.add(f);
      }
      f.position.copy(it.obj.getWorldPosition(V())); it.obj.getWorldQuaternion(f.quaternion);
      if (coil && !this.w.paused) { const s = Math.sin(this.phase * 4); f.traverse((o) => { if (o.material) o.material.opacity = 0.15 + 0.8 * Math.abs(s); if (o.isMesh) o.scale.y = s < 0 ? -1 : 1; }); this.lab.invalidate(); } // slowed right down
    }
    if (this.w.all('barMagnet').length) { seen.add('bars'); this.bars(); }
    for (const [uid, f] of this.fields) if (!seen.has(uid)) { f.removeFromParent(); f.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.fields.delete(uid); this.lab.invalidate(); }
  }
  /** Lines from the north poles of the bar magnets, drawn through the field of all of them together. */
  bars() {
    const list = poles(this.w), key = list.map((p) => `${p.x.toFixed(3)},${p.z.toFixed(3)}`).join(' '); let f = this.fields.get('bars'); if (f?.userData.k === key) return;
    if (f) { f.removeFromParent(); f.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); }); }
    f = new THREE.Group(); f.userData.k = key; const pts = [], y = this.w.Y + 0.006, tip = new THREE.MeshBasicMaterial({ color: 0x9b4dff, toneMapped: false }), cones = [], N = list.length > 6 ? 10 : 16;
    const draw = (l) => { for (let i = 1; i < l.length; i++) pts.push(V(l[i - 1][0], y, l[i - 1][1]), V(l[i][0], y, l[i][1])); const m = Math.floor(l.length / 2); if (l.length > 14) cones.push([l[m], l[m + 1]]); }, fed = new Set();
    for (const p of list.filter((q) => q.q > 0)) for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 2 * Math.PI, l = lineFrom(list, p.x + Math.cos(a) * 0.008, p.z + Math.sin(a) * 0.008); draw(l); const e = l.at(-1); list.forEach((q, n) => { if (q.q < 0 && Math.hypot(e[0] - q.x, e[1] - q.z) < 0.012) fed.add(`${n}:${Math.round((Math.atan2(l.at(-2)[1] - q.z, l.at(-2)[0] - q.x) / (2 * Math.PI)) * N)}`); }); }
    list.forEach((q, n) => { if (q.q > 0) return; for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 2 * Math.PI, k = Math.round((Math.atan2(Math.sin(a), Math.cos(a)) / (2 * Math.PI)) * N); if ([k - 1, k, k + 1].some((v) => fed.has(`${n}:${v}`))) continue; draw(lineFrom(list, q.x + Math.cos(a) * 0.008, q.z + Math.sin(a) * 0.008, { way: -1 }).reverse()); } }); // the ones that come in from far away
    const L = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x9b4dff, toneMapped: false, transparent: true, opacity: 0.9 })); f.add(L);
    for (const [[x, z], [u, v]] of cones) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.0028, 0.009, 10), tip); c.position.set(x, y, z); c.quaternion.setFromUnitVectors(UP, V(u - x, 0, v - z).normalize()); f.add(c); }
    this.fields.set('bars', f); this.group.add(f); this.lab.invalidate();
  }
  /** What is on show, and bars for the energy stores. The bars add up to the energy there is. */
  card(energy, { flows, ac, forces, gas, rays, sound, heat }) {
    const e = energy[0], total = e ? e.stores.reduce((t, s) => t + Math.max(0, s[1]), 0) : 0, has = (t) => [...this.w.items.values()].some((i) => i.type === t), field = has('magnetYoke') || has('barMagnet') || [...this.fields.keys()].length > 0;
    const lines = [flows && '<li><i class="dot"></i>Current, from + to −. Faster dots mean more.</li>', ac && '<li><i class="dot"></i>Alternating current, slowed right down.</li>', forces && '<li><i class="arr"></i>Forces. Longer arrows are bigger.</li>', field && '<li><i class="fld"></i>Magnetic field lines.</li>', gas && '<li><i class="dot" style="background:#35d6ff"></i>Gas particles. Always the same number, and faster when hotter (more than in real life, so you can see it).</li>', rays && '<li><i class="dot" style="background:#ff4fd8"></i>Gamma rays. Lead stops some of them.</li>', sound && '<li><i class="dot" style="background:#5fe08a"></i>Air carrying the sound, slowed down. The spacing between squashed parts is the real wavelength.</li>', heat && '<li><i class="dot" style="background:#ff6a2b"></i>Infrared. More comes from dull, dark faces.</li>'].filter(Boolean).join('');
    const shape = `${lines}|${e ? e.what + e.stores.map((s) => s[0]) : ''}`;
    if (shape !== this.said) { this.said = shape; this.key.hidden = false; this.key.innerHTML = lines || e ? `<ul>${lines}</ul>${e ? `<h3>${e.what}: energy stores</h3>${e.stores.map(([n, , c]) => `<p><span>${n}</span><b><i style="--c:#${c.toString(16).padStart(6, '0')}"></i></b></p>`).join('')}` : ''}` : '<p class="nil">Nothing to show yet. Try a circuit, a mass on a spring, a gas, a loudspeaker or a gamma source.</p>'; }
    if (e && total > 0) this.key.querySelectorAll('p b i').forEach((b, i) => { b.style.transform = `scaleX(${(Math.max(0, e.stores[i][1]) / total).toFixed(3)})`; });
  }
  place() {
    if (!this.on || !this.forces) return; const kids = this.labels.children, used = [];
    this.forces.forEach((f, i) => { const e = kids[i]; if (!e) return; const p = this.lab.toScreen(f.tip); e.hidden = !p.visible; let y = p.y; for (const u of used) if (Math.abs(u.x - p.x) < 130 && Math.abs(u.y - y) < 26) y = u.y + (y >= u.y ? 27 : -27); used.push({ x: p.x, y }); e.style.transform = `translate(${p.x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%)`; });
  }
}
