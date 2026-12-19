// The pendulum wave on the home page. It is a real one: each string is a little shorter than the last, with lengths
// chosen from T = 2π√(L/g) so that they drift apart into patterns and all line up again every 48 seconds.
const ROUND = 48, FIRST = 22, COLOURS = ['#e0301e', '#d92a45', '#cc2a6d', '#b02a8c', '#8f34a6', '#7040b8', '#5350c8', '#3563d4', '#1f74cf', '#0f82b8', '#0a8a98', '#0b8a72', '#128548', '#3f7d22', '#23262b'];

/** span: where the first and last strings hang, as fractions of the width. */
export function pendulumWave(canvas, span) {
  const g = canvas.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, bobs = [], t = calm ? 7.3 : 0, amp = 0.5, pull = null, last = 0, raf = 0, seen = true;

  const sprite = (c, r) => {
    const s = document.createElement('canvas'), d = Math.ceil(r * 2 + 4), k = Math.min(2, devicePixelRatio || 1); s.width = s.height = d * k;
    const x = s.getContext('2d'); x.scale(k, k);
    const f = x.createRadialGradient(d * 0.36, d * 0.32, r * 0.08, d / 2, d / 2, r); f.addColorStop(0, '#fff'); f.addColorStop(0.22, c); f.addColorStop(1, c);
    x.fillStyle = f; x.beginPath(); x.arc(d / 2, d / 2, r, 0, 7); x.fill();
    const e = x.createRadialGradient(d / 2, d / 2, r * 0.55, d / 2, d / 2, r); e.addColorStop(0, 'rgba(8,16,28,0)'); e.addColorStop(1, 'rgba(8,16,28,.5)'); x.fillStyle = e; x.beginPath(); x.arc(d / 2, d / 2, r, 0, 7); x.fill();
    return { s, d };
  };

  function size() {
    const r = canvas.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    if (!r.width || (r.width === W && r.height === H)) return;
    W = r.width; H = r.height; canvas.width = W * k; canvas.height = H * k; g.setTransform(k, 0, 0, k, 0, 0);
    const wide = W > 760, n = wide ? 15 : 11, [x0, x1] = (span || (wide ? [0.5, 0.9] : [0.17, 0.86])).map((f) => f * W), long = H * (wide ? 0.74 : 0.8), R = wide ? 17 : 11;
    bobs = Array.from({ length: n }, (_, i) => {
      const f = i / (n - 1), T = ROUND / (FIRST + i), near = 1 - f * 0.42;
      return { x: x0 + (x1 - x0) * f, T, L: long * (T / (ROUND / FIRST)) ** 2, r: R * near, pic: sprite(COLOURS[Math.round(f * (COLOURS.length - 1))], R * near), a: 0, trail: [] };
    });
  }

  const at = (b, a) => [b.x + Math.sin(a) * b.L * 0.72, Math.cos(a) * b.L + Math.sin(a) * b.L * 0.2];

  function draw() {
    g.clearRect(0, 0, W, H);
    for (let i = bobs.length - 1; i >= 0; i--) { // furthest first
      const b = bobs[i], [x, y] = at(b, b.a);
      b.trail.forEach(([u, v], k) => { g.globalAlpha = 0.02 + 0.016 * k; g.drawImage(b.pic.s, u - b.pic.d / 2, v - b.pic.d / 2, b.pic.d, b.pic.d); });
      g.globalAlpha = 0.5 - (i / bobs.length) * 0.25; g.strokeStyle = '#17150f'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(b.x, 0); g.lineTo(x, y); g.stroke();
      g.globalAlpha = 1; g.drawImage(b.pic.s, x - b.pic.d / 2, y - b.pic.d / 2, b.pic.d, b.pic.d);
    }
  }

  function frame(now) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now;
    if (pull !== null) for (const b of bobs) b.a += (pull - b.a) * Math.min(1, dt * 11);
    else { t += dt; for (const b of bobs) b.a = amp * Math.cos((2 * Math.PI * t) / b.T); }
    for (const b of bobs) { b.trail.push(at(b, b.a)); if (b.trail.length > 9) b.trail.shift(); }
    draw(); go();
  }
  const go = () => { if (!raf && seen && !document.hidden && canvas.isConnected && (!calm || pull !== null)) raf = requestAnimationFrame(frame); };
  const still = () => { for (const b of bobs) { b.a = amp * Math.cos((2 * Math.PI * t) / b.T); b.trail = []; } draw(); };

  size(); still();
  new ResizeObserver(() => { size(); if (calm) still(); else draw(); }).observe(canvas);
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; last = performance.now(); go(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { last = performance.now(); if (canvas.isConnected) go(); });

  // pull them all to one side, then let go together
  const aim = (e) => { const r = canvas.getBoundingClientRect(), mid = (bobs[0].x + bobs.at(-1).x) / 2; pull = Math.max(-0.85, Math.min(0.85, (e.clientX - r.left - mid) / (W * 0.3))); };
  canvas.addEventListener('pointerdown', (e) => { if (e.clientX - canvas.getBoundingClientRect().left < bobs[0].x - 130) return; canvas.setPointerCapture(e.pointerId); aim(e); last = performance.now(); go(); });
  canvas.addEventListener('pointermove', (e) => { if (pull !== null) aim(e); });
  for (const k of ['pointerup', 'pointercancel']) canvas.addEventListener(k, () => { if (pull === null) return; amp = Math.abs(pull) < 0.12 ? 0.5 : pull; pull = null; t = 0; if (calm) still(); });
  go();
}
