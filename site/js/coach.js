// A quick first look round the lab, one tip at a time. Doing what a tip says moves it on.
import { $, store } from './ui.js';

export function coach(lab, { practical }) {
  const el = $('#coach'), touch = matchMedia('(pointer: coarse)').matches, off = new AbortController(), at = { signal: off.signal };
  const tips = [
    ['Look around', touch ? 'Drag with one finger. Pinch to lean in.' : 'Drag the background. Scroll to lean in.', 'look'],
    ['Walk', touch ? 'Push the round stick in the corner.' : 'Use W, A, S and D, or the arrow keys.', 'walk'],
    ['Fetch your kit', practical ? `${touch ? 'Tap' : 'Click'} something in the kit list to walk to its cupboard. Pick it up, go to the bench and put it down. Or bring the whole kit at once.` : 'Open a cupboard by the door, then click the bench to put something down.', 'take'],
    ['Stuck?', practical ? 'Press Show me for any step. Names labels everything on the bench.' : 'Names labels everything on the bench. The ? button explains the rest.', ''],
  ];
  let n = 0, far = 0, from = null;
  const stop = () => { off.abort(); el.hidden = true; el.innerHTML = ''; store.set('vpl-seen-help', '3'); };
  const draw = () => {
    const [h, t] = tips[n], last = n === tips.length - 1;
    el.hidden = false; $('#walk-hint').hidden = true;
    el.innerHTML = `<p><b>${h}</b>${t}</p><div><span aria-label="Tip ${n + 1} of ${tips.length}">${tips.map((_, i) => `<i class="${i === n ? 'on' : ''}"></i>`).join('')}</span>${last ? '' : '<button type="button" class="btn quiet sm" data-skip>Skip</button>'}<button type="button" class="btn primary sm" data-next>${last ? 'Got it' : 'Next'}</button></div>`;
    $('[data-next]', el).onclick = next; const s = $('[data-skip]', el); if (s) s.onclick = stop;
  };
  const next = () => { n += 1; if (n >= tips.length) stop(); else draw(); };
  const did = (what) => { if (tips[n]?.[2] === what) setTimeout(() => { if (tips[n]?.[2] === what && !off.signal.aborted) next(); }, 700); };
  const view = lab.lab.renderer.domElement;
  view.addEventListener('pointerdown', (e) => { from = [e.clientX, e.clientY]; far = 0; }, at);
  addEventListener('pointermove', (e) => { if (!from) return; far = Math.max(far, Math.hypot(e.clientX - from[0], e.clientY - from[1])); if (far > 60) { from = null; did('look'); } }, at);
  addEventListener('pointerup', () => { from = null; }, at);
  addEventListener('keydown', (e) => { if (/^(Key[WASD]|Arrow)/.test(e.code) && !/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) did('walk'); }, at);
  $('#stick')?.addEventListener('pointerdown', () => did('walk'), at);
  const left = lab.world.on((kind) => { if (kind === 'add' || lab.world.items.size) did('take'); }); off.signal.addEventListener('abort', left);
  addEventListener('hashchange', () => { off.abort(); el.hidden = true; el.innerHTML = ''; }, { once: true, signal: off.signal });
  draw();
}
