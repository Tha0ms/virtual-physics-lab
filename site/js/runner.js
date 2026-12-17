// Runs a practical: builds its rig, shows each step, and keeps the results table and graph.
import { byId, createApparatus } from './apparatus/catalogue.js';
import { drawGraph, linearFit } from './graph.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (lvl) => `<span class="badge ${lvl === 'GCSE' ? 'gcse' : 'alevel'}">${lvl}</span>`;

export class Runner {
  constructor({ lab, panel, sidebar, toast, onExit, onApparatusClick }) {
    Object.assign(this, { lab, panel, sidebar, toast, onExit, onApparatusClick });
    this.practical = null;
  }

  start(practical, stepIndex = 0) {
    this.lab.clear();
    this.practical = practical;
    this.rows = [];
    this.visited = new Set();
    this.busy = false;
    this.lastRow = null;
    const ctx = this._ctx();
    this.state = practical.setup(ctx) || {};
    this.steps = [this._introStep(), ...practical.steps];
    this.go(Math.min(stepIndex, this.steps.length - 1));
  }

  stop() {
    this._hideBubble();
    this.practical = null;
    this.lab.clear();
  }

  _ctx() {
    const self = this;
    return {
      lab: this.lab,
      Y: this.lab.Y,
      /** Place catalogue apparatus at [x, y, z] (y relative to the bench top). */
      add(id, opts, pos = [0, 0, 0], rotY = 0) {
        const obj = createApparatus(id, opts);
        obj.position.set(pos[0], self.lab.Y + pos[1], pos[2]);
        obj.rotation.y = rotY;
        return self.lab.add(obj);
      },
      get rows() { return self.rows; },
      record(row) { return self.record(row); },
      refresh() { self.render(); },
      toast: (m) => self.toast(m),
      bubble: (text, worldPos) => self._bubble(text, worldPos),
      hideBubble: () => self._hideBubble(),
      fit: () => self.fit(),
    };
  }

  // ---------------- data ----------------
  record(row) {
    const p = this.practical;
    const key = p.results.key;
    if (key) this.rows = this.rows.filter((r) => r[key] !== row[key]);
    this.rows.push(row);
    if (key) this.rows.sort((a, b) => a[key] - b[key]);
    this.lastRow = row;
    this.render();
  }

  derived() {
    const cols = this.practical.results.columns;
    return this.rows.map((r) => {
      const out = { ...r };
      for (const c of cols) if (c.calc) out[c.key] = c.calc(out, this.rows);
      return out;
    });
  }

  fit() {
    const g = this.practical.graph;
    const rows = this.derived().filter((r) => Number.isFinite(r[g.x.key]) && Number.isFinite(r[g.y.key]));
    if (rows.length < 2) return null;
    return linearFit(rows.map((r) => r[g.x.key] * (g.x.scale || 1)), rows.map((r) => r[g.y.key] * (g.y.scale || 1)));
  }

  // ---------------- navigation ----------------
  go(i) {
    const prev = this.steps[this.index];
    prev?.onLeave?.(this.state, this._ctx());
    this._hideBubble();
    this.index = i;
    const step = this.steps[i];
    this.visited.add(i);
    const ids = step.highlight || [];
    this.lab.setHighlight(ids.flatMap((h) => (this.state[h] ? [this.state[h]] : this.lab.apparatus(h))));
    if (step.view) this.lab.focus(typeof step.view === 'function' ? step.view(this.state, this.lab) : step.view);
    step.onEnter?.(this.state, this._ctx());
    this.render();
    this.panel.scrollTop = 0;
    history.replaceState(null, '', `#/practical/${this.practical.id}/${i + 1}`);
  }

  next() { if (this.index < this.steps.length - 1) this.go(this.index + 1); }
  prev() { if (this.index > 0) this.go(this.index - 1); }

  // ---------------- rendering ----------------
  render() {
    if (!this.practical) return;
    this._renderOutline();
    this._renderPanel();
  }

  _renderOutline() {
    const p = this.practical;
    this.sidebar.innerHTML = `
      <div class="side-head">
        <button class="back-link" data-exit>&larr; All practicals</button>
        <h2>${esc(p.title)}</h2>
        <p>${p.levels.map(badge).join(' ')} ${p.reference ? esc(p.reference) : ''}</p>
      </div>
      <ol class="outline">
        ${this.steps.map((s, i) => `
          <li><button data-step="${i}" class="${i === this.index ? 'active' : ''} ${this.visited.has(i) && i !== this.index ? 'done' : ''}">
            <span class="num">${this.visited.has(i) && i !== this.index ? '&#10003;' : i + 1}</span><span>${esc(s.title)}</span>
          </button></li>`).join('')}
      </ol>`;
    this.sidebar.querySelector('[data-exit]').onclick = () => this.onExit();
    this.sidebar.querySelectorAll('[data-step]').forEach((b) => { b.onclick = () => { this.go(+b.dataset.step); document.getElementById('sidebar').classList.remove('open'); }; });
  }

  _renderPanel() {
    const p = this.practical, s = this.steps[this.index], st = this.state, ctx = this._ctx();
    const body = typeof s.body === 'function' ? s.body(st, ctx) : s.body;
    const actions = (s.actions || []).map((a, i) => {
      const enabled = !this.busy && (a.enabled ? a.enabled(st, ctx) : true);
      return `<button class="btn ${a.primary ? 'primary' : ''}" data-action="${i}" ${enabled ? '' : 'disabled'}>${esc(typeof a.label === 'function' ? a.label(st, ctx) : a.label)}</button>`;
    }).join('');
    const status = s.status ? s.status(st, ctx) : '';
    const show = s.show || [];
    const pct = ((this.index + 1) / this.steps.length) * 100;

    this.panel.innerHTML = `
      <div class="progress"><div style="width:${pct}%"></div></div>
      <div class="panel-body">
        <div class="eyebrow">${this.index === 0 ? esc(p.kicker || 'Practical') : `Step ${this.index} of ${this.steps.length - 1}`}</div>
        <h2>${esc(s.title)}</h2>
        ${body || ''}
        ${actions ? `<div class="actions">${actions}</div>` : ''}
        ${s.actions || s.status ? `<div class="status-line">${status || ''}</div>` : ''}
        ${show.includes('table') ? this._tableHTML() : ''}
        ${show.includes('graph') ? `<div class="graph-wrap"><canvas id="graph"></canvas><div class="fit-result" id="fit-result"></div></div>` : ''}
        ${s.after ? (typeof s.after === 'function' ? s.after(st, ctx) : s.after) : ''}
      </div>
      <nav class="step-nav">
        <button class="btn" data-prev ${this.index === 0 ? 'disabled' : ''}>&larr; Back</button>
        <span class="count">${this.index + 1} / ${this.steps.length}</span>
        ${this.index < this.steps.length - 1
          ? `<button class="btn primary" data-next>${this.index === 0 ? 'Start' : 'Next'} &rarr;</button>`
          : `<button class="btn primary" data-exit>Finish</button>`}
      </nav>`;

    this.panel.querySelector('[data-prev]').onclick = () => this.prev();
    this.panel.querySelector('[data-next]')?.addEventListener('click', () => this.next());
    this.panel.querySelector('[data-exit]')?.addEventListener('click', () => this.onExit());
    this.panel.querySelectorAll('[data-action]').forEach((b) => {
      b.onclick = async () => {
        const a = s.actions[+b.dataset.action];
        this.busy = true; this.render();
        try { await a.run(st, ctx); } finally { this.busy = false; this.render(); }
      };
    });
    this.panel.querySelectorAll('[data-apparatus]').forEach((b) => {
      b.onclick = () => this.onApparatusClick(b.dataset.apparatus);
    });
    if (show.includes('graph')) {
      const canvas = this.panel.querySelector('#graph');
      const g = p.graph;
      const rows = this.derived();
      const fit = this.fit();
      requestAnimationFrame(() => drawGraph(canvas, {
        points: rows.filter((r) => Number.isFinite(r[g.x.key]) && Number.isFinite(r[g.y.key]))
          .map((r) => [r[g.x.key] * (g.x.scale || 1), r[g.y.key] * (g.y.scale || 1)]),
        xLabel: g.x.label, yLabel: g.y.label, fit,
      }));
      this.panel.querySelector('#fit-result').innerHTML = g.describe ? g.describe(fit, rows) : '';
    }
  }

  _tableHTML() {
    const cols = this.practical.results.columns;
    const rows = this.derived();
    const fmt = (v, c) => (v === undefined || v === null || Number.isNaN(v) ? '—' : c.format ? c.format(v) : v);
    return `<div class="results">
      <h3>Results</h3>
      <table class="data"><thead><tr>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr></thead>
      <tbody>${rows.length ? rows.map((r) => `<tr class="${this.lastRow && r[this.practical.results.key] === this.lastRow[this.practical.results.key] ? 'new' : ''}">${cols.map((c) => `<td>${fmt(r[c.key], c)}</td>`).join('')}</tr>`).join('')
        : `<tr><td colspan="${cols.length}" style="text-align:center;color:var(--muted)">No readings yet</td></tr>`}</tbody></table>
    </div>`;
  }

  _introStep() {
    const p = this.practical;
    const chips = p.apparatus.map((a) => {
      const def = byId[a.id];
      return `<button class="chip" data-apparatus="${a.id}">${a.qty && a.qty > 1 ? `${a.qty} × ` : ''}${esc(a.label || def?.name || a.id)}</button>`;
    }).join('');
    return {
      title: 'Overview',
      view: p.overview,
      body: `
        <p class="lead">${p.aim}</p>
        <h3>Apparatus <span class="muted" style="text-transform:none;letter-spacing:0;font-weight:400">— click to find it</span></h3>
        <div class="chips">${chips}</div>
        <h3>Variables</h3>
        <div class="var-grid">
          <div class="var"><b>Independent — what you change</b>${p.variables.independent}</div>
          <div class="var dep"><b>Dependent — what you measure</b>${p.variables.dependent}</div>
          <div class="var ctl"><b>Control — what you keep the same</b>${p.variables.control.join('; ')}</div>
        </div>
        <h3>Safety</h3>
        <div class="callout safety"><ul style="margin:0;padding-left:18px">${p.safety.map((s) => `<li>${s}</li>`).join('')}</ul></div>
        ${p.theory ? `<h3>Background</h3>${p.theory}` : ''}`,
    };
  }

  // ---------------- reading bubble ----------------
  _bubble(text, worldPos) {
    this._hideBubble();
    const el = document.createElement('div');
    el.className = 'reading-bubble';
    el.textContent = text;
    document.getElementById('stage').appendChild(el);
    const place = () => {
      const s = this.lab.toScreen(worldPos);
      el.style.left = `${s.x}px`; el.style.top = `${s.y}px`;
      el.style.display = s.visible ? '' : 'none';
    };
    place();
    this._bubbleEl = el;
    this._bubbleOff = this.lab.tick(place);
  }

  _hideBubble() {
    this._bubbleOff?.();
    this._bubbleEl?.remove();
    this._bubbleEl = null; this._bubbleOff = null;
  }
}
