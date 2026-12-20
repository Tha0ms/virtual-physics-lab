// The leaderboard, and the scale race: ten readings against the clock, with the same ten for anyone you challenge.
// The board is online and shows usernames, so it needs an account. Anyone can have a go at the race.
import { $, $$, esc, toast } from './ui.js';
import { stats, rank, rivals, setRival, raced, quicker, secs, NAME } from './stats.js';
import { me, canJoin, board, setHidden, joinFirst, state, tally } from './online.js';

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
/** ?race=<which ten>&by=<username>-<score>-<time>. Anything out of range is ignored. */
export function readChallenge(q) {
  if (!/^[0-9a-z]{1,5}$/.test(q?.race || '')) return null;
  const [name, a, b] = String(q.by || '').split('-'), score = +a, ms = +b, ok = NAME.test(name) && /^\d{1,2}$/.test(a) && score <= N && /^\d{1,6}$/.test(b) && ms > 0;
  return { seed: parseInt(q.race, 36), by: ok ? { name, score, ms } : null };
}
const challengeLink = (seed, x) => `${location.origin}${location.pathname}#/leaderboard?race=${seed.toString(36)}&by=${[me() || 'Guest', x.score, x.ms].join('-')}`;
async function copy(text, said, near) {
  try { await navigator.clipboard.writeText(text); toast(said); } catch {
    const t = Object.assign(document.createElement('textarea'), { value: text, className: 'code-box', readOnly: true }); $('.code-box', near)?.remove(); near.append(t); t.select(); toast('Copy the text in the box.');
  }
}

// -------------------------------------------------------------------- page
let by = 'points', only = false; // sorted by points or race; everyone, or just rivals
export async function leaderboardPage(page, q, live) {
  const dare = readChallenge(q); let last;
  page.innerHTML = `<div class="compete"><header class="band"><div class="wrap"><div class="me"></div><div class="race" aria-live="polite"></div></div></header><div class="wrap progress"><section class="ranks"></section>
    <section class="toy-sheet"><div><h2>How fast are you?</h2><p>Have a friend drop a ruler and catch it, or try it here.</p></div><div class="toy" data-toy="reaction"></div></section>
    <section><h2>How points work</h2><ul class="plain"><li>10 for each mark on your best write-up of a practical, and 5 for each secure skill. Half as much again if you did it on your own.</li><li>2 for each reading in the lab that’s right first time, up to 300.</li><li>10 for each right answer in your best scale race.</li><li>10, 20 or 30 for each <a href="#/challenges">fault you fix</a>. Half if you use a hint.</li><li>Up to 15 for your best <a href="#/revise">practical exam</a> on each practical, and 15 for a mixed paper, from the questions we mark.</li><li>Up to 30 for the <a href="#/challenges">weekly mystery</a>, depending on how close you get.</li></ul></section></div></div>`;
  const draw = () => { drawMe(page); drawRanks(page, live); };
  const status = () => { // signed in or out, or we have just heard from the server
    if (!live()) { removeEventListener('status', status); return; }
    const now = `${me()}|${canJoin()}|${state.asked}`; if (now !== last) { last = now; draw(); }
  };
  addEventListener('status', status); status(); ready(page, dare, draw);
  return 'Leaderboard';
}

function drawMe(page, place) {
  const s = stats(), r = rank(s.points);
  const cells = [[s.accuracy === null ? '–' : `${s.accuracy}%`, 'readings right first time'], [s.marked, s.marked === 1 ? 'practical marked' : 'practicals marked'], [s.marked ? `${s.mean.toFixed(1)}/6` : '–', 'average mark'], [s.streak, s.streak === 1 ? 'day in a row' : 'days in a row'], [s.best ? `${s.best.score}/${N}` : '–', s.best ? `best race, ${secs(s.best.ms).replace(' ', '&nbsp;')}` : 'best race'], [s.races ? `${s.wins}` : '–', s.wins === 1 ? 'challenge won' : 'challenges won']];
  $('.me', page).innerHTML = `<h1>Leaderboard</h1>${me() ? `<p class="who"><b>${esc(me())}</b>${place ? `<span>${place}</span>` : ''}</p>` : ''}
    <p class="pts"><b>${s.points.toLocaleString('en-GB')}</b> points</p><div class="rank"><span>${r.name}</span><i style="--k:${r.k.toFixed(3)}"></i><span>${r.next ? `${r.need} to ${r.next}` : 'Top rank'}</span></div>
    <dl class="cells">${cells.map(([n, t]) => `<div><dt>${t}</dt><dd>${n}</dd></div>`).join('')}</dl>`;
}

const nth = (n) => `${n.toLocaleString('en-GB')}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`;
async function drawRanks(page, live) {
  const el = $('.ranks', page);
  if (!me()) {
    const bars = [82, 64, 71, 55, 60].map((w, i) => `<li><b class="place p${i + 1}">${i + 1}</b><i style="width:${w / 2}%"></i><i style="width:56px"></i></li>`).join('');
    el.innerHTML = `<div class="locked"><ol aria-hidden="true">${bars}</ol><div class="locked-card"><h2>See where you rank</h2>${canJoin() ? `<p>Sign in to see the leaderboard and get your username on it.${stats().points ? ` Your ${stats().points.toLocaleString('en-GB')} points come with you.` : ''}</p><button type="button" class="btn cta big" data-join>Sign in to join</button><p class="muted">It’s free, and takes about a minute.</p>` : state.asked ? '<p>The leaderboard can’t be reached right now. Your points are safe in this browser.</p>' : '<p>The leaderboard is at <a href="https://ohmworklab.pages.dev/#/leaderboard">ohmworklab.pages.dev</a>.</p>'}</div></div>`;
    const b = $('[data-join]', el); if (b) b.onclick = () => joinFirst();
    return;
  }
  const asked = `${by}${only}`;
  if (!$('.ranks-top', el)) el.innerHTML = '<p class="muted">Loading the leaderboard…</p>';
  const b = await board(by, only ? rivals() : null); if (!live() || !me() || asked !== `${by}${only}`) return;
  if (!b) { el.innerHTML = '<h2>The board</h2><p>We couldn’t load the leaderboard. Check your connection and try again.</p><button type="button" class="btn" data-again>Try again</button>'; $('[data-again]', el).onclick = () => drawRanks(page, live); return; }
  const my = b.me, same = (n) => n.toLowerCase() === my.name.toLowerCase(), has = by === 'race' ? (p) => p.race > 0 : (p) => p.points > 0;
  let rows = b.rows.map((p, i) => ({ ...p, place: i + 1, mine: same(p.name) }));
  if (only) { rows = [...b.rows, my].sort(by === 'race' ? (x, y) => (!x.race ? 1 : !y.race ? -1 : y.race - x.race || x.ms - y.ms) : (x, y) => y.points - x.points).map((p, i) => ({ ...p, place: i + 1, mine: same(p.name) })); }
  else if (my.place && !rows.some((p) => p.mine)) rows.push({ ...my, mine: true, gap: true });
  if (my.place) drawMe(page, `${nth(my.place)} ${by === 'race' ? 'in the scale race' : 'overall'}`); else drawMe(page);
  const stars = new Set(rivals().map((n) => n.toLowerCase())), seg = (name, label, list, on) => `<div class="seg" role="group" aria-label="${label}">${list.map(([k, t]) => `<label><input type="radio" name="${name}" value="${k}" ${on === k ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>`;
  el.innerHTML = `<div class="row ranks-top"><h2>${only ? 'You and your rivals' : 'Top 50'}</h2><div class="row">${seg('only', 'Who to show', [['all', 'Everyone'], ['rivals', 'Rivals']], only ? 'rivals' : 'all')}${seg('by', 'Rank by', [['points', 'Points'], ['race', 'Scale race']], by)}</div></div>
    ${my.hidden ? '<p class="notice">You’re hidden, so only you can see your row.</p>' : !has(my) ? `<p class="notice">${by === 'race' ? 'Finish a scale race with at least one right to get on this board.' : 'Get a write-up marked, or finish a scale race, to get on the board.'}</p>` : ''}
    ${rows.length ? `<div class="table-wrap"><table class="data list"><thead><tr><th>Place</th><th>Player</th><th>Points</th><th>Best race</th><th class="wide-only">Marked</th><th class="wide-only">Right first time</th><th><span class="sr">Rival</span></th></tr></thead><tbody>
    ${rows.map((p) => `<tr class="${p.mine ? 'mine' : ''}${p.gap ? ' gap' : ''}"><td><b class="place p${+p.place}">${+p.place}</b></td><td><b>${esc(p.name)}</b>${p.mine ? ' (you)' : ''}</td><td>${(+p.points).toLocaleString('en-GB')}</td><td>${p.race ? `${+p.race}/${N} in ${secs(+p.ms)}` : '–'}</td><td class="wide-only">${+p.marked}</td><td class="wide-only">${p.accuracy === null ? '–' : `${+p.accuracy}%`}</td><td>${p.mine ? '' : `<button type="button" class="star" data-star="${esc(p.name)}" aria-pressed="${stars.has(p.name.toLowerCase())}" aria-label="${esc(p.name)} is a rival" title="Rival">★</button>`}</td></tr>`).join('')}</tbody></table></div>` : `<p class="muted">Nobody is on this board yet. ${my.hidden ? '' : 'You could be first.'}</p>`}
    ${only && rows.length < 2 ? '<p class="muted">No rivals yet. Star someone on the Everyone board, or add a friend’s username.</p>' : ''}
    <form class="row add-rival"><label for="rv">Add a rival</label><input id="rv" maxlength="20" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Their username"><button class="btn">Add</button></form>
    <label class="tick show-me"><input type="checkbox" ${my.hidden ? '' : 'checked'}><span>Show me on the leaderboard</span></label>`;
  $$('input[name=by], input[name=only]', el).forEach((i) => { i.onchange = async () => { if (i.name === 'by') by = i.value; else only = i.value === 'rivals'; const { name, value } = i; await drawRanks(page, live); $(`input[name=${name}][value=${value}]`, el)?.focus(); }; });
  $$('[data-star]', el).forEach((x) => { x.onclick = () => { const on = x.getAttribute('aria-pressed') !== 'true'; setRival(x.dataset.star, on); x.setAttribute('aria-pressed', on); toast(on ? `${x.dataset.star} is now a rival.` : `${x.dataset.star} isn’t a rival any more.`); if (only) drawRanks(page, live); }; });
  $('.show-me input', el).onchange = async (e) => { const t = e.target; t.disabled = true; if (!await setHidden(!t.checked)) toast('That didn’t save. Check your connection and try again.'); else toast(t.checked ? 'You’re on the leaderboard.' : 'You’re hidden from everyone else.'); drawRanks(page, live); };
  $('.add-rival', el).onsubmit = async (e) => {
    e.preventDefault(); const n = $('#rv', el).value.trim(); if (!n) return;
    if (!NAME.test(n) || same(n)) { toast(same(n) ? 'That’s you. Add someone else.' : 'That doesn’t look like a username.'); return; }
    const found = (await board('points', [n]))?.rows[0]; if (!found) { toast('We can’t find them. They might not have any points yet, or they might be hidden.'); return; }
    setRival(found.name, true); only = true; toast(`${found.name} is now a rival.`); drawRanks(page, live);
  };
}

// -------------------------------------------------------------------- race
function ready(page, dare, redraw) {
  const box = $('.race', page), by = dare?.by;
  box.innerHTML = `<h2>${by ? `${esc(by.name)} challenged you` : dare ? 'You’ve been challenged' : 'Scale race'}</h2><p>${by ? `They got <b>${by.score} out of ${N}</b> in <b>${secs(by.ms)}</b>. You get the same ten scales.` : 'Read ten scales as fast as you can. You get one go at each. Most right wins, then the quickest time.'}</p><button type="button" class="btn cta big">${by ? 'Beat them' : 'Start the race'}</button>`;
  $('.btn', box).onclick = () => run(page, dare?.seed ?? Math.floor(Math.random() * SEEDS), by, redraw);
}

function run(page, seed, by, redraw) {
  const box = $('.race', page), set = scales(seed), given = [], t0 = performance.now(); tally({ see: 'race' });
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
    box.innerHTML = `<h2 tabindex="-1">${by ? (won ? `You beat ${esc(by.name)}` : `${esc(by.name)} wins this one`) : record ? 'Your best yet' : 'Finished'}</h2><p class="pts"><b>${result.score}/${N}</b> in ${secs(result.ms)}</p>${by ? `<p>They got ${by.score}/${N} in ${secs(by.ms)}.</p>` : ''}
      ${right.includes(false) ? `<details><summary>See what you missed</summary><div class="missed">${set.map((s, i) => (right[i] ? '' : `<figure>${s.pic}<figcaption>You put ${given[i]} ${s.unit}. It reads <b>${f(s, s.v)}</b>.</figcaption></figure>`)).join('')}</div></details>` : ''}
      <div class="row">${me() || !canJoin() ? "" : `<button type="button" class="btn cta" id="join">Sign in to get on the board</button>`}<button type="button" class="btn ${me() || !canJoin() ? "cta" : "ghost"}" id="dare">Challenge a friend</button><button type="button" class="btn ghost" id="again">Race again</button></div>`;
    const j = $('#join', box); if (j) j.onclick = () => joinFirst();
    $('#dare', box).onclick = () => copy(challengeLink(seed, result), 'Link copied. They’ll get the same ten scales.', box);
    $('#again', box).onclick = () => run(page, Math.floor(Math.random() * SEEDS), null, redraw);
    redraw(); $('h2', box).focus();
  };
}
