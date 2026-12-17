// Floating card for the selected apparatus or lead: controls, read-outs and actions.
import { LEAD_COLOURS } from './world.js';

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
      <div class="eyebrow">${isString ? 'String' : 'Connecting lead'}</div>
      <p class="insp-sub">From <b>${esc(name(ia, lead.a.id))}</b><br>to <b>${esc(name(ib, lead.b.id))}</b></p>
      ${isString || lead.kind === 'signal' ? '' : `<div class="insp-row"><span>Colour</span><span class="swatches">${Object.entries(LEAD_COLOURS).map(([k, v]) => `<button class="swatch ${lead.color === k ? 'on' : ''}" data-col="${k}" style="background:#${v.toString(16).padStart(6, '0')}" aria-label="${k}"></button>`).join('')}</span></div>`}
      <div class="insp-actions"><button class="btn danger" data-act="remove">Remove ${isString ? 'string' : 'lead'}</button></div>`;
    if (markup === this.lastSig) return;
    this.lastSig = markup;
    this.el.innerHTML = markup;
    this.el.querySelector('.close').onclick = () => this.interact.select(null);
    this.el.querySelectorAll('[data-col]').forEach((b) => { b.onclick = () => { lead.color = b.dataset.col; lead.key = ''; w.changed('leads'); this.render(); }; });
    this.el.querySelector('[data-act="remove"]').onclick = () => { w.removeLead(lead); this.interact.select(null); };
  }

  renderItem(it) {
    const w = this.world, B = w.B(it), def = it.def;
    const controls = B.controls ? B.controls(it, w) : [];
    const attachedTo = it.parent ? w.get(it.parent.uid) : null;
    const html = controls.map((c, i) => this.controlHTML(c, i, it)).join('');
    const markup = `
      <button class="close" aria-label="Close">&times;</button>
      <div class="eyebrow">${esc(def.category)}</div>
      <h3 class="insp-title">${esc(def.name)}</h3>
      ${attachedTo ? `<p class="insp-sub">Attached to the ${esc(attachedTo.def.name.toLowerCase())}</p>` : ''}
      <div class="readout"></div>
      ${html}
      <div class="insp-actions">
        <button class="btn sm" data-act="look" title="Move the camera close">🔍 Look closely</button>
        ${it.parent || B.edge ? '' : '<button class="btn sm" data-act="rotL" title="Rotate (R)">↺</button><button class="btn sm" data-act="rotR" title="Rotate (Shift+R)">↻</button>'}
        ${it.parent ? '<button class="btn sm" data-act="detach">Take off</button>' : ''}
        <button class="btn sm danger" data-act="remove" title="Remove (Delete)">Remove</button>
      </div>
      <details class="insp-info" ${this.showInfo ? 'open' : ''}><summary>About the ${esc(def.name.toLowerCase())}</summary>
        <p>${esc(def.summary)}</p>
        ${def.resolution ? `<p><b>Resolution:</b> ${esc(def.resolution)}</p>` : ''}
        ${def.howTo?.length ? `<ul>${def.howTo.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
        ${def.tips?.length ? `<div class="callout tip">${esc(def.tips[0])}</div>` : ''}
      </details>`;
    const sig = `${it.uid}|${markup}`;
    if (sig === this.lastSig) { this.updateReadout(); return; }
    this.lastSig = sig;
    this.el.innerHTML = markup;
    this.updateReadout();
    const q = (s) => this.el.querySelector(s);
    q('.close').onclick = () => this.interact.select(null);
    q('details').ontoggle = (e) => { this.showInfo = e.target.open; };
    q('[data-act="look"]').onclick = () => this.lab.focus(it.obj, { distance: 0.35, elevation: 0.25 });
    q('[data-act="rotL"]')?.addEventListener('click', () => w.rotate(it, -Math.PI / 12));
    q('[data-act="rotR"]')?.addEventListener('click', () => w.rotate(it, Math.PI / 12));
    q('[data-act="detach"]')?.addEventListener('click', () => { w.detach(it); this.render(); });
    q('[data-act="remove"]').onclick = () => { w.remove(it); this.interact.select(null); };

    controls.forEach((c, i) => {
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
          if (btn) btn.onclick = () => { b.run(); B.apply?.(it, w); w.changed('state'); this.render(); };
        });
      }
    });
  }

  controlHTML(c, i, it) {
    const v = it.state[c.key];
    switch (c.type) {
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
