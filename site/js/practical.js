// Runs a practical on top of the sandbox, at three levels of guidance:
//   demo        – the lab sets up and runs the practical step by step while you watch
//   guided      – you do each step; it ticks off when your set-up is right; hints and "Show me"
//   independent – just the aim, the kit and the results table; "Check my set-up" gives feedback
import * as THREE from 'three';
import { byId } from './apparatus/catalogue.js';
import { drawGraph, linearFit } from './graph.js';
import { hangingMass } from './sim/behaviours.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (l) => `<span class="badge ${l === 'GCSE' ? 'gcse' : 'alevel'}">${l}</span>`;
export const MODES = [
  ['demo', 'Demo', 'Watch it done'],
  ['guided', 'Guided', 'Step by step with help'],
  ['independent', 'Independent', 'Do it yourself'],
];

export class Session {
  constructor({ world, lab, panel, interact, toast, onExit, onChange }) {
    Object.assign(this, { world, lab, panel, interact, toast, onExit, onChange });
    this.p = null;
    this.tab = 'method';
    setInterval(() => this.liveChecks(), 600);
    world.on((k) => { if (this.p && k !== 'move') this.dirty = true; });
    setInterval(() => this.save(), 2500);
  }

  // ------------------------------------------------------------- lifecycle
  start(p, mode) {
    this.stop();
    this.p = p;
    const saved = safeParse(localStorage.getItem(`vpl-prac-${p.id}`));
    this.mode = mode || saved?.mode || 'guided';
    this.index = saved?.index ?? 0;
    this.rows = saved?.rows || [];
    this.roles = saved?.roles || {};
    this.revealed = new Set();
    this.memo = {};
    this.tab = 'method';
    this.busy = false;
    if (saved?.bench) this.world.load(saved.bench); else this.world.clear();
    while (this.rows.length < (p.table.rows || 6)) this.rows.push({});
    this.lab.focus(p.view || this.lab.homeView());
    this.render();
    this.onChange?.();
  }

  stop() {
    if (this.p) this.save(true);
    this.p = null;
    this.playing = false;
  }

  reset() {
    localStorage.removeItem(`vpl-prac-${this.p.id}`);
    this.world.clear();
    this.rows = [];
    this.roles = {};
    this.index = 0;
    while (this.rows.length < (this.p.table.rows || 6)) this.rows.push({});
    this.render();
  }

  save(force) {
    if (!this.p || (!this.dirty && !force)) return;
    this.dirty = false;
    try {
      localStorage.setItem(`vpl-prac-${this.p.id}`, JSON.stringify({
        mode: this.mode, index: this.index, rows: this.rows, roles: this.roles, bench: this.world.serialize(),
      }));
    } catch { /* storage full: ignore */ }
  }

  setMode(m) {
    this.mode = m;
    this.dirty = true;
    this.render();
  }

  // ---------------------------------------------------------------- context
  ctx() {
    const s = this, w = this.world;
    const c = {
      w, lab: this.lab, Y: w.Y,
      find: (type) => w.find(type),
      all: (type) => w.all(type),
      item(role) { const uid = s.roles[role]; return uid !== undefined ? w.get(uid) : null; },
      /** The item playing a role: an existing one of the right type, or a new one. Moves it to (x, z) in demos. */
      role(name, type, { x, z, yaw = 0, state, move = true } = {}) {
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
      set(role, key, value) { const it = typeof role === 'string' ? c.item(role) : role; if (!it) return; it.state[key] = value; w.B(it).apply?.(it, w); w.changed('state'); },
      wait: (ms) => new Promise((r) => setTimeout(r, ms * (s.fast ? 0.35 : 1))),
      look(v, opts) { const it = typeof v === 'string' ? c.item(v) : v; s.lab.focus(it?.obj || v, opts); },
      record(row) {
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
      const s = this.stepStatus(i);
      el.className = `st ${s === 'ok' ? 'ok' : i === this.index ? 'cur' : ''}`;
      el.innerHTML = s === 'ok' ? '&#10003;' : String(i + 1);
    });
    const cur = this.panel.querySelector('[data-checkmsg]');
    if (cur && this.mode === 'guided') {
      const st = this.p.steps[this.index];
      if (st?.check) {
        const r = st.check(this.ctx());
        cur.innerHTML = r === true ? '<span class="ok-text">✓ Done — that looks right.</span>' : typeof r === 'string' ? `<span class="muted">${esc(r)}</span>` : '';
      }
    }
  }

  // ---------------------------------------------------------------- actions
  async showMe(i = this.index) {
    const st = this.p.steps[i];
    if (!st?.demo || this.busy) return;
    this.busy = true; this.render();
    try { await st.demo(this.ctx()); } catch (e) { console.error(e); }
    this.busy = false;
    this.dirty = true;
    this.render();
  }

  async playAll() {
    if (this.playing) { this.playing = false; return; }
    this.playing = true;
    this.render();
    for (let i = this.index; i < this.p.steps.length && this.playing; i++) {
      this.index = i; this.render();
      await this.showMe(i);
      await new Promise((r) => setTimeout(r, 900));
    }
    this.playing = false;
    this.render();
  }

  go(i) {
    this.index = Math.max(0, Math.min(i, this.p.steps.length - 1));
    const st = this.p.steps[this.index];
    if (st.view) this.lab.focus(typeof st.view === 'function' ? st.view(this.ctx()) : st.view);
    this.dirty = true;
    this.render();
  }

  // ---------------------------------------------------------------- render
  render() {
    if (!this.p) return;
    const p = this.p;
    const modeBtns = MODES.map(([k, label, sub]) => `<button class="${this.mode === k ? 'on' : ''}" data-mode="${k}" title="${sub}">${label}</button>`).join('');
    this.panel.innerHTML = `
      <div class="prac-head">
        <div class="eyebrow">${esc(p.spec || 'Practical')}</div>
        <h2>${esc(p.title)}</h2>
        <div class="badges">${p.levels.map(badge).join('')}</div>
        <div class="seg" role="group" aria-label="How much help">${modeBtns}</div>
        <div class="tabs"><button class="${this.tab === 'method' ? 'on' : ''}" data-tab="method">${this.mode === 'independent' ? 'Task' : 'Method'}</button><button class="${this.tab === 'results' ? 'on' : ''}" data-tab="results">Results &amp; analysis</button></div>
      </div>
      <div class="panel-body" id="prac-body">${this.tab === 'method' ? this.methodHTML() : this.resultsHTML()}</div>
      ${this.tab === 'method' && this.mode !== 'independent' ? this.navHTML() : ''}`;
    this.bind();
    if (this.tab === 'results') this.drawGraph();
    this.liveChecks();
  }

  renderResultsOnly() {
    if (this.tab === 'results') {
      const body = this.panel.querySelector('#prac-body');
      if (body) { body.innerHTML = this.resultsHTML(); this.bindResults(); this.drawGraph(); }
    }
  }

  overviewHTML() {
    const p = this.p;
    return `
      <p class="lead">${p.aim}</p>
      <h3>Apparatus</h3>
      <div class="chips">${p.kit.map((k) => `<span class="chip">${k.qty > 1 ? `${k.qty} × ` : ''}${esc(byId[k.id]?.name || k.id)}</span>`).join('')}</div>
      <p class="muted small">Take these from the <b>Apparatus</b> list on the left (they're at the top, under <i>Your kit</i>).</p>
      ${p.variables ? `<h3>Variables</h3>
      <div class="var-grid">
        <div class="var"><b>Independent</b>${p.variables.independent}</div>
        <div class="var dep"><b>Dependent</b>${p.variables.dependent}</div>
        <div class="var ctl"><b>Control</b>${p.variables.control.join('; ')}</div>
      </div>` : ''}
      <h3>Safety</h3>
      <div class="callout safety"><ul style="margin:0;padding-left:18px">${p.safety.map((s) => `<li>${s}</li>`).join('')}</ul></div>
      ${p.theory ? `<details class="theory"><summary>The physics</summary>${p.theory}</details>` : ''}`;
  }

  methodHTML() {
    const p = this.p;
    if (this.mode === 'independent') {
      return `${this.overviewHTML()}
        <h3>Your task</h3>
        <ol>${p.task.map((t) => `<li>${t}</li>`).join('')}</ol>
        <div class="actions"><button class="btn primary" data-act="check">Check my set-up</button><button class="btn" data-act="results">Record results &rarr;</button></div>
        <div id="feedback"></div>
        <p class="muted small">Stuck? Switch to <a href="#" data-mode-link="guided">Guided</a> for step-by-step help.</p>`;
    }
    const steps = p.steps.map((st, i) => {
      const cur = i === this.index;
      return `<li class="step ${cur ? 'current' : ''}">
        <button class="step-head" data-go="${i}"><span data-status="${i}" class="st">${i + 1}</span><span>${esc(st.title)}</span></button>
        ${cur ? `<div class="step-body">
          ${st.text}
          ${this.mode === 'guided' && st.hint ? (this.revealed.has(i) ? `<div class="callout tip"><strong>Hint</strong>${st.hint}</div>` : '') : ''}
          ${this.mode === 'guided' ? '<div class="checkmsg" data-checkmsg></div>' : ''}
          <div class="actions">
            ${this.mode === 'demo' ? (st.demo ? `<button class="btn primary" data-act="show" ${this.busy ? 'disabled' : ''}>▶ Do this step</button>` : '') : ''}
            ${this.mode === 'guided' && st.hint && !this.revealed.has(i) ? '<button class="btn" data-act="hint">Hint</button>' : ''}
            ${this.mode === 'guided' && st.demo ? `<button class="btn" data-act="show" ${this.busy ? 'disabled' : ''}>Show me</button>` : ''}
            ${st.results ? '<button class="btn" data-act="results">Results table &rarr;</button>' : ''}
          </div>
        </div>` : ''}
      </li>`;
    }).join('');
    return `
      ${this.index === 0 ? `<details class="overview" open><summary>Aim, apparatus, variables and safety</summary>${this.overviewHTML()}</details>` : `<details class="overview"><summary>Aim, apparatus, variables and safety</summary>${this.overviewHTML()}</details>`}
      ${this.mode === 'demo' ? `<div class="callout tip"><strong>Demo mode</strong>Press <b>▶ Do this step</b> to watch each step, or <a href="#" data-act="play">${this.playing ? 'stop' : 'play the whole practical'}</a>. You can pause and look around at any time.</div>` : ''}
      <ol class="steps">${steps}</ol>`;
  }

  navHTML() {
    const last = this.index >= this.p.steps.length - 1;
    return `<nav class="step-nav">
      <button class="btn" data-act="prev" ${this.index === 0 ? 'disabled' : ''}>&larr; Back</button>
      <span class="count">${this.index + 1} / ${this.p.steps.length}</span>
      ${last ? '<button class="btn primary" data-act="results">Results &rarr;</button>' : '<button class="btn primary" data-act="next">Next &rarr;</button>'}
    </nav>`;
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
      <p class="muted small">${this.mode === 'demo' ? 'In demo mode the readings are filled in for you as each step runs.' : 'Type in your readings from the instruments. Grey columns are calculated for you.'}</p>
      <div class="table-wrap"><table class="data edit"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>
      <div class="actions"><button class="btn sm" data-act="addrow">+ Add row</button><button class="btn sm" data-act="clearrows">Clear table</button></div>
      ${p.graph ? `<div class="graph-wrap"><canvas id="graph"></canvas><div class="fit-result">${p.graph.describe ? p.graph.describe(fit, this.ctx()) : ''}</div></div>` : ''}
      ${p.analysis ? `<h3>Analysis</h3>${p.analysis}` : ''}
      ${p.evaluation ? `<details class="theory"><summary>Evaluation — errors and improvements</summary>${p.evaluation}</details>` : ''}
      <div class="actions"><button class="btn" data-act="tomethod">&larr; Back to the method</button></div>`;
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

  bind() {
    const q = (sel) => this.panel.querySelectorAll(sel);
    q('[data-mode]').forEach((b) => { b.onclick = () => this.setMode(b.dataset.mode); });
    q('[data-mode-link]').forEach((b) => { b.onclick = (e) => { e.preventDefault(); this.setMode(b.dataset.modeLink); }; });
    q('[data-tab]').forEach((b) => { b.onclick = () => { this.tab = b.dataset.tab; this.render(); }; });
    q('[data-go]').forEach((b) => { b.onclick = () => this.go(+b.dataset.go); });
    const act = (name, fn) => q(`[data-act="${name}"]`).forEach((b) => { b.onclick = (e) => { e.preventDefault(); fn(); }; });
    act('next', () => this.go(this.index + 1));
    act('prev', () => this.go(this.index - 1));
    act('hint', () => { this.revealed.add(this.index); this.render(); });
    act('show', () => this.showMe());
    act('play', () => this.playAll());
    act('results', () => { this.tab = 'results'; this.render(); });
    act('tomethod', () => { this.tab = 'method'; this.render(); });
    act('check', () => this.checkAll());
    this.bindResults();
  }

  bindResults() {
    const q = (sel) => this.panel.querySelectorAll(sel);
    q('input[data-r]').forEach((inp) => {
      inp.oninput = () => {
        this.rows[+inp.dataset.r][inp.dataset.k] = inp.value.trim();
        this.dirty = true;
        const derived = this.derivedRows();
        const cols = this.p.table.columns;
        const tr = inp.closest('tr');
        cols.forEach((c, ci) => { if (c.calc) tr.children[ci].textContent = fmtNum(derived[+inp.dataset.r][c.key], c.dp); });
        // other rows may depend on this one (e.g. extension from the first reading)
        this.panel.querySelectorAll('table.data tbody tr').forEach((row, ri) => cols.forEach((c, ci) => { if (c.calc) row.children[ci].textContent = fmtNum(derived[ri][c.key], c.dp); }));
        const fr = this.panel.querySelector('.fit-result');
        if (fr && this.p.graph?.describe) fr.innerHTML = this.p.graph.describe(this.fit(), this.ctx());
        this.drawGraph();
      };
      inp.onkeydown = (e) => {
        if (e.key !== 'Enter') return;
        const all = [...this.panel.querySelectorAll('input[data-r]')];
        const i = all.indexOf(inp);
        const cols = all.filter((x) => x.dataset.k === inp.dataset.k);
        const next = cols[cols.indexOf(inp) + 1] || all[i + 1];
        next?.focus();
      };
    });
    const act = (name, fn) => q(`[data-act="${name}"]`).forEach((b) => { b.onclick = (e) => { e.preventDefault(); fn(); }; });
    act('addrow', () => { this.rows.push({}); this.renderResultsOnly(); });
    act('clearrows', () => { if (confirm('Clear all the readings in the table?')) { this.rows = this.rows.map(() => ({})); this.dirty = true; this.renderResultsOnly(); } });
    act('tomethod', () => { this.tab = 'method'; this.render(); });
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
      ? `<div class="callout safety"><strong>Not quite yet</strong>Have another look at:<ul style="margin:4px 0 0;padding-left:18px">${problems.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`
      : '<div class="callout ok"><strong>Your set-up looks right</strong>Now take your readings and record them in the results table.</div>';
  }
}

function numRow(r, cols) { const o = {}; for (const c of cols) o[c.key] = r[c.key] === '' || r[c.key] === undefined ? NaN : parseFloat(r[c.key]); return o; }
function fmtNum(v, dp = 3) { if (!Number.isFinite(v)) return ''; return Math.abs(v) >= 1e5 || (Math.abs(v) < 1e-3 && v !== 0) ? v.toExponential(2) : (+v.toFixed(dp)).toString(); }
function safeParse(s) { try { return JSON.parse(s); } catch { return null; } }

export { THREE };
