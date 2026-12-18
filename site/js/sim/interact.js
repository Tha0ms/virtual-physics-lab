// Pointer interaction for the sandbox: select, drag & drop, snap onto sockets, wire terminals.
import * as THREE from 'three';
import { LEAD_COLOURS } from './world.js';

export class Interact {
  constructor(lab, world, { onSelect, onHover, toast, onWiring }) {
    Object.assign(this, { lab, world, onSelect, onHover, toast, onWiring });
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
    lab.scene.add(this.marker, this.termRing, this.band, this.outline);

    const el = lab.renderer.domElement;
    const host = el.parentElement;
    host.addEventListener('pointerdown', (e) => this.down(e), true);
    window.addEventListener('pointermove', (e) => { this.pending = e; }); // handled once per frame, in flush()
    lab.beforeTick = () => this.flush();
    window.addEventListener('pointerup', (e) => this.up(e));
    el.addEventListener('pointerleave', () => { if (!this.drag) { this.hover(null); } });
    window.addEventListener('keydown', (e) => this.key(e));
    lab.tick(() => this.frame(), { workspace: false });
  }

  setNdc(e) {
    const r = this.lab.renderer.domElement.getBoundingClientRect();
    this.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    this.raycaster.setFromCamera(this.ndc, this.lab.camera);
    return r;
  }

  pick(e, { skip } = {}) {
    this.setNdc(e);
    const hits = this.raycaster.intersectObjects([this.lab.workspace, this.world.leadGroup], true);
    let first = null;
    for (const h of hits) {
      let o = h.object;
      if (skip && isInside(o, skip)) continue;
      if (o.userData.hull) continue;
      if (o.userData.terminal) return { terminal: o.userData.terminal, point: h.point };
      if (o.userData.leadId) { if (!first) first = { lead: this.world.leads.find((l) => l.id === o.userData.leadId), dist: h.distance }; continue; }
      if (o.userData.picker || !o.visible) continue;
      while (o && o.userData.uid === undefined) o = o.parent;
      if (!o) continue;
      const item = this.world.get(o.userData.uid);
      if (!item) continue;
      // terminals win if they are almost as close
      const termHit = hits.find((x) => x.object.userData.terminal && x.distance < h.distance + 0.015);
      if (termHit) return { terminal: termHit.object.userData.terminal, point: termHit.point };
      if (first && first.dist < h.distance) return first;
      return { item, point: h.point };
    }
    if (first) return first;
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

  benchPoint(e, y = this.world.Y) {
    this.setNdc(e);
    this.plane.constant = -y;
    const p = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.plane, p) ? p : null;
  }

  // -------------------------------------------------------------- events
  down(e) {
    if (!this.enabled || e.button !== 0) return;
    const hit = this.pick(e);
    this.downAt = { x: e.clientX, y: e.clientY, hit };
    if (hit?.terminal || hit?.item) {
      this.lab.controls.enabled = false;
      this.lab.tween = null;
    }
    if (hit?.item) {
      const p = this.benchPoint(e) || hit.item.obj.position.clone();
      const wp = new THREE.Vector3(); hit.item.obj.getWorldPosition(wp);
      this.drag = { item: hit.item, started: false, offset: new THREE.Vector3(wp.x - p.x, 0, wp.z - p.z), from: wp.clone(), pointerId: e.pointerId };
    }
  }

  /** Handle the latest pointer position. Runs once per drawn frame, however fast the mouse reports. */
  flush() {
    const d = this.drag;
    const e = this.pending || (d?.started && d.lift < 1 ? d.last : null);
    this.pending = null;
    if (e) this.move(e);
  }

  move(e) {
    if (!this.enabled) return;
    if (this.drag || this.wiring) { this.lab.invalidate(); this.lab.movingUntil = performance.now() + 250; }
    const d = this.drag;
    if (d) {
      if (!d.started) {
        if (Math.hypot(e.clientX - this.downAt.x, e.clientY - this.downAt.y) < 5) return;
        d.started = true;
        d.lift = 0;
        if (d.item.parent) this.world.detach(d.item, { drop: false });
        this.world.applyRestPose(d.item);
        this.select({ item: d.item });
        this.hover(null);
      }
      d.last = e;
      d.lift = Math.min(1, d.lift + 0.18); // pick it up smoothly
      const p = this.benchPoint(e);
      if (!p) return;
      const x = p.x + d.offset.x, z = p.z + d.offset.z;
      const w = this.world;
      d.item.obj.position.x = THREE.MathUtils.clamp(x, w.edges.x0 - 0.1, w.edges.x1 + 0.1);
      d.item.obj.position.z = THREE.MathUtils.clamp(z, w.edges.z0 - 0.1, w.edges.z1 + 0.1);
      const box = w.ownBox(d.item);
      d.item.obj.position.y += w.Y + 0.03 * d.lift - box.min.y;
      // snap if the item is below a socket, or the pointer is over it on screen
      const r = this.lab.renderer.domElement.getBoundingClientRect();
      const px = e.clientX - r.left, py = e.clientY - r.top;
      const cands = w.snapCandidates(d.item, d.item.obj.position, Infinity).map((c) => {
        const sp = this.lab.toScreen(c.wp);
        return { ...c, sd: Math.hypot(sp.x - px, sp.y - py) };
      }).filter((c) => c.d < 0.09 || c.sd < 60).sort((a, b) => Math.min(a.sd / 60, a.d / 0.09) - Math.min(b.sd / 60, b.d / 0.09));
      d.snap = cands[0] || null;
      this.marker.visible = !!d.snap;
      if (d.snap) this.marker.position.copy(d.snap.wp);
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

  up(e) {
    if (!this.enabled) return;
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
        if (!ok && w.items.has(d.item.uid) && !d.item.parent) w.place(d.item, d.from.x, d.from.z);
      } else {
        const p = d.item.obj.position.clone();
        w.place(d.item, p.x, p.z);
        this.lab.glide(d.item.obj, p); // set it down rather than dropping it
      }
      w.changed('move');
      return;
    }
    if (moved > 6) return;
    if (hit?.terminal) return this.clickTerminal(hit.terminal);
    if (this.wiring) { this.cancelWiring(); return; }
    if (hit?.item) return this.select({ item: hit.item });
    if (hit?.lead) return this.select({ lead: hit.lead });
    if (e.target === this.lab.renderer.domElement) this.select(null);
  }

  key(e) {
    if (!this.enabled) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    if (e.key === 'Escape') { if (this.wiring) this.cancelWiring(); else this.select(null); }
    const s = this.selection;
    if (!s) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this.removeSelected(); }
    if ((e.key === 'r' || e.key === 'R') && s.item) this.world.rotate(s.item, (e.shiftKey ? 1 : -1) * Math.PI / 12);
  }

  removeSelected() {
    const s = this.selection;
    if (!s) return;
    if (s.item) this.world.remove(s.item);
    if (s.lead) this.world.removeLead(s.lead);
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
    this.band.material.color.setHex(kind === 'mech' ? 0xf6f3ea : kind === 'signal' ? 0xf2c230 : LEAD_COLOURS[name]);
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
    const item = hit?.item || null;
    this.lab._setHover(item ? item.obj : null);
    this.hoverTerm = hit?.terminal || null;
    this.onHover?.(hit, e);
  }

  frame() {
    const t = this.hoverTerm || this.wiring;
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

  drawOutline() {
    const it = this.selection?.item, o = this.outline;
    const show = !!it && !it.parent && !this.world.B(it).edge;
    if (show) {
      const b = this.world.ownBox(it);
      const key = [b.min.x, b.max.x, b.min.z, b.max.z].map((v) => v.toFixed(3)).join();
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
        o.position.set((b.min.x + b.max.x) / 2, this.world.Y + 0.0015, (b.min.z + b.max.z) / 2);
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
