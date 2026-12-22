// Marks a practical write-up the way each exam board would look at it, as practice feedback.
//
// Where the rules come from (read December 2026, and put into our own words here):
//   AQA GCSE       8463 mark schemes: three levels for "describe a method" questions, on whether it would give a valid outcome
//   Edexcel GCSE   1PH0 mark schemes: three levels, on the physics and on how clearly it is structured
//   OCR GCSE       J249 mark schemes: the content sets the level, and the quality of reasoning sets the mark within it
//   OCR A-level    H556/03 mark schemes: experiment, table, graph and accuracy, with the same reasoning rule
//   Edexcel A-level 9PH0/03 mark schemes: marks for indicative points, plus marks for linkage
//   A-level        the Common Practical Assessment Criteria (CPAC), shared by all the boards
// It works by looking for key ideas in the words used. contradictions.js then looks for things that are plainly wrong or unsafe, which hold the mark down.
// It still can't tell whether every sentence is right, and it says so.
import { WATCH } from './practicals/watch.js';
import { hazardsFor, needsSpecs, needsClamp } from './practicals/safety.js';
import { TRENDS } from './practicals/trends.js';
import { wrongs, backwards, jumble, nonsense } from './contradictions.js';

// ------------------------------------------------------------------ words
const STOP = new Set('the a an and or of to in on at it its is are was be been by for with from that this then than as so if i we you your my our they them their there each every all any some more most one two three four five six which what when while until into onto over under up down out off not no do does did done use used using make made sure take taken put get got keep kept set have has had will would can could should about between across along after before during during same different very only just also again first next last both other another per'.split(' '));
const GROUPS = ['voltage pd potential volt voltmeter', 'temperature temp thermometer', 'length long distance far', 'mass masse load weight', 'current ammeter amp', 'stopwatch timer clock', 'angle protractor degree', 'ruler rule tape', 'repeat mean average', 'specs goggle spec eyewear', 'screen wall', 'supply battery cell power', 'lead wire cable', 'fringe', 'oscillation swing cycle bounce', 'period', 'frequency', 'resistance ohm ohmmeter', 'position place', 'start initial beginning', 'extension stretch', 'insulation insulate lagging wrap insulator lagged', 'count counter', 'balance scale weigh', 'hanger', 'loop harmonic antinode', 'speed velocity', 'surface face', 'tube detector', 'connect join attach', 'shake'];
const CANON = new Map(GROUPS.flatMap((g) => { const w = g.split(' '); return w.map((x) => [stem(x), stem(w[0])]); }));
function stem(w) {
  let s = w.toLowerCase();
  if (s.length > 4) s = s.replace(/(ings|ing|ed|es|s)$/, '');
  return s.replace(/([b-df-hj-np-tv-z])\1$/, '$1').replace(/e$/, '');
}
const plain = (html) => String(html || '').replace(/<\/(p|li|div)>/g, '. ').replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/\s+/g, ' ').replace(/\s+([.,])/g, '$1').replace(/([.!?:])\s*\./g, '$1').trim();
const tokens = (t) => plain(t).toLowerCase().replace(/[’']s\b/g, '').match(/[a-zα-ωµ]+|\d+(?:\.\d+)?/g) || [];
const ideas = (t) => new Set(tokens(t).filter((w) => /^\d/.test(w) || (w.length > 1 && !STOP.has(w))).map((w) => (/^\d/.test(w) ? w : CANON.get(stem(w)) || stem(w))));
/** How much of `need` (a Set of ideas) appears in `have`: 0 to 1. */
const share = (have, need) => { const n = [...need]; return n.length ? n.filter((x) => have.has(x)).length / n.length : 0; };
const sentences = (t) => plain(t.replace(/\n+/g, '. ')).split(/(?<=[.!?;])\s+|\s+(?=then\b)/i).map((x) => x.trim()).filter((x) => x.length > 3);
const numbers = (t) => [...String(t).replace(/(\d)\s*[×x]\s*10\s*(?:\^|<sup>)?\s*([−-]?\d+|[⁻⁰¹²³⁴-⁹]+)/g, (_, d, p) => `${d}e${p.replace(/−/g, '-').replace(/⁻/g, '-').replace(/[⁰¹²³⁴-⁹]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))}`).replace(/−/g, '-').matchAll(/-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/g)].map((m) => parseFloat(m[0]));

const HAS = {
  changes: /chang|vary|varied|varying|increas|decreas|\badd|move|mov(e|ing)|different|range|steps? of|at a time|turn|rotat|tilt|rais/i,
  measures: /measur|record|\bread|\btim(e|ing)|count|calculat|determin|find|note/i,
  range: /range|different|at least (four|five|six|seven|\d)|at a time|steps? of|from .{1,30} to |each time|increas|every/i,
  repeats: /repeat|\bmean\b|average/i,
  fixed: /\bsame\b|constant|control|\bkeep\b|\bkept\b|fixed|unchanged/i,
  graph: /graph|plot|gradient|best.?fit|intercept/i,
  accuracy: /repeat|\bmean\b|average|parallax|eye.?level|straight down|uncertaint|zero error|check.{0,12}zero|fiducial|marker|\b10 (oscillations|swings|waves|fringes|wavelengths)|divide by 10|resolution|precis|data logger|light gate|settle|stir|insulat|wait|background|time.?base|fill the screen|low (current|voltage)|cool|constant/gi,
  safe: /safe|specs|goggle|eye protection|clamp|tongs|hazard|risk|careful|switch(ed)? off|never look|feet/i,
  links: /\b(first|firstly|then|next|after|afterwards|finally|before|because|so that|so|therefore|once|until|when|which means|this means|to (avoid|reduce|make sure|find|keep))\b/gi,
  relation: /proportional|increas|decreas|\brises?\b|\bfalls?\b|linear|straight|invers|constant|doubl|halv|half|equal|greate|low|high|largest|bigger|smaller|longer|shorter|no effect|same|exponential|curve|best|worst|agree|conserved|faster|slower|most|least|more|less|about|than/i,
  error: /error|uncertaint|parallax|reaction|friction|anomal|inaccura|systematic|random|heat loss|lost|loses?|difficult|hard to|resistance of|judg|not exactly|affect|contact|leak|background|fluctuat/i,
  better: /improv|instead|repeat|could|better|reduce|average|\bcheck|\bwait|light gates?|next time|digital|video|data logger|light gate|longer|more readings|smaller|larger|use an?\b|using|avoid|should|measure .* (several|more)/i,
  percent: /percentage uncertaint|% uncertaint|uncertaint.{0,60}(±|%|\d)|±\s*\d/i,
};

// ------------------------------------------------------------ what was written
/** The steps a good method would include, from the practical's own script. */
export function keySteps(p) {
  return WATCH[p.id].map(([title, say]) => {
    const bold = [...say.matchAll(/<b>(.*?)<\/b>/g)].map((m) => ideas(m[1])).map((s) => new Set([...s].filter((x) => !/^\d/.test(x)))).filter((s) => s.size);
    return { title, need: bold.length ? bold : [ideas(say.split(/\.\s/)[0])] };
  });
}

function readMethod(p, r) {
  const said = sentences(r.method || ''), wrong = wrongs(p.id, said), bad = new Set(wrong.map((x) => x.i)), empty = nonsense(said);
  // nothing is credited from a sentence that is wrong, or from a pile of words
  const list = empty ? [] : said.filter((s, i) => !bad.has(i) && !jumble(s)), had = list.map(ideas), all = ideas(list.join(' '));
  const steps = keySteps(p).map((s) => {
    let best = 0, where = -1; const all = [];
    // a step may be spread over two neighbouring sentences
    had.forEach((h, i) => { const two = i + 1 < had.length ? new Set([...h, ...had[i + 1]]) : h; const n = s.need.filter((b) => share(two, b) >= 0.5).length / s.need.length; if (n >= 0.5) all.push(i); if (n > best + 1e-9) { best = n; where = i; } });
    return { title: s.title, got: best >= 0.5, where, all };
  });
  const got = steps.filter((s) => s.got), v = p.variables, text = list.join(' '), whole = `${text} ${r.iv || ''} ${r.dv || ''} ${[].concat(r.cv || []).join(' ')}`;
  // longest run of steps in the right order
  const upTo = list.map(() => 0);
  for (const s of got) for (const [c, n] of s.all.map((i) => [i, 1 + Math.max(...upTo.slice(0, i + 1))])) upTo[c] = Math.max(upTo[c], n);
  const last = steps.at(-1).got; // the step where the readings are taken
  const near = (what, how) => had.some((h, i) => share(h, what) >= 0.34 && how.test(list[i]));
  const iv = new Set([...ideas(v.independent)]), dv = new Set([...ideas(v.dependent), ...p.table.columns.filter((c) => !c.calc).slice(1).flatMap((c) => [...ideas(c.label.replace(/\(.*?\)/g, ''))])]);
  const any = (set, how) => had.some((h, i) => how.test(list[i]) && [...set].some((x) => x.length > 1 && h.has(x)));
  return {
    list, wrong, empty, steps, got: got.length, f: got.length / steps.length, missing: steps.filter((s) => !s.got).map((s) => s.title),
    ordered: got.length >= 2 && Math.max(...upTo) / got.length >= 0.7,
    iv: near(iv, HAS.changes) || any(iv, HAS.changes) || last, dv: near(dv, HAS.measures) || any(dv, HAS.measures) || (last && got.length / steps.length >= 0.6),
    control: HAS.fixed.test(whole) && v.control.some((c) => share(ideas(whole), ideas(c)) >= 0.4),
    range: HAS.range.test(text), repeats: HAS.repeats.test(text), graph: HAS.graph.test(`${text} ${r.analysis || ''}`),
    accuracy: new Set([...`${text} ${r.evaluation || ''}`.matchAll(HAS.accuracy)].map((m) => m[0].toLowerCase())).size,
    safe: HAS.safe.test(text), links: new Set([...text.matchAll(HAS.links)].map((m) => m[0].toLowerCase())).size, words: all.size,
  };
}

// ---------------------------------------------------------------- results
const places = (x) => (String(x).split('.')[1] || '').length;
export function readResults(p, rows) {
  const cols = p.table.columns.filter((c) => !c.calc), first = cols[0], full = rows.filter((r) => cols.filter((c) => !/row 1|blank/.test(c.label) && c.key !== p.graph?.split).every((c) => r[c.key] !== '' && r[c.key] != null));
  const uneven = cols.filter((c) => !c.text).filter((c) => new Set(rows.map((r) => r[c.key]).filter((x) => x !== '' && x != null && Number.isFinite(+x)).map(places)).size > 1).map((c) => c.label);
  const want = p.table.want || Math.min(5, first.text ? 2 : 5, p.table.rows || 5, p.table.max || 99);
  const xs = first.text ? [] : full.map((r) => +r[first.key]).filter(Number.isFinite);
  return { n: full.length, want, uneven, wide: first.text || want === 1 || !xs.length || Math.max(...xs) >= 1.6 * Math.max(1e-9, Math.min(...xs.map(Math.abs).filter((x) => x > 0))) };
}

// ------------------------------------------------------------ risk assessment
/** How good each row of the risk assessment is: { key, hazard, risk, control, rated }, each true or false. */
export function readRisks(p, ra, free) {
  const real = hazardsFor(p.id), rows = (ra || []).filter((x) => x.key || x.risk || x.control);
  return real.map((h) => {
    const x = rows.find((y) => y.key === h.key);
    const good = (said, right, words) => !!said && (said === right || (free && words.test(said.toLowerCase())));
    return { key: h.key, name: h.name, hazard: !!x, risk: good(x?.risk, h.risk, h.r), control: good(x?.control, h.control, h.c), rated: !!(x?.l && x?.s) };
  });
}

// ------------------------------------------------------------------ marking
const want1 = (res) => (res.want === 1 ? ', which is all you need here' : ' over a good range');
/** The six things an A-level answer is checked for. */
const points = (m, p) => [
  ['how the independent variable is changed', m.iv && (m.range || m.repeats)], ['what is measured, and with what', m.dv && m.f >= 0.4], ['which variables are kept the same', m.control],
  p.graph ? ['the graph, and what it is used for', m.graph] : ['how the results are analysed', /calculat|compar|work out|=/i.test(m.list.join(' ')) || m.graph], ['how the readings are made accurate', m.accuracy >= 2], ['working safely', (m.safe || m.risk) && !m.wrong.some((x) => x.grave)],
];

/** Out of 6, as a written question for this board and level. Something wrong or unsafe limits it, however much else is there. */
function question(board, level, m, res, p) {
  const q = credit(board, level, m, res, p), most = 5 - m.wrong.reduce((t, x) => t + (x.grave ? 2 : 1), 0);
  if (m.empty) return { ...q, mark: 0, level: q.level === null ? null : 0, says: 'This reads as a list of words. Write it in sentences, saying what you would do and in what order.', notes: [] };
  if (!m.wrong.length || q.mark <= Math.max(1, most)) return q;
  const mark = Math.max(1, most);
  return { ...q, mark, level: q.level === null ? null : Math.ceil(mark / 2), says: m.wrong.some((x) => x.grave) ? 'Many of the right ideas are here, but part of it is unsafe or wouldn’t work, and that limits the mark.' : 'Many of the right ideas are here, but part of it would spoil the readings, and that limits the mark.' };
}
function credit(board, level, m, res, p) {
  const valid = m.iv && m.dv && m.f >= 0.6 && (m.range || m.repeats), clear = m.ordered && m.links >= 2 && m.list.length >= 4;
  const content = valid ? 3 : m.f >= 0.34 || (m.iv && m.dv && m.f > 0.2) ? 2 : m.f > 0 || m.iv || m.dv ? 1 : 0;
  const out = (lv, upper, says, notes = []) => ({ out: 6, level: lv, mark: lv ? lv * 2 - (upper ? 0 : 1) : 0, says, notes });
  const none = 'Nothing here can be credited yet.';
  if (level === 'GCSE' && board === 'AQA') {
    const lv = content === 3 && !m.ordered ? 2 : content;
    return out(lv, lv === 3 ? m.control && m.repeats : lv === 2 ? m.f >= 0.5 : m.got >= 2, [none, 'Some relevant steps, but it isn’t clear how they link. It wouldn’t give a valid result yet.', 'Most of the steps are here, but it isn’t complete or isn’t in a logical order.', 'The key steps are all here in a logical order, and they would give a valid result.'][lv]);
  }
  if (level === 'GCSE' && board === 'Edexcel') {
    const s = clear && m.ordered ? 3 : m.list.length >= 3 && m.links >= 1 ? 2 : m.list.length ? 1 : 0, lv = content && Math.max(1, Math.round((2 * content + s) / 3));
    return out(lv, s >= lv && content >= lv, [none, 'Some correct physics, with gaps, and only a little structure.', 'Mostly relevant physics, but not fully detailed, and mostly clear.', 'Accurate, detailed physics all the way through, in a clear and logical order.'][lv], [`Physics: level ${content}`, `Structure: level ${s}`]);
  }
  if (board === 'OCR') {
    let lv = content;
    if (level === 'A-level') {
      const extra = [res.n >= res.want || /table/i.test(m.list.join(' ')), m.graph || !p.graph, m.accuracy >= 2], k = extra.filter(Boolean).length;
      lv = valid && k === 3 ? 3 : content >= 2 && k >= 1 ? 2 : content ? 1 : 0;
      return out(lv, clear, [none, 'An attempt at an experiment, with something about a table, graph or accuracy.', 'A reasonable description of the experiment, with sensible ideas for some of the table, graph and accuracy.', 'A clear, valid experiment that would give accurate results, with a table, a graph and steps to improve accuracy.'][lv], [`Table: ${extra[0] ? 'yes' : 'not yet'}`, `Graph: ${extra[1] ? 'yes' : 'not yet'}`, `Accuracy: ${extra[2] ? 'yes' : 'not yet'}`, `Line of reasoning: ${clear ? 'clear, so the higher mark in the level' : 'not clear enough for the higher mark in the level'}`]);
    }
    return out(lv, clear, [none, 'Some simple, relevant steps.', 'A description with some detail, and some structure.', 'A detailed method that would work, with relevant information.'][lv], [`Line of reasoning: ${clear ? 'clear, so the higher mark in the level' : 'not clear enough for the higher mark in the level'}`]);
  }
  const begun = m.f > 0 || m.iv || m.dv, ic = points(m, p).map(([t, ok]) => [t, ok && begun]), n = ic.filter((x) => x[1]).length;
  if (board === 'Edexcel') {
    const [base, cap] = [[0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [3, 2], [4, 2]][n], link = Math.min(cap, clear && m.links >= 3 ? 2 : m.links >= 1 && m.list.length >= 3 ? 1 : 0);
    return { out: 6, level: null, mark: base + link, says: `${n} of 6 points made, for ${base} mark${base === 1 ? '' : 's'}. ${link ? `${link} more for linking them into a clear line of reasoning.` : cap ? 'None yet for linking them together: say what follows what, and why.' : 'Linkage marks open up once you make three points.'}`, notes: ic.map(([t, ok]) => `${ok ? 'Made' : 'Missing'}: ${t}`) };
  }
  const lv = n >= 5 ? 3 : n >= 3 ? 2 : n ? 1 : 0;
  return out(lv, clear && n !== 3, [none, 'One or two relevant points.', 'Several relevant points, but parts of a full answer are missing.', 'A full, well-organised answer covering nearly everything.'][lv], ic.map(([t, ok]) => `${ok ? 'Made' : 'Missing'}: ${t}`));
}

/**
 * Mark a write-up.
 *   r – the write-up: { aim, iv, dv, cv, method, analysis, conclusion, evaluation, refs, ra }
 *   s – what happened in the lab: { rows, fit, headline, mode, done (steps right, 0 to 1), helped, specs, clamped }
 */
export function mark(p, board, level, r, s) {
  const m = readMethod(p, r), res = readResults(p, s.rows), free = s.mode === 'independent', A = level === 'A-level', v = p.variables;
  const risks = readRisks(p, r.ra, free), safeRows = risks.filter((x) => x.hazard && x.risk && x.control).length;
  m.risk = safeRows > 0;
  const q = question(board, level, m, res, p);
  const sk = [], add = (id, label, st, why) => sk.push({ id, label, st: st === true ? 2 : st === false ? 0 : st, why });
  const like = (a, b) => share(ideas(a || ''), ideas(b)), cv = [].concat(r.cv || []).filter(Boolean);
  const ivOK = like(r.iv, v.independent) >= 0.34, dvOK = like(r.dv, v.dependent) >= 0.34, cvOK = cv.some((c) => v.control.some((x) => like(c, x) >= 0.34));
  const k = [ivOK, dvOK, cvOK].filter(Boolean).length;
  add('vars', 'Variables', k === 3 ? 2 : k ? 1 : 0, k === 3 ? 'All three kinds are right.' : `Check the ${[[ivOK, 'independent'], [dvOK, 'dependent'], [cvOK, 'control']].filter((x) => !x[0]).map((x) => x[1]).join(', ').replace(/, (?=[^,]*$)/, ' and ')} variable${k === 2 ? '' : 's'}.`);
  const rated = risks.filter((x) => x.rated).length;
  add('risk', 'Risk assessment', safeRows === risks.length && (!A || rated === risks.length) ? 2 : safeRows || risks.some((x) => x.hazard && (x.risk || x.control)) ? 1 : 0, safeRows === risks.length ? (A && rated < risks.length ? 'Good. Now rate how likely and how serious each one is.' : 'Every main hazard has a risk and a sensible control.') : `${safeRows} of ${risks.length} main hazards fully covered.`);
  const kit = [needsSpecs(p.id) && ['safety specs on', s.specs], needsClamp(p.id) && ['the stand G-clamped to the bench', s.clamped]].filter(Boolean);
  if (kit.length) { const ok = kit.filter((x) => x[1]).length; add('kit', 'Working safely', ok === kit.length ? 2 : ok ? 1 : 0, ok === kit.length ? `You had ${kit.map((x) => x[0]).join(' and ')}.` : `You still need ${kit.filter((x) => !x[1]).map((x) => x[0]).join(' and ')}.`); }
  add('data', 'Enough readings', res.n >= res.want && res.wide ? 2 : res.n >= 2 ? 1 : 0, res.n >= res.want ? (res.wide ? `${res.n} full row${res.n === 1 ? '' : 's'}${want1(res)}.` : 'Enough readings, but spread them over a wider range.') : `${res.n} full row${res.n === 1 ? '' : 's'} so far. Aim for at least ${res.want}.`);
  add('table', 'Recording', !res.n ? 0 : res.uneven.length ? 1 : 2, !res.n ? 'Nothing is recorded yet.' : res.uneven.length ? `Give every reading in a column the same number of decimal places: check ${res.uneven.slice(0, 2).join(' and ')}.` : 'Units are in the headings and the decimal places match.');
  const said = numbers(`${r.analysis || ''} ${r.conclusion || ''}`), aims = numbers(s.headline || '').filter((x) => Math.abs(x) > 1e-40), tol = A ? 0.04 : 0.06;
  if (p.graph) {
    const value = aims.length ? aims.some((x) => said.some((y) => Math.abs(y / x - 1) <= tol)) : HAS.graph.test(r.analysis || '');
    add('graph', 'Graph and analysis', value && HAS.graph.test(r.analysis || '') ? 2 : value || HAS.graph.test(r.analysis || '') ? 1 : 0, value ? (aims.length ? 'You used your graph, and your value matches it.' : 'You used your graph.') : aims.length ? 'Use your gradient to work out a value, and give its unit.' : 'Say what your graph shows.');
  } else add('graph', 'Analysis', said.length >= 2 ? 2 : said.length ? 1 : 0, said.length >= 2 ? 'You used figures from your results.' : 'Quote figures from your table.');
  const c = r.conclusion || '', ci = ideas(c), both = [v.independent, v.dependent].filter((x) => share(ci, ideas(x)) >= 0.2 || [...ideas(x)].some((y) => y.length > 2 && ci.has(y))).length, rel = HAS.relation.test(c), ideal = share(ci, ideas(TRENDS[p.id])) >= 0.45;
  const near = (x, y) => [...ideas(x)].some((i) => i.length > 2 && ideas(y).has(i)), back = backwards(p.id, sentences(c), (t) => near(v.independent, t) && near(v.dependent, t)).length;
  if (back) add('conc', 'Conclusion', 0, 'This says it the wrong way round. Look at your table again: as one variable goes up, what does the other do?');
  else add('conc', 'Conclusion', rel && (both === 2 || ideal) ? 2 : rel || both ? 1 : 0, rel && (both === 2 || ideal) ? 'It says how the two variables are related.' : 'Say what happens to one variable as you change the other.');
  const e = r.evaluation || '', err = HAS.error.test(e), fix = HAS.better.test(e);
  add('eval', 'Evaluation', err && fix ? 2 : err || fix ? 1 : 0, err && fix ? 'You named a source of error and a way to reduce it.' : err ? 'Now say how you would reduce that error.' : fix ? 'Say which error that would reduce.' : 'Name a source of error and how you would reduce it.');
  if (A) {
    const un = HAS.percent.test(`${r.analysis || ''} ${e}`);
    add('unc', 'Uncertainty', un ? 2 : /uncertaint/i.test(`${r.analysis || ''} ${e}`) ? 1 : 0, un ? 'You worked out an uncertainty.' : 'Work out a percentage uncertainty: uncertainty ÷ reading × 100.');
    const ref = (r.refs || '').trim();
    add('refs', 'References', ref.length > 12 && /\d{4}|http|www|page|p\.|book|handbook|accessed/i.test(ref) ? 2 : ref.length > 4 ? 1 : 0, ref.length > 12 ? 'Sources are listed.' : 'List the textbook, handbook or web page you used, with a date.');
  }
  return { board, level, q, skills: sk, wrong: m.wrong.map((x) => x.say), missing: m.missing, steps: m.steps, risks, cpac: A ? cpac(sk, m, s, risks) : null };
}

/** Evidence towards each of the five A-level practical criteria. 2 seen, 1 partly, 0 not yet. */
function cpac(sk, m, s, risks) {
  const st = (id) => sk.find((x) => x.id === id)?.st, low = (...a) => Math.min(...a.filter((x) => x !== undefined)), own = s.mode === 'independent' ? 2 : s.mode === 'guided' ? (s.helped > 2 ? 1 : 2) : 2;
  return [
    [1, 'Follows written procedures', [['a', 'Follows instructions to carry out the techniques', s.done >= 0.95 ? 2 : s.done > 0.3 ? 1 : 0]]],
    [2, 'Applies investigative approaches', [['a', 'Uses the right apparatus with little help', low(own, s.done >= 0.6 ? 2 : s.done > 0.2 ? 1 : 0)], ['b', 'Works methodically, in a sensible order', m.ordered ? 2 : m.got ? 1 : 0], ['c', 'Identifies and controls the variables', st('vars')], ['d', 'Chooses methods that give accurate results', m.accuracy >= 2 ? 2 : m.accuracy ? 1 : 0]]],
    [3, 'Works safely', [['a', 'Identifies hazards and assesses the risks', st('risk')], ['b', 'Uses suitable safety equipment', st('kit') ?? (risks.some((x) => x.control) ? 2 : 0)]]],
    [4, 'Makes and records observations', [['a', 'Makes accurate, relevant observations', st('data')], ['b', 'Records enough precise data, with units', low(st('data'), st('table'))]]],
    [5, 'Researches, references and reports', [['a', 'Processes the data and reports the findings', low(st('graph'), st('conc'))], ['b', 'Cites sources of information', st('refs')]]],
  ].map(([n, title, parts]) => ({ n, title, parts: parts.map(([k, t, v]) => ({ k, t, st: v })), st: Math.min(...parts.map((x) => x[2])) }));
}

// ------------------------------------------------------------ model answer
const lower = (t) => (/^[A-Z][a-z]/.test(t) ? t[0].toLowerCase() + t.slice(1) : t);
/** A good write-up of this practical, built from its own method, analysis and evaluation. */
export function model(p, level, { headline = '', result = '', rows = [] } = {}) {
  const v = p.variables, A = level === 'A-level', joins = ['First, ', 'Then ', 'Next, ', 'After that, ', 'Then ', 'Next, ', 'After that, ', 'Finally, '];
  const steps = WATCH[p.id].map(([, say]) => plain(say).replace(/ ?\([^()]*[Ss]peeded up[^()]*\)\.?/g, '').replace(/ In your own go,[^.]*\./, '').trim());
  const method = steps.map((t, i) => (/^[A-Z][a-z]+ /.test(t) && !/^(The|This|Air|Each|It|Ball|A|An|Light|Water|Swap) /.test(t) ? joins[i === steps.length - 1 ? 7 : Math.min(i, 6)] + lower(t) : t));
  const keep = v.control.map((c) => c.replace(/ \(.*?\)/g, ''));
  const lis = [...String(p.evaluation || '').matchAll(/<li>(.*?)<\/li>/g)].map((m) => plain(m[1]).replace(/\.?$/, '.'));
  const col = p.table.columns.filter((c) => !c.calc && !c.text)[1] || p.table.columns.find((c) => !c.calc && !c.text), vals = col ? rows.map((r) => String(r[col.key] ?? '')).filter((x) => x && +x > 0) : [];
  let unc = '';
  if (A && vals.length) { const least = vals.reduce((a, b) => (+a <= +b ? a : b)), u = 10 ** -places(least); unc = ` The smallest reading of ${col.label.replace(/ ?\(.*/, '')} was ${least}, read to ±${+u.toFixed(places(least))}, so its percentage uncertainty is ${+((u / +least) * 100).toPrecision(2)}%.`; }
  const g = p.graph, name = (l) => l.replace(/\(([^()]*) \/ [^()]*\)/, '$1').split(' / ')[0], text = plain(result).replace(/ · /g, '. ');
  return {
    aim: plain(p.aim), iv: v.independent, dv: v.dependent, cv: v.control,
    method: `${method.join('\n')}\nKeep ${keep.slice(0, 2).join(' and ')} constant, so that the test is fair. Repeat each reading and calculate a mean, to reduce the effect of random errors.`,
    analysis: `${g ? `I plotted a graph of ${lower(name(g.yLabel))} against ${lower(name(g.xLabel))}${g.fit === false ? ' and joined the points with a smooth curve' : ' and drew a line of best fit'}. ` : ''}${g ? `${text.replace(/\.?$/, '.')}` : `My results: ${rows.slice(0, 3).map((r) => p.table.columns.filter((c) => !c.calc).slice(0, 3).map((c) => r[c.key]).join(', ')).join('; ')}.`}${unc}`,
    conclusion: TRENDS[p.id],
    evaluation: `${lis.join(' ') || plain(p.evaluation)}${HAS.error.test(lis.join(' ')) ? '' : ' The main source of error is judging each reading by eye.'}${HAS.better.test(lis.join(' ')) ? '' : ' To improve it, I would take more readings over a wider range and repeat each one.'}`,
    refs: A ? 'Exam board practical handbook for A-level physics. Ohmwork Lab, method for this practical, accessed 2026.' : '',
    ra: hazardsFor(p.id).map((h) => ({ key: h.key, risk: h.risk, control: h.control, l: h.l, s: h.s })),
    headline,
  };
}
export { plain };
