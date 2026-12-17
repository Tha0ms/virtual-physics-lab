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

function niceStep(range, target = 5) {
  const raw = range / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

const trim = (v) => Number(v.toPrecision(6)).toString();

/** Draw points with an optional best-fit line. Axes include the origin unless fromOrigin is false. */
export function drawGraph(canvas, { points, xLabel, yLabel, fit, fromOrigin = true, extrapolate = false }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (!W || !H) return;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const pad = { l: 56, r: 14, t: 12, b: 42 };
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

  ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6878'; ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let x = X0; x <= X1 + 1e-9 * xStep; x += xStep) {
    ctx.beginPath(); ctx.moveTo(px(x), pad.t); ctx.lineTo(px(x), H - pad.b); ctx.stroke();
    ctx.fillText(trim(x), px(x), H - pad.b + 5);
  }
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = Y0; y <= Y1 + 1e-9 * yStep; y += yStep) {
    ctx.beginPath(); ctx.moveTo(pad.l, py(y)); ctx.lineTo(W - pad.r, py(y)); ctx.stroke();
    ctx.fillText(trim(y), pad.l - 6, py(y));
  }
  // axes (through zero where visible)
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 1.5;
  const ax = X0 <= 0 && X1 >= 0 ? px(0) : pad.l;
  const ay = Y0 <= 0 && Y1 >= 0 ? py(0) : H - pad.b;
  ctx.beginPath(); ctx.moveTo(ax, pad.t); ctx.lineTo(ax, H - pad.b); ctx.moveTo(pad.l, ay); ctx.lineTo(W - pad.r, ay); ctx.stroke();
  ctx.fillStyle = '#18222f'; ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(xLabel, (pad.l + W - pad.r) / 2, H - 4);
  ctx.save(); ctx.translate(13, (pad.t + H - pad.b) / 2); ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'middle'; ctx.fillText(yLabel, 0, 0); ctx.restore();

  if (!points.length) {
    ctx.fillStyle = '#7a8796'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Fill in the table to plot the graph', (pad.l + W) / 2, (pad.t + H - pad.b) / 2);
    return;
  }
  if (fit && points.length >= 2) {
    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b); ctx.clip();
    ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = 2;
    if (extrapolate) ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(px(X0), py(fit.intercept + fit.gradient * X0)); ctx.lineTo(px(X1), py(fit.intercept + fit.gradient * X1)); ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
  for (const [x, y] of points) {
    const cx = px(x), cy = py(y);
    ctx.beginPath(); ctx.moveTo(cx - 5, cy - 5); ctx.lineTo(cx + 5, cy + 5); ctx.moveTo(cx + 5, cy - 5); ctx.lineTo(cx - 5, cy + 5); ctx.stroke();
  }
}
