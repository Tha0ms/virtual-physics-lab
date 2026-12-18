// Runs a practical on top of the sandbox, at three levels of guidance:
//   demo        – the lab sets up and runs the practical step by step while you watch
//   guided      – you do each step; it ticks off when your set-up is right; hints and "Show me"
//   independent – just the aim, the kit and the results table; "Check my set-up" gives feedback
import { drawGraph, linearFit } from './graph.js';
import { hangingMass } from './sim/behaviours.js';

import { esc, toast, store, savedWork, morph } from './ui.js';

/** Thrown to abandon a demo when the student leaves or starts again. */
class Cancelled extends Error {}

export class Session {
  constructor({ world, lab, panel, onChange, onLayout, instruments }) {
    Object.assign(this, { world, lab, panel, onChange, onLayout, instruments });
    this.p = null;
    this.run = 0;
    this.tab = 'method';
    setInterval(() => this.liveChecks(), 600);
    world.on((k) => {
      if (this.p && k !== 'move') this.dirty = true;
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
    const saved = savedWork(p.id);
    this.mode = mode || saved?.mode || 'guided';
    this.index = saved?.index ?? 0;
    this.rows = saved?.rows || [];
    this.roles = saved?.roles || {};
    this.revealed = new Set();
    this.memo = {};
    this.played = new Set();
    this.tab = 'method';
    this.busy = false;
    if (saved?.bench) this.world.load(saved.bench); else this.world.clear();
    while (this.rows.length < (p.table.rows || 6)) this.rows.push({});
    this.lab.focus(this.lab.homeView(), { duration: 0 });
    this.render();
    this.onChange?.();
  }

  /** Everything on the bench, seen from this practical's usual direction. */
  wholeView() {
    const v = this.p?.view, objs = this.world.all().map((i) => i.obj);
    const dir = v ? v.position.map((x, i) => x - v.target[i]) : undefined;
    return objs.length ? this.lab.viewOf(objs, { dir, min: 0.75 }) : v || this.lab.homeView();
  }

  stop() {
    if (this.p) this.save(true);
    this.p = null;
    this.run++; // abandons any demo that is still running
    this.playing = false;
    this.busy = false;
  }

  save(force) {
    if (!this.p || (!this.dirty && !force)) return;
    const bench = this.world.serialize();
    if (force && !this.dirty && !bench.items.length) return;
    this.dirty = false;
    store.set(`vpl-prac-${this.p.id}`, JSON.stringify({
      at: Date.now(), mode: this.mode, index: this.index, rows: this.rows, roles: this.roles, bench,
    }));
  }

  /** Clear the bench, the table and the progress for this practical. */
  reset() {
    this.run++;
    this.playing = this.busy = false;
    store.remove(`vpl-prac-${this.p.id}`);
    this.world.clear();
    Object.assign(this, { rows: [], roles: {}, memo: {}, index: 0, played: new Set() });
    while (this.rows.length < (this.p.table.rows || 6)) this.rows.push({});
    this.render();
  }

  setMode(m) {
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
      find: (type) => w.find(type),
      all: (type) => w.all(type),
      item(role) { const uid = s.roles[role]; return uid !== undefined ? w.get(uid) : null; },
      /** The item playing a role: an existing one of the right type, or a new one. Moves it to (x, z) in demos. */
      role(name, type, { x, z, yaw = 0, state, move = true } = {}) {
        live();
        let it = c.item(name);
        if (!it || it.type !== type) {
          const taken = new Set(Object.values(s.roles));
          it = w.all(type).find((i) => !taken.has(i.uid)) || null;
        }
        if (!it) it = w.spawn(type, { x, z, yaw, state });
        else {
          if (state) { Object.assign(it.state, state); w.B(it).apply?.(it, w); }
          if (move && x !== undefined) { if (it.parent) w.detach(it, { drop: false }); it.yaw = yaw; w.place(it, x, z); }
        }
        s.roles[name] = it.uid;
        return it;
      },
      attach(child, parent, socket) { const ch = typeof child === 'string' ? c.item(child) : child, pa = typeof parent === 'string' ? c.item(parent) : parent; if (ch && pa && ch.parent?.uid !== pa.uid) w.attach(ch, pa, socket); },
      wire(a, ta, b, tb, color = 'red') {
        const A = typeof a === 'string' ? c.item(a) : a, B = typeof b === 'string' ? c.item(b) : b;
        if (!A || !B) return;
        if (w.joined(A, ta, B, tb) && w.leads.some((l) => (l.a.uid === A.uid && l.a.id === ta) || (l.b.uid === A.uid && l.b.id === ta))) return;
        w.addLead({ uid: A.uid, id: ta }, { uid: B.uid, id: tb }, color);
      },
      set(role, key, value) { live(); const it = typeof role === 'string' ? c.item(role) : role; if (!it) return; it.state[key] = value; w.B(it).apply?.(it, w); w.changed('state'); },
      wait: async (ms) => {
        await new Promise((r) => setTimeout(r, ms * (s.fast ? 0.35 : 1)));
        // on a slow device the time can pass without a redraw, so make sure the meters have caught up before anything reads them
        for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
        live();
      },
      look(v, opts) { live(); const it = typeof v === 'string' ? c.item(v) : v; s.lab.focus(it?.obj || v, opts); },
      /** Demo: measure something with the micrometer in front of the student. */
      measure: async (role, key, times = 3) => { live(); await s.instruments.demoMic(c.item(role), key, times, c.wait); live(); },
      record(row) {
        live();
        const empty = s.rows.find((r) => !Object.values(r).some((x) => x !== '' && x !== undefined));
        if (empty) Object.assign(empty, row); else s.rows.push({ ...row });
        s.dirty = true;
        s.renderResultsOnly();
      },
      lcd: (it) => (typeof it === 'string' ? c.item(it) : it)?.rt.lastText,
      // ------- checks
      joined: (a, ta, b, tb) => !!a && !!b && w.joined(a, ta, b, tb),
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
          const members = w.netMembers(n).filter((m) => !['voltmeter', 'oscilloscope'].includes(m.item.type));
          if (members.length === 2) return true;
        }
        return false;
      },
      current: (it) => Math.abs(it?.elec?.main?.I || 0),
      get rows() { return s.derivedRows(); },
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
    if (!this.p || this.tab !== 'method') return;
    this.panel.querySelectorAll('[data-status]').forEach((el) => {
      const i = +el.dataset.status;
      el.classList.toggle('ok', this.stepStatus(i) === 'ok');
      el.classList.toggle('cur', i === this.index);
    });
    const msg = this.panel.querySelector('[data-checkmsg]');
    const st = this.p.steps[this.index];
    if (!msg || !st?.check) return;
    let r; try { r = st.check(this.ctx()); } catch { r = false; }
    const html = r === true ? '<span class="good">That looks right.</span>' : typeof r === 'string' ? esc(r) : '';
    if (msg.innerHTML !== html) msg.innerHTML = html;
    this.panel.querySelector('[data-act="next"]')?.classList.toggle('primary', r === true);
  }

  // ---------------------------------------------------------------- actions
  async showMe(i = this.index) {
    const st = this.p?.steps[i];
    if (!st || this.busy) return;
    const run = this.run;
    this.busy = true; this.render();
    try { if (st.demo) await st.demo(this.ctx()); } catch (e) { if (!(e instanceof Cancelled)) console.error(e); }
    if (this.run !== run) return;
    this.busy = false;
    this.dirty = true;
    this.played.add(i);
    this.render();
    // after a set-up step, make sure the new apparatus is actually in the picture
    if (st.phase !== 'do' && !this.lab.inView(this.world.all().map((x) => x.obj))) this.lab.focus(this.wholeView());
  }

  /** Demo: play every remaining step. */
  async playAll() {
    if (this.playing) { this.playing = false; this.render(); return; }
    const run = this.run;
    this.playing = true;
    for (let i = this.played.has(this.index) ? this.index + 1 : this.index; i < this.p.steps.length; i++) {
      this.go(i);
      await this.showMe(i);
      if (this.run !== run) return;
      if (!this.playing) break;
      await new Promise((r) => setTimeout(r, 1100));
      if (this.run !== run || !this.playing) break;
    }
    if (this.run !== run) return;
    const finished = this.played.has(this.p.steps.length - 1);
    this.playing = false;
    if (finished) this.tab = 'results';
    this.render();
  }

  go(i) {
    this.index = Math.max(0, Math.min(i, this.p.steps.length - 1));
    const st = this.p.steps[this.index];
    // in a demo the camera goes where the action is; otherwise the student does the walking
    if (st.view && this.mode === 'demo') this.lab.focus(typeof st.view === 'function' ? st.view(this.ctx()) : st.view);
    this.dirty = true;
    this.render();
  }

  // ---------------------------------------------------------------- render
  render() {
    if (!this.p) return;
    const method = this.tab === 'method', { panel } = this;
    const html = `
      <div class="tabs" role="tablist">
        <button role="tab" aria-selected="${method}" data-tab="method">${this.mode === 'independent' ? 'Task' : 'Method'}</button>
        <button role="tab" aria-selected="${!method}" data-tab="results">Results</button>
      </div>
      <div class="panel-body" id="prac-body">${!method ? this.resultsHTML() : this.mode === 'independent' ? this.taskHTML() : this.stepHTML()}</div>
      <div class="panel-foot">${method ? this.footHTML() : ''}</div>`;
    // a new tab or step gets fresh contents and a quick fade; anything else is updated in place
    const view = `${this.p.id}|${this.mode}|${this.tab}`, page = `${view}|${this.index}`;
    const turned = page !== this.shownPage;
    if (view !== this.shownView) { panel.querySelector('#prac-body')?.replaceChildren(); panel.querySelector('#prac-body')?.scrollTo(0, 0); }
    morph(panel, html);
    if (turned) {
      const body = panel.querySelector('#prac-body');
      panel.querySelector('.all-steps')?.removeAttribute('open');
      body.scrollTop = 0;
      if (this.shownPage && !matchMedia('(prefers-reduced-motion: reduce)').matches) body.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
    }
    this.shownView = view; this.shownPage = page;
    // use the wider panel only if this table doesn't fit the normal one
    if (!method && this.fitsFor !== this.p.id) {
      this.fitsFor = this.p.id;
      const was = panel.classList.contains('wide'), box = panel.querySelector('.table-wrap');
      panel.classList.remove('wide');
      this.needsWide = box.scrollWidth > box.clientWidth + 1;
      panel.classList.toggle('wide', was);
    }
    const wide = !method && this.needsWide;
    if (panel.classList.contains('wide') !== wide || panel.classList.contains('results') === method) {
      panel.classList.toggle('wide', wide);
      panel.classList.toggle('results', !method);
      this.onLayout?.();
    }
    if (!method) this.drawGraph();
    this.liveChecks();
    this.onChange?.();
  }

  renderResultsOnly() {
    if (this.tab !== 'results') return;
    const body = this.panel.querySelector('#prac-body');
    if (body) { morph(body, this.resultsHTML()); this.drawGraph(); }
  }

  /** Aim, variables, safety and theory, folded away: students have already seen them on the start page. */
  briefHTML() {
    const p = this.p, v = p.variables;
    return `<details class="brief"><summary>Aim, variables and physics</summary>
      <p>${p.aim}</p>
      <dl class="vars"><dt>Change</dt><dd>${v.independent}</dd><dt>Measure</dt><dd>${v.dependent}</dd><dt>Keep the same</dt><dd>${v.control.join('; ')}</dd></dl>
      ${p.theory}</details>`;
  }

  stepHTML() {
    const p = this.p, i = this.index, st = p.steps[i], guided = this.mode === 'guided';
    return `
      <details class="all-steps"><summary>Step ${i + 1} of ${p.steps.length}</summary>
        <ol>${p.steps.map((x, k) => `<li><button data-go="${k}" data-status="${k}">${esc(x.title)}</button></li>`).join('')}</ol></details>
      <div class="dots" aria-hidden="true">${p.steps.map((_, k) => `<i data-status="${k}"></i>`).join('')}</div>
      <h2>${esc(st.title)}</h2>
      <div class="step-text">${st.text}</div>
      ${guided && st.hint && this.revealed.has(i) ? `<p class="hint">${st.hint}</p>` : ''}
      ${guided ? '<p class="checkmsg" data-checkmsg data-keep aria-live="polite"></p>' : ''}
      ${guided ? `<div class="actions">
        ${st.hint && !this.revealed.has(i) ? '<button class="btn quiet" data-act="hint">Give me a hint</button>' : ''}
        ${st.demo ? `<button class="btn quiet" data-act="show" ${this.busy ? 'disabled' : ''}>${this.busy ? 'Showing you…' : 'Show me'}</button>` : ''}
      </div>` : ''}
      ${st.results && i < p.steps.length - 1 ? '<p><button class="btn" data-act="results">Open the results table</button></p>' : ''}
      ${this.briefHTML()}`;
  }

  taskHTML() {
    return `<h2>Your task</h2>
      <ol class="task">${this.p.task.map((t) => `<li>${t}</li>`).join('')}</ol>
      <div id="feedback" data-keep aria-live="polite"></div>
      ${this.briefHTML()}`;
  }

  footHTML() {
    const last = this.index >= this.p.steps.length - 1;
    if (this.mode === 'independent') return '<nav class="foot-nav"><button class="btn primary grow" data-act="check">Check my set-up</button></nav>';
    const back = `<button class="btn" data-act="prev" ${this.index === 0 || this.playing ? 'disabled' : ''}>Back</button>`;
    const next = last ? '<button class="btn primary grow" data-act="results">See the results</button>' : '<button class="btn grow" data-act="next">Next step</button>';
    if (this.mode !== 'demo') return `<nav class="foot-nav" aria-label="Steps">${back}${next}</nav>`;
    if (this.playing) return `<nav class="foot-nav" aria-label="Steps">${back}<button class="btn grow" data-act="play">Pause after this step</button></nav>`;
    const main = this.busy ? '<button class="btn primary grow" disabled>Playing…</button>'
      : this.played.has(this.index) ? next.replace('btn grow', 'btn primary grow') : '<button class="btn primary grow" data-act="show">Play this step</button>';
    return `<nav class="foot-nav" aria-label="Steps">${back}${main}${last && this.played.has(this.index) ? '' : `<button class="btn" data-act="play" ${this.busy ? 'disabled' : ''}>Play all</button>`}</nav>`;
  }

  resultsHTML() {
    const p = this.p, cols = p.table.columns;
    const derived = this.derivedRows();
    const head = cols.map((c) => `<th>${esc(c.label)}</th>`).join('');
    const body = this.rows.map((r, ri) => `<tr>${cols.map((c) => c.calc
      ? `<td class="calc">${fmtNum(derived[ri][c.key], c.dp)}</td>`
      : `<td><input ${c.text ? 'class="text"' : 'inputmode="decimal"'} data-r="${ri}" data-k="${c.key}" value="${esc(r[c.key] ?? '')}" aria-label="${esc(c.label)} row ${ri + 1}"></td>`).join('')}</tr>`).join('');
    const fit = this.fit();
    return `
      <p class="muted">${this.mode === 'demo' ? 'The demo fills this in as it takes each reading.' : 'Type in your readings. The shaded columns are worked out for you.'}</p>
      <div class="table-wrap"><table class="data edit"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
      <div class="actions"><button class="btn quiet" data-act="addrow">Add a row</button><button class="btn quiet" data-act="clearrows">Clear the table</button></div>
      ${p.graph ? `<div class="graph-wrap"><canvas id="graph"></canvas><div class="fit-result">${p.graph.describe ? p.graph.describe(fit, this.ctx()) : ''}</div></div>` : ''}
      ${p.analysis ? `<details class="brief"><summary>What the results show</summary>${p.analysis}</details>` : ''}
      ${p.evaluation ? `<details class="brief"><summary>Errors and improvements</summary>${p.evaluation}</details>` : ''}`;
  }

  derivedRows() {
    const cols = this.p.table.columns;
    return this.rows.map((r) => {
      const o = {};
      for (const c of cols) if (!c.calc) o[c.key] = r[c.key] === '' || r[c.key] === undefined ? NaN : parseFloat(r[c.key]);
      for (const c of cols) if (c.calc) { try { o[c.key] = c.calc(o, this.rows.map((x) => numRow(x, cols))); } catch { o[c.key] = NaN; } }
      return o;
    });
  }

  points() {
    const g = this.p.graph;
    if (!g) return [];
    return this.derivedRows().map((r) => [r[g.x], r[g.y]]).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  }

  fit() {
    if (!this.p.graph) return null;
    const pts = this.points();
    if (pts.length < 2) return null;
    return linearFit(pts.map((p) => p[0]), pts.map((p) => p[1]));
  }

  drawGraph() {
    const g = this.p.graph;
    if (!g) return;
    const canvas = this.panel.querySelector('#graph');
    requestAnimationFrame(() => drawGraph(canvas, { points: this.points(), xLabel: g.xLabel, yLabel: g.yLabel, fit: g.fit === false ? null : this.fit(), fromOrigin: g.fromOrigin !== false, extrapolate: g.extrapolate }));
  }

  /** One set of listeners for the whole panel, so its contents can be updated in place. */
  listen() {
    const acts = {
      next: () => this.go(this.index + 1),
      prev: () => this.go(this.index - 1),
      hint: () => { this.revealed.add(this.index); this.render(); },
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
    this.panel.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b || b.disabled || !this.p) return;
      if (b.dataset.tab) this.show(b.dataset.tab);
      else if (b.dataset.go) this.go(+b.dataset.go);
      else acts[b.dataset.act]?.();
    });
    this.panel.addEventListener('input', (e) => { if (e.target.dataset.r) this.typed(e.target); });
    this.panel.addEventListener('keydown', (e) => {
      const inp = e.target;
      if (e.key !== 'Enter' || !inp.dataset.r) return;
      const all = [...this.panel.querySelectorAll('input[data-r]')];
      const cols = all.filter((x) => x.dataset.k === inp.dataset.k);
      (cols[cols.indexOf(inp) + 1] || all[all.indexOf(inp) + 1])?.focus();
    });
  }

  typed(inp) {
    this.rows[+inp.dataset.r][inp.dataset.k] = inp.value.trim();
    this.dirty = true;
    // every row may depend on this one (e.g. extension from the first reading)
    const derived = this.derivedRows(), cols = this.p.table.columns;
    this.panel.querySelectorAll('table.data tbody tr').forEach((row, ri) => cols.forEach((c, ci) => { if (c.calc) row.children[ci].textContent = fmtNum(derived[ri][c.key], c.dp); }));
    const fr = this.panel.querySelector('.fit-result');
    if (fr && this.p.graph?.describe) fr.innerHTML = this.p.graph.describe(this.fit(), this.ctx());
    this.drawGraph();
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
      const r = st.check(c);
      if (r !== true) problems.push(st.title);
    }
    const fb = this.panel.querySelector('#feedback');
    fb.innerHTML = problems.length
      ? `<div class="note"><b>Not quite yet.</b> Have another look at:<ul>${problems.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
      : '<div class="note good"><b>Your set-up looks right.</b> Take your readings and record them under Results.</div>';
    fb.scrollIntoView({ block: 'nearest' });
  }
}

function numRow(r, cols) { const o = {}; for (const c of cols) o[c.key] = r[c.key] === '' || r[c.key] === undefined ? NaN : parseFloat(r[c.key]); return o; }
function fmtNum(v, dp = 3) { if (!Number.isFinite(v)) return ''; return Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(2) : (+v.toFixed(dp)).toString(); }
