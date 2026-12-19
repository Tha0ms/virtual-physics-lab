// Small helpers shared by every screen.
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** 4.86e-7 as 4.86 × 10⁻⁷. */
export const sci = (html) => String(html ?? '').replace(/(\d)e([+-]?)(\d+)/g, (_, d, s, n) => `${d} × 10<sup>${s === '-' ? '−' : ''}${n}</sup>`);
export const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
/** The real site has a server for feedback, accounts and the live count. Copies elsewhere do without. */
export const ONLINE = /(^|\.)ohmworklab\.pages\.dev$/.test(location.hostname);
/** This browser's storage. online.js listens for changes, unless they are quiet. */
export const store = {
  changed: null,
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v, quiet) => { try { if (localStorage.getItem(k) === v) return; localStorage.setItem(k, v); } catch { return; /* storage full or blocked */ } if (!quiet) store.changed?.(k); },
  remove: (k, quiet) => { try { if (localStorage.getItem(k) === null) return; localStorage.removeItem(k); } catch { return; /* blocked */ } if (!quiet) store.changed?.(k); },
};

/**
 * Update el's contents to match some HTML, changing only what is different. Pictures don't reload,
 * and focus, scroll position, open sections and half-typed numbers all survive.
 * Elements marked data-keep (and canvases) are filled in by other code and left alone.
 */
export function morph(el, html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  syncKids(el, t.content);
}
const alike = (a, b) => a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.type === b.type && a.dataset.c === b.dataset.c));
function syncKids(from, to) {
  const want = [...to.childNodes];
  want.forEach((w, i) => {
    const have = from.childNodes[i];
    if (!have) from.append(w); else if (alike(have, w)) sync(have, w); else have.replaceWith(w);
  });
  while (from.childNodes.length > want.length) from.lastChild.remove();
}
function sync(a, b) {
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeName === 'CANVAS') return;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && !(name === 'open' && a.nodeName === 'DETAILS')) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value && !(name === 'open' && a.nodeName === 'DETAILS')) a.setAttribute(name, value);
  if (a.nodeName === 'INPUT') {
    if (a.type === 'checkbox') a.checked = b.hasAttribute('checked');
    else if (a !== document.activeElement && a.value !== b.value) a.value = b.value;
  }
  if (a.nodeName === 'OPTION' && b.hasAttribute('selected')) a.selected = true;
  if (!a.hasAttribute('data-keep')) syncKids(a, b);
}

let timer;
/** Brief message at the bottom of the screen, optionally with one action (e.g. Undo). */
export function toast(msg, { ms = 3600, action } = {}) {
  const t = $('#toast');
  t.textContent = msg;
  if (action) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = action.label;
    b.onclick = () => { t.hidden = true; action.run(); };
    t.append(b);
  }
  t.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { t.hidden = true; }, action ? 8000 : ms);
}

/** Saved work on a practical, or null. */
export const savedWork = (id) => parse(store.get(`vpl-prac-${id}`));
/** Has the student actually done anything in it? */
export const started = (s) => !!s && s.mode !== 'demo' && (s.index > 0 || (s.bench?.items?.length || 0) > 0 || (s.rows || []).some((r) => Object.keys(r).length));

export const picture = (id, kind = 'p', alt = '') => `<img src="img/${kind}/${id}.webp" alt="${esc(alt)}" loading="lazy" decoding="async">`;
// a picture that fails to load is removed rather than shown broken
document.addEventListener('error', (e) => { if (e.target.nodeName === 'IMG') e.target.remove(); }, true);

export const MODES = [
  { id: 'demo', name: 'Watch', text: 'See it done one step at a time, from setting up to working out the answer.' },
  { id: 'guided', name: 'Guided', text: 'Do it yourself, with each step checked as you go and hints if you get stuck.' },
  { id: 'independent', name: 'Independent', text: 'Just the aim, the kit and a results table. Check your set-up when you are ready.' },
];
