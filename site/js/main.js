// App controller: modes, routing (#/explore, #/practicals, #/practical/<id>/<step>), panels.
import { Lab } from './lab.js';
import { APPARATUS, CATEGORIES, byId } from './apparatus/catalogue.js';
import { layoutExplore } from './explore.js';
import { PRACTICALS, PLANNED } from './practicals/index.js';
import { Runner } from './runner.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const badge = (l) => `<span class="badge ${l === 'GCSE' ? 'gcse' : 'alevel'}">${l}</span>`;

const sidebar = $('#sidebar'), panel = $('#panel'), tooltip = $('#tooltip'), floatCard = $('#float-card');
const app = { mode: null, level: localStorage.getItem('vpl-level') || 'all', exploreLevel: null, selected: null, search: '' };

let lab;
try {
  lab = new Lab($('#viewport'));
} catch (err) {
  console.error(err);
  $('#loading').innerHTML = '<p style="max-width:420px;text-align:center">Sorry — your browser could not start 3D graphics (WebGL). Try updating your browser, or turning on hardware acceleration in its settings.</p>';
  throw err;
}

window.__lab = lab; // handy for debugging in the console

const levelOk = (levels) => app.level === 'all' || levels.includes(app.level);

// ------------------------------------------------------------------ toast
let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2600);
}

// ------------------------------------------------------------- apparatus card
function apparatusHTML(def, { compact = false } = {}) {
  return `
    <div class="eyebrow">${esc(def.category)}</div>
    <h2>${esc(def.name)}</h2>
    <div class="badges" style="margin-bottom:8px">${def.levels.map(badge).join('')}</div>
    <p class="lead">${esc(def.summary)}</p>
    ${def.resolution ? `<dl class="kv"><dt>Resolution</dt><dd>${esc(def.resolution)}</dd></dl>` : ''}
    ${def.howTo?.length ? `<h3>How to use it</h3><ol>${def.howTo.map((h) => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}
    ${def.tips?.length && !compact ? `<h3>Watch out for</h3><ul>${def.tips.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
    ${compact && def.tips?.length ? `<div class="callout tip">${esc(def.tips[0])}</div>` : ''}`;
}

function showApparatus(id, { focus = true } = {}) {
  const def = byId[id];
  if (!def) return;
  const obj = lab.apparatus(id)[0];
  if (app.mode === 'explore') {
    app.selected = id;
    panel.innerHTML = `<div class="panel-body">${apparatusHTML(def)}
      <div class="actions"><button class="btn" id="btn-back-welcome">&larr; Back to overview</button></div></div>`;
    $('#btn-back-welcome').onclick = () => { location.hash = '#/explore'; };
    sidebar.querySelectorAll('[data-app]').forEach((b) => b.classList.toggle('active', b.dataset.app === id));
    lab.setHighlight(obj ? [obj] : []);
    if (history.replaceState) history.replaceState(null, '', `#/explore/${id}`);
  } else {
    floatCard.innerHTML = `<button class="close" aria-label="Close">&times;</button><div class="panel-body">${apparatusHTML(def, { compact: true })}</div>`;
    floatCard.hidden = false;
    floatCard.querySelector('.close').onclick = () => { floatCard.hidden = true; };
  }
  if (focus && obj) lab.focus(obj);
  else if (focus && !obj) toast(`${def.name} isn't on the bench right now.`);
}

// ------------------------------------------------------------------ explore
function renderExploreSidebar() {
  const q = app.search.trim().toLowerCase();
  const groups = CATEGORIES.map((cat) => {
    const items = APPARATUS.filter((a) => a.category === cat && levelOk(a.levels) && (!q || a.name.toLowerCase().includes(q) || a.summary.toLowerCase().includes(q)));
    if (!items.length) return '';
    return `<div class="group-title">${esc(cat)}</div><ul class="list">${items.map((a) => `
      <li><button data-app="${a.id}" class="${a.id === app.selected ? 'active' : ''}">
        <span>${esc(a.name)}</span>${a.levels.length === 1 ? `<span class="badges">${badge(a.levels[0])}</span>` : ''}
      </button></li>`).join('')}</ul>`;
  }).join('');
  sidebar.innerHTML = `
    <div class="side-head">
      <h2>Apparatus</h2>
      <p>Click an item to find it on the bench.</p>
      <input class="search" type="search" placeholder="Search apparatus…" value="${esc(app.search)}" aria-label="Search apparatus">
    </div>
    ${groups || '<p class="empty-hint">Nothing matches that search.</p>'}`;
  const input = sidebar.querySelector('.search');
  input.oninput = () => {
    app.search = input.value;
    const pos = input.selectionStart;
    renderExploreSidebar();
    const again = sidebar.querySelector('.search');
    again.focus(); again.setSelectionRange(pos, pos);
  };
  sidebar.querySelectorAll('[data-app]').forEach((b) => {
    b.onclick = () => { showApparatus(b.dataset.app); sidebar.classList.remove('open'); };
  });
}

function renderWelcome() {
  app.selected = null;
  lab.setHighlight([]);
  panel.innerHTML = `
    <div class="panel-body">
      <div class="eyebrow">Welcome</div>
      <h2>Your virtual physics lab</h2>
      <p class="lead">No lab? No problem. Everything on these benches is real school apparatus, modelled in 3D.</p>
      <h3>Get started</h3>
      <ul>
        <li><b>Look around</b> — drag to rotate, scroll or pinch to zoom.</li>
        <li><b>Click any apparatus</b> to learn what it does, how to read it, and its resolution.</li>
        <li><b>Practicals</b> take you through a full experiment step by step, with readings, a results table and a graph.</li>
      </ul>
      <div class="actions"><a class="btn primary" href="#/practicals" style="text-decoration:none">Try a practical &rarr;</a></div>
      <h3>In the lab</h3>
      <p>${APPARATUS.filter((a) => levelOk(a.levels)).length} pieces of apparatus across ${CATEGORIES.length} areas of physics${app.level !== 'all' ? ` (showing ${app.level})` : ''}.</p>
    </div>`;
}

function enterExplore(selectId) {
  closeRunner();
  floatCard.hidden = true;
  if (app.mode !== 'explore' || app.exploreLevel !== app.level) {
    layoutExplore(lab, (def) => levelOk(def.levels));
    app.exploreLevel = app.level;
    lab.home();
  }
  app.mode = 'explore';
  renderExploreSidebar();
  if (selectId && byId[selectId]) showApparatus(selectId);
  else renderWelcome();
}

// --------------------------------------------------------------- practicals
let runner = null;
function closeRunner() {
  if (runner?.practical) runner.stop();
}

function renderPracticalList() {
  const cards = PRACTICALS.filter((p) => levelOk(p.levels)).map((p) => `
    <button class="prac-card" data-prac="${p.id}">
      <span class="badges">${p.levels.map(badge).join('')}</span>
      <strong>${esc(p.title)}</strong>
      <span class="desc">${esc(p.summary)}</span>
    </button>`).join('');
  const soon = PLANNED.filter((p) => levelOk(p.levels)).map((p) => `
    <button class="prac-card" disabled>
      <span class="badges">${p.levels.map(badge).join('')}<span class="badge soon">Coming soon</span></span>
      <strong>${esc(p.title)}</strong>
      <span class="desc">${esc(p.summary)}</span>
    </button>`).join('');
  sidebar.innerHTML = `
    <div class="side-head"><h2>Practicals</h2><p>Choose a practical to work through.</p></div>
    <div class="prac-cards">${cards || '<p class="empty-hint">No practicals at this level yet.</p>'}</div>
    ${soon ? `<div class="group-title">Coming soon</div><div class="prac-cards">${soon}</div>` : ''}`;
  sidebar.querySelectorAll('[data-prac]').forEach((b) => {
    b.onclick = () => { location.hash = `#/practical/${b.dataset.prac}/1`; sidebar.classList.remove('open'); };
  });
}

function enterPracticals() {
  closeRunner();
  floatCard.hidden = true;
  if (app.mode !== 'explore') { layoutExplore(lab, (def) => levelOk(def.levels)); app.exploreLevel = app.level; lab.home(); }
  app.mode = 'practicals';
  renderPracticalList();
  const first = PRACTICALS.filter((p) => levelOk(p.levels))[0];
  panel.innerHTML = `
    <div class="panel-body">
      <div class="eyebrow">Practicals</div>
      <h2>Learn the method, step by step</h2>
      <p class="lead">Each practical sets up the apparatus for you, then walks you through the method. You take the readings, and the lab builds your results table and graph.</p>
      <h3>Each practical covers</h3>
      <ul>
        <li>The aim and the physics behind it</li>
        <li>Independent, dependent and control variables</li>
        <li>Safety and risk</li>
        <li>Every step of the method, with tips on accuracy</li>
        <li>Analysis, conclusion and evaluation</li>
      </ul>
      ${first ? `<div class="actions"><a class="btn primary" href="#/practical/${first.id}/1" style="text-decoration:none">Start: ${esc(first.title)} &rarr;</a></div>` : ''}
    </div>`;
}

function enterPractical(id, step) {
  const p = PRACTICALS.find((x) => x.id === id);
  if (!p) { location.hash = '#/practicals'; return; }
  floatCard.hidden = true;
  app.mode = 'practical';
  app.exploreLevel = null;
  if (!runner) {
    runner = new Runner({
      lab, panel, sidebar, toast,
      onExit: () => { location.hash = '#/practicals'; },
      onApparatusClick: (aid) => showApparatus(aid),
    });
  }
  if (runner.practical?.id === id) runner.go(Math.max(0, Math.min(step, runner.steps.length - 1)));
  else runner.start(p, step);
}

// ------------------------------------------------------------------ routing
function setModeTabs(mode) {
  document.querySelectorAll('.modes a').forEach((a) => a.classList.toggle('active', a.dataset.mode === (mode === 'practical' ? 'practicals' : mode)));
}

function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/');
  const [section, a, b] = parts;
  if (section === 'practical' && a) {
    if (app.mode === 'practical' && runner?.practical?.id === a && runner.index === (parseInt(b, 10) || 1) - 1) return;
    enterPractical(a, (parseInt(b, 10) || 1) - 1);
  } else if (section === 'practicals') {
    enterPracticals();
  } else {
    if (app.mode === 'explore' && a && app.exploreLevel === app.level) { showApparatus(a); setModeTabs('explore'); return; }
    enterExplore(a);
  }
  setModeTabs(app.mode);
}

window.addEventListener('hashchange', route);

// ------------------------------------------------------------- 3D picking
lab.onHover = (obj, e) => {
  if (!obj || !e) { tooltip.hidden = true; return; }
  const def = byId[obj.userData.apparatusId];
  const rect = $('#stage').getBoundingClientRect();
  tooltip.innerHTML = `${esc(def?.name || obj.userData.apparatusId)}<small>Click for details</small>`;
  tooltip.style.left = `${e.clientX - rect.left}px`;
  tooltip.style.top = `${e.clientY - rect.top}px`;
  tooltip.hidden = false;
};
lab.onPick = (obj) => {
  if (!obj) return;
  tooltip.hidden = true;
  showApparatus(obj.userData.apparatusId, { focus: app.mode === 'explore' });
};

// ------------------------------------------------------------------ chrome
function applyLevelButtons() {
  document.querySelectorAll('#level-filter button').forEach((b) => b.classList.toggle('active', b.dataset.level === app.level));
}
document.querySelectorAll('#level-filter button').forEach((b) => {
  b.onclick = () => {
    app.level = b.dataset.level;
    localStorage.setItem('vpl-level', app.level);
    applyLevelButtons();
    if (app.mode === 'explore') enterExplore(app.selected && levelOk(byId[app.selected].levels) ? app.selected : null);
    else if (app.mode === 'practicals') { renderPracticalList(); layoutExplore(lab, (def) => levelOk(def.levels)); app.exploreLevel = app.level; }
  };
});
applyLevelButtons();

$('#btn-reset-view').onclick = () => {
  if (app.mode === 'practical' && runner?.practical?.overview) lab.focus(runner.practical.overview);
  else lab.home();
};
$('#btn-menu').onclick = () => sidebar.classList.toggle('open');
$('#stage').addEventListener('pointerdown', () => sidebar.classList.remove('open'));

const help = $('#help');
$('#btn-help').onclick = () => { help.hidden = false; };
help.addEventListener('click', (e) => { if (e.target === help || e.target.closest('[data-close]')) { help.hidden = true; localStorage.setItem('vpl-seen-help', '1'); } });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { help.hidden = true; floatCard.hidden = true; } });

route();
setTimeout(() => $('#loading').classList.add('gone'), 300);
if (!localStorage.getItem('vpl-seen-help')) help.hidden = false;
