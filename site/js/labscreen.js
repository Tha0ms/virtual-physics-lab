// The lab: the 3D bench with a kit list, cupboards, tools, and (for practicals) the guide.
import { Lab } from './lab.js';
import { APPARATUS, CATEGORIES, byId, createApparatus } from './apparatus/catalogue.js';
import { World, LEAD_COLOURS } from './sim/world.js';
import { Interact } from './sim/interact.js';
import { Inspector } from './sim/inspector.js';
import { byPracticalId } from './practicals/index.js';
import { Session } from './practical.js';
import { Instruments } from './instruments.js';
import { Cupboards } from './cupboards.js';
import { DOOR } from './room.js';
import { needsSpecs } from './practicals/safety.js';
import { showUp } from './stats.js';
import { amps } from './units.js';
import { $, $$, esc, parse, store, toast, picture } from './ui.js';

const SANDBOX_KEY = 'vpl-bench-sandbox';
const hex = (n) => `#${n.toString(16).padStart(6, '0')}`;

/** Other things from the cupboards that do the same job. */
const OR = { ammeter: ', or a multimeter or analogue ammeter', voltmeter: ', or a multimeter or analogue voltmeter', ohmmeter: ', or a multimeter', stopwatch: ', or a stop clock', thermometer: ', or a digital thermometer' };
const TAP = matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click';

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
    this.cupboards = new Cupboards(lab);
    this.interact = this.inspector.interact = new Interact(lab, world, {
      stock: this.cupboards,
      onHold: (it) => this.holding(it),
      onSelect: (sel) => { if (sel) this.closeStock(); this.inspector.show(sel); },
      onHover: (hit, e) => this.tooltip(hit, e),
      toast,
      onWiring: (w) => this.wireBar(w),
      onDoor: () => this.tryDoor(),
      onAway: (msg, undo) => toast(msg, { action: { label: 'Undo', run: undo } }),
    });
    this.clock();
    this.instruments = new Instruments({ world, el: $('#instrument'), mode: () => (this.mode === 'practical' ? this.session.mode : 'guided'), onChange: () => this.session.liveChecks() });
    const meter = { ammeter: ['A', (it) => it.rt.lastText], voltmeter: ['V', (it) => it.rt.lastText], balance: ['g', (it) => it.rt.lastText], digitalTimer: ['s', (it) => it.rt.lastText], stopwatch: ['s', (it) => it.state.t.toFixed(2)], irDetector: ['mV', (it) => it.rt.lastText] };
    const showing = (it) => { const m = meter[it.type], v = m && parseFloat(m[1](it)); return m && Number.isFinite(v) ? [m[0], String(m[1](it)).match(/-?\d+(\.\d+)?/)[0]] : null; };
    this.inspector.writable = (it) => { const m = this.mode === 'practical' && showing(it); return m ? this.session.columnsFor(m[0]) : []; };
    this.inspector.onWrite = (it, key) => { const m = showing(it); if (m) toast(this.session.enter(key, m[1], m[0])); };
    this.inspector.onUse = (it) => { this.closeStock(); this.interact.select(null); this.instruments.show(it); };
    lab.controls.busy = () => !$('#help').hidden || !$('#feedback').hidden || !$('#sheet').hidden || this.instruments.open;
    this.session = new Session({ instruments: this.instruments, world, lab, panel: $('#panel'), play: $('#play'), pins: $('#pins'), onAim: () => this.topDown(false, false), onRewind: () => this.setSpeed(1), onChange: () => this.tray(), onLayout: () => this.layout() });
    lab.onResize = () => this.layout(false);
    window.__lab = lab; window.__world = world; window.__session = this.session; // for debugging

    world.on((kind, msg) => {
      const told = !(this.mode === 'practical' && this.session.watching); // advice for someone doing it themselves
      if (kind === 'warn' && told) toast(msg, { ms: 6500 });
      if (kind === 'info' && told) toast(msg, { ms: 5000 });
      if (kind === 'specs') this.specs();
      if (kind === 'items' || kind === 'specs') { clearTimeout(this.trayTimer); this.trayTimer = setTimeout(() => this.tray(), 40); }
      if (this.mode === 'sandbox' && kind !== 'warn') { clearTimeout(this.saveTimer); this.saveTimer = setTimeout(() => this.saveSandbox(), 800); }
    });
    addEventListener('beforeunload', () => { this.interact.putBack(); this.save(); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.save(); });

    this.tools();
    this.quality();
    $('#purgatory button').onclick = () => this.comeBack();
    this.walking();
    this.lefty(store.get('vpl-lefty') === '1', false);
    let typed = '';
    document.addEventListener('keydown', (e) => { // a secret: type it anywhere in the lab
      if (!this.mode || e.key.length !== 1 || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
      typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'lefty') { typed = ''; this.lefty(!this.interact.hand.left); }
    });
    $('#btn-guide').onclick = () => this.guide(!$('#lab').classList.contains('with-guide'));
    // picking from the menu with a mouse or finger gives the keys straight back to walking
    let tapped = false; $('#mode-select').onpointerdown = () => { tapped = true; }; $('#mode-select').onkeydown = () => { tapped = false; };
    $('#mode-select').onchange = (e) => { if (tapped) e.target.blur(); this.interact.putBack(); this.interact.select(null); this.instruments.close(); history.replaceState(history.state, '', `#/practical/${this.session.p.id}/${e.target.value}`); this.session.setMode(e.target.value); this.tray(); if (this.world.items.size && !this.lab.inView(this.world.all().map((i) => i.obj))) this.lab.focus(this.session.wholeView()); };
    $('#stage').addEventListener('pointerdown', (e) => { if (!e.target.closest('.menu')) this.closeMenus(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { this.closeMenus(); this.closeStock(); } });
    setTimeout(() => $('#loading').classList.add('gone'), 250);
  }

  // ------------------------------------------------------------- lifecycle
  enter() { document.activeElement?.blur?.(); this.instruments.close(); this.interact.enabled = true; /* the keys are for walking now */ this.lab.setActive(true); }

  /** The wall clock tells the real time. Speed up or pause an experiment and it does the same, then finds its way back. */
  clock() {
    let ahead = 0;
    this.lab.tick((dt) => {
      const w = this.world, speed = w.paused ? 0 : w.timeScale;
      if (speed !== 1) { ahead += (speed - 1) * dt; this.lab.invalidate(); } else if (ahead) { ahead *= Math.exp(-dt * 2.5); if (Math.abs(ahead) < 1) ahead = 0; this.lab.invalidate(); }
      const n = new Date();
      this.lab.room.userData.setClock(n.getHours() * 3600 + n.getMinutes() * 60 + n.getSeconds() + n.getMilliseconds() / 1000 + ahead);
    }, { workspace: false });
  }

  // -------------------------------------------------------------- the door
  /** Nobody leaves before writing a conclusion. */
  async tryDoor() {
    if (this.away) return;
    const lab = this.lab, door = lab.room.userData.door, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mine = (this.away = {}), wait = (ms) => new Promise((r) => setTimeout(r, ms)), gone = () => this.away !== mine;
    this.closeStock(); this.closeMenus(); this.interact.select(null); this.interact.cancelWiring(); this.interact.enabled = false;
    $('#tooltip').hidden = true;
    const load = import('./purgatory.js').catch(() => null);
    lab.focus({ position: [DOOR.x - 1.5, 1.6, DOOR.z - 0.05], target: [DOOR.x, 1.35, DOOR.z], fitted: true }, { duration: calm ? 0 : 1200 });
    await wait(calm ? 100 : 1250);
    if (gone()) return;
    const stop = lab.tick((dt) => { door.rotation.y = Math.max(-1.25, door.rotation.y - dt * 0.75); lab.invalidate(); if (door.rotation.y === -1.25) stop(); }, { workspace: false });
    await wait(calm ? 300 : 900);
    if (gone()) { stop(); door.rotation.y = 0; return; }
    const fade = $('#fade'); fade.classList.add('on');
    const [place] = await Promise.all([load, wait(800)]);
    stop();
    if (gone()) { door.rotation.y = 0; return; }
    door.rotation.y = 0;
    if (!place) { this.comeBack(); toast('The door is locked.'); return; } // no connection
    this.hell = new place.Purgatory(lab, () => this.comeBack());
    $('#lab').classList.add('elsewhere');
    $('#purgatory').hidden = false;
    lab.goTo(this.hell);
    fade.classList.remove('on');
    $('#purgatory button').focus({ preventScroll: true });
  }

  /** Back to the bench, with everything as it was left. */
  comeBack() {
    if (!this.away) return;
    this.away = null;
    this.hell?.dispose(); this.hell = null;
    $('#lab').classList.remove('elsewhere'); $('#purgatory').hidden = true; $('#fade').classList.remove('on');
    this.lab.room.userData.door.rotation.y = 0;
    this.lab.goTo(null);
    this.interact.enabled = true;
    this.lab.focus(this.lab.homeView(), { duration: 0 });
  }

  leave() {
    this.comeBack();
    this.interact.putBack();
    this.endChallenge();
    this.save();
    this.instruments.close();
    this.interact.putBack(); this.cupboards.closeAll();
    this.session.stop();
    this.mode = null;
    this.interact.cancelWiring();
    this.interact.select(null);
    this.interact.enabled = false;
    this.closeStock();
    this.setSpeed(1);
    this.lab.setActive(false);
  }

  save() { if (this.mode === 'sandbox') this.saveSandbox(); else if (this.mode !== 'challenge') this.session.save(true); }
  saveSandbox() { if (this.mode === 'sandbox') store.set(SANDBOX_KEY, JSON.stringify(this.world.serialize())); }

  sandbox() {
    this.comeBack();
    this.endChallenge();
    if (this.mode === 'sandbox') return;
    this.interact.putBack();
    if (this.mode) { this.save(); this.session.stop(); }
    this.interact.select(null);
    this.setSpeed(1);
    this.closeStock();
    this.instruments.close();
    this.interact.putBack(); this.cupboards.closeAll();
    this.mode = null; // don't save while loading
    this.world.load(parse(store.get(SANDBOX_KEY)));
    this.mode = 'sandbox';
    this.guide(false, false);
    this.topDown(false, false);
    this.lab.focus(this.lab.homeView(), { duration: 0 });
    this.openLab = null; this.labName('');
    $('#btn-save').hidden = false;
    $('#help-level').hidden = true;
    $('#btn-guide').hidden = true;
    this.tray();
  }

  /** A challenge on the bench. The sandbox and practicals are left as they were. load: puts the things out. */
  challenge(title, load) {
    this.comeBack(); this.interact.putBack();
    if (this.mode) { this.save(); this.session.stop(); }
    this.interact.select(null); this.interact.cancelWiring(); this.setSpeed(1); this.closeStock(); this.instruments.close(); this.cupboards.closeAll();
    this.mode = null; load(); this.mode = 'challenge'; this.interact.locked = true;
    this.guide(false, false); this.topDown(false, false); this.lab.focus(this.session.wholeView(), { duration: 0 });
    $('#crumbs').innerHTML = `<a href="#/challenges" class="up">Back</a><a href="#/challenges">Challenges</a><span aria-hidden="true">/</span><b class="here" aria-current="page">${esc(title)}</b>`;
    $('#btn-save').hidden = true; $('#help-level').hidden = true; $('#btn-guide').hidden = true; $('#lab').classList.add('challenging');
    this.tray();
  }
  endChallenge() { if (this.mode !== 'challenge') return; this.interact.locked = false; $('#lab').classList.remove('challenging', 'no-unseen'); import('./challenges.js').then((c) => { if (this.mode !== 'challenge') c.endFault(); }); this.mode = null; }

  async practical(id, mode) {
    const p = Object.hasOwn(byPracticalId, id) && byPracticalId[id];
    if (!p) return null;
    this.comeBack(); this.endChallenge();
    if (this.mode === 'practical' && this.session.p === p) { if (mode !== this.session.mode) { this.interact.putBack(); this.interact.select(null); this.instruments.close(); this.setSpeed(1); this.session.setMode(mode); } $('#mode-select').value = mode; this.tray(); return p; }
    this.interact.putBack();
    this.save();
    this.interact.select(null);
    this.closeStock();
    this.interact.putBack(); this.cupboards.closeAll();
    this.setSpeed(1);
    this.mode = 'practical';
    if (mode !== 'demo') showUp();
    $('#crumbs').innerHTML = `<a href="#/practical/${p.id}" class="up">Back</a><a href="#/practicals">Practicals</a><span aria-hidden="true">/</span><a href="#/practical/${p.id}" class="here">${esc(p.title)}</a>`;
    $('#help-level').hidden = false;
    $('#mode-select').value = mode;
    $('#btn-guide').hidden = false; $('#btn-save').hidden = true;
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
    const sheet = matchMedia('(max-width: 900px) and (max-aspect-ratio: 11/10)').matches;
    const box = $('#challenge'), dare = this.mode === 'challenge' && !box.hidden, low = innerWidth <= 620; // a challenge has a card in the same place
    const r = on && !sheet ? panel.offsetWidth : dare && !low ? box.offsetWidth : 0, b = on && sheet ? panel.offsetHeight : dare && low ? box.offsetHeight : 0;
    el.style.setProperty('--ir', `${r}px`);
    el.style.setProperty('--ib', `${b}px`);
    document.documentElement.style.setProperty('--over', `${r}px`); // messages keep clear of the guide too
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

  /** A thumb stick for touch screens, and a reminder of the controls until the student has walked somewhere. */
  walking() {
    const ctl = this.lab.controls, stick = $('#stick'), hint = $('#walk-hint');
    const touch = matchMedia('(pointer: coarse)').matches;
    stick.hidden = !touch;
    if (touch) {
      const nub = $('i', stick), R = 30;
      const move = (e) => {
        const r = stick.getBoundingClientRect();
        let x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
        const d = Math.hypot(x, y); if (d > R) { x *= R / d; y *= R / d; }
        nub.style.transform = `translate(${x}px, ${y}px)`;
        ctl.stick.x = Math.abs(x) < 5 ? 0 : x / R; ctl.stick.y = Math.abs(y) < 5 ? 0 : y / R;
      };
      const stop = () => { nub.style.transform = ''; ctl.stick.x = ctl.stick.y = 0; stick.onpointermove = null; };
      stick.onpointerdown = (e) => { e.preventDefault(); stick.setPointerCapture(e.pointerId); ctl.start(); move(e); stick.onpointermove = move; };
      stick.onpointerup = stick.onpointercancel = stop;
    }
    setInterval(() => { if (this.mode) $('#empty-bench').hidden = !this.bare || !ctl.benchSpot(); $('#hold-bar').classList.toggle('there', !!ctl.benchSpot() && !this.lab.tween); }, 250); // only when you're looking at the bench
    if (store.get('vpl-walked')) return;
    hint.innerHTML = touch ? 'Use the stick to walk. Drag to look, pinch to lean in.' : '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk. Drag to look, scroll to lean in.';
    hint.hidden = false;
    const t = setInterval(() => { if (ctl.walked) { clearInterval(t); hint.hidden = true; store.set('vpl-walked', '1'); } }, 700);
  }

  // ------------------------------------------------------------------ tools
  tools() {
    const menu = $('#speed-menu'), btn = $('.tool', menu), list = $('.menu-list', menu);
    const opts = [[0, 'Paused'], [1, 'Normal speed'], [10, '10× faster'], [60, '60× faster']];
    list.innerHTML = opts.map(([s, t]) => `<button type="button" role="menuitemradio" data-speed="${s}">${t}</button>`).join('');
    btn.onclick = () => { const open = list.hidden; this.closeMenus(); list.hidden = !open; btn.setAttribute('aria-expanded', open); };
    $$('[data-speed]', list).forEach((b) => { b.onclick = () => { this.setSpeed(+b.dataset.speed); this.closeMenus(); btn.focus(); }; });
    $('#btn-reset-view').onclick = () => { this.topDown(false, false); this.lab.focus(this.session.watching && this.world.items.size ? this.session.wholeView() : this.lab.homeView()); };
    $('#btn-top').onclick = () => this.topDown(!this.above);
    $('#btn-names').onclick = () => this.names(!this.named);
    this.world.on(() => { if (this.named) this.names(true); });
    $('#btn-unseen').onclick = () => this.unseen(!this.seeing);
    $('#btn-specs').onclick = () => { this.world.specs = false; this.world.spawn('goggles'); this.world.changed('specs'); };
    $('#btn-clear').onclick = () => this.clearBench();
    $('#btn-more').onclick = (e) => { const on = $('.tools').classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', on); e.currentTarget.textContent = on ? 'Less' : 'More'; }; // phones only
    $('#btn-save').onclick = async () => (await import('./labs.js')).saveLab(this);
    this.setSpeed(1);
  }

  /** Show whether the safety specs are on. */
  specs() {
    const on = !!this.world.specs;
    $('#lab').classList.toggle('specs', on);
    $('#btn-specs').hidden = !on;
  }

  /** Masses on a spring, string or wire and no eye protection: say so, once. */
  nag() {
    const s = this.session;
    if (this.mode !== 'practical' || s.watching || this.world.specs || this.nagged === s.p.id || !needsSpecs(s.p.id)) return;
    if (!this.world.all('massHanger').some((h) => h.parent) && !this.world.find('boylesApparatus')) return;
    this.nagged = s.p.id;
    toast('Something here is under tension or pressure. You should be wearing safety specs.', { ms: 8000, action: { label: 'Put them on', run: () => { const g = this.world.find('goggles'); if (g) this.world.remove(g); this.world.specs = true; this.world.changed('specs'); } } });
  }

  /** Label everything on the bench with its name. */
  async names(on) {
    const b = $('#btn-names'); this.named = on; $('#lab').classList.toggle('naming', on); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
    const { byId } = await import('./apparatus/catalogue.js'), { Pins } = await import('./stage.js');
    this.tags ||= new Pins(this.lab, $('#names'));
    const list = this.named ? this.world.all() : [], key = list.map((it) => it.uid).join(); if (key === this.tagged) return;
    this.tagged = key; this.tags.show(list.map((it) => ({ on: it.obj, text: byId[it.type]?.name || '' }))); this.lab.invalidate();
    if (on && !list.length) toast('There’s nothing on the bench yet.');
  }

  /** Show what you can't normally see: current, forces, energy and fields. */
  async unseen(on) {
    const b = $('#btn-unseen'); this.seeing = on; b.setAttribute('aria-pressed', on); b.classList.toggle('on', on); if (!on && !this.ghost) return;
    const { Unseen } = await import('./sim/unseen.js'); this.ghost ||= new Unseen(this.world, this.lab, $('#unseen-tags'), $('#unseen-key')); this.ghost.show(this.seeing);
  }

  /** Left-handed mode. Type “lefty” in the lab, or in the apparatus search on a phone, to switch it. */
  lefty(on, say = true) {
    this.interact.hand.left = on;
    $('#lab').classList.toggle('lefty', on);
    if (!say) return;
    store.set('vpl-lefty', on ? '1' : '0');
    toast(on ? 'Left-handed mode on.' : 'Back to the right hand.');
  }

  /** Look straight down on the bench, or go back to where the action is. */
  topDown(on, move = true) {
    this.above = on;
    $('#btn-top').setAttribute('aria-pressed', on);
    $('#btn-top').classList.toggle('on', on);
    if (!move) return;
    const lab = this.lab, objs = this.world.all().map((i) => i.obj);
    if (on) lab.focus(lab.topView(objs), { duration: 800 });
    else if (this.session.p && this.session.watching) { this.session.looked = false; this.session.aim(); } else lab.focus(objs.length ? this.session.wholeView() : lab.benchView(), { duration: 800 });
  }

  setSpeed(s) {
    this.world.paused = s === 0;
    this.world.timeScale = s || 1;
    $('#speed-label').textContent = s === 0 ? 'Paused' : `${s}× time`;
    $('#speed-menu .tool').classList.toggle('on', s !== 1);
    $$('[data-speed]').forEach((b) => b.setAttribute('aria-checked', +b.dataset.speed === s));
  }

  closeMenus() { $$('.menu-list').forEach((m) => { m.hidden = true; }); $$('.menu .tool').forEach((b) => b.setAttribute('aria-expanded', 'false')); }

  /** Say which saved lab is open. */
  labName(name, by) { $('#crumbs').innerHTML = `<a href="#/" class="up">Back</a>${name ? `${by ? '<a href="#/community">Community</a>' : '<a href="#/labs">My labs</a>'}<span aria-hidden="true">/</span>` : ''}<b class="here" aria-current="page">${esc(name || 'Sandbox')}${by ? ` by ${esc(by)}` : ''}</b>`; }

  /** Put a saved or shared lab on the sandbox bench. What was there can be brought back. */
  openBench({ name, id, by, bench }) {
    const before = this.world.serialize(), had = before.items.length && JSON.stringify(before.items) !== JSON.stringify(bench.items);
    this.interact.select(null); this.world.load(bench); this.saveSandbox(); this.openLab = id || null; this.labName(name, by);
    this.lab.focus(this.session.wholeView?.() || this.lab.homeView(), { duration: 0 });
    toast(by ? `${name}, by ${by}. Change anything you like, then save your own copy.` : `${name} is open.`, had ? { ms: 7000, action: { label: 'Bring back my old bench', run: () => { this.world.load(before); this.openLab = null; this.labName(''); } } } : {});
  }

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
  /** The strip at the bottom: this practical's kit, or the way to the cupboards. */
  tray() {
    if (!this.mode) return;
    const el = $('#tray'), p = this.session.p, empty = $('#empty-bench');
    const demo = !!p && this.session.watching;
    el.hidden = demo;
    this.interact.watching = demo;
    $('#lab').classList.toggle('watching', demo);
    // build it once for each practical, then only touch the ticks: the pictures stay put
    const kind = p ? p.id : 'sandbox';
    if (this.trayFor !== kind) {
      this.trayFor = kind;
      const items = p ? p.kit.map((k) => `<button type="button" class="tray-item" data-add="${k.id}" title="${esc(byId[k.id].name + (OR[k.id] || ''))}">
          <span class="pic">${picture(k.id, 'a')}</span><span class="name">${esc(byId[k.id].name)}</span><span class="tally"></span></button>`).join('') : '';
      el.innerHTML = `${items ? `<div class="tray-items" aria-label="Kit for this practical">${items}</div>` : ''}
        ${p ? '' : '<button type="button" class="stock-btn solo">Go to the cupboards</button>'}<button type="button" class="stock-btn">Find apparatus</button>`;
      $$('[data-add]', el).forEach((b) => { b.onclick = (e) => this.fetch(b.dataset.add, e); });
      $('.stock-btn:not(.solo)', el).onclick = () => this.toggleStock();
      const go = $('.stock-btn.solo', el); if (go) go.onclick = () => { this.closeStock(); this.lab.focus(this.cupboards.viewOf(this.cupboards.units[1]), { duration: 1100 }); };
    }
    if (p) $$('.tray-item', el).forEach((b, i) => {
      const k = p.kit[i], have = this.world.all(k.id).filter((x) => x !== this.interact.drag?.item || !this.interact.drag.held).length, need = k.qty || 1, done = have >= need || (k.id === 'goggles' && this.world.specs);
      const tally = done ? '<span class="sr">On the bench</span>✓' : need > 1 ? `${have} of ${need}` : '';
      b.classList.toggle('done', done);
      const t = $('.tally', b);
      if (t.innerHTML !== tally) t.innerHTML = tally;
    });

    this.nag();
    const bare = !this.world.items.size && !demo;
    this.bare = bare;
    empty.onclick = (e) => { if (e.target.closest('button')) this.bringAll(); };
    empty.hidden = !bare || !this.lab.controls.benchSpot();
    if (bare) empty.innerHTML = p ? `<b>The bench is empty</b><span>${TAP} something in your kit list to walk to its cupboard. Pick it up there, then bring it to the bench.</span><button type="button" class="btn sm">Bring me the whole kit</button>` : '<b>An empty bench</b><span>The cupboards by the door have everything you need.</span>';
  }

  /** Walk to the cupboard that something lives in, open it and point it out. The student picks it up. */
  fetch(id, e) {
    const unit = this.cupboards.unitOf(id);
    if (!unit) return;
    this.closeStock(); this.instruments.close(); this.interact.select(null);
    if (e?.detail === 0) { this.add(id); return; } // chosen from the keyboard: put it straight on the bench
    if (unit.open && this.cupboards.pointed === id) { this.interact.take(id); return; } // asked twice: hand it over
    this.lab.focus(this.cupboards.viewOf(unit), { duration: 1100 });
    this.cupboards.wanted = unit.open ? null : id;
    if (unit.open) this.cupboards.point(id); else this.cupboards.toggle(unit, true);
    $('#empty-bench').hidden = true;
    if (!store.get('vpl-took')) toast(`${TAP} the ${byId[id].name} in the cupboard to pick it up.`, { ms: 6000 });
  }

  /** Everything on the kit list that isn't out yet, straight onto the bench. */
  bringAll() {
    this.closeStock();
    for (const k of this.session.p.kit) for (let n = this.world.all(k.id).length; n < (k.qty || 1); n++) this.world.spawn(k.id);
    this.lab.focus(this.lab.benchView(), { duration: 900 });
  }

  add(id) {
    const it = this.world.spawn(id);
    this.reveal(it);
    if (!it.parent && !this.world.B(it).edge) { const from = it.obj.position.clone(); from.y += 0.07; this.lab.glide(it.obj, from, 220); }
    toast(`${byId[id].name} is on the bench.`, { ms: 1800 });
  }

  /** The strip that shows what is in your hand. */
  holding(it) {
    const bar = $('#hold-bar');
    bar.hidden = !it;
    $('#tray').classList.toggle('away', !!it);
    this.cupboards.point(null);
    if (!it) { this.tray(); return; }
    $('#tooltip').hidden = true;
    store.set('vpl-took', '1');
    bar.innerHTML = `<span><b>${esc(it.def.name)}</b><i class="far"> in your hand</i><i class="near">: ${TAP.toLowerCase()} where you want to put it</i></span><button type="button" class="btn sm cta" data-go>Take it to the bench</button><button type="button" class="cancel">Put it back</button>`;
    $('[data-go]', bar).onclick = () => this.lab.focus(this.lab.benchView(), { duration: 1300 });
    $('.cancel', bar).onclick = () => this.interact.putBack();
  }

  // -------------------------------------------------------- finding apparatus
  toggleStock() { if ($('#stock').hidden) this.openStock(); else this.closeStock(); }
  closeStock() { $('#stock').hidden = true; }
  openStock() {
    this.interact.select(null);
    const el = $('#stock');
    el.hidden = false;
    el.innerHTML = `<div class="stock-head"><h2>Find apparatus</h2><button type="button" class="close" aria-label="Close">&times;</button>
      <input type="search" placeholder="Search the cupboards" aria-label="Search the cupboards" value="${esc(this.search)}"></div>${this.session.p ? '<p class="stock-all"><button type="button" class="btn quiet sm">Bring me the whole kit</button></p>' : ''}<div class="stock-list"></div>`;
    const all = $('.stock-all button', el); if (all) all.onclick = () => this.bringAll();
    $('.close', el).onclick = () => this.closeStock();
    const input = $('input', el);
    const draw = () => {
      const q = this.search.trim().toLowerCase();
      $('.stock-list', el).innerHTML = CATEGORIES.map((cat) => {
        const list = APPARATUS.filter((a) => a.category === cat && !a.hidden && (!q || `${a.name} ${a.summary}`.toLowerCase().includes(q)));
        return list.length ? `<h3>${esc(cat)}</h3><div class="stock-grid">${list.map((a) => `<button type="button" data-add="${a.id}" title="${esc(a.summary)}"><span class="pic">${picture(a.id, 'a')}</span><span>${esc(a.name)}</span></button>`).join('')}</div>` : '';
      }).join('') || '<p class="muted">Nothing in the cupboards matches that.</p>';
      $$('[data-add]', el).forEach((b) => { b.onclick = (e) => this.fetch(b.dataset.add, e); });
    };
    input.oninput = () => { if (/^lefty$/i.test(input.value.trim())) { input.value = ''; this.lefty(!this.interact.hand.left); } this.search = input.value; draw(); };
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
    } else if (hit.stock) text = hit.stock.id ? byId[hit.stock.id].name : `${hit.stock.unit.cat} cupboard`;
    else if (hit.door) text = 'Door';
    else if (hit.ctl) { // say what a knob does and what it's set to
      const c = this.world.setting(hit.item, hit.ctl.key), v = hit.item.state[hit.ctl.key], o = c?.options?.find((x) => x[0] === v);
      text = hit.ctl.label + (hit.ctl.kind === 'button' ? '' : hit.ctl.kind === 'toggle' ? `: ${typeof v === 'string' ? v : hit.ctl.key === 'closed' ? (v ? 'closed' : 'open') : v ? 'on' : 'off'}` : c ? `: ${o ? o[1] : c.fmt ? c.fmt(v) : `${v} ${c.unit || ''}`}` : '');
    } else if (hit.item) text = hit.item.def.name;
    else if (hit.lead) { const I = this.seeing && this.ghost?.I?.get(hit.lead); text = hit.lead.kind === 'mech' ? 'String' : I && Math.abs(I) > 2e-6 ? `Lead: ${amps(I)}` : 'Lead'; }
    if (!text) { tip.hidden = true; return; }
    const r = $('#stage').getBoundingClientRect();
    tip.textContent = text;
    tip.style.transform = `translate(${e.clientX - r.left + 14}px, ${e.clientY - r.top + 14}px)`;
    tip.hidden = false;
  }
}
