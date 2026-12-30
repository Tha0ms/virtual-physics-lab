// Pointer interaction for the sandbox: select, drag & drop, snap onto sockets, wire terminals.
import * as THREE from 'three';
import { LEAD_COLOURS } from './world.js';
import { Hand } from '../hand.js';
import { DOOR } from '../room.js';

const wrap = (a) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI)); // the short way round
const findControls = (o) => { const l = []; o.traverse((n) => { if (n.userData.ctl && n.userData.ctl.kind !== 'slide') l.push(n); }); return l; };

export class Interact {
  constructor(lab, world, { onSelect, onHover, toast, onWiring, onHold, onDoor, onAway, stock }) {
    Object.assign(this, { lab, world, onSelect, onHover, toast, onWiring, onHold, onDoor, onAway, stock });
    this.selection = null;
    this.wiring = null;
    this.wireColour = 'red';
    this.enabled = true;
    this.raycaster = new THREE.Raycaster();
    this.raycaster.params.Line.threshold = 0.004;
    this.ndc = new THREE.Vector2();
    this.plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -world.Y);

    // snap marker and rubber band
    this.marker = new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.003, 8, 32), new THREE.MeshBasicMaterial({ color: 0x2fd37a, depthTest: false, transparent: true }));
    this.marker.rotation.x = Math.PI / 2; this.marker.renderOrder = 999; this.marker.visible = false;
    this.termRing = new THREE.Mesh(new THREE.TorusGeometry(0.009, 0.0018, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffcc00, depthTest: false, transparent: true }));
    this.termRing.renderOrder = 999; this.termRing.visible = false;
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
    this.band = new THREE.Line(lineGeo, new THREE.LineDashedMaterial({ color: 0xd23b3b, dashSize: 0.01, gapSize: 0.006, depthTest: false }));
    this.band.renderOrder = 998; this.band.visible = false; this.band.frustumCulled = false;
    // a yellow outline on the bench round the selected item, so its own colours stay true
    this.outline = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xf2c230, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false }));
    this.outline.visible = false;
    this.okColour = 0xf2c230;
    // something to click on over the door
    this.door = new THREE.Mesh(new THREE.BoxGeometry(0.16, DOOR.h, DOOR.w), new THREE.MeshBasicMaterial({ visible: false }));
    this.door.position.set(DOOR.x - 0.06, DOOR.h / 2, DOOR.z); this.door.userData.door = true;
    lab.scene.add(this.door);
    lab.scene.add(this.marker, this.termRing, this.band, this.outline);

    this.hand = new Hand(lab);
    this.lastMove = 0;

    const el = lab.renderer.domElement;
    const host = el.parentElement;
    host.addEventListener('pointerdown', (e) => this.down(e), true);
    host.addEventListener('wheel', (e) => this.wheel(e), { capture: true, passive: false });
    window.addEventListener('pointermove', (e) => { this.pending = e; }); // handled once per frame, in flush()
    lab.beforeTick = () => this.flush();
    world.grip = () => { const d = this.drag; return d?.started && (!d.held || d.over) ? { item: d.item, y: d.rest?.y ?? world.Y } : null; }; // what is being held over the bench, and the level it would be put down on
    window.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointerleave', () => { if (!this.drag) { this.hover(null); } });
    window.addEventListener('keydown', (e) => this.key(e));
    lab.tick((dt) => this.frame(dt), { workspace: false });
  }

  setNdc(e) {
    const r = this.lab.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.lab.camera);
    return r;
  }

  pick(e, { skip } = {}) {
    this.setNdc(e);
    const hits = this.raycaster.intersectObjects([this.lab.workspace, this.world.leadGroup, this.stock.pickers, this.door], true);
    let first = null, beside = null; // beside: close to a lead, if there's nothing better to click on
    for (const h of hits) {
      let o = h.object;
      if (skip && isInside(o, skip)) continue;
      if (o.userData.hull) continue;
      if (o.userData.door) return first || { door: true, point: h.point };
      if (o.userData.stock) return first || { stock: o.userData.stock, point: h.point };
      if (o.userData.terminal) return { terminal: o.userData.terminal, point: h.point };
      if (o.userData.wide) { beside ||= { lead: this.world.leads.find((l) => l.id === o.userData.leadId), dist: h.distance, point: h.point }; continue; }
      if (o.userData.leadId) { if (!first) first = { lead: this.world.leads.find((l) => l.id === o.userData.leadId), dist: h.distance, point: h.point }; continue; }
      if (o.userData.picker || !o.visible) continue;
      while (o && o.userData.uid === undefined) o = o.parent;
      if (!o) continue;
      const item = this.world.get(o.userData.uid);
      if (!item) continue;
      // terminals win if they are almost as close
      const termHit = hits.find((x) => x.object.userData.terminal && x.distance < h.distance + 0.015);
      if (termHit) return { terminal: termHit.object.userData.terminal, point: termHit.point };
      if (first && first.dist < h.distance) return first;
      let ctl = h.object; while (ctl && !ctl.userData.ctl && ctl.userData.uid === undefined) ctl = ctl.parent;
      if (!ctl?.userData.ctl) for (const x of hits) { // a control just behind a thin rod still counts
        if (x.distance > h.distance + 0.03) break; let c = x.object; if (c.userData.hull || x.distance < h.distance) continue;
        while (c && !c.userData.ctl && c.userData.uid === undefined) c = c.parent; if (!c?.userData.ctl) continue;
        let top = c; while (top && top.userData.uid === undefined) top = top.parent; if (top === o) { ctl = c; break; }
      }
      if (!ctl?.userData.ctl) { // and so does landing just beside a small knob or button
        const at = new THREE.Vector3(), r = this.lab.renderer.domElement.getBoundingClientRect(); let near = e.pointerType === 'touch' ? 26 : 17;
        for (const c of (item.ctls ||= findControls(item.obj))) { if (c.getWorldPosition(at).distanceTo(h.point) > 0.02) continue; const q = this.lab.toScreen(at), d = Math.hypot(q.x + r.left - e.clientX, q.y + r.top - e.clientY); if (d < near) { near = d; ctl = c; } }
      }
      return ctl?.userData.ctl ? { item, ctl: ctl.userData.ctl, part: ctl, point: h.point } : { item, point: h.point };
    }
    if (first || beside) return first || beside;
    // nothing solid under the pointer: try the invisible grab boxes (thin springs, wires…)
    for (const h of hits) {
      if (!h.object.userData.hull) continue;
      let o = h.object;
      while (o && o.userData.uid === undefined) o = o.parent;
      const item = o && this.world.get(o.userData.uid);
      if (item) return { item, point: h.point };
    }
    return null;
  }

  /** Where the pointer is aiming: the top of something it could stand on, or else the bench. */
  aim(e, moving) {
    this.setNdc(e);
    for (const h of this.raycaster.intersectObjects([this.lab.workspace], true)) {
      const o = h.object; if (o.userData.picker || o.userData.hull || !o.visible || !h.face || moving.some((m) => isInside(o, m.obj))) continue;
      const up = h.face.normal.clone().transformDirection(o.matrixWorld).y; if (up > 0.7) return h.point.clone();
      break;
    }
    return this.benchPoint(e);
  }

  /** Show where it would come to rest: an outline, red if it can't go there. */
  preview(item, x, z, moving) {
    const w = this.world, d = this.drag; if (d.shifts !== w.shifts) { d.shifts = w.shifts; d.others = null; } d.others ||= w.solid.others(item, new Set(moving)); const p = w.solid.parts(item), r = w.solid.rest(item, x, z, { p, others: d.others });
    if (!d) return r.y; d.rest = r; return r.ok || r.y > w.Y ? r.y : w.Y;
  }

  benchPoint(e, y = this.world.Y) {
    this.setNdc(e);
    this.plane.constant = -y;
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.plane, p) ? p : null;
  }

  // -------------------------------------------------------------- events
  down(e) {
    if (!this.enabled || e.button !== 0 || this.watching) return; // watching: a drag just looks around
    const held = this.drag?.held ? this.drag : null; if (!held) this.pending = null; // an old movement is not part of this press
    const hit = this.pick(e, { skip: held?.item.obj });
    this.downAt = { x: e.clientX, y: e.clientY, hit };
    if (held) { held.fresh = false; return; } // a click puts it down; a drag looks around
    if (hit?.stock?.id && !this.locked) { this.lab.controls.enabled = false; this.lab.tween = null; this.pending = e; this.take(hit.stock.id, hit.point); return; }
    if (hit?.terminal || hit?.item) {
      this.lab.controls.enabled = false;
      this.lab.tween = null;
    }
    if (hit?.ctl) { this.turn = { ...hit, x: e.clientX, y: e.clientY, at: this.level(hit), moved: 0, round: 0, bend: 0 }; if (hit.ctl.kind === 'knob') this.spot(this.turn, e); if (hit.ctl.kind === 'button') { hit.part.userData.dip?.(1); this.lab.invalidate(); } return; }
    if (hit?.item) {
      const p = this.benchPoint(e) || hit.item.obj.position.clone();
      const wp = new THREE.Vector3(); hit.item.obj.getWorldPosition(wp);
      this.drag = { item: hit.item, started: false, grab: hit.item.obj.worldToLocal(hit.point.clone()), offset: new THREE.Vector3(wp.x - p.x, 0, wp.z - p.z), from: wp.clone(), pointerId: e.pointerId };
    }
  }

  // ------------------------------------------------------ knobs and switches
  /** How far round a knob or along a slider is, from 0 to 1. */
  level({ item, ctl }) {
    const v = item.state[ctl.key], c = this.world.setting(item, ctl.key); if (!c || typeof v !== 'number') return 0;
    if (ctl.fine) return v; if (ctl.detents) { let b = 0; ctl.detents.forEach((d, i) => { if (Math.abs(d - v) < Math.abs(ctl.detents[b] - v)) b = i; }); return b / (ctl.detents.length - 1); }
    return ctl.log ? Math.log(v / c.min) / Math.log(c.max / c.min) : (v - c.min) / (c.max - c.min);
  }
  turnTo({ item, ctl }, f) {
    const c = this.world.setting(item, ctl.key); if (!c) return;
    if (ctl.fine) { this.world.set(item, ctl.key, f); return; } f = Math.min(1, Math.max(0, f));
    this.world.set(item, ctl.key, ctl.detents ? ctl.detents[Math.round(f * (ctl.detents.length - 1))] : ctl.log ? +(c.min * (c.max / c.min) ** f).toPrecision(3) : c.min + f * (c.max - c.min));
  }
  /** One click of a knob, or one notch of the scroll wheel. */
  nudge(hit, way) {
    const { item, ctl } = hit, c = this.world.setting(item, ctl.key); if (!c) return;
    if (ctl.detents) this.turnTo(hit, this.level(hit) + way / (ctl.detents.length - 1)); else if (ctl.log) this.turnTo(hit, this.level(hit) + way * 0.02); else this.world.set(item, ctl.key, item.state[ctl.key] + way * c.step * (ctl.fine || c.max - c.min < 60 * c.step ? 1 : 5));
  }
  /** Where the pointer is on the face of a knob, and how far it has gone round it since the knob was grabbed (clockwise is up). */
  spot(t, e) {
    const V3 = THREE.Vector3, o = t.part.getWorldPosition(new V3()), n = new V3(0, 0, 1).transformDirection(t.part.matrixWorld); this.setNdc(e);
    const p = this.raycaster.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, o), new V3()); if (!p) return null; t.part.worldToLocal(p);
    const far = Math.hypot(p.x, p.y), a = Math.atan2(p.x, p.y); if (far > t.ctl.r * 0.3) { if (t.a !== undefined) t.round += wrap(a - t.a); t.a = a; }
    if (!t.p0) { const s = this.lab.toScreen(o), q = this.lab.toScreen(t.part.localToWorld(new V3(t.ctl.r, 0, 0))); t.p0 = p; t.big = Math.hypot(q.x - s.x, q.y - s.y); }
    return (t.p = p);
  }
  /** Is this drag going round the knob, like turning a real one, or straight across it? */
  goingRound(t, e) {
    if (t.way === 'round') return true; const p0 = t.p0, p = t.p; if (!p0 || !p) return false;
    if (!t.way) { const dx = p.x - p0.x, dy = p.y - p0.y, far = Math.hypot(p0.x, p0.y); t.way = t.big > 13 && far > t.ctl.r * 0.45 && Math.abs(dx * p0.y - dy * p0.x) > Math.abs(dx * p0.x + dy * p0.y) ? 'round' : 'straight'; }
    const g = t.trail ||= { x: t.x, y: t.y }, ex = e.clientX - g.x, ey = e.clientY - g.y;
    if (Math.hypot(ex, ey) > 4) { const h = Math.atan2(ey, ex), b = g.h === undefined ? 0 : wrap(h - g.h); t.bend = Math.abs(b) > 2 ? 0 : t.bend + b; t.trail = { x: e.clientX, y: e.clientY, h }; } // straight back again isn't a bend
    if (Math.abs(t.bend) > 0.7 && Math.abs(t.round) > 0.45) t.way = 'round';
    return t.way === 'round';
  }
  turning(e) {
    if (this.turn.ctl.kind === 'knob') this.spot(this.turn, e);
    const t = this.turn, dx = e.clientX - t.x, dy = t.y - e.clientY; t.moved = Math.max(t.moved, Math.hypot(dx, dy)); if (t.moved < 4) return;
    const { ctl, item } = t, c = this.world.setting(item, ctl.key), slow = e.shiftKey ? 0.2 : 1;
    if (ctl.kind === 'knob' && this.goingRound(t, e)) { // the white line follows the pointer
      if (ctl.fine) this.turnTo(t, t.at + (t.round * slow) / ctl.per);
      else { const f = Math.min(1, Math.max(0, t.at + (t.round * slow) / ctl.sweep)); t.round = ((f - t.at) * ctl.sweep) / slow; this.turnTo(t, f); } // it stops dead at the end, and comes straight back
    } else if (ctl.kind === 'knob') this.turnTo(t, ctl.fine ? t.at + Math.round(((dx + dy) * slow) / 7) * c.step : t.at + ((dx + dy) * slow) / 260);
    else if (ctl.kind === 'slide') { // follow the pointer along the rail, as it looks on the screen
      const V = THREE.Vector3, a = t.part.getWorldPosition(new V()), q = item.obj.getWorldQuaternion(new THREE.Quaternion()), b = a.clone().add(new V(ctl.axis === 'x' ? 0.1 : 0, ctl.axis === 'y' ? 0.1 : 0, 0).applyQuaternion(q)), p = this.lab.toScreen(a), r = this.lab.toScreen(b), ux = r.x - p.x, uy = r.y - p.y, n = ux * ux + uy * uy, m = ((dx * ux - dy * uy) / Math.max(n, 400)) * 0.1 * slow;
      this.turnTo(t, t.at + m / (ctl.axis === 'x' ? 0.2 : c.max - c.min));
    }
    this.lab.invalidate(); this.onHover?.({ item, ctl, point: t.point }, e);
  }
  turned(e) {
    const t = this.turn; this.turn = null; this.downAt = null; this.lab.controls.enabled = true; const { ctl, item, part } = t;
    if (ctl.kind === 'button') { part.userData.dip?.(0); if (t.moved < 12 && !this.world.press(item, ctl.press)) this.toast('That button does nothing just now.'); }
    else if (t.moved < 5 && ctl.kind === 'toggle') this.world.set(item, ctl.key, ctl.values ? ctl.values[(ctl.values.indexOf(item.state[ctl.key]) + 1) % ctl.values.length] : !item.state[ctl.key]);
    else if (t.moved < 5 && ctl.kind === 'knob' && t.big > 11 && this.mark(item, t.point)) { /* turned to the mark that was clicked */ }
    else if (t.moved < 5 && ctl.kind === 'knob') this.nudge(t, part.worldToLocal(t.point.clone()).x >= 0 ? 1 : -1); // click its right side to turn it up, left to turn it down
    this.lab.invalidate();
  }
  /** Clicking a range printed round a dial turns the dial to it. */
  mark(item, point) {
    for (const c of (item.ctls ||= findControls(item.obj))) {
      const { r, reach, sweep, detents } = c.userData.ctl; if (!reach) continue; const p = c.worldToLocal(point.clone()), far = Math.hypot(p.x, p.y); if (far < r * 1.16 || far > reach || Math.abs(p.z) > 0.012) continue;
      let a = Math.atan2(p.x, p.y); if (a < -0.5 * (sweep / (detents.length - 1))) a += 2 * Math.PI; const i = Math.round((a / sweep) * (detents.length - 1)); if (i >= detents.length) continue;
      this.world.set(item, c.userData.ctl.key, detents[i]); this.lab.invalidate(); return true;
    }
    return false;
  }
  wheel(e) {
    if (!this.enabled || this.watching || !this.over?.ctl || !['knob', 'slide'].includes(this.over.ctl.kind) || !this.world.items.has(this.over.item.uid)) return;
    e.preventDefault(); e.stopImmediatePropagation(); this.roll = (this.roll || 0) - e.deltaY; if (Math.abs(this.roll) < 24) return; this.nudge(this.over, Math.sign(this.roll)); this.roll = 0; this.onHover?.(this.over, e);
  }

  /** Handle the latest pointer position. Runs once per drawn frame, however fast the mouse reports. */
  flush() {
    const d = this.drag;
    // re-aim when the pointer moves, while lifting, or when you walk with something in your hand
    const walked = this.lab.controls.moved && (d?.started || this.wiring);
    const e = this.pending || (d?.held ? this.lastEvent : d?.started && (d.lift < 1 || walked) ? d.last : walked ? this.lastEvent : null);
    if (this.pending) { this.lastEvent = this.pending; this.lastMove = performance.now(); }
    this.pending = null;
    if (e) this.move(e);
  }

  move(e) {
    if (!this.enabled) return;
    if (this.turn) { this.turning(e); return; }
    if (this.drag || this.wiring) { this.lab.invalidate(); this.lab.movingUntil = performance.now() + 250; }
    const d = this.drag;
    if (d?.held) { this.carry(e); return; }
    if (d) {
      if (!d.started) {
        if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) < 5) return;
        d.started = true;
        d.lift = 0;
        if (d.item.parent) this.world.detach(d.item, { drop: false });
        this.world.applyRestPose(d.item);
        d.top = this.world.riders(d.item).map((o) => [o, o.obj.position.clone().sub(d.item.obj.position)]); // anything standing on it comes too
        d.moving = [d.item, ...d.top.map((t) => t[0])];
        this.select({ item: d.item });
        this.hover(null);
      }
      d.last = e;
      d.lift = Math.min(1, d.lift + 0.18); // pick it up smoothly
      const p = this.aim(e, d.moving);
      if (!p) return;
      const x = p.x + d.offset.x, z = p.z + d.offset.z;
      const w = this.world;
      d.item.obj.position.x = THREE.MathUtils.clamp(x, w.edges.x0 - 0.1, w.edges.x1 + 0.1);
      d.item.obj.position.z = THREE.MathUtils.clamp(z, w.edges.z0 - 0.1, w.edges.z1 + 0.1);
      const o = d.item.obj.position, to = w.B(d.item).edge ? w.Y : this.preview(d.item, o.x, o.z, d.moving), low = w.solid.parts(d.item).base, want = to - low + 0.03 * d.lift;
      o.y = d.y === undefined ? want : d.y + (want - d.y) * 0.45; d.y = o.y; if (Math.abs(want - o.y) > 0.001) this.lab.invalidate();
      for (const [t, off] of d.top) t.obj.position.copy(o).add(off);
      // snap if the item is below a socket, or the pointer is over it on screen
      this.findSnap(d, e);
      return;
    }
    if (e.target !== this.lab.renderer.domElement) return;
    if (e.buttons && !this.wiring) return; // turning the camera
    if (e.pointerType === 'touch' && !this.wiring) return; // no hover on touch screens
    const hit = this.pick(e);
    this.hover(hit, e);
    if (this.wiring) {
      const a = this.world.termWorld(this.world.get(this.wiring.uid), this.wiring.id);
      const b = hit?.terminal ? this.world.termWorld(this.world.get(hit.terminal.uid), hit.terminal.id) : this.benchPoint(e, this.world.Y + 0.01);
      if (b) {
        const pos = this.band.geometry.attributes.position;
        pos.setXYZ(0, a.x, a.y, a.z); pos.setXYZ(1, b.x, b.y, b.z); pos.needsUpdate = true;
        this.band.computeLineDistances();
        this.band.visible = true;
      }
    }
  }

  /** Mark the socket this would fit into if it were let go here. */
  findSnap(d, e) {
    const r = this.lab.renderer.domElement.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const cands = this.world.snapCandidates(d.item, d.item.obj.position, Infinity).map((c) => {
      const sp = this.lab.toScreen(c.wp);
      return { ...c, sd: Math.hypot(sp.x - px, sp.y - py) };
    }).filter((c) => c.d < 0.09 || c.sd < 60).sort((a, b) => Math.min(a.sd / 60, a.d / 0.09) - Math.min(b.sd / 60, b.d / 0.09));
    d.snap = cands[0] || null;
    this.marker.visible = !!d.snap;
    if (d.snap) this.marker.position.copy(d.snap.wp);
  }

  // ------------------------------------------------------------ carrying
  /** Take something from a cupboard. It stays in the student's hand until they click the bench. */
  take(id, from) {
    this.putBack();
    const item = this.world.spawn(id, { x: 0, z: 0 }); this.world.inHand = item; // not on the bench yet
    const box = this.world.ownBox(item), size = box.getSize(new THREE.Vector3()), o = item.obj.position;
    this.select(null); this.hover(null);
    // hold it by the top, on the right-hand side if it is wide
    const grab = new THREE.Vector3(Math.min(size.x * 0.25, 0.06) * this.hand.side, box.max.y, (box.min.z + box.max.z) / 2 - o.z);
    item.obj.worldToLocal(grab.add(new THREE.Vector3((box.min.x + box.max.x) / 2, 0, o.z)));
    this.drag = { item, held: true, fresh: true, started: true, lift: 1, grab, size, low: o.y - box.min.y, mid: new THREE.Vector3((box.min.x + box.max.x) / 2 - o.x, 0, (box.min.z + box.max.z) / 2 - o.z) };
    if (from) o.copy(from);
    this.onHold?.(item);
    return item;
  }

  /** Each frame while something is in hand: over the bench it hovers where it would go, otherwise it is carried. */
  carry(e) {
    const d = this.drag, w = this.world, cam = this.lab.camera, o = d.item.obj;
    if (!w.items.has(d.item.uid)) { this.letGo(); return; }
    const p = e.target === this.lab.renderer.domElement && this.benchPoint(e), E = w.edges;
    d.over = !!p && !this.lab.tween && p.x > E.x0 - 0.05 && p.x < E.x1 + 0.05 && p.z > E.z0 - 0.05 && p.z < E.z1 + 0.05 && p.distanceTo(cam.position) < 3.4;
    // anything it could hang on or fit into under the pointer comes first, even up in the air
    d.snap = null; this.marker.visible = false;
    if (e.target === this.lab.renderer.domElement && !this.lab.tween) {
      this.findSnap(d, e);
      if (d.snap && (d.snap.wp.distanceTo(cam.position) > 3.4 || (!d.over && d.snap.sd > 60))) { d.snap = null; this.marker.visible = false; }
    }
    const want = new THREE.Vector3();
    if (d.snap) {
      d.item.yaw = 0; w.applyRestPose(d.item);
      want.copy(d.snap.wp);
    } else if (d.over) {
      d.item.yaw = 0; w.applyRestPose(d.item);
      const a = this.aim(e, [d.item]) || p, x = a.x - d.mid.x, z = a.z - d.mid.z;
      want.set(x, (w.B(d.item).edge ? w.Y : this.preview(d.item, x, z, [])) + d.low + 0.03, z);
    } else {
      const yaw = this.lab.controls.yaw, big = Math.max(d.size.x, d.size.z);
      d.item.yaw = yaw; w.applyRestPose(d.item);
      want.set(0.1 * this.hand.side, -0.2 - d.size.y * 0.55, -(0.6 + big * 0.55)).applyEuler(new THREE.Euler(this.lab.controls.pitch * 0.6, yaw, 0, 'YXZ')).add(cam.position);
      want.y = Math.max(want.y, 0.1);
    }
    const far = o.position.distanceTo(want);
    if (far > 0.0005) { o.position.lerp(want, far > 0.004 ? 0.3 : 1); this.lab.invalidate(); this.lab.movingUntil = performance.now() + 250; }
  }

  letGo() { this.drag = null; this.world.inHand = null; this.marker.visible = false; this.onHold?.(null); this.lab.invalidate(); }

  /** Return whatever is in hand to its cupboard. */
  putBack() {
    const d = this.drag;
    if (!d?.held) return;
    this.letGo();
    this.world.remove(d.item);
  }

  /** Set down what is in hand at the pointer. */
  putDown(e) {
    const d = this.drag, w = this.world, o = d.item.obj;
    this.carry(e);
    if (!d.over && !d.snap) return false;
    const from = o.position.clone(), p = this.aim(e, [d.item]), snap = d.snap;
    this.letGo();
    if (snap && w.attach(d.item, snap.parent, snap.socket.id)) { /* it fits there */ } else { const u = p ? p.x - d.mid.x : from.x, v = p ? p.z - d.mid.z : from.z; w.place(d.item, u, v, { nudge: true }); this.lab.glide(o, from); }
    w.changed('items');
    if (innerWidth > 620) this.select({ item: d.item }); // on a phone the settings card would cover the bench
    return true;
  }

  up(e) {
    if (!this.enabled) return;
    if (this.turn) { if (this.pending) this.flush(); this.turned(e); return; }
    if (this.drag?.held) {
      this.lab.controls.enabled = true;
      const a = this.downAt, d = this.drag; this.downAt = null;
      if (!a) return;
      const moved = Math.hypot(e.clientX - a.x, e.clientY - a.y);
      if (d.fresh) { d.fresh = false; if (moved > 6) this.putDown(e); return; } // dragged straight to the bench
      if (moved > 6 || e.target !== this.lab.renderer.domElement) return;
      if (a.hit?.stock) { this.putBack(); return; }
      if (!this.putDown(e)) this.toast('Walk to the bench, then click where you want to put it.');
      return;
    }
    if (this.drag) this.flush(); // don't lose the last bit of movement
    const d = this.drag;
    this.drag = null;
    this.marker.visible = false;
    this.lab.controls.enabled = true;
    if (!this.downAt) return;
    const moved = Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y);
    const hit = this.downAt.hit;
    this.downAt = null;
    if (d?.started) {
      const w = this.world;
      if (d.snap) {
        const ok = w.attach(d.item, d.snap.parent, d.snap.socket.id);
        if (!ok && w.items.has(d.item.uid) && !d.item.parent) w.place(d.item, d.from.x, d.from.z, { nudge: true });
      } else {
        const p = d.item.obj.position.clone();
        const tops = d.top.map(([o]) => [o, o.obj.position.clone()]);
        w.place(d.item, p.x, p.z, { nudge: true });
        this.lab.glide(d.item.obj, p); // set it down rather than dropping it
        for (const [o, was] of tops) this.lab.glide(o.obj, was);
      }
      w.changed('move');
      return;
    }
    if (moved > 6) return;
    if (hit?.door) { this.onDoor?.(); return; }
    if (hit?.stock) { if (this.locked) this.toast('The cupboards are locked during a challenge. Everything you need is on the bench.'); else this.stock.toggle(hit.stock.unit); return; }
    if (hit?.terminal) return this.clickTerminal(hit.terminal);
    if (this.wiring) { this.cancelWiring(); return; }
    if (hit?.item) { this.mark(hit.item, hit.point); return this.select({ item: hit.item }); }
    if (hit?.lead) return this.select({ lead: hit.lead });
    if (e.target === this.lab.renderer.domElement) this.select(null);
  }

  key(e) {
    if (!this.enabled || this.watching) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') { if (this.drag?.held) this.putBack(); else if (this.wiring) this.cancelWiring(); else this.select(null); }
    const s = this.selection;
    if (!s) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.removeSelected(); }
    if ((e.key === 'r' || e.key === 'R') && s.item) this.world.rotate(s.item, (e.shiftKey ? 1 : -1) * Math.PI / 12);
  }

  removeSelected() {
    const s = this.selection, w = this.world;
    if (!s) return;
    if (s.item) { const was = w.serialize(), { uid, def } = s.item; w.remove(s.item); this.onAway?.(`${def.name} put away.`, () => w.restore(was, uid)); }
    if (s.lead) { const { a, b, color, kind } = s.lead; w.removeLead(s.lead); this.onAway?.(kind === 'mech' ? 'String taken off.' : 'Lead taken off.', () => w.addLead(a, b, color)); }
    this.select(null);
  }

  // -------------------------------------------------------------- wiring
  clickTerminal(t) {
    const w = this.world;
    if (!this.wiring) {
      this.wiring = { ...t };
      // negative sides get black leads and everything else red, unless the student picks a colour
      this.setWireColour(/^([SMY]?-|Y2-|b)$/.test(t.id) ? 'black' : 'red');
      this.onWiring?.(this.wiring);
      return;
    }
    if (this.wiring.uid === t.uid && this.wiring.id === t.id) { this.cancelWiring(); return; }
    const res = w.addLead(this.wiring, t, this.wireColour);
    if (res?.error) this.toast(res.error);
    this.cancelWiring();
  }

  setWireColour(name) {
    this.wireColour = name;
    const it = this.wiring && this.world.get(this.wiring.uid);
    const kind = (it && this.world.termDef(it, this.wiring.id)?.kind) || 'elec';
    this.band.material.color.setHex(kind === 'mech' ? 0x2b3a4d : kind === 'signal' ? 0xf2c230 : LEAD_COLOURS[name]);
    this.lab.invalidate();
  }

  cancelWiring() {
    if (!this.wiring) return;
    this.wiring = null;
    this.band.visible = false;
    this.onWiring?.(null);
  }

  // ----------------------------------------------------------- selection
  select(sel) {
    if (this.selection?.lead) { this.selection.lead.selected = false; this.selection.lead.key = ''; }
    this.selection = sel;
    if (sel?.lead) { sel.lead.selected = true; sel.lead.key = ''; }
    this.lab.setHighlight(sel?.item ? [sel.item.obj] : []);
    this.onSelect?.(sel);
  }

  hover(hit, e) {
    const item = hit?.item || null; this.over = hit;
    this.lab._setHover(item ? item.obj : null);
    this.hoverTerm = hit?.terminal || null;
    this.hoverAt = hit?.item || hit?.lead || hit?.stock || hit?.door ? (hit.point || null) : null;
    this.lab.renderer.domElement.style.cursor = hit?.ctl ? (hit.ctl.kind === 'slide' ? (hit.ctl.axis === 'x' ? 'ew-resize' : 'ns-resize') : hit.ctl.kind === 'knob' ? 'grab' : 'pointer') : hit ? 'pointer' : '';
    this.onHover?.(hit, e);
  }

  frame(dt) {
    this.moveHand(dt);
    const t = this.watching ? null : this.hoverTerm || this.wiring;
    const ringWas = this.termRing.visible;
    if (t && this.world.get(t.uid)) {
      const it = this.world.get(t.uid);
      this.termRing.position.copy(this.world.termWorld(it, t.id));
      this.termRing.quaternion.copy(this.lab.camera.quaternion);
      this.termRing.visible = true;
      this.termRing.material.color.setHex(this.wiring ? 0x2fd37a : 0xffcc00);
    } else this.termRing.visible = false;
    if (ringWas !== this.termRing.visible) this.lab.invalidate();
    if (this.selection?.item && !this.world.items.has(this.selection.item.uid)) this.select(null);
    this.drawOutline();
  }

  /** Decide what the hand is doing. */
  moveHand(dt) {
    const { hand, world, drag } = this;
    if (this.watching) { if (hand.group.visible) { hand.group.visible = false; this.lab.invalidate(); } return; }
    const idle = performance.now() - this.lastMove > 1600; // step aside so the student can see what they're reading
    if (drag?.started) hand.set({ kind: 'grip', at: drag.item.obj.localToWorld(drag.grab.clone()) });
    else if (this.hoverTerm && world.get(this.hoverTerm.uid) && (this.wiring || !idle)) hand.set({ kind: this.wiring ? 'pinch' : 'point', at: world.termWorld(world.get(this.hoverTerm.uid), this.hoverTerm.id) });
    else if (this.wiring && this.band.visible) { const p = this.band.geometry.attributes.position; hand.set({ kind: 'pinch', at: new THREE.Vector3().fromBufferAttribute(p, 1) }); }
    else if (this.turn) hand.set({ kind: this.turn.ctl.kind === 'button' || this.turn.ctl.kind === 'toggle' ? 'point' : 'pinch', at: this.turn.point });
    else if (this.over?.ctl && !idle && !this.lab.tween) hand.set({ kind: 'point', at: this.over.point });
    else if (this.hoverAt && !idle && !this.lab.tween) hand.set({ kind: drag ? 'grip' : 'open', at: this.hoverAt });
    else hand.set({ kind: 'rest' });
    hand.update(Math.max(dt || 0.016, 0.004));
  }

  drawOutline() {
    const it = this.selection?.item, o = this.outline;
    const show = !!it && !it.parent && !this.world.B(it).edge;
    if (show) {
      const b = this.world.ownBox(it);
      const key = [b.min.x, b.max.x, b.min.z, b.max.z, this.drag?.rest?.y ?? b.min.y, this.drag?.rest?.ok === false ? 1 : 0].map((v) => v.toFixed(3)).join();
      if (key !== this.outlineKey) {
        this.outlineKey = key;
        const w = (b.max.x - b.min.x) / 2 + 0.014, d = (b.max.z - b.min.z) / 2 + 0.014, size = `${w.toFixed(3)},${d.toFixed(3)}`;
        if (size !== this.outlineSize) {
          this.outlineSize = size;
          const shape = roundRect(new THREE.Shape(), w, d, 0.016);
          shape.holes.push(roundRect(new THREE.Path(), w - 0.0035, d - 0.0035, 0.0125));
          o.geometry.dispose();
          o.geometry = new THREE.ShapeGeometry(shape, 6).rotateX(-Math.PI / 2);
        }
        o.position.set((b.min.x + b.max.x) / 2, (this.drag?.rest ? this.drag.rest.y : b.min.y) + 0.0015, (b.min.z + b.max.z) / 2);
        o.material.color.setHex(this.drag?.rest && !this.drag.rest.ok ? 0xe0483a : this.okColour);
        this.lab.invalidate();
      }
    }
    if (o.visible !== show) { o.visible = show; this.lab.invalidate(); }
  }
}

function roundRect(p, w, d, r) {
  p.moveTo(-w + r, -d);
  p.lineTo(w - r, -d); p.quadraticCurveTo(w, -d, w, -d + r);
  p.lineTo(w, d - r); p.quadraticCurveTo(w, d, w - r, d);
  p.lineTo(-w + r, d); p.quadraticCurveTo(-w, d, -w, d - r);
  p.lineTo(-w, -d + r); p.quadraticCurveTo(-w, -d, -w + r, -d);
  return p;
}

function isInside(o, root) { while (o) { if (o === root) return true; o = o.parent; } return false; }
