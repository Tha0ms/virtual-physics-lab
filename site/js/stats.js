// How well a student is doing: points, accuracy, streaks and rank. Kept in this browser, and in their account if they sign in.
import { store, parse } from './ui.js';
import { mine } from './progress.js';
import { workPoints, otherPoints, faultPoints, examPoints } from './points.js';
import { ALL_IDS } from './practicals/specs.js';

const KEY = 'vpl-stats', today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export function raw() { const s = parse(store.get(KEY)) || {}; return { reads: 0, first: 0, races: 0, wins: 0, best: null, ...s, faults: s.faults && typeof s.faults === 'object' && !Array.isArray(s.faults) ? s.faults : {}, exams: s.exams && typeof s.exams === 'object' && !Array.isArray(s.exams) ? s.exams : {}, mystery: s.mystery && typeof s.mystery === 'object' && !Array.isArray(s.mystery) ? s.mystery : {}, days: Array.isArray(s.days) ? s.days : [] }; }
const keep = (s) => store.set(KEY, JSON.stringify(s));
/** A reading was checked and is right: was it right first time? */
export function readScale(first) { const s = raw(); s.reads += 1; if (first) s.first += 1; keep(s); }
/** Something was done today. */
export function showUp() { const s = raw(), d = today(); if (s.days.at(-1) === d) return; s.days = [...s.days, d].slice(-400); keep(s); }
export const quicker = (a, b) => !b || a.score > b.score || (a.score === b.score && a.ms < b.ms);
export function raced(result, won) { const s = raw(), record = quicker(result, s.best); s.races += 1; if (won) s.wins += 1; if (record) s.best = result; keep(s); showUp(); return record; }

/** A fault was fixed. r: [milliseconds, hints]. No hints beats any time with one. */
export const better = (a, b) => !b || (!!a[1] === !!b[1] ? a[0] < b[0] : !a[1]);
export function fixed(id, r) { const s = raw(), was = faultPoints(s.faults), record = better(r, s.faults?.[id]); if (record) s.faults = { ...s.faults, [id]: r }; keep(s); showUp(); return { record, gained: faultPoints(s.faults) - was }; }

/** A practical exam was handed in. x: [marked for you, out of, total, out of]. The best one is kept. */
export const higher = (a, b) => !b || a[2] / a[3] > b[2] / b[3];
export function sat(id, x) { const s = raw(), was = examPoints(s.exams, ALL_IDS), old = s.exams[id], record = higher(x, old); if (record) s.exams = { ...s.exams, [id]: x }; keep(s); showUp(); return { record: record && !!old, gained: examPoints(s.exams, ALL_IDS) - was }; }
/** Points the server gave for a week's mystery. */
export function solved(week, pts) { const s = raw(); if (s.mystery[week] === pts) return; s.mystery = { ...s.mystery, [week]: pts }; keep(s); showUp(); }

export function stats() {
  const s = raw(), work = mine(), marked = work.filter((w) => w.best), d = s.days;
  let streak = 0; for (let day = d.at(-1), i = d.length - 1; i >= 0 && d[i] === day && day >= today() - 1 - streak; i--, day--) streak += 1;
  return { points: marked.reduce((t, w) => t + workPoints(w.best), 0) + otherPoints(s.first, s.best?.score || 0) + faultPoints(s.faults) + examPoints(s.exams, ALL_IDS) + Object.values(s.mystery).reduce((t, n) => t + (Number.isInteger(n) && n > 0 && n <= 30 ? n : 0), 0), started: work.length, marked: marked.length, full: marked.filter((w) => w.best.mark === 6).length, mean: marked.length ? marked.reduce((t, w) => t + w.best.mark, 0) / marked.length : 0, reads: s.reads, first: s.first, accuracy: s.reads ? Math.round((s.first / s.reads) * 100) : null, streak, races: s.races, wins: s.wins, best: s.best };
}
const RANKS = [[0, 'Quark'], [60, 'Proton'], [200, 'Atom'], [500, 'Molecule'], [1000, 'Crystal'], [2000, 'Comet'], [3500, 'Planet'], [5500, 'Star'], [8000, 'Galaxy']];
export function rank(points) { const i = RANKS.findLastIndex(([n]) => points >= n), next = RANKS[i + 1]; return { name: RANKS[i][1], next: next?.[1], need: next ? next[0] - points : 0, k: next ? (points - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 }; }

/** Rivals are the usernames someone has starred on the leaderboard. */
export const NAME = /^[A-Za-z][A-Za-z0-9_]{2,19}$/;
export const rivals = () => { const r = parse(store.get('vpl-rivals')); return Array.isArray(r) ? r.filter((x) => typeof x === 'string' && NAME.test(x)).slice(0, 50) : []; };
export function setRival(name, on) { const r = rivals().filter((x) => x.toLowerCase() !== name.toLowerCase()); if (on) r.unshift(name); store.set('vpl-rivals', JSON.stringify(r.slice(0, 50))); }
export const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
