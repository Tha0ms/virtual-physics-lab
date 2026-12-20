// The owner's page: how many people visit, where they come from, what they use, and feedback.
// The server only answers the owner's own Google account. See functions/admin.js.
import { $, $$, esc, toast, ONLINE } from './ui.js';
import { state, signIn, googleButton } from './online.js';
import { cell, download } from './progress.js';

const ask = (b) => fetch('/admin', { method: 'POST', body: JSON.stringify(b), referrerPolicy: 'same-origin' });
const num = (n) => (+n || 0).toLocaleString('en-GB'), date = (d, o = { day: 'numeric', month: 'short' }) => new Date(d * 864e5).toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' }), when = (ms) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const SITES = { direct: 'Typed in, or unknown', tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', google: 'Google search', bing: 'Bing search', snapchat: 'Snapchat', reddit: 'Reddit', x: 'X (Twitter)', facebook: 'Facebook', discord: 'Discord', whatsapp: 'WhatsApp', website: 'Another website', other: 'Everything else' };
const SITE = 'https://ohmworklab.pages.dev/';
let days = 30;

export async function adminPage(page, _q, live) {
  const s = state.owner; state.owner = null;
  const door = (say = '') => {
    page.innerHTML = `<section class="door"><div class="door-card"><img class="door-logo" src="img/icon.svg" alt="" width="56" height="56"><h1>Owner sign-in</h1><p class="lead">This page is only for the person who runs Ohmwork Lab.</p>${say ? `<p class="door-say" role="alert">${esc(say)}</p>` : ''}${ONLINE && state.google ? googleButton : '<p>It only works on the real site.</p>'}<p class="fine">Google will share your email address, to check it’s you. <a href="#/">Back to the lab</a></p></div></section>`;
    const b = $('[data-google]', page); if (b) b.onclick = () => signIn(true);
  };
  if (s?.say) { door(s.say); return 'Owner'; }
  if (s?.token) {
    page.innerHTML = '<section class="door"><div class="door-card"><h1>Checking it’s you…</h1></div></section>';
    const r = await ask({ do: 'signin', token: s.token, raw: s.raw }).catch(() => null); if (!live()) return '';
    if (!r?.ok) { door(r ? 'That account can’t open this page.' : 'That didn’t go through. Check your connection and try again.'); return 'Owner'; }
  }
  const show = async () => {
    const r = ONLINE ? await ask({ do: 'data', days }).catch(() => null) : null; if (!live()) return;
    if (!r?.ok) {
      door(r && r.status !== 401 ? 'Something went wrong. Please try again.' : '');
      if (ONLINE && !state.google) addEventListener('status', () => { if (live() && $('.door', page)) door(); }, { once: true });
      return;
    }
    draw(page, await r.json(), show, door);
  };
  await show();
  return 'Admin';
}

/** One column a day. Hover or tap a day, or use the arrow keys, to read it. The numbers are also in a table underneath. */
function daily(id, title, unit, d, by) {
  const list = Array.from({ length: d.days }, (_, i) => [d.first + i, by.get(d.first + i) || 0]), top = Math.max(1, ...list.map((x) => x[1])), total = list.reduce((t, x) => t + x[1], 0);
  return `<section class="chart" id="${id}"><h2>${title}</h2><p class="read" aria-live="polite" data-rest="${num(total)} in ${d.days} days">${num(total)} in ${d.days} days</p>
    <div class="day-cols" tabindex="0" role="img" aria-label="${title}: ${num(total)} in ${d.days} days. The busiest day had ${num(top)}."><span class="top">${total ? num(top) : ''}</span>${list.map(([x, n]) => `<i data-read="${date(x, { weekday: 'short', day: 'numeric', month: 'short' })}: ${num(n)} ${n === 1 ? unit : `${unit}s`}"><b style="height:${((n / top) * 100).toFixed(1)}%"></b></i>`).join('')}</div>
    <div class="day-ends"><span>${date(d.first)}</span><span>Today</span></div>
    <details><summary>See as a table</summary><div class="table-wrap"><table class="data list"><thead><tr><th>Day</th><th>${unit[0].toUpperCase()}${unit.slice(1)}s</th></tr></thead><tbody>${list.slice().reverse().map(([x, n]) => `<tr><td>${date(x)}</td><td>${num(n)}</td></tr>`).join('')}</tbody></table></div></details></section>`;
}
/** 0.09%, 3.4% or 27%: enough figures to mean something. */
const pc = (n, of) => { if (!of) return '–'; const v = (n / of) * 100; return `${v === 0 ? 0 : v < 1 ? v.toFixed(2) : v < 10 ? v.toFixed(1) : Math.round(v)}%`; };
const bar = (n, top) => `<i class="hbar" style="--w:${top ? ((n / top) * 100).toFixed(1) : 0}%"></i>`;
const none = (t) => `<p class="muted">${t}</p>`;

async function draw(page, d, again, door) {
  const by = (await import('./practicals/index.js')).byPracticalId, title = (id) => by[id]?.title || id;
  const sum = new Map(), visits = new Map(); for (const [day, what, n] of d.counts) { sum.set(what, (sum.get(what) || 0) + n); if (what === 'visit') visits.set(day, (visits.get(day) || 0) + n); }
  const start = (p) => [...sum].filter(([k]) => k.startsWith(p)).map(([k, n]) => [k.slice(p.length), n]).sort((a, b) => b[1] - a[1]), seen = sum.get('visit') || 0, joined = d.joins.reduce((t, x) => t + x[1], 0);
  const change = d.before ? Math.round(((seen - d.before) / d.before) * 100) : null, got = new Map(start('joined:')), from = new Map(start('from:')); for (const k of got.keys()) if (!from.has(k)) from.set(k, 0);
  const sources = [...from].sort((a, b) => b[1] - a[1]), most = sources[0]?.[1], on = start('on:');
  const use = new Map(); const at = (id) => use.get(id) || use.set(id, { id, read: 0, watch: 0, do: 0, marked: 0, mean: null }).get(id); for (const [id, n] of start('watch:')) at(id).watch = n; for (const [id, n] of start('do:')) at(id).do = n; for (const [id, n] of start('read:')) at(id).read = n; for (const w of d.work) if (by[w.id]) Object.assign(at(w.id), { marked: w.marked, mean: w.mean });
  const used = [...use.values()].sort((a, b) => b.watch + b.do - a.watch - a.do || b.marked - a.marked), busiest = used[0] ? used[0].watch + used[0].do : 0;
  const tile = (n, t, x = '') => `<div><dt>${t}</dt><dd>${n}</dd>${x ? `<small>${x}</small>` : ''}</div>`;
  page.innerHTML = `<div class="wrap lib progress admin"><div class="row ranks-top"><h1>Admin</h1><div class="row"><div class="seg" role="group" aria-label="Show">${[7, 30, 90].map((n) => `<label><input type="radio" name="days" value="${n}" ${n === d.days ? 'checked' : ''}><span>${n} days</span></label>`).join('')}</div><button type="button" class="btn" data-out>Sign out</button></div></div>
    <dl class="tiles">${tile(num(seen), 'Visits', change === null ? `in ${d.days} days` : `${change > 0 ? 'Up' : change < 0 ? 'Down' : 'Same:'} ${Math.abs(change)}% on the ${d.days} days before`)}${tile(num(joined), 'New accounts', `${num(d.totals.joinedBefore)} in the ${d.days} days before`)}${tile(pc(joined, seen), 'Visits that led to an account')}${tile(num(d.totals.users), 'Accounts altogether', `${num(d.totals.week)} used in the last week`)}${tile(num(d.here), 'Here now')}</dl>
    <div class="two">${daily('c-visits', 'Visits', 'visit', d, visits)}${daily('c-joins', 'New accounts', 'account', d, new Map(d.joins))}</div>
    ${d.skipped ? '<p class="muted">Your own visits aren’t counted, from this connection or while you’re signed in here. On another network, such as mobile data, open this page once to leave that out too.</p>' : ''}
    <section><h2>Where people come from</h2>${sources.length ? `<div class="table-wrap"><table class="data list"><thead><tr><th>Source</th><th>Visits</th><th class="wide-only"><span class="sr">Share</span></th><th>Accounts</th><th>Joined</th></tr></thead><tbody>${sources.slice(0, 30).map(([k, n]) => `<tr><td>${esc(SITES[k] || k)}</td><td>${num(n)}</td><td class="wide-only">${bar(n, most)}</td><td>${num(got.get(k))}</td><td>${pc(got.get(k) || 0, n)}</td></tr>`).join('')}</tbody></table></div>` : none('No visits counted yet.')}
      <form class="maker"><h3>Make a link for a post</h3><p>Use a different link for each post, and its name shows up in the table above.</p><div class="row"><label class="sr" for="tag">Name for this post</label><input id="tag" maxlength="30" autocomplete="off" spellcheck="false" placeholder="tiktok-pendulum"><button class="btn primary">Copy the link</button></div><output></output></form></section>
    <section><h2>What they use</h2>${used.length ? `<div class="table-wrap"><table class="data list"><thead><tr><th>Practical</th><th>Opened</th><th class="wide-only"><span class="sr">Share</span></th><th class="wide-only">To watch</th><th class="wide-only">To do</th><th class="wide-only">Page read</th><th>Marked</th><th>Average</th></tr></thead><tbody>${used.slice(0, 60).map((u) => `<tr><td>${esc(title(u.id))}</td><td>${num(u.watch + u.do)}</td><td class="wide-only">${bar(u.watch + u.do, busiest)}</td><td class="wide-only">${num(u.watch)}</td><td class="wide-only">${num(u.do)}</td><td class="wide-only">${num(u.read)}</td><td>${num(u.marked)}</td><td>${u.mean === null ? '–' : `${(+u.mean).toFixed(1)}/6`}</td></tr>`).join('')}</tbody></table></div><p class="muted">“Opened” covers the last ${d.days} days. “Marked” and “Average” cover all work saved to accounts.</p>` : none('No practicals opened yet.')}
      <dl class="tiles small">${tile(num(sum.get('see:sandbox')), 'Sandbox opened')}${tile(num(sum.get('see:race')), 'Scale races')}${tile(num(sum.get('see:revise')), 'Revision rounds')}${tile(num(sum.get('see:leaderboard')), 'Leaderboard views')}${tile(num(sum.get('see:account')), 'Sign-in page views')}${on.map(([k, n]) => tile(`${seen ? Math.round((n / seen) * 100) : 0}%`, `On a ${k}`)).join('')}</dl></section>
    <section id="to-check"><h2>Community labs to check</h2><p class="muted">Loading…</p></section>
    <section><h2>Feedback</h2>${d.notes.length ? `<ul class="inbox">${d.notes.map((n) => `<li><p><b>${esc({ bug: 'Broken', idea: 'Idea', confusing: 'Confusing', physics: 'Physics' }[n.kind] || n.kind)}</b> ${esc(n.place)} <span class="muted">${when(n.at)}</span></p><p>${esc(n.text)}</p>${n.about ? `<details><summary>Details</summary><pre>${esc(n.about)}</pre></details>` : ''}</li>`).join('')}</ul>` : none('Nothing in the inbox.')}</section>
    <section><div class="row ranks-top"><h2>Accounts</h2>${d.people.length ? '<button type="button" class="btn" data-sheet>Download as a spreadsheet</button>' : ''}</div>${d.people.length ? `<div class="table-wrap"><table class="data list"><thead><tr><th>Username</th><th>Joined</th><th class="wide-only">Last here</th><th>Points</th><th class="wide-only">Marked</th><th>Leaderboard</th></tr></thead><tbody>${d.people.map((p) => `<tr><td><b>${esc(p.name)}</b></td><td>${when(p.created)}</td><td class="wide-only">${when(p.seen)}</td><td>${num(p.points)}</td><td class="wide-only">${num(p.marked)}</td><td><button type="button" class="link" data-hide="${esc(p.name)}" data-to="${p.hidden ? '' : 1}">${p.hidden ? 'Hidden. Show' : 'Hide'}</button></td></tr>`).join('')}</tbody></table></div>${d.totals.users > d.people.length ? `<p class="muted">The newest ${d.people.length} of ${num(d.totals.users)}.</p>` : ''}` : none('No accounts yet.')}</section>
    <p class="muted">Days run from midnight to midnight UTC. A visit is each time the site is opened, so one person can count more than once, and your own visits count too. People whose browser asks not to be tracked aren’t counted.</p></div>`;

  const check = async () => {
    const box = $('#to-check', page), r = await fetch('/community', { method: 'POST', body: '{"do":"waiting"}', referrerPolicy: 'same-origin' }).catch(() => null), l = r?.ok ? (await r.json()).posts : null; if (!box) return;
    box.innerHTML = `<h2>Community labs to check</h2><p class="muted">Sharing is ${state.community ? 'on' : 'switched off, so students can’t see or share labs yet'}.</p>${!l ? none('Couldn’t load these.') : l.length ? `<ul class="inbox">${l.map((p) => `<li><p><b>${esc(p.title)}</b> by ${esc(p.by)} <span class="muted">${esc(p.topic)}, ${when(p.at)}${p.flags ? `. Reported: ${esc(p.flags)}` : ''}</span></p>${p.about ? `<p>${esc(p.about)}</p>` : ''}<div class="row"><a class="btn sm" href="#/sandbox?post=${esc(p.id)}">Look at it</a><button type="button" class="btn primary sm" data-ok="${esc(p.id)}">${p.status === 'live' ? 'Keep it' : 'Approve'}</button><button type="button" class="btn danger sm" data-no="${esc(p.id)}">Delete</button></div></li>`).join('')}</ul>` : none('Nothing waiting.')}`;
    for (const [k, what] of [['ok', 'approve'], ['no', 'reject']]) $$(`[data-${k}]`, box).forEach((b) => { b.onclick = async () => { if (k === 'no' && !b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete for good?'; return; } b.disabled = true; await fetch('/community', { method: 'POST', body: JSON.stringify({ do: what, id: b.dataset[k] }), referrerPolicy: 'same-origin' }).catch(() => null); check(); }; });
  };
  check();
  $$('input[name=days]', page).forEach((i) => { i.onchange = async () => { days = +i.value; await again(); $(`input[name=days][value="${days}"]`, page)?.focus(); }; });
  $('[data-out]', page).onclick = async () => { await ask({ do: 'signout' }).catch(() => null); door('You’re signed out.'); };
  $$('.day-cols', page).forEach((c) => {
    const read = c.parentElement.querySelector('.read'), all = $$('i', c); let k = -1;
    const pick = (i) => { all[k]?.classList.remove('on'); k = i; all[k]?.classList.add('on'); read.textContent = all[k]?.dataset.read || read.dataset.rest; };
    c.onpointermove = c.onpointerdown = (e) => { const i = all.indexOf(e.target.closest('i')); if (i >= 0 && i !== k) pick(i); };
    c.onpointerleave = c.onblur = () => pick(-1);
    c.onkeydown = (e) => { const m = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!m) return; e.preventDefault(); pick(k < 0 ? all.length - 1 : Math.min(all.length - 1, Math.max(0, k + m))); };
  });
  $('.maker', page).onsubmit = async (e) => {
    e.preventDefault(); const tag = $('#tag', page).value.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30); if (!tag) { $('#tag', page).focus(); return; }
    const link = `${SITE}?from=${tag}`; $('.maker output', page).textContent = link; try { await navigator.clipboard.writeText(link); toast('Link copied.'); } catch { toast('Copy the link below.'); }
  };
  $$('[data-hide]', page).forEach((b) => { b.onclick = async () => { b.disabled = true; const r = await ask({ do: 'hide', name: b.dataset.hide, hidden: !!b.dataset.to }).catch(() => null); if (r?.ok) again(); else { b.disabled = false; toast('That didn’t save.'); } }; });
  const sheet = $('[data-sheet]', page); if (sheet) sheet.onclick = () => download('ohmwork-accounts.csv', `\ufeff${[['Username', 'Joined', 'Last here', 'Points', 'Marked'], ...d.people.map((p) => [p.name, when(p.created), when(p.seen), p.points, p.marked])].map((r) => r.map(cell).join()).join('\r\n')}`, 'text/csv');
}
