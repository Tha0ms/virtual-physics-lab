// More of the invisible, drawn as moving dots: gas particles, gamma rays, the air carrying a sound, and infrared.
import * as THREE from 'three';

const MOST = 2200, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);
const AIR = new THREE.Color(0x35d6ff), RAY = new THREE.Color(0xff4fd8), SOUND = new THREE.Color(0x5fe08a), HEAT = new THREE.Color(0xff6a2b), FAINT = new THREE.Color(0x3f7f63);
const seeded = (a) => () => { a = (a * 16807) % 2147483647; return a / 2147483647; };

/** Where the gas is in each piece of apparatus. tube: radius, bottom, top. ball: centre and radius. big: drawn beside it, magnified. */
const GAS = {
  boylesApparatus: (it) => { const h = ((it.state.V ?? 40) / 50) * 0.4; return { x: 0.012, z: -0.005, r: 0.0048, y0: 0.47 - h, y1: 0.47, T: it.state.T, n: 64, size: 0.0015 }; },
  charlesApparatus: (it) => { const L = (0.06 * (it.state.gas + 273.15)) / 293.15; return { x: 0.15, z: 0, r: 0.016, y0: 0.02, y1: 0.02 + L * 1.9, T: it.state.gas + 273, n: 60, size: 0.0024, big: true }; },
  pressureLaw: (it) => ({ x: 0, z: 0, r: 0.034, y0: 0.03, y1: 0.09, ball: 0.06, T: it.state.gas + 273, n: 80, size: 0.0024 }),
};
const FACES = [[V(1, 0, 0), 0.97], [V(-1, 0, 0), 0.08], [V(0, 0, 1), 0.75], [V(0, 0, -1), 0.82]]; // as the infrared detector sees them
const STOPS = { lead: 0.058, aluminium: 0.016, paper: 0.0005 };

export class Motes {
  constructor(world, group) {
    this.w = world; this.group = group; this.gas = new Map(); this.rays = new Map(); this.sounds = new Map(); this.t = 0;
    this.mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), MOST); this.mesh.frustumCulled = false; this.mesh.count = 0; this.mesh.setColorAt(0, AIR); group.add(this.mesh);
    this.tubes = new Map();
  }
  clear() { for (const m of [this.gas, this.rays, this.sounds]) m.clear(); for (const t of this.tubes.values()) { t.removeFromParent(); t.geometry.dispose(); t.material.dispose(); } this.tubes.clear(); this.mesh.count = 0; }

  /** Draw everything for this moment. Returns what is on show: { gas, rays, sound, heat }, and whether it is moving. */
  tick(dt, still) {
    const w = this.w, M = new THREE.Matrix4(), seen = { gas: 0, rays: 0, sound: 0, heat: 0 }, here = new Set(); let n = 0; if (!still) this.t += dt; const step = still ? 0 : Math.min(dt, 0.05);
    const dot = (p, size, colour) => { if (n >= MOST) return; M.makeScale(size, size, size).setPosition(p); this.mesh.setMatrixAt(n, M); this.mesh.setColorAt(n++, colour); };
    for (const it of w.items.values()) {
      here.add(it.uid);
      if (GAS[it.type]) { seen.gas += 1; this.particles(it, GAS[it.type](it), step, dot); }
      if (it.type === 'gammaSource') { seen.rays += 1; this.gamma(it, step, dot); }
      if (it.type === 'loudspeaker' && it.rt.f && it.rt.amp) { seen.sound += 1; this.sound(it, dot); }
      if (it.type === 'leslieCube' && it.state.T > 25) { seen.heat += 1; this.infrared(it, dot); }
    }
    for (const m of [this.gas, this.rays, this.sounds]) for (const k of m.keys()) if (!here.has(k)) m.delete(k);
    for (const [k, t] of this.tubes) if (!here.has(k)) { t.removeFromParent(); t.geometry.dispose(); t.material.dispose(); this.tubes.delete(k); }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    return { ...seen, moving: n > 0 && !still };
  }

  /** The same number of particles however small the space gets. They bounce off the walls, and go faster when it's hotter. */
  particles(it, g, dt, dot) {
    let list = this.gas.get(it.uid); if (!list) { const r = seeded(it.uid * 77 + 5); list = Array.from({ length: g.n }, () => { const a = r() * 6.283, d = Math.sqrt(r()) * 0.9, u = V(r() - 0.5, r() - 0.5, r() - 0.5).normalize(); return { x: Math.cos(a) * d, z: Math.sin(a) * d, y: r(), u }; }); this.gas.set(it.uid, list); }
    const speed = 0.11 * Math.max(0.25, 1 + 2.4 * ((g.T - 293) / 100)), h = g.y1 - g.y0; // the change in speed is drawn bigger than it really is
    if (g.big) { let t = this.tubes.get(it.uid); if (!t) { t = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })); this.group.add(t); this.tubes.set(it.uid, t); } t.scale.set(g.r * 1.14, h, g.r * 1.14); t.position.copy(it.obj.localToWorld(V(g.x, g.y0 + h / 2, g.z))); }
    for (const q of list) {
      q.x += (q.u.x * speed * dt) / g.r; q.z += (q.u.z * speed * dt) / g.r; q.y += (q.u.y * speed * dt) / h;
      const bound = g.ball ? Math.sqrt(Math.max(0.05, 1 - ((g.y0 + q.y * h - g.ball) / g.r) ** 2)) : 1, d = Math.hypot(q.x, q.z);
      if (d > bound) { const nx = q.x / d, nz = q.z / d, k = q.u.x * nx + q.u.z * nz; if (k > 0) { q.u.x -= 2 * k * nx; q.u.z -= 2 * k * nz; } q.x = nx * bound; q.z = nz * bound; }
      if (q.y > 1) { q.y = 1; q.u.y = -Math.abs(q.u.y); } else if (q.y < 0) { q.y = 0; q.u.y = Math.abs(q.u.y); }
      dot(it.obj.localToWorld(V(g.x + q.x * g.r, g.y0 + q.y * h, g.z + q.z * g.r)), g.size, AIR);
    }
  }

  /** Gamma rays leave in every direction. Lead stops some of them, at the same rate as it does for the counter. */
  gamma(it, dt, dot) {
    let list = this.rays.get(it.uid); const r = Math.random, fresh = (q, d) => { const a = r() * 6.283, up = (r() - 0.35) * 0.9, c = Math.sqrt(1 - up * up); q.u = V(Math.cos(a) * c, up, Math.sin(a) * c); if (r() < 0.55) q.u = V(1, (r() - 0.5) * 0.3, (r() - 0.5) * 0.5).normalize().transformDirection(it.obj.matrixWorld); q.d = d; q.end = 0.5; q.from = null; return q; };
    if (!list) { list = Array.from({ length: 170 }, () => fresh({}, r() * 0.5)); this.rays.set(it.uid, list); }
    const O = it.obj.localToWorld(V(-0.016, 0.06, 0)), walls = this.w.all('absorber').filter((a) => !a.parent);
    for (const q of list) {
      if (!q.from || q.from.distanceToSquared(O) > 1e-6) { // where this one ends, if something stops it
        q.from = O.clone(); q.end = 0.5; for (const a of walls) { const inv = a.obj.matrixWorld.clone().invert(), o = O.clone().applyMatrix4(inv), u = q.u.clone().transformDirection(inv); if (Math.abs(u.x) < 1e-6) continue; const t = -o.x / u.x; if (t <= 0 || t > q.end) continue; const y = o.y + u.y * t, z = o.z + u.z * t; if (Math.abs(z) < 0.026 && y > 0.04 && y < 0.105 && r() > Math.exp(-(STOPS[a.state.mat] || 0) * a.state.mm)) q.end = t; }
      }
      q.d += 0.45 * dt; if (q.d >= q.end) { fresh(q, 0); continue; }
      const p = O.clone().addScaledVector(q.u, q.d); if (p.y > this.w.Y) dot(p, 0.0031, RAY);
    }
  }

  /** The air in front of a loudspeaker. Each bit only moves to and fro, but the squashed parts travel outwards. The wavelength is the real one. */
  sound(it, dot) {
    let list = this.sounds.get(it.uid); if (!list) { const r = seeded(it.uid * 31 + 9); list = []; for (let d = 0.04; d < 0.8; d += 0.0125) { const m = 6 + Math.round(d * 22); for (let i = 0; i < m; i++) list.push([d + (r() - 0.5) * 0.004, ((i + 0.5 + (r() - 0.5) * 0.5) / m - 0.5) * 1.1, (r() - 0.5) * 0.012]); } this.sounds.set(it.uid, list); }
    const lam = 343 / it.rt.f, k = (2 * Math.PI) / lam, A = Math.min(0.8 / k, 0.05) * Math.min(1, it.rt.amp / 4), ph = this.t * 3.2; // slowed right down
    const c = new THREE.Color();
    for (const [d, a, y] of list) { const x = d + A * Math.sin(k * d - ph), tight = 0.5 - 0.5 * Math.cos(k * d - ph); c.copy(FAINT).lerp(SOUND, tight); dot(it.obj.localToWorld(V(0.03 + x * Math.cos(a), 0.065 + y, x * Math.sin(a))), 0.0018 + 0.0016 * tight, c); } // brightest where it is squashed
  }

  /** Infrared leaving the four faces of a Leslie cube. More from the faces that are better at giving it out. */
  infrared(it, dot) {
    const hot = ((it.state.T + 273) ** 4 - 293 ** 4) / (358 ** 4 - 293 ** 4), y = it.obj.userData.centreY ?? 0.07, c = new THREE.Color();
    for (const [n, e] of FACES) {
      const rays = Math.max(e > 0.5 ? 2 : 1, Math.round(9 * e * hot)), side = V().crossVectors(UP, n);
      for (let i = 0; i < rays; i++) { const u = ((i * 0.618) % 1) - 0.5, v = ((i * 0.382 + 0.2) % 1) - 0.5; for (let j = 0; j < 16; j++) { const d = ((j / 16 + this.t * 0.55 + i * 0.13) % 1) * 0.15, p = n.clone().multiplyScalar(0.055 + d).addScaledVector(side, u * 0.075 + 0.004 * Math.sin(d * 260)); p.y = y + v * 0.07; c.copy(HEAT).multiplyScalar(1 - (d / 0.15) * 0.55); dot(it.obj.localToWorld(p), 0.0021, c); } }
    }
  }
}
