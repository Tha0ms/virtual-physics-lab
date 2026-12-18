// The lab: the 3D bench with a kit tray, stock room, tools, and (for practicals) the guide.
import { Lab } from './lab.js';
import { APPARATUS, CATEGORIES, byId, createApparatus } from './apparatus/catalogue.js';
import { World, LEAD_COLOURS } from './sim/world.js';
import { Interact } from './sim/interact.js';
import { Inspector } from './sim/inspector.js';
import { byPracticalId } from './practicals/index.js';
import { Session } from './practical.js';
import { $, $$, esc, parse, store, toast, picture } from './ui.js';

const SANDBOX_KEY = 'vpl-bench-sandbox';
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

export class LabScreen {
  constructor() {
    this.mode = null; // 'sandbox' | 'practical'
    this.search = '';
    try {
      this.lab = new Lab($('#viewport'));
    } catch (err) {
      $('#loading').innerHTML = '<p>Your browser could not start 3D graphics. Update your browser, or turn on hardware acceleration in its settings, then reload this page.</p>';
      throw err;
    }
    const lab = this.lab;
    lab.picking = false;
    const world = (this.world = new World(lab));
    this.inspector = new Inspector($('#float-card'), { world, lab, interact: null });
    this.interact = this.inspector.interact = new Interact(lab, world, {
      onSelect: (sel) => { if (sel) this.closeStock(); this.inspector.show(sel); },
      onHover: (hit, e) => this.tooltip(hit, e),
      toast,
      onWiring: (w) => this.wireBar(w),
    });
    this.session = new Session({ world, lab, panel: $('#panel'), onChange: () => this.tray(), onLayout: () => this.layout() });
    lab.onResize = () => this.layout(false);
    window.__lab = lab; window.__world = world; window.__session = this.session; // for debugging

    world.on((kind, msg) => {
      if (kind === 'warn') toast(msg, { ms: 6500 });
      if (kind === 'info') toast(msg, { ms: 5000 });
      if (kind === 'items') { clearTimeout(this.trayTimer); this.trayTimer = setTimeout(() => this.tray(), 40); }
      if (this.mode === 'sandbox' && kind !== 'warn') { clearTimeout(this.saveTimer); this.saveTimer = setTimeout(() => this.saveSandbox(), 800); }
    });
    addEventListener('beforeunload', () => this.save());
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });

    this.tools();
    this.quality();
    $('#btn-guide').onclick = () => this.guide(!$('#lab').classList.contains('with-guide'));
    $('#mode-select').onchange = (e) => { history.replaceState(history.state, '', `#/practical/${this.session.p.id}/${e.target.value}`); this.session.setMode(e.target.value); this.tray(); if (!this.lab.inView(this.world.all().map((i) => i.obj))) this.lab.focus(this.session.wholeView()); };
    $('#stage').addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) this.closeMenus(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.closeMenus(); this.closeStock(); } });
    setTimeout(() => $('#loading').classList.add('gone'), 250);
  }

  // ------------------------------------------------------------- lifecycle
  enter() { this.interact.enabled = true; this.lab.setActive(true); }

  leave() {
    this.save();
    this.session.stop();
    this.mode = null;
    this.interact.cancelWiring();
    this.interact.select(null);
    this.interact.enabled = false;
    this.closeStock();
    this.setSpeed(1);
    this.lab.setActive(false);
  }

  save() { if (this.mode === 'sandbox') this.saveSandbox(); else this.session.save(true); }
  saveSandbox() { if (this.mode === 'sandbox') store.set(SANDBOX_KEY, JSON.stringify(this.world.serialize())); }

  sandbox() {
    if (this.mode === 'sandbox') return;
    if (this.mode) { this.save(); this.session.stop(); }
    this.interact.select(null);
    this.setSpeed(1);
    this.closeStock();
    this.mode = null; // don't save while loading
    this.world.load(parse(store.get(SANDBOX_KEY)));
    this.mode = 'sandbox';
    this.guide(false, false);
    this.lab.focus(this.session.wholeView(), { duration: 0 });
    $('#crumbs').innerHTML = '<a href="#/" class="up">Back</a><b aria-current="page">Sandbox</b>';
    $('#help-level').hidden = true;
    $('#btn-guide').hidden = true;
    this.tray();
  }

  async practical(id, mode) {
    const p = byPracticalId[id];
    if (!p) return null;
    if (this.mode === 'practical' && this.session.p === p) { if (mode !== this.session.mode) this.session.setMode(mode); $('#mode-select').value = mode; this.tray(); return p; }
    this.save();
    this.interact.select(null);
    this.closeStock();
    this.setSpeed(1);
    this.mode = 'practical';
    $('#crumbs').innerHTML = `<a href="#/practical/${p.id}" class="up">Back</a><a href="#/practicals">Practicals</a><span aria-hidden="true">/</span><a href="#/practical/${p.id}" class="here">${esc(p.title)}</a>`;
    $('#help-level').hidden = false;
    $('#mode-select').value = mode;
    $('#btn-guide').hidden = false;
    this.guide(true, false);
    this.session.start(p, mode);
    this.tray();
    this.warm(p.kit.map((k) => k.id));
    return p;
  }

  /** If a new item landed out of sight (or behind the tray), pull the camera back to show everything. */
  reveal(it) { if (it && !this.lab.inView([it.obj])) this.lab.focus(this.session.wholeView()); }

  guide(show, animate = true) {
    const el = $('#lab');
    if (!animate) el.classList.add('still');
    el.classList.toggle('with-guide', show);
    this.layout(animate);
    if (!animate) { el.offsetWidth; el.classList.remove('still'); } // eslint-disable-line no-unused-expressions
    const b = $('#btn-guide');
    b.textContent = show ? 'Hide guide' : 'Show guide';
    b.setAttribute('aria-expanded', show);
  }

  /** Tell the camera and the floating controls how much of the bench the guide covers. */
  layout(animate = true) {
    const el = $('#lab'), panel = $('#panel'), on = el.classList.contains('with-guide');
    const sheet = matchMedia('(max-width: 900px)').matches;
    const r = on && !sheet ? panel.offsetWidth : 0, b = on && sheet ? panel.offsetHeight : 0;
    el.style.setProperty('--ir', `${r}px`);
    el.style.setProperty('--ib', `${b}px`);
    this.lab.setInset({ r, b }, animate && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /** Prepare this kit's materials while nothing is happening, so the first click on each item doesn't stutter. */
  warm(ids) {
    const idle = window.requestIdleCallback || ((f) => setTimeout(f, 200));
    this.warmed ||= new Map();
    const next = () => {
      const id = ids.find((x) => !this.warmed.has(x));
      if (!id || !this.mode) return;
      const obj = createApparatus(id, byId[id].modelOpts || {});
      this.warmed.set(id, obj); // keeping it keeps its compiled materials
      this.lab.renderer.compileAsync(obj, this.lab.camera, this.lab.scene).then(() => idle(next));
    };
    idle(next);
  }

  // ------------------------------------------------------------------ tools
  tools() {
    const menu = $('#speed-menu'), btn = $('.tool', menu), list = $('.menu-list', menu);
    const opts = [[0, 'Paused'], [1, 'Normal speed'], [10, '10× faster'], [60, '60× faster']];
    list.innerHTML = opts.map(([s, t]) => `<button type="button" role="menuitemradio" data-speed="${s}">${t}</button>`).join('');
    btn.onclick = () => { const open = list.hidden; this.closeMenus(); list.hidden = !open; btn.setAttribute('aria-expanded', open); };
    $$('[data-speed]', list).forEach((b) => { b.onclick = () => { this.setSpeed(+b.dataset.speed); this.closeMenus(); btn.focus(); }; });
    $('#btn-reset-view').onclick = () => this.lab.focus(this.session.wholeView());
    $('#btn-clear').onclick = () => this.clearBench();
    this.setSpeed(1);
  }

  setSpeed(s) {
    this.world.paused = s === 0;
    this.world.timeScale = s || 1;
    $('#speed-label').textContent = s === 0 ? 'Paused' : `${s}× time`;
    $('#speed-menu .tool').classList.toggle('on', s !== 1);
    $$('[data-speed]').forEach((b) => b.setAttribute('aria-checked', +b.dataset.speed === s));
  }

  closeMenus() { $$('.menu-list').forEach((m) => { m.hidden = true; }); $$('.menu .tool').forEach((b) => b.setAttribute('aria-expanded', 'false')); }

  clearBench() {
    if (!this.world.items.size) return;
    const before = this.world.serialize();
    this.interact.select(null);
    this.world.clear();
    toast('Bench cleared.', { action: { label: 'Undo', run: () => this.world.load(before) } });
  }

  /** ?quality=low|medium|high forces a setting; ?fps shows a frame-rate meter. */
  quality() {
    const params = new URLSearchParams(location.search), lab = this.lab;
    const forced = { high: 0, medium: 1, low: 3 }[params.get('quality')];
    if (forced !== undefined) { lab.lockQuality = true; lab.setQuality(forced); } else if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) lab.setQuality(1);
    if (params.has('fps')) {
      const meter = Object.assign(document.createElement('div'), { className: 'fps' });
      $('#stage').append(meter);
      setInterval(() => { meter.textContent = `${(lab.fps || 0).toFixed(0)} fps, quality ${['high', 'medium', 'low', 'lowest'][lab.quality || 0]}, ${lab.renderCount || 0} frames drawn`; }, 500);
    }
  }

  // ------------------------------------------------------------------- tray
  /** The strip at the bottom: this practical's kit, or a way into the stock room. */
  tray() {
    if (!this.mode) return;
    const el = $('#tray'), p = this.session.p, empty = $('#empty-bench');
    const demo = p && this.session.mode === 'demo';
    el.hidden = !!demo;
    // build it once for each practical, then only touch the ticks: the pictures stay put
    const kind = p ? p.id : 'sandbox';
    if (this.trayFor !== kind) {
      this.trayFor = kind;
      const items = p ? p.kit.map((k) => `<button type="button" class="tray-item" data-add="${k.id}" title="${esc(byId[k.id].name)}">
          <span class="pic">${picture(k.id, 'a')}</span><span class="name">${esc(byId[k.id].name)}</span><span class="tally"></span></button>`).join('') : '';
      el.innerHTML = `${items ? `<div class="tray-items" aria-label="Kit for this practical">${items}</div>` : ''}
        <button type="button" class="stock-btn ${p ? '' : 'solo'}">${p ? 'Stock room' : 'Add apparatus'}</button>`;
      $$('[data-add]', el).forEach((b) => { b.onclick = () => this.add(b.dataset.add); });
      $('.stock-btn', el).onclick = () => this.toggleStock();
    }
    if (p) $$('.tray-item', el).forEach((b, i) => {
      const k = p.kit[i], have = this.world.all(k.id).length, need = k.qty || 1, done = have >= need;
      const tally = done ? '<span class="sr">On the bench</span>✓' : need > 1 ? `${have} of ${need}` : '';
      b.classList.toggle('done', done);
      const t = $('.tally', b);
      if (t.innerHTML !== tally) t.innerHTML = tally;
    });

    const bare = !this.world.items.size && !demo;
    empty.hidden = !bare;
    if (bare) empty.innerHTML = p ? '<b>The bench is empty</b><span>Click something in the tray to put it on the bench.</span>' : '<b>An empty bench</b><span>Open the stock room and build whatever you like.</span>';
  }

  add(id) {
    const it = this.world.spawn(id);
    this.reveal(it);
    this.setDown(it);
    if (innerWidth > 620) this.interact.select({ item: it }); // on a phone the settings card would cover the bench
  }

  /** New items are lowered onto the bench, which also shows where they went. */
  setDown(it) {
    if (it.parent || this.world.B(it).edge) return;
    const from = it.obj.position.clone(); from.y += 0.07;
    this.lab.glide(it.obj, from, 220);
  }

  // ------------------------------------------------------------- stock room
  toggleStock() { if ($('#stock').hidden) this.openStock(); else this.closeStock(); }
  closeStock() { $('#stock').hidden = true; }
  openStock() {
    this.interact.select(null);
    const el = $('#stock');
    el.hidden = false;
    el.innerHTML = `<div class="stock-head"><h2>Stock room</h2><button type="button" class="close" aria-label="Close the stock room">&times;</button>
      <input type="search" placeholder="Search apparatus" aria-label="Search apparatus" value="${esc(this.search)}"></div><div class="stock-list"></div>`;
    $('.close', el).onclick = () => this.closeStock();
    const input = $('input', el);
    const draw = () => {
      const q = this.search.trim().toLowerCase();
      $('.stock-list', el).innerHTML = CATEGORIES.map((cat) => {
        const list = APPARATUS.filter((a) => a.category === cat && !a.hidden && (!q || `${a.name} ${a.summary}`.toLowerCase().includes(q)));
        return list.length ? `<h3>${esc(cat)}</h3><div class="stock-grid">${list.map((a) => `<button type="button" data-add="${a.id}" title="${esc(a.summary)}"><span class="pic">${picture(a.id, 'a')}</span><span>${esc(a.name)}</span></button>`).join('')}</div>` : '';
      }).join('') || '<p class="muted">Nothing in the stock room matches that.</p>';
      $$('[data-add]', el).forEach((b) => { b.onclick = () => { const it = this.world.spawn(b.dataset.add); this.reveal(it); this.setDown(it); toast(`${byId[b.dataset.add].name} is on the bench.`, { ms: 1800 }); }; });
    };
    input.oninput = () => { this.search = input.value; draw(); };
    draw();
    if (matchMedia('(hover: hover)').matches) input.focus();
  }

  // ----------------------------------------------------------------- wiring
  wireBar(w) {
    const bar = $('#wire-bar');
    bar.hidden = !w;
    $('#tray').classList.toggle('away', !!w);
    if (!w) return;
    const t = this.world.termDef(this.world.get(w.uid), w.id);
    const elec = (t?.kind || 'elec') === 'elec';
    bar.innerHTML = `<span>${t?.kind === 'mech' ? 'Click the other end of the string' : 'Click another terminal to connect the lead'}</span>
      ${elec ? `<span class="swatches" role="group" aria-label="Lead colour">${Object.entries(LEAD_COLOURS).map(([k, v]) => `<button type="button" class="swatch ${this.interact.wireColour === k ? 'on' : ''}" data-col="${k}" style="--c:${hex(v)}" aria-label="${k}"></button>`).join('')}</span>` : ''}
      <button type="button" class="cancel">Cancel</button>`;
    $$('[data-col]', bar).forEach((b) => { b.onclick = () => { this.interact.setWireColour(b.dataset.col); this.wireBar(w); }; });
    $('.cancel', bar).onclick = () => this.interact.cancelWiring();
  }

  tooltip(hit, e) {
    const tip = $('#tooltip');
    if (!hit || !e || this.interact.drag) { tip.hidden = true; return; }
    let text = '';
    if (hit.terminal) {
      const it = this.world.get(hit.terminal.uid), t = this.world.termDef(it, hit.terminal.id);
      text = `${it.def.name}: ${t?.label || hit.terminal.id}`;
    } else if (hit.item) text = hit.item.def.name;
    else if (hit.lead) text = hit.lead.kind === 'mech' ? 'String' : 'Lead';
    if (!text) { tip.hidden = true; return; }
    const r = $('#stage').getBoundingClientRect();
    tip.textContent = text;
    tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
    tip.hidden = false;
  }
}
