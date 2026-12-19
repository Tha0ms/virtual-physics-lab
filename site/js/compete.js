// The leaderboard, and the scale race: ten readings against the clock, with the same ten for anyone you challenge.
// Nothing is sent anywhere. Rivals swap short codes, which hold only a made-up nickname and scores (see stats.js).
import { $, $$, esc, toast } from './ui.js';
import { stats, rank, myName, nickname, myCode, readCode, rivals, saveRivals, addRival, raced, quicker, secs, ADJ, NOUN } from './stats.js';

const N = 10, NS = 'viewBox="0 0 520 260" role="img"';
const seeded = (a) => () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const L = (x1, y1, x2, y2, w = 1.5, c = '#1b2733') => `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="${c}" stroke-width="${w}"/>`;
const T = (x, y, t, a = 'middle', s = 18) => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${s}" text-anchor="${a}" dominant-baseline="central" fill="#1b2733">${t}</text>`;
const svg = (say, inner) => `<svg ${NS} aria-label="${say}">${inner}</svg>`;

// ------------------------------------------------------------------ scales
function ruler(r) {
  const v = 12 + Math.floor(r() * 270), from = Math.max(0, Math.floor(v / 10) * 10 - 20 - 10 * Math.floor(r() * 2)), x = (mm) => 35 + (mm - from) * 7.5;
  let s = '<rect x="0" y="110" width="520" height="110" fill="#f1dfae"/>';
  for (let m = from; m <= from + 60; m++) { s += L(x(m), 110, x(m), m % 10 ? (m % 5 ? 132 : 142) : 152); if (m % 10 === 0) s += T(x(m), 172, m / 10); }
  return { v, tol: 0.5, unit: 'mm', ask: 'Where is the arrow? The numbers are in cm.', pic: svg('Part of a ruler with an arrow', `${s}${T(500, 200, 'cm', 'end', 15)}<path d="M${x(v)} 108l-11-34h22z" fill="#c8372d"/>`) };
}
function dial(r, [max, minor, big, unit, dp]) {
  const n = Math.round(max / minor), k = 3 + Math.floor(r() * (n - 5)), at = (i) => Math.PI * (0.86 - 0.72 * (i / n)), P = (i, d) => [260 + d * Math.cos(at(i)), 250 - d * Math.sin(at(i))];
  let s = '<rect width="520" height="260" rx="14" fill="#fff"/>';
  for (let i = 0; i <= n; i++) { const on = i % big === 0; s += L(...P(i, 190), ...P(i, on ? 164 : i % 5 ? 178 : 171), on ? 2.4 : 1.4); if (on) s += T(...P(i, 144), +(i * minor).toFixed(2)); }
  return { v: +(k * minor).toFixed(2), tol: minor * 0.4, unit, dp, ask: 'What does the meter read?', pic: svg(`The dial of a meter in ${unit}`, `${s}${T(260, 160, unit, 'middle', 30)}${L(...P(k, 16), ...P(k, 187), 2.6, '#c8372d')}<circle cx="260" cy="250" r="16" fill="#1b2733"/>`) };
}
function upright(r, kind) {
  const hot = kind === 'thermometer', v = hot ? Math.floor(r() * 88) + 4 : Math.floor(r() * 84) + 8, from = Math.max(0, Math.floor(v / 10) * 10 - 10), y = (u) => 245 - (u - from) * 7.6;
  let s = '', [x0, x1] = hot ? [236, 256] : [190, 330];
  for (let u = from; u <= from + 30; u++) { const len = u % 10 ? (u % 5 ? 16 : 24) : 34, x = hot ? 262 : 196; s += L(x, y(u), x + len, y(u)); if (u % 10 === 0) s += T(x + 46, y(u), u, 'start'); }
  const fill = hot ? `<rect x="${x0}" y="0" width="20" height="260" fill="#eef3f7" stroke="#8ea1b3"/><rect x="${x0 + 6}" y="${y(v)}" width="8" height="260" fill="#c8372d"/>`
    : `<rect x="${x0}" y="0" width="140" height="260" fill="#f3f8fb" stroke="#8ea1b3" stroke-width="2"/><path d="M${x0 + 1} ${y(v) - 9}Q${x0 + 8} ${y(v)} ${x0 + 34} ${y(v)}H${x1 - 34}Q${x1 - 8} ${y(v)} ${x1 - 1} ${y(v) - 9}V260H${x0 + 1}z" fill="#8cc3ee" fill-opacity=".75" stroke="#3b7fb5"/>`;
  return { v, tol: 0.5, unit: hot ? '°C' : 'cm³', ask: hot ? 'What is the temperature?' : 'What is the volume?', pic: svg(hot ? 'Part of a thermometer' : 'Part of a measuring cylinder', fill + s) };
}
function micrometer(r) {
  const half = Math.floor(r() * 18) + 2, d = 10 + Math.floor(r() * 37), v = +(half * 0.5 + d * 0.01).toFixed(2), x = (mm) => 40 + mm * 24, e = x(v);
  let s = '<rect x="0" y="80" width="420" height="100" fill="#dfe5ea"/>' + L(0, 130, e, 130, 2);
  for (let m = 0; m <= v; m++) { s += L(x(m), 130, x(m), 108); if (m % 5 === 0) s += T(x(m), 94, m, 'middle', 16); }
  for (let m = 0.5; m <= v; m++) s += L(x(m), 130, x(m), 148);
  s += `<rect x="${e}" y="40" width="${510 - e}" height="180" rx="4" fill="#b9c5cf" stroke="#7b8b99"/>`;
  for (let i = d - 9; i <= d + 9; i++) { const y = 130 - (i - d) * 9.4, k = ((i % 50) + 50) % 50; s += L(e, y, e + (k % 5 ? 16 : 28), y); if (k % 5 === 0) s += T(e + 36, y, k, 'start', 16); }
  return { v, tol: 0.0051, unit: 'mm', dp: 2, ask: 'What does the micrometer read?', pic: svg('The sleeve and thimble of a micrometer', s) };
}
export function scales(seed) {
  const r = seeded(seed), AMPS = [1, 0.02, 10, 'A', 2], VOLTS = [5, 0.1, 10, 'V', 1];
  const all = [ruler, ruler, (q) => dial(q, AMPS), (q) => dial(q, VOLTS), (q) => upright(q, 'thermometer'), (q) => upright(q, 'thermometer'), (q) => upright(q, 'cylinder'), (q) => upright(q, 'cylinder'), micrometer, micrometer].map((f) => f(r));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  return all;
}

// --------------------------------------------------------------- challenges
const SEEDS = 36 ** 5;
/** ?race=<which ten>&by=<nickname numbers>-<score>-<time>: only numbers in range are believed. */
export function readChallenge(q) {
  if (!/^[0-9a-z]{1,5}$/.test(q?.race || '')) return null;
  const n = String(q.by || '').split('-').map(Number), ok = n.length === 4 && n.every(Number.isInteger) && n[0] >= 0 && n[0] < ADJ.length && n[1] >= 0 && n[1] < NOUN.length && n[2] >= 0 && n[2] <= N && n[3] > 0 && n[3] < 1e6;
  return { seed: parseInt(q.race, 36), by: ok ? { nick: [n[0], n[1]], score: n[2], ms: n[3] } : null };
}
const challengeLink = (seed, x) => `${location.origin}${location.pathname}#/leaderboard?race=${seed.toString(36)}&by=${[...myName(), x.score, x.ms].join('-')}`;
async function copy(text, said, near) {
  try { await navigator.clipboard.writeText(text); toast(said); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text, className: 'code-box', readOnly: true }); $('.code-box', near)?.remove(); near.append(t); t.select(); toast('Copy the text in the box.');
  }
}

// -------------------------------------------------------------------- page
let sort = 'points';
export async function leaderboardPage(page, q) {
  const dare = readChallenge(q);
  page.innerHTML = `<div class="compete"><header class="band"><div class="wrap"><div class="me"></div><div class="race" aria-live="polite"></div></div></header><div class="wrap progress"><section class="ranks"></section>
    <section class="split2"><div><h2>Share your score</h2><p>Copy your code and send it to a friend or your class. It holds your nickname and scores, and nothing else.</p><div class="row"><button type="button" class="btn primary" id="my-code">Copy my code</button></div></div>
    <form id="rival"><h2>Add a rival</h2><label for="rv">Paste their code, or a whole list of codes</label><textarea id="rv" rows="2" maxlength="6000" autocomplete="off" spellcheck="false" placeholder="OHM-…"></textarea><div class="row"><button class="btn">Add to my board</button></div></form></section>
    <section><h2>How points work</h2><ul class="plain"><li>10 for each mark on your best write-up of a practical, and 5 for each secure skill. Half as much again if you did it on your own.</li><li>2 for each reading in the lab that’s right first time, up to 300.</li><li>10 for each right answer in your best scale race.</li></ul></section></div></div>`;
  const draw = () => { drawMe(page, draw); drawRanks(page, draw); };
  draw(); ready(page, dare, draw);
  $('#my-code', page).onclick = (e) => copy(myCode(), 'Code copied. Send it to a rival.', e.target.closest('div').parentElement);
  $('#rival', page).onsubmit = (e) => {
    e.preventDefault();
    const box = $('#rv', page), found = box.value.split(/[\s,;]+/).map(readCode).filter(Boolean), theirs = found.filter((r) => r.nick.join() !== myName().join());
    if (!theirs.length) { toast(found.length ? 'That’s your own code. Paste a friend’s.' : 'That isn’t a score code. They start with OHM.'); box.focus(); return; }
    theirs.forEach(addRival); box.value = ''; draw();
    toast(theirs.length === 1 ? `${nickname(theirs[0].nick)} is on your board.` : `${theirs.length} rivals added.`);
  };
  return 'Leaderboard';
}

function drawMe(page, redraw) {
  const s = stats(), r = rank(s.points);
  const cells = [[s.accuracy === null ? '–' : `${s.accuracy}%`, 'readings right first time'], [s.marked, s.marked === 1 ? 'practical marked' : 'practicals marked'], [s.marked ? `${s.mean.toFixed(1)}/6` : '–', 'average mark'], [s.streak, s.streak === 1 ? 'day in a row' : 'days in a row'], [s.best ? `${s.best.score}/${N}` : '–', s.best ? `best race, ${secs(s.best.ms).replace(' ', '&nbsp;')}` : 'best race'], [s.races ? `${s.wins}` : '–', s.wins === 1 ? 'challenge won' : 'challenges won']];
  $('.me', page).innerHTML = `<h1>Leaderboard</h1><p class="who"><b>${nickname(myName())}</b><button type="button" class="link" id="reroll">New nickname</button></p>
    <p class="pts"><b>${s.points.toLocaleString('en-GB')}</b> points</p><div class="rank"><span>${r.name}</span><i style="--k:${r.k.toFixed(3)}"></i><span>${r.next ? `${r.need} to ${r.next}` : 'Top rank'}</span></div>
    <dl class="cells">${cells.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
  $('#reroll', page).onclick = () => { myName(true); redraw(); $('#reroll', page).focus(); };
}

function drawRanks(page, redraw) {
  const s = stats(), all = [{ me: true, nick: myName(), points: s.points, marked: s.marked, accuracy: s.accuracy ?? 0, best: s.best }, ...rivals()];
  all.sort(sort === 'race' ? (a, b) => (!a.best ? 1 : !b.best ? -1 : quicker(a.best, b.best) ? -1 : 1) : (a, b) => b.points - a.points);
  const el = $('.ranks', page);
  el.innerHTML = `<div class="row ranks-top"><h2>Your board</h2><div class="seg" role="group" aria-label="Rank by">${[['points', 'Points'], ['race', 'Scale race']].map(([k, t]) => `<label><input type="radio" name="sort" value="${k}" ${sort === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div></div>
    <div class="table-wrap"><table class="data list"><thead><tr><th>Place</th><th>Player</th><th>Points</th><th>Best race</th><th class="wide-only">Marked</th><th class="wide-only">Right first time</th><th><span class="sr">Remove</span></th></tr></thead><tbody>
    ${all.map((p, i) => `<tr class="${p.me ? 'mine' : ''}"><td><b class="place p${i + 1}">${i + 1}</b></td><td><b>${esc(nickname(p.nick))}</b>${p.me ? ' (you)' : ''}</td><td>${(+p.points || 0).toLocaleString('en-GB')}</td><td>${p.best ? `${+p.best.score}/${N} in ${secs(+p.best.ms)}` : '–'}</td><td class="wide-only">${+p.marked || 0}</td><td class="wide-only">${+p.accuracy || 0}%</td><td>${p.me ? '' : `<button type="button" class="close" data-out="${p.nick.map(Number).join()}" aria-label="Remove ${esc(nickname(p.nick))}">&times;</button>`}</td></tr>`).join('')}</tbody></table></div>
    ${all.length === 1 ? '<p class="muted">Only you so far. Challenge a friend to a race, or add their code below.</p>' : ''}`;
  $$('input[name=sort]', el).forEach((i) => { i.onchange = () => { sort = i.value; redraw(); $(`input[value=${sort}]`, el).focus(); }; });
  el.onclick = (e) => { const b = e.target.closest('[data-out]'); if (b) { saveRivals(rivals().filter((r) => r.nick.map(Number).join() !== b.dataset.out)); redraw(); } };
}

// -------------------------------------------------------------------- race
function ready(page, dare, redraw) {
  const box = $('.race', page), by = dare?.by;
  box.innerHTML = `<h2>${by ? `${nickname(by.nick)} challenged you` : dare ? 'You’ve been challenged' : 'Scale race'}</h2><p>${by ? `They got <b>${by.score} out of ${N}</b> in <b>${secs(by.ms)}</b>. You get the same ten scales.` : 'Read ten scales as fast as you can. You get one go at each. Most right wins, then the quickest time.'}</p><button type="button" class="btn cta big">${by ? 'Beat them' : 'Start the race'}</button>`;
  $('.btn', box).onclick = () => run(page, dare?.seed ?? Math.floor(Math.random() * SEEDS), by, redraw);
}

function run(page, seed, by, redraw) {
  const box = $('.race', page), set = scales(seed), given = [], t0 = performance.now();
  box.innerHTML = `<div class="race-top"><b></b><span class="clock">0.0 s</span></div><div class="race-pic"></div><form><label for="rd"></label><div class="row"><input id="rd" inputmode="decimal" autocomplete="off" maxlength="8"><span class="unit"></span><button class="btn cta">Next</button></div></form>`;
  const input = $('#rd', box), show = () => { const s = set[given.length]; $('.race-top b', box).textContent = `${given.length + 1} of ${N}`; $('.race-pic', box).innerHTML = s.pic; $('label', box).textContent = s.ask; $('.unit', box).textContent = s.unit; input.value = ''; input.focus(); };
  const clock = $('.clock', box), tick = setInterval(() => { if (!clock.isConnected) clearInterval(tick); else clock.textContent = secs(performance.now() - t0); }, 100);
  show();
  $('form', box).onsubmit = (e) => {
    e.preventDefault();
    const t = input.value.trim().replace(',', '.'); if (!/^(\d+\.?\d*|\.\d+)$/.test(t)) { input.focus(); return; }
    given.push(parseFloat(t));
    if (given.length < N) { show(); return; }
    clearInterval(tick);
    const right = set.map((s, i) => Math.abs(given[i] - s.v) < s.tol), result = { score: right.filter(Boolean).length, ms: Math.min(999999, Math.round(performance.now() - t0)) };
    const won = !!by && quicker(result, by), record = raced(result, won), f = (s, v) => `${s.dp ? v.toFixed(s.dp) : v} ${s.unit}`;
    box.innerHTML = `<h2 tabindex="-1">${by ? (won ? `You beat ${nickname(by.nick)}` : `${nickname(by.nick)} wins this one`) : record ? 'Your best yet' : 'Finished'}</h2><p class="pts"><b>${result.score}/${N}</b> in ${secs(result.ms)}</p>${by ? `<p>They got ${by.score}/${N} in ${secs(by.ms)}.</p>` : ''}
      ${right.includes(false) ? `<details><summary>See what you missed</summary><div class="missed">${set.map((s, i) => (right[i] ? '' : `<figure>${s.pic}<figcaption>You put ${given[i]} ${s.unit}. It reads <b>${f(s, s.v)}</b>.</figcaption></figure>`)).join('')}</div></details>` : ''}
      <div class="row"><button type="button" class="btn cta" id="dare">Challenge a friend</button><button type="button" class="btn ghost" id="again">Race again</button></div>`;
    $('#dare', box).onclick = () => copy(challengeLink(seed, result), 'Link copied. They’ll get the same ten scales.', box);
    $('#again', box).onclick = () => run(page, Math.floor(Math.random() * SEEDS), null, redraw);
    redraw(); $('h2', box).focus();
  };
}
