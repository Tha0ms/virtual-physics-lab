// The feedback box. On ohmworklab.pages.dev it sends notes to a private inbox (functions/feedback.js).
// Anywhere else, such as a copy on your own computer, notes can be copied or posted on the project's GitHub page.
// Notes are also kept in this browser, so a list can be built up and worked through later.
import { $, esc, store, parse, toast } from './ui.js';

const REPO = 'https://github.com/Tha0ms/virtual-physics-lab', KEY = 'vpl-notes', INBOX = /(^|\.)ohmworklab\.pages\.dev$/.test(location.hostname) ? '/feedback' : '';
const KINDS = [['bug', 'Something’s broken'], ['idea', 'I have an idea'], ['confusing', 'Something’s confusing'], ['physics', 'The physics looks wrong']];
const notes = () => { const n = parse(store.get(KEY)); return Array.isArray(n) ? n : []; };
const errors = [];
addEventListener('error', (e) => { if (e.message) errors.push(`${e.message} (${(e.filename || '').split('/').pop()}:${e.lineno})`); if (errors.length > 3) errors.shift(); });
addEventListener('unhandledrejection', (e) => { errors.push(String(e.reason?.message || e.reason).slice(0, 200)); if (errors.length > 3) errors.shift(); });

/** Where they are and what they're using: enough to find the problem, and nothing about who they are. */
function context() {
  const s = window.__session, lab = document.body.dataset.screen === 'lab', ua = navigator.userAgent;
  const browser = (ua.match(/(Edg|OPR|Firefox|CriOS|Chrome|Version)\/(\d+)/) || []).slice(1).join(' ').replace('Version', 'Safari').replace('Edg', 'Edge').replace('CriOS', 'Chrome'), system = (ua.match(/Android|iPhone|iPad|CrOS|Mac OS X|Windows|Linux/) || ['?'])[0];
  return [
    `Page: ${(location.hash || '#/').split('?')[0]}`,
    lab && s?.p && `Practical: ${s.p.title}, ${{ demo: 'Watch', guided: 'Guided', independent: 'Independent' }[s.mode]}, ${s.tab === 'method' ? `step ${s.index + 1} (${s.steps[s.index]?.title})` : `${s.tab} tab`}`,
    `Device: ${browser || 'unknown browser'}, ${system}, ${innerWidth} × ${innerHeight}${matchMedia('(pointer: coarse)').matches ? ', touch' : ''}${lab && window.__lab ? `, graphics ${['high', 'medium', 'low', 'lowest'][window.__lab.quality || 0]}` : ''}`,
    errors.length && `Errors: ${errors.join(' | ')}`,
  ].filter(Boolean).join('\n');
}
const where = () => context().split('\n').find((l) => l.startsWith('Practical:'))?.slice(11).split(',')[0] || ({ '': 'Home', practicals: 'Practicals', progress: 'My progress', leaderboard: 'Leaderboard', class: 'Teachers', sandbox: 'Sandbox' }[location.hash.replace(/^#\/?/, '').split(/[/?]/)[0]] || 'Website');
const asText = (n) => `[${KINDS.find(([k]) => k === n.kind)?.[1] || 'Feedback'}] ${n.where}\n${n.text}${n.about ? `\n${n.about}` : ''}`;
/** Posts are public, and many of the people here are under 18. */
const personal = (t) => (/[\w.+-]+@[\w-]+\.\w/.test(t) ? 'an email address' : /(?:\+?\d[\s-]?){10,}/.test(t) ? 'a phone number' : '');
const copy = async (t, said) => { try { await navigator.clipboard.writeText(t); toast(said); return true; } catch { toast('This browser won’t let us copy. Select the text and copy it yourself.'); return false; } };

let back = null;
export function closeFeedback() { const b = $('#feedback'); if (b.hidden) return; b.hidden = true; b.innerHTML = ''; back?.isConnected && back.focus?.(); }

export function openFeedback() {
  const box = $('#feedback'), about = context(), place = where();
  back = document.activeElement; box.hidden = false;
  const draw = () => {
    const saved = notes();
    $('.fb-saved', box).innerHTML = saved.length ? `<h3>Your notes on this device (${saved.length})</h3><ul>${saved.slice(0, 20).map((n, i) => `<li><span><b>${esc(n.where)}</b>${esc(n.text.slice(0, 140))}${n.text.length > 140 ? '…' : ''}</span><button type="button" class="close" data-drop="${i}" aria-label="Delete this note">&times;</button></li>`).join('')}</ul><button type="button" class="btn sm" data-all>Copy them all</button>` : '';
  };
  box.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="fb-title"><button type="button" class="close" data-shut aria-label="Close">&times;</button>
    <h2 id="fb-title">Tell us what to fix or add</h2>
    <form><fieldset class="kinds"><legend class="sr">What kind of feedback?</legend>${KINDS.map(([k, t], i) => `<label><input type="radio" name="kind" value="${k}" ${i ? '' : 'checked'}><span>${t}</span></label>`).join('')}</fieldset>
      <label for="fb-text">What happened, or what would you like?</label><textarea id="fb-text" name="text" rows="5" maxlength="3000" required placeholder="For example: the red line on the ruler jumps when I drag it."></textarea>
      <label class="tick"><input type="checkbox" name="about" checked><span>Add details that help us find the problem</span></label><pre>${esc(about)}</pre>
      <p class="fb-say" role="alert"></p>
      <div class="row">${INBOX ? '<button class="btn primary" value="send">Send it</button><button class="btn" value="copy">Copy it</button>' : '<button class="btn primary" value="copy">Copy it</button><button class="btn" value="post">Post it on GitHub</button>'}<button class="btn quiet" value="keep">Save for later</button></div>
      <p class="muted">${INBOX ? 'Only the people who make Ohmwork Lab can read it. We can’t reply, so leave out names, schools and contact details.' : 'Copy it and send it to whoever shared this site with you. Posting on GitHub is optional: posts are public and need an account, so leave out names, schools and contact details.'}</p></form>
    <div class="fb-saved"></div></div>`;
  draw();
  const form = $('form', box), say = $('.fb-say', box);
  form.about.onchange = () => { $('pre', box).hidden = !form.about.checked; };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const how = e.submitter?.value || (INBOX ? 'send' : 'copy'), text = form.text.value.trim();
    if (!text) { form.text.focus(); return; }
    const found = personal(text);
    if (found && (how === 'post' || how === 'send')) { say.textContent = `That has ${found} in it${how === 'post' ? ', and GitHub posts are public' : ''}. Take it out first.`; form.text.focus(); return; }
    const n = { kind: form.kind.value, where: place, text, about: form.about.checked ? about : '', at: Date.now() };
    const list = notes().filter((x) => x.text !== text); list.unshift(n); store.set(KEY, JSON.stringify(list.slice(0, 60)));
    if (how === 'send') {
      const b = e.submitter || $('[value=send]', form); b.disabled = true; say.textContent = '';
      const sent = await fetch(INBOX, { method: 'POST', body: JSON.stringify({ kind: n.kind, where: n.where, text: n.text, about: n.about }), credentials: 'omit', referrerPolicy: 'same-origin' }).then((r) => r.ok, () => false); // plain text, so no preflight
      b.disabled = false;
      if (sent) { store.set(KEY, JSON.stringify(notes().filter((x) => x.at !== n.at))); toast('Sent. Thank you.'); closeFeedback(); return; }
      say.textContent = 'That didn’t send. It’s saved on this device, so you can try again later or copy it.';
    } else if (how === 'post') {
      const title = `[${KINDS.find(([k]) => k === n.kind)[1]}] ${place}: ${text.replace(/\s+/g, ' ').slice(0, 70)}`;
      open(`${REPO}/issues/new?${new URLSearchParams({ title, body: `${text}${n.about ? `\n\n---\n${n.about}` : ''}` })}`, '_blank', 'noopener,noreferrer');
      toast('GitHub has opened in a new tab. Press its green button to post.'); closeFeedback();
    } else if (how === 'copy') await copy(asText(n), 'Copied.'); else { form.text.value = ''; toast('Saved on this device.'); }
    if (!box.hidden) draw();
  };
  box.onclick = async (e) => {
    if (e.target === box || e.target.closest('[data-shut]')) { closeFeedback(); return; }
    const d = e.target.closest('[data-drop]'); if (d) { const l = notes(); l.splice(+d.dataset.drop, 1); store.set(KEY, JSON.stringify(l)); draw(); }
    if (e.target.closest('[data-all]')) copy(notes().map(asText).join('\n\n'), 'All your notes are copied.');
  };
  form.text.focus();
}
