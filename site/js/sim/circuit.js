// DC / transient circuit solver (modified nodal analysis with Norton sources).
// Elements: R, V (source with internal resistance), D (diode), C (capacitor), LAMP, I (current probe source).

const VT = 0.02585, NVT = 1.8 * VT;
/** A diode at pd v: its current, and how steeply that is rising. Past 5 A the curve carries on as a straight line, so the numbers can't run away. */
function diode(e, v) {
  const Is = e.Is || 1e-12, x = v - (e.shift || 0), top = NVT * Math.log(5 / Is), u = Math.min(x, top), k = Is * Math.exp(u / NVT), g = k / NVT;
  return { i: k - Is + g * (x - u), g };
}

export function solveCircuit(nodeCount, elements, dt) {
  const n = nodeCount;
  if (n === 0) return { V: [], ok: true };
  let V = new Float64Array(n);
  // initial guesses for nonlinear elements
  for (const e of elements) {
    if (e.type === 'D') e._vd = e._vd ?? 0.6 + (e.shift || 0);
    if (e.type === 'LAMP') e._R = e._R ?? e.Rcold;
  }
  let ok = true;
  for (let iter = 0; iter < 40; iter++) {
    const G = Array.from({ length: n }, () => new Float64Array(n));
    const I = new Float64Array(n);
    const stamp = (a, b, g) => {
      if (a >= 0) G[a][a] += g;
      if (b >= 0) G[b][b] += g;
      if (a >= 0 && b >= 0) { G[a][b] -= g; G[b][a] -= g; }
    };
    const inject = (a, b, i) => { if (a >= 0) I[a] -= i; if (b >= 0) I[b] += i; }; // current i flowing a -> b through element
    for (let k = 0; k < n; k++) G[k][k] += 1e-9; // leak to ground: keeps floating parts solvable
    G[0][0] += 1e-3; // reference
    for (const e of elements) {
      switch (e.type) {
        case 'R': stamp(e.a, e.b, 1 / Math.max(e.R, 1e-6)); break;
        case 'V': { const g = 1 / Math.max(e.r, 1e-4); stamp(e.p, e.n, g); inject(e.n, e.p, e.V * g); break; }
        case 'LAMP': stamp(e.a, e.b, 1 / e._R); break;
        case 'C': {
          const g = e.C / Math.max(dt, 1e-5);
          stamp(e.a, e.b, g); inject(e.b, e.a, g * e.v0); // companion: I = g(v - v0)
          break;
        }
        case 'D': {
          const { i, g } = diode(e, e._vd), gd = Math.max(g, 1e-12);
          stamp(e.a, e.b, gd + 1e-9);
          inject(e.a, e.b, i - gd * e._vd);
          break;
        }
        default: break;
      }
    }
    const x = gauss(G, I);
    if (!x) { ok = false; break; }
    const prev = V;
    V = x;
    // update nonlinear guesses
    let maxChange = 0;
    for (let k = 0; k < n; k++) maxChange = Math.max(maxChange, Math.abs(V[k] - prev[k]));
    let nonlinear = false;
    for (const e of elements) {
      if (e.type === 'D') {
        nonlinear = true;
        const vd = (e.a >= 0 ? V[e.a] : 0) - (e.b >= 0 ? V[e.b] : 0);
        const step = Math.max(-0.25, Math.min(0.1, vd - e._vd));
        e._vd += step;
      } else if (e.type === 'LAMP') {
        nonlinear = true;
        const v = Math.abs((e.a >= 0 ? V[e.a] : 0) - (e.b >= 0 ? V[e.b] : 0));
        const target = e.Rcold + (e.Rhot - e.Rcold) * Math.min(1.3, v / e.Vrated) ** 0.8;
        e._R = 0.5 * e._R + 0.5 * target;
      }
    }
    if (!nonlinear || (iter > 2 && maxChange < 1e-7)) break;
  }
  return { V, ok };
}

function gauss(A, b) {
  const n = b.length;
  const M = A.map((row, i) => { const r = new Float64Array(n + 1); r.set(row); r[n] = b[i]; return r; });
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
    if (Math.abs(M[p][c]) < 1e-18) return null;
    [M[c], M[p]] = [M[p], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      if (!f) continue;
      for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
    }
  }
  const x = new Float64Array(n);
  for (let r = n - 1; r >= 0; r--) {
    let s = M[r][n];
    for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
    x[r] = s / M[r][r];
  }
  return x;
}

/** Current through an element (a -> b, or out of + for sources) given node voltages. */
export function elementCurrent(e, V) {
  const va = (i) => (i >= 0 ? V[i] : 0);
  switch (e.type) {
    case 'R': return (va(e.a) - va(e.b)) / Math.max(e.R, 1e-6);
    case 'LAMP': return (va(e.a) - va(e.b)) / e._R;
    case 'V': return (e.V - (va(e.p) - va(e.n))) / Math.max(e.r, 1e-4);
    case 'C': return (e.C / Math.max(e._dt, 1e-5)) * ((va(e.a) - va(e.b)) - e.v0);
    case 'D': return diode(e, va(e.a) - va(e.b)).i;
    default: return 0;
  }
}
