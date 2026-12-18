// First-person movement. You stand on the floor and walk with WASD, the arrow keys or the on-screen stick.
// The benches are solid: keep going forward at a bench and you lean in over it, go back and you stand up again.
// Drag the background to look around; scroll or pinch to move towards whatever is under the pointer.
import * as THREE from 'three';
import { BENCH_Y, MAIN_BENCH, BACK_BENCH, CUPBOARDS, ROOM_BOUNDS as B } from './room.js';

export const EYE = 1.62;
const BODY = 0.24;          // how close your middle gets to a bench
const WALK = 1.5, RUN = 2.6, TURN = 1.7;
const clamp = THREE.MathUtils.clamp;
const SHELVES = { x: CUPBOARDS.front - CUPBOARDS.d / 2, z: CUPBOARDS.z, w: CUPBOARDS.d, d: CUPBOARDS.length };
const solid = [MAIN_BENCH, BACK_BENCH, SHELVES].map((b) => ({ x0: b.x - b.w / 2 - BODY, x1: b.x + b.w / 2 + BODY, z0: b.z - b.d / 2 - BODY, z1: b.z + b.d / 2 + BODY }));
solid[2].x1 = CUPBOARDS.front + 1; // room for the doors to open
const inside = (x, z) => solid.find((s) => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1);

const KEYS = { KeyW: 'f', KeyS: 'b', KeyA: 'l', KeyD: 'r', ArrowUp: 'f', ArrowDown: 'b', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };

export class Walk extends THREE.EventDispatcher {
  constructor(camera, el) {
    super();
    Object.assign(this, { camera, el });
    this.enabled = true;       // false while something is being dragged: no looking, but you can still walk
    this.active = true;        // false when the lab isn't on screen
    this.busy = () => false;   // set by the lab screen: true while a dialog is open
    this.target = new THREE.Vector3(0, BENCH_Y, 0);
    this.feet = new THREE.Vector2(0, 2.7);
    this.lean = new THREE.Vector3();
    this.yaw = 0; this.pitch = -0.2;
    this.vel = new THREE.Vector2();
    this.stick = { x: 0, y: 0 };
    this.held = new Set();
    this.dolly = 0; this.dollyDir = new THREE.Vector3(0, 0, -1);
    this.pointers = new Map();
    this.moved = false;        // did the last update move the camera?

    el.addEventListener('pointerdown', (e) => this.down(e));
    el.addEventListener('pointermove', (e) => this.drag(e));
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => this.pointers.delete(e.pointerId));
    el.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
    addEventListener('keydown', (e) => this.key(e, true));
    addEventListener('keyup', (e) => this.key(e, false));
    addEventListener('blur', () => this.held.clear());
  }

  // ---------------------------------------------------------------- input
  key(e, on) {
    const k = KEYS[e.code];
    if (!k) return;
    if (!on) { this.held.delete(k); return; }
    if (!this.active || this.busy() || e.ctrlKey || e.metaKey || e.altKey) return;
    const a = document.activeElement, tag = a?.tagName;
    if (tag === 'TEXTAREA' || tag === 'SELECT' || (tag === 'INPUT' && !['range', 'checkbox', 'radio'].includes(a.type))) return;
    if (e.code.startsWith('Arrow')) { if (a && a !== document.body && a !== this.el) return; e.preventDefault(); }
    if (k !== 'run') this.start();
    this.held.add(k);
  }

  down(e) {
    if (!this.enabled) return;
    this.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try { this.el.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    this.start();
  }

  drag(e) {
    const p = this.pointers.get(e.pointerId);
    if (!p || !this.enabled) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (this.pointers.size === 2) {
      const other = [...this.pointers].find(([id]) => id !== e.pointerId)[1];
      const was = Math.hypot(p.x - other.x, p.y - other.y), now = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      this.push((now - was) * 0.006, (e.clientX + other.x) / 2, (e.clientY + other.y) / 2);
    } else {
      // mouse: look where you drag, as in a first-person game. Touch: the room follows your finger, as with a photo
      const way = e.pointerType === 'touch' ? 1 : -1;
      const k = way * THREE.MathUtils.degToRad(this.camera.fov) / Math.max(200, this.camera.view?.fullHeight || this.el.clientHeight);
      this.yaw += dx * k;
      this.pitch = clamp(this.pitch + dy * k, -1.45, 1.1);
      this.anchor = null;
      this.turned = true;
    }
    p.x = e.clientX; p.y = e.clientY;
  }

  wheel(e) {
    e.preventDefault();
    if (this.busy()) return;
    this.start();
    const unit = e.deltaMode === 1 ? 16 : 1;
    this.push(clamp(-e.deltaY * unit, -160, 160) * 0.0022, e.clientX, e.clientY);
  }

  /** Move d metres towards the thing at (px, py) on the page (or away from it). */
  push(d, px, py) {
    const r = this.el.getBoundingClientRect();
    this.dollyDir.set(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1, 0.5).unproject(this.camera).sub(this.camera.position).normalize();
    this.dolly = clamp(this.dolly + d, -0.8, 0.8);
  }

  start() { this.anchor = null; this.dispatchEvent({ type: 'start' }); }

  // -------------------------------------------------------------- movement
  get look() { const c = Math.cos(this.pitch); return new THREE.Vector3(-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c); }

  /** Take over from wherever the camera has been put (after a "look closely", for example). */
  sync() {
    const p = this.camera.position, d = this.target.clone().sub(p);
    if (d.lengthSq() > 1e-8) { d.normalize(); this.yaw = Math.atan2(-d.x, -d.z); this.pitch = clamp(Math.asin(clamp(d.y, -1, 1)), -1.5, 1.2); }
    this.feet.set(p.x, p.z);
    const s = inside(p.x, p.z);
    if (s) {
      // stand at the nearest edge, preferring the front of the bench
      const out = [[p.x, s.z1, (s.z1 - p.z) * 0.6], [p.x, s.z0, p.z - s.z0], [s.x1, p.z, s.x1 - p.x], [s.x0, p.z, p.x - s.x0]].sort((a, b) => a[2] - b[2])[0];
      this.feet.set(out[0], out[1]);
    }
    this.keepIn();
    this.lean.set(p.x - this.feet.x, p.y - EYE, p.z - this.feet.y);
    this.dolly = 0; this.vel.set(0, 0); this.anchor = null;
    this.camera.lookAt(this.target);
  }

  keepIn() { const m = 0.5; this.feet.x = clamp(this.feet.x, B.minX + m, B.maxX - m); this.feet.y = clamp(this.feet.y, B.minZ + m, B.maxZ - m); }

  /** Step by (dx, dz), sliding along anything solid. Returns how far you got. */
  step(dx, dz) {
    const x = this.feet.x, z = this.feet.y;
    if (!inside(x + dx, z)) this.feet.x += dx;
    if (!inside(this.feet.x, z + dz)) this.feet.y += dz;
    this.keepIn();
    return Math.hypot(this.feet.x - x, this.feet.y - z);
  }

  /** Go d metres along dir: walk while there is floor, then lean. Backwards undoes the lean first. */
  advance(d, dir) {
    if (d < 0 && this.lean.length() > 0.01) {
      const len = this.lean.length();
      this.lean.multiplyScalar(Math.max(0, len + d * 1.2) / len);
      return;
    }
    const flat = new THREE.Vector2(dir.x, dir.z);
    const want = Math.abs(d) * Math.max(0.25, flat.length());
    flat.normalize().multiplyScalar(d);
    const reach = inside(this.feet.x + flat.x * 4, this.feet.y + flat.y * 4) || this.lean.length() > 0.02;
    const got = this.step(flat.x, flat.y);
    if (d > 0 && got < want * 0.5) {
      if (!reach) return; // it's a wall: nothing to lean over
      this.lean.addScaledVector(dir, d * 0.8);
      if (this.lean.length() > 1.5) this.lean.setLength(1.5);
    } else if (got > 0) this.lean.multiplyScalar(Math.exp(-got * 2.5)); // straighten up as you walk
  }

  update(dt) {
    const { held, stick, camera } = this;
    const before = camera.position.clone(), q = camera.quaternion.clone();
    const f = (held.has('f') ? 1 : 0) - (held.has('b') ? 1 : 0) - stick.y, s = (held.has('r') ? 1 : 0) - (held.has('l') ? 1 : 0) + stick.x;
    const turn = (held.has('tl') ? 1 : 0) - (held.has('tr') ? 1 : 0);
    const n = Math.max(1, Math.hypot(f, s)), speed = held.has('run') ? RUN : WALK, ease = 1 - Math.exp(-dt * 11);
    this.vel.x += ((s / n) * speed - this.vel.x) * ease;
    this.vel.y += ((f / n) * speed - this.vel.y) * ease;
    if (this.vel.lengthSq() < 1e-4) this.vel.set(0, 0);
    if (turn) { this.yaw += turn * TURN * dt; this.anchor = null; }

    if (this.vel.y) {
      // keep your eyes on the same spot on the bench as you walk up to it
      this.anchor ??= this.benchSpot();
      this.advance(this.vel.y * dt, this.look);
    }
    if (this.vel.x) this.step(Math.cos(this.yaw) * this.vel.x * dt, -Math.sin(this.yaw) * this.vel.x * dt);
    if (this.dolly) {
      const d = Math.abs(this.dolly) < 0.002 ? this.dolly : this.dolly * ease;
      this.dolly -= d;
      this.anchor ??= this.benchSpot();
      this.advance(d, this.dollyDir);
    }

    const p = camera.position.set(this.feet.x + this.lean.x, EYE + this.lean.y, this.feet.y + this.lean.z);
    p.x = clamp(p.x, B.minX, B.maxX); p.z = clamp(p.z, B.minZ, B.maxZ);
    if (p.x < CUPBOARDS.front + 0.55 && p.x > CUPBOARDS.front - CUPBOARDS.d && Math.abs(p.z - CUPBOARDS.z) < CUPBOARDS.length / 2) p.x = CUPBOARDS.front + 0.55; // don't put your head in the cupboard
    const low = solid.slice(0, 2).some((b) => p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1) ? BENCH_Y + 0.1 : 0.4;
    p.y = clamp(p.y, low, B.maxY);
    this.lean.set(p.x - this.feet.x, p.y - EYE, p.z - this.feet.y);

    if (this.anchor && (this.vel.y || this.dolly)) {
      const a = this.anchor, flat = Math.hypot(a.x - p.x, a.z - p.z);
      if (flat > 0.12) this.pitch += (clamp(Math.atan2(a.y - p.y, flat), -1.2, 0.3) - this.pitch) * ease;
    }
    camera.quaternion.setFromEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    const dist = clamp(this.target.distanceTo(p), 0.3, 3);
    this.target.copy(p).addScaledVector(this.look, dist);
    this.moved = p.distanceToSquared(before) > 1e-9 || Math.abs(q.dot(camera.quaternion)) < 1 - 1e-10;
    if (this.vel.x || this.vel.y || this.dolly) this.walked = true;
    return this.moved;
  }

  /** The point on the main bench in the middle of your view, if you are looking at it. */
  benchSpot() {
    const p = this.camera.position, d = this.look;
    if (d.y > -0.02) return null;
    const a = p.clone().addScaledVector(d, (BENCH_Y - p.y) / d.y);
    return Math.abs(a.x - MAIN_BENCH.x) < MAIN_BENCH.w / 2 + 0.3 && Math.abs(a.z - MAIN_BENCH.z) < MAIN_BENCH.d / 2 + 0.3 ? a : null;
  }
}
