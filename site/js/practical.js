// Runs a practical on top of the sandbox, at three levels of guidance:
//   demo        – "Watch": the lab acts out the practical a step at a time, then plots the graph on the whiteboard
//   guided      – you do each step; it ticks off when your set-up is right; hints and "Show me"
//   independent – just the aim, the kit and the results table; "Check my set-up" gives feedback
import * as THREE from 'three';
import { drawGraph, linearFit, groupsOf } from './graph.js';
import { hangingMass } from './sim/behaviours.js';

import { esc, sci, toast, store, savedWork, morph } from './ui.js';
import { WATCH } from './practicals/watch.js';
import { PARTS } from './practicals/parts.js';
import { byId } from './apparatus/catalogue.js';
import { Stage, Pins } from './stage.js';
import { Board, plain, headline } from './board.js';
import { Report } from './report.js';
import { hazardsFor, needsSpecs, needsClamp } from './practicals/safety.js';
import { unitOf, sameKind, convert } from './units.js';

/** Thrown to abandon a demo when the student leaves or starts again. */
class Cancelled extends Error {}

const filled = (r) => Object.values(r).some((x) => x !== '' && x !== undefined);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
// each step is seen from a slightly different side, so the bench feels solid and the eye is drawn to what changed
const ROUND = [0.26, -0.2, 0.1, -0.3, 0.18];
/** Checks about how things are connected, and kit that has leads. */
const WIRING = /series|parallel|across|connect|lead|terminal|loop|join/i, WIRED = ['powerSupply', 'cellHolder', 'ammeter', 'voltmeter', 'signalGenerator', 'multimeter'];

export class Session {
  constructor({ world, lab, panel, play, pins, onChange, onLayout, onAim, onRewind, instruments }) {
    Object.assign(this, { world, lab, panel, play, onChange, onLayout, onAim, onRewind, instruments });
    this.stage = new Stage(lab);
    this.pins = new Pins(lab, pins);
    this.board = new Board(lab);
    this.report = new Report(this);
    // readings can go straight from an instrument into the table
    instruments.sink = { any: () => !!this.p && !this.watching, options: (unit, id) => this.columnsFor(unit, id), put: (key, v, unit) => this.enter(key, v, unit), as: convert };
    this.p = null;
    this.run = 0;
    this.tab = 'method';
    setInterval(() => this.liveChecks(), 600);
    world.on((k) => {
      if (this.p && k !== 'move') this.dirty = true;
      if (this.p && this.tab === 'safety' && ['specs', 'attach', 'items'].includes(k)) { clearTimeout(this.kitSoon); this.kitSoon = setTimeout(() => { if (this.p && this.tab === 'safety') this.render(); }, 60); }
      // tick a step off as soon as it is right, without checking on every tiny change
      this.soon ||= setTimeout(() => { this.soon = null; this.liveChecks(); }, 90);
    });
    this.listen();
    setInterval(() => this.save(), 2500);
  }

  // ------------------------------------------------------------- lifecycle
  start(p, mode) {
    this.stop();
    this.instruments?.close();
    this.p = p;
    this.mode = mode || 'guided';
    const work = savedWork(p.id), saved = this.watching || work?.mode === 'demo' ? null : work; // watching starts afresh and leaves the student's own work alone
    this.index = saved?.index ?? 0;
    this.rows = saved?.rows || [];
    this.roles = saved?.roles || {};
    this.helped = saved?.helped || 0;
    this.report.load(saved?.report);
    this.revealed = new Set();
    this.memo = {};
    this.shown = new WeakSet(); this.at = null;
    this.tab = 'method';
    this.rewind();
    if (saved?.bench) this.world.load(saved.bench); else this.world.clear();
    while (this.rows.length < (p.table.rows || 6)) this.rows.push({});
    this.lab.focus(this.lab.homeView(), { duration: 0 });
    this.render();
    this.onChange?.();
    if (this.watching) this.begin(700);
  }

  get watching() { return this.mode === 'demo'; }

  /** Forget everything about the performance so far. */
  rewind() {
    Object.assign(this, { played: new Set(), opened: new Set(), touched: new Set(), before: {}, busy: false, playing: false, queued: false, rush: false, nextLook: null });
    this.stage.finish(); this.pins.clear(); this.readPin = null; this.board.show(false);
    this.onRewind?.(); // a step that was speeding time up may have been cut short
  }

  /** Play the first step once the lab is on screen. */
  begin(ms) {
    const run = this.run;
    setTimeout(() => { if (this.run === run && this.p && this.index === 0 && !this.busy && !this.played.size) this.showMe(0); }, ms);
  }

  /** The steps on show. Watching has its own shorter wording, and ends with the graph and the answer. */
  get steps() {
    const p = this.p;
    if (!this.watching) return p.steps;
    if (this.scriptFor !== p) {
      this.scriptFor = p;
      this.script = [this.safely(p), ...p.steps.map((st, i) => {
        const [title, say, pins, flag] = WATCH[p.id][i], hold = i === 0 && needsClamp(p.id);
        return { ...st, title, text: `<p>${say}${hold ? ' Hold the stand to the bench with a <b>G-clamp</b>.' : ''}</p>`, cue: [title, say, hold ? { ...pins, gclamp: 'Stops it toppling' } : pins, flag], demo: hold ? async (c) => {
          await st.demo(c); await c.wait(250);
          const stand = c.w.find('clampStand');
          if (stand && !c.w.occupant(stand, 'foot')) { c.role('gclamp', 'gClamp', { x: stand.obj.position.x + 0.1, z: 0.5 }); c.attach('gclamp', stand, 'foot'); }
        } : st.demo };
      }), ...this.finale(p)];
    }
    return this.script;
  }

  /** Steps before the practical's own ones. */
  get lead() { return this.watching ? 1 : 0; }

  /** Every demo starts with the risks, and with specs on if they're needed. */
  safely(p) {
    const hz = hazardsFor(p.id).slice(0, 2), specs = needsSpecs(p.id);
    return { title: 'Stay safe', lead: true, cue: ['', '', specs ? { specs: 'Eye protection on' } : {}, 'auto'], text: `<ul class="plain">${hz.map((h) => `<li><b>${h.name}.</b> ${h.control}.</li>`).join('')}</ul>`, demo: async (c) => {
      if (!specs) { c.look(this.lab.benchView(), { duration: 1000 }); await c.wait(1100); return; }
      const it = c.role('specs', 'goggles', { x: 0, z: 0.3 });
      await c.wait(1500);
      c.w.remove(it); c.w.specs = true; c.w.changed('specs');
      await c.wait(300);
    } };
  }

  /** What is said and labelled at step i: [title, words, labels, how to frame it]. */
  cue(i) { return (this.watching ? this.steps[i]?.cue : WATCH[this.p.id]?.[i]) || []; }

  /** The last steps of a demo happen at the whiteboard. */
  finale(p) {
    const g = p.graph, name = (l) => l.replace(/\(([^()]*) \/ [^()]*\)/, '$1').split(' / ')[0].replace(/^[A-Z](?=[a-z]{3})/, (c) => c.toLowerCase());
    const rows = () => this.rows.filter(filled).length;
    if (!g) {
      const shown = () => {
        const cols = p.table.columns, d = this.worked();
        return { head: cols.map((c) => c.label), rows: this.rows.slice(0, rows()).map((r, i) => cols.map((c) => (c.calc ? d[c.key][i] : r[c.key] ?? ''))) };
      };
      return [{ title: 'Compare the results', board: true, text: () => p.analysis || '', demo: async (c) => {
        const table = shown();
        this.board.draw({ title: p.title, table: { ...table, rows: [] } }); this.board.show(true);
        c.look(this.board.view(), { duration: 1300 }); await c.wait(1300);
        for (let n = 1; n <= table.rows.length; n++) { this.board.draw({ title: p.title, table: { ...table, rows: table.rows.slice(0, n) } }); await c.wait(260); }
      } }];
    }
    const sheet = (o = {}) => ({ points: this.points(), groups: this.groups(), xLabel: g.xLabel, yLabel: g.yLabel, fit: g.fit === false ? null : this.fit(), curve: g.fit === false, fromOrigin: g.fromOrigin !== false, extrapolate: g.extrapolate, ...o });
    const result = () => sci(g.describe?.(this.fit(), this.ctx()));
    const line = g.line ? g.line : g.fit === false ? 'Join the points with a <b>smooth curve</b>.' : g.extrapolate ? 'Draw the <b>line of best fit</b> and carry it on past the points.' : 'Draw a straight <b>line of best fit</b>.';
    return [
      { title: 'Plot the graph', board: true, text: `<p>Plot <b>${name(g.yLabel)}</b> against <b>${name(g.xLabel)}</b>. ${line}</p>`, demo: async (c) => {
        const title = `${name(g.yLabel)} against ${name(g.xLabel)}`, n = this.points().length;
        this.board.draw({ title, graph: sheet({ shown: 0, line: 0 }) }); this.board.show(true);
        c.look(this.board.view(), { duration: 1300 }); await c.wait(1400);
        for (let k = 1; k <= n; k++) { this.board.draw({ title, graph: sheet({ shown: k, line: 0 }) }); await c.wait(n > 9 ? 90 : 170); }
        await c.wait(250);
        await this.animate(900, (k) => this.board.draw({ title, graph: sheet({ line: k }) }));
      } },
      { title: g.fit === false ? 'Read the graph' : 'Work out the answer', board: true, text: () => `<p class="answer">${result()}</p>${p.analysis || ''}`, demo: async (c) => {
        const html = result(), notes = plain(html).split(' · ');
        this.board.show(true); c.look(this.board.view(), { duration: 700 });
        const draw = (k) => this.board.draw({ title: p.title, graph: sheet(), notes: notes.slice(0, k) });
        draw(0); await c.wait(500);
        for (let k = 1; k <= notes.length; k++) { draw(k); await c.wait(700); }
        this.pins.show([{ on: this.board.top, text: headline(html), main: true }]);
      } },
    ];
  }

  /** Call fn with 0 to 1 over ms. */
  async animate(ms, fn) {
    const run = this.run, t0 = performance.now();
    for (let k = 0; k < 1;) {
      k = this.stage.rush || calm() ? 1 : Math.min(1, (performance.now() - t0) / ms);
      fn(1 - (1 - k) ** 2);
      await new Promise((r) => requestAnimationFrame(r));
      if (this.run !== run) throw new Cancelled();
    }
  }

  /** Everything on the bench, seen from this practical's usual direction. */
  wholeView() {
    const v = this.p?.view, objs = this.world.all().map((i) => i.obj);
    const dir = v ? v.position.map((x, i) => x - v.target[i]) : undefined;
    return objs.length ? this.lab.viewOf(objs, { dir, min: 0.75 }) : v || this.lab.homeView();
  }

  stop() {
    if (this.p) this.save(true);
    this.run++; // abandons any demo that is still running
    this.rewind();
    this.p = null;
    this.play.hidden = true;
  }

  save(force) {
    if (!this.p || this.watching || (!this.dirty && !force)) return;
    const bench = this.world.serialize();
    if (force && !this.dirty && !bench.items.length && this.report.empty) return;
    this.dirty = false;
    store.set(`vpl-prac-${this.p.id}`, JSON.stringify({
      at: Date.now(), mode: this.mode, index: this.index, rows: this.rows, roles: this.roles, bench, helped: this.helped, report: this.report.r,
    }));
  }

  /** Clear the bench, the table and the progress for this practical. */
  reset() {
    this.run++;
    this.instruments.close();
    if (!this.watching) store.remove(`vpl-prac-${this.p.id}`);
    this.world.clear();
    this.rewind();
    this.world.specs = false; this.world.changed('specs');
    this.report.load();
    Object.assign(this, { rows: [], roles: {}, memo: {}, index: 0, helped: 0 });
    while (this.rows.length < (this.p.table.rows || 6)) this.rows.push({});
    this.render();
  }

  setMode(m) {
    if ((m === 'demo') !== this.watching) { this.start(this.p, m); return; }
    if (this.busy) { this.run++; this.busy = this.playing = false; }
    this.mode = m;
    this.dirty = true;
    this.render();
  }

  // ---------------------------------------------------------------- context
  ctx() {
    const s = this, w = this.world, run = this.run;
    const live = () => { if (s.run !== run) throw new Cancelled(); };
    const c = {
      w, lab: this.lab, Y: w.Y,
      find: (type) => { const x = w.find(type); return x && x === w.inHand ? w.all(type).find((y) => y !== x) || null : x; }, // what's still in your hand isn't on the bench
      all: (type) => w.all(type).filter((x) => x !== w.inHand),
      item(role) { const uid = s.roles[role], it = uid !== undefined ? w.get(uid) : null; if (!it) s.lost?.add(role); return it || null; },
      /** The item playing a role: an existing one of the right type, or a new one. Moves it to (x, z) in demos. */
      role(name, type, { x, z, yaw = 0, state, move = true } = {}) {
        live();
        let it = c.item(name);
        if (!it || !w.all(type).includes(it)) {
          const taken = new Set(Object.values(s.roles));
          it = w.all(type).find((i) => !taken.has(i.uid)) || null;
        }
        if (!it) { it = w.spawn(type, { x, z, yaw, state }); s.stage.item(it); } else {
          const was = it.obj.getWorldPosition(new THREE.Vector3());
          if (state) { Object.assign(it.state, state); w.B(it).apply?.(it, w); }
          if (move && x !== undefined) { if (it.parent) w.detach(it, { drop: false }); it.yaw = yaw; w.place(it, x, z); s.stage.item(it, was); }
        }
        s.touched.add(it);
        s.roles[name] = it.uid;
        return it;
      },
      attach(child, parent, socket) { const ch = typeof child === 'string' ? c.item(child) : child, pa = typeof parent === 'string' ? c.item(parent) : parent; if (!ch || !pa) return;
        s.touched.add(ch).add(pa);
        if (ch.parent?.uid === pa.uid) return;
        const was = ch.obj.getWorldPosition(new THREE.Vector3());
        w.attach(ch, pa, socket);
        if (w.get(ch.uid)) s.stage.item(ch, was);
      },
      wire(a, ta, b, tb, color = 'red') {
        const A = typeof a === 'string' ? c.item(a) : a, B = typeof b === 'string' ? c.item(b) : b;
        if (!A || !B) return;
        s.touched.add(A).add(B);
        if (w.joined(A, ta, B, tb) && w.leads.some((l) => (l.a.uid === A.uid && l.a.id === ta) || (l.b.uid === A.uid && l.b.id === ta))) return;
        s.stage.lead(w.addLead({ uid: A.uid, id: ta }, { uid: B.uid, id: tb }, color));
      },
      set(role, key, value) { live(); const it = typeof role === 'string' ? c.item(role) : role; if (!it) return; s.touched.add(it); it.state[key] = value; w.B(it).apply?.(it, w); w.changed('state'); },
      wait: async (ms) => {
        await s.arrive();
        live();
        await new Promise((r) => setTimeout(r, ms * (s.fast ? 0.35 : s.rush ? 0.3 : 1)));
        // on a slow device the time can pass without a redraw, so make sure the meters have caught up before anything reads them
        for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
        live();
      },
      look(v, opts) { live(); const it = typeof v === 'string' ? c.item(v) : v; if (Array.isArray(v?.target) && !s.suits(v)) return; const to = [it?.obj || v, { duration: 900, ...opts }]; if (s.stage.busy) s.nextLook = to; else { s.looked = true; s.lab.focus(...to); } },
      /** Demo: measure something with the micrometer in front of the student. */
      measure: async (role, key, times = 3) => { live(); await s.arrive(); live(); await s.instruments.demoMic(c.item(role), key, times, c.wait); live(); },
      record(row) {
        live();
        for (const k in row) if (typeof row[k] === 'number') row[k] = +row[k].toPrecision(8); // no 0.30000000000000004
        // carry on with a row the student has started (such as the lengths typed in first), or take the next empty one
        const has = (r, k) => r[k] !== '' && r[k] != null;
        let at = s.rows.find((r) => filled(r) && Object.keys(row).some((k) => !has(r, k)) && Object.keys(r).every((k) => !has(r, k) || (has(row, k) && (+r[k] === +row[k] || String(r[k]).trim().toLowerCase() === String(row[k]).toLowerCase())))) || s.rows.find((r) => !filled(r));
        if (at) Object.assign(at, row); else s.rows.push(at = { ...row });
        s.shown.add(at); s.took++;
        s.evenOut();
        s.dirty = true;
        s.reading(row);
        s.renderResultsOnly();
      },
      lcd: (it) => (typeof it === 'string' ? c.item(it) : it)?.rt.lastText,
      // ------- checks
      joined: (a, ta, b, tb) => !!a && !!b && (w.joined(a, ta, b, tb) || (a.type === 'multimeter' && ta === '+' && w.joined(a, '10A', b, tb)) || (b.type === 'multimeter' && tb === '+' && w.joined(a, ta, b, '10A'))),
      attachedTo: (child, parentType, socket) => { if (!child?.parent) return null; const p = w.get(child.parent.uid); return p && (!parentType || p.type === parentType) && (!socket || child.parent.socket === socket) ? p : null; },
      /** Meter terminals connected across (in parallel with) a component's two terminals. */
      across(meter, comp, mt = ['+', '-'], ct) {
        if (!meter || !comp) return false;
        ct = ct || comp.terms.filter((t) => (t.kind || 'elec') === 'elec').slice(0, 2).map((t) => t.id);
        const m = mt.map((t) => w.net(meter, t)), k = ct.map((t) => w.net(comp, t));
        return m[0] !== m[1] && ((m[0] === k[0] && m[1] === k[1]) || (m[0] === k[1] && m[1] === k[0]));
      },
      /** a and b share a junction that nothing else (apart from voltmeters/oscilloscopes) connects to. */
      series(a, b) {
        if (!a || !b) return false;
        for (const ta of a.terms) for (const tb of b.terms) {
          const n = w.net(a, ta.id);
          if (n < 0 || n !== w.net(b, tb.id)) continue;
          const members = w.netMembers(n).filter((m) => !['voltmeter', 'oscilloscope'].includes(m.item.type) && w.B(m.item).as?.(m.item) !== 'voltmeter');
          if (members.length === 2) return true;
        }
        return false;
      },
      current: (it) => Math.abs(it?.elec?.main?.I || 0),
      get rows() { return s.derivedRows(); },
      get said() { return s.rows; }, // exactly as typed, words and all
      memo: (s.memo ||= {}),
      hanging: (it, socket = 'hook') => (it ? hangingMass(w, it, socket) : 0),
    };
    return c;
  }

  // ---------------------------------------------------------------- checks
  stepStatus(i) {
    const st = this.p.steps[i];
    if (!st.check) return null;
    try {
      const r = st.check(this.ctx());
      return r === true ? 'ok' : 'todo';
    } catch (e) { console.warn(e); return 'todo'; }
  }

  liveChecks() {
    if (!this.p || this.tab !== 'method' || this.watching) return;
    this.panel.querySelectorAll('[data-status]').forEach((el) => {
      const i = +el.dataset.status;
      el.classList.toggle('ok', this.stepStatus(i) === 'ok');
      el.classList.toggle('cur', i === this.index);
    });
    const msg = this.panel.querySelector('[data-checkmsg]');
    const st = this.p.steps[this.index];
    if (!msg || !st?.check) return;
    let r; try { r = st.check(this.ctx()); } catch { r = false; }
    // don't tell somebody off about wiring before they've connected anything in this step
    const step = `${this.p.id}|${this.mode}|${this.index}`, leads = this.world.leads.map((l) => l.id).join(); if (this.wiredAt?.[0] !== step) this.wiredAt = [step, leads];
    const pushed = this.passing === step, early = !pushed && this.wiredAt[1] === leads && typeof r === 'string' && WIRING.test(r);
    const html = r === true ? '<span class="good">That looks right.</span>' : pushed ? `<b>Not finished yet.</b> ${esc(this.better(r) || 'Finish this step, or skip it.')}` : typeof r === 'string' && !early ? esc(this.better(r)) : '';
    if (msg.innerHTML !== html) msg.innerHTML = html;
    const hint = this.panel.querySelector('[data-wirehint]'); if (hint) hint.hidden = !!this.world.leads.length;
    const next = this.panel.querySelector('[data-act="next"]'), say = pushed && r !== true ? 'Skip this step' : 'Next step';
    if (next) { next.classList.toggle('primary', r === true); if (next.textContent !== say) next.textContent = say; }
  }

  /** Say exactly what's wrong with an ammeter, if that's the trouble. */
  better(say) {
    if (typeof say !== 'string') return '';
    if (/ammeter|series|loop/i.test(say)) for (const am of this.world.all('ammeter')) { const on = this.world.bridged(am); if (on) return `Your ammeter is across the ${on.type === 'powerSupply' ? 'power supply' : on.def.name.replace(/^[A-Z](?=[a-z])/, (x) => x.toLowerCase())}. Move it into the loop, so that the current goes through it.`; }
    return say;
  }

  // ---------------------------------------------------------------- actions
  async showMe(i = this.index) {
    const st = this.p && this.steps[i];
    if (!st || this.busy) return;
    const run = this.run, t0 = performance.now();
    Object.assign(this, { busy: true, rush: false, looked: false, nextLook: null, touched: new Set() });
    this.stage.rush = !!this.fast;
    this.lost = null; this.took = 0;
    if (!this.watching) {
      this.meet();
      let stop = st.phase === 'do' && this.unready(i);
      for (let k = 0; stop && k < 8; k++) { await new Promise((r) => setTimeout(r, 200)); if (this.run !== run) return; stop = this.unready(i); } // some meters take a moment to settle
      if (stop) { this.busy = false; toast(`Show me needs the set-up finished first. ${stop}`, { action: { label: 'Go to that step', run: () => this.go(this.stuck) } }); return; }
      this.helped += 1; this.lost = new Set();
    }
    if (this.watching) {
      // to play a step again, first put the bench and the table back to how they were before it
      const was = this.before[i];
      if (!was) this.before[i] = structuredClone({ rows: this.rows, roles: this.roles, bench: this.world.serialize() });
      else {
        this.rows = structuredClone(was.rows);
        if (!st.board) { this.roles = { ...was.roles }; this.world.load(structuredClone(was.bench)); }
      }
      this.count = this.rows.filter(filled).length;
    }
    this.pins.clear(); this.readPin = null;
    if (!st.board) this.board.show(false);
    this.render();
    let failed = false;
    try {
      const doing = st.demo?.(this.ctx()); // everything up to its first pause has now been put in place
      this.aim(i);
      if (!st.board) this.stage.settle().then(() => { if (this.run === run && this.busy) this.label(i); });
      await doing;
      await this.arrive();
    } catch (e) { if (!(e instanceof Cancelled)) { console.error(e); failed = true; } }
    if (this.run !== run) return;
    if (!this.watching && (failed || this.gone().length)) this.explain(i);
    if (!st.board && !this.pins.list.length) this.label(i);
    this.busy = this.rush = false;
    this.stage.rush = !!this.fast;
    this.dirty = true;
    this.played.add(i);
    this.render();
    if (!this.watching) {
      // make sure the new apparatus is actually in the picture
      if (st.phase !== 'do' && !this.lab.inView(this.world.all().map((x) => x.obj))) this.lab.focus(this.wholeView());
      return;
    }
    if (this.queued) { this.queued = false; this.next(); return; }
    if (!this.playing) return;
    if (i === this.steps.length - 1) { this.playing = false; this.render(); return; }
    // leave long enough to read the step
    const words = this.words(st).replace(/<[^>]+>/g, ' ').split(/\s+/).length;
    await new Promise((r) => setTimeout(r, Math.max(1100, 700 + words * 240 - (performance.now() - t0))));
    if (this.run === run && this.playing && !this.busy && this.index === i) this.next();
  }

  // -------------------------------------------------- working with the student's own set-up
  /** Work out which of the student's apparatus plays each part, from what it is, what it sits on and what it's wired to. */
  meet() {
    const [parts, links] = PARTS[this.p.id] || [{}, []], w = this.world, c = this.ctx(), names = Object.keys(parts);
    const okay = (n) => { const it = w.get(this.roles[n]); return it && w.all(parts[n][0]).includes(it); };
    const open = names.filter((n) => !okay(n)); if (!open.length) return;
    for (const n of open) delete this.roles[n];
    const score = (n) => {
      const it = w.get(this.roles[n]), [, on, where] = parts[n]; let k = 0;
      if (on && it.parent && it.parent.uid === this.roles[on]) k += it.parent.socket === where ? 3 : 2;
      for (const [m, p] of Object.entries(parts)) if (p[1] === n && w.get(this.roles[m])?.parent?.uid === it.uid) k += 3;
      for (const l of links) {
        const [a, b] = l.split(' ').map((x) => x.split('.')); if (a[0] !== n && b[0] !== n) continue;
        const A = w.get(this.roles[a[0]]), B = w.get(this.roles[b[0]]);
        if (A && B && c.joined(A, a[1], B, b[1])) k += 1;
      }
      return k + (it.terms.some((t) => w.leadsAt(it, t.id).length) ? 0.5 : 0);
    };
    const types = [...new Set(open.map((n) => parts[n][0]))];
    // where there are several of a type, try every way round and keep the best fit. Twice, because each choice helps the next.
    for (let pass = 0; pass < 2; pass++) for (const type of types) {
      const mine = open.filter((n) => parts[n][0] === type), taken = new Set(names.filter((n) => !mine.includes(n)).map((n) => this.roles[n]));
      const free = w.all(type).filter((x) => !taken.has(x.uid)).slice(0, 7);
      let best = null, top = -1;
      const tryAll = (k, used) => {
        if (k === mine.length || used.length === free.length) {
          const t = mine.reduce((sum, n) => sum + (this.roles[n] !== undefined ? score(n) : 0), 0);
          if (t > top) { top = t; best = mine.map((n) => this.roles[n]); }
          return;
        }
        for (const x of free) if (!used.includes(x)) { this.roles[mine[k]] = x.uid; tryAll(k + 1, [...used, x]); delete this.roles[mine[k]]; }
      };
      for (const n of mine) delete this.roles[n];
      tryAll(0, []);
      mine.forEach((n, j) => { if (best?.[j] !== undefined) this.roles[n] = best[j]; });
    }
  }

  /** What is still wrong with the set-up before step i, in words, or nothing if it's ready. */
  unready(i) {
    const loose = PARTS[this.p.id]?.[2] || [], c = this.ctx();
    for (let k = 0; k < i; k++) {
      const st = this.p.steps[k]; if (!st.check || st.phase === 'do' || loose.includes(k)) continue;
      let r; try { r = st.check(c); } catch { r = false; }
      if (r !== true) { this.stuck = k; return `Step ${k + 1}, “${st.title}”${typeof r === 'string' ? `: ${r}` : ' isn’t done yet.'}`; }
    }
    return '';
  }

  /** Apparatus the last demo went looking for and couldn't find, by name. */
  gone() {
    const parts = PARTS[this.p.id]?.[0] || {}, names = [...(this.lost || [])].filter((n) => parts[n] && !this.world.get(this.roles[n])).map((n) => byId[parts[n][0]]?.name).filter(Boolean);
    return [...new Set(names)].map((n) => (/^[A-Z][a-z]/.test(n) ? n[0].toLowerCase() + n.slice(1) : n));
  }

  /** Show me couldn't do it: say why, and what to do about it. */
  explain(i) {
    const gone = this.gone(), stop = this.unready(i);
    toast(gone.length ? `Show me couldn’t find ${gone.map((n) => `the ${n}`).join(' or ')} on your bench. ${stop || 'Add it, then try again.'}` : `Show me couldn’t finish this step with your set-up. ${stop || 'Try “Show me” on the earlier steps first.'}`);
  }

  words(st) { return typeof st.text === 'function' ? st.text() : st.text; }

  /** Wait for everything on its way to arrive, then look wherever the demo asked to. */
  async arrive() {
    await this.stage.settle();
    if (!this.nextLook) return;
    const to = this.nextLook;
    this.nextLook = null; this.looked = true;
    if (!this.rush && !this.fast) await new Promise((r) => setTimeout(r, 450));
    this.lab.focus(...to);
  }

  /** Point the camera at what this step is about. */
  aim(i = this.index) {
    const st = this.steps[i];
    this.onAim?.();
    if (st.board) { this.lab.focus(this.board.view(), { duration: 900 }); return; }
    if (this.looked || (st.lead && !this.touched.size)) return;
    const set = this.cue(i)[3];
    if (set?.position) { this.lab.focus(set, { duration: 1000 }); return; }
    const view = typeof st.view === 'function' ? st.view(this.ctx()) : st.view;
    if (view && view !== this.p.view && this.suits(view, i)) { this.lab.focus(view, { duration: 1000 }); return; }
    const here = new Set([...this.touched].filter((it) => this.world.get(it.uid)).map((it) => it.obj).concat(this.labelled(i)));
    const wide = set === 'wide'; // something moves, or the whole set-up matters
    const objs = here.size && !wide ? [...here] : this.world.all().map((it) => it.obj);
    if (!objs.length) return;
    const v = this.p.view, d = v.position.map((x, k) => x - v.target[k]), over = objs.some((o) => o.getWorldPosition(new THREE.Vector3()).x > this.world.edges.x1);
    const a = over ? 0.6 : ROUND[i % ROUND.length]; // something hangs off the end of the bench: look from that side
    const dir = [d[0] * Math.cos(a) + d[2] * Math.sin(a), d[1], d[2] * Math.cos(a) - d[0] * Math.sin(a)];
    this.lab.focus(this.lab.viewOf(objs, { dir, min: 0.62, top: 0.62, bottom: 0.6, side: 0.84 }), { duration: 1000 });
  }

  /** The thing a label belongs to: a role in this practical, or the first one of that type. */
  who(name) { const key = name.split('@')[0], uid = this.roles[key]; return (uid !== undefined && this.world.get(uid)) || this.world.find(key); }

  labelled(i) { return Object.keys(this.cue(i)[2] || {}).map((k) => this.who(k)?.obj).filter(Boolean); }

  /** Does this view show everything the step has labels on? */
  suits(view, i = this.index) { return this.steps[i].board || (!this.cue(i)[3] && this.lab.wouldSee(view, this.labelled(i).map((o) => Pins.spots(o)), this.world.all().map((it) => this.world.ownBox(it)))); }

  label(i) {
    const pins = this.cue(i)[2] || {};
    this.pins.show(Object.entries(pins).map(([k, text]) => ({ on: () => this.who(k)?.obj, text, low: k.endsWith('@low') })));
  }

  /** Give every reading the demo took in a column the same number of decimal places, as a good table should. */
  evenOut() {
    const mine = this.rows.filter((r) => this.watching || this.shown.has(r));
    const dp = (x) => (String(x).split('.')[1] || '').length;
    for (const c of this.p.table.columns) {
      if (c.calc || c.text) continue;
      const has = mine.filter((x) => x[c.key] !== '' && x[c.key] != null && Number.isFinite(+x[c.key])), most = Math.max(0, ...has.map((x) => dp(x[c.key])));
      for (const x of has) x[c.key] = (+x[c.key]).toFixed(most);
    }
  }

  /** Columns of this practical's table that a reading in these units could go in. */
  columnsFor(unit, id) {
    if (!this.p || this.watching) return [];
    const cols = this.p.table.columns.filter((c) => !c.calc && !c.text && !c.sum && sameKind(unit, unitOf(c.label))), same = cols.filter((c) => c.key === id);
    return (same.length ? same : cols).slice(0, 4).map((c) => ({ key: c.key, label: c.label.replace(/ \(.*/, ''), unit: unitOf(c.label), as: unitOf(c.label) !== unit }));
  }

  /** Which row a new reading in this column belongs in: the one being worked on, or the next one after it. */
  rowFor(key) {
    const gap = (r) => r && (r[key] === '' || r[key] == null), first = this.rows.findIndex(gap), last = this.rows.findLastIndex(filled);
    if (last < 0) return 0;
    // several values typed down one column are the plan, so fill the others in beside them from the top
    const used = new Set(this.rows.flatMap((r) => Object.keys(r).filter((k) => r[k] !== '' && r[k] != null)));
    const planned = this.at ? this.at.run > 1 : used.size === 1 && !used.has(key);
    if (planned && first >= 0) return first;
    const at = this.at && filled(this.rows[this.at.n] || {}) ? this.at.n : last;
    if (gap(this.rows[at])) return at;
    const next = this.rows.findIndex((r, n) => n > at && gap(r));
    return next >= 0 ? next : this.rows.length;
  }
  /** Remember where the student last wrote something. */
  wrote(n, key) { const a = this.at; this.at = a?.n === n && a.key === key ? a : { n, key, run: a?.key === key && a.n === n - 1 ? a.run + 1 : 1 }; }

  /** Write a reading in the table, in the row being worked on. Returns what was written and where, for the student. */
  enter(key, v, unit) {
    const cols = this.p.table.columns, col = cols.find((c) => c.key === key), to = unitOf(col.label), text = convert(v, unit, to), n = this.rowFor(key);
    while (this.rows.length <= n) this.rows.push({});
    const by = cols.find((c) => c.key !== key && !c.calc && this.rows[n][c.key] !== '' && this.rows[n][c.key] != null), missed = this.rows.findIndex((r, k) => k < n && filled(r) && (r[key] === '' || r[key] == null));
    this.rows[n][key] = text;
    this.wrote(n, key);
    this.dirty = true; this.renderResultsOnly();
    const name = (c) => c.label.replace(/ \([^()]*\).*/, '');
    return `Added to row ${n + 1}${by ? `, beside ${name(by)} ${this.rows[n][by.key]}` : ''}: ${text}${to ? ` ${to}` : ''}.${missed >= 0 ? ` Row ${missed + 1} still has no ${name(col)}.` : ''}`;
  }

  /** Show the latest reading on the apparatus it came from. */
  reading(row) {
    const key = Object.keys(this.cue(this.index)[2] || {})[0], on = key && (() => this.who(key)?.obj);
    const text = this.p.table.columns.filter((c) => !c.calc && row[c.key] !== undefined && row[c.key] !== '').slice(0, 3).map((c) => {
      const [, name, unit] = c.label.match(/^(.*?)(?:\s*\(([^()]*)\).*)?$/), sym = name.match(/(?:^|\s)(\S{1,2})$/)?.[1];
      return `${sym && !c.text ? `${sym} = ` : ''}${row[c.key]}${unit && !c.text ? ` ${unit}` : ''}`;
    }).join(',  ');
    if (this.readPin && this.pins.list.includes(this.readPin)) this.pins.text(this.readPin, text);
    else if (on) this.readPin = this.pins.add({ on, text, main: true });
  }

  /** The big button: on to the next step, hurrying the current one along if it is still playing. */
  next() {
    if (!this.watching) { // the first press says what's missing; the second skips the step
      const step = `${this.p.id}|${this.mode}|${this.index}`;
      if (this.passing !== step && this.stepStatus(this.index) === 'todo') { this.passing = step; this.liveChecks(); this.panel.querySelector('[data-checkmsg]')?.scrollIntoView({ block: 'nearest' }); return; }
      this.passing = null; this.go(this.index + 1); return;
    }
    if (this.busy) { this.queued = this.index < this.steps.length - 1; this.rush = this.stage.rush = true; if (this.world.timeScale > 1) this.world.timeScale = Math.min(150, this.world.timeScale * 3); this.render(); return; }
    if (!this.played.has(this.index)) { this.showMe(); return; }
    if (this.index >= this.steps.length - 1) { location.hash = `#/practical/${this.p.id}/guided`; return; }
    this.go(this.index + 1);
    this.showMe();
  }

  /** Play every remaining step, or stop after this one. */
  playAll() {
    this.playing = !this.playing;
    this.render();
    if (this.playing && !this.busy) this.next();
  }

  go(i) {
    this.index = Math.max(0, Math.min(i, this.steps.length - 1));
    this.opened.clear();
    if (!this.busy) this.pins.clear();
    this.dirty = true;
    this.render();
  }

  // ---------------------------------------------------------------- render
  render() {
    if (!this.p) return;
    const { tab, panel } = this, method = tab === 'method', results = tab === 'results';
    const tabs = [['safety', 'Safety'], ['method', this.mode === 'independent' ? 'Task' : 'Method'], ['results', 'Results'], ['write', 'Write-up']];
    const body = results ? this.resultsHTML() : tab === 'safety' ? this.report.safetyHTML() : tab === 'write' ? this.report.writeHTML() : this.mode === 'independent' ? this.taskHTML() : this.stepsHTML();
    const html = `
      <div class="tabs" role="tablist">${tabs.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === tab}" data-tab="${k}">${t}</button>`).join('')}</div>
      <div class="panel-body ${method || results ? '' : 'report'}" id="prac-body">${body}</div>
      <div class="panel-foot">${method ? this.footHTML() : ''}</div>`;
    // a new tab or step gets fresh contents and a quick fade; anything else is updated in place
    const view = `${this.p.id}|${this.mode}|${this.tab}`, page = `${view}|${this.index}`;
    const turned = page !== this.shownPage;
    if (view !== this.shownView) { panel.querySelector('#prac-body')?.replaceChildren(); panel.querySelector('#prac-body')?.scrollTo(0, 0); }
    morph(panel, html);
    if (turned) {
      const body = panel.querySelector('#prac-body'), cur = method && panel.querySelector('.step.cur');
      if (cur) this.bringUp(body, cur); else body.scrollTop = 0;
      if (this.shownPage && view !== this.shownView && !calm()) body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    }
    this.shownView = view; this.shownPage = page;
    // use the wider panel only if this table doesn't fit the normal one
    if (results && this.fitsFor !== this.p.id) {
      this.fitsFor = this.p.id;
      const was = panel.classList.contains('wide'), box = panel.querySelector('.table-wrap');
      panel.classList.remove('wide');
      this.needsWide = box.scrollWidth > box.clientWidth + 1;
      panel.classList.toggle('wide', was);
    }
    const wide = results && this.needsWide;
    if (panel.classList.contains('wide') !== wide || panel.classList.contains('results') === method) {
      panel.classList.toggle('wide', wide);
      panel.classList.toggle('results', !method);
      this.onLayout?.();
    }
    if (results) { this.drawGraph(); this.tableSay(); }
    this.renderPlay();
    this.liveChecks();
    this.onChange?.();
  }

  /** Keep the current step in sight, with the one before it just showing. */
  bringUp(body, cur) {
    const top = cur.offsetTop - body.offsetTop, at = Math.max(0, top - 52);
    if (top - 52 < body.scrollTop || top + cur.offsetHeight > body.scrollTop + body.clientHeight) body.scrollTo({ top: at, behavior: calm() ? 'auto' : 'smooth' });
  }

  /** The controls under the bench while watching. */
  renderPlay() {
    const el = this.play, steps = this.steps, last = this.index >= steps.length - 1, done = this.played.has(this.index);
    el.hidden = !this.watching;
    if (el.hidden) return;
    const label = this.busy ? (last ? 'Finishing' : 'Skip ahead') : !done ? (this.index ? 'Play this step' : 'Start') : last ? 'Now do it yourself' : steps[this.index + 1].title;
    morph(el, `<button type="button" class="play-side" data-act="replay" ${this.busy || !done ? 'disabled' : ''}>Replay</button>
      <button type="button" class="play-main${this.busy ? ' busy' : ''}" data-act="next" ${this.busy && (this.rush || last) ? 'disabled' : ''}><span class="sr">${this.busy || last ? '' : 'Next step: '}</span>${esc(label)}</button>
      <button type="button" class="play-side" data-act="play" ${last && done ? 'disabled' : ''}>${this.playing ? 'Pause' : 'Play all'}</button>`);
  }

  renderResultsOnly() {
    if (this.tab !== 'results') { if (this.watching) { this.render(); const t = this.panel.querySelector('.live'); if (t) { t.scrollTop = t.scrollHeight; this.bringUp(this.panel.querySelector('#prac-body'), t.closest('.step')); } } return; }
    const body = this.panel.querySelector('#prac-body');
    if (body) { morph(body, this.resultsHTML()); this.drawGraph(); this.tableSay(); }
  }

  /** Aim, variables, safety and theory, folded away: students have already seen them on the start page. */
  briefHTML() {
    const p = this.p, v = p.variables;
    return `<details class="brief"><summary>Aim, variables and physics</summary>
      <p>${p.aim}</p>
      <dl class="vars"><dt>Change</dt><dd>${v.independent}</dd><dt>Measure</dt><dd>${v.dependent}</dd><dt>Keep the same</dt><dd>${v.control.join('; ')}</dd></dl>
      ${p.theory}</details>`;
  }

  /** The method as a list that gets ticked off, with the current step open. */
  stepsHTML() {
    const p = this.p, steps = this.steps, w = this.watching, i = this.index;
    const codes = p.specs.slice(0, 2).map((s) => `${s.board} ${s.level} ${s.code}`).join(' · ') || 'Extra practice';
    const done = w ? this.played.size : i;
    return `
      <header class="m-head"><p>${esc(codes)}</p><h2>${esc(p.title)}</h2></header>
      <div class="m-count"><b>Method</b><span>${w ? `${done} of ${steps.length}` : `Step ${i + 1} of ${steps.length}`}</span><i style="--k:${done / steps.length}"></i></div>
      <ol class="steps">${steps.map((st, k) => {
        const open = k === i || this.opened.has(k);
        return `<li class="step${k === i ? ' cur' : ''}${w && this.played.has(k) ? ' ok' : ''}"${w ? '' : ` data-status="${k}"`}${k === i ? ' aria-current="step"' : ''}>
          <button type="button" class="step-h" data-go="${k}" aria-expanded="${open}"><span class="n">${k + 1}</span><span class="t">${esc(st.title)}</span></button>
          ${open ? `<div class="step-b">${k === i ? this.stepHTML(st, k) : `<div class="step-text">${this.words(st)}</div>`}</div>` : ''}</li>`;
      }).join('')}</ol>
      ${this.briefHTML()}`;
  }

  stepHTML(st, i) {
    const w = this.watching, guided = this.mode === 'guided';
    return `<div class="step-text">${this.words(st)}</div>
      ${w && !st.board ? this.liveHTML() : ''}
      ${guided && st.hint && this.revealed.has(i) ? `<p class="hint">${st.hint}</p>` : ''}
      ${guided && WIRED.some((k) => this.p.kit.some((x) => x.id === k)) && /\bconnect/i.test(`${st.title} ${this.words(st)}`) ? `<p class="wirehint" data-wirehint ${this.world.leads.length ? 'hidden' : ''}><b>To connect a lead,</b> ${matchMedia('(pointer: coarse)').matches ? 'tap' : 'click'} one terminal, then another. The terminals are the coloured sockets on each piece of apparatus.</p>` : ''}
      ${guided ? '<p class="checkmsg" data-checkmsg data-keep aria-live="polite"></p>' : ''}
      ${guided ? `<div class="actions">
        ${st.demo ? `<button type="button" class="btn quiet" data-act="show" ${this.busy ? 'disabled' : ''}>${this.busy ? 'Showing you…' : 'Show me'}</button>` : ''}
        ${st.hint && !this.revealed.has(i) ? '<button type="button" class="btn quiet" data-act="hint">Give me a hint</button>' : ''}
        ${st.results && i < this.steps.length - 1 ? '<button type="button" class="btn quiet" data-act="results">Open the results table</button>' : ''}
      </div>` : ''}`;
  }

  /** Readings as the demo takes them. */
  liveHTML() {
    const n = this.rows.filter(filled).length;
    if (n <= (this.count ?? 0)) return '';
    const cols = this.p.table.columns, d = this.worked();
    return `<div class="live"><table class="data"><thead><tr>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr></thead>
      <tbody>${this.rows.slice(0, n).map((r, i) => `<tr>${cols.map((c) => `<td${c.calc ? ' class="calc"' : ''}>${c.calc ? d[c.key][i] : esc(r[c.key] ?? '')}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  }

  taskHTML() {
    return `<h2>Your task</h2>
      <ol class="task">${this.p.task.map((t) => `<li>${t}</li>`).join('')}</ol>
      <div id="setup-say" data-keep aria-live="polite"></div>
      ${this.briefHTML()}`;
  }

  footHTML() {
    const last = this.index >= this.steps.length - 1;
    if (this.mode === 'independent') return '<nav class="foot-nav"><button type="button" class="btn primary grow" data-act="check">Check my set-up</button></nav>';
    if (this.watching) return '<nav class="foot-nav ends"><button type="button" class="btn quiet" data-act="again">Start again</button><button type="button" class="btn quiet" data-act="mine">Do it yourself</button></nav>';
    const back = `<button type="button" class="btn" data-act="prev" ${this.index === 0 ? 'disabled' : ''}>Back</button>`;
    const next = last ? '<button type="button" class="btn primary grow" data-act="results">See the results</button>' : '<button type="button" class="btn grow" data-act="next">Next step</button>';
    return `<nav class="foot-nav" aria-label="Steps">${back}${next}</nav>`;
  }

  resultsHTML() {
    const p = this.p, cols = p.table.columns;
    const derived = this.worked();
    const head = cols.map((c) => `<th>${esc(c.label)}</th>`).join('');
    const body = this.rows.map((r, ri) => `<tr>${cols.map((c) => c.calc
      ? `<td class="calc">${derived[c.key][ri]}</td>`
      : `<td><input ${c.text ? 'class="text"' : 'inputmode="decimal"'}${!c.text && notNumber(r[c.key]) ? ' aria-invalid="true"' : ''} data-r="${ri}" data-k="${c.key}" value="${esc(r[c.key] ?? '')}" aria-label="${esc(c.label)} row ${ri + 1}"></td>`).join('')}</tr>`).join('');
    const fit = this.fit();
    return `
      <p class="muted">${this.mode === 'demo' ? 'The demo fills this in as it takes each reading.' : 'Type in your readings. The shaded columns are worked out for you.'}</p>
      <div class="table-wrap"><table class="data edit"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
      <p class="checkmsg tablesay" data-tablesay data-keep aria-live="polite" hidden></p>
      <div class="actions"><button class="btn quiet" data-act="addrow">Add a row</button><button class="btn quiet" data-act="clearrows">Clear the table</button></div>
      ${p.graph ? `<div class="graph-wrap"><canvas id="graph"></canvas><div class="fit-result">${sci(p.graph.describe?.(fit, this.ctx()))}</div></div>` : ''}
      ${p.analysis ? `<details class="brief"><summary>What the results show</summary>${p.analysis}</details>` : ''}
      ${p.evaluation ? `<details class="brief"><summary>Errors and improvements</summary>${p.evaluation}</details>` : ''}`;
  }

  /** The worked-out columns as text: { key: [one for each row] }. */
  worked() { const d = this.derivedRows(); return Object.fromEntries(this.p.table.columns.filter((c) => c.calc).map((c) => [c.key, column(d.map((r) => r[c.key]), c.dp)])); }

  derivedRows() {
    const cols = this.p.table.columns;
    return this.rows.map((r) => {
      const o = {};
      for (const c of cols) if (!c.calc) o[c.key] = r[c.key] === '' || r[c.key] === undefined ? NaN : toNumber(r[c.key]);
      for (const c of cols) if (c.calc) { try { o[c.key] = c.calc(o, this.rows.map((x) => numRow(x, cols))); } catch { o[c.key] = NaN; } }
      return o;
    });
  }

  points() {
    const g = this.p.graph;
    if (!g) return [];
    return this.derivedRows().map((r) => [r[g.x], r[g.y]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  }

  /** Several lines on one graph, if this practical has them. */
  groups() { const g = this.p.graph; return g?.split ? groupsOf(g, this.rows, this.derivedRows()) : null; }

  fit() {
    if (!this.p.graph) return null;
    if (this.p.graph.split) return this.groups().find((x) => x.fit)?.fit || null;
    const pts = this.points();
    if (pts.length < 2) return null;
    return linearFit(pts.map((p) => p[0]), pts.map((p) => p[1]));
  }

  drawGraph() {
    const g = this.p.graph;
    if (!g) return;
    const canvas = this.panel.querySelector('#graph');
    requestAnimationFrame(() => drawGraph(canvas, { points: this.points(), groups: this.groups(), xLabel: g.xLabel, yLabel: g.yLabel, fit: g.fit === false ? null : this.fit(), fromOrigin: g.fromOrigin !== false, extrapolate: g.extrapolate }));
  }

  /** One set of listeners for the whole panel, so its contents can be updated in place. */
  listen() {
    const acts = {
      next: () => this.next(),
      replay: () => { this.playing = false; this.showMe(); },
      again: () => { this.reset(); this.lab.focus(this.lab.homeView(), { duration: 700 }); this.begin(800); },
      mine: () => { location.hash = `#/practical/${this.p.id}/guided`; },
      prev: () => this.go(this.index - 1),
      hint: () => { this.revealed.add(this.index); this.helped += 1; this.render(); },
      show: () => this.showMe(),
      play: () => this.playAll(),
      results: () => this.show('results'),
      check: () => this.checkAll(),
      addrow: () => { this.rows.push({}); this.renderResultsOnly(); },
      clearrows: () => {
        const before = this.rows;
        const put = (rows) => { this.rows = rows; this.dirty = true; this.renderResultsOnly(); };
        put(before.map(() => ({})));
        toast('Table cleared.', { action: { label: 'Undo', run: () => put(before) } });
      },
    };
    const click = (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || !this.p) return;
      if (b.dataset.tab) this.show(b.dataset.tab);
      else if (b.dataset.rep) this.report.act(b);
      else if (b.dataset.start) this.report.start(b.dataset.start);
      else if (b.dataset.go) {
        const k = +b.dataset.go;
        if (!this.watching) this.go(k); else if (k !== this.index) { if (!this.opened.delete(k)) this.opened.add(k); this.render(); }
      } else acts[b.dataset.act]?.();
    };
    this.panel.addEventListener('click', click);
    this.play.addEventListener('click', click);
    document.addEventListener('keydown', (e) => {
      const a = document.activeElement;
      if (e.code !== 'Space' || e.repeat || !this.watching || !this.p || !document.querySelector('#help').hidden || (a && a !== document.body && a.tagName !== 'CANVAS')) return;
      e.preventDefault(); this.next();
    });
    this.panel.addEventListener('input', (e) => { if (e.target.dataset.r) this.typed(e.target); else if (this.p && e.target.closest('.report')) { const redraw = this.report.input(e.target); this.dirty = true; if (redraw) this.render(); } });
    this.panel.addEventListener('keydown', (e) => {
      const inp = e.target;
      if (e.key !== 'Enter' || !inp.dataset.r) return;
      const all = [...this.panel.querySelectorAll('input[data-r]')];
      const cols = all.filter((x) => x.dataset.k === inp.dataset.k);
      (cols[cols.indexOf(inp) + 1] || all[all.indexOf(inp) + 1])?.focus();
    });
  }

  typed(inp) {
    const n = +inp.dataset.r, col = this.p.table.columns.find((c) => c.key === inp.dataset.k), bad = !col.text && notNumber(inp.value);
    this.rows[n][inp.dataset.k] = inp.value.trim();
    if (inp.value.trim()) this.wrote(n, inp.dataset.k);
    inp.toggleAttribute('aria-invalid', false); if (bad) inp.setAttribute('aria-invalid', 'true');
    this.tableSay();
    this.dirty = true;
    // every row may depend on this one (e.g. extension from the first reading)
    const derived = this.worked(), cols = this.p.table.columns;
    this.panel.querySelectorAll('table.data tbody tr').forEach((row, ri) => cols.forEach((c, ci) => { if (c.calc) row.children[ci].textContent = derived[c.key][ri]; }));
    const fr = this.panel.querySelector('.fit-result');
    if (fr && this.p.graph?.describe) fr.innerHTML = sci(this.p.graph.describe(this.fit(), this.ctx()));
    this.drawGraph();
  }

  /** Point out anything in the table that isn't a number, because it gets left off the graph. */
  tableSay() {
    const el = this.panel.querySelector('[data-tablesay]'); if (!el) return;
    const cols = this.p.table.columns, out = [];
    this.rows.forEach((r, n) => cols.forEach((c) => { const why = !c.calc && !c.text && notNumber(r[c.key]); if (why) out.push(`Row ${n + 1}, ${c.label.replace(/ \([^()]*\).*/, '')}: ${why}`); }));
    // a row that was left half done, once the student has moved on to a later one
    const last = this.rows.findLastIndex(filled), need = cols.filter((c) => !c.calc && !c.text && this.rows.filter((r) => filled(r) && r[c.key] !== '' && r[c.key] != null).length >= this.rows.filter(filled).length / 2);
    this.rows.forEach((r, n) => { if (n >= last || !filled(r)) return; const gaps = need.filter((c) => r[c.key] === '' || r[c.key] == null); if (gaps.length) out.push(`Row ${n + 1} has no ${gaps.map((c) => c.label.replace(/ \([^()]*\).*/, '')).join(' or ')}.`); });
    const html = out.slice(0, 3).map(esc).join('<br>'); if (el.innerHTML !== html) el.innerHTML = html; el.hidden = !html;
  }

  show(tab) {
    if (tab === this.tab) return;
    this.tab = tab;
    this.render();
  }

  checkAll() {
    const c = this.ctx();
    const problems = [];
    for (const st of this.p.steps) {
      if (!st.check || st.phase === 'do') continue;
      let r; try { r = st.check(c); } catch { r = false; }
      if (r !== true) problems.push([st.title, this.better(r)]);
    }
    const fb = this.panel.querySelector('#setup-say');
    fb.innerHTML = problems.length
      ? `<div class="note"><b>Not quite yet.</b> Have another look at:<ul>${problems.map(([t, why]) => `<li><b>${esc(t)}.</b> ${esc(why)}</li>`).join('')}</ul></div>`
      : '<div class="note good"><b>Your set-up looks right.</b> Take your readings and record them under Results. Then do your write-up.</div>';
    fb.scrollIntoView({ block: 'nearest' });
  }
}

function numRow(r, cols) { const o = {}; for (const c of cols) o[c.key] = r[c.key] === '' || r[c.key] === undefined ? NaN : toNumber(r[c.key]); return o; }
/** A number as a student types it. 34,0 could be 34.0 or a slip for 340, so it isn't guessed at. */
function toNumber(v) { const t = String(v).trim().replace(/[−–]/g, '-').replace(/\s*[x×]\s*10\^?/i, 'e'); return /^[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t) ? parseFloat(t) : NaN; }
function notNumber(v) {
  const t = String(v ?? '').trim(); if (!t || t === '-' || Number.isFinite(toNumber(t))) return '';
  if (/^[-−+]?\d+,\d+$/.test(t)) return `“${t}” has a comma. Use a point, as in ${t.replace(',', '.')}.`;
  return /\d/.test(t) ? `type just the number, without units: “${t}” can’t be plotted.` : `“${t}” isn’t a number.`;
}
/** A worked-out column as text, with the same number of decimal places all the way down: 4.90 beside 4.88. */
function column(values, dp = 3) {
  const plainly = (v) => Number.isFinite(v) && !(Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0)), places = (v) => ((+v.toFixed(dp)).toString().split('.')[1] || '').length;
  const most = Math.max(0, ...values.filter(plainly).map(places));
  return values.map((v) => (!Number.isFinite(v) ? '' : plainly(v) ? v.toFixed(most) : v.toExponential(2)));
}
