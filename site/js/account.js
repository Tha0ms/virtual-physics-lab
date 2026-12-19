// The account page: signing in, choosing a username, and what is saved.
import { $, esc, toast } from './ui.js';
import { state, me, signIn, finish, settle, cancel, signOut, deleteAccount, push, googleButton, refresh } from './online.js';
import { stats } from './stats.js';

export async function accountPage(page, _q, live) {
  let last = '';
  const draw = () => {
    if (!live()) { removeEventListener('status', draw); return; }
    const html = view(); if (html === last && page.firstElementChild) return; // don't wipe a half-typed name
    last = html; page.innerHTML = `<div class="wrap lib progress account">${html}</div>`; wire(page, draw); refresh();
  };
  addEventListener('status', draw); draw();
  return 'Account';
}

function view() {
  const s = state.step, say = s?.say || '';
  if (s?.busy) return '<h1>Signing you in…</h1><p class="muted">This only takes a moment.</p>';
  if (s?.choose) return `<h1>Choose a username</h1><p class="lead">Don’t use your real name, your school or anything that says who you are.</p>
    <form id="pick"><label for="un">Username</label><input id="un" maxlength="20" required autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(s.name || '')}" aria-describedby="un-say"><p id="un-say" class="${say ? 'bad' : 'muted'}" role="alert">${esc(say) || '3 to 20 letters, numbers or _'}</p>
    <label class="tick"><input type="checkbox" id="old" ${s.name ? 'checked' : ''} required><span>I’m 13 or over, and I agree to the <a href="#/terms" target="_blank">terms</a> and <a href="#/privacy" target="_blank">privacy notice</a></span></label>
    <div class="row"><button class="btn primary">Create my account</button><button type="button" class="btn quiet" data-stop>Cancel</button></div></form>`;
  if (s?.ask === 'join') return `<h1>Is the work on this device yours?</h1><p class="lead">There are practicals or scores saved in this browser already. We can add them to ${esc(s.name)}’s account.</p><div class="row"><button type="button" class="btn primary" data-yes>Yes, add them</button><button type="button" class="btn" data-cancel>No, don’t sign in</button></div><p class="muted">If they belong to someone else, ask them to send or delete their work first.</p>`;
  if (s?.ask === 'other') return `<h1>This browser has ${esc(s.was)}’s work in it</h1><p class="lead">To sign in as ${esc(s.name)}, we need to remove it from this device. Anything ${esc(s.was)} had already saved online is safe in their account, but newer changes would be lost.</p><div class="row"><button type="button" class="btn danger" data-swap>Remove it and sign in</button><button type="button" class="btn" data-cancel>Cancel</button></div>`;
  if (me()) {
    const st = stats();
    return `<h1>${esc(me())}</h1><p class="lead ${state.trouble ? 'bad' : ''}" role="status">${esc(state.trouble) || 'Your grades and work are saved online. Sign in on any device to carry on.'}</p>
      <dl class="totals"><div><dt>Points</dt><dd>${st.points.toLocaleString('en-GB')}</dd></div><div><dt>Practicals marked</dt><dd>${st.marked}</dd></div><div><dt>Average mark</dt><dd>${st.marked ? `${st.mean.toFixed(1)}/6` : '–'}</dd></div></dl>
      <div class="row"><a class="btn primary" href="#/progress">See my grades</a><button type="button" class="btn" data-out>Sign out</button></div><p class="muted">Signing out clears your work from this device. It stays in your account.</p>
      <section><h2>Delete your account</h2><p>This permanently deletes your username and everything saved online. Work in this browser stays until you delete it from <a href="#/progress">My progress</a>.</p><button type="button" class="btn danger" data-delete>Delete my account</button></section>`;
  }
  if (!state.asked) return '<h1>Account</h1><p class="muted">Checking…</p>';
  if (!state.google) return '<h1>Accounts aren’t available here yet</h1><p class="lead">Your work is still saved in this browser, so you can carry on as normal.</p><p><a class="btn primary" href="#/practicals">Choose a practical</a></p>';
  return `<h1>Keep your grades</h1><p class="lead">Sign in and your marks, write-ups and points are saved online, so you can carry on from any device.</p>${say || state.trouble ? `<p class="bad" role="alert">${esc(say || state.trouble)}</p>` : ''}${googleButton}
    <ul class="plain"><li>We never see your name, email address or photo. Google only tells us it’s you.</li><li>You choose a username. There’s no new password to remember.</li><li>You need to be 13 or over. You don’t need an account to use the lab.</li></ul>`;
}

function wire(page, draw) {
  const on = (q, f) => { const b = $(q, page); if (b) b.onclick = async () => { b.disabled = true; await f(b); if (b.isConnected) b.disabled = false; }; };
  on('[data-google]', signIn);
  on('[data-stop]', () => { state.step = null; draw(); });
  on('[data-yes]', () => settle(state.step.name)); on('[data-swap]', () => settle(state.step.name, true)); on('[data-cancel]', cancel);
  on('[data-out]', async (b) => {
    if (await signOut(!!b.dataset.sure)) { toast('Signed out.'); return; }
    toast('Your latest work isn’t saved online yet, so you’re still signed in.'); b.dataset.sure = 1; b.textContent = 'Sign out anyway and lose it';
  });
  on('[data-delete]', async (b) => {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Delete it? This can’t be undone'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete my account'; } }, 6000); return; }
    toast(await deleteAccount() ? 'Your account has been deleted.' : 'That didn’t work. Check your connection and try again.');
  });
  const f = $('#pick', page);
  if (f) f.onsubmit = async (e) => { e.preventDefault(); const b = $('.primary', f); b.disabled = true; state.step.say = ''; await finish($('#un', f).value.trim(), $('#old', f).checked); if (b.isConnected) b.disabled = false; };
  if (state.step?.choose) $('#un', page)?.focus();
  if (me() && state.trouble) push();
}
