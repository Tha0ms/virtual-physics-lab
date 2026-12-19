// Physics purgatory: what is behind the lab door. Loaded only when someone tries to leave.
// It borrows the lab's renderer, so the experiment on the bench waits exactly as it was.
import * as THREE from 'three';
import { createApparatus } from './apparatus/catalogue.js';
import { canvasTexture } from './apparatus/kit.js';

const RELICS = ['oscilloscope', 'powerSupply', 'clampStand', 'voltmeter', 'micrometer', 'balance', 'newtonMeter', 'stopwatch', 'signalGenerator', 'rayBox', 'ammeter', 'measuringCylinder', 'trolley', 'loudspeaker', 'digitalTimer', 'leslieCube', 'laser', 'rheostat'];
const GRAVES = [['Zero error', 'Never checked'], ['The units', 'Left off the answer'], ['Parallax', 'Read from above'], ['The graph', 'Failed to label its axes'], ['“Human error”', 'Was the whole evaluation'], ['The anomaly', 'Included in the mean'], ['3 sig. figs', 'Rounded too soon'], ['Control variable', 'Nobody controlled it']];
const R = 8.6; // how far you can wander

/** Mottled rust, with holes where it has been eaten away. */
function decay() {
  const spots = (ctx, n, size, colours) => { for (let i = 0; i < n; i++) { ctx.fillStyle = colours[i % colours.length]; const x = Math.random() * 256, y = Math.random() * 256, r = (0.2 + Math.random()) * size; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { ctx.beginPath(); ctx.ellipse(x + dx, y + dy, r, r * (0.5 + Math.random() * 0.5), Math.random() * 3, 0, 7); ctx.fill(); } } };
  const rust = canvasTexture(256, 256, (c) => { c.fillStyle = '#cbb8a6'; c.fillRect(0, 0, 256, 256); spots(c, 46, 26, ['rgba(176,88,38,.5)', 'rgba(104,66,46,.4)', 'rgba(122,146,92,.4)', 'rgba(206,132,74,.4)']); spots(c, 520, 3.4, ['rgba(58,32,20,.55)', 'rgba(240,160,86,.5)', 'rgba(140,160,92,.5)']); });
  const holes = canvasTexture(256, 256, (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); spots(c, 30, 13, ['#000']); spots(c, 80, 4, ['#000']); });
  const rock = canvasTexture(256, 256, (c) => { c.fillStyle = '#a39a92'; c.fillRect(0, 0, 256, 256); spots(c, 40, 30, ['rgba(120,108,100,.3)', 'rgba(196,186,174,.3)']); spots(c, 240, 2.4, ['rgba(60,50,44,.4)', 'rgba(130,146,96,.4)']); });
  for (const t of [rust, holes, rock]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { rust, holes, rock };
}

/** Age something a few hundred years: rust it, bend it and make it sag. */
function rot(obj, { rust, holes }) {
  // a trace of the old paint still shows through the rust
  const aged = (m, holed) => {
    if (m.map) return new THREE.MeshLambertMaterial({ color: 0xc9a384, map: m.map, side: THREE.DoubleSide, transparent: m.transparent }); // faded dials and scales
    const c = (m.color || new THREE.Color(1, 1, 1)).clone().lerp(new THREE.Color(0xc49a78), 0.36), l = Math.max(c.r, c.g, c.b); if (l < 0.45) c.multiplyScalar(0.45 / Math.max(l, 0.02)); return new THREE.MeshLambertMaterial({ color: c, map: rust, alphaMap: holed ? holes : null, alphaTest: holed ? 0.5 : 0, side: THREE.DoubleSide }); };
  const box = new THREE.Box3().setFromObject(obj), size = box.getSize(new THREE.Vector3()), v = new THREE.Vector3(), gone = [];
  let i = 0;
  obj.updateMatrixWorld(true);
  obj.traverse((m) => {
    if (m.isLine || m.isPoints || m.isSprite) { gone.push(m); return; }
    if (!m.isMesh) return;
    if (!m.visible || m.material.visible === false) { gone.push(m); return; }
    if (i > 3 && Math.random() < 0.13) { gone.push(m); return; } // bits have dropped off
    m.geometry = m.geometry.clone();
    const p = m.geometry.attributes.position, inv = m.matrixWorld.clone().invert();
    for (let k = 0; k < p.count; k++) {
      v.fromBufferAttribute(p, k).applyMatrix4(m.matrixWorld);
      const u = (v.x - box.min.x) / (size.x || 1) - 0.5, t = (v.y - box.min.y) / (size.y || 1);
      v.y -= u * u * size.y * 0.5; v.x += Math.sin(t * 2.6) * size.x * 0.09; v.z += Math.sin(t * 3.4 + u * 4) * size.z * 0.07;
      v.applyMatrix4(inv); p.setXYZ(k, v.x, v.y, v.z);
    }
    m.geometry.computeVertexNormals();
    m.material = aged([].concat(m.material)[0], i++ % 3 === 1);
    m.castShadow = m.receiveShadow = false;
  });
  gone.forEach((m) => m.removeFromParent());
  return obj;
}

function stone([name, how], tex) {
  const shape = new THREE.Shape(); shape.moveTo(-0.5, 0); shape.lineTo(-0.5, 0.95); shape.absarc(0, 0.95, 0.5, Math.PI, 0, true); shape.lineTo(0.5, 0);
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 }), new THREE.MeshLambertMaterial({ color: 0xffffff, map: tex })));
  const words = canvasTexture(512, 420, (c) => {
    c.textAlign = 'center'; c.fillStyle = '#23130d';
    c.font = '600 44px Georgia, serif'; c.fillText('Here lies', 256, 92);
    c.font = `bold ${name.length > 13 ? 54 : 66}px Georgia, serif`; c.fillText(name, 256, 196, 480);
    c.font = 'italic 42px Georgia, serif'; c.fillText(how, 256, 290, 480);
  });
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.94, 0.77), new THREE.MeshBasicMaterial({ map: words, transparent: true, fog: true }));
  face.position.set(0, 0.82, 0.184); g.add(face);
  return g;
}

export class Purgatory {
  constructor(lab, onLeave) {
    Object.assign(this, { lab, onLeave });
    this.calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const scene = (this.scene = new THREE.Scene());
    scene.fog = new THREE.FogExp2(0x8a3318, 0.075);
    // a sky like the inside of a furnace
    const sky = canvasTexture(8, 256, (c) => { const g = c.createLinearGradient(0, 0, 0, 256); [['#1c0705', 0], ['#4a150c', 0.3], ['#8a3318', 0.5], ['#8a3318', 1]].forEach(([k, at]) => g.addColorStop(at, k)); c.fillStyle = g; c.fillRect(0, 0, 8, 256); });
    scene.add(new THREE.Mesh(new THREE.SphereGeometry(40, 24, 16), new THREE.MeshBasicMaterial({ map: sky, side: THREE.BackSide, fog: false, toneMapped: false })));
    scene.add(new THREE.HemisphereLight(0xffc9a0, 0x8a4a30, 2.4));
    const glow = new THREE.DirectionalLight(0xff9a55, 2.6); glow.position.set(3, 4, -6); scene.add(glow);
    this.camera = new THREE.PerspectiveCamera(62, 1, 0.05, 60);
    const tex = decay();
    this.lantern = new THREE.PointLight(0xffd9a6, 16, 11, 1.6); scene.add(this.lantern);

    const ground = new THREE.PlaneGeometry(60, 60, 70, 70).rotateX(-Math.PI / 2), p = ground.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); p.setY(i, (Math.sin(x * 1.3) * Math.cos(z * 1.1) * 0.1 + Math.sin(x * 0.35 + z * 0.5) * 0.3) * Math.min(1, d / 5) + Math.max(0, d - 13) * 0.35); }
    ground.computeVertexNormals();
    const ash = tex.rust.clone(); ash.repeat.set(16, 16); ash.needsUpdate = true;
    scene.add(new THREE.Mesh(ground, new THREE.MeshLambertMaterial({ map: ash, color: 0x8f6f60 })));

    // rotted instruments, far larger than life, looming all the way round
    this.sway = [];
    RELICS.forEach((id, i) => {
      const a = (i / RELICS.length) * Math.PI * 2 + 0.17, d = 4.3 + (i % 3) * 1.9;
      const obj = rot(createApparatus(id), tex), box = new THREE.Box3().setFromObject(obj), s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
      const g = new THREE.Group(); obj.position.set(obj.position.x - c.x, obj.position.y - box.min.y, obj.position.z - c.z); g.add(obj);
      g.scale.setScalar((1.7 + (i % 3) * 0.9) / Math.max(s.x, s.y, s.z));
      g.position.set(Math.sin(a) * d, -0.14, -Math.cos(a) * d);
      g.rotation.set((Math.random() - 0.5) * 0.5, -a + (Math.random() - 0.5) * 0.9, (Math.random() - 0.5) * 0.55);
      if (i % 4 === 1) { g.position.y = 1.7 + (i % 5) * 0.22; this.sway.push({ g, y: g.position.y, k: i }); } // some of them float
      scene.add(g);
    });
    GRAVES.forEach((t, i) => { const a = (i / (GRAVES.length - 1) - 0.5) * Math.PI * 1.62 + 0.36, g = stone(t, tex.rock), d = 3 + (i % 2) * 0.5; g.position.set(Math.sin(a) * d, -0.1, -Math.cos(a) * d); g.rotation.set(-0.06, -a, (i % 2 ? 1 : -1) * 0.07); scene.add(g); });

    // the way back
    const door = (this.door = new THREE.Group());
    const way = new THREE.Mesh(new THREE.PlaneGeometry(1, 2.1), new THREE.MeshBasicMaterial({ color: 0xfff3d2, fog: false, toneMapped: false })); way.position.y = 1.05;
    const post = new THREE.MeshLambertMaterial({ map: tex.rust, color: 0x7a6a60 }), bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.12), post); m.position.set(x, y, 0); door.add(m); };
    bar(0.12, 2.2, -0.56, 1.1); bar(0.12, 2.2, 0.56, 1.1); bar(1.24, 0.12, 0, 2.2); door.add(way);
    door.position.set(0, 0, 5.6); door.rotation.y = Math.PI; scene.add(door);
    const lamp = new THREE.PointLight(0xffe2a8, 14, 8); lamp.position.set(0, 1.5, 5); scene.add(lamp);

    // embers
    const n = 260, e = new Float32Array(n * 3); for (let i = 0; i < n; i++) { e[i * 3] = (Math.random() - 0.5) * 20; e[i * 3 + 1] = Math.random() * 6; e[i * 3 + 2] = (Math.random() - 0.5) * 20; }
    this.embers = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(e, 3)), new THREE.PointsMaterial({ color: 0xffb45e, size: 0.05, transparent: true, depthWrite: false, toneMapped: false, map: canvasTexture(32, 32, (c) => { const g = c.createRadialGradient(16, 16, 0, 16, 16, 16); g.addColorStop(0, '#fff'); g.addColorStop(0.35, 'rgba(255,255,255,.7)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, 32, 32); }) }));
    scene.add(this.embers);

    this.pos = new THREE.Vector3(0, 1.62, 0.6); this.yaw = 0; this.pitch = -0.02; this.t = 0; this.held = new Set(); this.ptr = null;
    this.off = new AbortController();
    const on = (el, type, fn, o = {}) => el.addEventListener(type, fn, { signal: this.off.signal, ...o }), el = lab.renderer.domElement;
    on(el, 'pointerdown', (ev) => { this.ptr = { x: ev.clientX, y: ev.clientY, moved: 0 }; });
    on(window, 'pointermove', (ev) => {
      if (!this.ptr) return;
      const way2 = ev.pointerType === 'touch' ? 1 : -1, dx = ev.clientX - this.ptr.x, dy = ev.clientY - this.ptr.y, k = (way2 * 1.08) / Math.max(200, el.clientHeight);
      this.yaw += dx * k; this.pitch = THREE.MathUtils.clamp(this.pitch + dy * k, -1.2, 1.1);
      this.ptr = { x: ev.clientX, y: ev.clientY, moved: this.ptr.moved + Math.hypot(dx, dy) };
    });
    on(window, 'pointerup', (ev) => { const tap = this.ptr && this.ptr.moved < 8 && ev.target === el; this.ptr = null; if (tap && this.hits(ev)) this.onLeave(); });
    on(window, 'keydown', (ev) => { if (ev.code === 'Escape') { this.onLeave(); return; } if (/^(Key[WASD]|Arrow)/.test(ev.code) && !ev.metaKey && !ev.ctrlKey) { this.held.add(ev.code); if (ev.code.startsWith('Arrow')) ev.preventDefault(); } });
    on(window, 'keyup', (ev) => this.held.delete(ev.code));
    on(window, 'blur', () => this.held.clear());
  }

  hits(ev) {
    const r = this.lab.renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, 1 - ((ev.clientY - r.top) / r.height) * 2), this.camera);
    return ray.intersectObject(this.door, true).length > 0;
  }

  frame(dt) {
    this.t += dt;
    const h = this.held, f = (h.has('KeyW') || h.has('ArrowUp') ? 1 : 0) - (h.has('KeyS') || h.has('ArrowDown') ? 1 : 0), s = (h.has('KeyD') ? 1 : 0) - (h.has('KeyA') ? 1 : 0);
    this.yaw += ((h.has('ArrowLeft') ? 1 : 0) - (h.has('ArrowRight') ? 1 : 0)) * 1.6 * dt;
    const c = Math.cos(this.yaw), q = Math.sin(this.yaw);
    this.pos.x += (-q * f + c * s) * 1.5 * dt; this.pos.z += (-c * f - q * s) * 1.5 * dt;
    const far = Math.hypot(this.pos.x, this.pos.z); if (far > R) { this.pos.x *= R / far; this.pos.z *= R / far; }
    this.camera.position.copy(this.pos); this.lantern.position.copy(this.pos); this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    if (!this.calm) {
      for (const { g, y, k } of this.sway) { g.position.y = y + Math.sin(this.t * 0.6 + k) * 0.12; g.rotation.y += dt * 0.07; }
      const p = this.embers.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const v = p.getY(i) + dt * (0.12 + (i % 5) * 0.05); p.setY(i, v > 6 ? 0 : v); } p.needsUpdate = true;
    }
    this.draw();
    if (Math.abs(this.pos.x) < 0.5 && this.pos.z > 5.1) this.onLeave(); // walked out through the door
  }

  draw() {
    const { w, h } = this.lab.size, r = this.lab.renderer;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    r.render(this.scene, this.camera);
  }

  dispose() {
    this.off.abort();
    const seen = new Set();
    this.scene.traverse((o) => { o.geometry?.dispose(); for (const m of [].concat(o.material || [])) if (!seen.has(m)) { seen.add(m); m.map?.dispose(); m.alphaMap?.dispose(); m.dispose(); } });
  }
}
