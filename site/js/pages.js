// The screens outside the lab: home, practicals library and the start page for a practical.
import { refresh } from './online.js';
import { $, $$, esc, store, savedWork, started, picture, MODES } from './ui.js';
import { BOARDS, LEVELS, TOPICS, TOPIC_OF, ALL_IDS, countFor } from './practicals/specs.js';
import { pendulumWave } from './wave.js';

/** The same colours as the labels on the apparatus cupboards. */
const TOPIC_COLOUR = { 'Forces and motion': '#c8352b', Materials: '#2f6fde', Electricity: '#b7791f', Waves: '#1e8a5a', 'Thermal physics': '#c2571a', Fields: '#6b46a8', 'Quantum and nuclear': '#a8327d' };
const TOUR = [
  ['watch', 'Watch it done', 'Each step is acted out in 3D, from setting up to the graph, with the key points labelled.', 'A circuit being built in the lab, with labels on two lamps and the method ticked off beside it'],
  ['do', 'Do it yourself', 'Fetch the kit, wire it up, read the real scales. It tells you what went wrong, not just that it did.', 'Measuring the length of a pendulum by dragging a line along a ruler'],
  ['mark', 'Get it marked', 'Write it up and see how AQA, Edexcel or OCR would mark it, with what to add for the next mark.', 'A finished graph, with a write-up marked six out of six'],
];

const WAYS = { demo: 'Watch it done', guided: 'Do it with help', independent: 'Do it on your own' };

const loadPracticals = () => import('./practicals/index.js');
const href = (o) => `#/practicals?${new URLSearchParams(Object.entries(o).filter(([, v]) => v && v !== 'all'))}`;
const tableFilled = (s) => (s.rows || []).filter((r) => Object.values(r).some((v) => v !== '' && v != null)).length;

// ------------------------------------------------------------------ home
export async function homePage(page, _params, live) {
  const tiles = LEVELS.map((l) => `<div class="course-row"><h3>${l}</h3>${BOARDS.map((b) => `<a href="${href({ board: b, level: l })}"><b>${countFor(b, l)}</b><span>${b}</span></a>`).join('')}</div>`).join('');
  const first = [['g-waves', 'Waves in a ripple tank', 'GCSE'], ['a7-pendulum', 'Find g with a pendulum', 'A-level'], ['g-ramp', 'Race a trolley down a ramp', 'GCSE'], ['a2-interference', 'Split a laser beam', 'A-level']];
  page.innerHTML = `
    <section class="hero">
      <canvas class="wave" id="wave" aria-hidden="true"></canvas>
      <div class="hero-text">
        <h1>Do your Ohmwork.</h1>
        <p class="tagline">Add some resistance training to your exam preparation.</p>
        <p>${ALL_IDS.length} GCSE and A-level physics practicals, in a 3D lab that never closes. Watch it, do it, get it marked.</p>
        <div class="hero-actions"><a class="btn cta" href="#/practicals">Choose a practical</a><a class="btn ghost" href="#/sandbox">Open the sandbox</a></div>
        <p class="here" id="here" hidden><i></i><span></span></p>
      </div>
      <p class="wave-note"><b>Pull these and let go.</b> Shorter strings swing faster, so they drift apart, then line up again.</p>
    </section>

    <section class="wrap" id="continue" hidden></section>

    <section class="tour wrap">
      <h2>From “what’s a fiducial marker?” to full marks</h2>
      <div class="tour-in">
        <div class="tour-tabs" role="tablist" aria-label="How it works">${TOUR.map(([k, t, x], n) => `<button type="button" role="tab" id="tour-${k}" aria-selected="${!n}" aria-controls="tour-pic"><b>${t}</b><span>${x}</span></button>`).join('')}</div>
        <div class="tour-pic" id="tour-pic" role="tabpanel" aria-labelledby="tour-watch">${TOUR.map(([k, , , alt], n) => `<img src="img/site/tour-${k}.webp" alt="${alt}" width="1280" height="744" ${n ? 'class="off" loading="lazy"' : ''} decoding="async">`).join('')}</div>
      </div>
    </section>

    <section class="courses"><div class="wrap">
      <div class="courses-text"><h2>Find your course</h2><p>Each number is how many practicals match that specification. There’s extra practice for every topic too.</p><a class="btn ghost" href="#/practicals">Browse all ${ALL_IDS.length}</a></div>
      <div class="course-rows">${tiles}</div>
    </div></section>

    <section class="wrap starters"><h2>Good ones to start with</h2>
      <div class="starter-grid">${first.map(([id, t, l]) => `<a href="#/practical/${id}" style="--t:${TOPIC_COLOUR[TOPIC_OF[id]]}">${picture(id)}<span><b>${t}</b>${l}</span></a>`).join('')}</div>
    </section>

    <section class="free"><img src="img/site/sandbox.webp" alt="The lab, with a circuit and an oscilloscope on the bench" width="1600" height="800" loading="lazy" decoding="async">
      <div class="wrap"><div><h2>No instructions. Just the kit.</h2><p>The sandbox gives you cupboards of apparatus and an empty bench. Build any circuit, bend any beam, break nothing. Leave the door alone.</p><a class="btn cta" href="#/sandbox">Open the sandbox</a> <a class="btn ghost" href="#/labs">My labs</a></div></div></section>

    <section class="wrap duo">
      <div><h2>Teaching a class?</h2><p>Set practicals with one link, then collect marks and write-ups. Nobody needs an account, and there’s nothing to install.</p><a class="btn" href="#/class">See how it works</a></div>
      <div><h2>Found a bug? Got an idea?</h2><p>This lab is still growing. Tell us what’s broken, confusing or missing.</p><button type="button" class="btn" data-feedback>Give feedback</button></div>
    </section>`;

  pendulumWave($('#wave')); refresh();
  const tabs = $$('.tour-tabs button', page), pics = $$('.tour-pic img', page);
  const pick = (n, focus) => { tabs.forEach((b, k) => { b.setAttribute('aria-selected', k === n); b.tabIndex = k === n ? 0 : -1; }); pics.forEach((m, k) => m.classList.toggle('off', k !== n)); $('#tour-pic').setAttribute('aria-labelledby', tabs[n].id); if (focus) tabs[n].focus(); };
  tabs.forEach((b, n) => { b.onclick = () => pick(n); b.onkeydown = (e) => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((n + d + tabs.length) % tabs.length, true); } }; });
  pick(0);

  // Work in progress needs the practicals themselves, so it arrives a moment later.
  const recent = ALL_IDS.map((id) => ({ id, s: savedWork(id) })).filter((x) => started(x.s)).sort((a, b) => (b.s.at || 0) - (a.s.at || 0)).slice(0, 3);
  if (recent.length) {
    loadPracticals().then(({ byPracticalId }) => {
      const box = $('#continue');
      if (!live() || !box) return;
      box.innerHTML = `<h2>Carry on</h2><div class="grid">${recent.map(({ id, s }) => card(byPracticalId[id], { note: progressText(byPracticalId[id], s), to: `#/practical/${id}/${s.mode || 'guided'}` })).join('')}</div>`;
      box.hidden = false;
    });
  } else {
    (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => loadPracticals()); // warm the cache
  }
  return '';
}

function progressText(p, s) {
  const n = tableFilled(s);
  if (n) return `${n} reading${n === 1 ? '' : 's'} recorded`;
  return s.mode === 'independent' ? 'Started' : `Step ${Math.min(s.index + 1, p.steps.length)} of ${p.steps.length}`;
}

function card(p, { code = '', note = '', to = `#/practical/${p.id}` } = {}) {
  return `<a class="card" href="${to}">
    <span class="card-pic">${picture(p.id)}<span class="topic" style="--t:${TOPIC_COLOUR[p.topic]}">${esc(p.topic)}</span></span>
    <span class="card-body"><span class="card-title">${esc(p.title)}</span>
    ${note ? `<span class="card-note">${esc(note)}</span>` : `<span class="card-sum">${esc(p.summary)}</span>`}
    ${code ? `<span class="code">${esc(code)}</span>` : ''}</span></a>`;
}

// --------------------------------------------------------------- library
export async function libraryPage(page, params, live) {
  const { library } = await loadPracticals();
  if (!live()) return '';
  const has = Object.keys(params).length > 0;
  const f = {
    board: BOARDS.includes(params.board) ? params.board : has ? 'all' : store.get('vpl-board') || 'all',
    level: LEVELS.includes(params.level) ? params.level : has ? 'all' : store.get('vpl-level') || 'all',
    topic: TOPICS.includes(params.topic) ? params.topic : 'all',
    q: params.q || '',
  };
  const seg = (key, label, opts) => `<fieldset class="seg"><legend class="sr">${label}</legend>${opts.map(([v, t]) => `<label><input type="radio" name="${key}" value="${v}" ${f[key] === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;
  page.innerHTML = `
    <div class="band"><div class="wrap"><h1>Practicals</h1>
      <form class="filters" role="search">
        ${seg('board', 'Exam board', [['all', 'All boards'], ...BOARDS.map((b) => [b, b])])}
        ${seg('level', 'Level', [['all', 'Both levels'], ...LEVELS.map((l) => [l, l])])}
        <input type="search" name="q" placeholder="Search" aria-label="Search practicals" value="${esc(f.q)}">
        <fieldset class="chips"><legend class="sr">Topic</legend>${[['all', 'All topics'], ...TOPICS.map((t) => [t, t])].map(([v, t]) => `<label ${TOPIC_COLOUR[v] ? `style="--t:${TOPIC_COLOUR[v]}"` : 'class="any"'}><input type="radio" name="topic" value="${esc(v)}" ${f.topic === v ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>
      </form></div></div>
    <div class="wrap lib"><div id="results" aria-live="polite"></div></div>`;
  const form = $('.filters', page);
  form.onsubmit = (e) => e.preventDefault();
  const draw = () => {
    const sections = library(f);
    $('#results', page).classList.toggle('by-topic', f.board === 'all'); // the headings already say the topic
    $('#results', page).innerHTML = sections.map((s) => `
      <section><h2>${esc(s.title)}</h2>${s.note ? `<p class="muted">${esc(s.note)}</p>` : ''}
        <div class="grid">${s.items.map(({ p, code }) => { const w = savedWork(p.id); return card(p, { code, note: started(w) ? progressText(p, w) : '' }); }).join('')}</div>
      </section>`).join('') || `<div class="none"><p>No practicals match those filters.</p><button type="button" class="btn" id="clear-filters">Clear filters</button></div>`;
    $('#clear-filters', page)?.addEventListener('click', () => { location.hash = '#/practicals?board=all'; });
  };
  form.oninput = () => {
    const d = new FormData(form);
    for (const k of ['board', 'level', 'topic', 'q']) f[k] = d.get(k) ?? '';
    store.set('vpl-board', f.board); store.set('vpl-level', f.level);
    history.replaceState(history.state, '', href(f));
    draw();
  };
  draw();
  return 'Practicals';
}

// ------------------------------------------------------------ start page
export async function startPage(page, id, live) {
  const [{ byPracticalId }, { byId }] = await Promise.all([loadPracticals(), import('./apparatus/catalogue.js')]);
  if (!live()) return '';
  const p = byPracticalId[id];
  if (!p) return notFoundPage(page);
  const work = savedWork(id);
  const going = started(work);
  const mode = (going && work.mode) || 'guided';
  const codes = p.specs.length
    ? `<ul class="codes">${p.specs.map((s) => `<li>${esc(s.board)} ${esc(s.level)} <b>${esc(s.code)}</b></li>`).join('')}</ul>`
    : `<ul class="codes"><li>Extra practice · ${p.levels.join(' and ')}</li></ul>`;
  page.innerHTML = `
    <article class="start"><div class="band"><div class="wrap">
      <nav class="trail" aria-label="Breadcrumb"><a href="#/practicals">Practicals</a><span class="topic" style="--t:${TOPIC_COLOUR[p.topic]}">${esc(p.topic)}</span></nav>
      <div class="start-top">
        <div>
          <h1>${esc(p.title)}</h1>
          ${codes}
          <p class="aim">${p.aim}</p>
          <div class="choose">
            ${going ? `<div class="row"><a class="btn primary big" href="#/practical/${id}/${mode}">Carry on</a><button type="button" class="btn quiet" id="restart">Start again</button><span class="muted">${esc(progressText(p, work))}</span></div>` : ''}
            ${MODES.map((m) => `<a class="choice" href="#/practical/${id}/${m.id}" data-mode="${m.id}"><span><b>${WAYS[m.id]}</b>${m.text}</span><i aria-hidden="true">${m.id === 'demo' ? '&#9654;&#xFE0E;' : '&rsaquo;'}</i></a>`).join('')}
          </div>
        </div>
        <div class="start-pic">${picture(p.id, 'p', `The finished set-up for ${p.title}`)}</div>
      </div></div></div><div class="wrap">

      <section><h2>What you’ll use</h2>
        <ul class="kit">${p.kit.map((k) => `<li>${picture(k.id, 'a')}<span>${k.qty > 1 ? `${k.qty} × ` : ''}${esc(byId[k.id]?.name || k.id)}</span></li>`).join('')}</ul>
      </section>
      <div class="cols">
        <section><h2>Variables</h2>
          <dl class="vars"><dt>You change</dt><dd>${p.variables.independent}</dd><dt>You measure</dt><dd>${p.variables.dependent}</dd><dt>You keep the same</dt><dd>${p.variables.control.join('; ')}</dd></dl>
        </section>
        <section><h2>Staying safe in a real lab</h2><ul class="plain">${p.safety.map((s) => `<li>${s}</li>`).join('')}</ul></section>
      </div>
      <section class="physics"><h2>The physics</h2>${p.theory}</section>
      <section class="try-q"><div><h2>Test yourself</h2><p>Three exam-style questions on this practical, with the mark points.</p></div><a class="btn primary" href="#/revise?p=${id}">Answer 3 questions</a></section>
    </div></article>`;
  $('#restart', page)?.addEventListener('click', () => { store.remove(`vpl-prac-${id}`); location.hash = `#/practical/${id}/${mode}`; });
  // fetch the 3D engine while they read this page, so the lab opens straight away
  (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => import('./labscreen.js').catch(() => {}));
  return p.title;
}

export async function notFoundPage(page) {
  page.innerHTML = `<div class="wrap none"><h1>That page isn’t here</h1><p>The link may be old or mistyped.</p><p><a class="btn primary" href="#/practicals">See all practicals</a></p></div>`;
  return 'Not found';
}
