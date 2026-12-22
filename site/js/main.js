// Router. Screens:
//   #/                                 home
//   #/practicals?board=&level=&topic=  library
//   #/practical/<id>                   start page for one practical
//   #/practical/<id>/<mode>            the lab, running that practical
//   #/leaderboard?race=&by=            stats, rivals and the scale race
//   #/admin                            the owner's page: visits, sources, feedback
//   #/account                          sign in, username, saved work
//   #/revise?p=<id>                    exam questions that come back when you need them
//   #/sandbox?lab=<id> or ?post=<id>   the lab, with a saved or shared lab on the bench
//   #/labs, #/community                labs students have made
//   #/sandbox                          the lab, free build
// The 3D engine is only loaded when someone opens the lab, and stops when they leave it.
import { $, $$, store, toast, MODES } from './ui.js';
import { returning, start, refresh, me, joinFirst, tally } from './online.js';
import { TOPIC_LOOK, TOPIC_OF } from './practicals/specs.js';
import { homePage, libraryPage, startPage, notFoundPage } from './pages.js';
const people = (name) => async (...a) => (await import('./people.js'))[name](...a);
const PAGES = { exam: async (...a) => (await import('./exam.js')).examPage(...a), challenges: async (...a) => (await import('./challenges.js')).challengesPage(...a), admin: async (...a) => (await import('./admin.js')).adminPage(...a), account: async (...a) => (await import('./account.js')).accountPage(...a), leaderboard: async (...a) => (await import('./compete.js')).leaderboardPage(...a), practicals: libraryPage, labs: async (...a) => (await import('./labs.js')).labsPage(...a), community: async (...a) => (await import('./labs.js')).communityPage(...a), revise: async (...a) => (await import('./revise.js')).revisePage(...a), progress: people('progressPage'), class: people('classPage'), set: people('setPage'), privacy: people('privacyPage'), safety: people('safetyPage'), terms: people('termsPage') };

const page = $('#page'), labEl = $('#lab');
let lab = null;

/** Show the lab, loading the 3D engine the first time. Returns null if it couldn't load or the student has moved on. */
async function openLab(current, watching = false) {
  document.body.dataset.screen = 'lab';
  page.hidden = true; page.innerHTML = '';
  labEl.hidden = false;
  if (!lab) {
    $('#btn-guide').hidden = true; $('#help-level').hidden = true;
    try {
      const { LabScreen } = await import('./labscreen.js');
      if (!current()) return null;
      lab ||= new LabScreen();
    } catch (e) {
      console.error(e);
      if (current() && !(await retry()) && current()) loadFailed();
      return null;
    }
    try { sessionStorage.removeItem('vpl-retry'); } catch { /* blocked */ }
    window.__labscreen = lab; // handy for debugging in the console
  }
  lab.enter();
  lab.newHere = !watching && store.get('vpl-seen-help') !== '3'; // nothing to learn before just watching
  return lab;
}

/**
 * One file failing to arrive (a busy server, a train tunnel, an update going out mid-visit) stops the whole lab.
 * Fetch fresh copies of everything and start again, twice at most, before troubling the student.
 */
async function retry() {
  let n = 0;
  try { n = +sessionStorage.getItem('vpl-retry') || 0; if (n >= 2) { sessionStorage.removeItem('vpl-retry'); return false; } sessionStorage.setItem('vpl-retry', n + 1); } catch { return false; }
  await new Promise((r) => setTimeout(r, 700 + n * 1500));
  const files = new Set(performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin) && /\.js(\?|$)/.test(u)));
  await Promise.allSettled([...files].map((u) => fetch(u, { cache: 'reload' })));
  location.reload();
  return true;
}

function loadFailed() {
  const box = $('#loading');
  box.innerHTML = '<p>The 3D lab didn\'t load. Check your internet connection, then try again. If it keeps happening, this browser may not support 3D graphics.</p><button type="button" class="btn primary">Try again</button>';
  $('button', box).onclick = () => location.reload();
}

function leaveLab(screen) {
  lab?.leave();
  labEl.hidden = true;
  page.hidden = false;
  document.body.dataset.screen = screen;
}

// Back and Forward return to where you were on the page; following a link starts at the top.
history.scrollRestoration = 'manual';
const places = new Map();
let here = null;

let token = 0, note = '';
/** Go somewhere else instead, and say why once you're there. */
const sendTo = (hash, why) => { note = why; location.replace(hash); };
/** Every page has its own colour; a practical has its topic's. */
const TONES = { practicals: 'green', revise: 'red', leaderboard: 'violet', progress: 'blue', class: 'green', labs: 'magenta', community: 'magenta', challenges: 'orange', exam: 'red', privacy: 'blue', safety: 'orange', terms: 'blue', admin: 'blue' };
function paint(section, id) {
  const tone = (section === 'practical' && TOPIC_LOOK[TOPIC_OF[id]]?.[1]) || (Object.hasOwn(TONES, section) && TONES[section]) || 'yellow';
  document.body.dataset.tone = tone; $('meta[name="theme-color"]').content = getComputedStyle(document.body).getPropertyValue('--band').trim();
}

async function route() {
  const mine = ++token;
  if (here && !page.hidden) places.set(here, scrollY);
  const returning = history.state?.k;
  here = returning || `${Date.now()}-${mine}`;
  if (!returning) history.replaceState({ k: here }, '');
  const [path, query = ''] = location.hash.replace(/^#\/?/, '').split('?');
  const [section, id, mode] = path.split('/');
  const params = Object.fromEntries(new URLSearchParams(query));
  let title = '';
  closeHelp(false); $('#sheet').hidden = true;
  $('#toast').hidden = true; // its Undo belongs to the screen being left
  if (note) { toast(note, { ms: 8000 }); note = ''; }

  const wrong = 'That practical isn’t here. The link may be old or mistyped, so search for the one you want.';
  if (['practical', 'exam'].includes(section) && id && !(section === 'exam' && id === 'mixed') && !Object.hasOwn(TOPIC_OF, id)) { sendTo(section === 'exam' ? '#/revise' : '#/practicals?board=all', wrong); return; }
  if (section === 'challenges' && id === 'mystery') {
    paint('challenges'); const c = await import('./challenges.js'), l = await openLab(() => mine === token); if (!l || mine !== token) return;
    if (!await c.playMystery(l, () => mine === token)) { if (mine === token) sendTo('#/challenges', 'This week’s mystery can’t be reached right now. Please try again later.'); return; }
    title = 'Weekly mystery';
  } else if (section === 'sandbox') {
    title = 'Sandbox'; paint('home');
    const l = await openLab(() => mine === token);
    if (!l || mine !== token) return;
    l.sandbox(); tally({ see: 'sandbox' });
    if (params.lab || params.post || params.ready || params.bench) {
      const b = await (await import('./labs.js')).fetchLab(params); if (mine !== token) return;
      history.replaceState(history.state, '', '#/sandbox'); // so reloading doesn't undo any changes
      if (b.gone) toast(b.why || 'That lab isn’t there any more.'); else { l.openBench(b); title = b.name; }
    }
    if (l.newHere) (await import('./coach.js')).coach(l, { practical: false });
  } else if (section === 'challenges' && id === 'fault' && mode) {
    paint('challenges'); const c = await import('./challenges.js'), f = c.findFault(mode); if (!f) { sendTo('#/challenges', 'That challenge isn’t here. The link may be old or mistyped, so pick another one.'); return; }
    const l = await openLab(() => mine === token); if (!l || mine !== token) return;
    c.playFault(l, f, params); title = f.title;
  } else if (section === 'practical' && id && MODES.some((m) => m.id === mode)) {
    paint(section, id); const l = await openLab(() => mine === token, mode === 'demo');
    if (!l || mine !== token) return;
    const p = await l.practical(id, mode);
    if (!p) { sendTo('#/practicals?board=all', wrong); return; }
    title = p.title; tally({ open: id, watch: mode === 'demo' });
    if (l.newHere) (await import('./coach.js')).coach(l, { practical: true });
  } else {
    paint(section, id); leaveLab(['practicals', 'leaderboard', 'revise', 'labs', 'community', 'challenges', 'exam'].includes(section) ? 'library' : section === 'practical' ? 'start' : 'home');
    const render = Object.hasOwn(PAGES, section) ? PAGES[section] : section === 'practical' && id ? startPage : !section || section === 'home' ? homePage : notFoundPage;
    title = await render(page, section === 'practical' || section === 'exam' ? id : params, () => mine === token);
    if (mine !== token) return;
    if (section === 'leaderboard' || section === 'account') tally({ see: section });
    window.scrollTo(0, places.get(here) || 0);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 150, easing: 'ease-out' });
  }
  document.title = title ? `${title} · Ohmwork Lab` : 'Free GCSE & A-level physics practicals in 3D | Ohmwork Lab';
  $$('[data-nav]').forEach((a) => {
    const on = a.dataset.nav === (section === 'practical' ? 'practicals' : section);
    a.toggleAttribute('aria-current', on);
    if (on) a.setAttribute('aria-current', 'page');
  });
}
// demonstrations start themselves when their page is drawn (see toys.js)
new MutationObserver(() => { const slots = $$('[data-toy]:empty', page); if (slots.length) import('./toys.js').then(({ toy }) => slots.forEach((el) => { if (el.isConnected && !el.firstChild) toy(el, el.dataset.toy); })).catch(() => {}); }).observe(page, { childList: true });
window.addEventListener('hashchange', route);

// ------------------------------------------------------------------ help
const help = $('#help');
let returnTo = null;
function openHelp() { returnTo = document.activeElement; help.hidden = false; $('.btn', help).focus(); }
function closeHelp(remember = true) {
  if (help.hidden) return;
  help.hidden = true;
  if (remember) store.set('vpl-seen-help', '3');
  returnTo?.focus?.();
}
$$('[data-help]').forEach((b) => { b.onclick = openHelp; });
help.addEventListener('click', (e) => { if (e.target === help || e.target.closest('[data-close]')) closeHelp(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeHelp(); });
document.addEventListener('click', (e) => { if (e.target.closest('[data-join-first], #lab-who') && !me()) { e.preventDefault(); joinFirst(); } });
document.addEventListener('click', async (e) => {
  if (!e.target.closest('[data-feedback]')) return;
  closeHelp();
  (await import('./feedback.js')).openFeedback();
});
document.addEventListener('keydown', async (e) => { if (e.key === 'Escape' && !$('#sheet').hidden) { (await import('./labs.js')).closeSheet(); return; } if (e.key === 'Escape' && !$('#feedback').hidden) (await import('./feedback.js')).closeFeedback(); });
import('./feedback.js').catch(() => {}); // early, so it can note any errors
$('.skip').onclick = (e) => { e.preventDefault(); (page.hidden ? $('#panel') : page).focus(); };

const back = returning();
refresh();
addEventListener('work', () => { if (page.hidden === false && !page.contains(document.activeElement)) route(); });
start(back).then(route);
