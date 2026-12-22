// A practical exam: a timed paper on one practical, made from the student's own readings if they have enough of them.
// Questions with one right answer are marked here, the method is marked as each board would, and short written ones are self-marked against the points.
import { $, $$, esc, sci, store, parse, savedWork } from './ui.js';
import { linearFit, groupNames } from './graph.js';
import { mark } from './marking.js';
import { QUESTIONS } from './questions.js';
import { SAMPLES } from './samples.js';
import { BOARDS, LEVELS, SPECS, TOPIC_OF, ALL_IDS } from './practicals/specs.js';
import { sat } from './stats.js';
import { tally, me, canJoin, joinFirst } from './online.js';

const bare = (t) => String(t).replace(/<[^>]+>/g, '').replace(/ \((?![^)]*[²³⁻])[^)]{14,}\)/g, ''), finite = Number.isFinite, KEY = 'vpl-exam';
const seeded = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const mix = (l, r) => l.map((x) => [r(), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
const sig = (v, n = 3) => { if (!finite(v)) return '–'; const s = Number(v.toPrecision(n)), a = Math.abs(s); return a && (a < 1e-3 || a >= 1e5) ? s.toExponential() : String(s); }, html = (v, n) => sci(sig(v, n));
const places = (x) => (String(x).split('.')[1] || '').length;
/** What someone typed: 4.9e-7, 4.9 x 10^-7, 4.9×10⁻⁷, 1/900, 1,200 and 0,5 are all fine. */
export function readNumber(t) {
  const over = String(t).split(/\s*[/÷]\s*(?=[\d.])/); if (over.length === 2) return readNumber(over[0]) / (readNumber(over[1]) || NaN); // 1/900
  const s = String(t).trim().replace(/−/g, '-').replace(/^([+-]?[1-9]\d{0,2}),(\d{3})(?!\d)/, '$1$2').replace(',', '.').replace(/[⁰¹²³⁴-⁹⁻]/g, (c) => (c === '⁻' ? '-' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).replace(/\s*[x×*]\s*10\s*\^?\s*\(?\s*([+-]?\d+)\s*\)?/i, 'e$1');
  const m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*(?:%|[a-zA-ZΩ°μµ].*)?$/i); return m ? parseFloat(m[1]) : NaN; // a unit after it is fine
}
/** The unit in a heading, "t² (s²)" or "h / m". */
const unitIn = (label) => (bare(label).match(/\(([^()]{1,12})\)\s*$/) || bare(label).match(/ \/ (.{1,14})$/) || [])[1] || '';
const nameOf = (label) => bare(label).replace(/\s*\([^()]{1,12}\)\s*$/, '').replace(/ \/ .{1,14}$/, '');

// -------------------------------------------------------------------- data
// The student's own readings that the paper being sat was made from, so that more practice in the lab doesn't change it half way through.
let pinned = null;
/** Complete rows of readings, with the worked-out columns filled in. */
export function dataFor(p) {
  const cols = p.table.columns, raw = cols.filter((c) => !c.calc), there = (r, c) => r[c.key] !== '' && r[c.key] != null && finite(parseFloat(r[c.key])), need = raw.filter((c) => !c.text && SAMPLES[p.id].filter((r) => there(r, c)).length > SAMPLES[p.id].length / 2);
  const full = (rows) => (Array.isArray(rows) ? rows : []).filter((r) => r && need.every((c) => there(r, c))).slice(0, 10);
  const work = pinned?.rows ? { rows: pinned.rows[p.id] } : savedWork(p.id), own = full(work?.rows), want = Math.min(4, SAMPLES[p.id].length), mine = own.length >= want && work?.mode !== 'demo', rows = mine ? own : full(SAMPLES[p.id]);
  if (mine && pinned?.keep) pinned.keep[p.id] = own;
  const num = (r) => Object.fromEntries(raw.map((c) => [c.key, r[c.key] === '' || r[c.key] == null ? NaN : parseFloat(r[c.key])])), nums = rows.map(num);
  const out = nums.map((o) => { const x = { ...o }; for (const c of cols) if (c.calc) { try { x[c.key] = c.calc(x, nums.map((y) => ({ ...y }))); } catch { x[c.key] = NaN; } } return x; });
  // every reading in a column is written to the same number of decimal places
  const dp = Object.fromEntries(raw.filter((c) => !c.text).map((c) => [c.key, Math.max(0, ...rows.map((r) => places(r[c.key] ?? '')))])), shown = (i, k) => (dp[k] === undefined ? String(rows[i][k]) : parseFloat(rows[i][k]).toFixed(dp[k]));
  return { mine, rows, dp, shown, values: out, cols: cols.filter((c) => c.calc || rows.some((r) => r[c.key] !== '' && r[c.key] != null)) };
}

// ------------------------------------------------------------------- graph
const step = (range) => { const raw = range / 5, p = 10 ** Math.floor(Math.log10(raw)), f = raw / p; return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p; };
/** Points on graph paper, as an SVG. line: two ends the student can drag. */
function plot(pts, xLabel, yLabel, { letters = false } = {}) {
  const W = 620, H = 420, L = 78, R = 18, T = 16, B = 62, xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), span = (v) => { let a = Math.min(...v), b = Math.max(...v); const d = b - a || Math.abs(b) || 1; if (a >= 0 && a < d * 0.6) a = 0; if (b <= 0 && -b < d * 0.6) b = 0; const s = step((b - a) * 1.1); return [Math.floor(a / s - (a ? 0.15 : 0)) * s, Math.ceil(b / s + (b ? 0.15 : 0)) * s, s]; };
  const [x0, x1, sx] = span(xs), [y0, y1, sy] = span(ys), X = (v) => L + ((v - x0) / (x1 - x0)) * (W - L - R), Y = (v) => H - B - ((v - y0) / (y1 - y0)) * (H - T - B); let s = '';
  const ten = (a, b) => { const m = Math.max(Math.abs(a), Math.abs(b)); return m < 0.005 || m >= 1e5 ? Math.floor(Math.log10(m)) : 0; }, ex = ten(x0, x1), ey = ten(y0, y1), up = (n) => [...String(n)].map((c) => ({ '-': '⁻' }[c] || '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])).join(''), lab = (v, e) => (Math.abs(v) < 1e-6 * Math.min(sx, sy) ? 0 : Number((v / 10 ** e).toPrecision(4)));
  for (let i = 0; i <= Math.round(((x1 - x0) / sx) * 5); i++) { const v = x0 + (i * sx) / 5, big = i % 5 === 0; s += `<line x1="${X(v)}" x2="${X(v)}" y1="${T}" y2="${H - B}" class="${big ? 'g1' : 'g0'}"/>${big ? `<text x="${X(v)}" y="${H - B + 20}" text-anchor="middle">${lab(v, ex)}</text>` : ''}`; }
  for (let i = 0; i <= Math.round(((y1 - y0) / sy) * 5); i++) { const v = y0 + (i * sy) / 5, big = i % 5 === 0; s += `<line y1="${Y(v)}" y2="${Y(v)}" x1="${L}" x2="${W - R}" class="${big ? 'g1' : 'g0'}"/>${big ? `<text x="${L - 8}" y="${Y(v)}" text-anchor="end" dominant-baseline="central">${lab(v, ey)}</text>` : ''}`; }
  s += pts.map(([a, b], i) => `<path d="M${X(a) - 6} ${Y(b) - 6}l12 12m0-12l-12 12" class="pt"/>${letters ? `<text x="${X(a) + 11}" y="${Y(b) + (i % 2 ? 17 : -11)}" class="let">${'ABCDEFGHIJ'[i]}</text>` : ''}`).join('');
  s += `<text x="${(L + W - R) / 2}" y="${H - 12}" text-anchor="middle" class="ax">${esc(xLabel)}${ex ? ` (×10${up(ex)})` : ''}</text><text transform="translate(18 ${(T + H - B) / 2}) rotate(-90)" text-anchor="middle" class="ax">${esc(yLabel)}${ey ? ` (×10${up(ey)})` : ''}</text>`;
  return { svg: s, W, H, box: [L, T, W - R, H - B], ends: [[L + (W - L - R) * 0.12, H - B - 50], [L + (W - L - R) * 0.88, H - B - 50]] };
}
const graphHTML = (g, say, line) => `<svg class="ex-graph" viewBox="0 0 ${g.W} ${g.H}" role="img" aria-label="${esc(say)}">${g.svg}${line ? `<line class="fit"/><circle class="end" r="13" tabindex="0" role="slider" aria-label="Left end of your line"/><circle class="end" r="13" tabindex="0" role="slider" aria-label="Right end of your line"/>` : ''}</svg>`;
function ruler(svg, g, ends, changed) {
  const [a, b] = $$('.end', svg), l = $('.fit', svg), [x0, y0, x1, y1] = g.box, draw = () => { a.setAttribute('cx', ends[0][0]); a.setAttribute('cy', ends[0][1]); b.setAttribute('cx', ends[1][0]); b.setAttribute('cy', ends[1][1]); ['x1', 'y1'].forEach((k, i) => l.setAttribute(k, ends[0][i])); ['x2', 'y2'].forEach((k, i) => l.setAttribute(k, ends[1][i])); };
  const put = (i, x, y) => { ends[i] = [Math.min(x1, Math.max(x0, x)), Math.min(y1, Math.max(y0, y))]; draw(); changed(); };
  [a, b].forEach((c, i) => {
    c.onpointerdown = (e) => { e.preventDefault(); c.setPointerCapture(e.pointerId); const r = svg.getBoundingClientRect(), at = (q) => [((q.clientX - r.left) / r.width) * g.W, ((q.clientY - r.top) / r.height) * g.H]; c.onpointermove = (q) => put(i, ...at(q)); c.onpointerup = c.onpointercancel = () => { c.onpointermove = null; }; };
    c.onkeydown = (e) => { const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key]; if (d) { e.preventDefault(); put(i, ends[i][0] + d[0], ends[i][1] + d[1]); } };
  });
  draw();
}

// --------------------------------------------------------------- the paper
/** Every question has: type, marks, html, and grade(answer) giving { got, right, why }. */
export function paper(p, board, level, seed) {
  const r = seeded(seed), d = dataFor(p), v = p.variables, q = [], g = p.graph, calc = d.cols.filter((c) => c.calc), raw = d.cols.filter((c) => !c.calc && !c.text);
  const cell = (row, i, c) => (c.text ? esc(d.rows[i][c.key] ?? `Row ${i + 1}`) : c.calc ? html(row[c.key], 4) : finite(row[c.key]) ? esc(d.shown(i, c.key)) : '–');
  const table = (rows, cols, hide) => `<div class="table-wrap"><table class="data"><thead><tr>${cols.map((c) => `<th>${esc(bare(c.label))}</th>`).join('')}</tr></thead><tbody>${rows.map((i) => `<tr>${cols.map((c) => `<td>${hide && hide[0] === i && hide[1] === c.key ? '<b class="ex-gap">?</b>' : cell(d.values[i], i, c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const all = d.values.map((_, i) => i);

  { const pool = mix([...new Set([v.independent, v.dependent, ...v.control].map(bare))], r), opt = `<option value="">Choose…</option>${pool.map((x) => `<option>${esc(x)}</option>`).join('')}`;
    q.push({ tag: 'vars', type: 'pick', marks: 3, ask: `A student does this practical: <i>${esc(bare(p.aim))}</i> Choose the variables.`, fields: [['iv', 'Independent variable', opt], ['dv', 'Dependent variable', opt], ['cv', 'One control variable', opt]],
      grade: (a) => { const ok = [a.iv === bare(v.independent), a.dv === bare(v.dependent), v.control.map(bare).includes(a.cv)]; return { got: ok.filter(Boolean).length, right: `Independent: ${bare(v.independent)}. Dependent: ${bare(v.dependent)}. Control: any of ${v.control.map(bare).join('; ')}.` }; } }); }

  const col = calc.filter((c) => d.values.filter((x) => finite(x[c.key]) && x[c.key] !== 0).length >= Math.min(3, d.values.length))[calc.length > 1 && r() > 0.5 ? 1 : 0] || calc.find((c) => d.values.some((x) => finite(x[c.key]) && x[c.key]));
  if (col) {
    const can = all.filter((i) => finite(d.values[i][col.key]) && Math.abs(d.values[i][col.key]) > 1e-12), i = can.length > 1 ? can[1 + Math.floor(r() * (can.length - 1))] : can[0], t = d.values[i]?.[col.key], upto = d.cols.slice(0, d.cols.indexOf(col) + 1);
    if (finite(t)) q.push({ tag: 'calc', type: 'number', marks: 2, ask: `${d.mine ? 'These are your own readings.' : 'These are a student’s readings.'} Work out the missing value.`, extra: table(all, upto, [i, col.key]), unit: unitIn(col.label), answer: t, grade: (a) => { const e = Math.abs(a / t - 1); return { got: e <= 0.015 ? 2 : e <= 0.06 ? 1 : 0, right: `${html(t)}${unitIn(col.label) ? ` ${esc(unitIn(col.label))}` : ''}`, why: e > 0.015 && e <= 0.06 ? 'Close. Check your rounding: keep extra figures until the end.' : '' }; } });
  }

  const fine = raw.filter((c) => d.rows.some((x) => places(x[c.key]) > 0 && parseFloat(x[c.key]) > 0)), u = fine.find((c) => c !== raw[0]) || fine[0];
  if (u) {
    const i = mix(all.filter((k) => parseFloat(d.rows[k][u.key]) > 0), r)[0], x = parseFloat(d.rows[i][u.key]), res = 10 ** -d.dp[u.key], t = (res / x) * 100, n = unitIn(u.label);
    q.push({ tag: 'unc', type: 'number', marks: 2, ask: `One reading of ${esc(nameOf(u.label))} is ${esc(d.shown(i, u.key))}${n ? ` ${esc(n)}` : ''}. Its uncertainty is ±${Number(res.toPrecision(1))}${n ? ` ${esc(n)}` : ''}. Calculate the percentage uncertainty.`, unit: '%', answer: t, grade: (a) => { const e = Math.abs(a / t - 1); return { got: e <= 0.06 ? 2 : Math.abs((a * 100) / t - 1) <= 0.06 || Math.abs(a / (2 * t) - 1) <= 0.06 ? 1 : 0, right: `${Number(res.toPrecision(1))} ÷ ${esc(d.shown(i, u.key))} × 100 = ${html(t, 2)} %` }; } });
  }

  const pts = g && g.fit !== false ? d.values.filter((_, i) => !g.split || g.straight(groupNames(d.rows, g.split)[i])).map((x) => [x[g.x], x[g.y]]).filter(([a, b]) => finite(a) && finite(b)).sort((a, b) => a[0] - b[0]) : [], f = pts.length >= 3 && linearFit(pts.map((x) => x[0]), pts.map((x) => x[1]));
  if (f && f.r2 > 0.97 && f.gradient) {
    const pic = plot(pts, g.xLabel, g.yLabel), n = [unitIn(g.yLabel), unitIn(g.xLabel)].filter(Boolean);
    q.push({ tag: 'grad', type: 'number', marks: 3, graph: pic, ask: `${g.split ? 'This is the graph for the resistor. ' : ''}Drag the two ends to draw a line of best fit. Then find its gradient.`, extra: graphHTML(pic, `Graph of ${g.yLabel} against ${g.xLabel}`, true), unit: n.length === 2 ? `${n[0]} per ${n[1]}` : unitIn(g.yLabel) || (unitIn(g.xLabel) ? `per ${unitIn(g.xLabel)}` : ''), answer: f.gradient, grade: (a) => { const e = Math.abs(a / f.gradient - 1), flip = Math.abs(-a / f.gradient - 1); return { got: e <= 0.05 ? 3 : e <= 0.12 ? 2 : e <= 0.3 || flip <= 0.1 ? 1 : 0, right: `${html(f.gradient)}${n.length === 2 ? ` (${esc(n[0])} per ${esc(n[1])})` : ''}`, why: flip <= 0.1 ? 'Right size, but a line that slopes downwards has a negative gradient.' : e > 0.05 && e <= 0.3 ? 'Use a big triangle, at least half the length of the line.' : '' }; } });
    if (pts.length >= 5) {
      const k = 1 + Math.floor(r() * (pts.length - 2)), hi = Math.max(...pts.map((x) => x[1])), lo = Math.min(...pts.map((x) => x[1])), bump = (hi - lo) * 0.2, bad = pts.map(([a, b], i) => [a, i === k ? (b + bump > hi ? b - bump : b + bump) : b]), pic2 = plot(bad, g.xLabel, g.yLabel, { letters: true }), L = 'ABCDEFGHIJ';
      const todo = mix(['Leave it out of the line of best fit, and repeat that reading', 'Move it onto the line', 'Include it in the mean, because every reading counts', 'Start again with different apparatus'], r);
      q.push({ tag: 'odd', type: 'pick', marks: 2, ask: 'Another student’s results have one anomaly.', extra: graphHTML(pic2, `Graph with points labelled A to ${L[pts.length - 1]}`), fields: [['pt', 'Which point is the anomaly?', `<option value="">Choose…</option>${pts.map((_, i) => `<option>${L[i]}</option>`).join('')}`], ['do', 'What should they do about it?', `<option value="">Choose…</option>${todo.map((x) => `<option>${esc(x)}</option>`).join('')}`]], grade: (a) => ({ got: (a.pt === L[k] ? 1 : 0) + (/^Leave it out/.test(a.do || '') ? 1 : 0), right: `Point ${L[k]}. Leave it out of the line of best fit, and repeat that reading.` }) });
    }
  }
  for (const x of mix(QUESTIONS[p.id], r).slice(0, 2)) q.push({ tag: 'self', type: 'self', marks: x.points.length, ask: esc(x.q), points: x.points });
  q.push({ tag: 'method', type: 'method', marks: 6, ask: `Describe a method for this practical. Say what you would measure and with what, how you would get accurate results${g ? ', and how you would use a graph' : ''}.`, grade: (a) => { const m = mark(p, board, level, { method: a, analysis: a, evaluation: a, cv: [], ra: [] }, { rows: d.rows, mode: 'guided', done: 0, specs: true, clamped: true, headline: '' }); return { got: m.q.mark, right: m.q.says, notes: m.q.notes, wrong: m.wrong, missing: m.missing.slice(0, 4), looks: true }; } });
  return { q, marks: q.reduce((t, x) => t + x.marks, 0), mine: d.mine };
}

/** A paper across a whole course: each question is on a different practical, from as many topics as there are. */
export function mixedPaper(by, board, level, seed) {
  const r = seeded(seed), ids = ALL_IDS.filter((id) => (SPECS[id] || []).some(([b, l]) => b === board && l === level)), topics = mix([...new Set(ids.map((id) => TOPIC_OF[id]))], r), piles = topics.map((t) => mix(ids.filter((id) => TOPIC_OF[id] === t), r)), order = [], q = [], used = new Set(); let mine = false;
  while (piles.some((x) => x.length)) for (const x of piles) if (x.length) order.push(x.shift());
  for (const tag of ['vars', 'calc', 'self', 'grad', 'unc', 'odd', 'self', 'method']) for (const id of [...order.filter((x) => !used.has(x)), ...order]) { // a practical comes up twice only if there's no other that fits
    const one = paper(by[id], board, level, Math.floor(r() * 1e9)), x = mix(one.q.filter((y) => y.tag === tag && !q.some((z) => z.ask === y.ask)), r)[0]; if (!x) continue; q.push({ ...x, from: by[id].title, id }); used.add(id); mine ||= one.mine; break;
  }
  return { q, marks: q.reduce((t, x) => t + x.marks, 0), mine };
}

// -------------------------------------------------------------------- page
const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export async function examPage(page, id, live) {
  const { byPracticalId: by } = await import('./practicals/index.js'); if (!live()) return ''; const mixed = id === 'mixed', p = !mixed && Object.hasOwn(by, id || '') ? by[id] : null; if (!p && !mixed) { location.replace('#/revise'); return ''; }
  const name = mixed ? 'Practical skills mock' : p.title, build = (b, l, seed) => (mixed ? mixedPaper(by, b, l, seed) : paper(p, b, l, seed));
  const courses = mixed ? BOARDS.flatMap((b) => LEVELS.map((l) => [b, l])) : p.specs.length ? p.specs.map((s) => [s.board, s.level]) : BOARDS.flatMap((b) => p.levels.map((l) => [b, l])), pref = courses.find((c) => c[0] === store.get('vpl-board') && c[1] === store.get('vpl-level')) || courses.find((c) => c[0] === store.get('vpl-board')) || courses[0];
  // kept until it's handed in, so closing the page doesn't lose any answers
  const slot = `${KEY}-${id}`, hold = () => parse(store.get(slot)), save = (x) => { if (x) store.set(slot, JSON.stringify(x), true); else store.remove(slot, true); };
  const asks = (x) => x.q.map((q) => `${q.tag}${q.id || ''}${Number.isFinite(q.answer) ? q.answer.toPrecision(5) : ''}${q.ask.length}`).join('|');
  /** Build a paper from the readings it was first made from. */
  const rebuild = (st) => { pinned = st.rows ? { rows: st.rows } : { keep: {} }; try { const x = build(st.b, st.l, st.seed); st.rows ||= pinned.keep; return x; } finally { pinned = null; } };

  const front = (note = '') => {
    const t = build(...pref, 1);
    page.innerHTML = `<article class="exam"><section class="ex-front"><p class="rv-from">${mixed ? 'The whole course' : `<a href="#/practical/${id}">${esc(p.title)}</a>`}</p><h1>${mixed ? 'Practical skills mock' : 'Practical exam'}</h1><p class="lead">About ${t.marks} marks, with a minute for each one. ${mixed ? 'Every question is on a different practical from your course, so you won’t know what’s coming. Where you’ve taken readings in the lab, it uses yours.' : t.mine ? 'It uses the readings you took in the lab.' : 'It uses a student’s readings. Do the practical first and it will use yours instead.'}</p>${note ? `<p class="note">${note}</p>` : ''}
      <form><label>Marked for<select name="course">${courses.map(([b, l]) => `<option value="${b}|${l}" ${b === pref[0] && l === pref[1] ? 'selected' : ''}>${b} ${l}</option>`).join('')}</select></label>
      <label>Time<select name="time"><option value="1">A minute a mark</option><option value="1.25">25% extra time</option><option value="1.5">50% extra time</option><option value="0">No limit</option></select></label><button class="btn cta big">${mixed ? 'Start the mock' : 'Start the exam'}</button></form>
      <p class="muted">You’ll need a calculator and some paper. These questions are ours, not an exam board’s.</p></section></article>`;
    $('form', page).onsubmit = (e) => { e.preventDefault(); const [b, l] = e.target.course.value.split('|'), k = +e.target.time.value, seed = Math.floor(Math.random() * 1e9), n = build(b, l, seed).marks; tally({ see: 'exam' }); sit({ id, b, l, seed, a: {}, end: k ? Date.now() + n * 60000 * k : 0, from: Date.now() }); };
  };

  const sit = (st, back = false) => {
    const x = rebuild(st), same = asks(x); if (back && st.asks !== same) { save(null); front('Your last paper can’t be reopened, because the questions on the site have changed since. Sorry. Here’s a fresh one.'); return; }
    st.a ||= {}; st.asks = same; if (back && !st.end) st.from = Date.now() - (st.spent || 0) * 1000; save(st); let done = false; const late0 = back && st.end && st.end <= Date.now();
    const field = (q, i) => (q.type === 'pick' ? `<div class="ex-pick">${q.fields.map(([k, label, opt]) => `<label>${label}<select data-q="${i}" data-k="${k}">${opt}</select></label>`).join('')}</div>` : q.type === 'number' ? `<div class="row ex-num"><label for="x${i}">Answer</label><input id="x${i}" data-q="${i}" inputmode="text" autocomplete="off" maxlength="24"><span class="unit">${esc(q.unit)}</span></div><p class="ex-hint checkmsg" hidden aria-live="polite">We can’t read that as a number. Try something like 0.0011, 1.1 × 10^-3 or 1/900.</p>` : `<label class="sr" for="x${i}">Your answer</label><textarea id="x${i}" data-q="${i}" rows="${q.type === 'method' ? 10 : 2 + q.marks}" maxlength="4000"></textarea>`);
    page.innerHTML = `<article class="exam"><div class="ex-bar"><b>${esc(name)}</b><span class="clock" role="timer"></span><button type="button" class="btn cta" data-hand>Hand in</button></div><h1 class="sr" tabindex="-1">${mixed ? '' : 'Practical exam: '}${esc(name)}</h1>${back && !late0 ? '<p class="note ex-back">Carrying on where you left off. Your answers are all still here.</p>' : ''}
      ${x.q.map((q, i) => `<section class="ex-q" data-n="${i}"><div class="ex-n"><h2>${i + 1}</h2><span>${q.marks} mark${q.marks === 1 ? '' : 's'}</span></div>${q.from ? `<p class="rv-from">${esc(q.from)}</p>` : ''}<p class="ex-ask">${q.ask}</p>${q.extra || ''}${field(q, i)}<div class="ex-out"></div></section>`).join('')}<p class="ex-end"><button type="button" class="btn cta big" data-hand>Hand in</button></p></article>`;
    x.q.forEach((q, i) => {
      const a = st.a[i]; $$(`[data-q="${i}"]`, page).forEach((el) => { const v = el.dataset.k ? a?.[el.dataset.k] : a; if (typeof v === 'string') el.value = v; el.oninput = () => { if (el.dataset.k) st.a[i] = { ...(st.a[i] || {}), [el.dataset.k]: el.value }; else st.a[i] = el.value; save(st); if (q.type === 'number') hint(false); }; const hint = (on) => { const h = $(`[data-n="${i}"] .ex-hint`, page); if (h) h.hidden = !on; }; if (q.type === 'number') el.onchange = () => hint(!!el.value.trim() && !finite(readNumber(el.value))); });
      if (q.graph) ruler($(`[data-n="${i}"] svg`, page), q.graph, (st.line ||= q.graph.ends.map((e) => [...e])), () => save(st));
    });
    const finish = (late) => {
      if (done) return; done = true; clearInterval(tick); save(null); const took = ((st.end ? Math.min(Date.now(), st.end) : Date.now()) - st.from) / 1000, res = x.q.map((q, i) => { const a = st.a[i]; if (q.type === 'self') return null; if (q.type === 'number') { const n = readNumber(a ?? ''); return finite(n) ? q.grade(n) : { ...q.grade(NaN), got: 0, why: String(a ?? '').trim() ? `We couldn’t read “${esc(a)}” as a number.` : '' }; } return q.grade(a || (q.type === 'pick' ? {} : '')); });
      const self = {}; $$('.ex-back', page).forEach((n) => { n.hidden = true; }); $$('input, select, textarea', page).forEach((el) => { el.disabled = true; }); $$('[data-hand]', page).forEach((b) => b.remove()); $$('.end', page).forEach((c) => { c.onpointerdown = c.onkeydown = null; });
      x.q.forEach((q, i) => {
        const box = $(`[data-n="${i}"] .ex-out`, page), g = res[i];
        if (q.type === 'self' && !String(st.a[i] || '').trim()) { self[i] = 0; box.innerHTML = `<div class="ex-ans none"><p><b>0 out of ${q.marks}</b></p><p>You left this one blank. A full answer makes these points:</p><ul class="plain">${q.points.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`; return; }
        if (q.type === 'self') { box.innerHTML = `<div class="ex-ans part"><p><b>Tick each point you made</b></p>${q.points.map((t) => `<label class="tick"><input type="checkbox"><span>${esc(t)}</span></label>`).join('')}</div>`; $$('input', box).forEach((c) => { c.onchange = () => { self[i] = $$('input:checked', box).length; total(); }; }); self[i] = 0; return; }
        box.innerHTML = `<div class="ex-ans ${g.got === q.marks ? 'full' : g.got ? 'part' : 'none'}"><p><b>${g.got} out of ${q.marks}</b></p><p>${g.right}</p>${g.why ? `<p>${g.why}</p>` : ''}${g.wrong?.length ? `<p><b>Put this right first</b></p><ul class="plain">${g.wrong.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${g.notes?.length ? `<ul class="plain">${g.notes.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}${g.missing?.length && g.got < 6 ? `<p>Steps we couldn’t find: ${g.missing.map(esc).join('; ')}.</p>` : ''}${g.looks ? '<p class="muted">This marks the key points it finds in your words. It can’t check that every sentence is right.</p>' : ''}</div>`;
      });
      const auto = res.reduce((t, g) => t + (g?.got || 0), 0), autoOf = x.q.reduce((t, q) => t + (q.type === 'self' ? 0 : q.marks), 0);
      const top = document.createElement('section'); top.className = 'ex-result'; $('.ex-bar', page).replaceWith(top);
      const total = () => {
        const n = auto + Object.values(self).reduce((a, b) => a + b, 0), { gained, record } = sat(id, [auto, autoOf, n, x.marks]); if (gained) top.dataset.pts = (+top.dataset.pts || 0) + gained;
        const left = $$('.ex-ans.part .tick input', page).length, lost = x.q.map((q, i) => [q, i, (res[i]?.got ?? self[i]) / q.marks]).filter(([q, , k]) => k < 0.5 && q.type !== 'self');
        top.innerHTML = `<p class="rv-from">${esc(name)}, ${st.b} ${st.l}</p><h1 tabindex="-1">${n} out of ${x.marks}</h1><p class="lead">${late0 ? 'Time ran out while you were away, so we marked what you’d written. ' : late ? 'Time’s up. ' : ''}${Math.round((n / x.marks) * 100)}%, in ${clock(took)}.${record ? mixed ? ' Your best mock.' : ' Your best on this practical.' : ''}${top.dataset.pts ? ` ${top.dataset.pts} points.` : ''}</p>${left ? '<p>Some answers are yours to mark: tick the points you made below, and this total changes.</p>' : ''}${lost.length ? `<p><b>Work on:</b> ${lost.map(([q, i]) => (q.id ? `<a href="#/practical/${q.id}">${esc(q.from)}</a>` : `question ${i + 1}`)).join(', ')}.</p>` : ''}
          <div class="row"><button type="button" class="btn cta" data-more>Sit another</button>${mixed ? '<a class="btn" href="#/revise">Revise</a>' : `<a class="btn" href="#/practical/${id}">Do the practical</a><a class="btn" href="#/revise?p=${id}">Revise it</a>`}${me() || !canJoin() ? '' : '<button type="button" class="btn quiet" data-join>Sign in to keep this</button>'}</div>`;
        $('[data-more]', top).onclick = () => { front(); scrollTo(0, 0); }; const j = $('[data-join]', top); if (j) j.onclick = () => joinFirst();
      };
      total(); scrollTo(0, 0); $('h1', top).focus({ preventScroll: true });
    };
    const c = $('.clock', page), show = () => { if (!live()) { clearInterval(tick); return; } if (!st.end) { st.spent = Math.round((Date.now() - st.from) / 1000); if (st.spent % 10 === 0) save(st); c.textContent = clock(st.spent); return; } const s = (st.end - Date.now()) / 1000; c.textContent = `${clock(Math.max(0, Math.ceil(s)))} left`; c.classList.toggle('low', s < 120); if (s <= 0) finish(true); };
    const tick = setInterval(show, 500); show();
    let sure = false; $$('[data-hand]', page).forEach((b) => { b.onclick = () => { const gaps = x.q.filter((q, i) => { const a = st.a[i]; return !a || (typeof a === 'object' ? q.fields.some(([k]) => !a[k]) : !a.trim()); }).length; if (gaps && !sure) { sure = true; $$('[data-hand]', page).forEach((y) => { y.textContent = `${gaps} unfinished. Hand in anyway?`; }); setTimeout(() => { sure = false; $$('[data-hand]', page).forEach((y) => { y.textContent = 'Hand in'; }); }, 5000); return; } finish(false); }; });
    if (!done) { scrollTo(0, 0); $('h1', page).focus({ preventScroll: true }); }
  };
  const was = hold(); if (was?.id === id && LEVELS.includes(was.l) && BOARDS.includes(was.b) && finite(was.seed) && was.asks) sit(was, true); else front();
  return mixed ? name : `Practical exam: ${name}`;
}
