// Revise: short exam questions you mark yourself. Ones you get right come back later and later, and ones you miss come back soon.
import { $, $$, esc, store, parse } from './ui.js';
import { topicStyle, SPECS, TOPIC_OF, ALL_IDS, BOARDS, LEVELS } from './practicals/specs.js';
import { QUESTIONS } from './questions.js';
import { mine } from './progress.js';
import { tally } from './online.js';

const KEY = 'vpl-cards', GAPS = [0, 1, 3, 7, 16, 35], ROUND = 10, today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
const read = () => { const c = parse(store.get(KEY)); return c && typeof c === 'object' && !Array.isArray(c) ? c : {}; };
const all = ALL_IDS.flatMap((id) => QUESTIONS[id].map((x, i) => ({ ...x, id, key: `${id}.${i}` })));
/** How many questions are ready to come back today. */
export const due = () => { const c = read(), t = today(); return all.filter((x) => Array.isArray(c[x.key]) && c[x.key][1] <= t).length; };
const fits = (id, board, level) => (board === 'all' && level === 'all') || (SPECS[id] || []).some(([b, l]) => (board === 'all' || b === board) && (level === 'all' || l === level));

/** The next round: what is due first, then new questions, starting with practicals they have done. */
function pick(list) {
  const c = read(), t = today(), done = new Set(mine().map((w) => w.id)), old = list.filter((x) => c[x.key] && c[x.key][1] <= t).sort((a, b) => c[a.key][1] - c[b.key][1]);
  const fresh = list.filter((x) => !c[x.key]), mix = (l) => l.map((x) => [Math.random(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  return [...old, ...mix(fresh.filter((x) => done.has(x.id))), ...mix(fresh.filter((x) => !done.has(x.id)))].slice(0, ROUND);
}
function mark(x, got) {
  const c = read(), box = c[x.key]?.[0] || 0, full = got === x.points.length, next = full ? Math.min(GAPS.length - 1, box + 1) : got ? Math.min(box, 1) : 0;
  c[x.key] = [next, today() + GAPS[next]]; store.set(KEY, JSON.stringify(c)); return GAPS[next];
}

export async function revisePage(page, q, live) {
  const by = (await import('./practicals/index.js')).byPracticalId; if (!live()) return '';
  const one = ALL_IDS.includes(q.p) ? q.p : null, title = (id) => by[id].title;
  let board = BOARDS.includes(store.get('vpl-board')) ? store.get('vpl-board') : 'all', level = LEVELS.includes(store.get('vpl-level')) ? store.get('vpl-level') : 'all';
  const radios = (name, list, on) => `<fieldset class="seg"><legend class="sr">${name}</legend>${list.map(([v, t]) => `<label><input type="radio" name="${name}" value="${v}" ${v === on ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset>`;

  const menu = () => {
    const list = all.filter((x) => fits(x.id, board, level)), c = read(), t = today(), seen = list.filter((x) => c[x.key]), back = seen.filter((x) => c[x.key][1] <= t).length, firm = seen.filter((x) => c[x.key][0] >= 3).length;
    page.innerHTML = `<div class="revise"><header class="band"><div class="wrap has-toy"><div><h1>Revise</h1><p class="lead">Quick exam-style questions on every practical. You mark yourself, and the ones you miss come back sooner.</p>
      <form class="row">${radios('board', [['all', 'All boards'], ...BOARDS.map((b) => [b, b])], board)}${radios('level', [['all', 'Both levels'], ...LEVELS.map((l) => [l, l])], level)}</form>
      <dl class="cells rv-cells"><div><dt>to go over today</dt><dd>${back}</dd></div><div><dt>not tried yet</dt><dd>${list.length - seen.length}</dd></div><div><dt>remembered well</dt><dd>${firm} of ${list.length}</dd></div></dl>
      <button type="button" class="btn cta big" ${pick(list).length ? '' : 'disabled'}>${back ? `Go over ${Math.min(back, ROUND)} now` : pick(list).length ? 'Start 10 questions' : 'All done for today'}</button></div><div class="toy" data-toy="string"></div></div></header>
      <div class="wrap progress"><section><h2>Sit a mock or a practical exam</h2><p>A timed paper, marked for your exam board: variables, calculations, a graph, uncertainty and a six-mark method. Take a mixed one across your whole course, or choose a practical.</p><p><a class="btn cta" href="#/exam/mixed">Sit a mixed mock</a></p><form class="row ex-choose"><label class="sr" for="ex-id">Practical</label><select id="ex-id" name="exam">${[...new Set(list.map((x) => x.id))].map((id) => `<option value="${id}">${esc(title(id))}</option>`).join('')}</select><button class="btn">Sit this one</button></form></section><section><h2>Pick a practical</h2><ul class="rv-list">${[...new Set(list.map((x) => x.id))].map((id) => { const n = QUESTIONS[id].filter((_, i) => (c[`${id}.${i}`]?.[0] || 0) >= 1).length; return `<li style="${topicStyle(TOPIC_OF[id])}"><a href="#/revise?p=${id}"><b>${esc(title(id))}</b><span>${n ? `${n} of 3 right` : esc(TOPIC_OF[id])}</span></a></li>`; }).join('')}</ul></section></div></div>`;
    $('.ex-choose', page).onsubmit = (e) => { e.preventDefault(); location.hash = `#/exam/${e.target.exam.value}`; };
    $('form', page).onchange = (e) => { if (e.target.name === 'board') board = e.target.value; else level = e.target.value; store.set('vpl-board', board); store.set('vpl-level', level); const { name, value } = e.target; menu(); $(`input[name="${name}"][value="${value}"]`, page).focus(); };
    $('.cta', page).onclick = () => run(pick(all.filter((x) => fits(x.id, board, level))), menu);
  };

  const run = (set, after) => {
    let n = 0, got = 0, out = 0, again = 0; tally({ see: 'revise' });
    const end = () => {
      page.innerHTML = `<section class="door rv"><div class="door-card"><h1 tabindex="-1">${got} out of ${out}</h1><p class="lead">${got === out ? 'Full marks. These will come back in a while, to check they’ve stuck.' : again ? `${again} ${again === 1 ? 'question comes' : 'questions come'} back soon, so you can have another go.` : 'Nicely done.'}</p>
        ${one ? `<a class="btn primary wide" href="#/practical/${one}/guided">Do this practical in the lab</a>` : '<button type="button" class="btn primary wide" data-more>Ten more</button>'}<a class="btn wide" href="#/revise">Back to Revise</a></div></section>`;
      const m = $('[data-more]', page); if (m) m.onclick = () => { const s = pick(all.filter((x) => fits(x.id, board, level))); if (s.length) run(s, menu); else menu(); };
      scrollTo(0, 0); $('h1', page).focus({ preventScroll: true });
    };
    const ask = () => {
      const x = set[n], of = x.points.length;
      page.innerHTML = `<section class="door rv"><div class="door-card"><div class="rv-top"><span>${n + 1} of ${set.length}</span><span>${of} mark${of === 1 ? '' : 's'}</span></div><i class="rv-bar" style="--k:${n / set.length}"></i>
        <p class="rv-from">${esc(title(x.id))}</p><h1 tabindex="-1">${esc(x.q)}</h1>
        <label class="sr" for="rv-a">Your answer</label><textarea id="rv-a" rows="4" placeholder="Write your answer, or just think it through"></textarea>
        <div class="rv-marks" hidden><p><b>Tick each point you got</b></p>${x.points.map((p, i) => `<label class="tick"><input type="checkbox" value="${i}"><span>${esc(p)}</span></label>`).join('')}</div>
        <button type="button" class="btn primary wide" data-go>Show the answer</button><p class="fine"><a href="#/practical/${x.id}">See this practical</a></p></div></section>`;
      scrollTo(0, 0); $('h1', page).focus({ preventScroll: true });
      const go = $('[data-go]', page), box = $('.rv-marks', page);
      go.onclick = () => {
        if (box.hidden) { box.hidden = false; go.textContent = n + 1 < set.length ? 'Next question' : 'Finish'; $('input', box).focus(); return; }
        const g = $$('input:checked', box).length; got += g; out += of; if (mark(x, g) <= 1 && g < of) again += 1;
        n += 1; if (n < set.length) ask(); else end();
      };
    };
    ask();
  };
  if (one) run(all.filter((x) => x.id === one), menu); else menu();
  return 'Revise';
}
