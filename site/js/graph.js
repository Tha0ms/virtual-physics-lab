// A small scatter graph with a line of best fit, drawn on a canvas.

export function linearFit(xs, ys) {
  const n = xs.length;
  const mx = xs.reduce((a, b) => a + b, 0) / n;
  const my = ys.reduce((a, b) => a + b, 0) / n;
  let sxx = 0, sxy = 0;
  for (let i = 0; i < n; i++) { sxx += (xs[i] - mx) ** 2; sxy += (xs[i] - mx) * (ys[i] - my); }
  const m = sxx ? sxy / sxx : 0;
  return { gradient: m, intercept: my - m * mx, n };
}

function niceStep(range, target = 5) {
  const raw = range / target;
  const p = 10 ** Math.floor(Math.log10(raw));
  const f = raw / p;
  return (f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10) * p;
}

const trim = (v) => Number(v.toPrecision(6)).toString();

export function drawGraph(canvas, { points, xLabel, yLabel, fit }) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth, H = canvas.clientHeight;
  if (!W || !H) return;
  canvas.width = W * dpr; canvas.height = H * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, W, H);

  const pad = { l: 52, r: 14, t: 12, b: 42 };
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const xMax = Math.max(1e-9, ...xs) * 1.1, yMax = Math.max(1e-9, ...ys) * 1.1;
  const xStep = niceStep(xMax), yStep = niceStep(yMax);
  const X1 = Math.ceil(xMax / xStep) * xStep, Y1 = Math.ceil(yMax / yStep) * yStep;
  const px = (x) => pad.l + (x / X1) * (W - pad.l - pad.r);
  const py = (y) => H - pad.b - (y / Y1) * (H - pad.t - pad.b);

  // grid
  ctx.strokeStyle = '#e8edf3'; ctx.lineWidth = 1;
  ctx.fillStyle = '#5b6878'; ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let x = 0; x <= X1 + 1e-12; x += xStep) {
    ctx.beginPath(); ctx.moveTo(px(x), pad.t); ctx.lineTo(px(x), H - pad.b); ctx.stroke();
    ctx.fillText(trim(x), px(x), H - pad.b + 5);
  }
  ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  for (let y = 0; y <= Y1 + 1e-12; y += yStep) {
    ctx.beginPath(); ctx.moveTo(pad.l, py(y)); ctx.lineTo(W - pad.r, py(y)); ctx.stroke();
    ctx.fillText(trim(y), pad.l - 6, py(y));
  }
  // axes
  ctx.strokeStyle = '#33404f'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, H - pad.b); ctx.lineTo(W - pad.r, H - pad.b); ctx.stroke();
  ctx.fillStyle = '#18222f'; ctx.font = '600 12px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
  ctx.fillText(xLabel, (pad.l + W - pad.r) / 2, H - 4);
  ctx.save(); ctx.translate(13, (pad.t + H - pad.b) / 2); ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = 'middle'; ctx.fillText(yLabel, 0, 0); ctx.restore();

  if (!points.length) {
    ctx.fillStyle = '#7a8796'; ctx.font = '13px system-ui'; ctx.textAlign = 'center';
    ctx.fillText('Take some readings to plot the graph', (pad.l + W) / 2, (pad.t + H - pad.b) / 2);
    return;
  }
  // best-fit line
  if (fit && points.length >= 2) {
    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, W - pad.l - pad.r, H - pad.t - pad.b); ctx.clip();
    ctx.strokeStyle = '#2f6fde'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px(0), py(fit.intercept)); ctx.lineTo(px(X1), py(fit.intercept + fit.gradient * X1)); ctx.stroke();
    ctx.restore();
  }
  // points as crosses
  ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 2;
  for (const [x, y] of points) {
    const cx = px(x), cy = py(y);
    ctx.beginPath(); ctx.moveTo(cx - 5, cy - 5); ctx.lineTo(cx + 5, cy + 5); ctx.moveTo(cx + 5, cy - 5); ctx.lineTo(cx - 5, cy + 5); ctx.stroke();
  }
}
