// Acts out a demo: apparatus flies in, leads draw themselves and labels are pinned to things.
// The physics never sees any of this. Items are put in their final places at once; they are only
// moved for the moment each frame is drawn, then put straight back.
import * as THREE from 'three';
import { Lab } from './lab.js';

const FLY = 0.62, GAP = 0.2, WIRE = 0.42; // seconds
const out = (t) => 1 - (1 - t) ** 3;
const inOut = (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export class Stage {
  constructor(lab) {
    this.lab = lab;
    this.moves = []; this.posed = []; this.waiting = [];
    this.rush = false;
    lab.tick((dt) => this.tick(dt), { workspace: false });
    lab.beforeDraw.add(() => this.pose());
    lab.afterDraw.add(() => this.unpose());
  }

  get busy() { return this.moves.length > 0; }

  queue(m) {
    if (this.rush || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const last = this.moves.at(-1);
    // one thing at a time, overlapping a little; leads only once everything they join has arrived
    const at = !last ? 0.1 : m.lead && !last.lead ? last.at + last.dur : last.at + (m.lead ? last.dur * 0.7 : GAP + last.dur * 0.45);
    this.moves.push({ t: 0, at: Math.max(0, at), ...m });
    this.lab.invalidate();
  }

  /** An item is arriving (from = null) or going somewhere new from where it was. */
  item(it, from = null) {
    const had = this.moves.find((m) => m.item === it);
    if (had) return; // already on its way: it will simply end up in the new place
    if (from && from.distanceTo(it.obj.getWorldPosition(new THREE.Vector3())) < 0.004) return;
    this.queue({ item: it, from, dur: FLY });
  }

  lead(lead) { if (lead?.id) this.queue({ lead, dur: WIRE }); }

  /** Resolves when everything has arrived. */
  settle() { return this.busy ? new Promise((r) => this.waiting.push(r)) : Promise.resolve(); }

  finish() {
    for (const m of this.moves) if (m.lead?.mesh) this.grow(m.lead.mesh, 1);
    this.moves = [];
    for (const r of this.waiting.splice(0)) r();
    this.lab.invalidate();
  }

  tick(dt) {
    if (!this.busy) return;
    if (this.rush) { this.finish(); return; }
    for (const m of this.moves) {
      m.at -= dt;
      if (m.at < 0) m.t = Math.min(1, m.t + dt / m.dur);
      if (m.t === 1 && m.lead?.mesh) this.grow(m.lead.mesh, 1);
    }
    // keep the order (later times are measured from now), and let go of whatever has finished
    if (this.moves.every((m) => m.t === 1)) this.finish();
    this.lab.movingUntil = performance.now() + 200;
    this.lab.invalidate();
  }

  pose() {
    const end = new THREE.Vector3(), start = new THREE.Vector3();
    for (const m of this.moves) {
      if (m.lead) { if (m.lead.mesh && m.t < 1) { this.grow(m.lead.mesh, inOut(m.t)); m.lead.mesh.visible = m.t > 0; } continue; }
      const o = m.item.obj;
      if (m.t === 1 || !o.parent) continue;
      this.posed.push({ o, p: o.position.clone(), s: o.scale.clone(), v: o.visible });
      if (m.t === 0 && !m.from) { o.visible = false; continue; }
      o.getWorldPosition(end);
      const k = m.from ? inOut(m.t) : out(m.t);
      if (m.from) start.copy(m.from);
      else start.copy(end).add(m.item.parent ? new THREE.Vector3(0, 0.05, 0.34) : new THREE.Vector3(0, 0.3, 0.06));
      start.lerp(end, k);
      if (m.from) start.y += Math.sin(Math.PI * k) * 0.12; // lift it over whatever is in the way
      else o.scale.multiplyScalar(0.6 + 0.4 * Math.min(1, k * 1.6));
      o.position.copy(o.parent.worldToLocal(start));
    }
  }

  unpose() {
    for (const { o, p, s, v } of this.posed) { o.position.copy(p); o.scale.copy(s); o.visible = v; o.updateMatrixWorld(true); }
    this.posed.length = 0;
  }

  /** Draw the first part of a lead or string, k from 0 to 1. */
  grow(mesh, k) {
    const tube = mesh.isMesh ? mesh : mesh.children[0], geo = tube.geometry, n = geo.index?.count || 0;
    geo.setDrawRange(0, k >= 1 ? Infinity : Math.floor((n * k) / 6) * 6);
    mesh.visible = true;
    if (!mesh.isMesh) mesh.children[2].visible = k >= 1;
  }
}

/** Short labels on a line, fixed to things in the 3D view. */
export class Pins {
  constructor(lab, el) {
    this.lab = lab; this.el = el; this.list = [];
    lab.afterDraw.add(() => this.place());
  }

  /** pins: [{ on: Object3D | Vector3 | function giving one, text, main }] */
  show(pins) {
    this.clear();
    for (const p of pins) this.add(p);
  }

  add({ on, text, main = false, low = false }) {
    if (!on || !text) return null;
    const el = document.createElement('div');
    el.className = `pin${main ? ' main' : ''}`;
    el.style.setProperty('--d', `${this.list.length * 0.16}s`);
    el.innerHTML = '<span></span><i></i>';
    el.firstChild.textContent = text;
    this.el.append(el);
    const pin = { on, el, low, w: el.firstChild.offsetWidth, h: el.firstChild.offsetHeight };
    this.list.push(pin);
    this.lab.invalidate();
    return pin;
  }

  text(pin, text) { const s = pin.el.firstChild; if (s.textContent === text) return; s.textContent = text; pin.w = s.offsetWidth; this.lab.invalidate(); }

  clear() { this.el.replaceChildren(); this.list = []; }

  /** Points a label could be fixed to: top middle, then (for long things like a runway) along its length. */
  static spots(on, low = false) {
    if (on.isVector3) return [on.clone()];
    const c = Lab.corners([on]);
    if (!c.length) return [on.getWorldPosition(new THREE.Vector3())];
    const b = new THREE.Box3().setFromPoints(c), size = b.getSize(new THREE.Vector3()), v = b.getCenter(new THREE.Vector3());
    v.y = low ? b.min.y + Math.min(0.02, size.y * 0.2) : b.max.y - Math.min(0.02, size.y * 0.2);
    const axis = size.x > size.z ? 'x' : 'z';
    if (size[axis] < 0.5) return [v];
    return [0, 0.15, -0.15, 0.3, -0.3, 0.42, -0.42].map((k) => { const p = v.clone(); p[axis] += k * size[axis]; return p; });
  }

  /** Where on the screen a label's point is. It stays on one spot until that goes out of view. */
  spot(q, vw, vh) {
    const on = typeof q.on === 'function' ? q.on() : q.on;
    if (!on) return { visible: false }; // taken away
    const all = Pins.spots(on, q.low), at = (k) => this.lab.toScreen(all[k]);
    const seen = (s) => s.visible && s.x > 20 && s.x < vw - 20 && s.y > 60 && s.y < vh - 80;
    q.k = Math.min(q.k || 0, all.length - 1);
    let s = at(q.k);
    if (!seen(s) && !this.lab.tween) { const k = all.findIndex((_, i) => seen(at(i))); if (k >= 0) { q.k = k; s = at(k); } }
    return s;
  }

  place() {
    if (!this.list.length) return;
    const { vw, vh } = this.lab._visible(this.lab.inset), put = [];
    const small = vw < 620, top = 54, bottom = vh - 76, side = 8;
    for (const p of [...this.list].map((q) => ({ q, s: this.spot(q, vw, vh) })).sort((a, b) => a.s.y - b.s.y)) {
      const { q, s } = p;
      const off = !s.visible || s.x < 0 || s.x > vw || s.y < 0 || s.y > vh;
      q.el.classList.toggle('off', off);
      if (off) continue;
      const x = Math.min(vw - side - q.w / 2, Math.max(side + q.w / 2, s.x));
      let y = Math.max(top, Math.min(bottom, s.y - (small ? 34 : 46)) - q.h); // top edge of the label
      // step over labels that are already there
      for (let i = 0; i < 8; i++) {
        const hit = put.find((o) => Math.abs(o.x - x) < (o.w + q.w) / 2 + 6 && y < o.y + o.h + 6 && o.y < y + q.h + 6);
        if (!hit) break;
        y = hit.y - q.h - 8 >= top ? hit.y - q.h - 8 : hit.y + hit.h + 8;
      }
      put.push({ x, y, w: q.w, h: q.h });
      const below = y > s.y; // pushed under its point: run the line upwards instead
      const len = below ? y - s.y : Math.max(0, s.y - y - q.h);
      q.el.firstChild.style.transform = `translate(${(x - q.w / 2).toFixed(1)}px, ${y.toFixed(1)}px)`;
      const line = q.el.lastChild;
      line.style.transform = `translate(${s.x.toFixed(1)}px, ${(below ? s.y : y + q.h).toFixed(1)}px)`;
      line.style.height = `${len.toFixed(1)}px`;
      line.classList.toggle('up', below);
    }
  }
}
