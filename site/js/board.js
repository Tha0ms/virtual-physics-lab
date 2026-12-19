// The whiteboard beside the bench, where a demo plots its graph and works out the answer.
import * as THREE from 'three';
import { std, box, at, group, mesh } from './apparatus/kit.js';
import { drawGraph } from './graph.js';

const W = 1.5, H = 1.06, PX = 720, PY = Math.round((PX * H) / W), SCALE = 2;
const SPOT = new THREE.Vector3(2.75, 1.55, -0.3), TURN = -0.3;

/** Plain text from the small amount of HTML used in results, with superscripts as real characters. */
export function plain(html) {
  const up = { '−': '⁻', '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };
  const t = document.createElement('template');
  t.innerHTML = html;
  for (const s of t.content.querySelectorAll('sup')) s.textContent = [...s.textContent].every((c) => up[c]) ? [...s.textContent].map((c) => up[c]).join('') : `^${s.textContent}`;
  return t.content.textContent.replace(/\s+/g, ' ').trim();
}
/** The figure a result ends on: its last bold part. */
export function headline(html) {
  const t = document.createElement('template');
  t.innerHTML = html;
  const b = [...t.content.querySelectorAll('b')].at(-1);
  return b ? plain(b.innerHTML) : '';
}

export class Board {
  constructor(lab) {
    this.lab = lab;
    this.canvas = Object.assign(document.createElement('canvas'), { width: PX * SCALE, height: PY * SCALE });
    this.sheet = Object.assign(document.createElement('canvas'), { width: 1, height: 1 });
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.colorSpace = THREE.SRGBColorSpace;
    this.texture.anisotropy = 8;
    const metal = std(0x8d98a5, { roughness: 0.5 });
    const face = mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: this.texture, toneMapped: false }), { shadow: false });
    const leg = (x) => group(at(box(0.04, SPOT.y - H / 2 + 0.2, 0.03, metal), x, -H / 2 - (SPOT.y - H / 2 - 0.2) / 2, -0.03), at(box(0.05, 0.03, 0.5, metal), x, -SPOT.y + 0.015, -0.03));
    this.group = group(at(box(W + 0.05, H + 0.05, 0.03, metal), 0, 0, -0.017), face, leg(-W / 2 + 0.12), leg(W / 2 - 0.12));
    this.group.position.copy(SPOT); this.group.rotation.y = TURN;
    this.group.visible = false;
    lab.scene.add(this.group);
    this.top = this.group.localToWorld(new THREE.Vector3(0, H / 2 - 0.01, 0));
    this.group.updateMatrixWorld(true);
  }

  show(on) { if (this.group.visible !== on) { this.group.visible = on; this.lab.invalidate(); } }

  /** Standing in front of it, far enough back to see all of it and the end of the bench. */
  view() {
    const n = new THREE.Vector3(Math.sin(TURN), 0, Math.cos(TURN));
    const half = Math.tan(THREE.MathUtils.degToRad(this.lab.camera.fov / 2));
    // leave room for the buttons above (60 px) and below (84 px)
    const { vh, fh } = this.lab._visible(this.lab.goal), free = Math.max(0.4, (vh - 144) / fh);
    const d = Math.max((H / 2 + 0.03) / (half * free), (W / 2 + 0.05) / (half * this.lab.shape));
    const c = SPOT.clone(); c.y -= (12 / fh) * 2 * half * d;
    return { position: c.clone().addScaledVector(n, d).toArray(), target: c.toArray(), fitted: true };
  }

  /** graph: options for drawGraph; or table: { head, rows }. notes: lines of working under it. */
  draw({ title, graph, table, notes = [] }) {
    const g = this.canvas.getContext('2d');
    g.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    g.fillStyle = '#fdfdfb'; g.fillRect(0, 0, PX, PY);
    const font = (w, s) => { g.font = `${w} ${s}px "Atkinson Next", system-ui, sans-serif`; };
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    g.fillStyle = '#15212f'; font(700, 25); fit(g, title, 28, 42, PX - 56);
    // the working goes at the bottom, wrapped, and the graph gets what is left
    font(600, 21);
    const lines = notes.flatMap((n) => wrap(g, n, PX - 56)).slice(0, 4), foot = lines.length ? lines.length * 28 + 20 : 8;
    if (graph) {
      const h = PY - 56 - foot;
      drawGraph(this.sheet, { ...graph, size: [PX - 24, h], dpr: SCALE, big: true });
      g.drawImage(this.sheet, 12, 54, PX - 24, h);
    }
    if (table) {
      const rows = table.rows.slice(0, 8), cw = (PX - 56) / table.head.length, rh = Math.min(38, (PY - 130 - foot) / Math.max(1, rows.length));
      font(700, table.head.length > 5 ? 13 : 17); g.fillStyle = '#15212f';
      table.head.forEach((t, i) => wrap(g, t, cw - 10).slice(0, 2).forEach((l, k) => g.fillText(l, 28 + i * cw, 76 + k * 19)));
      g.fillRect(28, 104, PX - 56, 2);
      font(500, table.head.length > 5 ? 15 : 19);
      rows.forEach((r, k) => {
        g.fillStyle = '#15212f';
        r.forEach((t, i) => fit(g, t, 28 + i * cw, 104 + (k + 0.7) * rh, cw - 10));
        g.fillStyle = '#dbe2ea'; g.fillRect(28, 104 + (k + 1) * rh, PX - 56, 1);
      });
    }
    g.fillStyle = '#1c5ec9'; font(600, 21);
    lines.forEach((l, i) => g.fillText(l, 28, PY - foot + 26 + i * 28));
    this.texture.needsUpdate = true;
    this.lab.invalidate();
  }
}

function fit(g, text, x, y, w) { g.fillText(String(text), x, y, w); }
function wrap(g, text, w) {
  const out = [''];
  for (const word of String(text).split(' ')) {
    const next = out.at(-1) ? `${out.at(-1)} ${word}` : word;
    if (g.measureText(next).width > w && out.at(-1)) out.push(word); else out[out.length - 1] = next;
  }
  return out;
}
