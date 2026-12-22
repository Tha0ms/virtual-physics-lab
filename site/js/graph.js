// A small scatter graph with a line of best fit, drawn on a canvas.

export function linearFit(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxx = 0, sxy = 0, syy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); syy += (ys[i] - my) ** 2; }
  const m = sxx ? sxy / sxx : 0;
  const r2 = sxx && syy ? (sxy * sxy) / (sxx * syy) : 1;
  return { gradient: m, intercept: my - m * mx, n, r2 };
}

/** What each row is a reading of. A name written once counts for the rows below it, until the next one. */
export function groupNames(rows, key) { let last = ''; return rows.map((r) => (last = String(r?.[key] ?? '').trim() || last)); }
/** Points split into lines, one for each name: [{ name, points, fit }]. fit is null where a curve is wanted. */
export function groupsOf(g, rows, values) {
  const names = groupNames(rows, g.split), out = new Map();
  values.forEach((v, i) => {
    const pt = [v[g.x], v[g.y]]; if (!pt.every(Number.isFinite)) return;
    const k = names[i].toLowerCase(); if (!out.has(k)) out.set(k, { name: names[i], points: [] }); out.get(k).points.push(pt);
  });
  return [...out.values()].map((o) => ({ ...o, fit: g.straight(o.name) && o.points.length > 1 ? linearFit(o.points.map((q) => q[0]), o.points.map((q) => q[1])) : null }));
}
export const INKS = ['#c0392b', '#a35a00', '#1c6e4a', '#5b3fa8', '#33404f'];

function niceStep(range, target = 5) {
  const raw = range / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

/** Adding up steps leaves zero as something like −5 × 10⁻¹⁷. */
const tidy = (v, step) => (Math.abs(v) < step * 1e-6 ? 0 : v);
const trim = (v) => Number(v.toPrecision(6)).toString();
const UP = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
/** Very large or small scales are labelled in powers of ten. */
const power = (a, b) => { const m = Math.max(Math.abs(a), Math.abs(b)); return m && (m < 0.005 || m >= 1e5) ? Math.floor(Math.log10(m)) : 0; };
const times = (n) => `×10${[...String(n)].map((c) => UP[c]).join('')}`;

/**
 * Draw points with an optional best-fit line. Axes include the origin unless fromOrigin is false.
 * For a canvas that isn't on the page, give its size. `shown` draws only the first few points and `line` (0 to 1)
 * only part of the line, so it can be plotted a bit at a time; `curve` joins the points smoothly instead.
 * `groups` (from groupsOf) gives several lines on one graph, each with its own colour, mark and name.
 */
export function drawGraph(canvas, { points, xLabel, yLabel, fit, fromOrigin = true, extrapolate = false, size, dpr = Math.min(window.devicePixelRatio || 1, 2), big = false, shown = points.length, line = 1, curve = false, groups = null }) {
  const [W, H] = size || [canvas.clientWidth, canvas.clientHeight];
  if (!W || !H) return;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const pad = big ? { l: 78, r: 18, t: 12, b: 58 } : { l: 56, r: 14, t: 12, b: 42 };
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  let x0 = Math.min(...xs, fromOrigin ? 0 : Infinity), x1 = Math.max(...xs, fromOrigin ? 0 : -Infinity);
  let y0 = Math.min(...ys, fromOrigin ? 0 : Infinity), y1 = Math.max(...ys, fromOrigin ? 0 : -Infinity);
  if (extrapolate && fit && fit.gradient) { // include the x-intercept
    const xi = -fit.intercept / fit.gradient;
    if (Number.isFinite(xi)) { x0 = Math.min(x0, xi); x1 = Math.max(x1, xi); y0 = Math.min(y0, 0); }
  }
  if (!points.length) { x0 = 0; x1 = 1; y0 = 0; y1 = 1; }
  if (x1 - x0 < 1e-12) { x1 += 1; x0 -= fromOrigin ? 0 : 1; }
  if (y1 - y0 < 1e-12) { y1 += 1; y0 -= fromOrigin ? 0 : 1; }
  const xr = x1 - x0, yr = y1 - y0;
  const xStep = niceStep(xr * 1.1), yStep = niceStep(yr * 1.1);
  const X0 = Math.floor((x0 - (x0 < 0 || !fromOrigin ? xr * 0.05 : 0)) / xStep) * xStep, X1 = Math.ceil((x1 + xr * 0.05) / xStep) * xStep;
  const Y0 = Math.floor((y0 - (y0 < 0 || !fromOrigin ? yr * 0.05 : 0)) / yStep) * yStep, Y1 = Math.ceil((y1 + yr * 0.05) / yStep) * yStep;
  const px = (x) => pad.l + ((x - X0) / (X1 - X0)) * (W - pad.l - pad.r);
  const py = (y) => H - pad.b - ((y - Y0) / (Y1 - Y0)) * (H - pad.t - pad.b);

  const ex = power(X0, X1), ey = power(Y0, Y1);
  ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6878'; ctx.font = `${big ? 16 : 11}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let x = X0; x <= X1 + 1e-9 * xStep; x += xStep) {
    ctx.beginPath(); ctx.moveTo(px(x), pad.t); ctx.lineTo(px(x), H - pad.b); ctx.stroke();
    ctx.fillText(trim(tidy(x, xStep) / 10 ** ex), px(x), H - pad.b + 5);
  }
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = Y0; y <= Y1 + 1e-9 * yStep; y += yStep) {
    ctx.beginPath(); ctx.moveTo(pad.l, py(y)); ctx.lineTo(W - pad.r, py(y)); ctx.stroke();
    ctx.fillText(trim(tidy(y, yStep) / 10 ** ey), pad.l - 6, py(y));
  }
  if (ex) { ctx.textAlign = 'right'; ctx.textBaseline = 'bottom'; ctx.fillText(times(ex), W - pad.r, H - 4); }
  if (ey) { ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillText(times(ey), pad.l + 6, pad.t); }
  // axes (through zero where visible)
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 1.5;
  const ax = X0 <= 0 && X1 >= 0 ? px(0) : pad.l;
  const ay = Y0 <= 0 && Y1 >= 0 ? py(0) : H - pad.b;
  ctx.beginPath(); ctx.moveTo(ax, pad.t); ctx.lineTo(ax, H - pad.b); ctx.moveTo(pad.l, ay); ctx.lineTo(W - pad.r, ay); ctx.stroke();
  ctx.fillStyle = '#18222f'; ctx.font = `600 ${big ? 19 : 12}px system-ui, sans-serif`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(xLabel, (pad.l + W - pad.r) / 2, H - 4);
  ctx.save(); ctx.translate(13, (pad.t + H - pad.b) / 2); ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'middle'; ctx.fillText(yLabel, 0, 0); ctx.restore();

  if (!points.length) {
    ctx.fillStyle = '#7a8796'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Fill in the table to plot the graph', (pad.l + W) / 2, (pad.t + H - pad.b) / 2);
    return;
  }
  if (groups) { several(ctx, groups, { px, py, big, shown, line, W, pad }); return; }
  if (fit && points.length >= 2 && line > 0) {
    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b); ctx.clip();
    ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = big ? 3 : 2;
    if (extrapolate) ctx.setLineDash([]);
    ctx.beginPath(); const Xe = X0 + (X1 - X0) * line; ctx.moveTo(px(X0), py(fit.intercept + fit.gradient * X0)); ctx.lineTo(px(Xe), py(fit.intercept + fit.gradient * Xe)); ctx.stroke();
    ctx.restore();
  }
  if (curve && points.length > 2 && line > 0) {
    const p = points.map(([x, y]) => [px(x), py(y)]);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, pad.l + (W - pad.l) * line, H); ctx.clip();
    ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = big ? 3 : 2;
    smooth(ctx, p);
    ctx.stroke(); ctx.restore();
  }
  const arm = big ? 7 : 5;
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = big ? 3 : 2;
  for (const [x, y] of points.slice(0, shown)) {
    const cx = px(x), cy = py(y);
    ctx.beginPath(); ctx.moveTo(cx - arm, cy - arm); ctx.lineTo(cx + arm, cy + arm); ctx.moveTo(cx + arm, cy - arm); ctx.lineTo(cx - arm, cy + arm); ctx.stroke();
  }
}

/** A smooth curve through points on the canvas. */
function smooth(ctx, p) {
  ctx.beginPath(); ctx.moveTo(...p[0]);
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [p[i - 1] || p[i], p[i], p[i + 1], p[i + 2] || p[i + 1]];
    ctx.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]);
  }
}
const MARKS = [
  (c, x, y, r) => { c.moveTo(x - r, y - r); c.lineTo(x + r, y + r); c.moveTo(x + r, y - r); c.lineTo(x - r, y + r); },
  (c, x, y, r) => { c.moveTo(x - r * 1.3, y); c.lineTo(x + r * 1.3, y); c.moveTo(x, y - r * 1.3); c.lineTo(x, y + r * 1.3); },
  (c, x, y, r) => { c.moveTo(x + r, y); c.arc(x, y, r, 0, 7); },
];
function several(ctx, groups, { px, py, big, shown, line, W, pad }) {
  let left = shown;
  groups.forEach((g, k) => {
    const ink = INKS[k % INKS.length], p = [...g.points].sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(([x, y]) => [px(x), py(y)]);
    ctx.strokeStyle = ctx.fillStyle = ink; ctx.lineWidth = big ? 3 : 2;
    if (line > 0 && p.length > 1) {
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, pad.l + (W - pad.l) * line, 1e4); ctx.clip(); ctx.globalAlpha = 0.75;
      if (g.fit) { const [a, b] = [Math.min(...g.points.map((q) => q[0])), Math.max(...g.points.map((q) => q[0]))]; ctx.beginPath(); for (const v of [a, b]) ctx.lineTo(px(v), py(g.fit.intercept + g.fit.gradient * v)); } else if (p.length > 2) smooth(ctx, p);
      ctx.stroke(); ctx.restore();
    }
    ctx.lineWidth = big ? 3 : 2; ctx.beginPath();
    for (const [x, y] of g.points.slice(0, Math.max(0, left))) MARKS[k % MARKS.length](ctx, px(x), py(y), big ? 7 : 4.5);
    ctx.stroke(); left -= g.points.length;
    // a key in the corner: the names, each with its mark
    const y = pad.t + (big ? 18 : 12) + k * (big ? 26 : 17), x = pad.l + (big ? 20 : 14);
    ctx.beginPath(); MARKS[k % MARKS.length](ctx, x, y, big ? 7 : 4.5); ctx.stroke();
    ctx.font = `600 ${big ? 18 : 12}px system-ui, sans-serif`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(g.name || 'Readings', x + (big ? 14 : 10), y);
  });
}
