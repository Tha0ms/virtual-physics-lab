// The Challenges page, and playing Find the fault on the bench.
import { $, $$, esc, toast } from './ui.js';
import { FAULTS, faultById, PAR, medal } from './faults.js';
import { faultPoints, FAULT_POINTS } from './points.js';
import { cleanBench } from './bench.js';
import { raw, fixed, solved, secs, NAME } from './stats.js';
import { KINDS, benchOf } from './mystery.js';
import { me, canJoin, joinFirst, tally, mystery } from './online.js';

const MEDAL = { gold: 'Gold', silver: 'Silver', bronze: 'Fixed with a hint' };
const badge = (m) => (m ? `<span class="medal ${m}">${MEDAL[m]}</span>` : '');
export const findFault = (id) => (Object.hasOwn(faultById, id) ? faultById[id] : null);

// -------------------------------------------------------------------- page
export async function challengesPage(page, _q, live) {
  const best = raw().faults || {}, done = FAULTS.filter((f) => best[f.id]).length, all = Object.values(FAULT_POINTS).reduce((a, b) => a + b, 0), next = FAULTS.find((f) => !best[f.id]) || FAULTS[0];
  const card = (f) => `<li><a href="#/challenges/fault/${f.id}"><span class="lab-pic n1"><img src="img/faults/${f.id}.webp" alt="" width="640" height="400" loading="lazy" decoding="async"></span><b>${esc(f.title)}</b></a><p>${esc(f.about)}</p><p class="fault-foot">${badge(medal(f, best[f.id]))}<span class="muted">${best[f.id] ? `Best time ${secs(best[f.id][0])}` : `${f.points} points`}</span></p></li>`;
  page.innerHTML = `<div class="labs challenges"><header class="band"><div class="wrap"><h1>Challenges</h1><p class="lead">Solve the weekly mystery, or fix an experiment that somebody has set up wrongly.</p><div class="row"><a class="btn cta" href="#/challenges/mystery">This week’s mystery</a><a class="btn ghost" href="#/challenges/fault/${next.id}">${done ? (done === FAULTS.length ? 'Play a fault again' : 'Next fault') : 'Find your first fault'}</a><a class="btn ghost" href="#/leaderboard">Leaderboard</a></div></div></header>
    <div class="wrap progress"><section class="mystery" id="mystery"><h2>The weekly mystery</h2><p class="muted">Loading…</p></section>
    <section><h2>Find the fault</h2><p>Work out what’s wrong, and fix it against the clock. <span class="fault-total"><b>${done} of ${FAULTS.length}</b> fixed, <b>${faultPoints(best)} of ${all}</b> points.</span></p></section>${['Easy', 'Medium', 'Hard'].map((l) => `<section><h2>${l}</h2><p class="muted">Gold for fixing it in under ${PAR[l]} seconds without a hint.</p><ul class="lab-grid ready">${FAULTS.filter((f) => f.level === l).map(card).join('')}</ul></section>`).join('')}</div></div>`;
  let was; const status = () => { if (!live()) { removeEventListener('status', status); return; } if (was !== me()) { was = me(); drawMystery(page, live); } }; addEventListener('status', status); was = me(); drawMystery(page, live);
  return 'Challenges';
}

const left = (ends) => { const h = Math.max(0, (ends - Date.now()) / 36e5), d = Math.floor(h / 24); return d ? `${d} day${d === 1 ? '' : 's'} left` : h >= 1 ? `${Math.floor(h)} hour${h < 2 ? '' : 's'} left` : 'less than an hour left'; };
const nth = (n) => `${n}${['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] || 'th'}`, kindBy = (id) => KINDS.find((k) => k.id === id) || KINDS[0];
const off = (e) => (e < 0.005 ? 'exactly right' : `${+e} % out`);
const ranks = (top) => `<ol class="my-top">${top.map((p) => `<li class="${me()?.toLowerCase() === p.name.toLowerCase() ? 'mine' : ''}"><b>${esc(p.name)}</b><span>${off(p.error)}</span></li>`).join('')}</ol>`;
const boast = (k, m) => `I measured ${{ resistor: 'a mystery resistor', spring: 'a mystery spring', mass: 'a mystery mass', cell: 'a tired old cell', pendulum: 'a pendulum with no ruler', glass: 'a mystery block', laser: 'a mystery laser', stone: 'a mystery stone', halflife: 'a mystery source', capacitor: 'a mystery capacitor' }[k.id]} to within ${Math.max(0.01, m.error)} % in a 3D physics lab. Can you get closer?`;
async function drawMystery(page, live) {
  const b = await mystery(), el = $('#mystery', page); if (!live() || !el) return;
  if (!b?.ok) { el.innerHTML = '<h2>The weekly mystery</h2><p>This week’s mystery can’t be reached right now. Please try again later.</p>'; return; }
  const k = kindBy(b.kind), m = b.mine, l = b.last, lk = l && kindBy(l.kind); if (m) solved(b.week, m.pts);
  el.innerHTML = `<div class="my-card"><div><h2>The weekly mystery: ${esc(k.title.toLowerCase())}</h2><p>${esc(k.about)} Everyone gets the same one, and you get one go at the answer.</p><p class="muted">${left(b.ends)}. ${b.tried ? `${b.tried} ${b.tried === 1 ? 'person has' : 'people have'} had a go.` : 'Nobody has had a go yet.'}</p>
      ${m ? `<p class="my-done"><b>${m.error < 0.005 ? 'Exactly right' : `You were ${+m.error} % out`}</b><span>${nth(m.place)} of ${b.tried} so far, and ${m.pts} points.</span></p><div class="row"><button type="button" class="btn cta" data-boast>Share my result</button></div>` : `<div class="row"><a class="btn cta" href="#/challenges/mystery">${b.tried ? 'Have a go' : 'Be the first'}</a></div>`}</div>
    <div>${!me() ? `<h3>This week’s closest</h3><p>${canJoin() ? '<button type="button" class="link" data-join>Sign in</button> to see who’s winning, and to enter.' : 'Sign in to see who’s winning.'}</p>` : b.top.length ? `<h3>This week’s closest</h3>${ranks(b.top)}` : '<h3>This week’s closest</h3><p class="muted">No entries yet.</p>'}</div></div>
    ${l ? `<p class="my-last"><b>Last week:</b> ${esc(lk.title.toLowerCase())} was <b>${l.value}${lk.unit ? ` ${lk.unit}` : ''}</b>.${l.top.length ? ` Closest: ${l.top.map((p) => `${esc(p.name)} (${off(p.error)})`).join(', ')}.` : ''}</p>` : ''}`;
  const j = $('[data-join]', el); if (j) j.onclick = () => joinFirst(); const s = $('[data-boast]', el); if (s) s.onclick = () => share(k, m);
}
async function share(k, m) {
  const text = boast(k, m), url = `${location.origin}${location.pathname}?from=mystery#/challenges`;
  if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text, url }); } catch { /* changed their mind */ } return; }
  copy(`${text} ${url}`, 'Copied. Paste it wherever you like.');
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
  const w = screen.world, box = $('#challenge'), by = dared(q); let hints = 0, t = 0, held = 0, seen = {}, wires = '', over = false, going = false, last = performance.now();
  const load = () => { w.load(cleanBench(f.bench)); seen = {}; held = 0; };
  screen.challenge(f.title, () => load());
  // the clock waits for Start, or for the first touch of the bench
  const view = screen.lab.renderer.domElement.parentElement, tap = matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click', begin = () => { if (going || over) return; going = true; last = performance.now(); draw(); screen.layout(); };
  const wired = f.topic === 'Electricity' ? `<p class="ch-tip"><b>Moving a lead</b>${tap} a lead, then choose “Take it off”. To add one, ${tap.toLowerCase()} one terminal, then another.</p>` : '';
  const draw = () => {
    box.className = 'challenge';
    if (!going) {
      box.innerHTML = `<div class="ch-top"><div><h2 tabindex="-1">${esc(f.title)}</h2><p>${esc(f.about)}</p></div></div>${by ? `<p class="ch-dare">${esc(by.name)} fixed this in <b>${secs(by.ms)}</b>.</p>` : ''}${wired}
        <div class="row"><button type="button" class="btn cta" data-start>Start the clock</button><a class="btn quiet sm" href="#/challenges">Leave</a></div>`;
      $('[data-start]', box).onclick = () => { begin(); $('[data-hint]', box)?.focus(); }; return;
    }
    box.innerHTML = `<div class="ch-top"><div><h2>${esc(f.title)}</h2><p>${esc(f.about)}</p></div><b class="clock">${secs(t)}</b></div>
      ${by ? `<p class="ch-dare">${esc(by.name)} fixed this in <b>${secs(by.ms)}</b>.</p>` : ''}${wired}${f.hints.slice(0, hints).map((h) => `<p class="ch-hint">${esc(h)}</p>`).join('')}
      <div class="row">${hints < f.hints.length ? `<button type="button" class="btn sm" data-hint>${hints ? 'Another hint' : 'Hint'}</button>` : ''}<button type="button" class="btn sm" data-again>Start again</button><a class="btn quiet sm" href="#/challenges">Leave</a></div>`;
    const h = $('[data-hint]', box); if (h) h.onclick = () => { hints += 1; draw(); $('[data-hint], [data-again]', box)?.focus(); };
    $('[data-again]', box).onclick = () => { screen.interact.select(null); screen.interact.cancelWiring(); load(); t = 0; going = false; draw(); screen.layout(); $('[data-start]', box).focus({ preventScroll: true }); toast(hints ? 'Back to how you found it. The hints you’ve seen still count.' : 'Back to how you found it, with the clock at zero.'); };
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
    $('h2', box).focus({ preventScroll: true }); screen.layout();
  };
  const tick = setInterval(() => {
    const now = performance.now(), dt = now - last; last = now; if (over || !going || document.hidden) return; t += Math.min(dt, 1000);
    const c = $('.clock', box); if (c) c.textContent = secs(t);
    const key = w.leads.map((l) => `${l.a.uid}${l.a.id}${l.b.uid}${l.b.id}`).join(); if (key !== wires) { wires = key; seen = {}; held = 0; }
    let ok = false; try { ok = !screen.interact.drag && f.done(w, Object.fromEntries(f.names.map((n, i) => [n, w.get(i + 1)])), seen); } catch { /* something it needs is in the cupboard */ }
    held = ok ? held + 1 : 0; if (held >= (f.keeps || 4)) won(); // keeps: how many looks in a row it has to be right for
  }, 150);
  view.addEventListener('pointerdown', begin, true);
  stop = () => { clearInterval(tick); view.removeEventListener('pointerdown', begin, true); box.hidden = true; box.innerHTML = ''; };
  box.hidden = false; draw(); screen.layout(false); screen.lab.focus(screen.session.wholeView(), { duration: 0 });
}

/** Put this week's mystery on the bench. False if it can't be fetched. */
export async function playMystery(screen, live) {
  const b = await mystery(); if (!live()) return true; if (!b?.ok) return false;
  endFault(); tally({ see: 'mystery' });
  const w = screen.world, box = $('#challenge'), k = kindBy(b.kind), load = () => w.load(cleanBench(benchOf(k, b.value))); let hint = false, sure = false, typed = '';
  try { typed = sessionStorage.getItem('vpl-mystery') || ''; } catch { /* blocked */ }
  screen.challenge(k.title, load); screen.unseen(false); $('#lab').classList.add('no-unseen'); // it would give the game away
  const draw = (m = b.mine) => {
    box.className = 'challenge'; if (m) solved(b.week, m.pts);
    box.innerHTML = `<div class="ch-top"><div><h2 tabindex="-1">${esc(k.title)}</h2><p>${esc(k.about)}</p></div></div>${hint ? `<p class="ch-hint">${esc(k.hint)}</p>` : ''}
      ${m ? `<p class="my-done"><b>${m.error < 0.005 ? 'Exactly right' : `You were ${+m.error} % out`}</b><span>You said ${+m.answer}${k.unit ? ` ${k.unit}` : ''}. That’s ${m.pts} points. The real value comes out on Monday.</span></p><div class="row"><a class="btn cta" href="#/challenges">See who’s closest</a><button type="button" class="btn" data-boast>Share my result</button></div>`
    : `<form class="ch-answer"><label for="my-a">${esc(k.ask)}</label><div class="row"><input id="my-a" inputmode="decimal" autocomplete="off" maxlength="9" value="${esc(typed)}"><span class="unit">${k.unit}</span><button class="btn cta">${sure ? 'Yes, that’s my answer' : me() || !canJoin() ? 'Send my answer' : 'Sign in to send it'}</button></div><p class="ch-say" role="alert">${sure ? 'You only get one go. Are you sure?' : ''}</p></form>
      <div class="row">${hint ? '' : '<button type="button" class="btn sm" data-hint>Hint</button>'}<button type="button" class="btn sm" data-again>Start again</button><a class="btn quiet sm" href="#/challenges">Leave</a></div>`}`;
    const on = (s, f) => { const e = $(s, box); if (e) e.onclick = f; }, input = $('#my-a', box);
    on('[data-hint]', () => { hint = true; draw(); }); on('[data-again]', () => { screen.interact.select(null); screen.interact.cancelWiring(); load(); toast('Everything is back on the bench.'); }); on('[data-boast]', () => share(k, m));
    if (!input) return; input.oninput = () => { typed = input.value; try { sessionStorage.setItem('vpl-mystery', typed); } catch { /* blocked */ } if (sure) { sure = false; $('.btn.cta', box).textContent = 'Send my answer'; $('.ch-say', box).textContent = ''; } };
    $('form', box).onsubmit = async (e) => {
      e.preventDefault(); const t = input.value.trim().replace(',', '.'), say = (x) => { $('.ch-say', box).textContent = x; };
      if (!/^(\d+\.?\d*|\.\d+)$/.test(t) || !+t) { say(k.unit ? `Type a number, in ${k.unit}.` : 'Type a number.'); input.focus(); return; }
      if (!me()) { if (canJoin()) joinFirst(); else say('You need to be signed in to send an answer.'); return; }
      if (!sure) { sure = true; draw(); $('.btn.cta', box).focus(); return; }
      $('.btn.cta', box).disabled = true; const r = await mystery({ do: 'enter', week: b.week, answer: parseFloat(t) }); if (!live()) return;
      if (r?.ok && r.mine) { try { sessionStorage.removeItem('vpl-mystery'); } catch { /* blocked */ } draw(r.mine); $('h2', box).focus(); } else { sure = false; draw(); say(r?.why === 'over' ? 'That week has just finished. Go back to see the new mystery.' : 'That didn’t go through. Please try again.'); }
    };
  };
  stop = () => { box.hidden = true; box.innerHTML = ''; }; box.hidden = false; draw(); screen.layout(false); screen.lab.focus(screen.session.wholeView(), { duration: 0 }); return true;
}
