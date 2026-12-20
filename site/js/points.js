// How points are worked out. The page and the server both use this file, so they always agree.
const whole = (v, max) => { const n = Math.round(+v); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0; };
/** 10 a mark and 5 a secure skill, half as much again if done independently. */
export const workPoints = (b) => Math.round((whole(b.mark, 6) * 10 + whole(b.skills, 12) * 5) * (b.mode === 'independent' ? 1.5 : 1));
/** 2 for each reading right first time, up to 300, and 10 for each right answer in the best race. */
export const otherPoints = (first, race) => Math.min(300, whole(first, 1e6) * 2) + whole(race, 10) * 10;
/** Find the fault: what each one is worth. Half if a hint was used. */
export const FAULT_POINTS = { minus: 10, break: 10, zero: 10, voltmeter: 10, ammeter: 20, led: 20, dimmer: 20, meter: 20, scope: 20, drop: 20, nightlight: 30, bridge: 30, socket: 30 };
/** faults: { id: [milliseconds, hints used] }. */
export const faultPoints = (f) => Object.entries(FAULT_POINTS).reduce((t, [id, n]) => t + (Array.isArray(f?.[id]) && f[id][0] >= 1000 ? (f[id][1] ? n / 2 : n) : 0), 0);
