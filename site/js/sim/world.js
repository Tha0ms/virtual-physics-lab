// The sandbox world: apparatus on the bench, attachments, leads, nets, circuit and physics.
import * as THREE from 'three';
import { Lab } from '../lab.js';
import { createApparatus, byId } from '../apparatus/catalogue.js';
import { BEHAVIOURS } from './behaviours.js';
import './behaviours2.js';
import './behaviours3.js';
import './behaviours4.js';
import './magnets.js';
import { solveCircuit, elementCurrent } from './circuit.js';
import { MAIN_BENCH, patchTexture, roundTexture } from '../room.js';
import { render } from './render.js';
import { Solids, GAP } from './solid.js';

const UP = new THREE.Vector3(0, 1, 0);
const tmpBox = new THREE.Box3();
export const LEAD_COLOURS = { red: 0xd23b3b, black: 0x1b1b1b, blue: 0x2f6fde, yellow: 0xf2c230, green: 0x2e9d57 };
export const g = 9.81;

const v3 = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a));

export class World {
  constructor(lab) {
    this.lab = lab;
    this.Y = lab.Y;
    this.items = new Map();
    this.leads = [];
    this.nextId = 1;
    this.t = 0;
    this.timeScale = 1;
    this.paused = false;
    this.listeners = new Set();
    this.netsDirty = true;
    this.edges = { x0: MAIN_BENCH.x - MAIN_BENCH.w / 2, x1: MAIN_BENCH.x + MAIN_BENCH.w / 2, z0: MAIN_BENCH.z - MAIN_BENCH.d / 2, z1: MAIN_BENCH.z + MAIN_BENCH.d / 2 };
    this.bounds = { x0: this.edges.x0 + 0.06, x1: this.edges.x1 - 0.06, z0: this.edges.z0 + 0.06, z1: this.edges.z1 - 0.06 };
    this.solid = new Solids(this);
    this.fx = new THREE.Group();
    this.fx.name = 'fx';
    lab.scene.add(this.fx);
    this.leadGroup = new THREE.Group();
    lab.scene.add(this.leadGroup);
    lab.tick((dt) => this.step(dt), { workspace: false });
  }

  /** What a setting allows: its range, step and choices. */
  /** An item's settings. A mystery keeps one of them to itself. */
  controls(item) { const l = this.B(item).controls?.(item, this) || []; return item.state.secret ? l.filter((c) => c.key !== item.state.secret) : l; }
  setting(item, key) { return this.controls(item).find((c) => c.key === key); }
  /** Change a setting, from a knob, a switch or the card. */
  set(item, key, v) {
    const c = this.setting(item, key), B = this.B(item); if (!c) return false;
    if (c.type === 'range' || c.type === 'number') { v = Math.round((Math.min(c.max, Math.max(c.min, v)) - c.min) / c.step) * c.step + c.min; v = +v.toFixed(6); if (c.type === 'number' && c.min === 1 && v > 1) v = Math.round(v / c.step) * c.step; }
    if (item.state[key] === v) return false;
    item.state[key] = v; c.onChange?.(item, this); B.apply?.(item, this); this.changed('state'); return true;
  }
  /** Press one of an instrument's buttons. */
  press(item, n) {
    const b = this.controls(item).filter((c) => c.type === 'buttons').flatMap((c) => c.items)[n]; if (!b || b.disabled) return false;
    b.run(this); if (this.items.has(item.uid)) { this.B(item).apply?.(item, this); this.changed('state'); } return true;
  }

  B(item) { return BEHAVIOURS[item.type] || {}; }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  changed(kind = 'state', payload) { this.lab.invalidate(); for (const fn of this.listeners) fn(kind, payload); }
  warn(msg) { this.changed('warn', msg); }

  // ------------------------------------------------------------------ items
  spawn(type, { x, z, yaw = 0, state = {}, uid } = {}) {
    const def = byId[type];
    if (!def) throw new Error(`Unknown apparatus ${type}`);
    const obj = createApparatus(type, def.modelOpts || {});
    obj.rotation.order = 'YXZ';
    const item = { uid: uid ?? this.nextId++, type, def, obj, state: {}, parent: null, rt: {} };
    this.nextId = Math.max(this.nextId, item.uid + 1);
    const B = this.B(item);
    item.state = { ...(B.init ? B.init() : {}), ...structuredClone(state) };
    obj.userData.uid = item.uid;
    this._addPickers(item);
    this.items.set(item.uid, item);
    this.lab.workspace.add(obj);
    item.yaw = yaw;
    B.mount?.(item, this);
    B.apply?.(item, this);
    if (x === undefined) ({ x, z } = this.freeSpot(item));
    this.place(item, x, z);
    this.netsDirty = true;
    this.changed('items');
    return item;
  }

  _addPickers(item) {
    const B = this.B(item);
    item.terms = (B.terminals || []).map((t) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.011, 10, 8), new THREE.MeshBasicMaterial({ visible: false }));
      m.userData.picker = true;
      m.userData.terminal = { uid: item.uid, id: t.id };
      item.obj.add(m);
      return { ...t, mesh: m };
    });
    this.syncPickers(item);
    this._addHull(item);
  }

  /** Invisible box around an item so thin things (springs, wires) are easy to grab. */
  _addHull(item) {
    const obj = item.obj;
    const saved = obj.parent;
    if (saved) saved.remove(obj);
    const pos = obj.position.clone(), rot = obj.rotation.clone();
    obj.position.set(0, 0, 0); obj.rotation.set(0, 0, 0);
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3();
    for (const m of Lab.ownMeshes(obj)) {
      if (m.userData.picker || m.userData.hull) continue;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      box.union(tmpBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    }
    obj.position.copy(pos); obj.rotation.copy(rot);
    if (saved) saved.add(obj);
    if (box.isEmpty()) return;
    const size = box.getSize(new THREE.Vector3()).addScalar(0.02);
    const hull = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), new THREE.MeshBasicMaterial({ visible: false }));
    box.getCenter(hull.position);
    hull.userData.hull = true;
    hull.userData.picker = true;
    obj.add(hull);
  }

  syncPickers(item) {
    for (const t of item.terms) t.mesh.position.copy(this.termLocal(item, t.id));
  }

  termDef(item, id) { return item.terms.find((t) => t.id === id); }

  termLocal(item, id) {
    const t = this.termDef(item, id);
    return v3(typeof t.pos === 'function' ? t.pos(item) : t.pos);
  }

  termWorld(item, id) {
    item.obj.updateWorldMatrix(true, false);
    return item.obj.localToWorld(this.termLocal(item, id));
  }

  termDirWorld(item, id) {
    const t = this.termDef(item, id);
    const d = v3(t.dir || [0, 1, 0]);
    return d.transformDirection(item.obj.matrixWorld);
  }

  remove(item) {
    if (!item || !this.items.has(item.uid)) return;
    for (const c of this.children(item)) this.detach(c);
    const above = this.riders(item, false);
    if (item.parent) this.detach(item, { drop: false });
    this.leads.filter((l) => l.a.uid === item.uid || l.b.uid === item.uid).forEach((l) => this.removeLead(l, false));
    this.B(item).unmount?.(item, this);
    item.obj.parent?.remove(item.obj);
    disposeTree(item.obj); this._unshade(item);
    this.items.delete(item.uid);
    this.drop(above);
    this.netsDirty = true;
    this.changed('items');
  }

  /** Bring back something that was put away, just as it was in `was` (from serialize), with its leads and whatever was on it. */
  restore(was, uid) {
    const d = was.items.find((x) => x.uid === uid); if (!d || this.items.has(uid)) return null;
    const it = this.spawn(d.type, { x: d.x, z: d.z, yaw: d.yaw, state: d.state, uid });
    const on = d.parent && this.items.get(d.parent.uid); if (on) this.attach(it, on, d.parent.socket);
    for (const c of was.items) { const k = c.parent?.uid === uid && this.items.get(c.uid); if (k && !k.parent) this.attach(k, it, c.parent.socket); }
    for (const l of was.leads) if (l.a.uid === uid || l.b.uid === uid) this.addLead(l.a, l.b, l.color);
    this.changed('items'); return it;
  }

  /** What a meter is connected straight across, if anything. */
  bridged(meter) {
    const nets = (it) => it.terms.filter((t) => (t.kind || 'elec') === 'elec').slice(0, 2).map((t) => this.net(it, t.id)), [a, b] = nets(meter); if (a < 0 || b < 0 || a === b) return null;
    const hit = [...this.items.values()].filter((it) => it !== meter && it.terms.length > 1 && !/meter$/i.test(it.type) && !['ammeter', 'voltmeter'].includes(this.B(it).as?.(it))).filter((it) => { const [c, d] = nets(it); return (a === c && b === d) || (a === d && b === c); });
    return hit.find((it) => it.type === 'powerSupply' || it.type === 'cellHolder') || hit[0] || null;
  }

  clear() {
    for (const it of [...this.items.values()]) { this.B(it).unmount?.(it, this); it.obj.parent?.remove(it.obj); disposeTree(it.obj); }
    this.items.clear();
    for (const l of this.leads) if (l.mesh) { this.leadGroup.remove(l.mesh); disposeTree(l.mesh); } // a lead added a moment ago has nothing drawn yet
    this.leads = [];
    this.fx.clear();
    this.netsDirty = true;
    this.changed('items');
  }

  /** Everything of one type, and anything being used as one: all('ammeter') includes a multimeter that is set to amps. */
  all(type) { return [...this.items.values()].filter((i) => !type || i.type === type || this.B(i).as?.(i) === type); }
  /** The first of a type. If there are several meters, the one that has been wired in. */
  find(type) { const l = this.all(type); return (l.length > 1 && l[0].terms.length && l.find((i) => i.terms.filter((t) => this.leadsAt(i, t.id).length).length > 1)) || l[0] || null; }
  get(uid) { return this.items.get(uid); }
  children(item) { return this.all().filter((c) => c.parent?.uid === item.uid); }

  // --------------------------------------------------------------- placement
  ownBox(item) {
    item.obj.updateWorldMatrix(true, true);
    const box = new THREE.Box3();
    for (const m of Lab.ownMeshes(item.obj)) {
      if (m.userData.picker || !m.visible) continue;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
      tmpBox.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
      box.union(tmpBox);
    }
    return box;
  }

  applyRestPose(item) {
    const r = this.B(item).rest || {};
    item.obj.rotation.set(r.x || 0, item.yaw || 0, r.z || 0, 'YXZ');
  }

  /** Everything standing on an item. all: and everything standing on that. */
  riders(item, all = true) {
    const out = this.all().filter((o) => o.on === item.uid && !o.parent);
    return all ? out.flatMap((o) => [o, ...this.riders(o)]) : out;
  }
  /** What something is standing on was taken away, so let it fall to whatever is underneath. */
  drop(list) {
    for (const it of list) {
      if (!this.items.has(it.uid) || it.parent) continue;
      const was = it.obj.position.clone(); this.place(it, was.x, was.z, { nudge: true }); this.lab.glide?.(it.obj, was, 260);
    }
  }

  /**
   * Put an unattached item down at (x, z): on the bench, or on top of whatever is there. Anything standing on it comes too.
   * nudge: if it won't fit there, move it to the nearest place where it does.
   */
  place(item, x, z, { nudge = false } = {}) {
    const B = this.B(item);
    if (B.edge) return this.placeOnEdge(item, x, z);
    const top = this.riders(item), from = item.obj.position.clone(), turned = item.obj.rotation.y, rel = top.map((o) => [o, o.obj.position.clone().sub(from), (o.yaw || 0) - turned]);
    this.applyRestPose(item);
    x = THREE.MathUtils.clamp(x, this.bounds.x0, this.bounds.x1);
    z = THREE.MathUtils.clamp(z, this.bounds.z0, this.bounds.z1);
    item.obj.position.set(x, this.Y + 1, z);
    const p = this.solid.parts(item), others = this.solid.others(item, new Set(top));
    let r = nudge ? this.solid.settle(item, x, z, { p, others }) : { x, z, ...this.solid.rest(item, x, z, { p, others }) };
    if (!r.ok && !nudge) r = { x, z, y: this.Y, on: null }; // told exactly where to go
    item.on = r.on?.uid ?? null;
    item.obj.position.set(r.x, r.y - p.base + GAP, r.z); // a hair above, so flat things don't flicker
    const turn = (item.yaw || 0) - turned;
    for (const [o, d, yaw] of rel) { d.applyAxisAngle(UP, turn); o.yaw = (item.yaw || 0) + yaw; this.applyRestPose(o); o.obj.position.copy(item.obj.position).add(d); }
    this.changed('move');
  }

  placeOnEdge(item, x, z) {
    const e = this.edges, B = this.B(item);
    const cands = [
      { d: e.x1 - x, yaw: 0, px: e.x1, pz: z },
      { d: x - e.x0, yaw: Math.PI, px: e.x0, pz: z },
    ];
    if (!B.edgeXOnly) {
      cands.push({ d: e.z1 - z, yaw: -Math.PI / 2, px: x, pz: e.z1 });
      cands.push({ d: z - e.z0, yaw: Math.PI / 2, px: x, pz: e.z0 });
    }
    cands.sort((a, b) => a.d - b.d);
    const c = cands[0];
    item.yaw = c.yaw;
    item.obj.rotation.set(0, c.yaw, 0, 'YXZ');
    item.obj.position.set(
      THREE.MathUtils.clamp(c.px, e.x0, e.x1), this.Y,
      THREE.MathUtils.clamp(c.pz, e.z0 + 0.05, e.z1 - 0.05));
    this.changed('move');
  }

  freeSpot(item) {
    const target = this.lab.lookPoint();
    const cx = THREE.MathUtils.clamp(target.x, this.bounds.x0, this.bounds.x1);
    const cz = THREE.MathUtils.clamp(target.z + 0.15, this.bounds.z0, this.bounds.z1);
    this.applyRestPose(item);
    item.obj.position.set(0, this.Y, 0);
    const own = this.ownBox(item);
    const hw = (own.max.x - own.min.x) / 2 + 0.03, hd = (own.max.z - own.min.z) / 2 + 0.03;
    const others = this.all().filter((o) => o !== item && !o.parent).map((o) => this.ownBox(o));
    const tall = own.max.y - own.min.y;
    // would the nearer of two things hide the further one, seen from the front of the bench?
    const hides = (near, nearTall, far) => near.z0 > far.z0 && nearTall * 1.5 > near.z0 - far.z1
      && Math.min(near.x1, far.x1) - Math.max(near.x0, far.x0) > 0.3 * Math.min(near.x1 - near.x0, far.x1 - far.x0);
    const flat = (b) => ({ x0: b.min.x, x1: b.max.x, z0: b.min.z, z1: b.max.z });
    // first look for somewhere clear and in plain sight, then settle for somewhere clear
    for (const strict of [true, false]) for (let r = 0; r < 30; r++) {
      for (let k = 0; k < Math.max(1, r * 8); k++) {
        const a = (k / Math.max(1, r * 8)) * Math.PI * 2;
        const x = cx + Math.cos(a) * r * 0.09, z = cz + Math.sin(a) * r * 0.07;
        if (x - hw < this.bounds.x0 || x + hw > this.bounds.x1 || z - hd < this.bounds.z0 || z + hd > this.bounds.z1) continue;
        const clash = others.some((b) => x + hw > b.min.x && x - hw < b.max.x && z + hd > b.min.z && z - hd < b.max.z);
        if (clash) continue;
        const me = { x0: x - hw, x1: x + hw, z0: z - hd, z1: z + hd };
        if (strict && others.some((b) => hides(me, tall, flat(b)) || hides(flat(b), b.max.y - b.min.y, me))) continue;
        return { x, z };
      }
    }
    return { x: cx, z: cz };
  }

  rotate(item, delta) {
    if (item.parent) return;
    item.yaw = (item.yaw || 0) + delta;
    if (this.B(item).edge) return;
    const p = item.obj.position;
    this.place(item, p.x, p.z);
  }

  // -------------------------------------------------------------- attaching
  sockets(item) {
    const s = this.B(item).sockets;
    return s ? s(item, this) : [];
  }

  socketWorld(item, sock) {
    item.obj.updateWorldMatrix(true, false);
    return item.obj.localToWorld(v3(sock.pos));
  }

  plug(item) {
    const p = this.B(item).plug;
    return typeof p === 'function' ? p(item, this) : p || null;
  }

  occupant(parent, socketId) {
    return this.all().find((c) => c.parent?.uid === parent.uid && c.parent.socket === socketId);
  }

  /** Compatible free sockets for item, nearest first (by horizontal distance to point). */
  snapCandidates(item, point, maxDist = 0.09) {
    const plug = this.plug(item);
    if (!plug) return [];
    const out = [];
    for (const other of this.items.values()) {
      if (other === item || this.isDescendant(other, item)) continue;
      for (const s of this.sockets(other)) {
        if (!plug.types.includes(s.type)) continue;
        if (s.enabled === false) continue;
        if (!s.multi && this.occupant(other, s.id)) continue;
        const wp = this.socketWorld(other, s);
        const d = Math.hypot(wp.x - point.x, wp.z - point.z);
        if (d < maxDist) out.push({ parent: other, socket: s, d, wp });
      }
    }
    return out.sort((a, b) => a.d - b.d);
  }

  isDescendant(item, ancestor) {
    let p = item.parent && this.items.get(item.parent.uid);
    while (p) { if (p === ancestor) return true; p = p.parent && this.items.get(p.parent.uid); }
    return false;
  }

  attach(child, parent, socketId) {
    const sock = this.sockets(parent).find((s) => s.id === socketId);
    if (!sock) return false;
    const PB = this.B(parent);
    if (PB.accept) {
      const res = PB.accept(parent, child, sock, this);
      if (res === 'consumed' || res === false) { this.changed('attach'); return res === 'consumed'; }
    }
    if (child.parent) this.detach(child, { drop: false });
    const above = this.riders(child, false);
    child.parent = { uid: parent.uid, socket: socketId }; child.on = null;
    parent.obj.add(child.obj);
    this.updateAttached(child);
    this.B(child).onAttach?.(child, parent, this);
    PB.onChildAttach?.(parent, child, this);
    this.drop(above);
    this.netsDirty = true;
    this.changed('attach');
    return true;
  }

  updateAttached(child) {
    const parent = this.items.get(child.parent.uid);
    const sock = this.sockets(parent).find((s) => s.id === child.parent.socket);
    if (!sock) return;
    const plug = this.plug(child);
    const hb = this.B(child).hang;
    const h = (typeof hb === 'function' ? hb(child, this) : hb) || {};
    child.obj.rotation.set(h.x || 0, h.y || 0, h.z || 0, h.order || 'YXZ');
    const off = v3(plug?.offset || [0, 0, 0]).applyEuler(child.obj.rotation);
    child.obj.position.copy(v3(sock.pos)).sub(off);
  }

  detach(child, { drop = true } = {}) {
    if (!child.parent) return;
    const parent = this.items.get(child.parent.uid);
    this.lab.workspace.attach(child.obj);
    child.parent = null;
    this.B(child).onDetach?.(child, parent, this);
    if (parent) this.B(parent).onChildDetach?.(parent, child, this);
    child.yaw = parent ? parent.obj.rotation.y : child.yaw;
    if (drop) { const p = child.obj.position; this.place(child, p.x, p.z, { nudge: true }); }
    this.netsDirty = true;
    this.changed('attach');
  }

  // ------------------------------------------------------------------- leads
  addLead(a, b, color = 'red') {
    if (a.uid === b.uid && a.id === b.id) return null;
    const ia = this.items.get(a.uid), ib = this.items.get(b.uid);
    if (!ia || !ib) return null;
    const ka = this.termDef(ia, a.id)?.kind || 'elec', kb = this.termDef(ib, b.id)?.kind || 'elec';
    if (ka !== kb) return { error: ka === 'mech' || kb === 'mech' ? 'A string can only go from the vibration generator to a pulley.' : 'Those two sockets do not connect together.' };
    if (this.leads.some((l) => (same(l.a, a) && same(l.b, b)) || (same(l.a, b) && same(l.b, a)))) return null;
    if (ka === 'mech' && this.leads.some((l) => l.kind === 'mech' && (same(l.a, a) || same(l.b, a) || same(l.a, b) || same(l.b, b)))) return { error: 'That already has a string attached.' };
    const lead = { id: `L${this.nextId++}`, a: { ...a }, b: { ...b }, color: ka === 'mech' ? 'string' : color, kind: ka, mesh: null, key: '' };
    this.leads.push(lead);
    this.netsDirty = true;
    this.changed('leads');
    return lead;
  }

  removeLead(lead, notify = true) {
    this.leads = this.leads.filter((l) => l !== lead);
    if (lead.mesh) { this.leadGroup.remove(lead.mesh); disposeTree(lead.mesh); }
    this.netsDirty = true;
    if (notify) this.changed('leads');
  }

  leadsAt(item, termId) {
    return this.leads.filter((l) => (l.a.uid === item.uid && l.a.id === termId) || (l.b.uid === item.uid && l.b.id === termId));
  }

  _updateLeadMesh(lead) {
    const ia = this.items.get(lead.a.uid), ib = this.items.get(lead.b.uid);
    if (!ia || !ib) return;
    const pa = this.termWorld(ia, lead.a.id), pb = this.termWorld(ib, lead.b.id);
    if (lead.kind === 'mech') return this._updateString(lead, pa, pb, ia, ib);
    const key = `${pa.x.toFixed(4)},${pa.y.toFixed(4)},${pa.z.toFixed(4)}|${pb.x.toFixed(4)},${pb.y.toFixed(4)},${pb.z.toFixed(4)}|${lead.color}|${lead.selected ? 1 : 0}`;
    if (key === lead.key) return;
    lead.key = key;
    this.lab.invalidate();
    const da = this.termDirWorld(ia, lead.a.id), db = this.termDirWorld(ib, lead.b.id);
    const dist = pa.distanceTo(pb);
    const reach = Math.min(0.05, 0.02 + dist * 0.15);
    const a1 = pa.clone().addScaledVector(da, reach), b1 = pb.clone().addScaledVector(db, reach);
    const mid = a1.clone().lerp(b1, 0.5);
    mid.y = Math.max(this.Y + 0.004, Math.min(a1.y, b1.y) - Math.min(0.25, dist * 0.35));
    const q1 = a1.clone().lerp(mid, 0.5); q1.y = Math.max(this.Y + 0.004, (a1.y + mid.y) / 2 - dist * 0.04);
    const q2 = b1.clone().lerp(mid, 0.5); q2.y = Math.max(this.Y + 0.004, (b1.y + mid.y) / 2 - dist * 0.04);
    const curve = new THREE.CatmullRomCurve3([pa, a1, q1, mid, q2, b1, pb], false, 'centripetal');
    // the smooth curve can dip below its control points, so let the lead rest on the bench instead of passing through it
    const getPoint = curve.getPoint, rest = this.Y + 0.0026;
    curve.getPoint = function (t, target) { const p = getPoint.call(this, t, target); if (p.y < rest) p.y = rest; return p; };
    const col = LEAD_COLOURS[lead.color] ?? 0xd23b3b;
    if (!lead.mesh) {
      lead.mesh = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.5 });
      lead.mesh.add(new THREE.Mesh(new THREE.BufferGeometry(), mat));
      for (let i = 0; i < 2; i++) {
        const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.0048, 0.0048, 0.022, 14), mat);
        plug.castShadow = true;
        lead.mesh.add(plug);
      }
      // something wider to click on, and a yellow edge when it's selected, so the lead keeps its own colour
      const feel = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ visible: false })), halo = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xf2c230, side: THREE.BackSide }));
      feel.userData.wide = true; halo.userData.wide = true; halo.visible = false; lead.mesh.add(feel, halo);
      lead.mesh.traverse((o) => { o.userData.leadId = lead.id; });
      this.leadGroup.add(lead.mesh);
    }
    const [tube, p1, p2, feel, halo] = lead.mesh.children;
    tube.geometry.dispose();
    tube.geometry = new THREE.TubeGeometry(curve, 48, 0.0023, 7, false);
    tube.castShadow = true;
    tube.material.color.setHex(col);
    feel.geometry.dispose(); feel.geometry = new THREE.TubeGeometry(curve, 24, 0.009, 5, false);
    halo.visible = !!lead.selected; if (lead.selected) { halo.geometry.dispose(); halo.geometry = new THREE.TubeGeometry(curve, 48, 0.0046, 8, false); }
    for (const [plug, p, d] of [[p1, pa, da], [p2, pb, db]]) {
      plug.position.copy(p).addScaledVector(d, 0.011);
      plug.quaternion.setFromUnitVectors(UP, d);
    }
  }

  _updateString(lead, pa, pb, ia, ib) {
    if (!lead.mesh) {
      const geo = new THREE.BufferGeometry();
      const N = 120;
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 6 * 3), 3)); // a clear line along each edge of the blur, and a faint fill between them
      const tint = new Float32Array((N + 1) * 6 * 4); for (let i = 0; i < (N + 1) * 6; i++) tint.set([1, 1, 1, i % 6 === 2 || i % 6 === 3 ? 0.26 : 1], i * 4); geo.setAttribute('color', new THREE.BufferAttribute(tint, 4));
      const idx = [];
      for (let i = 0; i < N; i++) { for (const k of [0, 2, 4]) { const a = i * 6 + k; idx.push(a, a + 1, a + 6, a + 1, a + 7, a + 6); } }
      geo.setIndex(idx);
      const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x2b3a4d, vertexColors: true, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false }));
      m.userData.leadId = lead.id;
      m.frustumCulled = false;
      lead.mesh = m;
      lead.N = N;
      this.leadGroup.add(m);
    }
    const env = lead.envelope || (() => 0);
    const skey = `${pa.x.toFixed(4)},${pa.y.toFixed(4)},${pa.z.toFixed(4)}|${pb.x.toFixed(4)},${pb.z.toFixed(4)}|${env(0.25).toFixed(5)},${env(0.5).toFixed(5)}|${lead.selected ? 1 : 0}`;
    if (skey === lead.key) return;
    lead.key = skey;
    this.lab.invalidate();
    const pos = lead.mesh.geometry.attributes.position;
    const N = lead.N;
    for (let i = 0; i <= N; i++) {
      const f = i / N;
      const p = pa.clone().lerp(pb, f);
      const half = Math.max(0.0006, env(f)), edge = Math.max(0, half - 0.0009);
      [half, edge, edge, -edge, -edge, -half].forEach((y, k) => pos.setXYZ(i * 6 + k, p.x, p.y + y, p.z));
    }
    pos.needsUpdate = true;
    lead.mesh.geometry.computeBoundingSphere();
    lead.mesh.material.opacity = lead.selected ? 1 : 0.85;
    lead.mesh.material.color.setHex(lead.selected ? 0x9fc0ff : 0x2b3a4d);
  }

  // -------------------------------------------------------------------- nets
  _buildNets() {
    const parent = new Map();
    const find = (k) => { while (parent.get(k) !== k) { parent.set(k, parent.get(parent.get(k))); k = parent.get(k); } return k; };
    const add = (k) => { if (!parent.has(k)) parent.set(k, k); };
    for (const it of this.items.values()) for (const t of it.terms) if ((t.kind || 'elec') !== 'mech') add(`${it.uid}:${t.id}`);
    for (const l of this.leads) {
      if (l.kind === 'mech') continue;
      const a = `${l.a.uid}:${l.a.id}`, b = `${l.b.uid}:${l.b.id}`;
      add(a); add(b);
      const ra = find(a), rb = find(b);
      if (ra !== rb) parent.set(ra, rb);
    }
    const ids = new Map();
    this.netOfKey = new Map();
    for (const k of parent.keys()) {
      const r = find(k);
      if (!ids.has(r)) ids.set(r, ids.size);
      this.netOfKey.set(k, ids.get(r));
    }
    this.netCount = ids.size;
    this.netsDirty = false;
  }

  net(item, termId) {
    if (this.netsDirty) this._buildNets();
    return this.netOfKey.get(`${item.uid}:${termId}`) ?? -1;
  }

  /** Are these two terminals joined by leads (directly or through other leads)? */
  joined(a, ta, b, tb) { return this.net(a, ta) === this.net(b, tb); }

  /** Number of leads/terminals on the same net (excluding the given terminal). */
  netMembers(netId) {
    const out = [];
    for (const it of this.items.values()) for (const t of it.terms) if (this.net(it, t.id) === netId) out.push({ item: it, id: t.id });
    return out;
  }

  // ------------------------------------------------------------------ circuit
  _solve(dt) {
    if (this.netsDirty) this._buildNets();
    const elements = [];
    for (const it of this.items.values()) {
      const B = this.B(it);
      if (!B.circuit) continue;
      const els = B.circuit(it, this) || [];
      for (const e of els) {
        const map = (tid) => (tid === undefined ? undefined : this.net(it, tid));
        const el = { ...e, item: it, a: map(e.a), b: map(e.b), p: map(e.p), n: map(e.n), ends: e, _dt: dt };
        // carry nonlinear state between frames
        const key = `${it.uid}:${e.key || e.type}`;
        const prev = this._prevEls?.get(key);
        if (prev) { el._vd = prev._vd; el._R = prev._R; }
        el._key = key;
        elements.push(el);
      }
    }
    const res = solveCircuit(this.netCount || 0, elements, dt);
    this.nodeV = res.V;
    this._prevEls = new Map(elements.map((e) => [e._key, e]));
    // store results per item
    for (const it of this.items.values()) it.elec = {};
    for (const e of elements) {
      const I = res.ok ? elementCurrent(e, res.V) : 0;
      const va = (i) => (i >= 0 && res.V ? res.V[i] : 0);
      const V = e.type === 'V' ? va(e.p) - va(e.n) : va(e.a) - va(e.b);
      e.item.elec[e.key || 'main'] = { I: Number.isFinite(I) ? I : 0, V: Number.isFinite(V) ? V : 0, el: e };
    }
    for (const it of this.items.values()) this.B(it).afterSolve?.(it, this, dt);
  }

  /** Voltage between two terminals from the last solve. */
  volts(item, ta, tb) {
    const a = this.net(item, ta), b = this.net(item, tb);
    const V = this.nodeV;
    if (!V) return 0;
    return (a >= 0 ? V[a] || 0 : 0) - (b >= 0 ? V[b] || 0 : 0);
  }

  /** If item's two terminals are driven by a switched-on signal generator, return {f, amp, sg}. */
  acDrive(item, ta = 'a', tb = 'b') {
    const na = this.net(item, ta), nb = this.net(item, tb);
    if (na < 0 || nb < 0 || na === nb) return null;
    for (const sg of this.all('signalGenerator')) {
      if (!sg.state.on) continue;
      const p = this.net(sg, '+'), n = this.net(sg, '-');
      if ((p === na && n === nb) || (p === nb && n === na)) return { f: sg.state.f, amp: sg.state.amp, sg, sign: p === na ? 1 : -1 };
    }
    return null;
  }

  // -------------------------------------------------------------------- step
  /** The soft dark patch where something touches what it stands on. Without it, things look as if they float. */
  _shade(it) {
    const hide = it.parent || it.lifted || this.B(it).edge; if (hide) { if (it.shade) it.shade.visible = false; return; }
    if (!it.shade || it.shade.userData.yaw !== (it.yaw || 0)) {
      this._unshade(it); const p = this.solid.parts(it), tall = Math.max(0, ...p.list.map((f) => f.y1)), feet = (tall < 0.0045 ? [] : this.solid.at(p, 0, 0, 0)).filter((f) => f.y0 < 0.006 && 4 * f.hx * f.hz > 4e-5).sort((a, b) => b.hx * b.hz - a.hx * a.hz).filter((f, i, l) => !l.slice(0, i).some((b) => Math.abs(b.x - f.x) < b.hx && Math.abs(b.z - f.z) < b.hz)).slice(0, 4), seeThrough = it.obj.userData.glass ? 2 : 0;
      const g = new THREE.Group(), paint = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0.36, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); this.shadeMats ||= [patchTexture(), roundTexture(), patchTexture(), roundTexture()].map((t, i) => { const m = paint(t); if (i > 1) m.opacity = 0.1; return m; }); // hardly any under glass
      for (const f of feet) { const grow = 0.008 + Math.min(f.hx, f.hz) * 0.1, m = new THREE.Mesh((this.shadeGeo ||= new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2)), this.shadeMats[seeThrough + (Math.abs(f.hx / f.hz - 1) < 0.08 ? 1 : 0)]); m.scale.set(2 * f.hx + grow, 1, 2 * f.hz + grow); m.position.set(f.x, 0, f.z); m.rotation.y = f.yaw; m.renderOrder = 1; g.add(m); }
      g.userData.yaw = it.yaw || 0; g.userData.base = p.base; g.userData.uid = it.uid; it.shade = g; (this.shades ||= new Set()).add(g); this.lab.scene.add(g); render.dirty = true;
    }
    it.shade.visible = true; it.shade.position.set(it.obj.position.x, it.obj.position.y + it.shade.userData.base - 0.0006, it.obj.position.z);
  }
  _unshade(it) { it.shade?.parent?.remove(it.shade); it.shade = null; }

  step(dtReal) {
    if (this.shades) for (const g of this.shades) if (!this.items.has(g.userData.uid) || this.items.get(g.userData.uid).shade !== g) { g.parent?.remove(g); this.shades.delete(g); render.dirty = true; this.lab.invalidate(); } // its apparatus has been put away
    if (!this.items.size && !this.leads.length) return;
    const dtTotal = this.paused ? 0 : dtReal * this.timeScale;
    const nSub = Math.max(1, Math.ceil(dtTotal / 0.02));
    const dt = dtTotal / nSub;
    if (dtTotal > 0) {
      for (let s = 0; s < nSub; s++) {
        this.t += dt;
        this._solve(dt);
        for (const it of this.items.values()) this.B(it).update?.(it, this, dt);
      }
    } else {
      this._solve(1e-3);
    }
    for (const it of this.items.values()) {
      if (it.parent) this.updateAttached(it);
    }
    for (const it of this.items.values()) {
      this.B(it).frame?.(it, this, dtReal);
      if (it.obj.userData.sync?.(it.state, it)) render.dirty = true; // knobs and lamps follow the settings
      if (it.terms.length) this.syncPickers(it);
      this._shade(it);
    }
    for (const l of this.leads) this._updateLeadMesh(l);
    // redraw only if something visible changed
    if (render.dirty) { render.dirty = false; this.lab.invalidate(); }
    for (const it of this.items.values()) {
      const busy = this.B(it).busy;
      if (busy && busy(it, this)) { this.lab.invalidate(); break; }
    }
  }

  // ------------------------------------------------------------- save/load
  serialize() {
    return {
      v: 1,
      specs: !!this.specs,
      items: this.all().map((it) => ({
        uid: it.uid, type: it.type, x: +it.obj.position.x.toFixed(4), z: +it.obj.position.z.toFixed(4), yaw: +(it.yaw || 0).toFixed(4),
        state: it.state, parent: it.parent, ...(it.on ? { on: it.on } : {}),
      })),
      leads: this.leads.map((l) => ({ a: l.a, b: l.b, color: l.color })),
    };
  }

  load(data) {
    this.clear();
    this.specs = !!data?.specs; // are the safety specs on?
    this.changed('specs');
    if (!data?.items) return;
    // whatever is underneath goes down first
    const under = new Map(data.items.map((d) => [d.uid, d])), level = (d) => { let n = 0, o = d.on; while (o && n < 12) { n += 1; o = under.get(o)?.on; } return n; };
    for (const d of [...data.items].sort((a, b) => level(a) - level(b))) {
      if (!byId[d.type]) continue;
      this.spawn(d.type, { x: d.x, z: d.z, yaw: d.yaw, state: d.state, uid: d.uid });
    }
    // attach parents before children
    const byUid = new Map(data.items.map((d) => [d.uid, d]));
    const depth = (d) => { let n = 0, p = d.parent; while (p && n < 6) { n++; p = byUid.get(p.uid)?.parent; } return n; };
    for (const d of data.items.filter((x) => x.parent).sort((x, y) => depth(x) - depth(y))) {
      const c = this.items.get(d.uid), p = this.items.get(d.parent.uid);
      if (c && p) this.attach(c, p, d.parent.socket);
    }
    for (const l of data.leads || []) this.addLead(l.a, l.b, l.color);
    this.changed('items');
  }
}

function same(a, b) { return a.uid === b.uid && a.id === b.id; }

function disposeTree(o) {
  o.traverse((m) => {
    if (!m.isMesh) return;
    m.geometry?.dispose();
    for (const mat of [].concat(m.material)) { mat.map?.dispose(); mat.dispose(); }
  });
}
