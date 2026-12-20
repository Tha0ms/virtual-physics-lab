// Labs that students build themselves: saving them, opening them again, and sharing them on the community page.
import { $, $$, esc, store, parse, toast, ONLINE } from './ui.js';
import { TOPICS } from './practicals/specs.js';
import { cleanBench, kindsIn } from './bench.js';
import { state, me, canJoin, joinFirst } from './online.js';
import { READY } from './ready.js';

const KEY = 'vpl-labs', MOST = 20, SIZE = 190000;
const id = () => [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, '0')).join('');
export const labs = () => { const l = parse(store.get(KEY)); return Array.isArray(l) ? l.filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && Array.isArray(x.bench?.items)).slice(0, MOST) : []; };
const keep = (l) => { const s = JSON.stringify(l); if (s.length > SIZE) return false; store.set(KEY, s); return store.get(KEY) === s; };
export const labById = (x) => labs().find((l) => l.id === x);
const ask = (b) => fetch('/community', { method: 'POST', body: JSON.stringify(b), referrerPolicy: 'same-origin' });
const when = (t) => new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
/** A picture made from what is in the lab. Nobody's own pictures are ever shown. */
const kit = (kinds) => `<span class="lab-pic n${Math.min(4, kinds.length)}">${kinds.slice(0, 4).map((k) => `<img src="img/a/${esc(k)}.webp" alt="" loading="lazy">`).join('')}</span>`;

// ------------------------------------------------------------ labs inside links
// The whole lab goes in the part of the address after the #, which browsers never send to a server. It holds no names or words of theirs.
const through = async (bytes, how, most = Infinity) => {
  const out = [], r = new Blob([bytes]).stream().pipeThrough(how).getReader(); let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > most) { r.cancel(); throw new Error('too big'); } out.push(value); }
  return new Uint8Array(await new Blob(out).arrayBuffer());
};
export async function packLab(bench) {
  let b = new TextEncoder().encode(JSON.stringify(cleanBench(bench))), how = 'p';
  if (window.CompressionStream) { b = await through(b, new CompressionStream('deflate-raw')); how = 'z'; }
  let s = ''; b.forEach((x) => { s += String.fromCharCode(x); });
  return how + btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
export async function unpackLab(t) {
  try {
    if (typeof t !== 'string' || t.length > 60000 || !/^[pz][\w-]+$/.test(t)) return null;
    let b = Uint8Array.from(atob(t.slice(1).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
    if (t[0] === 'z') b = await through(b, new DecompressionStream('deflate-raw'), SIZE);
    return cleanBench(JSON.parse(new TextDecoder().decode(b)));
  } catch { return null; }
}
async function copyLink(bench) {
  const url = `${location.origin}${location.pathname}#/sandbox?bench=${await packLab(bench)}`;
  try { await navigator.clipboard.writeText(url); toast('Link copied. Anyone who opens it gets their own copy of this lab.'); } catch {
    sheet(`<h2 id="sh-t">Link to this lab</h2><div class="field"><label for="sh-url">Copy this and send it to a friend</label><input id="sh-url" readonly value="${esc(url)}"></div>`); $('#sh-url').select();
  }
}

// ------------------------------------------------------------- a small dialog
let back = null;
export function closeSheet() { const b = $('#sheet'); if (b.hidden) return false; b.hidden = true; b.innerHTML = ''; back?.isConnected && back.focus?.(); return true; }
function sheet(html, submit) {
  const b = $('#sheet'); back = document.activeElement; b.hidden = false;
  b.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="sh-t"><button type="button" class="close" data-shut aria-label="Close">&times;</button>${html}</div>`;
  b.onclick = (e) => { if (e.target === b || e.target.closest('[data-shut]')) closeSheet(); };
  const f = $('form', b); if (f) f.onsubmit = (e) => { e.preventDefault(); submit(f, e.submitter); };
  $('input, textarea, button:not(.close)', b)?.focus(); return b;
}
const field = (n, label, v, max, tip = '') => `<div class="field"><label for="sh-${n}">${label}</label><input id="sh-${n}" name="${n}" maxlength="${max}" required autocomplete="off" value="${esc(v)}">${tip ? `<small>${tip}</small>` : ''}</div>`;

/** Save what is on the sandbox bench. screen: the lab screen. */
export function saveLab(screen) {
  if (!screen.world.items.size) { toast('Put something on the bench first.'); return; }
  const bench = screen.world.serialize(), now = labById(screen.openLab);
  sheet(`<h2 id="sh-t">Save this lab</h2><form>${field('name', 'Name', now?.name || '', 60)}<p class="door-say" role="alert"></p><div class="row">${now ? '<button class="btn primary" value="over">Save changes</button><button class="btn" value="new">Save as a new lab</button>' : '<button class="btn primary" value="new">Save</button>'}<button type="button" class="btn quiet" data-link>Copy a link instead</button></div><p class="muted">${me() ? `It’s saved to your account, so you can open it anywhere.` : 'It’s saved in this browser.'} Find it under <a href="#/labs">My labs</a>.</p></form>`, (f, by) => {
    const name = f.name.value.trim(), all = labs(), over = by?.value === 'over', say = (t) => { $('.door-say', f).textContent = t; }; if (!name) return;
    if (!over && all.length >= MOST) { say(`You can keep ${MOST} labs. Delete one you don’t need first.`); return; }
    const item = { id: over ? now.id : id(), name, at: Date.now(), bench };
    if (!keep([item, ...all.filter((x) => x.id !== item.id)])) { say('There isn’t room for that. Delete a lab you don’t need, or take some things off the bench.'); return; }
    screen.openLab = item.id; screen.labName(name); closeSheet(); toast('Saved.', { action: { label: 'My labs', run: () => { location.hash = '#/labs'; } } });
  });
  $('[data-link]', $('#sheet')).onclick = () => { closeSheet(); copyLink(bench); };
}

const WHY = { title: 'Give it a title of at least 3 letters.', bench: 'That lab can’t be shared. It needs between 2 and 60 things on the bench.', rude: 'Please take out the rude words.', contact: 'Please take out links, social media names and contact details.', busy: 'You can share 3 labs a day. Try again tomorrow.', full: 'You’ve shared 20 labs, which is the most you can. Remove one first.' };
function shareLab(lab, done) {
  sheet(`<h2 id="sh-t">Share with the community</h2><form>${field('title', 'Title', lab.name, 60)}<div class="field"><label for="sh-about">What does it show?</label><textarea id="sh-about" name="about" rows="3" maxlength="240" placeholder="For example: a light gate timing a trolley down a steep ramp."></textarea></div>
    <div class="field"><label for="sh-topic">Topic</label><select id="sh-topic" name="topic">${TOPICS.map((t) => `<option>${esc(t)}</option>`).join('')}<option>Other</option></select></div><p class="door-say" role="alert"></p>
    <button class="btn primary">Send it to be checked</button><p class="muted">We check every lab before it appears. Everyone will be able to see it, with your username (${esc(me())}). Leave out real names, schools and contact details.</p></form>`, async (f) => {
    const b = $('.primary', f), say = $('.door-say', f); b.disabled = true; say.textContent = '';
    const r = await ask({ do: 'share', title: f.title.value, about: f.about.value, topic: f.topic.value, bench: lab.bench }).catch(() => null), x = await r?.json().catch(() => ({})); if (b.isConnected) b.disabled = false;
    if (r?.ok) { closeSheet(); toast('Sent. It’ll appear once it’s been checked.'); done?.(); } else say.textContent = r?.status === 401 ? 'You’ve been signed out. Sign in and try again.' : WHY[x?.why] || 'That didn’t go through. Please try again.';
  });
}

// --------------------------------------------------------------------- my labs
export async function labsPage(page, _q, live) {
  const draw = () => {
    const all = labs();
    page.innerHTML = `<div class="labs"><header class="band"><div class="wrap has-toy"><div><h1>My labs</h1><p class="lead">Build anything in the sandbox, then save it here.</p><div class="row"><a class="btn cta" href="#/sandbox">Open the sandbox</a><a class="btn ghost" href="#/community">See the community</a></div></div><div class="toy" data-toy="charges"></div></div></header>
      <div class="wrap progress"><section>${all.length ? `<ul class="lab-grid">${all.map((l) => `<li><a href="#/sandbox?lab=${esc(l.id)}">${kit(kindsIn(l.bench))}<b>${esc(l.name)}</b></a><p class="muted">${l.bench.items.length} thing${l.bench.items.length === 1 ? '' : 's'}, saved ${when(l.at)}</p><div class="row">${state.community ? `<button type="button" class="btn sm" data-share="${esc(l.id)}">Share</button>` : ''}<button type="button" class="btn sm" data-link="${esc(l.id)}">Copy link</button><button type="button" class="btn quiet sm" data-name="${esc(l.id)}">Rename</button><button type="button" class="btn quiet sm" data-drop="${esc(l.id)}">Delete</button></div></li>`).join('')}</ul><p class="muted">${all.length} of ${MOST} saved. ${me() ? 'They’re in your account too.' : canJoin() ? '<a href="#/account">Sign in</a> to open them on other devices.' : ''}</p>` : '<p>Nothing saved yet. In the sandbox, set something up and press <b>Save</b>.</p>'}</section></div></div>`;
    $$('[data-share]', page).forEach((b) => { b.onclick = () => { if (me()) shareLab(labById(b.dataset.share), () => {}); else joinFirst(); }; });
    $$('[data-link]', page).forEach((b) => { b.onclick = () => copyLink(labById(b.dataset.link).bench); });
    $$('[data-name]', page).forEach((b) => { b.onclick = () => { const l = labById(b.dataset.name); sheet(`<h2 id="sh-t">Rename this lab</h2><form>${field('name', 'Name', l.name, 60)}<button class="btn primary">Save</button></form>`, (f) => { const n = f.name.value.trim(); if (!n) return; keep(labs().map((x) => (x.id === l.id ? { ...x, name: n } : x))); closeSheet(); draw(); }); }; });
    $$('[data-drop]', page).forEach((b) => { b.onclick = () => { const was = labs(); keep(was.filter((x) => x.id !== b.dataset.drop)); draw(); toast('Lab deleted.', { action: { label: 'Undo', run: () => { keep(was); if (live()) draw(); } } }); }; });
  };
  draw(); let was = `${me()}${state.community}`;
  const status = () => { if (!live()) { removeEventListener('status', status); return; } const n = `${me()}${state.community}`; if (n !== was) { was = n; draw(); } }; addEventListener('status', status);
  return 'My labs';
}

// ------------------------------------------------------------------- community
export async function communityPage(page, _q, live) {
  let sort = 'new', topic = '', open = true, posts = [], liked = new Set(), mine = [], more = false;
  const load = async (add) => { const r = ONLINE ? await ask({ do: 'list', sort, topic, skip: add ? posts.length : 0 }).catch(() => null) : null; if (!live()) return false; if (!r?.ok) { open = ONLINE && r?.status !== 404; posts = null; return true; } open = true; const b = await r.json(); posts = add ? [...posts, ...b.posts] : b.posts; more = b.more; liked = new Set(b.liked); if (!add) mine = b.mine; return true; };
  const card = (p) => `<li><a href="#/sandbox?post=${esc(p.id)}">${kit(p.kinds.split(','))}<b>${esc(p.title)}</b></a>${p.about ? `<p>${esc(p.about)}</p>` : ''}<p class="muted">By ${esc(p.by)}, ${when(p.at)}. Opened ${+p.opens} time${p.opens === 1 ? '' : 's'}.</p>
    <div class="row">${p.by === me() ? `<span class="liked">★ ${+p.likes}</span><button type="button" class="btn quiet sm" data-remove="${esc(p.id)}">Remove</button>` : `<button type="button" class="btn sm like" data-like="${esc(p.id)}" aria-pressed="${liked.has(p.id)}" aria-label="Like ${esc(p.title)}">★ <span>${+p.likes}</span></button><button type="button" class="btn quiet sm" data-flag="${esc(p.id)}">Report</button>`}</div></li>`;
  const made = (r) => `<li><a href="#/sandbox?ready=${r.id}"><span class="lab-pic n1"><img src="img/labs/${r.id}.webp" alt="" width="640" height="400" loading="lazy" decoding="async"></span><b>${esc(r.title)}</b></a><p>${esc(r.about)}</p></li>`;
  const draw = () => {
    const wait = mine.filter((p) => p.status !== 'live');
    page.innerHTML = `<div class="labs"><header class="band"><div class="wrap"><h1>Community</h1><p class="lead">Walk into somebody else’s lab, try it, then change it however you like.</p>
      ${!open ? '<div class="row"><a class="btn cta" href="#/sandbox">Build your own</a><a class="btn ghost" href="#/labs">My labs</a></div>' : `<form class="row"><fieldset class="seg"><legend class="sr">Order</legend>${[['new', 'Newest'], ['top', 'Most liked']].map(([k, t]) => `<label><input type="radio" name="sort" value="${k}" ${k === sort ? 'checked' : ''}><span>${t}</span></label>`).join('')}</fieldset><label class="sr" for="cm-topic">Topic</label><select id="cm-topic" name="topic"><option value="">Every topic</option>${TOPICS.map((t) => `<option ${t === topic ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select><a class="btn cta" href="#/labs">Share one of mine</a></form>`}</div></header>
      <div class="wrap progress">${wait.length ? `<p class="notice">${wait.length} of your labs ${wait.length === 1 ? 'is' : 'are'} waiting to be checked: ${wait.map((p) => esc(p.title)).join(', ')}.</p>` : ''}${open ? `<section><h2>Built by students</h2>${!posts ? '<p>The community can’t be reached right now. Please try again later.</p>' : posts.length ? `<ul class="lab-grid">${posts.map(card).join('')}</ul>${more ? '<button type="button" class="btn" data-more>Show more</button>' : ''}` : `<p>${topic ? 'Nobody has shared a lab on this topic yet.' : 'Nobody has shared a lab yet. Yours could be the first.'}</p>`}</section>` : ''}
      <section><h2>Built by Ohmwork Lab</h2><ul class="lab-grid ready">${READY.map(made).join('')}</ul></section>
      ${!open ? '<section><h2>Share yours</h2><p>Build something in the sandbox and press <b>Save</b>. You can then copy a link and send it to a friend, and it opens on their bench. Showing your labs to everyone on this page isn’t open yet.</p></section>' : '<section><h2>House rules</h2><ul class="plain"><li>Share labs you made yourself.</li><li>Be kind, and keep it about physics.</li><li>Never include real names, schools, links or contact details.</li><li>See something wrong? Press Report, and we’ll check it.</li></ul></section>'}</div></div>`; if (!open) return;
    $('form', page).onchange = async (e) => { if (e.target.name === 'sort') sort = e.target.value; else topic = e.target.value; const n = e.target.name; if (await load()) { draw(); $(n === 'sort' ? `input[value=${sort}]` : '#cm-topic', page).focus(); } };
    $('form', page).onsubmit = (e) => e.preventDefault();
    const m = $('[data-more]', page); if (m) m.onclick = async () => { m.disabled = true; if (await load(true)) draw(); };
    $$('[data-like]', page).forEach((b) => { b.onclick = async () => { if (!me()) { joinFirst(); return; } const on = b.getAttribute('aria-pressed') !== 'true'; b.disabled = true; const r = await ask({ do: 'like', id: b.dataset.like, on }).catch(() => null); b.disabled = false; if (!r?.ok) { toast('That didn’t save. Please try again.'); return; } b.setAttribute('aria-pressed', on); $('span', b).textContent = +$('span', b).textContent + (on ? 1 : -1); }; });
    $$('[data-remove]', page).forEach((b) => { b.onclick = async () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Remove it for everyone?'; return; } const r = await ask({ do: 'remove', id: b.dataset.remove }).catch(() => null); if (r?.ok && await load()) draw(); else toast('That didn’t work. Please try again.'); }; });
    $$('[data-flag]', page).forEach((b) => { b.onclick = () => { if (!me()) { joinFirst(); return; } sheet(`<h2 id="sh-t">Report this lab</h2><form><fieldset class="kinds"><legend class="sr">What’s wrong with it?</legend>${[['rude', 'Rude or unkind'], ['personal', 'Personal details'], ['unsafe', 'Unsafe'], ['other', 'Something else']].map(([k, t], i) => `<label><input type="radio" name="why" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</fieldset><button class="btn primary">Send report</button></form>`, async (f) => { const r = await ask({ do: 'report', id: b.dataset.flag, why: f.why.value }).catch(() => null); closeSheet(); toast(r?.ok ? 'Thank you. We’ll check it.' : 'That didn’t go through. Please try again.'); }); }; });
  };
  page.innerHTML = '<div class="labs"><header class="band"><div class="wrap"><h1>Community</h1><p class="lead">Loading…</p></div></header></div>';
  if (await load()) draw();
  return 'Community';
}

/** What the sandbox should open, from its address: one of your own labs, or one somebody shared. */
export async function fetchLab(q) {
  if (q.lab) { const l = labById(q.lab); return l ? { name: l.name, id: l.id, bench: l.bench } : { gone: true }; }
  if (q.ready) { const r = READY.find((x) => x.id === q.ready); return r ? { name: r.title, by: 'Ohmwork Lab', bench: cleanBench(r.bench) } : { gone: true }; }
  if (q.bench) { const b = await unpackLab(q.bench); return b ? { name: 'A lab from a link', bench: b } : { gone: true, why: 'That link is broken. Ask for it again, and copy all of it.' }; }
  if (!/^[0-9a-f]{16}$/.test(q.post || '') || !ONLINE) return { gone: true };
  const r = await ask({ do: 'open', id: q.post }).catch(() => null), b = r?.ok ? await r.json() : null, bench = b && cleanBench(b.bench);
  return bench ? { name: b.title, by: b.by, bench } : { gone: true };
}
