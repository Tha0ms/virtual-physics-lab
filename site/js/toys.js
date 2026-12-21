// The demonstrations at the top of the pages. Each is a small piece of real physics that you can pick up and play with.
// They only run while they can be seen, and stay still until touched if the device asks for less movement.
import { store } from './ui.js';

const PI = Math.PI, TAU = 2 * PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), G = 9.81;
export const TOYS = {};

/** Put a demonstration in an element. name: one of TOYS. */
export function toy(el, name) {
  const T = TOYS[name]; if (!el || !T) return;
  el.classList.add('toy'); el.innerHTML = `<canvas tabindex="0" role="img" aria-label="${T.alt}"></canvas>${T.button ? `<button type="button" class="btn cta toy-btn">${T.button}</button>` : ''}<p class="toy-note">${T.note}</p>`;
  const canvas = el.querySelector('canvas'), g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches, on = getComputedStyle(el).getPropertyValue('--on').trim() || '#fff';
  canvas.style.setProperty('--h', `${T.height || 230}px`); let W = 0, H = 0, raf = 0, last = 0, seen = true, hold = false, awake = !calm;
  const t = T.make({ g, on, calm, note: el.querySelector('.toy-note'), button: el.querySelector('.toy-btn'), wake: () => { awake = true; go(); } });
  const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height); const k = canvas.width / W; g.setTransform(k, 0, 0, k, 0, 0); g.globalAlpha = 1; t.draw(g, W, H); };
  const size = () => { const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); if (!r.width || (r.width === W && r.height === H)) return; W = r.width; H = r.height; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); t.size?.(W, H); draw(); };
  const frame = (now) => { raf = 0; const dt = Math.min(0.04, (now - last) / 1000 || 0); last = now; const busy = t.step(dt); draw(); if (calm && !busy && !hold) awake = false; go(); };
  const go = () => { if (!raf && awake && seen && !document.hidden && canvas.isConnected) raf = requestAnimationFrame(frame); };
  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', (e) => { if (e.button > 0 || !t.down?.(...at(e), e)) return; hold = awake = true; canvas.setPointerCapture(e.pointerId); canvas.classList.add('held'); last = performance.now(); go(); });
  canvas.addEventListener('pointermove', (e) => { if (hold) t.move?.(...at(e), e); else canvas.classList.toggle('grab', !!t.over?.(...at(e))); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, (e) => { if (!hold) return; hold = false; canvas.classList.remove('held'); t.up?.(...at(e), e); });
  canvas.addEventListener('touchstart', (e) => { const p = e.touches[0]; if (p && t.over?.(...at(p))) e.preventDefault(); }, { passive: false }); // a finger on the demo moves it, and anywhere else scrolls the page
  canvas.addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (t.key?.(e.key)) { e.preventDefault(); awake = true; last = performance.now(); go(); draw(); } });
  size(); new ResizeObserver(size).observe(canvas); new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = performance.now(); go(); }).observe(canvas); const back = () => { if (!canvas.isConnected) { document.removeEventListener('visibilitychange', back); return; } last = performance.now(); go(); }; document.addEventListener('visibilitychange', back); go();
  return (canvas.toy = t);
}

// ------------------------------------------------------- Newton's cradle
TOYS.cradle = {
  height: 250, alt: 'Newton’s cradle: five steel balls hanging in a row. Pull some to one side and let go. Press 1, 2, 3 or 4 to drop that many.',
  note: '<b>Pull a ball and let go.</b> Then try two or three. The same number always swings out, because momentum and kinetic energy are both conserved.',
  make({ on, calm }) {
    const N = 5, a = Array(N).fill(0), w = Array(N).fill(0); let R = 18, L = 150, x0 = 0, y0 = 0, grab = null, W = 0; if (!calm) a[0] = -0.75;
    const px = (i) => x0 + i * 2 * R, at = (i) => [px(i) + Math.sin(a[i]) * L, y0 + Math.cos(a[i]) * L];
    const hit = (x, y) => { let b = -1, d = R * 1.7; for (let i = 0; i < N; i++) { const [u, v] = at(i), q = Math.hypot(x - u, y - v); if (q < d) { d = q; b = i; } } return b; };
    const pull = (x, y) => { const k = clamp(Math.atan2(x - px(grab.i), Math.max(8, y - y0)), -1.15, 1.15); for (let i = 0; i < N; i++) if (k < 0 ? i <= grab.i : i >= grab.i) { a[i] = k; w[i] = 0; grab.on.add(i); } else if (grab.on.has(i)) { grab.on.delete(i); a[i] = 0; w[i] = 0; } };
    const api = {
      a, w, get energy() { return a.reduce((s, q, i) => s + 0.5 * w[i] ** 2 + (G / 0.16) * (1 - Math.cos(q)), 0); },
      size(w_, h) { W = w_; R = clamp(Math.min(w_ / 15, h / 13), 11, 21); L = h - R * 2 - 34; x0 = w_ / 2 - (N - 1) * R; y0 = 18; },
      step(dt) {
        const n = 12, h = dt / n; for (let s = 0; s < n; s++) {
          for (let i = 0; i < N; i++) { if (grab?.on.has(i)) continue; if (grab) { w[i] *= 0.97; a[i] *= 0.985; continue; } w[i] -= (G / 0.16) * Math.sin(a[i]) * h; w[i] *= 1 - 0.035 * h; a[i] += w[i] * h; }
          if (grab) continue;
          for (let pass = 0; pass < N; pass++) for (const [from, to, d] of pass % 2 ? [[N - 2, -1, -1]] : [[0, N - 1, 1]]) for (let i = from; i !== to; i += d) if (a[i] >= a[i + 1] - 1e-9 && w[i] > w[i + 1]) { const e = 0.998, p = w[i], q = w[i + 1]; w[i] = ((1 - e) * p + (1 + e) * q) / 2; w[i + 1] = ((1 + e) * p + (1 - e) * q) / 2; } // equal masses swap velocities
          for (let i = 0; i < N - 1; i++) if (a[i] > a[i + 1]) a[i] = a[i + 1] = (a[i] + a[i + 1]) / 2;
        }
        return api.energy > 0.02;
      },
      over: (x, y) => hit(x, y) >= 0, down(x, y) { const i = hit(x, y); if (i < 0) return false; grab = { i, on: new Set() }; pull(x, y); return true; }, move: pull, up() { grab = null; },
      drop(n) { a.fill(0); w.fill(0); for (let i = 0; i < n; i++) a[i] = -0.8; }, key(k) { if (!/^[1-4]$/.test(k)) return false; api.drop(+k); return true; },
      draw(g, W, H) {
        const span = N * 2 * R + R * 3.2, l = W / 2 - span / 2, r = W / 2 + span / 2, base = H - 8; g.strokeStyle = on; g.lineCap = 'round';
        g.globalAlpha = 0.9; g.lineWidth = 4; for (const [dx, dy, al] of [[9, -7, 0.45], [-9, 0, 0.95]]) { g.globalAlpha = al; g.beginPath(); g.moveTo(l + dx, base + dy); g.lineTo(l + dx, y0 + dy); g.lineTo(r + dx, y0 + dy); g.lineTo(r + dx, base + dy); g.stroke(); } // two rails
        g.globalAlpha = 0.24; g.fillStyle = on; g.beginPath(); g.roundRect(l - 22, base - 4, r - l + 44, 9, 4); g.fill(); g.globalAlpha = 0.17; g.fillStyle = '#000'; for (let i = 0; i < N; i++) { const [x] = at(i); g.beginPath(); g.ellipse(x, base - 6, R * 0.9, 3, 0, 0, 7); g.fill(); }
        for (let i = 0; i < N; i++) { const [x, y] = at(i); g.strokeStyle = on; g.lineWidth = 1; g.globalAlpha = 0.4; g.beginPath(); g.moveTo(px(i) + 9, y0 - 7); g.lineTo(x, y - R); g.stroke(); g.globalAlpha = 0.85; g.beginPath(); g.moveTo(px(i) - 9, y0); g.lineTo(x, y - R); g.stroke(); }
        g.globalAlpha = 1; for (let i = 0; i < N; i++) { const [x, y] = at(i), s = g.createLinearGradient(x, y - R, x, y + R); for (const [k, c] of [[0, '#ffffff'], [0.3, '#cfd6dd'], [0.49, '#8b96a1'], [0.53, '#39424c'], [0.72, '#7c8791'], [1, '#d9dfe5']]) s.addColorStop(k, c); g.fillStyle = s; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); const e = g.createRadialGradient(x, y, R * 0.6, x, y, R); e.addColorStop(0, 'rgba(8,14,20,0)'); e.addColorStop(1, 'rgba(8,14,20,.55)'); g.fillStyle = e; g.fill(); g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(x - R * 0.32, y - R * 0.48, R * 0.26, R * 0.14, -0.6, 0, 7); g.fill(); }
      },
    }; return api;
  },
};

// -------------------------------------------------------- plucked string
TOYS.string = {
  height: 210, alt: 'A stretched string you can pluck. Press the space bar to pluck it.',
  note: '<b>Pull the string and let go.</b> The pluck splits into two waves. Each one turns upside down when it reflects from a fixed end.',
  make({ on, calm }) {
    const N = 180; let y = new Float64Array(N + 1), p = new Float64Array(N + 1), W = 0, H = 0, grab = null, acc = 0; const rub = (a) => { const o = new Float64Array(N + 1); for (let k = 1; k < N; k++) o[k] = (a[k] + 0.0008 * (a[k - 1] - 2 * a[k] + a[k + 1])) * 0.99975; return o; }, trail = [], X = (i) => 26 + (i / N) * (W - 52), amp = () => H * 0.38;
    const shape = (i, d) => { for (let k = 0; k <= N; k++) y[k] = p[k] = k <= i ? (d * k) / i : (d * (N - k)) / (N - i); }; const api = {
      get y() { return y; }, size(w, h) { W = w; H = h; if (!calm && !trail.length) shape(Math.round(N * 0.28), -h * 0.3); },
      step(dt) { if (grab) { shape(grab.i, grab.d); return true; } acc += dt * 100; let big = 0; while (acc >= 1) { acc -= 1; const n = new Float64Array(N + 1); for (let k = 1; k < N; k++) n[k] = y[k - 1] + y[k + 1] - p[k]; p = rub(y); y = rub(n); } for (const v of y) big = Math.max(big, Math.abs(v)); trail.push(Float64Array.from(y)); if (trail.length > 5) trail.shift(); return big > 0.6; }, // each step moves the wave on by exactly one point
      near: (x, v) => (Math.abs(v - H / 2 - y[clamp(Math.round(((x - 26) / (W - 52)) * N), 0, N)]) < 48 || Math.abs(v - H / 2) < 48) && x > 30 && x < W - 30, over: (x, v) => api.near(x, v), set(x, v) { grab = { i: clamp(Math.round(((x - 26) / (W - 52)) * N), 8, N - 8), d: clamp(v - H / 2, -amp(), amp()) }; trail.length = 0; },
      down(x, v) { if (!api.near(x, v)) return false; api.set(x, v); return true; }, move: (x, v) => api.set(x, v), up() { grab = null; }, key(k) { if (k !== ' ' && k !== 'Enter') return false; trail.length = 0; shape(Math.round(N * (0.15 + Math.random() * 0.7)), (Math.random() < 0.5 ? -1 : 1) * amp() * 0.9); return true; },
      draw(g) {
        const m = H / 2, path = (a) => { g.beginPath(); for (let k = 0; k <= N; k++) g[k ? 'lineTo' : 'moveTo'](X(k), m + a[k]); g.stroke(); }; g.strokeStyle = on; g.globalAlpha = 0.22; g.lineWidth = 1; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(26, m); g.lineTo(W - 26, m); g.stroke(); g.setLineDash([]); g.lineJoin = 'round';
        trail.forEach((a, i) => { g.globalAlpha = 0.05 + i * 0.035; g.lineWidth = 5; path(a); }); g.globalAlpha = 1; g.lineWidth = 3; path(y);
        for (const x of [18, W - 18]) { g.fillStyle = on; g.beginPath(); g.roundRect(x - 8, m - 34, 16, 68, 5); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(x, m, 4, 0, 7); g.fill(); } if (grab) { g.fillStyle = on; g.beginPath(); g.arc(X(grab.i), m + grab.d, 8, 0, 7); g.fill(); }
      },
    }; return api;
  },
};

// ---------------------------------------------------- magnet and compasses
TOYS.magnet = {
  height: 250, alt: 'A bar magnet surrounded by plotting compasses. Move it with the arrow keys and turn it with R.',
  note: '<b>Drag the magnet, or turn it by one end.</b> Each compass needle lines up with the field, which runs from north to south outside the magnet.',
  make({ on, calm }) {
    let W = 0, H = 0, x = 0, y = 0, a = -0.5, grab = null, t = 0, touched = false; const LEN = 92, TH = 26, pts = []; const ends = () => [[x + Math.cos(a) * LEN * 0.42, y + Math.sin(a) * LEN * 0.42], [x - Math.cos(a) * LEN * 0.42, y - Math.sin(a) * LEN * 0.42]];
    const field = (u, v) => { const [n, s] = ends(), k = (p) => { const dx = u - p[0], dy = v - p[1], d = Math.hypot(dx, dy) ** 3 + 1; return [dx / d, dy / d]; }, A = k(n), B = k(s); return [A[0] - B[0], A[1] - B[1]]; }; const local = (u, v) => { const dx = u - x, dy = v - y; return [dx * Math.cos(a) + dy * Math.sin(a), -dx * Math.sin(a) + dy * Math.cos(a)]; }, inside = (u, v, m = 0) => { const [p, q] = local(u, v); return Math.abs(p) < LEN / 2 + m && Math.abs(q) < TH / 2 + m; };
    const api = {
      pts, field, size(w, h) { W = w; H = h; if (!touched) { x = w / 2; y = h / 2; } pts.length = 0; const nx = Math.max(7, Math.round(w / 46)), ny = Math.max(4, Math.round(h / 44)); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const u = ((i + 0.5) * w) / nx, v = ((j + 0.5) * h) / ny, f = field(u, v); pts.push({ u, v, a: Math.atan2(f[1], f[0]), w: 0 }); } },
      step(dt) { t += dt; if (!touched && !calm) a = -0.5 + Math.sin(t * 0.5) * 0.9; let moving = false; for (const p of pts) { const f = field(p.u, p.v), d = Math.atan2(Math.sin(Math.atan2(f[1], f[0]) - p.a), Math.cos(Math.atan2(f[1], f[0]) - p.a)); p.w += (d * 95 - p.w * 11) * dt; p.a += p.w * dt; if (Math.abs(d) > 0.004 || Math.abs(p.w) > 0.01) moving = true; } return moving; },
      over: (u, v) => inside(u, v, 8), down(u, v) { if (!inside(u, v, 8)) return false; touched = true; const [p] = local(u, v); grab = Math.abs(p) > LEN * 0.27 ? { turn: p > 0 ? 0 : PI } : { dx: x - u, dy: y - v }; return true; }, move(u, v) { if (grab.turn !== undefined) a = Math.atan2(v - y, u - x) - grab.turn; else { x = clamp(u + grab.dx, 30, W - 30); y = clamp(v + grab.dy, 22, H - 22); } }, up() { grab = null; },
      key(k) { const m = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, -12], ArrowDown: [0, 12] }[k]; if (!m && !/^r$/i.test(k)) return false; touched = true; if (m) { x = clamp(x + m[0], 30, W - 30); y = clamp(y + m[1], 22, H - 22); } else a += PI / 12; return true; },
      draw(g) {
        for (const p of pts) { if (inside(p.u, p.v, 15)) continue; g.save(); g.translate(p.u, p.v); g.globalAlpha = 0.2; g.fillStyle = on; g.beginPath(); g.arc(0, 0, 15, 0, 7); g.fill(); g.globalAlpha = 0.5; g.strokeStyle = on; g.lineWidth = 1.2; g.stroke(); g.globalAlpha = 1; g.rotate(p.a); for (const [s, c] of [[1, '#ff5a4a'], [-1, '#f2f5f8']]) { g.fillStyle = c; g.beginPath(); g.moveTo(s * 12, 0); g.lineTo(0, 3.4); g.lineTo(0, -3.4); g.fill(); } g.fillStyle = '#1b2027'; g.beginPath(); g.arc(0, 0, 1.5, 0, 7); g.fill(); g.restore(); }
        g.save(); g.translate(x, y); g.rotate(a); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetY = 4; g.fillStyle = '#d2322a'; g.beginPath(); g.roundRect(-LEN / 2, -TH / 2, LEN, TH, 4); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#e9edf1'; g.beginPath(); g.roundRect(-LEN / 2, -TH / 2, LEN / 2, TH, [4, 0, 0, 4]); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(-LEN / 2 + 3, -TH / 2 + 3, LEN - 6, 5); g.font = '800 17px "Atkinson Next", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (const [s, c, k] of [['N', '#fff', 1], ['S', '#23282f', -1]]) { g.save(); g.translate(k * LEN * 0.36, 1); g.rotate(-a); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); } g.restore();
      },
    }; return api;
  },
};

// ---------------------------------------------------------------- prism
TOYS.prism = {
  height: 260, alt: 'A torch shining white light through a glass prism. Turn the prism with the left and right arrow keys and move the torch with up and down.',
  note: '<b>Drag the torch, or drag the prism to turn it.</b> Violet light slows down more than red in glass, so it bends more and white light spreads into its colours.',
  make({ calm }) {
    let W = 0, H = 0, ang = 0, ty = 0.9, grab = null, t = 0, touched = false; const n = (l) => 1.728 + 0.01342 / (l * l), COL = [[0.4, '#7a3bff'], [0.43, '#4a4bff'], [0.46, '#2b7bff'], [0.49, '#1fc3ff'], [0.52, '#28e08a'], [0.55, '#8ff03a'], [0.58, '#f6ea2c'], [0.6, '#ffc02a'], [0.62, '#ff8d27'], [0.65, '#ff5a2c'], [0.7, '#ff2f34']]; // dense flint glass, wavelengths in micrometres
    const R = () => Math.min(H * 0.43, W * 0.17), C = () => [W * 0.47, H * 0.55], tri = () => { const [x, y] = C(), r = R(); return [0, 1, 2].map((i) => [x + Math.cos(ang - PI / 2 + (i * TAU) / 3) * r, y + Math.sin(ang - PI / 2 + (i * TAU) / 3) * r]); }, torch = () => [Math.max(44, W * 0.07), H * ty], aim = () => { const [x, y] = C(); return [x - R() * 0.34, y - R() * 0.02]; };
    /** Follow a ray: [points], and whether it got out. */
    const trace = (p, d, idx) => {
      const T = tri(), pts = [p]; let inGlass = false; for (let k = 0; k < 7; k++) {
        let best = null; for (let i = 0; i < 3; i++) { const A = T[i], B = T[(i + 1) % 3], ex = B[0] - A[0], ey = B[1] - A[1], det = d[0] * ey - d[1] * ex; if (Math.abs(det) < 1e-9) continue; const s = ((A[0] - p[0]) * ey - (A[1] - p[1]) * ex) / det, u = ((A[0] - p[0]) * d[1] - (A[1] - p[1]) * d[0]) / det; if (s > 1e-4 && u >= 0 && u <= 1 && (!best || s < best.s)) best = { s, nx: ey, ny: -ex }; }
        if (!best) { pts.push([p[0] + d[0] * 2000, p[1] + d[1] * 2000]); return pts; } p = [p[0] + d[0] * best.s, p[1] + d[1] * best.s]; pts.push(p); const l = Math.hypot(best.nx, best.ny); let nx = best.nx / l, ny = best.ny / l, c = -(d[0] * nx + d[1] * ny); if (c < 0) { nx = -nx; ny = -ny; c = -c; } const m = inGlass ? idx : 1 / idx, q = 1 - m * m * (1 - c * c);
        if (q < 0) d = [d[0] + 2 * c * nx, d[1] + 2 * c * ny]; else { const e = m * c - Math.sqrt(q); d = [m * d[0] + e * nx, m * d[1] + e * ny]; inGlass = !inGlass; } // all reflected, or refracted
      } return pts;
    };
    const api = {
      n, trace, size(w, h) { W = w; H = h; if (!touched) { const q = aim(); ty = clamp((q[1] + (q[0] - torch()[0]) * 0.545) / h, 0.1, 0.92); } }, step(dt) { t += dt; if (!touched && !calm) ang = Math.sin(t * 0.55) * 0.08; return false; }, ray(l) { const p = torch(), q = aim(), k = Math.hypot(q[0] - p[0], q[1] - p[1]); return trace(p, [(q[0] - p[0]) / k, (q[1] - p[1]) / k], n(l)); },
      part(x, y) { const [u, v] = torch(), [a, b] = C(); return Math.hypot(x - u, y - v) < 44 ? 'torch' : Math.hypot(x - a, y - b) < R() * 0.95 ? 'prism' : null; }, over: (x, y) => !!api.part(x, y), down(x, y) { const k = api.part(x, y); if (!k) return false; touched = true; const [a, b] = C(); grab = { k, a: ang - Math.atan2(y - b, x - a), dy: H * ty - y }; return true; }, move(x, y) { if (grab.k === 'torch') ty = clamp((y + grab.dy) / H, 0.1, 0.92); else { const [a, b] = C(); ang = grab.a + Math.atan2(y - b, x - a); } }, up() { grab = null; },
      key(k) { const v = { ArrowLeft: -0.06, ArrowRight: 0.06 }[k], m = { ArrowUp: -0.04, ArrowDown: 0.04 }[k]; if (!v && !m) return false; touched = true; if (v) ang += v; else ty = clamp(ty + m, 0.1, 0.92); return true; },
      draw(g) {
        g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 14); g.clip(); g.fillStyle = '#0c1014'; g.fillRect(0, 0, W, H); const T = tri(), glass = () => { g.beginPath(); T.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.closePath(); }; g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; g.lineJoin = 'round';
        const rays = COL.map(([l, c]) => [api.ray(l), c]); for (const [pts, c] of rays) for (const [w, al] of [[9, 0.07], [3.2, 0.5]]) { g.strokeStyle = c; g.globalAlpha = al; g.lineWidth = w; g.beginPath(); pts.slice(1).forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); }
        const first = rays[0][0]; for (const [w, al] of [[14, 0.12], [4, 1]]) { g.strokeStyle = '#fff'; g.globalAlpha = al; g.lineWidth = w; g.beginPath(); g.moveTo(...first[0]); g.lineTo(...first[1]); g.stroke(); } g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; glass(); const s = g.createLinearGradient(T[0][0], T[0][1], T[1][0], T[1][1]); s.addColorStop(0, 'rgba(190,225,255,.26)'); s.addColorStop(1, 'rgba(140,190,235,.1)'); g.fillStyle = s; g.fill(); g.strokeStyle = 'rgba(215,238,255,.85)'; g.lineWidth = 1.6; g.stroke();
        const [x, y] = torch(), q = aim(); g.translate(x, y); g.rotate(Math.atan2(q[1] - y, q[0] - x)); g.fillStyle = '#ffc629'; g.beginPath(); g.roundRect(-40, -10, 34, 20, 4); g.fill(); g.fillStyle = '#e0a90f'; for (let i = 0; i < 4; i++) g.fillRect(-35 + i * 6, -10, 2, 20); g.fillStyle = '#f4d778'; g.beginPath(); g.moveTo(-7, -10); g.lineTo(4, -15); g.lineTo(4, 15); g.lineTo(-7, 10); g.fill(); g.fillStyle = '#fffdf0'; g.beginPath(); g.roundRect(2, -13, 4, 26, 2); g.fill(); g.restore();
      },
    }; return api;
  },
};

// ------------------------------------------------------- electric charges
TOYS.charges = {
  height: 260, alt: 'Four electric charges with their field lines. Drag one to move it and click it to swap its sign.',
  note: '<b>Drag the charges, and click one to swap its sign.</b> Field lines run from positive to negative, and crowd together where the field is strong.',
  make({ on, calm }) {
    let W = 0, H = 0, grab = null, t = 0, touched = false, lines = [], key = '', pick = 0; const q = [{ x: 0.24, y: 0.42, s: 1 }, { x: 0.5, y: 0.68, s: -1 }, { x: 0.76, y: 0.36, s: 1 }], P = (c) => [c.x * W, c.y * H], E = (x, y) => { let u = 0, v = 0; for (const c of q) { const dx = x - c.x * W, dy = y - c.y * H, d = Math.hypot(dx, dy) ** 3 + 1; u += (c.s * dx) / d; v += (c.s * dy) / d; } return [u, v]; };
    const build = () => { const k = q.map((c) => `${c.x.toFixed(4)},${c.y.toFixed(4)},${c.s}`).join() + W + H; if (k === key) return; key = k; lines = []; const pos = q.filter((c) => c.s > 0), from = pos.length ? 1 : -1; for (const c of q) { if (c.s !== from) continue; for (let i = 0; i < 18; i++) { let [x, y] = P(c); x += Math.cos((i * TAU) / 18 + 0.1) * 15; y += Math.sin((i * TAU) / 18 + 0.1) * 15; const L = [[x, y]]; for (let s = 0; s < 420; s++) { const go = (X, Y) => { const [u, v] = E(X, Y), l = Math.hypot(u, v) || 1; return [(u / l) * from, (v / l) * from]; }, [a, b] = go(x, y), [m, n] = go(x + a * 2, y + b * 2); x += m * 4; y += n * 4; L.push([x, y]); if (x < -60 || y < -60 || x > W + 60 || y > H + 60 || q.some((z) => z.s === -from && Math.hypot(x - z.x * W, y - z.y * H) < 14)) break; } if (from < 0) L.reverse(); lines.push(L); } } };
    const hit = (x, y) => q.findIndex((c) => Math.hypot(x - c.x * W, y - c.y * H) < 27); const api = {
      q, E, get lines() { build(); return lines; }, size(w, h) { W = w; H = h; }, step(dt) { t += dt; if (!touched && !calm) { q[1].x = 0.5 + Math.sin(t * 0.45) * 0.13; q[1].y = 0.62 + Math.cos(t * 0.6) * 0.12; } return false; }, over: (x, y) => hit(x, y) >= 0,
      down(x, y) { const i = hit(x, y); if (i < 0) return false; touched = true; pick = i; grab = { i, x, y, far: 0 }; return true; }, move(x, y) { grab.far = Math.max(grab.far, Math.hypot(x - grab.x, y - grab.y)); if (grab.far < 5) return; const c = q[grab.i]; c.x = clamp(x / W, 0.05, 0.95); c.y = clamp(y / H, 0.08, 0.92); }, up() { if (grab.far < 5) q[grab.i].s *= -1; grab = null; },
      key(k) { const m = { ArrowLeft: [-0.03, 0], ArrowRight: [0.03, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[k]; touched = true; if (m) { q[pick].x = clamp(q[pick].x + m[0], 0.05, 0.95); q[pick].y = clamp(q[pick].y + m[1], 0.08, 0.92); } else if (/^[1-3]$/.test(k)) pick = +k - 1; else if (k === ' ' || k === 'Enter') q[pick].s *= -1; else return false; return true; },
      draw(g) {
        build(); g.strokeStyle = on; g.fillStyle = on; g.lineWidth = 1.5; for (const L of lines) { g.globalAlpha = 0.5; g.beginPath(); L.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)); g.stroke(); const gap = 26, shift = calm ? gap / 2 : (t * 9) % gap; g.globalAlpha = 0.95; for (let i = shift; i < L.length - 2; i += gap) { const k = Math.floor(i), [x, y] = L[k], [u, v] = L[k + 1], a = Math.atan2(v - y, u - x); g.beginPath(); g.moveTo(x + Math.cos(a) * 5, y + Math.sin(a) * 5); g.lineTo(x + Math.cos(a + 2.4) * 4.4, y + Math.sin(a + 2.4) * 4.4); g.lineTo(x + Math.cos(a - 2.4) * 4.4, y + Math.sin(a - 2.4) * 4.4); g.fill(); } }
        g.globalAlpha = 1; q.forEach((c) => { const [x, y] = P(c), s = g.createRadialGradient(x - 5, y - 6, 1, x, y, 16); s.addColorStop(0, '#fff'); s.addColorStop(0.35, c.s > 0 ? '#ff6a55' : '#59a0ff'); s.addColorStop(1, c.s > 0 ? '#c4241b' : '#1d55c4'); g.fillStyle = s; g.beginPath(); g.arc(x, y, 16, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); if (c.s > 0) { g.moveTo(x, y - 6); g.lineTo(x, y + 6); } g.stroke(); });
      },
    }; return api;
  },
};

// ------------------------------------------------------ reaction-time rule
const BEST = 'vpl-reflex';
TOYS.reaction = {
  height: 250, button: 'Hold the ruler', alt: 'A ruler dropped between a finger and thumb, to measure your reaction time. Use the button below it.',
  note: '<b>Catch the falling ruler.</b> It really falls at 9.81 m/s², so the distance gives your reaction time: t = √(2s/g).',
  make({ on, note, button, wake }) {
    let W = 0, H = 0, mode = 'idle', t0 = 0, s = 0, wait = 0; const K = 720, say = (h) => { note.innerHTML = h; }, best = () => parseFloat(store.get(BEST)) || 0, name = (b) => { button.textContent = b; }; note.setAttribute('aria-live', 'polite');
    const api = {
      get state() { return { mode, s }; }, size(w, h) { W = w; H = h; },
      press(now = performance.now()) {
        if (mode === 'fall') { s = 0.5 * G * ((now - t0) / 1000) ** 2; if (s > 0.5) return api.miss(); mode = 'done'; const ms = Math.round(Math.sqrt((2 * s) / G) * 1000), b = best(), top = !b || ms < b; if (top) store.set(BEST, String(ms)); say(`<b>${(s * 100).toFixed(1)} cm, so ${ms} ms.</b> ${top ? b ? 'A new best!' : 'That’s your first time. Can you beat it?' : `Your best is ${b} ms.`}`); name('Try again'); } else if (mode === 'ready') { mode = 'early'; say('<b>Too soon!</b> Wait until the ruler moves.'); name('Try again'); } else { mode = 'ready'; s = 0; wait = now + 1200 + Math.random() * 2600; say('<b>Wait for it…</b> Press as soon as the ruler drops.'); name('Catch it!'); wake(); } return true;
      },
      miss() { mode = 'miss'; s = 0.62; say('<b>Missed it.</b> It fell the whole 50 cm in 0.32 s.'); name('Try again'); return true; },
      step() { const now = performance.now(); if (mode === 'ready' && now >= wait) { mode = 'fall'; t0 = now; } if (mode === 'fall') { s = 0.5 * G * ((now - t0) / 1000) ** 2; if (s > 0.56) api.miss(); } return mode === 'ready' || mode === 'fall'; },
      over: () => false, down(x, y, e) { api.press(Math.min(performance.now(), e.timeStamp || Infinity)); return false; }, key(k) { if (k !== ' ' && k !== 'Enter') return false; api.press(); return true; },
      draw(g) { // the zero of the rule starts level with the fingers
        const hy = H * 0.74, x = W / 2, y0 = hy + s * K, shut = mode === 'done' ? 0 : 13; g.save(); g.beginPath(); g.rect(0, 0, W, H); g.clip(); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x - 21, y0 - 0.5 * K, 46, 0.5 * K + 12); g.fillStyle = '#f0d495'; g.beginPath(); g.roundRect(x - 23, y0 - 0.5 * K - 10, 46, 0.5 * K + 20, 3); g.fill(); g.fillStyle = '#1d1a14'; g.font = '700 13px Arial'; g.textAlign = 'right'; g.textBaseline = 'middle'; for (let mm = 0; mm <= 500; mm += 2) { const y = y0 - (mm / 1000) * K; if (y < -8 || y > H + 8) continue; const cm = mm % 10 === 0; g.fillRect(x - 23, y - 0.5, cm ? 15 : 7, cm ? 1.4 : 0.8); if (cm && mm % 50 === 0) g.fillText(String(mm / 10), x + 17, y); }
        for (const d of [-1, 1]) { g.save(); g.translate(x + d * (24 + shut), hy); g.scale(d, 1); const s_ = g.createLinearGradient(0, -14, 0, 14); s_.addColorStop(0, '#5aa7ff'); s_.addColorStop(1, '#2767cf'); g.fillStyle = s_; g.beginPath(); g.moveTo(W, -30); g.lineTo(118, -24); g.bezierCurveTo(84, -20, 66, -11, 52, -14); g.bezierCurveTo(36, -18, 22, -15, 13, -14); g.arc(14, 0, 14, -PI / 2, PI / 2, true); g.bezierCurveTo(28, 15, 40, 20, 56, 18); g.bezierCurveTo(74, 17, 92, 30, 118, 36); g.lineTo(W, 44); g.closePath(); g.fill(); g.strokeStyle = 'rgba(12,40,96,.4)'; g.lineWidth = 1.6; for (const u of [50, 55]) { g.beginPath(); g.moveTo(u, -11); g.quadraticCurveTo(u - 3, 0, u, 13); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.ellipse(25, -7, 15, 3, 0.04, 0, 7); g.fill(); g.restore(); } g.restore(); g.strokeStyle = on; g.globalAlpha = 0.6; g.setLineDash([4, 5]); g.beginPath(); g.moveTo(x - 60, hy); g.lineTo(x + 60, hy); g.stroke(); g.setLineDash([]); if (mode === 'done') { g.globalAlpha = 1; g.fillStyle = on; g.font = '800 22px "Atkinson Next", Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(`${(s * 100).toFixed(1)} cm`, x + 44, hy - 34); }
      },
    }; button.onclick = (e) => api.press(Math.min(performance.now(), e.timeStamp || Infinity)); return api;
  },
};

// --------------------------------------------------------------- orbits
TOYS.orbit = {
  height: 320, alt: 'A star with planets in orbit. Drag and let go to launch a planet. Press the space bar to launch one.',
  note: '<b>Drag anywhere and let go to launch a planet.</b> Too slow and it falls into the star. Too fast and it escapes.',
  make({ calm }) {
    let W = 0, H = 0, grab = null; const GM = 9e5, COL = ['#ffd24a', '#7fe0ff', '#ff8a70', '#a9f08a', '#d7a6ff', '#ffffff'], ps = []; const add = (x, y, vx, vy) => { ps.push({ x, y, vx, vy, c: COL[ps.n = ((ps.n ?? -1) + 1) % COL.length], t: [] }); if (ps.length > 12) ps.shift(); }, acc = (x, y) => { const d = Math.hypot(x, y) ** 3; return [(-GM * x) / d, (-GM * y) / d]; }; const round = (r, a, k = 1) => { const v = Math.sqrt(GM / r) * k; add(Math.cos(a) * r, Math.sin(a) * r, -Math.sin(a) * v, Math.cos(a) * v); }; let began = false;
    const api = {
      ps, GM, size(w, h) { W = w; H = h; if (!began) { began = true; round(h * 0.2, 0.4); round(h * 0.38, 2.6, 0.92); } }, step(dt) { const n = 24, h = dt / n; for (const p of [...ps]) { for (let i = 0; i < n; i++) { let [ax, ay] = acc(p.x, p.y); p.vx += (ax * h) / 2; p.vy += (ay * h) / 2; p.x += p.vx * h; p.y += p.vy * h; [ax, ay] = acc(p.x, p.y); p.vx += (ax * h) / 2; p.vy += (ay * h) / 2; if (Math.hypot(p.x, p.y) < 15) break; } p.t.push([p.x, p.y]); if (p.t.length > 130) p.t.shift(); if (Math.hypot(p.x, p.y) < 16 || Math.hypot(p.x, p.y) > Math.max(W, H) * 1.6) ps.splice(ps.indexOf(p), 1); } return ps.length > 0 && !calm; },
      over: (x, y) => Math.hypot(x - W / 2, y - H / 2) > 24, down(x, y) { if (!api.over(x, y)) return false; grab = { x, y, u: x, v: y }; return true; }, move(x, y) { grab.u = x; grab.v = y; }, up(x, y) { add(grab.x - W / 2, grab.y - H / 2, (x - grab.x) * 2.2, (y - grab.y) * 2.2); grab = null; }, key(k) { if (k !== ' ' && k !== 'Enter') return false; round(H * (0.18 + Math.random() * 0.26), Math.random() * TAU, 0.8 + Math.random() * 0.4); return true; },
      draw(g) {
        const x = W / 2, y = H / 2; g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 14); g.clip(); g.fillStyle = '#0b0e14'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = 0.15 + ((i * 37) % 50) / 90; g.fillRect((i * 97.3) % W, (i * 61.7) % H, i % 7 ? 1.2 : 2, i % 7 ? 1.2 : 2); } g.lineCap = 'round'; for (const p of ps) { g.strokeStyle = p.c; g.lineWidth = 2; for (let i = 1; i < p.t.length; i++) { g.globalAlpha = (i / p.t.length) * 0.75; g.beginPath(); g.moveTo(x + p.t[i - 1][0], y + p.t[i - 1][1]); g.lineTo(x + p.t[i][0], y + p.t[i][1]); g.stroke(); } g.globalAlpha = 1; g.fillStyle = p.c; g.beginPath(); g.arc(x + p.x, y + p.y, 6, 0, 7); g.fill(); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 1; g.stroke(); }
        g.globalAlpha = 1; const s = g.createRadialGradient(x, y, 2, x, y, 46); s.addColorStop(0, '#fffbe0'); s.addColorStop(0.3, '#ffc629'); s.addColorStop(0.36, 'rgba(255,170,40,.5)'); s.addColorStop(1, 'rgba(255,150,30,0)'); g.fillStyle = s; g.beginPath(); g.arc(x, y, 46, 0, 7); g.fill(); if (grab) { g.strokeStyle = g.fillStyle = '#fff'; g.lineWidth = 3; g.beginPath(); g.moveTo(grab.x, grab.y); g.lineTo(grab.u, grab.v); g.stroke(); g.beginPath(); g.arc(grab.x, grab.y, 6, 0, 7); g.fill(); const a = Math.atan2(grab.v - grab.y, grab.u - grab.x); if (Math.hypot(grab.v - grab.y, grab.u - grab.x) > 8) { g.beginPath(); g.moveTo(grab.u + Math.cos(a) * 7, grab.v + Math.sin(a) * 7); g.lineTo(grab.u + Math.cos(a + 2.4) * 8, grab.v + Math.sin(a + 2.4) * 8); g.lineTo(grab.u + Math.cos(a - 2.4) * 8, grab.v + Math.sin(a - 2.4) * 8); g.fill(); } } g.restore();
      },
    }; return api;
  },
};
