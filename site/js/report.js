// The Safety and Write-up tabs: risk assessments, write-ups and marks.
//   Watch       – a finished risk assessment and a model write-up, marked so you can see why it scores
//   Guided      – choose from sensible options, sentence starters, and help with what is missing
//   Independent – blank pages, marked when you hand it in
import { me, canJoin } from './online.js';
import { esc, sci, store } from './ui.js';
import { HAZARDS, hazardsFor, needsSpecs, needsClamp, rating, LIKELY, SERIOUS } from './practicals/safety.js';
import { mark, model, readRisks, plain } from './marking.js';
import { headline } from './board.js';
import { drawGraph } from './graph.js';
import { BOARDS } from './practicals/specs.js';

const NAMES = { independent: 'Independent variable (what you change)', dependent: 'Dependent variable (what you measure)', control: 'Control variables (what you keep the same)' };
/** The same mixed-up order each time, for a given practical. */
const mixed = (list, seed) => { let n = [...seed].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7); return list.map((x) => { n = (n * 1103515245 + 12345) >>> 0; return [n, x]; }).sort((a, b) => a[0] - b[0]).map((x) => x[1]); };
const opts = (list, now, first = 'Choose…') => `<option value="">${first}</option>${list.map((o) => { const [v, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(v)}" ${String(now ?? '') === String(v) ? 'selected' : ''}>${esc(t)}</option>`; }).join('')}`;
const TICK = ['<i class="st no" aria-label="Not yet"></i>', '<i class="st part" aria-label="Partly"></i>', '<i class="st yes" aria-label="Yes"></i>'];
const lc = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
const bare = (t) => lc(plain(t).replace(/ \(.*?\)/g, ''));

export class Report {
  constructor(session) { this.s = session; this.load(); }
  load(data) { this.r = { ra: [], cv: [], ...(data || {}) }; this.result = null; this.reveal = false; }
  get empty() { const r = this.r; return !['aim', 'iv', 'dv', 'method', 'analysis', 'conclusion', 'evaluation', 'refs'].some((k) => r[k]) && !r.cv.length && !r.ra.length; }
  get p() { return this.s.p; }
  get mode() { return this.s.mode; }

  // ------------------------------------------------------------ the course
  courses() {
    const own = this.p.specs.map((x) => ({ board: x.board, level: x.level, code: x.code }));
    return own.length ? own : BOARDS.flatMap((b) => this.p.levels.map((l) => ({ board: b, level: l, code: '' })));
  }
  get course() {
    const all = this.courses(), [b, l] = (this.r.course || '|').split('|');
    return all.find((c) => c.board === b && c.level === l) || all.find((c) => c.board === store.get('vpl-board') && (c.level === store.get('vpl-level') || !this.p.levels.includes(store.get('vpl-level')))) || all.find((c) => c.board === store.get('vpl-board')) || all[0];
  }
  courseHTML() {
    const now = this.course;
    return `<label class="course"><span>Marked for</span><select data-course>${opts(this.courses().map((c) => [`${c.board}|${c.level}`, `${c.board} ${c.level}${c.code ? ` ${c.code}` : ''}`]), `${now.board}|${now.level}`).replace(/^<option value="">.*?<\/option>/, '')}</select></label>`;
  }

  /** What happened at the bench, for the marker. */
  lab() {
    const s = this.s, w = s.world, p = this.p, checks = p.steps.map((_, i) => s.stepStatus(i)).filter((x) => x !== null), ok = checks.filter((x) => x === 'ok').length;
    const full = s.rows.filter((r) => Object.values(r).some((x) => x !== '' && x != null)).length, fit = s.fit(), text = p.graph?.describe && fit ? sci(p.graph.describe(fit, s.ctx())) : '';
    return {
      rows: s.rows, fit, headline: text ? headline(text) : '', result: text, mode: s.mode, done: s.watching ? (s.played.has(p.steps.length - 1 + s.lead) ? 1 : 0) : Math.max(checks.length ? ok / checks.length : 1, full >= 5 ? 1 : 0),
      helped: s.helped || 0, specs: !!w.specs, clamped: w.all('gClamp').some((g) => g.parent),
    };
  }

  // ------------------------------------------------------------ Safety tab
  safetyHTML() {
    const p = this.p, hz = hazardsFor(p.id), r = this.r, A = p.levels.includes('A-level') && this.course.level === 'A-level';
    const kit = this.kitHTML();
    if (this.s.watching) return `<h2>Risk assessment</h2><p class="muted">A finished risk assessment for this practical.</p>${hz.map((h) => this.riskCard(h)).join('')}${kit}`;
    const rate = (x, i) => `<div class="rate"><label>How likely?<select data-ra="${i}" data-f="l">${opts([1, 2, 3].map((n) => [n, LIKELY[n]]), x.l)}</select></label><label>How serious?<select data-ra="${i}" data-f="s">${opts([1, 2, 3].map((n) => [n, SERIOUS[n]]), x.s)}</select></label>${x.l && x.s ? this.badge(x.l, x.s) : ''}</div>`;
    if (this.mode === 'guided') {
      hz.forEach((h) => { if (!r.ra.some((x) => x.key === h.key)) r.ra.push({ key: h.key }); });
      const others = Object.entries(HAZARDS).filter(([k]) => !hz.some((h) => h.key === k)).map(([, h]) => h), marks = readRisks(p, r.ra, false);
      return `<h2>Risk assessment</h2><p class="muted">Do this before you start. For each hazard, choose who or what it could harm and the best way to control it.</p>
        ${hz.map((h, n) => {
          const i = r.ra.findIndex((x) => x.key === h.key), x = r.ra[i], m = marks[n], pick = (f, seed) => mixed([h[f], ...mixed(others.filter((o) => o[f] !== h[f]), `${p.id}${h.key}${seed}`).slice(0, 2).map((o) => o[f])], `${h.key}${p.id}${seed}`);
          const tell = (f, ok, yes, no) => (x[f] ? `<p class="ra-say ${ok ? 'good' : ''}">${ok ? yes : no}</p>` : '');
          return `<section class="risk ${m.risk && m.control ? 'done' : ''}"><h3>${esc(h.name)}</h3>
            <label>What harm could it do?<select data-ra="${i}" data-f="risk">${opts(pick('risk', 'r'), x.risk)}</select></label>${tell('risk', m.risk, 'Yes.', 'That belongs to a different hazard. What would this one do?')}
            <label>How will you control it?<select data-ra="${i}" data-f="control">${opts(pick('control', 'c'), x.control)}</select></label>${tell('control', m.control, 'Yes, that makes it much safer.', 'That’s sensible somewhere else, but it doesn’t deal with this hazard.')}
            ${rate(x, i)}</section>`;
        }).join('')}${kit}`;
    }
    while (r.ra.length < 2) r.ra.push({});
    const all = Object.entries(HAZARDS).map(([k, h]) => [k, h.name]).sort((a, b) => (a[1] < b[1] ? -1 : 1));
    return `<h2>Risk assessment</h2><p class="muted">Do this before you start. Find the main hazards yourself${A ? ', and rate each one' : ''}. It’s marked with your write-up.</p>
      ${r.ra.map((x, i) => `<section class="risk"><label>Hazard<select data-ra="${i}" data-f="key">${opts(all, x.key)}</select></label>
        <label>What harm could it do?<textarea data-ra="${i}" data-f="risk" data-keep rows="2">${esc(x.risk || '')}</textarea></label>
        <label>How will you control it?<textarea data-ra="${i}" data-f="control" data-keep rows="2">${esc(x.control || '')}</textarea></label>${rate(x, i)}</section>`).join('')}
      <p><button type="button" class="btn quiet" data-rep="addrisk">Add another hazard</button></p>${kit}`;
  }
  badge(l, s, word = 'risk') { const r = rating(+l, +s); return `<span class="badge ${r.word.toLowerCase()}">${r.word} ${word}</span>`; }
  riskCard(h) { return `<section class="risk model"><h3>${esc(h.name)}</h3><dl><dt>Harm</dt><dd>${esc(h.risk)}.</dd><dt>Control</dt><dd>${esc(h.control)}.</dd></dl><p class="change">${this.badge(h.l, h.s)}<span>falls to</span>${this.badge(h.l2, h.s)}</p></section>`; }
  kitHTML() {
    const w = this.s.world, p = this.p, row = [];
    if (needsSpecs(p.id)) row.push([w.specs, 'Safety specs', w.specs ? 'You’re wearing them.' : w.find('goggles') ? 'On the bench.' : 'In the first cupboard.', !w.specs && !this.s.watching ? '<button type="button" class="btn sm" data-rep="specs">Put them on</button>' : '']);
    if (needsClamp(p.id)) { const on = w.all('gClamp').some((g) => g.parent), st = w.find('clampStand'); row.push([on, 'G-clamp', on ? 'Holding the stand to the bench.' : st ? 'The stand is loose.' : 'Fit it once your clamp stand is out.', !on && st && !this.s.watching ? '<button type="button" class="btn sm" data-rep="clamp">Clamp the stand</button>' : '']); }
    return row.length ? `<h3 class="kit-h">Safety kit</h3><ul class="kit-list">${row.map(([on, n, t, b]) => `<li>${TICK[on ? 2 : 0]}<span><b>${n}</b>${t}</span>${b}</li>`).join('')}</ul>` : '';
  }

  // ---------------------------------------------------------- Write-up tab
  sections() {
    const p = this.p, v = p.variables, A = this.course.level === 'A-level', g = p.graph, axis = (l) => bare(l.split(' / ')[0]);
    return [
      ['aim', 'Aim', 2, 'What are you trying to find out?', `To investigate how ${bare(v.dependent)} depends on …`],
      ['vars'],
      ['method', 'Method', 9, 'Write the steps in order, so someone else could follow them. Say what you measure and with what, the range of values, and how you make it accurate and safe.', 'First, I set up …\nThen I measured … using a …\nI changed … from … to …, and kept … the same.\nI repeated each reading and calculated a mean, so that …'],
      ['results'],
      ['analysis', 'Analysis', 4, `${g ? 'Say what you plotted and what the graph shows. Use the gradient to work out a value, with its unit.' : 'Use figures from your table to compare your results.'}${A ? ' Include a percentage uncertainty.' : ''}`, `${g ? `I plotted ${axis(g.yLabel)} against ${axis(g.xLabel)}. The gradient was …, so …` : 'My results show that …'}${A ? '\nThe percentage uncertainty in … was … ÷ … × 100 = …%' : ''}`],
      ['conclusion', 'Conclusion', 3, 'Say how the two variables are related, and whether that’s what the physics predicts.', `As ${bare(v.independent)} increases, ${bare(v.dependent)} …`],
      ['evaluation', 'Evaluation', 3, 'Name a source of error, say how it affects the result, and how you’d reduce it.', 'The main source of error was … This makes the … too …\nTo improve it, I would …'],
      ...(A ? [['refs', 'References', 2, 'List the book, handbook or web pages you used.', 'Exam board practical handbook, page …\nhttps://… accessed …']] : []),
    ];
  }

  writeHTML() {
    const s = this.s, p = this.p, r = this.r, watching = s.watching, guided = this.mode === 'guided';
    if (watching) {
      const ready = s.played.has(p.steps.length - 1 + s.lead);
      if (!ready) return `<h2>Model write-up</h2><p class="muted">Watch the practical first. When the readings are in, you’ll see a full write-up here and how ${esc(this.course.board)} would mark it.</p>${this.courseHTML()}`;
    }
    const lab = this.lab(), text = watching ? model(p, this.course.level, { headline: lab.headline, result: lab.result, rows: s.rows.filter((x) => Object.values(x).some((y) => y !== '' && y != null)) }) : r;
    if (watching) this.result = mark(p, this.course.board, this.course.level, text, { ...lab, specs: true, clamped: true });
    const v = p.variables, pool = mixed([v.independent, v.dependent, ...v.control], p.id);
    const vars = watching ? `<dl class="vars one"><dt>Change</dt><dd>${esc(v.independent)}</dd><dt>Measure</dt><dd>${esc(v.dependent)}</dd><dt>Keep the same</dt><dd>${v.control.map(esc).join('; ')}</dd></dl>`
      : guided ? `<label>${NAMES.independent}<select data-w="iv">${opts(pool, r.iv)}</select></label><label>${NAMES.dependent}<select data-w="dv">${opts(pool, r.dv)}</select></label><fieldset class="cvs"><legend>${NAMES.control}</legend>${pool.map((c) => `<label><input type="checkbox" data-cv="${esc(c)}" ${r.cv.includes(c) ? 'checked' : ''}><span>${esc(c)}</span></label>`).join('')}</fieldset>`
        : `<label>${NAMES.independent}<input type="text" data-w="iv" value="${esc(r.iv || '')}"></label><label>${NAMES.dependent}<input type="text" data-w="dv" value="${esc(r.dv || '')}"></label><label>${NAMES.control}<textarea data-w="cv" data-keep rows="2">${esc(r.cv.join('\n'))}</textarea></label>`;
    const n = s.rows.filter((x) => Object.values(x).some((y) => y !== '' && y != null)).length;
    const body = this.sections().map(([id, title, rows, ask, start]) => {
      if (id === 'vars') return `<section class="w"><h3>Variables</h3>${vars}</section>`;
      if (id === 'results') return `<section class="w"><h3>Results</h3><p class="muted">${n ? `Your table (${n} row${n === 1 ? '' : 's'})${p.graph ? ' and graph are' : ' is'} included automatically.` : 'Your table will appear here once you have some readings.'} <button type="button" class="link" data-tab="results">Open results</button></p></section>`;
      if (watching) return `<section class="w"><h3>${title}</h3>${plain(text[id]).length ? text[id].split('\n').map((x) => `<p>${esc(x)}</p>`).join('') : ''}</section>`;
      return `<section class="w"><h3><label for="w-${id}">${title}</label></h3>${guided ? `<p class="ask">${ask}</p>` : ''}<textarea id="w-${id}" data-w="${id}" data-keep rows="${rows}">${esc(r[id] || '')}</textarea>${guided && !(r[id] || '').trim() ? `<button type="button" class="link" data-start="${id}">Give me a sentence starter</button>` : ''}</section>`;
    }).join('');
    const go = watching ? '' : `<div class="hand"><button type="button" class="btn primary" data-rep="mark">${this.result ? 'Mark it again' : guided ? 'Mark my write-up' : 'Hand it in'}</button><button type="button" class="btn quiet" data-rep="print">Print or save as PDF</button></div>`;
    return `<h2>${watching ? 'Model write-up' : 'Write-up'}</h2>${this.courseHTML()}${watching ? this.markHTML() : ''}${body}${go}${watching ? '' : `<div id="marks" tabindex="-1">${this.markHTML()}</div>`}`;
  }

  // ----------------------------------------------------------------- marks
  markHTML() {
    const x = this.result;
    if (!x) return '';
    const A = x.level === 'A-level', { q } = x, watching = this.s.watching, told = watching || this.mode === 'guided' || this.reveal, secure = x.skills.filter((k) => k.st === 2).length;
    const next = q.mark >= 6 ? '' : x.missing.length ? (told ? `<p><b>To score more, add:</b> ${x.missing.slice(0, 4).map((t) => lc(esc(t))).join(', ')}.</p>` : `<p>${x.missing.length} key step${x.missing.length === 1 ? ' is' : 's are'} missing from your method. <button type="button" class="link" data-rep="reveal">Show me which</button></p>`) : '';
    return `<section class="marks"><div class="score"><b>${q.mark}<span>/${q.out}</span></b><p>${watching ? 'This method' : 'Your method'}, marked as a 6-mark question for <b>${esc(x.board)} ${esc(x.level)}</b>${q.level ? ` (Level ${q.level})` : ''}</p></div>
      ${watching ? '' : me() ? `<p class="notice good">Saving to your account as <b>${esc(me())}</b>. <a href="#/leaderboard">See the leaderboard</a></p>` : canJoin() ? '<p class="notice"><b>Keep this grade.</b> It’s only saved in this browser. <button type="button" class="link" data-join-first>Sign in</button> to save it online and get on the leaderboard.</p>' : ''}
      ${watching ? '' : `<p><a href="#/revise?p=${this.p.id}">Try 3 exam questions on this practical</a></p>`}
      <p>${q.says}</p>${x.wrong.length ? `<div class="note"><b>Put this right first</b><ul>${x.wrong.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : ''}${watching ? '' : '<p class="muted">This marks the key points it finds in your words. It can’t check that every sentence is right, so read yours against the model write-up too.</p>'}${q.notes.length && (told || x.board === 'OCR') ? `<ul class="plain">${q.notes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${next}
      <h3>Practical skills: ${secure} of ${x.skills.length} secure</h3>
      <ul class="skills">${x.skills.map((k) => `<li>${TICK[k.st]}<span><b>${k.label}</b>${k.why}</span></li>`).join('')}</ul>
      ${A ? `<details class="brief" ${watching ? '' : 'open'}><summary>Evidence for the practical endorsement (CPAC)</summary><p class="muted">All the boards use these five criteria. Your teacher decides whether you’ve met them, over the whole course.</p><ol class="cpac">${x.cpac.map((c) => `<li><h4>${TICK[c.st]}${c.n}. ${c.title}</h4>${c.parts.map((y) => `<p>${TICK[y.st]}<span>${y.k}) ${y.t}</span></p>`).join('')}</li>`).join('')}</ol></details>` : ''}
      <details class="brief"><summary>How this is marked</summary><p>The levels follow how ${esc(x.board)} marks written questions about practicals${x.board === 'AQA' && A ? '. AQA’s A-level papers mostly test practical skills with shorter questions, so treat this score as a guide' : ''}. It looks for key ideas in your words, and for common mistakes that would make the method unsafe or stop it working. It’s practice, not an official mark.</p></details></section>`;
  }

  // ---------------------------------------------------------------- actions
  act(b) {
    const s = this.s, w = s.world;
    switch (b.dataset.rep) {
      case 'addrisk': this.r.ra.push({}); break;
      case 'specs': { const g = w.find('goggles'); if (g) w.remove(g); w.specs = true; w.changed('specs'); break; }
      case 'clamp': { const st = w.all('clampStand').find((x) => !w.occupant(x, 'foot')), g = w.all('gClamp').find((x) => !x.parent) || w.spawn('gClamp'); if (st) w.attach(g, st, 'foot'); break; }
      case 'mark': this.hand(); return;
      case 'reveal': this.reveal = true; break;
      case 'print': this.print(); return;
      default: return;
    }
    s.dirty = true; s.render();
  }
  hand() {
    const c = this.course, lab = this.lab();
    this.result = mark(this.p, c.board, c.level, this.r, lab);
    this.r.best = { at: Date.now(), board: c.board, level: c.level, mark: this.result.q.mark, skills: this.result.skills.filter((k) => k.st === 2).length, of: this.result.skills.length, mode: this.mode };
    this.s.dirty = true; this.s.save(true); this.s.render(); dispatchEvent(new Event('marked'));
    const m = this.s.panel.querySelector('#marks'); m?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); m?.focus({ preventScroll: true });
  }
  start(id) { const t = this.sections().find((x) => x[0] === id)[4], box = this.s.panel.querySelector(`#w-${id}`); this.r[id] = t; box.value = t; this.s.dirty = true; this.s.render(); box.focus(); }

  /** Something was typed, ticked or chosen. Returns true if the tab should be redrawn. */
  input(el) {
    const d = el.dataset, r = this.r;
    if (d.course !== undefined) { r.course = el.value; const [b, l] = el.value.split('|'); store.set('vpl-board', b); store.set('vpl-level', l); if (this.result && !this.s.watching) { this.hand(); return false; } return true; }
    if (d.cv !== undefined) { r.cv = el.checked ? [...r.cv, d.cv] : r.cv.filter((x) => x !== d.cv); return true; }
    if (d.ra !== undefined) { r.ra[+d.ra][d.f] = el.value; return el.nodeName === 'SELECT'; }
    if (d.w !== undefined) { const was = !!(r[d.w] || '').length; r[d.w] = d.w === 'cv' ? el.value.split(/\n|;/).map((x) => x.trim()).filter(Boolean) : el.value; return el.nodeName === 'SELECT' || was !== !!el.value.length; }
    return false;
  }

  // ------------------------------------------------------------------ print
  print() {
    const p = this.p, r = this.r, s = this.s, cols = p.table.columns, rows = s.rows.map((x, i) => [x, i]).filter(([x]) => Object.values(x).some((y) => y !== '' && y != null)), d = s.worked();
    const box = document.querySelector('#print') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'print' }));
    const para = (t) => (t ? t.split('\n').map((x) => `<p>${esc(x)}</p>`).join('') : '<p class="gap">Not written yet.</p>'), ra = r.ra.filter((x) => x.key);
    box.innerHTML = `<h1>${esc(p.title)}</h1><p>${esc(this.course.board)} ${esc(this.course.level)} ${esc(this.course.code)} &nbsp; Name: ______________________ &nbsp; Date: ______________</p>
      <h2>Aim</h2>${para(r.aim)}<h2>Variables</h2><p><b>Independent:</b> ${esc(r.iv || '')}<br><b>Dependent:</b> ${esc(r.dv || '')}<br><b>Control:</b> ${esc(r.cv.join('; '))}</p>
      <h2>Risk assessment</h2>${ra.length ? `<table><tr><th>Hazard</th><th>Harm</th><th>Control</th><th>Rating</th></tr>${ra.map((x) => `<tr><td>${esc(HAZARDS[x.key].name)}</td><td>${esc(x.risk || '')}</td><td>${esc(x.control || '')}</td><td>${x.l && x.s ? rating(+x.l, +x.s).word : ''}</td></tr>`).join('')}</table>` : para('')}
      <h2>Method</h2>${para(r.method)}<h2>Results</h2><table><tr>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr>${rows.map(([x, i]) => `<tr>${cols.map((c) => `<td>${c.calc ? d[c.key][i] : esc(x[c.key] ?? '')}</td>`).join('')}</tr>`).join('')}</table>
      ${p.graph && s.points().length > 1 ? '<canvas></canvas>' : ''}<h2>Analysis</h2>${para(r.analysis)}<h2>Conclusion</h2>${para(r.conclusion)}<h2>Evaluation</h2>${para(r.evaluation)}${this.course.level === 'A-level' ? `<h2>References</h2>${para(r.refs)}` : ''}
      ${this.result ? `<h2>Practice feedback</h2><p>${this.result.q.mark}/6 as a written method question. ${plain(this.result.q.says)}</p><ul>${this.result.skills.map((k) => `<li><b>${k.label}:</b> ${k.why}</li>`).join('')}</ul>` : ''}`;
    const g = p.graph, c = box.querySelector('canvas');
    if (c) { c.style.width = '480px'; c.style.height = '300px'; drawGraph(c, { points: s.points(), groups: s.groups(), xLabel: g.xLabel, yLabel: g.yLabel, fit: g.fit === false ? null : s.fit(), curve: g.fit === false, fromOrigin: g.fromOrigin !== false, extrapolate: g.extrapolate, size: [480, 300], dpr: 2 }); }
    window.print();
  }
}
