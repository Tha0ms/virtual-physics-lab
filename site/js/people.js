// My progress, the teacher's class view, set work, and the privacy, safety and terms pages.
import { $, $$, esc, store, parse, toast, picture } from './ui.js';
import { BOARDS, LEVELS, SPECS, ALL_IDS, countFor } from './practicals/specs.js';
import { due } from './revise.js';
import { stats, rank } from './stats.js';
import { me, refresh } from './online.js';
import { mine, pack, unpack, classes, keep, merge, setLink, readSet, everything, erase, download, cell } from './progress.js';

const load = async () => (await import('./practicals/index.js')).byPracticalId;
const when = (t) => (t ? new Date(t).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
const HOW = { guided: 'with help', independent: 'on their own' };
const score = (b) => (b ? `<span class="pill m${b.mark >= 5 ? 3 : b.mark >= 3 ? 2 : 1}">${b.mark}/6</span>` : '<span class="pill">Started</span>');

// ------------------------------------------------------------ my progress
export async function progressPage(page, _q, live) {
  const by = await load(); if (!live()) return '';
  const work = mine(), marked = work.filter((w) => w.best), set = parse(store.get('vpl-set'));
  const bars = BOARDS.flatMap((b) => LEVELS.map((l) => ({ b, l, n: countFor(b, l), k: marked.filter((w) => (SPECS[w.id] || []).some(([x, y]) => x === b && y === l)).length }))).filter((x) => x.k);
  const st = stats();
  page.innerHTML = `<header class="band"><div class="wrap has-toy"><div><h1>My progress</h1>
    <a class="score-strip" href="#/leaderboard"><span><b>${st.points.toLocaleString('en-GB')} points</b>${me() ? `${esc(me())}, ` : ''}${rank(st.points).name}</span>${st.accuracy === null ? '' : `<span><b>${st.accuracy}%</b>right first time</span>`}${st.streak ? `<span><b>${st.streak} day${st.streak === 1 ? '' : 's'}</b>in a row</span>` : ''}<em>${st.best ? 'Open the leaderboard' : 'Try the scale race'} ›</em></a></div><div class="toy" data-toy="magnet"></div></div></header><div class="wrap lib progress">
    <p class="kept" id="kept"></p>${due() ? `<p class="notice"><b>${due()} question${due() === 1 ? '' : 's'}</b> to go over today. <a href="#/revise">Revise now</a></p>` : ''}
    ${set?.ids ? setHTML(set, by, work) : ''}
    ${work.length ? `${bars.length ? `<section><h2>Written up and marked</h2><div class="bars">${bars.map((x) => `<div><span><b>${x.b} ${x.l}</b>${x.k} of ${x.n}</span><i style="--k:${x.k / x.n}"></i></div>`).join('')}</div></section>` : ''}
    <section><h2>Practicals</h2><div class="table-wrap"><table class="data list"><thead><tr><th>Practical</th><th>Best mark</th><th>Skills secure</th><th>Last opened</th></tr></thead><tbody>
      ${work.map((w) => `<tr><td><a href="#/practical/${w.id}/${w.mode}">${esc(by[w.id].title)}</a></td><td>${score(w.best)}</td><td>${w.best ? `${w.best.skills} of ${w.best.of}` : `${w.rows} reading${w.rows === 1 ? '' : 's'}`}</td><td>${when(w.at)}</td></tr>`).join('')}</tbody></table></div></section>
    <section class="send"><h2>Send it to your teacher</h2><p>This makes a code with your marks in it. Nothing is sent until you give the code to your teacher yourself.</p>
      <form id="send"><label>Name or initials<input name="n" maxlength="40" autocomplete="off" required value="${esc(store.get('vpl-me') || '')}"></label><label>Class<input name="g" maxlength="30" autocomplete="off" value="${esc(store.get('vpl-class') || set?.group || '')}"></label>
      <p class="muted">Use whatever your teacher asked for. Initials are enough, so don’t put in anything more than they need.</p>
      <label class="tick"><input type="checkbox" name="w"><span>Include my write-ups, so my teacher can read them</span></label>
      <div class="row"><button class="btn primary" value="copy">Copy my code</button><button class="btn" value="file">Save it as a file</button></div></form></section>`
      : '<div class="none"><p>Nothing here yet. Your marks appear once you’ve done a practical and written it up.</p><p><a class="btn primary" href="#/practicals">Choose a practical</a></p></div>'}
    <section class="own"><h2>Your data</h2><p>${me() ? 'Your work is saved in this browser and in your account. If other people use this computer, sign out when you’ve finished. Deleting it here signs you out but leaves your account alone.' : 'Your work is saved only in this browser, on this device. We can’t see it. If other people use this computer, delete it when you’ve finished.'}</p><div class="row"><button type="button" class="btn" id="dl">Download a copy</button><button type="button" class="btn danger" id="wipe">Delete everything</button></div></section></div>`;
  refresh(); ownData(page);
  $('#unset', page)?.addEventListener('click', () => { store.remove('vpl-set'); progressPage(page, {}, live); });
  const form = $('#send', page);
  if (form) form.onsubmit = async (e) => {
    e.preventDefault();
    const n = form.n.value.trim(), g = form.g.value.trim(), w = form.w.checked; if (!n) return;
    store.set('vpl-me', n); store.set('vpl-class', g);
    const code = await pack(n, g, w);
    if (e.submitter?.value === 'file' || code.length > 12000) { download(`ohmwork-${n.replace(/[^\w-]+/g, '-').slice(0, 30)}.vpl.txt`, code); toast(e.submitter?.value === 'file' ? 'Saved. Send the file to your teacher.' : 'That’s too long to paste, so it was saved as a file instead.'); return; }
    try { await navigator.clipboard.writeText(code); toast('Code copied. Paste it wherever your teacher asked for it.'); } catch { const t = Object.assign(document.createElement('textarea'), { value: code, className: 'code-box', readOnly: true }); form.append(t); t.select(); toast('Copy the code in the box.'); }
  };
  return 'My progress';
}

function ownData(page) {
  $('#dl', page).onclick = () => download('ohmwork-my-data.json', everything(), 'application/json');
  $('#wipe', page).onclick = (e) => {
    const b = e.currentTarget;
    if (b.dataset.sure) { erase(); toast('Everything saved on this device has been deleted.'); location.hash = '#/'; return; }
    b.dataset.sure = 1; b.textContent = 'Delete all of it? This can’t be undone'; setTimeout(() => { if (b.isConnected) { delete b.dataset.sure; b.textContent = 'Delete everything'; } }, 6000);
  };
}

// --------------------------------------------------------------- set work
function setHTML(set, by, work, opening = false) {
  return `<section class="set"><h2>Set by your teacher${set.group ? ` for ${esc(set.group)}` : ''}</h2>${set.due ? `<p class="muted">Due ${when(`${set.due}T12:00`)}</p>` : ''}
    <ul class="set-list">${set.ids.map((id) => { const w = work.find((x) => x.id === id); return `<li><a href="#/practical/${id}">${picture(id)}<span><b>${esc(by[id].title)}</b>${w?.best ? `Marked: ${w.best.mark}/6` : w ? 'Started' : 'Not started'}</span></a></li>`; }).join('')}</ul>${opening ? '' : '<button type="button" class="link" id="unset">Remove this list</button>'}</section>`;
}
export async function setPage(page, q, live) {
  const by = await load(); if (!live()) return '';
  const set = readSet(q);
  if (!set) { page.innerHTML = '<div class="wrap none"><h1>That link has no practicals in it</h1><p>Ask your teacher for a new one.</p><p><a class="btn primary" href="#/practicals">See all practicals</a></p></div>'; return 'Set work'; }
  store.set('vpl-set', JSON.stringify(set)); if (set.group) store.set('vpl-class', set.group);
  page.innerHTML = `<div class="wrap lib progress"><h1>Your work</h1>${setHTML(set, by, mine(), true)}<p class="muted">This list is saved under <a href="#/progress">My progress</a>. When you’ve finished, send your marks to your teacher from there.</p></div>`;
  return 'Set work';
}

// --------------------------------------------------------------- teachers
let open = null, group = '';
export async function classPage(page, _q, live) {
  const by = await load(); if (!live()) return '';
  const all = classes(), groups = [...new Set(all.map((s) => s.group))].sort();
  if (group && !groups.includes(group)) group = '';
  const shown = all.filter((s) => !group || s.group === group).sort((a, b) => (a.group + a.name < b.group + b.name ? -1 : 1));
  const ids = ALL_IDS.filter((id) => shown.some((s) => s.work.some((w) => w.id === id))), one = open && shown.find((s) => `${s.group}|${s.name}` === open);
  const sets = Object.values(by).sort((a, b) => (a.title < b.title ? -1 : 1));
  page.innerHTML = `<header class="band"><div class="wrap has-toy"><div><h1>For teachers</h1>
    <p class="lead">Set practicals, then collect marks and write-ups. Nobody needs an account: students send you a code, and everything stays on this device.</p></div><div class="toy" data-toy="prism"></div></div></header><div class="wrap lib progress">
    <section class="split2"><div><h2>Set work</h2><form id="set"><label>Class<input name="g" maxlength="30" placeholder="10B" autocomplete="off"></label><label>Due<input name="d" type="date"></label>
      <details class="brief pick"><summary>Choose practicals <span id="n"></span></summary><input type="search" id="find" placeholder="Search" aria-label="Search practicals"><div class="picks">${sets.map((p) => `<label class="tick" data-t="${esc(`${p.title} ${p.specs.map((x) => `${x.board} ${x.level} ${x.code}`).join(' ')}`.toLowerCase())}"><input type="checkbox" value="${p.id}"><span>${esc(p.title)}<small>${esc(p.specs.map((x) => `${x.board} ${x.level} ${x.code}`).join(', ') || 'Extra practice')}</small></span></label>`).join('')}</div></details>
      <button class="btn primary">Copy a link for students</button></form></div>
    <div><h2>Collect progress</h2><p class="muted">Paste one code or a whole list, or drop in the files students sent you.</p><textarea id="codes" rows="4" aria-label="Student codes" placeholder="VPL1…"></textarea><div class="row"><button type="button" class="btn primary" id="add">Add to my class</button><label class="btn">Choose files<input type="file" id="files" multiple accept=".txt" class="sr"></label></div></div></section>
    ${all.length ? `<section><div class="cls-head"><h2>${group ? esc(group) : 'All classes'}</h2>${groups.length > 1 ? `<select id="grp" aria-label="Class"><option value="">All classes</option>${groups.map((g) => `<option ${g === group ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}<button type="button" class="btn sm" id="csv">Download as a spreadsheet</button><button type="button" class="btn sm danger" id="del">Delete ${group ? 'this class' : 'all classes'}</button></div>
      <p class="muted">Each score is the method out of 6. Students send these themselves, so use them as a guide rather than as evidence.</p>
      <div class="table-wrap grid-wrap"><table class="data grid-t"><thead><tr><th>Student</th>${ids.map((id) => `<th><span>${esc(by[id].title)}</span></th>`).join('')}</tr></thead><tbody>${shown.map((s) => `<tr><th><button type="button" class="link" data-open="${esc(`${s.group}|${s.name}`)}">${esc(s.name)}</button>${group ? '' : `<small>${esc(s.group)}</small>`}</th>${ids.map((id) => { const w = s.work.find((x) => x.id === id); return `<td>${w ? score(w.best) : ''}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>${one ? student(one, by) : ''}</section>` : ''}
    <section class="own"><h2>Keeping pupils’ data safe</h2><ul class="plain"><li>Ask for initials or a class number, not full names.</li><li>Use a school device that only you log in to. Anyone using this browser can see this page.</li><li>Delete a class when you no longer need it.</li><li>Once you collect this information your school is responsible for it, so follow your school’s data protection policy.</li></ul><p><a href="#/privacy">Read the privacy notice</a></p></section></div>`;

  const again = () => classPage(page, {}, live), form = $('#set', page), boxes = $$('.picks input', page), count = () => { const n = boxes.filter((b) => b.checked).length; $('#n', page).textContent = n ? `(${n})` : ''; };
  boxes.forEach((b) => { b.onchange = count; });
  $('#find', page).oninput = (e) => { const t = e.target.value.toLowerCase().split(/\s+/); $$('.picks label', page).forEach((l) => { l.hidden = !t.every((x) => l.dataset.t.includes(x)); }); };
  form.onsubmit = async (e) => {
    e.preventDefault(); const pick = boxes.filter((b) => b.checked).map((b) => b.value);
    if (!pick.length) { $('.pick', page).open = true; toast('Choose at least one practical.'); return; }
    const url = setLink(form.g.value.trim(), pick, form.d.value);
    try { await navigator.clipboard.writeText(url); toast('Link copied. Share it with your class.'); } catch { form.append(Object.assign(document.createElement('textarea'), { value: url, className: 'code-box', readOnly: true })); }
  };
  const take = async (t) => {
    const r = await unpack(t); if (!r.students.length) { toast(r.found ? 'That code is damaged. Ask the student to copy it again.' : 'There’s no student code in that.'); return; }
    const m = merge(r.students); if (!m.ok) { toast('This browser is out of space, so nothing was saved. Delete an old class first.'); return; }
    again(); toast(`${[m.added && `${m.added} added`, m.updated && `${m.updated} updated`].filter(Boolean).join(', ') || 'Nothing newer than you already have'}${r.bad ? `. ${r.bad} couldn’t be read` : ''}.`);
  };
  $('#add', page).onclick = () => take($('#codes', page).value);
  const files = async (list) => take((await Promise.all([...list].slice(0, 200).filter((f) => f.size < 3e6).map((f) => f.text()))).join('\n'));
  $('#files', page).onchange = (e) => files(e.target.files);
  const drop = $('.split2', page); drop.ondragover = (e) => e.preventDefault(); drop.ondrop = (e) => { if (e.dataTransfer.files.length) { e.preventDefault(); files(e.dataTransfer.files); } };
  if (!all.length) return 'For teachers';
  $('#grp', page)?.addEventListener('change', (e) => { group = e.target.value; open = null; again(); });
  $$('[data-open]', page).forEach((b) => { b.onclick = () => { open = open === b.dataset.open ? null : b.dataset.open; again().then(() => $('.student', page)?.scrollIntoView({ block: 'nearest' })); }; });
  $('#csv', page).onclick = () => download('ohmwork-class.csv', `\ufeff${[['Class', 'Student', 'Practical', 'Method mark (out of 6)', 'Skills secure', 'Skills checked', 'Marked for', 'How', 'Readings', 'Last opened'], ...shown.flatMap((s) => s.work.map((w) => [s.group, s.name, by[w.id].title, w.best?.mark, w.best?.skills, w.best?.of, w.best ? `${w.best.board} ${w.best.level}` : '', HOW[w.best?.mode || w.mode], w.rows, new Date(w.day * 864e5).toISOString().slice(0, 10)]))].map((r) => r.map(cell).join(',')).join('\r\n')}`, 'text/csv');
  const undo = (next, msg) => { const was = classes(); keep(next); open = null; again(); toast(msg, { action: { label: 'Undo', run: () => { keep(was); again(); } } }); };
  $('#del', page).onclick = () => undo(group ? all.filter((s) => s.group !== group) : [], group ? `${group} deleted.` : 'All classes deleted.');
  $('#delone', page)?.addEventListener('click', () => undo(all.filter((s) => s !== one), `${one.name} deleted.`));
  return 'For teachers';
}
const T = { aim: 'Aim', iv: 'Independent variable', dv: 'Dependent variable', method: 'Method', analysis: 'Analysis', conclusion: 'Conclusion', evaluation: 'Evaluation', refs: 'References' };
function student(s, by) {
  return `<div class="student"><div class="cls-head"><h3>${esc(s.name)}</h3><span class="muted">Sent ${when(s.at)}</span><button type="button" class="btn sm danger" id="delone">Delete this student</button></div>${s.work.map((w) => `<details class="brief"><summary>${esc(by[w.id].title)} ${score(w.best)}</summary>
    <p>${w.best ? `${w.best.skills} of ${w.best.of} skills secure, marked for ${w.best.board} ${w.best.level}, done ${HOW[w.best.mode]}.` : `Not marked yet. ${w.rows} reading${w.rows === 1 ? '' : 's'} recorded.`}</p>${w.texts && Object.keys(w.texts).length ? Object.entries(w.texts).map(([k, t]) => `<h4>${T[k]}</h4><p class="written">${esc(t)}</p>`).join('') : '<p class="muted">No write-up was sent.</p>'}</details>`).join('')}</div>`;
}

// ------------------------------------------------- privacy, safety, terms
const ISSUES = 'https://github.com/Tha0ms/virtual-physics-lab/issues';
const doc = (title, body) => `<article class="wrap doc"><h1>${title}</h1>${body}<p class="muted">Last updated 20 December 2026</p></article>`;

export async function privacyPage(page) {
  page.innerHTML = doc('Privacy', `<p class="lead">The short version: you don’t need an account, and we don’t track you. Without one, your work stays on your own device. With one, it’s also saved online under a username, and we never learn your name or email address.</p>
    <h2>What gets saved, and where</h2><p>Your browser saves your work on the device you’re using, so it’s there when you come back. That includes your experiments, results, risk assessments, write-ups and marks, your exam board, the name and class you type if you send work to a teacher, your scores, rivals you add, and any feedback notes you save for later. This is called local storage. Unless you sign in, it isn’t sent to us and we can’t see it.</p>
    <h2>If you make an account</h2><p>Accounts are optional and for people aged 13 or over. You can sign in with Google or with an email address and password.</p>
    <p><b>With Google</b>, we ask only for an anonymous ID, so it doesn’t give us your name, email address or photo. Google will know that you signed in here, and its <a href="https://policies.google.com/privacy" rel="noopener noreferrer">privacy policy</a> covers that.</p>
    <p><b>With an email address</b>, your browser scrambles the address and your password before sending them. We store scrambled copies that let us recognise you, not the originals. This means we can’t email you, so keep the recovery code you’re given in case you forget your password.</p>
    <p>We store that scrambled sign-in information, your username, when you joined and last visited, and your saved work: experiments, results, risk assessments, write-ups, marks, scores, which revision questions you got right, labs you’ve saved, the rivals you’ve added and a few settings. We use it only to save your work and bring it to your other devices. We don’t save the name or class you type for a teacher, a teacher’s class lists or your sandbox.</p>
    <p>It’s stored with Cloudflare in western Europe. Other people can only see your username and scores on the leaderboard, as explained below. The people who run the site could, but would only look to fix a problem. Please don’t use your real name as a username or put personal details in your write-ups. We delete accounts that haven’t been used for 18 months, and you can delete yours at any time from <a href="#/account">your account</a>. Deleted data can stay in Cloudflare’s backups for up to 7 days.</p>
    <h2>The weekly mystery</h2><p>If you enter, we keep your answer, how close it was and when you sent it. Other people who are signed in can see your username and how close you were, unless you hide yourself on the leaderboard. Your entries go if you delete your account.</p>
    <h2>Labs you share</h2><p>When you copy a link to a lab, the whole lab is inside the link. We don’t get a copy, and it doesn’t include your username or the lab’s name. Anyone with the link can open it.</p><p>You can also choose to share a lab you’ve made on the community page. Anyone can then see its title, description and contents, with your username. We check each one before it appears, and people can report one they’re worried about. You can remove yours at any time, and they go if you delete your account. We keep which labs you’ve liked or reported so that each person counts once.</p>
    <h2>Counting visits</h2><p>We keep daily totals so we know whether the site is helping: how many times it’s opened, which site or link people came from, whether they’re on a phone, tablet or computer, which practicals and pages are opened, and how many accounts are made from each source. These are only totals, such as “34 visits from TikTok”. They aren’t linked to you or your account, and we don’t store anything on your device to make them. If your browser sends a “do not track” or “global privacy control” signal, we don’t count you. To leave their own visits out, the person who runs the site has a scrambled copy of their own internet address saved. Yours is compared with it and then forgotten.</p>
    <p>The person who runs the site can also see a list of usernames with joining dates, last visits and scores.</p>
    <h2>The live count</h2><p>The home page shows roughly how many people are here. While a page is open it checks in every couple of minutes with a random number, which is thrown away when you leave. It isn’t linked to you, your account or your device.</p>
    <h2>What we don’t do</h2><ul class="plain"><li>We never ask for your name, and we never see your email address or password.</li><li>No adverts, and no tracking of what any one person does. The only cookie we set keeps you signed in, and you only get it if you sign in.</li><li>No messages between users, and no profile pages.</li><li>We don’t sell information, or share it with advertisers.</li></ul>
    <h2>Sending work to a teacher</h2><p>If you choose to, you can make a code or file with your marks in it, and your write-ups if you tick that box. It only goes where you send it. Use initials if that’s all your teacher needs. The code isn’t encrypted, so only give it to your teacher.</p>
    <h2>The leaderboard</h2><p>If you have an account and some points, people who are signed in can see your username, points, number of practicals marked, accuracy and best scale race. They can’t see your work. To hide yourself, untick “Show me on the leaderboard” under the board. A challenge link shows your username and race score to whoever you send it to.</p>
    <h2>Giving feedback</h2><p>Nothing is sent until you press Send. We then store your note, the date and the page you were on. If you leave the box ticked, we also store the details shown there, such as your browser and screen size, so we can find the problem. We don’t store your name or IP address with it, and the form won’t send an email address or phone number it spots. Please leave out anything else that could identify you or someone else.</p><p>We use notes only to fix and improve the site. Only the people who make it can read them, with the help of an AI assistant. They’re stored with Cloudflare in western Europe and deleted after a year. Because they have no name on them, we usually can’t tell which one is yours, but describe it to us and we’ll delete it if we can find it.</p>
    <h2>For teachers and schools</h2><p>Codes you add are saved only in your browser. We never receive them. Once you collect them, your school decides how they’re used and is responsible for them under UK data protection law. Use a device only you log in to, and delete classes you no longer need.</p>
    <h2>The company that hosts this site</h2><p>The site is hosted by Cloudflare. Like any web host, it receives your IP address when your browser loads a page, and it uses that to run and protect the service. Cloudflare is based in the United States. Its <a href="https://www.cloudflare.com/privacypolicy/" rel="noopener noreferrer">privacy policy</a> explains more. Our old address is hosted by GitHub, which has its own <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement" rel="noopener noreferrer">privacy statement</a>.</p>
    <h2>Your choices</h2><p>You can download a copy of everything saved in this browser, or delete it, whenever you like. It also goes if you clear your browser’s data. On a shared computer, delete it or sign out when you’ve finished. If you’re signed in, deleting it here leaves your account alone. To delete what’s saved online, go to <a href="#/account">your account</a>.</p>
    <div class="row"><button type="button" class="btn" id="dl">Download a copy</button><button type="button" class="btn danger" id="wipe">Delete everything</button></div>
    <h2>Questions</h2><p>Use the <button type="button" class="link" data-feedback>feedback box</button>. We can’t reply to it, so if you need an answer, ask on our <a href="${ISSUES}" rel="noopener noreferrer">project page</a>. Anyone can read what’s posted there, so don’t include personal details. If you’re under 18, ask an adult to help. In the UK you can also contact the <a href="https://ico.org.uk/" rel="noopener noreferrer">Information Commissioner’s Office</a>.</p>`);
  ownData(page);
  return 'Privacy';
}

export async function safetyPage(page) {
  page.innerHTML = doc('Safety', `<p class="lead">This is a simulation. It’s good practice, but it doesn’t make you ready to do an experiment without a teacher.</p>
    <h2>Don’t try these at home</h2><p>Several practicals here use lasers, radioactive sources, boiling water, heavy masses, glass under pressure or electrical supplies. Only do them in a school or college lab, with a qualified teacher.</p>
    <h2>In a real lab</h2><ul class="plain"><li>Follow your teacher’s instructions and your school’s own risk assessment. They come before anything on this site.</li><li>The risk assessments here are for learning how to write one. They don’t cover your lab, your equipment or your class.</li><li>Tell a teacher straight away about any accident, breakage or spill.</li></ul>
    <h2>Flickering and movement</h2><p>The ripple tank and oscilloscope show moving stripes and waves, and the view moves as you walk around. If you have photosensitive epilepsy or get motion sickness, take care. Turn on “reduce motion” in your device’s settings and the lab will cut down on animation.</p>
    <h2>Your wellbeing</h2><p>There’s no chat here and nobody can contact you through this site. If something online worries you, talk to an adult you trust, or <a href="https://www.childline.org.uk/" rel="noopener noreferrer">Childline</a> on 0800 1111.</p>`);
  return 'Safety';
}

export async function termsPage(page) {
  page.innerHTML = doc('Terms of use', `<p class="lead">Free to use, for learning. Please read the parts about marks and safety.</p>
    <h2>Marks</h2><p>Marks and feedback are worked out by a program that looks for key ideas. They’re practice, not official marks, and they can be wrong. Only your teacher or exam board can give you a real mark or a practical endorsement.</p>
    <h2>Exam boards</h2><p>This site isn’t connected with, or approved by, AQA, Pearson Edexcel or OCR. Their names are used only to say which course a practical matches. Check your own specification for the official requirements, as they can change.</p>
    <h2>Accuracy</h2><p>We try to get the physics right, but the apparatus is simplified and some readings are calculated. If you find a mistake, please <button type="button" class="link" data-feedback>tell us</button>.</p>
    <h2>Accounts</h2><p>You need to be 13 or over to have an account. Choose a username that isn’t rude, isn’t your real name and doesn’t pretend to be someone else. We may remove accounts that break these rules.</p>
    <h2>Sharing labs</h2><p>Only share labs you made yourself. Don’t include anything rude, unkind, unsafe or off topic, and leave out real names, schools, links and contact details. We check labs before they appear, and may remove any that break these rules. You still own what you share, but you let other people open it and make their own versions.</p>
    <h2>Your work</h2><p>What you write is yours. It’s saved in your browser, and online if you sign in. Keep your own copy of anything important, because we can’t promise to get it back if it’s lost.</p>
    <h2>Fair use</h2><p>Don’t use the site to break the law, to upset anyone, or to pass off someone else’s work as your own.</p>
    <h2>Responsibility</h2><p>The site is provided free and as it is, and it may sometimes be unavailable. Nothing here limits any rights you have by law.</p>
    <h2>Accessibility</h2><p>Pages, forms and tables are built to work with a keyboard and a screen reader, though we haven’t tested every one. The 3D bench relies on sight, so parts of it won’t work for everyone. The written methods, results tables and write-ups don’t need it.</p>`);
  return 'Terms';
}
