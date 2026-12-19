// How well a student is doing: points, accuracy and streaks, plus nicknames and the codes rivals swap.
// All of it is worked out and kept in this browser. Nicknames come from a list, so nobody types a real name.
import { store, parse } from './ui.js';
import { mine } from './progress.js';

export const ADJ = 'Atomic Magnetic Quantum Kinetic Elastic Static Cosmic Solar Lunar Orbital Turbo Electric Sonic Thermal Nuclear Laminar Resonant Polar Radiant Stellar Inert Viscous Buoyant Optical Galactic Neutral Charged Isobaric Harmonic Relative'.split(' ');
export const NOUN = 'Otter Badger Falcon Gecko Panda Walrus Lynx Puffin Beetle Moose Squid Heron Ferret Yak Narwhal Toucan Hedgehog Penguin Llama Raccoon Mantis Dolphin Koala Osprey Axolotl Wombat Pangolin Stoat Marlin Capybara'.split(' ');
const whole = (v, max) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0; };
const roll = () => [Math.floor(Math.random() * ADJ.length), Math.floor(Math.random() * NOUN.length)];
export const nickname = ([a, b]) => `${ADJ[whole(a, ADJ.length - 1)]} ${NOUN[whole(b, NOUN.length - 1)]}`;
export function myName(again = false) {
  let n = parse(store.get('vpl-nick'));
  if (again || !Array.isArray(n) || n.length !== 2) { n = roll(); store.set('vpl-nick', JSON.stringify(n)); }
  return [whole(n[0], ADJ.length - 1), whole(n[1], NOUN.length - 1)];
}

// ----------------------------------------------------------------- tallies
const KEY = 'vpl-stats', today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
export function raw() { const s = parse(store.get(KEY)) || {}; return { reads: 0, first: 0, races: 0, wins: 0, best: null, ...s, days: Array.isArray(s.days) ? s.days : [] }; }
const keep = (s) => store.set(KEY, JSON.stringify(s));
/** A reading was checked and is right: was it right first time? */
export function readScale(first) { const s = raw(); s.reads += 1; if (first) s.first += 1; keep(s); }
/** Something was done today. */
export function showUp() { const s = raw(), d = today(); if (s.days.at(-1) === d) return; s.days = [...s.days, d].slice(-400); keep(s); }
export const quicker = (a, b) => !b || a.score > b.score || (a.score === b.score && a.ms < b.ms);
export function raced(result, won) { const s = raw(), record = quicker(result, s.best); s.races += 1; if (won) s.wins += 1; if (record) s.best = result; keep(s); showUp(); return record; }

/** Points: 10 a mark and 5 a secure skill, half as much again if done independently. 2 for each reading right first time, 10 for each in your best race. */
export function stats() {
  const s = raw(), work = mine(), marked = work.filter((w) => w.best);
  const lab = marked.reduce((t, w) => t + Math.round((w.best.mark * 10 + w.best.skills * 5) * (w.best.mode === 'independent' ? 1.5 : 1)), 0), d = s.days;
  let streak = 0; for (let day = d.at(-1), i = d.length - 1; i >= 0 && d[i] === day && day >= today() - 1 - streak; i--, day--) streak += 1;
  return { points: lab + Math.min(300, s.first * 2) + (s.best ? s.best.score * 10 : 0), started: work.length, marked: marked.length, full: marked.filter((w) => w.best.mark === 6).length, mean: marked.length ? marked.reduce((t, w) => t + w.best.mark, 0) / marked.length : 0, reads: s.reads, first: s.first, accuracy: s.reads ? Math.round((s.first / s.reads) * 100) : null, streak, races: s.races, wins: s.wins, best: s.best };
}
const RANKS = [[0, 'Quark'], [60, 'Proton'], [200, 'Atom'], [500, 'Molecule'], [1000, 'Crystal'], [2000, 'Comet'], [3500, 'Planet'], [5500, 'Star'], [8000, 'Galaxy']];
export function rank(points) { const i = RANKS.findLastIndex(([n]) => points >= n), next = RANKS[i + 1]; return { name: RANKS[i][1], next: next?.[1], need: next ? next[0] - points : 0, k: next ? (points - RANKS[i][0]) / (next[0] - RANKS[i][0]) : 1 }; }

// ------------------------------------------------------------------ rivals
/** Everything in a rival code is a number from a short list, so there is nothing personal in it and nothing to be rude with. */
const FIELDS = [[ADJ.length - 1], [NOUN.length - 1], [20000], [60], [100], [10], [999999]];
const sum = (n) => n.reduce((t, v, i) => (t * 31 + v * (i + 7)) % 9973, 17);
export function myCode() { const s = stats(), n = [...myName(), s.points, s.marked, s.accuracy ?? 0, s.best?.score ?? 0, s.best?.ms ?? 0]; return `OHM-${[...n, sum(n)].map((x) => x.toString(36)).join('-')}`.toUpperCase(); }
export function readCode(t) {
  const m = String(t).toUpperCase().match(/OHM((?:-[0-9A-Z]{1,5}){8})(?![0-9A-Z-])/); if (!m) return null;
  const n = m[1].slice(1).split('-').map((x) => parseInt(x, 36)), check = n.pop();
  if (check !== sum(n) || n.some((v, i) => v > FIELDS[i][0])) return null;
  return { nick: [n[0], n[1]], points: n[2], marked: n[3], accuracy: n[4], best: n[5] ? { score: n[5], ms: n[6] } : null, at: Date.now() };
}
export const rivals = () => { const r = parse(store.get('vpl-rivals')); return Array.isArray(r) ? r.filter((x) => Array.isArray(x?.nick)) : []; };
export const saveRivals = (r) => store.set('vpl-rivals', JSON.stringify(r.slice(0, 60)));
export function addRival(r) { const all = rivals(), i = all.findIndex((x) => x.nick.join() === r.nick.join()); if (i < 0) all.push(r); else all[i] = { ...all[i], ...r }; saveRivals(all); }
export const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
