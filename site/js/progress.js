// Progress codes and classes, with no need for an account or a server.
// Everything here is kept in this browser. A student chooses to send their progress to a teacher as a code or a file,
// and the teacher's copy stays on the teacher's own device.
import { store, parse } from './ui.js';
import { ALL_IDS, BOARDS, LEVELS } from './practicals/specs.js';

const MODES = ['guided', 'independent'], TEXTS = ['aim', 'iv', 'dv', 'method', 'analysis', 'conclusion', 'evaluation', 'refs'];
const filled = (rows) => (Array.isArray(rows) ? rows : []).filter((r) => r && Object.values(r).some((v) => v !== '' && v != null)).length;
const whole = (v, max) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0; };
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u202a-\u202e\u2066-\u2069]/g, '').slice(0, max);

/** What this student has done: [{ id, at, mode, rows, best, texts }], the latest first. */
export function mine() {
  return ALL_IDS.map((id) => ({ id, s: parse(store.get(`vpl-prac-${id}`)) })).filter(({ s }) => s && s.mode !== 'demo' && (s.index > 0 || s.bench?.items?.length || filled(s.rows) || s.report?.best))
    .map(({ id, s }) => ({ id, at: s.at || 0, mode: MODES.includes(s.mode) ? s.mode : 'guided', rows: filled(s.rows), best: s.report?.best || null, texts: s.report || {} }))
    .sort((a, b) => b.at - a.at);
}

// ------------------------------------------------------------------ codes
const b64 = (u8) => { let s = ''; for (const b of u8) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function squash(u8, dir) {
  const s = new Blob([u8]).stream().pipeThrough(dir === 'in' ? new CompressionStream('deflate-raw') : new DecompressionStream('deflate-raw')), r = s.getReader(), parts = [];
  for (let size = 0; ;) { const { done, value } = await r.read(); if (done) break; size += value.length; if (size > 3e6) { r.cancel(); throw new Error('too big'); } parts.push(value); }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}
const day = (t) => Math.floor(t / 864e5);

/** A student's progress, small enough to paste. With write-ups it is longer, so it goes in a file. */
export async function pack(name, group, withTexts) {
  const data = { v: 1, n: text(name, 40), g: text(group, 30), t: Date.now(), p: mine().map((x) => {
    const b = x.best, row = [x.id, day(x.at), MODES.indexOf(x.mode), x.rows, b ? [b.mark, b.skills, b.of, BOARDS.indexOf(b.board), LEVELS.indexOf(b.level), MODES.indexOf(b.mode)] : 0];
    if (withTexts) row.push(Object.fromEntries(TEXTS.filter((k) => x.texts[k]).map((k) => [k, text(x.texts[k], 6000)])));
    return row;
  }) };
  return `VPL1.${b64(await squash(new TextEncoder().encode(JSON.stringify(data)), 'in'))}`;
}

/** Read every code in some pasted text or a file. Nothing in a code is trusted: each part is checked and tidied. */
export async function unpack(pasted) {
  const found = String(pasted).slice(0, 6e6).match(/VPL1\.[A-Za-z0-9_-]+/g) || [], out = [];
  let bad = 0;
  for (const code of found.slice(0, 300)) {
    try {
      const d = JSON.parse(new TextDecoder().decode(await squash(un64(code.slice(5)), 'out')));
      if (d.v !== 1 || !Array.isArray(d.p) || !text(d.n, 40).trim()) throw new Error('not ours');
      const work = d.p.slice(0, 80).filter((r) => Array.isArray(r) && ALL_IDS.includes(r[0])).map((r) => {
        const b = Array.isArray(r[4]) ? r[4] : null, w = r[5] && typeof r[5] === 'object' ? r[5] : null;
        return { id: r[0], day: whole(r[1], 60000), mode: MODES[whole(r[2], 1)], rows: whole(r[3], 99), best: b ? { mark: whole(b[0], 6), skills: whole(b[1], 12), of: whole(b[2], 12), board: BOARDS[whole(b[3], 2)], level: LEVELS[whole(b[4], 1)], mode: MODES[whole(b[5], 1)] } : null, texts: w ? Object.fromEntries(TEXTS.filter((k) => typeof w[k] === 'string').map((k) => [k, text(w[k], 6000)])) : null };
      });
      out.push({ name: text(d.n, 40).trim(), group: text(d.g, 30).trim() || 'No class', at: Math.min(Date.now(), whole(d.t, 4e12)), work });
    } catch { bad += 1; }
  }
  return { students: out, bad, found: found.length };
}

// ---------------------------------------------------------------- teacher
const KEY = 'vpl-classes';
export const classes = () => { const d = parse(store.get(KEY)); return Array.isArray(d?.students) ? d.students : []; };
/** Returns false if the browser wouldn't save it. */
export function keep(students) { const s = JSON.stringify({ students }); store.set(KEY, s); return store.get(KEY) === s; }
/** Add or update: the newest code from each person wins, but write-ups already received are kept. */
export function merge(incoming) {
  const all = classes(); let added = 0, updated = 0;
  for (const s of incoming) {
    const i = all.findIndex((x) => x.name.toLowerCase() === s.name.toLowerCase() && x.group.toLowerCase() === s.group.toLowerCase());
    if (i < 0) { all.push(s); added += 1; continue; }
    if (s.at < all[i].at) continue;
    for (const w of s.work) w.texts ||= all[i].work.find((o) => o.id === w.id)?.texts || null;
    all[i] = s; updated += 1;
  }
  return { ok: keep(all), added, updated };
}

// ---------------------------------------------------------------- set work
/** Work set by a teacher: just a class name, a list of practicals and a date. */
export const setLink = (group, ids, due) => `${location.origin}${location.pathname}#/set?${new URLSearchParams({ ...(group && { class: group }), p: ids.join(','), ...(due && { due }) })}`;
export function readSet(q) {
  const ids = String(q.p || '').split(',').filter((x) => ALL_IDS.includes(x)).slice(0, 30);
  return ids.length ? { group: text(q.class, 30), ids, due: /^\d{4}-\d\d-\d\d$/.test(q.due || '') ? q.due : '' } : null;
}

// --------------------------------------------------------------- own data
const ours = () => { try { return Object.keys(localStorage).filter((k) => k.startsWith('vpl-')); } catch { return []; } };
export const everything = () => JSON.stringify(Object.fromEntries(ours().map((k) => [k, parse(store.get(k)) ?? store.get(k)])), null, 1);
export const erase = () => { ours().forEach((k) => store.remove(k, true)); try { sessionStorage.clear(); } catch { /* blocked */ } dispatchEvent(new Event('erased')); };
export function download(name, body, type = 'text/plain') {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([body], { type }));
  a.href = url; a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
}
/** A cell for a spreadsheet, safe from being run as a formula. */
export const cell = (v) => { const t = String(v ?? ''); return `"${(/^[=+\-@\t\r]/.test(t) ? `'${t}` : t).replace(/"/g, '""')}"`; };
