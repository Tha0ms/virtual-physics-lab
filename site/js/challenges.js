// The Challenges page, and playing Find the fault on the bench.
import { $, $$, esc, toast } from './ui.js';
import { FAULTS, faultById, PAR, medal } from './faults.js';
import { faultPoints, FAULT_POINTS } from './points.js';
import { cleanBench } from './bench.js';
import { raw, fixed, secs, NAME } from './stats.js';
import { me, canJoin, joinFirst, tally } from './online.js';

const MEDAL = { gold: 'Gold', silver: 'Silver', bronze: 'Fixed with a hint' };
const badge = (m) => (m ? `<span class="medal ${m}">${MEDAL[m]}</span>` : '');
export const findFault = (id) => (Object.hasOwn(faultById, id) ? faultById[id] : null);

// -------------------------------------------------------------------- page
export async function challengesPage(page) {
  const best = raw().faults || {}, done = FAULTS.filter((f) => best[f.id]).length, all = Object.values(FAULT_POINTS).reduce((a, b) => a + b, 0), next = FAULTS.find((f) => !best[f.id]) || FAULTS[0];
  const card = (f) => `<li><a href="#/challenges/fault/${f.id}"><span class="lab-pic n1"><img src="img/faults/${f.id}.webp" alt="" width="640" height="400" loading="lazy" decoding="async"></span><b>${esc(f.title)}</b></a><p>${esc(f.about)}</p><p class="fault-foot">${badge(medal(f, best[f.id]))}<span class="muted">${best[f.id] ? `Best time ${secs(best[f.id][0])}` : `${f.points} points`}</span></p></li>`;
  page.innerHTML = `<div class="labs challenges"><header class="band"><div class="wrap"><h1>Find the fault</h1><p class="lead">Somebody has set these experiments up wrongly. Work out what’s wrong, and fix it against the clock.</p><div class="row"><a class="btn cta" href="#/challenges/fault/${next.id}">${done ? (done === FAULTS.length ? 'Play again' : 'Next fault') : 'Start with an easy one'}</a><a class="btn ghost" href="#/leaderboard">Leaderboard</a></div><p class="fault-total"><b>${done} of ${FAULTS.length}</b> fixed, <b>${faultPoints(best)} of ${all}</b> points</p></div></header>
    <div class="wrap progress">${['Easy', 'Medium', 'Hard'].map((l) => `<section><h2>${l}</h2><p class="muted">Gold for fixing it in under ${PAR[l]} seconds without a hint.</p><ul class="lab-grid ready">${FAULTS.filter((f) => f.level === l).map(card).join('')}</ul></section>`).join('')}</div></div>`;
  return 'Challenges';
}

/** ?by=<username>-<milliseconds>. Anything else is ignored. */
const dared = (q) => { const [n, ms] = String(q?.by || '').split('-'); return NAME.test(n) && /^\d{4,6}$/.test(ms || '') ? { name: n, ms: +ms } : null; };
async function copy(url, said) {
  try { await navigator.clipboard.writeText(url); toast(said); } catch { toast('Your browser wouldn’t let us copy. Copy the address at the top instead.'); }
}

// -------------------------------------------------------------------- playing
let stop = null;
export const endFault = () => { stop?.(); stop = null; };
/** Put a broken experiment on the bench and start the clock. screen: the lab screen. */
export function playFault(screen, f, q) {
  endFault(); tally({ see: 'fault' });
  const w = screen.world, box = $('#challenge'), by = dared(q); let hints = 0, t = 0, held = 0, seen = {}, wires = '', over = false, last = performance.now();
  const load = () => { w.load(cleanBench(f.bench)); seen = {}; held = 0; };
  screen.challenge(f.title, () => load());
  const draw = () => {
    box.className = 'challenge'; box.innerHTML = `<div class="ch-top"><div><h2>${esc(f.title)}</h2><p>${esc(f.about)}</p></div><b class="clock">${secs(t)}</b></div>
      ${by ? `<p class="ch-dare">${esc(by.name)} fixed this in <b>${secs(by.ms)}</b>.</p>` : ''}${f.hints.slice(0, hints).map((h) => `<p class="ch-hint">${esc(h)}</p>`).join('')}
      <div class="row">${hints < f.hints.length ? `<button type="button" class="btn sm" data-hint>${hints ? 'Another hint' : 'Hint'}</button>` : ''}<button type="button" class="btn sm" data-again>Start again</button><a class="btn quiet sm" href="#/challenges">Leave</a></div>`;
    const h = $('[data-hint]', box); if (h) h.onclick = () => { hints += 1; draw(); $('[data-hint], [data-again]', box)?.focus(); };
    $('[data-again]', box).onclick = () => { screen.interact.select(null); screen.interact.cancelWiring(); load(); toast('Back to how you found it. The clock is still running.'); };
  };
  const won = () => {
    over = true; clearInterval(tick); screen.interact.select(null); screen.interact.cancelWiring();
    const ms = Math.round(t), r = [ms, hints], m = medal(f, r), { record, gained } = fixed(f.id, r), i = FAULTS.indexOf(f), best = raw().faults, next = [...FAULTS.slice(i + 1), ...FAULTS.slice(0, i)].find((x) => !best[x.id]) || FAULTS[(i + 1) % FAULTS.length], beat = by && ms < by.ms;
    box.className = 'challenge won'; box.innerHTML = `<div class="ch-top"><div><h2 tabindex="-1">${by ? (beat ? `You beat ${esc(by.name)}` : `Fixed, but ${esc(by.name)} was quicker`) : 'Fixed it'}</h2><p>${badge(m)}${gained ? `<span>${gained} points</span>` : record ? '<span>Your best yet</span>' : ''}</p></div><b class="clock">${secs(ms)}</b></div>
      <p>${esc(f.why)}</p><p class="ch-tip"><b>In the exam</b>${esc(f.tip)}</p>
      <div class="row"><a class="btn cta" href="#/challenges/fault/${next.id}">Next fault</a><button type="button" class="btn" data-dare>Challenge a friend</button>${f.topic === 'Electricity' && !screen.seeing ? '<button type="button" class="btn" data-see>See the current</button>' : ''}<a class="btn quiet" href="#/challenges">All faults</a></div>
      ${me() || !canJoin() ? '' : '<p class="ch-join"><button type="button" class="link" data-join>Sign in</button> to keep your points and get on the leaderboard.</p>'}`;
    $('[data-dare]', box).onclick = () => copy(`${location.origin}${location.pathname}#/challenges/fault/${f.id}?by=${me() || 'Guest'}-${ms}`, 'Link copied. They’ll get the same fault and your time to beat.');
    const s = $('[data-see]', box); if (s) s.onclick = () => { screen.unseen(true); s.remove(); };
    const j = $('[data-join]', box); if (j) j.onclick = () => joinFirst();
    $('h2', box).focus({ preventScroll: true });
  };
  const tick = setInterval(() => {
    const now = performance.now(), dt = now - last; last = now; if (over || document.hidden) return; t += Math.min(dt, 1000);
    $('.clock', box).textContent = secs(t);
    const key = w.leads.map((l) => `${l.a.uid}${l.a.id}${l.b.uid}${l.b.id}`).join(); if (key !== wires) { wires = key; seen = {}; held = 0; }
    let ok = false; try { ok = !screen.interact.drag && f.done(w, Object.fromEntries(f.names.map((n, i) => [n, w.get(i + 1)])), seen); } catch { /* something it needs is in the cupboard */ }
    held = ok ? held + 1 : 0; if (held >= 4) won();
  }, 150);
  stop = () => { clearInterval(tick); box.hidden = true; box.innerHTML = ''; };
  box.hidden = false; draw();
}
