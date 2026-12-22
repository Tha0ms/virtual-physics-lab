// The parts that need the server: how many people are here, and saving work to an account.
// Everything still works without it. Signing in is optional, and work is always kept in this browser too.
import { $, esc, store, parse, ONLINE } from './ui.js';
import { quicker, better, higher } from './stats.js';

const GOOGLE = 'https://accounts.google.com/o/oauth2/v2/auth';
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const random = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const send = (path, data, extra) => fetch(path, { method: 'POST', body: JSON.stringify(data), referrerPolicy: 'same-origin', ...extra });
export const state = { here: 0, google: null, email: false, community: false, trouble: '', step: null, asked: false, owner: null };
const tell = () => dispatchEvent(new Event('status'));

// -------------------------------------------------------------- who is here
const page = random(8); // forgotten when the page closes
let beating = 0;
async function beat() {
  clearTimeout(beating);
  if (document.hidden) return;
  beating = setTimeout(beat, 120000);
  try { const r = await send('/live', { id: page }); if (!r.ok) return; const b = await r.json(); state.here = b.here; state.google = b.google; state.email = b.email; state.community = b.community; } catch { /* offline */ } finally { if (!state.asked || state.here) { state.asked = true; tell(); } }
}
const leave = () => { clearTimeout(beating); try { navigator.sendBeacon('/live', JSON.stringify({ id: page, bye: true })); } catch { /* it will time out */ } };

// ---------------------------------------------------------- anonymous totals
// These add one to a daily total, such as "visits from TikTok". No id is sent and nothing is stored on the device for it.
// Anyone whose browser asks not to be tracked is left out.
const quiet = !ONLINE || navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
const tidy = (t) => String(t).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 30);
const KNOWN = [[/tiktok/, 'tiktok'], [/instagram/, 'instagram'], [/youtu/, 'youtube'], [/(^|\.)google\./, 'google'], [/(^|\.)bing\./, 'bing'], [/snapchat/, 'snapchat'], [/reddit/, 'reddit'], [/^(t\.co|x\.com|.*twitter\.com)$/, 'x'], [/facebook|fb\.com/, 'facebook'], [/discord/, 'discord'], [/whatsapp|wa\.me/, 'whatsapp']];
let from = 'direct';
export const tally = (what) => { if (!quiet) send('/count', what, { keepalive: true }).catch(() => {}); };
/** Someone has come to the site, or only moved between its own pages. */
export function arrived() {
  const q = new URLSearchParams(location.search), tag = tidy(q.get('from') || q.get('utm_source') || '');
  let host = ''; try { host = new URL(document.referrer).hostname; } catch { /* none */ }
  if (host === location.hostname) return;
  from = tag || (host && host !== location.hostname ? KNOWN.find(([r]) => r.test(host))?.[1] || 'website' : 'direct');
  if (q.has('from')) { q.delete('from'); history.replaceState(history.state, '', `${location.pathname}${q.size ? `?${q}` : ''}${location.hash}`); } // so a shared link doesn't carry it on
  tally({ visit: 1, from, on: /iPad|Tablet|Android(?!.*Mobile)/.test(navigator.userAgent) ? 'tablet' : /Mobi|iPhone/.test(navigator.userAgent) ? 'phone' : 'computer' });
}

// ------------------------------------------------------------------ saving
// Only these are saved online: never names, classes, a teacher's lists or feedback notes.
const KEY = /^vpl-(prac-[a-z0-9-]{1,40}|stats|rivals|cards|labs|board|level|lefty)$/;
const mineHere = () => { try { return Object.keys(localStorage).filter((k) => KEY.test(k)); } catch { return []; } };
const times = () => parse(store.get('vpl-times')) || {}, keepTimes = (t) => store.set('vpl-times', JSON.stringify(t));
/** Who the work in this browser belongs to. It stays set if their sign-in runs out, so nobody else's account can pick it up. */
const owner = () => parse(store.get('vpl-account'))?.name || null;
let signedIn = !!owner() && !parse(store.get('vpl-account')).out, skew = 0, timer = 0, pulled = 0;
export const me = () => (signedIn ? owner() : null);
const remember = (name, out = false) => { signedIn = !out; store.set('vpl-account', JSON.stringify({ name, out })); };
const expired = () => { remember(owner(), true); state.trouble = 'You’ve been signed out. Sign in again to carry on saving online.'; tell(); };

store.changed = (k) => {
  if (!owner() || !KEY.test(k)) return;
  const t = times(); t[k] = { at: Date.now() + skew, d: 1 }; keepTimes(t);
  if (signedIn && !timer) timer = setTimeout(push, 45000); // gathered up, to go easy on the free plan. Leaving the page sends it at once
};

/** Send whatever has changed. True if everything is safely saved. */
export async function push(closing = false) {
  clearTimeout(timer); timer = 0; if (!signedIn) return false;
  const t = times(), due = Object.keys(t).filter((k) => t[k].d && KEY.test(k)).map((k) => [k, store.get(k) ?? '', t[k].at]).filter((i) => i[1].length <= 2e5);
  let ok = true;
  while (due.length) {
    const some = []; let size = 0; while (due.length && some.length < 40 && (!some.length || size + due[0][1].length < 5e5)) { size += due[0][1].length; some.push(due.shift()); }
    try {
      const r = await send('/account', { do: 'save', items: some }, { keepalive: closing && size < 5e4 });
      if (r.status === 401) { expired(); return false; }
      if (!r.ok) throw new Error(r.status);
      const n = times(); some.forEach(([k, , at]) => { if (n[k]?.at === at) delete n[k].d; }); keepTimes(n);
    } catch { ok = false; break; }
  }
  const was = state.trouble; state.trouble = ok ? '' : 'Your latest work hasn’t been saved online yet. We’ll keep trying.';
  if (!ok) timer = setTimeout(push, 60000);
  if (was !== state.trouble) tell();
  return ok;
}

const stronger = (a, b) => !!a && (!b || a.mark > b.mark || (a.mark === b.mark && a.skills > b.skills));
/** Two copies of the same thing: the newer one, but never losing a better mark or a higher tally. */
function join(k, newer, older) {
  const a = parse(newer), b = parse(older); if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return newer;
  if (k === 'vpl-stats') {
    const top = (x) => Math.max(+a[x] || 0, +b[x] || 0), best = !a.best ? b.best : !b.best ? a.best : quicker(a.best, b.best) ? a.best : b.best, faults = { ...(b.faults || {}) };
    for (const [id, r] of Object.entries(a.faults || {})) if (Array.isArray(r) && better(r, Array.isArray(faults[id]) ? faults[id] : null)) faults[id] = r;
    const exams = { ...(b.exams || {}) }; for (const [id, x] of Object.entries(a.exams || {})) if (Array.isArray(x) && higher(x, Array.isArray(exams[id]) ? exams[id] : null)) exams[id] = x;
    return JSON.stringify({ ...a, reads: top('reads'), first: top('first'), races: top('races'), wins: top('wins'), best: best || null, faults, exams, mystery: { ...(b.mystery || {}), ...(a.mystery || {}) }, days: [...new Set([...(a.days || []), ...(b.days || [])])].sort((x, y) => x - y).slice(-400) });
  }
  if (k.startsWith('vpl-prac-') && stronger(b.report?.best, a.report?.best)) return JSON.stringify({ ...a, report: { ...(a.report || {}), best: b.report.best } });
  return newer;
}

/** Bring in work saved on other devices. True if anything here changed. */
export async function pull() {
  if (!signedIn) return false;
  let b; try { const r = await fetch('/account', { cache: 'no-store' }); if (r.status === 401) { expired(); return false; } if (!r.ok) return false; b = await r.json(); } catch { return false; }
  pulled = Date.now(); skew = b.now - pulled; remember(b.name);
  const t = times(), theirs = new Map(b.saves.filter(([k]) => KEY.test(k)).map(([k, v, at]) => [k, { v, at }])); let changed = false;
  for (const [k, { v, at }] of theirs) {
    const here = store.get(k) ?? '', mine = t[k] || { at: parse(here)?.at || 0, d: 1 };
    if (here === v) { t[k] = { at }; continue; }
    const newer = mine.d && mine.at > at, gone = t[k] && !here; // deleted here on purpose, or never here at all
    const out = newer ? (here ? join(k, here, v) : '') : !v ? '' : here && !gone ? join(k, v, here) : v;
    if (out !== here) { if (out) store.set(k, out, true); else store.remove(k, true); changed = true; }
    t[k] = out === v ? { at } : { at: newer ? mine.at : b.now, d: 1 };
  }
  for (const k of mineHere()) if (!theirs.has(k)) t[k] = { at: t[k]?.at || b.now, d: 1 };
  keepTimes(t); await push(); tell();
  return changed;
}

// -------------------------------------------------------------- signing in
/** owner: the admin page's sign-in, the only one that asks Google for an email address. */
export async function signIn(owner = false) {
  const raw = random(32), st = random(16);
  try { sessionStorage.setItem('vpl-signin', JSON.stringify({ raw, st, owner: owner === true })); } catch { state.step = { say: 'This browser is blocking storage, so you can’t sign in here.' }; tell(); return; }
  const nonce = hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(raw)));
  location.assign(`${GOOGLE}?${new URLSearchParams({ client_id: state.google, response_type: 'id_token', scope: owner === true ? 'openid email' : 'openid', redirect_uri: `${location.origin}/`, state: `${st}.${quiet ? 'direct' : from}`, nonce, prompt: 'select_account' })}`);
}
/** Google sends people back with the answer in the address. Take it out straight away, before anything else can see it. */
export function returning() {
  const q = new URLSearchParams(location.hash.slice(1)); if (!ONLINE || !q.has('state') || !(q.has('id_token') || q.has('error'))) return false;
  const [st, src] = q.get('state').split('.'); from = tidy(src || '') || 'direct';
  let was = null; try { was = parse(sessionStorage.getItem('vpl-signin')); sessionStorage.removeItem('vpl-signin'); } catch { /* blocked */ }
  history.replaceState(null, '', `${location.pathname}#/${was?.owner ? 'admin' : 'account'}`);
  if (was?.owner) { state.owner = was.st === st && q.has('id_token') ? { token: q.get('id_token'), raw: was.raw } : { say: 'Google couldn’t sign you in. Please try again.' }; return true; }
  if (q.has('error')) { state.step = { say: q.get('error') === 'access_denied' ? 'You cancelled signing in.' : 'Google couldn’t sign you in. Please try again.' }; return true; }
  if (!was || was.st !== st) { state.step = { say: 'That sign-in didn’t start in this tab, so it was ignored. Please try again.' }; return true; }
  state.step = { busy: true, token: q.get('id_token'), raw: was.raw }; finish();
  return true;
}
const WHY = { age: 'You need to be 13 or over to have an account.', shape: 'Use 3 to 20 letters, numbers or _, starting with a letter, and no long numbers.', choose: 'Please choose a different username.', taken: 'Someone already has that username.', busy: 'Lots of people are joining today. Please try again tomorrow.', exists: 'That email already has an account. Sign in instead.', wait: 'Too many tries. Wait 15 minutes, then try again.' };
export async function finish(name, old) {
  const { token, raw } = state.step; let r, b;
  try { r = await send('/account', { do: 'signin', token, raw, name, old, from }); b = await r.json(); } catch { state.step = { say: 'That didn’t go through. Check your connection and try again.' }; tell(); return; }
  if (b.fresh) state.step = { token, raw, choose: true };
  else if (b.why) state.step = { token, raw, choose: true, say: WHY[b.why] || WHY.choose, name };
  else if (!r.ok) state.step = { say: 'That sign-in has run out. Please try again.' };
  else { await arrive(b.name); return; }
  tell();
}
/** Go and sign in, then come back to where they were. */
export function joinFirst() { try { sessionStorage.setItem('vpl-next', location.hash); } catch { /* blocked */ } location.hash = '#/account'; }
/** The leaderboard: the top 50, or just the usernames given. Null if it can't be reached. */
export async function board(by, names) {
  if (!signedIn) return null;
  await push(); // so their own row is up to date
  try { const r = await send('/board', { by, ...(names ? { names } : {}) }); if (r.status === 401) { expired(); return null; } return r.ok ? await r.json() : null; } catch { return null; }
}
/** The weekly mystery: look at it, or enter an answer. Null if it can't be reached. */
export async function mystery(what = { do: 'look' }) { if (!ONLINE) return null; try { const r = await send('/mystery', what); if (r.status === 401) { expired(); return null; } return { ok: r.ok, ...(await r.json()) }; } catch { return null; } }
export const setHidden = (hidden) => send('/account', { do: 'hide', hidden }).then((r) => r.ok, () => false);

/** Signed in. Work already in this browser might be someone else's, so ask before mixing it in. */
export async function arrive(name) {
  if (owner() && owner() !== name) state.step = { ask: 'other', name, was: owner() };
  else if (!owner() && mineHere().some((k) => /prac-|stats/.test(k))) state.step = { ask: 'join', name };
  else { await settle(name); return; }
  tell();
}

/**
 * Scramble an email address and password here, so neither ever leaves this browser as it was typed.
 * The password takes 600,000 rounds, which makes guessing from a stolen copy very slow.
 */
async function scramble(email, password) {
  const e = email.trim().toLowerCase(), x = (t) => new TextEncoder().encode(t);
  const base = await crypto.subtle.importKey('raw', x(password.normalize('NFKC')), 'PBKDF2', false, ['deriveBits']);
  const [who, key] = await Promise.all([crypto.subtle.digest('SHA-256', x(`ohmwork-email:${e}`)), crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: x(`ohmwork:${e}`), iterations: 600000 }, base, 256)]);
  return { who: hex(who), key: hex(key) };
}
/** what: 'join', 'login' or 'reset'. Returns what went wrong, or nothing if it worked. */
export async function withEmail(what, f) {
  let r, b;
  try { r = await send('/account', { do: what, ...await scramble(f.email, f.password), name: f.name, old: f.old, code: f.code, from }); b = await r.json(); } catch { return 'That didn’t go through. Check your connection and try again.'; }
  if (!r.ok) return b.why === 'wrong' ? (what === 'reset' ? 'That email and recovery code don’t match an account.' : 'That email and password don’t match an account.') : WHY[b.why] || 'Something went wrong. Please try again.';
  if (b.code) { state.step = { code: b.code, name: b.name }; tell(); } else await arrive(b.name);
  return '';
}
const clear = () => { mineHere().forEach((k) => store.remove(k, true)); try { Object.keys(localStorage).filter((k) => k.startsWith('vpl-exam-')).forEach((k) => store.remove(k, true)); } catch { /* blocked */ } store.remove('vpl-times'); store.remove('vpl-account'); signedIn = false; state.trouble = ''; };
/** Signed in: use this browser for them. fresh: first clear out the work of whoever used it before. */
export async function settle(name, fresh = false) { if (fresh) clear(); state.step = null; state.trouble = ''; remember(name); await pull(); tell();
  let next = null; try { next = sessionStorage.getItem('vpl-next'); sessionStorage.removeItem('vpl-next'); } catch { /* blocked */ }
  if (next?.startsWith('#/') && next !== '#/account') location.hash = next; }
const end = (what) => send('/account', { do: what }).then((r) => r.ok || r.status === 401, () => false);
export async function cancel() { await end('signout'); state.step = null; tell(); }
/** Sign out and leave nothing behind, but only once everything is saved. */
export async function signOut(anyway = false) { if (!anyway && !await push()) return false; if (!await end('signout')) return false; clear(); tell(); return true; }
/** The online copy goes. The work in this browser stays until they delete it. */
export async function deleteAccount() { const ok = await end('delete'); if (ok) { store.remove('vpl-times'); store.remove('vpl-account'); signedIn = false; tell(); } return ok; }
addEventListener('marked', () => { push(); }); // a grade is worth saving straight away
addEventListener('erased', () => { if (signedIn) end('signout'); signedIn = false; clearTimeout(timer); tell(); });

// ---------------------------------------------------------------- starting
/** Before the first screen: fetch saved work, but never keep anyone waiting long. */
export async function start(back) {
  if (!ONLINE) return;
  if (!back) arrived();
  beat();
  document.addEventListener('visibilitychange', async () => {
    if (document.hidden) { leave(); push(true); return; }
    beat();
    if (signedIn && Date.now() - pulled > 60000 && document.body.dataset.screen !== 'lab' && await pull()) dispatchEvent(new Event('work'));
  });
  addEventListener('pagehide', () => { leave(); push(true); });
  if (signedIn && !state.step) await Promise.race([pull(), new Promise((r) => { setTimeout(r, 1800); })]);
}

const G = '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
/** Accounts work here, and we have heard back from the server. */
export const canJoin = () => !!(state.google || state.email);
export const googleButton = `<button type="button" class="btn google" data-google>${G}<span>Continue with Google</span></button>`;

/** The small places that change by themselves: the count on the home page and the link in the menu. */
export function refresh() {
  const n = state.here, el = $('#here'); if (el) { el.hidden = !n; el.lastChild.textContent = n === 1 ? 'Just you here right now' : `${n.toLocaleString('en-GB')} people here right now`; }
  const k = $('#kept'); if (k) k.innerHTML = me() ? `<span class="${state.trouble ? 'bad' : ''}">${esc(state.trouble) || `Saved online as <b>${esc(me())}</b>.`}</span> <a href="#/account">Your account</a>` : canJoin() ? `<a class="btn" href="#/account">Sign in to keep your grades</a><span>${esc(state.trouble) || 'They’ll follow you to any device.'}</span>` : '';
  const l = $('#lab-who'); l.hidden = !(canJoin() || me()); l.textContent = me() ? `Saving as ${me()}` : 'Sign in to save'; l.classList.toggle('on', !!me());
  const a = $('#who'); a.hidden = !(canJoin() || me()); a.textContent = me() || 'Sign in';
}
addEventListener('status', refresh);
