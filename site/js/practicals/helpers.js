// Shared helpers for writing practicals.
import * as THREE from 'three';

export const G = 9.81;
export const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
export const round = (v, step) => +(Math.round(v / step) * step).toFixed(6);

/** Horizontal distance between two items (or world points). */
export function dist(a, b) {
  const pa = a.isVector3 ? a : a.obj.getWorldPosition(new THREE.Vector3());
  const pb = b.isVector3 ? b : b.obj.getWorldPosition(new THREE.Vector3());
  return Math.hypot(pa.x - pb.x, pa.z - pb.z);
}

/** True if two terminals are wired together; returns a message otherwise. */
export function needWire(c, A, ta, B, tb, msg) {
  return c.joined(A, ta, B, tb) ? true : msg;
}

/** Run a chain of checks, returning the first problem or true. */
export function all(...checks) {
  for (const ch of checks) {
    const r = typeof ch === 'function' ? ch() : ch;
    if (r !== true) return r || false;
  }
  return true;
}

/** Wait until a condition is true (polling), with a timeout. */
export async function until(cond, ms = 8000) {
  const t0 = performance.now();
  while (!cond() && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 60));
}

/** Wait for an amount of simulated time (respects the time-speed setting). */
export async function simWait(c, seconds) {
  const t0 = c.w.t;
  await until(() => c.w.t - t0 >= seconds, seconds * 1000 + 15000);
}

export const fmt = (v, dp = 2) => (Number.isFinite(v) ? (+v.toFixed(dp)).toString() : '—');
