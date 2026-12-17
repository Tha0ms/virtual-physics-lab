// App controller: sandbox bench, practical sessions and routing
// (#/sandbox, #/practicals, #/practical/<id>[/<mode>]).
import { Lab } from './lab.js';
import { APPARATUS, CATEGORIES, byId } from './apparatus/catalogue.js';
import { World, LEAD_COLOURS } from './sim/world.js';
import { Interact } from './sim/interact.js';
import { Inspector } from './sim/inspector.js';
import { PRACTICALS, BOARDS, practicalsFor } from './practicals/index.js';
import { Session, MODES } from './practical.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (l) => `<span class="badge ${l === 'GCSE' ? 'gcse' : 'alevel'}">${l}</span>`;

const sidebar = $('#sidebar'), panel = $('#panel'), tooltip = $('#tooltip');
const app = { mode: null, level: localStorage.getItem('vpl-level') || 'all', board: localStorage.getItem('vpl-board') || 'all', search: '', showAll: false };

let lab;
try {
  lab = new Lab($('#viewport'));
} catch (err) {
  console.error(err);
  $('#loading').innerHTML = '<p style="max-width:420px;text-align:center">Sorry — your browser could not start 3D graphics (WebGL). Try updating your browser, or turning on hardware acceleration in its settings.</p>';
  throw err;
}
lab.picking = false;
const world = new World(lab);
window.__lab = lab; window.__world = world; // handy for debugging in the console

const levelOk = (levels) => app.level === 'all' || levels.includes(app.level);

// ------------------------------------------------------------------ toast
let toastTimer;
function toast(msg, ms = 3200) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, ms);
}
world.on((kind, payload) => { if (kind === 'warn') toast(`⚠ ${payload}`, 6000); if (kind === 'info') toast(payload, 5000); });

// ---------------------------------------------------------- interaction
const inspector = new Inspector($('#float-card'), { world, lab, interact: null });
const interact = new Interact(lab, world, {
  onSelect: (sel) => inspector.show(sel),
  onHover: (hit, e) => showTooltip(hit, e),
  toast,
  onWiring: (w) => {
    const hint = $('#wire-hint');
    hint.hidden = !w;
    if (w) {
      const it = world.get(w.uid);
      const t = world.termDef(it, w.id);
      hint.innerHTML = t?.kind === 'mech'
        ? 'Now click the <b>pulley</b> to run the string over it. <kbd>Esc</kbd> to cancel.'
        : `Lead from <b>${esc(it.def.name)}</b> (${esc(t?.label || w.id)}). Click another terminal to connect it. <kbd>Esc</kbd> to cancel.`;
    }
  },
});
inspector.interact = interact;

function showTooltip(hit, e) {
  if (!hit || !e || (!hit.item && !hit.terminal && !hit.lead)) { tooltip.hidden = true; return; }
  let html;
  if (hit.terminal) {
    const it = world.get(hit.terminal.uid);
    const t = world.termDef(it, hit.terminal.id);
    const kind = t?.kind === 'mech' ? 'String peg' : t?.kind === 'signal' ? 'Signal socket' : 'Terminal';
    html = `${kind}: ${esc(t?.label || hit.terminal.id)}<small>${esc(it.def.name)} — click to ${interact.wiring ? 'connect' : t?.kind === 'mech' ? 'tie a string' : 'start a lead'}</small>`;
  } else if (hit.lead) html = `${hit.lead.kind === 'mech' ? 'String' : 'Lead'}<small>Click to select</small>`;
  else html = `${esc(hit.item.def.name)}<small>Drag to move · click for controls</small>`;
  const r = $('#stage').getBoundingClientRect();
  tooltip.innerHTML = html;
  tooltip.style.left = `${e.clientX - r.left}px`;
  tooltip.style.top = `${e.clientY - r.top}px`;
  tooltip.hidden = false;
}

// ----------------------------------------------------- stage toolbar
function renderToolbar() {
  $('#lead-colours').innerHTML = Object.entries(LEAD_COLOURS).map(([k, v]) =>
    `<button class="swatch ${interact.leadColour === k ? 'on' : ''}" data-col="${k}" style="background:#${v.toString(16).padStart(6, '0')}" title="${k} leads" aria-label="${k} leads"></button>`).join('');
  $('#lead-colours').querySelectorAll('[data-col]').forEach((b) => { b.onclick = () => { interact.leadColour = b.dataset.col; renderToolbar(); }; });
  $('#time-speed').innerHTML = [[0, '❚❚'], [1, '×1'], [10, '×10'], [60, '×60']].map(([s, l]) =>
    `<button class="${(world.paused ? 0 : world.timeScale) === s ? 'on' : ''}" data-speed="${s}" title="${s === 0 ? 'Pause' : `Time runs ${s}× faster`}">${l}</button>`).join('');
  $('#time-speed').querySelectorAll('[data-speed]').forEach((b) => {
    b.onclick = () => { const s = +b.dataset.speed; world.paused = s === 0; if (s) world.timeScale = s; renderToolbar(); };
  });
}
renderToolbar();
$('#btn-reset-view').onclick = () => lab.home();
$('#btn-clear').onclick = () => {
  if (!world.items.size) return;
  if (confirm('Clear everything off the bench?')) { world.clear(); interact.select(null); }
};

// ------------------------------------------------------------ inventory
function inventoryHTML() {
  const q = app.search.trim().toLowerCase();
  const match = (a) => !a.hidden && levelOk(a.levels) && (!q || a.name.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q));
  const row = (a, extra = '') => `<li><button data-add="${a.id}" title="Put on the bench">
      <span>${esc(a.name)}</span><span class="add-meta">${extra}<span class="plus">+</span></span></button></li>`;
  let kit = '';
  const prac = session.p;
  if (prac) {
    kit = `<div class="group-title">Your kit</div><ul class="list kit">${prac.kit.map((k) => {
      const a = byId[k.id];
      const have = world.all(k.id).length;
      const need = k.qty || 1;
      return a ? row(a, `<span class="count ${have >= need ? 'ok' : ''}">${have}/${need}</span>`) : '';
    }).join('')}</ul>`;
  }
  const groups = (!prac || app.showAll || q) ? CATEGORIES.map((cat) => {
    const items = APPARATUS.filter((a) => a.category === cat && match(a));
    return items.length ? `<div class="group-title">${esc(cat)}</div><ul class="list">${items.map((a) => row(a, a.levels.length === 1 ? badge(a.levels[0]) : '')).join('')}</ul>` : '';
  }).join('') : '';
  return `
    <div class="side-head">
      ${prac ? '<button class="back-link" data-exit>&larr; All practicals</button>' : ''}
      <h2>Apparatus</h2>
      <p>Click to put it on the bench, then drag it into place.</p>
      <input class="search" type="search" placeholder="Search apparatus…" value="${esc(app.search)}" aria-label="Search apparatus">
    </div>
    ${kit}
    ${prac && !app.showAll && !q ? '<div class="show-all"><button class="btn sm" data-showall>Show all apparatus</button></div>' : ''}
    ${groups || (q ? '<p class="empty-hint">Nothing matches that search.</p>' : '')}`;
}

function renderInventory() {
  if (app.mode !== 'sandbox' && app.mode !== 'practical') return;
  const scroll = sidebar.scrollTop;
  sidebar.innerHTML = inventoryHTML();
  sidebar.scrollTop = scroll;
  const input = sidebar.querySelector('.search');
  input.oninput = () => {
    app.search = input.value;
    const pos = input.selectionStart;
    renderInventory();
    const again = sidebar.querySelector('.search');
    again.focus(); again.setSelectionRange(pos, pos);
  };
  sidebar.querySelectorAll('[data-add]').forEach((b) => {
    b.onclick = () => {
      const it = world.spawn(b.dataset.add);
      interact.select({ item: it });
      sidebar.classList.remove('open');
    };
  });
  sidebar.querySelector('[data-exit]')?.addEventListener('click', () => { location.hash = '#/practicals'; });
  sidebar.querySelector('[data-showall]')?.addEventListener('click', () => { app.showAll = true; renderInventory(); });
}
let invTimer;
world.on((k) => { if (k === 'items') { clearTimeout(invTimer); invTimer = setTimeout(renderInventory, 50); } });

// --------------------------------------------------------------- sandbox
let saveTimer;
function saveSandbox() {
  if (app.mode !== 'sandbox') return;
  try { localStorage.setItem('vpl-bench-sandbox', JSON.stringify(world.serialize())); } catch { /* ignore */ }
}
world.on((k) => { if (app.mode === 'sandbox' && k !== 'warn') { clearTimeout(saveTimer); saveTimer = setTimeout(saveSandbox, 800); } });
setInterval(saveSandbox, 4000);

function sandboxPanel() {
  panel.innerHTML = `
    <div class="panel-body">
      <div class="eyebrow">Sandbox</div>
      <h2>Your lab bench</h2>
      <p class="lead">Build any experiment you like. Everything works: circuits, waves, light, springs, timers, gases and radiation.</p>
      <h3>How to</h3>
      <ul class="howto">
        <li><b>Add apparatus</b> — click it in the list on the left.</li>
        <li><b>Move it</b> — drag it across the bench.</li>
        <li><b>Hang or fit things</b> — drag a spring, pendulum or electromagnet onto a clamp; a mass hanger onto a spring or pulley; a heater or thermometer into the block. A green ring shows where it will snap.</li>
        <li><b>Connect leads</b> — click one terminal, then another. Choose the lead colour above the bench.</li>
        <li><b>Use it</b> — click any apparatus for its controls (switches, dials, sliders).</li>
        <li><b>Rotate</b> with <kbd>R</kbd>, <b>remove</b> with <kbd>Delete</kbd>.</li>
        <li><b>Speed up time</b> (×10, ×60) for slow experiments like heating or capacitor discharge.</li>
      </ul>
      <div class="callout tip"><strong>Saved automatically</strong>Your bench is kept in this browser, so you can come back to it later.</div>
      <div class="actions"><a class="btn primary" href="#/practicals" style="text-decoration:none">Try a practical &rarr;</a></div>
    </div>`;
}

function enterSandbox() {
  session.stop();
  app.mode = 'sandbox';
  app.showAll = true;
  interact.select(null);
  world.load(safeParse(localStorage.getItem('vpl-bench-sandbox')));
  lab.home();
  renderInventory();
  sandboxPanel();
}

// ------------------------------------------------------------- practicals
const session = new Session({
  world, lab, panel, interact, toast,
  onExit: () => { location.hash = '#/practicals'; },
  onChange: () => renderInventory(),
});
window.__session = session;

function practicalListHTML() {
  const card = (p, code) => `
    <button class="prac-card" data-prac="${p.id}">
      <span class="badges"><span class="badge code">${esc(code)}</span>${p.levels.map(badge).join('')}</span>
      <strong>${esc(p.title)}</strong>
      <span class="desc">${esc(p.summary)}</span>
    </button>`;
  const boards = app.board === 'all' ? BOARDS : [app.board];
  const levels = app.level === 'all' ? ['A-level', 'GCSE'] : [app.level];
  const chips = ['all', ...BOARDS].map((b) => `<button class="${app.board === b ? 'on' : ''}" data-board="${b}">${b === 'all' ? 'All boards' : b}</button>`).join('');
  const sections = boards.flatMap((board) => levels.map((level) => {
    const list = practicalsFor(board, level);
    if (!list.length) return '';
    const word = board === 'AQA' ? 'required practicals' : board === 'Edexcel' ? 'core practicals' : 'PAGs';
    return `<div class="group-title">${board} ${level} ${word}</div><div class="prac-cards">${list.map(({ p, s }) => card(p, s.code)).join('')}</div>`;
  })).join('');
  return `<div class="board-filter seg" role="group" aria-label="Exam board">${chips}</div>${sections}`;
}

function enterPracticals() {
  session.stop();
  app.mode = 'practicals';
  interact.select(null);
  world.clear();
  lab.home();
  sidebar.innerHTML = `<div class="side-head"><h2>Practicals</h2><p>Choose your exam board, then a practical.</p></div>${practicalListHTML()}`;
  sidebar.querySelectorAll('[data-prac]').forEach((b) => { b.onclick = () => { location.hash = `#/practical/${b.dataset.prac}`; sidebar.classList.remove('open'); }; });
  sidebar.querySelectorAll('[data-board]').forEach((b) => { b.onclick = () => { app.board = b.dataset.board; localStorage.setItem('vpl-board', app.board); enterPracticals(); }; });
  panel.innerHTML = `
    <div class="panel-body">
      <div class="eyebrow">Practicals</div>
      <h2>Do the real thing</h2>
      <p class="lead">You start with an empty bench. Take the apparatus you need, set it up, take your own readings and analyse them — just like in a real lab.</p>
      <p>Every AQA, Edexcel and OCR physics practical for GCSE and A-level is here. Choose your exam board on the left to see your list, numbered as in your specification.</p>
      <h3>Choose how much help you want</h3>
      <div class="mode-cards">
        <div><b>Demo</b><span>The lab sets up and runs the practical step by step while you watch. Great for learning the method.</span></div>
        <div><b>Guided</b><span>You do each step. It ticks off when your set-up is right, with hints and a “Show me” button if you get stuck.</span></div>
        <div><b>Independent</b><span>Just the aim, the kit and a results table. Check your set-up when you're ready.</span></div>
      </div>
      <p class="muted small">You can switch between them at any time during a practical. Your progress is saved in this browser.</p>
    </div>`;
}

function enterPractical(id, mode) {
  const p = PRACTICALS.find((x) => x.id === id);
  if (!p) { location.hash = '#/practicals'; return; }
  interact.select(null);
  app.mode = 'practical';
  app.showAll = false;
  app.search = '';
  if (session.p?.id === id) { if (mode && mode !== session.mode) session.setMode(mode); }
  else session.start(p, mode);
  renderInventory();
}

// ------------------------------------------------------------------ routing
function setModeTabs() {
  document.querySelectorAll('.modes a').forEach((a) => a.classList.toggle('active', a.dataset.mode === (app.mode === 'practical' ? 'practicals' : app.mode)));
}

function route() {
  const [section, a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (section === 'practical' && a) enterPractical(a, MODES.some(([k]) => k === b) ? b : undefined);
  else if (section === 'practicals') enterPracticals();
  else { if (section !== 'sandbox') history.replaceState(null, '', '#/sandbox'); enterSandbox(); }
  setModeTabs();
}
window.addEventListener('hashchange', route);

// ------------------------------------------------------------------ chrome
function applyLevelButtons() {
  document.querySelectorAll('#level-filter button').forEach((b) => b.classList.toggle('active', b.dataset.level === app.level));
}
document.querySelectorAll('#level-filter button').forEach((b) => {
  b.onclick = () => {
    app.level = b.dataset.level;
    localStorage.setItem('vpl-level', app.level);
    applyLevelButtons();
    if (app.mode === 'practicals') enterPracticals(); else renderInventory();
  };
});
applyLevelButtons();
$('#btn-menu').onclick = () => sidebar.classList.toggle('open');
$('#stage').addEventListener('pointerdown', () => sidebar.classList.remove('open'));

const help = $('#help');
$('#btn-help').onclick = () => { help.hidden = false; };
help.addEventListener('click', (e) => { if (e.target === help || e.target.closest('[data-close]')) { help.hidden = true; localStorage.setItem('vpl-seen-help', '2'); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') help.hidden = true; });
window.addEventListener('beforeunload', () => { saveSandbox(); session.save(true); });

function safeParse(s) { try { return JSON.parse(s); } catch { return null; } }

// Graphics quality: ?quality=low|medium|high to force it, ?fps to show a frame-rate meter.
const params = new URLSearchParams(location.search);
const forced = { high: 0, medium: 1, low: 3 }[params.get('quality')];
if (forced !== undefined) { lab.lockQuality = true; lab.setQuality(forced); }
else if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) lab.setQuality(1);
lab.onQuality = (q) => { if (q >= 2) toast('Graphics simplified to keep things running smoothly on this device.'); };
if (params.has('fps')) {
  const meter = document.createElement('div');
  meter.className = 'fps';
  $('#stage').appendChild(meter);
  setInterval(() => { meter.textContent = `${(lab.fps || 0).toFixed(0)} fps · quality ${['high', 'medium', 'low-shadow', 'low'][lab.quality || 0]}`; }, 500);
}

route();
setTimeout(() => $('#loading').classList.add('gone'), 300);
if (localStorage.getItem('vpl-seen-help') !== '2') help.hidden = false;
