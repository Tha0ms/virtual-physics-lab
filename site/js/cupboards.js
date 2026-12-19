// The apparatus cupboards: one for each kind of kit, along the wall by the door. Click the doors to open one,
// then click something on a shelf to pick it up. What's inside only exists while the doors are open.
import * as THREE from 'three';
import { box, at, canvasTexture, labelTexture } from './apparatus/kit.js';
import { APPARATUS, CATEGORIES, createApparatus } from './apparatus/catalogue.js';
import { BEHAVIOURS } from './sim/behaviours.js';
import { CUPBOARDS, woodTexture, lit } from './room.js';

const W = 0.86, D = CUPBOARDS.d, H = 2.04, FOOT = 0.1, HEAD = 0.2, ROWS = 5, T = 0.018;
const SHELF = (H - FOOT - HEAD) / ROWS;
/** How many things stand side by side on a shelf: four, or more in a cupboard that needs it. */
const across = (unit) => Math.max(4, Math.ceil(unit.items.length / ROWS));
const COLOURS = ['#2f6fde', '#c8352b', '#b7791f', '#1e8a5a', '#c2571a', '#6b46a8'];
// thin or very long things are hard to make out on a shelf, so they get a photo card as well
const CARD = new Set(['pendulum', 'youngModulusRig', 'benchPulley', 'resistanceWire', 'metreRule', 'ruler30', 'metalRod', 'planeMirror', 'fiducialMarker']);
const loader = new THREE.TextureLoader();
const invisible = new THREE.MeshBasicMaterial({ visible: false });

const upright = (t) => { t.rotation = Math.PI / 2; t.repeat.set(1, 0.6); return t; }; // grain running up the doors

export class Cupboards {
  constructor(lab) {
    this.lab = lab;
    this.group = new THREE.Group();
    this.group.name = 'cupboards';
    this.pickers = new THREE.Group();   // the only part that gets hit-tested
    this.group.add(this.pickers);
    this.group.position.set(CUPBOARDS.front + D, 0, CUPBOARDS.z);
    this.group.rotation.y = -Math.PI / 2; // doors face the bench
    const cats = CATEGORIES.filter((c) => c !== 'Safety');
    this.units = cats.map((cat, i) => this.build(cat, (i - (cats.length - 1) / 2) * W, COLOURS[i % COLOURS.length]));
    lab.scene.add(this.group);
    this.group.updateMatrixWorld(true);
    lab.tick((dt) => this.update(dt), { workspace: false });
  }

  build(cat, x, colour) {
    const wood = (this.wood ||= lit({ map: upright(woodTexture('#e2c69a', { seed: 29 })) })), inner = lit({ color: new THREE.Color(0xf4f1ea) }), dark = lit({ color: new THREE.Color(0x39434e) });
    const g = new THREE.Group(); g.position.x = x;
    const flat = (m) => { m.castShadow = m.receiveShadow = false; return m; };
    const mid = FOOT + (H - FOOT - HEAD) / 2, tall = H - FOOT - HEAD;
    g.add(
      flat(at(box(W, FOOT, D - 0.04, dark), 0, FOOT / 2, D / 2 - 0.02)),
      flat(at(box(T, tall, D, wood), -W / 2 + T / 2, mid, D / 2)), flat(at(box(T, tall, D, wood), W / 2 - T / 2, mid, D / 2)),
      flat(at(box(W, tall, 0.01, inner), 0, mid, 0.005)),
      flat(at(box(W, HEAD, D, wood), 0, H - HEAD / 2, D / 2)),
    );
    for (let r = 0; r < ROWS; r++) g.add(flat(at(box(W - 2 * T, T, D - 0.03, inner), 0, FOOT + r * SHELF + T / 2, D / 2 - 0.015)));
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.06, HEAD - 0.06), new THREE.MeshBasicMaterial({ map: labelTexture(cat, { w: 1024, h: 180, bg: colour, font: 'bold 84px "Atkinson Next", system-ui, sans-serif' }) }));
    sign.position.set(0, H - HEAD / 2, D + 0.002);
    g.add(sign);
    const doors = [-1, 1].map((side) => {
      const hinge = new THREE.Group(); hinge.position.set((side * W) / 2, mid, D + 0.001);
      hinge.add(flat(at(box(W / 2 - 0.007, tall - 0.01, 0.018, wood), (-side * W) / 4, 0, 0.009)));
      hinge.add(flat(at(box(0.012, 0.16, 0.022, dark), -side * (W / 2 - 0.045), 0, 0.028)));
      g.add(hinge);
      return { hinge, side };
    });
    this.group.add(g);
    const unit = { cat, x, g, doors, open: false, t: 0, items: APPARATUS.filter((a) => !a.hidden && (a.category === cat || (cat === CATEGORIES[0] && a.category === 'Safety'))) };
    const front = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.04), invisible);
    front.position.set(x, H / 2, D + 0.02);
    front.userData.stock = { unit };
    unit.front = front;
    this.pickers.add(front);
    return unit;
  }

  unitOf(id) { return this.units.find((u) => u.items.some((a) => a.id === id)); }

  /** Where to stand, and look, to see into a cupboard. */
  viewOf(unit) {
    const z = CUPBOARDS.z + unit.x;
    return { position: [CUPBOARDS.front - 1.72, 1.5, z], target: [CUPBOARDS.front + 0.2, 0.98, z], fitted: true };
  }

  toggle(unit, open = !unit.open) {
    for (const u of this.units) u.open = u === unit && open;
    if (unit.open) this.fill(unit);
    this.point(null);
    this.lab.invalidate();
  }

  closeAll() { for (const u of this.units) u.open = false; this.point(null); }

  /** Put the apparatus on the shelves. Big things are shown small enough to fit; they are full size in your hand. */
  fill(unit) {
    if (unit.shelves) return;
    const s = (unit.shelves = new THREE.Group());
    unit.cells = [];
    const names = Array.from({ length: ROWS }, () => []);
    const COLS = across(unit), CELL = (W - 2 * T) / COLS;
    unit.items.forEach((a, i) => {
      const row = ROWS - 1 - Math.floor(i / COLS), col = i % COLS; // fill from the top, where it is easiest to see
      const cx = -W / 2 + T + (col + 0.5) * CELL, y = FOOT + row * SHELF + T;
      const obj = createApparatus(a.id, a.modelOpts || {}), rest = BEHAVIOURS[a.id]?.rest || {};
      obj.rotation.set(rest.x || 0, 0, rest.z || 0, 'YXZ');
      const b = new THREE.Box3().setFromObject(obj), size = b.getSize(new THREE.Vector3());
      const k = Math.min(1, (CELL - 0.03) / size.x, (SHELF - 0.1) / size.y, (D - 0.1) / size.z), c = b.getCenter(new THREE.Vector3());
      const holder = new THREE.Group();
      obj.position.set(-c.x, -b.min.y, -c.z);
      holder.add(obj); holder.scale.setScalar(k); holder.position.set(cx, y, D * 0.56);
      holder.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = false; });
      s.add(holder);
      if (CARD.has(a.id)) {
        const tex = loader.load(`img/a/${a.id}.webp`, () => this.lab.invalidate());
        tex.colorSpace = THREE.SRGBColorSpace;
        const card = new THREE.Mesh(new THREE.PlaneGeometry(CELL - 0.035, (CELL - 0.035) * 0.75), new THREE.MeshBasicMaterial({ map: tex }));
        card.position.set(cx, y + 0.085, 0.06); card.rotation.x = -0.08;
        s.add(card);
      }
      names[row][col] = a.name;
      const cell = new THREE.Mesh(new THREE.BoxGeometry(CELL - 0.006, SHELF - T - 0.004, D - 0.05), invisible);
      cell.position.set(unit.x + cx, y + (SHELF - T) / 2, D / 2);
      cell.userData.stock = { unit, id: a.id };
      unit.cells.push(cell);
    });
    names.forEach((row, r) => {
      if (!row.length) return;
      const tex = canvasTexture(1024, 64, (ctx) => {
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 1024, 64);
        ctx.fillStyle = '#1b2733'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        row.forEach((n, i) => {
          const words = n.replace(/ \(.*\)/, '').split(' '), lines = [''];
          ctx.font = '600 25px "Atkinson Next", system-ui, sans-serif';
          for (const w of words) { const t = `${lines[lines.length - 1]} ${w}`.trim(); if (ctx.measureText(t).width > 960 / COLS && lines.length < 2) lines.push(w); else lines[lines.length - 1] = t; }
          lines.forEach((t, j) => ctx.fillText(t, (i + 0.5) * (1024 / COLS), lines.length === 1 ? 33 : 19 + j * 28, 984 / COLS));
        });
      });
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * T, 0.049), new THREE.MeshBasicMaterial({ map: tex }));
      strip.position.set(0, FOOT + r * SHELF - 0.008, D - 0.012);
      s.add(strip);
    });
    unit.g.add(s);
    this.group.updateMatrixWorld(true);
  }

  empty(unit) {
    unit.g.remove(unit.shelves);
    unit.shelves.traverse((o) => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } });
    unit.shelves = unit.cells = null;
  }

  /** Draw attention to one item (or nothing). */
  point(id) {
    this.pointed = id;
    if (this.ring) { this.ring.removeFromParent(); this.ring = null; }
    const unit = id && this.unitOf(id), cell = unit?.cells?.find((c) => c.userData.stock.id === id);
    if (cell) {
      const w = (W - 2 * T) / across(unit) - 0.01, h = SHELF - T - 0.012, t = 0.006, mat = new THREE.MeshBasicMaterial({ color: 0xf2c230 });
      this.ring = new THREE.Group();
      for (const [bw, bh, x, y] of [[w, t, 0, h / 2], [w, t, 0, -h / 2], [t, h, w / 2, 0], [t, h, -w / 2, 0]]) { const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.004), mat); m.position.set(x, y, 0); this.ring.add(m); }
      this.ring.position.copy(cell.position).setZ(D - 0.004);
      this.group.add(this.ring);
    }
    this.lab.invalidate();
  }

  update(dt) {
    for (const u of this.units) {
      const goal = u.open ? 1 : 0;
      if (u.t === goal) continue;
      u.t = goal > u.t ? Math.min(1, u.t + dt / 0.45) : Math.max(0, u.t - dt / 0.35);
      const k = u.t * u.t * (3 - 2 * u.t);
      for (const { hinge, side } of u.doors) hinge.rotation.y = side * k * 1.95;
      // open: you can reach the shelves; otherwise the doors are in the way
      if (u.open && u.t > 0.5 && !u.cells[0].parent) { this.pickers.remove(u.front); this.pickers.add(...u.cells); this.pickers.updateMatrixWorld(true); if (this.wanted) { this.point(this.wanted); this.wanted = null; } }
      if (!u.open && u.cells?.[0].parent) { this.pickers.remove(...u.cells); this.pickers.add(u.front); }
      if (u.t === 0 && u.shelves) this.empty(u);
      this.lab.invalidate();
    }
  }
}
