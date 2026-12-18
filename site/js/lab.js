// The 3D lab: renderer, camera, lights, picking, highlighting and camera moves.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildRoom, BENCH_Y, ROOM_BOUNDS } from './room.js';

const HOVER_COLOR = new THREE.Color(0x3a6fd8);
const HILITE_COLOR = new THREE.Color(0xffb020);
export const HOME_VIEW = { position: [0.0, BENCH_Y + 1.05, 2.55], target: [0, BENCH_Y + 0.15, 0] };

export class Lab {
  constructor(container) {
    this.container = container;
    this.Y = BENCH_Y;
    this.onHover = () => {};
    this.onPick = () => {};
    this.tickers = new Set();
    this.highlighted = new Set();
    this.hovered = null;
    this.tween = null;

    // smooth edges matter most here: leads and wires are only a pixel or two wide
    const r = (this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'default' }));
    r.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFShadowMap;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.05;
    r.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(r.domElement);
    r.domElement.setAttribute('tabindex', '0');
    r.domElement.setAttribute('aria-label', '3D view of the physics lab. Drag to look around.');

    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0xdfe6ee);
    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;

    scene.add(new THREE.HemisphereLight(0xffffff, 0x8a9aab, 0.9));
    const sun = new THREE.DirectionalLight(0xffffff, 1.6);
    sun.position.set(2.5, 5, 3);
    sun.target.position.set(0, BENCH_Y, 0);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    const sc = sun.shadow.camera;
    sc.left = -2.6; sc.right = 2.6; sc.top = 2.6; sc.bottom = -2.6; sc.near = 1; sc.far = 12;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    scene.add(sun, sun.target);

    buildRoom(scene);
    this.workspace = new THREE.Group();
    this.workspace.name = 'workspace';
    scene.add(this.workspace);

    const cam = (this.camera = new THREE.PerspectiveCamera(45, 1, 0.01, 60));
    cam.position.set(...HOME_VIEW.position);
    const ctl = (this.controls = new OrbitControls(cam, r.domElement));
    ctl.target.set(...HOME_VIEW.target);
    ctl.enableDamping = true;
    ctl.dampingFactor = 0.08;
    ctl.minDistance = 0.08;
    ctl.maxDistance = 6.5;
    ctl.maxPolarAngle = Math.PI * 0.53;
    ctl.zoomToCursor = true;
    ctl.listenToKeyEvents(r.domElement);
    ctl.addEventListener('start', () => { this.tween = null; });
    this.inset = { r: 0, b: 0 }; // pixels covered by the guide now, and once it has finished sliding
    this.goal = { r: 0, b: 0 };
    this.size = { w: 0, h: 0, pr: 0 };

    this.raycaster = new THREE.Raycaster();
    this.raycaster.params.Line.threshold = 0.002;
    this.pointer = new THREE.Vector2();
    this._bindPointer();

    this.clock = new THREE.Clock();
    new ResizeObserver(() => { if (this.resize()) this.onResize?.(); }).observe(container);
    this.needsRender = 2;
    this.lastRender = 0;
    ctl.addEventListener('change', () => this.invalidate());
    this.resize();
    const hv = this.homeView();
    cam.position.set(...hv.position);
    ctl.target.set(...hv.target);
    r.setAnimationLoop(() => this._frame());
  }

  /** Run the lab, or stop it completely while another screen is showing. */
  setActive(on) {
    this.clock.getDelta(); // don't count time spent away
    this.renderer.setAnimationLoop(on ? () => this._frame() : null);
    if (on) { this.resize(); this.invalidate(4); } else this.slide = null;
  }

  /** Match the canvas to its box. Resizing a canvas wipes it, so only do it when needed and redraw at once. */
  resize() {
    const w = this.container.clientWidth, h = this.container.clientHeight, pr = this.renderer.getPixelRatio();
    if (!w || !h || (this.size && this.size.w === w && this.size.h === h && this.size.pr === pr)) return false;
    this.size = { w, h, pr };
    this.renderer.setSize(w, h, false);
    this._applyInset();
    this.renderer.render(this.scene, this.camera);
    return true;
  }

  /**
   * The guide slides over the canvas instead of resizing it. Tell the camera how much is covered
   * (r px on the right, b px along the bottom) and the picture re-centres in what is left.
   */
  setInset(goal, animate = true) {
    if (goal.r === this.goal.r && goal.b === this.goal.b && (animate || !this.slide)) return;
    this.goal = { ...goal };
    if (animate) this.slide = { t: 0, from: { ...this.inset } };
    else { this.slide = null; this.inset = { ...goal }; this._applyInset(); }
    this.invalidate();
  }

  _applyInset() {
    const { w, h } = this.size, { r, b } = this.inset;
    const { vw, vh, fh } = this._visible(this.inset);
    this.camera.setViewOffset(vw, fh, 0, (fh - vh) / 2, w, h);
    // don't spend effort drawing behind the guide once it has stopped moving
    this.renderer.setScissorTest(!this.slide && (r > 0 || b > 0));
    this.renderer.setScissor(0, b, vw, vh);
  }

  /**
   * The uncovered part of the canvas, vw by vh. fh is the height the camera's field of view spans: on tall,
   * narrow screens that is set by the width, so hiding the guide shows more above and below instead of zooming in.
   */
  _visible({ r, b }) {
    const vw = Math.max(80, this.size.w - r), vh = Math.max(80, this.size.h - b);
    return { vw, vh, fh: Math.min(vh, vw / 0.85) };
  }

  get shape() { const { vw, fh } = this._visible(this.goal); return vw / fh; }

  /** Ease something from where it was to where it has just been put. */
  glide(obj, from, ms = 150) {
    const to = obj.position.clone(), last = from.clone();
    obj.position.copy(from);
    let t = 0;
    const stop = this.tick((dt) => {
      if (!obj.parent || obj.position.distanceToSquared(last) > 1e-10) return stop(); // moved by something else
      t = Math.min(1, t + (dt * 1000) / ms);
      obj.position.lerpVectors(from, to, 1 - (1 - t) ** 3);
      last.copy(obj.position);
      this.invalidate();
      if (t === 1) stop();
    });
  }

  // ---------- workspace ----------
  add(obj, pos) {
    if (pos) obj.position.set(...pos);
    this.workspace.add(obj);
    return obj;
  }

  clear() {
    this.setHighlight([]);
    this._setHover(null);
    for (const fn of [...this.tickers]) if (fn.__workspace) this.tickers.delete(fn);
    const kids = [...this.workspace.children];
    for (const k of kids) {
      this.workspace.remove(k);
      k.traverse((o) => {
        if (!o.isMesh) return;
        o.geometry?.dispose();
        for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); }
      });
    }
  }

  /** All placed apparatus, optionally filtered by catalogue id. */
  apparatus(id) {
    const out = [];
    this.workspace.traverse((o) => { if (o.userData.apparatusId && (!id || o.userData.apparatusId === id)) out.push(o); });
    return out;
  }

  /** Run fn(dt, t) every frame. Workspace tickers are removed by clear(). Returns a remover. */
  tick(fn, { workspace = true } = {}) {
    fn.__workspace = workspace;
    this.tickers.add(fn);
    return () => this.tickers.delete(fn);
  }

  // ---------- picking ----------
  _bindPointer() {
    const el = this.renderer.domElement;
    let down = null;
    el.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
    el.addEventListener('pointerup', (e) => {
      if (!down || this.picking === false) return;
      const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
      down = null;
      if (moved > 6) return;
      const hit = this._pick(e);
      this.onPick(hit, e);
    });
    el.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch' || this.picking === false) return;
      const hit = this._pick(e);
      this._setHover(hit);
      this.onHover(hit, e);
    });
    el.addEventListener('pointerleave', () => { if (this.picking === false) return; this._setHover(null); this.onHover(null); });
  }

  _pick(e) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObject(this.workspace, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.apparatusId) o = o.parent;
      if (o && o.visible) return o;
    }
    return null;
  }

  // ---------- highlighting ----------
  /** Meshes that belong to this apparatus (not to apparatus nested inside it). */
  static ownMeshes(app) {
    const out = [];
    const walk = (o) => {
      if (o !== app && o.userData.apparatusId) return;
      if (o.isMesh) out.push(o);
      o.children.forEach(walk);
    };
    walk(app);
    return out;
  }

  _paint(app, color, amount) {
    for (const m of Lab.ownMeshes(app)) {
      for (const mat of [].concat(m.material)) {
        if (!mat.emissive) continue;
        if (!mat.userData.baseEmissive) mat.userData.baseEmissive = mat.emissive.clone();
        mat.emissive.copy(mat.userData.baseEmissive).lerp(color, amount);
      }
    }
  }

  _setHover(app) {
    if (this.hovered === app) return;
    const prev = this.hovered;
    this.hovered = app;
    if (prev) this._paint(prev, HILITE_COLOR, this.highlighted.has(prev) ? 0.05 : 0);
    if (app) this._paint(app, HOVER_COLOR, 0.12);
    this.renderer.domElement.style.cursor = app ? 'pointer' : '';
    this.invalidate();
  }

  /** Persistently pulse these apparatus objects. */
  setHighlight(objs) {
    for (const o of this.highlighted) this._paint(o, HILITE_COLOR, 0);
    this.highlighted = new Set(objs.filter(Boolean));
    for (const o of this.highlighted) this._paint(o, HILITE_COLOR, 0.05); // steady glow: no constant redraws
    this.invalidate();
  }

  /** Ask for the scene to be drawn again (it is only drawn when something changes). */
  invalidate(frames = 2) { this.needsRender = Math.max(this.needsRender || 0, frames); }

  // ---------- camera ----------
  /** Smoothly move the camera. view = {position, target} or an Object3D to frame. */
  focus(view, { duration = 600, distance, elevation } = {}) {
    let toPos, toTarget;
    if (view?.isObject3D) {
      const box = new THREE.Box3().setFromObject(view);
      const size = box.getSize(new THREE.Vector3());
      toTarget = box.getCenter(new THREE.Vector3());
      const dist = distance ?? Math.max(0.45, Math.max(size.x, size.y, size.z) * 2 + 0.3);
      const dir = this.camera.position.clone().sub(this.controls.target);
      dir.y = 0;
      if (dir.lengthSq() < 1e-6) dir.set(0, 0, 1);
      dir.normalize();
      const el = elevation ?? 0.45;
      toPos = toTarget.clone().addScaledVector(dir, dist * Math.cos(el)).add(new THREE.Vector3(0, dist * Math.sin(el), 0));
    } else {
      toPos = new THREE.Vector3(...view.position);
      toTarget = new THREE.Vector3(...view.target);
      // hand-picked views assume a wide window, so stand further back on a narrow one
      if (!view.fitted) toPos.sub(toTarget).multiplyScalar(THREE.MathUtils.clamp(1.15 / this.shape, 1, 1.8)).add(toTarget);
    }
    this.invalidate();
    if (!duration) { this.tween = null; this.camera.position.copy(toPos); this.controls.target.copy(toTarget); return; }
    this.tween = {
      t: 0, duration: duration / 1000,
      fromPos: this.camera.position.clone(), fromTarget: this.controls.target.clone(),
      toPos, toTarget,
    };
  }

  /** Frame the main bench, backing off further on narrow screens. */
  home() { this.focus(this.homeView()); }

  homeView() {
    const vfov = THREE.MathUtils.degToRad(this.camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * this.shape);
    const d = Math.min(3.3, Math.max(1.6, 1.0 / Math.tan(hfov / 2)));
    const dir = new THREE.Vector3(0, 0.75, 1).normalize();
    const target = new THREE.Vector3(0, BENCH_Y + 0.05, -0.1);
    return { position: target.clone().addScaledVector(dir, d).toArray(), target: target.toArray() };
  }

  /** The eight corners of each object's own box, in world space. */
  static corners(objs) {
    const b = new THREE.Box3();
    return objs.flatMap((o) => {
      const box = new THREE.Box3();
      o.updateWorldMatrix(true, true);
      for (const m of Lab.ownMeshes(o)) {
        if (m.userData.picker || m.userData.hull || !m.visible) continue;
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        box.union(b.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
      }
      if (box.isEmpty()) return [];
      const { min: n, max: x } = box;
      return [0, 1, 2, 3, 4, 5, 6, 7].map((i) => new THREE.Vector3(i & 1 ? x.x : n.x, i & 2 ? x.y : n.y, i & 4 ? x.z : n.z));
    });
  }

  /** A copy of the camera as it will be when the guide has finished sliding. */
  _plainCamera() {
    const cam = this.camera.clone();
    const { vw, vh, fh } = this._visible(this.goal);
    cam.setViewOffset(vw, fh, 0, (fh - vh) / 2, vw, vh);
    return cam;
  }

  /** Are all these objects comfortably on screen (allowing for the tray along the bottom)? */
  inView(objs) {
    const cam = this._plainCamera();
    cam.updateMatrixWorld();
    return Lab.corners(objs).every((c) => { const p = c.clone().project(cam); return Math.abs(p.x) < 0.98 && p.y < 0.95 && p.y > -0.64; });
  }

  /** A camera view that fits all of objs on screen, looking from direction dir. */
  viewOf(objs, { dir = [0.12, 0.62, 1], bottom = 0.62, side = 0.9, top = 0.84, min = 0 } = {}) {
    const pts = Lab.corners(objs);
    if (!pts.length) return this.homeView();
    const target = new THREE.Box3().setFromPoints(pts).getCenter(new THREE.Vector3());
    const d = new THREE.Vector3(...dir).normalize();
    const cam = this._plainCamera(), { vh, fh } = this._visible(this.goal), tall = vh / fh;
    const aim = () => { cam.position.copy(target).addScaledVector(d, dist); cam.lookAt(target); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return pts.map((c) => c.clone().project(cam)); };
    let dist = 0.08;
    for (let pass = 0; pass < 3; pass++) {
      dist = 0.08;
      let seen = [];
      for (let i = 0; i < 110; i++, dist *= 1.05) {
        seen = aim();
        const w = Math.max(...seen.map((p) => p.x)) - Math.min(...seen.map((p) => p.x)), h = Math.max(...seen.map((p) => p.y)) - Math.min(...seen.map((p) => p.y));
        if (seen.every((p) => p.z < 1) && w < 2 * side && h < top + bottom) break;
      }
      // slide the target so the group is centred in the space that isn't covered by the tray
      const mx = (Math.max(...seen.map((p) => p.x)) + Math.min(...seen.map((p) => p.x))) / 2;
      const my = (Math.max(...seen.map((p) => p.y)) + Math.min(...seen.map((p) => p.y))) / 2 - (top - bottom) / 2;
      const half = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * dist;
      target.addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), mx * half * cam.aspect)
        .addScaledVector(new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1), my * half * tall);
    }
    return { position: target.clone().addScaledVector(d, Math.max(min, dist)).toArray(), target: target.toArray(), fitted: true };
  }

  /** Screen position (px, relative to the canvas) of a world point. */
  toScreen(v) {
    const p = v.clone().project(this.camera);
    const el = this.renderer.domElement;
    return { x: ((p.x + 1) / 2) * el.clientWidth, y: ((1 - p.y) / 2) * el.clientHeight, visible: p.z < 1 };
  }

  /**
   * Graphics quality: 0 = full, 1 = lower resolution, 2 = simpler shadows, 3 = no shadows.
   * Steps down automatically if the frame rate stays low (slow Chromebooks, older tablets).
   */
  setQuality(level) {
    this.quality = Math.max(0, Math.min(3, level));
    const r = this.renderer;
    r.setPixelRatio(this.quality >= 1 ? 1 : Math.min(window.devicePixelRatio, 1.5));
    const sun = this.scene.children.find((o) => o.isDirectionalLight);
    if (sun) {
      const size = this.quality >= 2 ? 512 : 1024;
      if (sun.shadow.mapSize.x !== size) { sun.shadow.mapSize.set(size, size); sun.shadow.map?.dispose(); sun.shadow.map = null; }
    }
    r.shadowMap.type = this.quality >= 2 ? THREE.BasicShadowMap : THREE.PCFShadowMap;
    r.shadowMap.enabled = this.quality < 3;
    // only rebuild the materials when the kind of shadow changes: it causes a visible hitch
    const kind = this.quality >= 3 ? 2 : this.quality >= 2 ? 1 : 0;
    if (kind !== (this._shadowKind || 0)) this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
    this._shadowKind = kind;
    this.resize();
    this.invalidate();
    this.onQuality?.(this.quality);
  }

  /** Measures frame rate only while the scene is being redrawn continuously. */
  _watchPerformance(interval) {
    if (document.visibilityState !== 'visible' || this.lockQuality) return;
    const p = (this._perf ||= { t: 0, n: 0, slow: 0 });
    p.t += interval; p.n += 1;
    if (p.n < 90) return;
    const fps = p.n / p.t;
    this.fps = fps;
    p.t = 0; p.n = 0;
    p.slow = fps < 24 ? p.slow + 1 : 0;
    if (p.slow >= 2 && (this.quality || 0) < 3) { p.slow = 0; this.setQuality((this.quality || 0) + 1); }
  }

  _frame() {
    const raw = this.clock.getDelta();
    const dt = Math.min(raw, 0.05);
    const t = this.clock.elapsedTime;

    if (this.tween) {
      const tw = this.tween;
      tw.t += Math.min(raw, 0.25) / tw.duration;
      const k = tw.t >= 1 ? 1 : tw.t < 0.5 ? 4 * tw.t ** 3 : 1 - (-2 * tw.t + 2) ** 3 / 2;
      this.camera.position.lerpVectors(tw.fromPos, tw.toPos, k);
      this.controls.target.lerpVectors(tw.fromTarget, tw.toTarget, k);
      if (tw.t >= 1) this.tween = null;
    }

    if (this.slide) {
      const s = this.slide;
      s.t = Math.min(1, s.t + Math.min(raw, 0.1) / 0.26);
      const k = 1 - (1 - s.t) ** 3;
      for (const side of ['r', 'b']) this.inset[side] = s.from[side] + (this.goal[side] - s.from[side]) * k;
      if (s.t === 1) this.slide = null;
      this._applyInset();
      this.invalidate();
    }

    // keep the camera inside the room
    const c = this.camera.position, b = ROOM_BOUNDS;
    c.x = THREE.MathUtils.clamp(c.x, b.minX, b.maxX);
    c.z = THREE.MathUtils.clamp(c.z, b.minZ, b.maxZ);
    c.y = THREE.MathUtils.clamp(c.y, 0.15, b.maxY);
    const tg = this.controls.target;
    tg.x = THREE.MathUtils.clamp(tg.x, b.minX, b.maxX);
    tg.z = THREE.MathUtils.clamp(tg.z, b.minZ, b.maxZ);
    tg.y = THREE.MathUtils.clamp(tg.y, 0.1, b.maxY);

    this.beforeTick?.(); // pointer first, so leads follow a dragged item in the same frame
    for (const fn of [...this.tickers]) fn(dt, t);
    if (this.controls.update()) { this.invalidate(); this.movingUntil = performance.now() + 250; }
    if (this.tween) this.invalidate();

    // Draw only when something has changed, plus a slow refresh as a safety net.
    const now = performance.now();
    const since = now - this.lastRender;
    // slower devices draw experiments at 30 fps, but anything under the student's hand at full rate
    const hands = this.tween || this.slide || now < (this.movingUntil || 0);
    const maxFps = (this.quality || 0) >= 1 && !hands ? 30 : 60;
    const due = this.needsRender > 0 ? since >= 1000 / maxFps - 2 : since > 500;
    if (!due) return;
    if (this.needsRender > 0 && this._prevDrawn && since < 120) this._watchPerformance(since / 1000);
    this._prevDrawn = this.needsRender > 0;
    this.needsRender = Math.max(0, this.needsRender - 1);
    this.lastRender = now;
    this.renderCount = (this.renderCount || 0) + 1;
    this.renderer.render(this.scene, this.camera);
  }
}
