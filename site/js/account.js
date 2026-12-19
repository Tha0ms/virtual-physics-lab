// The account page: signing in with Google or an email address, choosing a username, and what is saved.
import { $, $$, esc, toast } from './ui.js';
import { state, me, signIn, finish, arrive, withEmail, settle, cancel, signOut, deleteAccount, push, googleButton, canJoin, refresh } from './online.js';
import { pendulumWave } from './wave.js';
import { download } from './progress.js';
import { stats } from './stats.js';

let tab = 'in'; // which email form is showing: in, up or forgot

export async function accountPage(page, _q, live) {
  tab = 'in'; let last = '';
  page.innerHTML = '<section class="door"><canvas class="wave" aria-hidden="true"></canvas><div class="door-card"></div></section>';
  const card = $('.door-card', page);
  const draw = () => {
    if (!live()) { removeEventListener('status', draw); return; }
    const html = view(); if (html === last) return; // don't wipe a half-typed form
    const first = !last; last = html; card.innerHTML = html; wire(card, draw); refresh();
    if (!first) { scrollTo(0, 0); if (!card.contains(document.activeElement)) { const h = $('h1', card); h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  };
  addEventListener('status', draw); draw();
  pendulumWave($('.wave', page), [0.05, 0.95]);
  return 'Account';
}

const logo = '<img class="door-logo" src="img/icon.svg" alt="" width="56" height="56">';
const nameField = (v = '') => `<div class="field"><label for="un">Username</label><input id="un" maxlength="20" required autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(v)}" aria-describedby="un-tip"><small id="un-tip">3 to 20 letters, numbers or _. Others can see it on the leaderboard, so don’t use your real name.</small></div>`;
const oldTick = (on) => `<label class="tick"><input type="checkbox" id="old" ${on ? 'checked' : ''} required><span>I’m 13 or over, and I agree to the <a href="#/terms" target="_blank">terms</a> and <a href="#/privacy" target="_blank">privacy notice</a></span></label>`;
const password = (label, fresh) => `<div class="field"><label for="pw">${label}</label><div class="peek"><input id="pw" type="password" required minlength="${fresh ? 8 : 1}" maxlength="200" autocomplete="${fresh ? 'new-password' : 'current-password'}" ${fresh ? 'aria-describedby="pw-tip"' : ''}><button type="button" data-peek aria-pressed="false">Show</button></div>${fresh ? '<small id="pw-tip">At least 8 characters. Three random words work well.</small>' : ''}</div>`;
const emailField = '<div class="field"><label for="em">Email</label><input id="em" type="email" required maxlength="200" autocomplete="username" autocapitalize="off" spellcheck="false"></div>';
const say = (t = '') => `<p class="door-say" role="alert">${esc(t)}</p>`;

function view() {
  const s = state.step;
  if (s?.busy) return `${logo}<h1>Signing you in…</h1><p class="lead">This only takes a moment.</p>`;
  if (s?.code) return `${logo}<h1>Save your recovery code</h1><p class="lead">This is the only way back in if you forget your password. We can’t email you a new one.</p>
    <output class="code">${esc(s.code)}</output><div class="row"><button type="button" class="btn" data-copy>Copy it</button><button type="button" class="btn" data-file>Save as a file</button></div>
    <label class="tick"><input type="checkbox" id="kept-code"><span>I’ve saved it somewhere safe</span></label><button type="button" class="btn primary wide" data-onward disabled>Continue</button>`;
  if (s?.choose) return `${logo}<h1>Choose a username</h1><p class="lead">Don’t use your real name, your school or anything that says who you are.</p>
    <form id="pick">${nameField(s.name)}${oldTick(s.name)}${say(s.say)}<button class="btn primary wide">Create my account</button><button type="button" class="link" data-stop>Cancel</button></form>`;
  if (s?.ask === 'join') return `${logo}<h1>Is the work on this device yours?</h1><p class="lead">There are practicals or scores saved in this browser already. We can add them to ${esc(s.name)}’s account.</p><button type="button" class="btn primary wide" data-yes>Yes, add them</button><button type="button" class="btn wide" data-cancel>No, don’t sign in</button><p class="fine">If they belong to someone else, ask them to send or delete their work first.</p>`;
  if (s?.ask === 'other') return `${logo}<h1>This browser has ${esc(s.was)}’s work in it</h1><p class="lead">To sign in as ${esc(s.name)}, we need to remove it from this device. Anything ${esc(s.was)} had already saved online is safe in their account, but newer changes would be lost.</p><button type="button" class="btn danger wide" data-swap>Remove it and sign in</button><button type="button" class="btn wide" data-cancel>Cancel</button>`;
  if (me()) {
    const st = stats();
    return `${logo}<h1>${esc(me())}</h1><p class="lead ${state.trouble ? 'bad' : ''}" role="status">${esc(state.trouble) || 'Your grades and work are saved online. Sign in on any device to carry on.'}</p>
      <dl class="totals"><div><dt>Points</dt><dd>${st.points.toLocaleString('en-GB')}</dd></div><div><dt>Marked</dt><dd>${st.marked}</dd></div><div><dt>Average</dt><dd>${st.marked ? `${st.mean.toFixed(1)}/6` : '–'}</dd></div></dl>
      <a class="btn primary wide" href="#/progress">See my grades</a><button type="button" class="btn wide" data-out>Sign out</button><p class="fine">Signing out clears your work from this device. It stays in your account.</p>
      <details><summary>Delete my account</summary><p>This permanently deletes your username and everything saved online. Work in this browser stays until you delete it from <a href="#/progress">My progress</a>.</p><button type="button" class="btn danger wide" data-delete>Delete my account</button></details>`;
  }
  if (!state.asked) return `${logo}<h1>Your account</h1><p class="lead">Checking…</p>`;
  if (!canJoin()) return `${logo}<h1>Accounts aren’t available here</h1><p class="lead">Your work is still saved in this browser, so you can carry on as normal.</p><a class="btn primary wide" href="#/practicals">Choose a practical</a>`;
  const note = s?.say || state.trouble;
  if (tab === 'forgot') return `${logo}<h1>Set a new password</h1><p class="lead">Use the recovery code you saved when you joined.</p>
    <form data-email="reset">${emailField}<div class="field"><label for="rc">Recovery code</label><input id="rc" required maxlength="24" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></div>${password('New password', true)}${say()}<button class="btn primary wide">Set password and sign in</button><button type="button" class="link" data-tab="in">Back to sign in</button></form>`;
  const up = tab === 'up';
  return `${logo}<h1>${up ? 'Create your account' : 'Keep your grades'}</h1><p class="lead">Your marks, write-ups and points, on any device.</p>${note ? say(note) : ''}
    ${state.google ? googleButton : ''}${state.google && state.email ? '<p class="or"><span>or use an email</span></p>' : ''}
    ${state.email ? `<form data-email="${up ? 'join' : 'login'}"><div class="door-tabs" role="group" aria-label="Email account"><button type="button" data-tab="in" aria-pressed="${!up}">Sign in</button><button type="button" data-tab="up" aria-pressed="${up}">Create account</button></div>
      ${up ? nameField() : ''}${emailField}${password('Password', up)}${up ? oldTick() : ''}${say()}<button class="btn primary wide">${up ? 'Create my account' : 'Sign in'}</button>${up ? '' : '<button type="button" class="link" data-tab="forgot">Forgotten your password?</button>'}</form>` : ''}
    <p class="fine">${up ? 'Your email and password are scrambled before they leave this device, so we never see them and can’t email you.' : 'You don’t need an account to use the lab.'}</p>`;
}

const COMMON = /^(password|passw0rd|qwerty|qwertyuiop|letmein|iloveyou|football|liverpool|arsenal|chelsea|minecraft|fortnite|pokemon|charlie|sunshine|princess|dragon|monkey|superman|welcome|physics|ohmwork(lab)?|abc|abcd|abcdefg?h?)?[\d!.?]*$/i;
/** What is wrong with a new password, if anything. */
const weak = (p, email, name) => (p.length < 8 ? 'Use at least 8 characters for your password.' : COMMON.test(p) || /^(.)\1+$/.test(p) || [email.split('@')[0], name].some((x) => x?.length > 3 && p.toLowerCase().includes(x.toLowerCase())) ? 'That password is too easy to guess. Try three random words.' : '');

function wire(card, draw) {
  const on = (q, f) => $$(q, card).forEach((b) => { b.onclick = async () => { b.disabled = true; await f(b); if (b.isConnected) b.disabled = false; }; });
  on('[data-google]', signIn);
  on('[data-tab]', (b) => { const em = $('#em', card)?.value; tab = b.dataset.tab; if (state.step?.say) state.step = null; draw(); if (em && $('#em', card)) $('#em', card).value = em; $(`[data-tab="${tab}"]`, card)?.focus(); });
  on('[data-peek]', (b) => { const p = $('#pw', card), show = p.type === 'password'; p.type = show ? 'text' : 'password'; b.textContent = show ? 'Hide' : 'Show'; b.setAttribute('aria-pressed', show); });
  on('[data-stop]', () => { state.step = null; draw(); });
  on('[data-yes]', () => settle(state.step.name)); on('[data-swap]', () => settle(state.step.name, true)); on('[data-cancel]', cancel);
  on('[data-copy]', async () => { try { await navigator.clipboard.writeText(state.step.code); toast('Copied. Now paste it somewhere safe.'); } catch { toast('This browser won’t let us copy. Write it down, or save it as a file.'); } });
  on('[data-file]', () => download('ohmwork-lab-recovery-code.txt', `Ohmwork Lab recovery code for ${state.step.name}\n\n${state.step.code}\n\nKeep this private. You need it, and your email, if you forget your password.\nhttps://ohmworklab.pages.dev/#/account\n`));
  const kept = $('#kept-code', card); if (kept) { const go = $('[data-onward]', card); kept.onchange = () => { go.disabled = !kept.checked; }; go.onclick = () => { go.disabled = true; tab = 'in'; arrive(state.step.name); }; }
  on('[data-out]', async (b) => {
    if (await signOut(!!b.dataset.sure)) { toast('Signed out.'); return; }
    toast('Your latest work isn’t saved online yet, so you’re still signed in.'); b.dataset.sure = 1; b.textContent = 'Sign out anyway and lose it';
  });
  on('[data-delete]', async (b) => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete it? This can’t be undone'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete my account'; } }, 6000); return; }
    toast(await deleteAccount() ? 'Your account has been deleted.' : 'That didn’t work. Check your connection and try again.');
  });
  const f = $('form', card), tell = (t) => { const p = $('.door-say', f); if (p) p.textContent = t; };
  const busy = async (what) => { const b = $('.primary', f), was = b.textContent; b.disabled = true; b.textContent = 'One moment…'; await what(); if (b.isConnected) { b.disabled = false; b.textContent = was; } };
  if (f?.id === 'pick') f.onsubmit = (e) => { e.preventDefault(); busy(async () => { state.step.say = ''; await finish($('#un', f).value.trim(), $('#old', f).checked); }); };
  else if (f) f.onsubmit = (e) => {
    e.preventDefault();
    const what = f.dataset.email, v = (q) => $(q, f)?.value || '', bad = what === 'login' ? '' : weak(v('#pw'), v('#em'), v('#un'));
    if (bad) { tell(bad); $('#pw', f).focus(); return; }
    tell(''); busy(async () => { const t = await withEmail(what, { email: v('#em'), password: v('#pw'), name: v('#un').trim(), old: !!$('#old', f)?.checked, code: v('#rc') }); if (t) tell(t); });
  };
  if (state.step?.choose) $('#un', card)?.focus();
  if (me() && state.trouble) push();
}
