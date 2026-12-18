// Small helpers shared by every screen.
export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const parse = (s) => { try { return JSON.parse(s); } catch { return null; } };
export const store = {
  get: (k) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage full or blocked */ } },
  remove: (k) => { try { localStorage.removeItem(k); } catch { /* blocked */ } },
};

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
export const started = (s) => !!s && (s.index > 0 || (s.bench?.items?.length || 0) > 0 || (s.rows || []).some((r) => Object.keys(r).length));

export const picture = (id, kind = 'p', alt = '') => `<img src="img/${kind}/${id}.webp" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.remove()">`;

export const MODES = [
  { id: 'demo', name: 'Demo', text: 'Watch the lab set everything up and take the readings.' },
  { id: 'guided', name: 'Guided', text: 'Do it yourself, one step at a time. Each step is checked as you go, with hints if you get stuck.' },
  { id: 'independent', name: 'Independent', text: 'Just the aim, the kit and a results table. Check your set-up when you are ready.' },
];
