// Floating card for the selected apparatus or lead: controls, read-outs and actions.
import { LEAD_COLOURS } from './world.js';
import { morph } from '../ui.js';
import { instrumentAction } from '../instruments.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Inspector {
  constructor(el, { world, lab, interact }) {
    Object.assign(this, { el, world, lab, interact });
    this.sel = null;
    this.showInfo = false;
    world.on((kind) => { if (kind !== 'move') this.soft(); });
    setInterval(() => this.soft(), 300);
  }

  show(sel) {
    this.sel = sel;
    this.lastSig = null;
    this.showInfo = false;
    this.render();
  }

  /** Re-render unless the user is dragging a slider or typing. */
  soft() {
    if (!this.sel) return;
    const a = document.activeElement;
    if (a && this.el.contains(a) && (a.type === 'range' || a.type === 'number')) { this.updateReadout(); return; }
    this.render();
  }

  updateReadout() {
    const it = this.sel?.item;
    const ro = this.el.querySelector('.readout');
    if (!it || !ro) return;
    const html = this.world.B(it).readout?.(it, this.world) || '';
    if (ro.innerHTML !== html) ro.innerHTML = html;
  }

  render() {
    const s = this.sel;
    if (!s || (s.item && !this.world.items.has(s.item.uid)) || (s.lead && !this.world.leads.includes(s.lead))) {
      this.el.hidden = true; this.sel = null; return;
    }
    this.el.hidden = false;
    const scroll = this.el.scrollTop;
    if (s.lead) this.renderLead(s.lead); else this.renderItem(s.item);
    this.el.scrollTop = scroll;
  }

  renderLead(lead) {
    const w = this.world;
    const ia = w.get(lead.a.uid), ib = w.get(lead.b.uid);
    const name = (it, id) => `${it?.def.name || '?'} (${w.termDef(it, id)?.label || id})`;
    const isString = lead.kind === 'mech';
    const markup = `
      <button class="close" aria-label="Close">&times;</button>
      <h3 class="insp-title">${isString ? 'String' : 'Lead'}</h3>
      <p class="insp-sub">${esc(name(ia, lead.a.id))} to ${esc(name(ib, lead.b.id))}</p>
      ${isString || lead.kind === 'signal' ? '' : `<div class="insp-row"><span>Colour</span><span class="swatches">${Object.entries(LEAD_COLOURS).map(([k, v]) => `<button class="swatch ${lead.color === k ? 'on' : ''}" data-col="${k}" style="--c:#${v.toString(16).padStart(6, '0')}" aria-label="${k}"></button>`).join('')}</span></div>`}
      <div class="insp-actions"><button data-act="remove">Take it off</button></div>`;
    if (markup === this.lastSig) return;
    this.lastSig = markup;
    this.el.innerHTML = markup;
    this.el.querySelector('.close').onclick = () => this.interact.select(null);
    this.el.querySelectorAll('[data-col]').forEach((b) => { b.onclick = () => { lead.color = b.dataset.col; lead.key = ''; w.changed('leads'); this.render(); }; });
    this.el.querySelector('[data-act="remove"]').onclick = () => this.interact.removeSelected();
  }

  renderItem(it) {
    const w = this.world, B = w.B(it), def = it.def;
    const controls = w.controls(it), real = this.real(it);
    const attachedTo = it.parent ? w.get(it.parent.uid) : null;
    const use = instrumentAction(it, w), write = this.writable?.(it) || [];
    const html = controls.map((c, i) => this.controlHTML(real.has(c.key) && (c.type === 'range' || c.type === 'number') ? { ...c, type: 'real' } : c, i, it)).join('') + (real.size ? `<p class="insp-tip">${real.tip}</p>` : '');
    const markup = `
      <button class="close" aria-label="Close">&times;</button>
      <h3 class="insp-title">${esc(def.name)}</h3>
      <div class="readout" data-keep></div>
      ${use ? `<button class="btn sm primary insp-use" data-act="use">${use}</button>` : ''}
      ${write.length ? `<div class="insp-write"><span>Write it in my table${write.length > 1 ? ' under' : ''}</span>${write.map((o) => `<button class="btn sm" data-write="${esc(o.key)}">${esc(o.label)}</button>`).join('')}</div>` : ''}
      ${html}
      <div class="insp-actions">
        <button data-act="look">Look closely</button>
        ${it.parent || B.edge ? '' : '<button data-act="rotL" aria-label="Turn left" title="Turn (R)">↺</button><button data-act="rotR" aria-label="Turn right" title="Turn (Shift+R)">↻</button>'}
        ${it.parent ? `<button data-act="detach" title="Attached to the ${esc(attachedTo?.def.name.toLowerCase() || '')}">Take off</button>` : ''}
        <button data-act="remove" title="Put away (Delete)">Put away</button>
      </div>
      <details class="insp-info" ${this.showInfo ? 'open' : ''}><summary>How to use it</summary>
        <p>${esc(def.summary)}</p>
        ${def.howTo?.length ? `<ul>${def.howTo.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${def.resolution ? `<p>Resolution: <b>${esc(def.resolution)}</b></p>` : ''}
        ${def.tips?.length ? `<p>${esc(def.tips[0])}</p>` : ''}
      </details>`;
    const sig = `${it.uid}|${markup}`;
    if (sig === this.lastSig) { this.updateReadout(); return; }
    // the same item with something changed: update in place, so switches slide and focus stays put
    if (this.lastSig?.startsWith(`${it.uid}|`)) morph(this.el, markup); else this.el.innerHTML = markup;
    this.lastSig = sig;
    this.updateReadout();
    const q = (s) => this.el.querySelector(s);
    q('.close').onclick = () => this.interact.select(null);
    if (use) q('[data-act="use"]').onclick = () => this.onUse?.(it);
    this.el.querySelectorAll('[data-write]').forEach((b) => { b.onclick = () => this.onWrite?.(it, b.dataset.write); });
    q('details').ontoggle = (e) => { this.showInfo = e.target.open; };
    q('[data-act="look"]').onclick = () => this.lab.focus(it.obj, { distance: 0.35, elevation: 0.25 });
    const on = (act, fn) => { const b = q(`[data-act="${act}"]`); if (b) b.onclick = fn; };
    on('rotL', () => w.rotate(it, -Math.PI / 12));
    on('rotR', () => w.rotate(it, Math.PI / 12));
    on('detach', () => { w.detach(it); this.render(); });
    q('[data-act="remove"]').onclick = () => this.interact.removeSelected();

    controls.forEach((c, i) => {
      this.el.querySelectorAll(`[data-step="${i}"]`).forEach((b) => { b.onclick = () => { w.set(it, c.key, it.state[c.key] + parseFloat(b.dataset.d)); this.render(); }; });
      const typed = this.el.querySelector(`[data-type="${i}"]`); if (typed) typed.onchange = () => { const v = parseFloat(typed.value); if (Number.isFinite(v)) w.set(it, c.key, v); typed.value = it.state[c.key]; this.render(); };
      if (real.has(c.key) && (c.type === 'range' || c.type === 'number')) return;
      const set = (v) => {
        it.state[c.key] = v;
        c.onChange?.(it, w);
        B.apply?.(it, w);
        w.changed('state');
      };
      if (c.type === 'range') {
        const inp = this.el.querySelector(`[data-c="${i}"]`);
        const out = this.el.querySelector(`[data-o="${i}"]`);
        inp.oninput = () => { set(parseFloat(inp.value)); if (out) out.textContent = c.fmt ? c.fmt(it.state[c.key]) : it.state[c.key]; };
      } else if (c.type === 'number') {
        const inp = this.el.querySelector(`[data-c="${i}"]`);
        inp.onchange = () => { const v = Math.min(c.max, Math.max(c.min, parseFloat(inp.value) || c.min)); set(v); inp.value = v; };
        this.el.querySelectorAll(`[data-fine="${i}"]`).forEach((b) => {
          b.onclick = () => { const v = Math.round(Math.min(c.max, Math.max(c.min, it.state[c.key] + parseFloat(b.dataset.d))) * 100) / 100; set(v); this.render(); };
        });
      } else if (c.type === 'select') {
        const sel = this.el.querySelector(`[data-c="${i}"]`);
        sel.onchange = () => { set(c.num ? parseFloat(sel.value) : sel.value); this.render(); };
      } else if (c.type === 'toggle') {
        const inp = this.el.querySelector(`[data-c="${i}"]`);
        inp.onchange = () => { set(inp.checked); this.render(); };
      } else if (c.type === 'buttons') {
        c.items.forEach((b, j) => {
          const btn = this.el.querySelector(`[data-b="${i}-${j}"]`);
          if (btn) btn.onclick = () => { b.run(w); if (!w.items.has(it.uid)) { this.interact.select(null); return; } B.apply?.(it, w); w.changed('state'); this.render(); };
        });
      }
    });
  }

  /** The settings this item has a real knob, switch or slider for. */
  real(it) {
    if (it.real) return it.real;
    const keys = new Set(), kinds = new Set(); it.obj.traverse((n) => { const c = n.userData.ctl; if (c?.key) { keys.add(c.key); kinds.add(c.kind); } });
    const touch = matchMedia('(pointer: coarse)').matches; keys.tip = kinds.has('knob') ? (touch ? 'Drag a knob to turn it.' : 'Drag a knob to turn it, or point at it and scroll. Hold Shift to go slowly.') : kinds.has('slide') ? 'Drag the part itself to slide it. For an exact position, use the buttons or type it in.' : 'Click the switch itself, or use this one.';
    return (it.real = keys);
  }

  controlHTML(c, i, it) {
    const v = it.state[c.key];
    switch (c.type) {
      case 'real': { // a knob on the instrument does this, so the card shows the value with small steps for fine work and for the keyboard
        const big = c.type === 'real' && (c.max - c.min) / c.step > 60 ? c.step * 10 : 0, b = (d) => `<button class="btn xs" data-step="${i}" data-d="${d}" aria-label="${esc(c.label)} ${d > 0 ? 'up' : 'down'} ${Math.abs(d)}">${d > 0 ? '+' : '−'}${+Math.abs(d).toFixed(3)}</button>`;
        return `<div class="insp-ctl"><span>${esc(c.label)}${c.unit ? '' : ` <output data-o="${i}">${esc(c.fmt ? c.fmt(v) : v)}</output>`}</span>${c.unit ? `<div class="num-row"><input type="number" data-type="${i}" aria-label="${esc(c.label)}" min="${c.min}" max="${c.max}" step="any" value="${v}"><span class="unit">${esc(c.unit)}</span></div>` : ''}<div class="fine">${big ? b(-big) : ''}${b(-c.step)}${b(c.step)}${big ? b(big) : ''}</div></div>`;
      }
      case 'range':
        return `<label class="insp-ctl"><span>${esc(c.label)} <output data-o="${i}">${esc(c.fmt ? c.fmt(v) : v)}</output></span>
          <input type="range" data-c="${i}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}"></label>`;
      case 'number':
        return `<div class="insp-ctl"><span>${esc(c.label)}</span>
          <div class="num-row"><input type="number" data-c="${i}" min="${c.min}" max="${c.max}" step="${c.step}" value="${v}"><span class="unit">${esc(c.unit || '')}</span></div>
          ${c.fine ? `<div class="fine">${c.fine.map((d) => `<button class="btn xs" data-fine="${i}" data-d="${d}">${d > 0 ? '+' : '−'}${Math.abs(d)}</button>`).join('')}</div>` : ''}</div>`;
      case 'select':
        return `<label class="insp-ctl"><span>${esc(c.label)}</span><select data-c="${i}">${c.options.map(([val, lab]) => `<option value="${esc(val)}" ${String(val) === String(v) ? 'selected' : ''}>${esc(lab)}</option>`).join('')}</select></label>`;
      case 'toggle':
        return `<label class="insp-toggle"><input type="checkbox" data-c="${i}" ${v ? 'checked' : ''}><span class="track"><span class="knob"></span></span><span>${esc(c.label)}</span></label>`;
      case 'buttons':
        return `<div class="insp-buttons">${c.items.map((b, j) => `<button class="btn sm ${b.primary ? 'primary' : ''}" data-b="${i}-${j}" ${b.disabled ? 'disabled' : ''} title="${esc(b.title || '')}">${esc(b.label)}</button>`).join('')}</div>`;
      default: return '';
    }
  }
}
