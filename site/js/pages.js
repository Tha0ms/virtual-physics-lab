// The screens outside the lab: home, practicals library and the start page for a practical.
import { $, $$, esc, store, savedWork, started, picture, MODES } from './ui.js';
import { BOARDS, LEVELS, TOPICS, ALL_IDS, countFor } from './practicals/specs.js';

const loadPracticals = () => import('./practicals/index.js');
const href = (o) => `#/practicals?${new URLSearchParams(Object.entries(o).filter(([, v]) => v && v !== 'all'))}`;
const tableFilled = (s) => (s.rows || []).filter((r) => Object.values(r).some((v) => v !== '' && v != null)).length;

// ------------------------------------------------------------------ home
export async function homePage(page, _params, live) {
  const matrix = BOARDS.map((b) => `<tr><th scope="row">${b}</th>${LEVELS.map((l) => `<td><a href="${href({ board: b, level: l })}"><b>${l}</b><span>${countFor(b, l)} practicals</span></a></td>`).join('')}</tr>`).join('');
  page.innerHTML = `
    <section class="hero">
      <div class="hero-text">
        <h1>A physics lab that’s always open</h1>
        <p>Set up real experiments on a 3D bench, take your own readings and plot your results. Free, in your browser, for GCSE and A-level.</p>
        <div class="hero-actions">
          <a class="btn cta" href="#/practicals">Choose a practical</a>
          <a class="btn ghost" href="#/sandbox">Open the sandbox</a>
        </div>
      </div>
      <div class="hero-shot">${picture('hero', 'site', 'A trolley, runway and light gates set up on the 3D lab bench')}</div>
    </section>

    <section class="wrap" id="continue" hidden></section>

    <section class="wrap split">
      <div>
        <h2>Find your course</h2>
        <p class="muted">Practicals are listed with the codes from each specification, and there is extra practice for every topic.</p>
        <p><a class="more" href="#/practicals">Browse all ${ALL_IDS.length} practicals</a></p>
      </div>
      <table class="matrix"><caption class="sr">Practicals by exam board and level</caption><tbody>${matrix}</tbody></table>
    </section>

    <section class="wrap">
      <h2>As much help as you need</h2>
      <div class="ways">${MODES.map((m) => `<div><h3>${m.name}</h3><p>${m.text}</p></div>`).join('')}</div>
    </section>

    <section class="wrap split sandbox-strip">
      <div class="shot">${picture('sandbox', 'site', 'A circuit with a power supply, lamp, resistor and meters built in the sandbox')}</div>
      <div>
        <h2>Or build your own experiment</h2>
        <p>The sandbox is an empty bench and cupboards full of apparatus. Circuits, waves, light, springs, heating and radiation all behave as they should, so you can try whatever you like.</p>
        <p><a class="btn" href="#/sandbox">Open the sandbox</a></p>
      </div>
    </section>

    <footer class="foot"><p>Virtual Physics Lab is free and is not connected with AQA, Pearson Edexcel or OCR. Always check your own specification for the official requirements.</p></footer>`;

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
    <span class="card-pic">${picture(p.id)}</span>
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
    <div class="wrap lib">
      <h1>Practicals</h1>
      <form class="filters" role="search">
        ${seg('board', 'Exam board', [['all', 'All boards'], ...BOARDS.map((b) => [b, b])])}
        ${seg('level', 'Level', [['all', 'Both levels'], ...LEVELS.map((l) => [l, l])])}
        <select name="topic" aria-label="Topic"><option value="all">All topics</option>${TOPICS.map((t) => `<option ${f.topic === t ? 'selected' : ''}>${t}</option>`).join('')}</select>
        <input type="search" name="q" placeholder="Search practicals" aria-label="Search practicals" value="${esc(f.q)}">
      </form>
      <div id="results" aria-live="polite"></div>
    </div>`;
  const form = $('.filters', page);
  form.onsubmit = (e) => e.preventDefault();
  const draw = () => {
    const sections = library(f);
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
  let mode = going ? work.mode || 'guided' : 'guided';
  const codes = p.specs.length
    ? `<ul class="codes">${p.specs.map((s) => `<li>${esc(s.board)} ${esc(s.level)} <b>${esc(s.code)}</b></li>`).join('')}</ul>`
    : `<ul class="codes"><li>Extra practice · ${p.levels.join(' and ')}</li></ul>`;
  page.innerHTML = `
    <article class="wrap start">
      <nav class="trail" aria-label="Breadcrumb"><a href="#/practicals">Practicals</a></nav>
      <div class="start-top">
        <div>
          <h1>${esc(p.title)}</h1>
          ${codes}
          <p class="aim">${p.aim}</p>
          <form class="choose">
            <fieldset><legend>How much help do you want?</legend>
              ${MODES.map((m) => `<label class="choice"><input type="radio" name="mode" value="${m.id}" ${m.id === mode ? 'checked' : ''}><span><b>${m.name}</b>${m.text}</span></label>`).join('')}
            </fieldset>
            <div class="row"><button class="btn primary big">${going ? 'Carry on' : 'Start the practical'}</button>
            ${going ? `<button type="button" class="btn quiet" id="restart">Start again</button><span class="muted">${esc(progressText(p, work))}</span>` : ''}</div>
          </form>
        </div>
        <div class="start-pic">${picture(p.id, 'p', `The finished set-up for ${p.title}`)}</div>
      </div>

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
    </article>`;
  $$('input[name=mode]', page).forEach((r) => { r.onchange = () => { mode = r.value; }; });
  $('.choose', page).onsubmit = (e) => { e.preventDefault(); location.hash = `#/practical/${id}/${mode}`; };
  $('#restart', page)?.addEventListener('click', () => { store.remove(`vpl-prac-${id}`); location.hash = `#/practical/${id}/${mode}`; });
  // fetch the 3D engine while they read this page, so the lab opens straight away
  (window.requestIdleCallback || ((f) => setTimeout(f, 800)))(() => import('./labscreen.js').catch(() => {}));
  return p.title;
}

export async function notFoundPage(page) {
  page.innerHTML = `<div class="wrap none"><h1>That page isn’t here</h1><p>The link may be old or mistyped.</p><p><a class="btn primary" href="#/practicals">See all practicals</a></p></div>`;
  return 'Not found';
}
