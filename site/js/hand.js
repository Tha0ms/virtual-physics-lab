// The student's gloved right hand. It rests at the edge of view, reaches for whatever is under the pointer,
// points at terminals, and closes round things to pick them up.
import * as THREE from 'three';
import { BENCH_Y, MAIN_BENCH } from './room.js';

const glove = () => new THREE.MeshStandardMaterial({ color: 0x3f7fd0, roughness: 0.5 });
// how far each joint bends: [knuckle, middle] for index, middle, ring, little; then the thumb
const POSES = {
  rest: { f: [[0.25, 0.4], [0.32, 0.5], [0.4, 0.55], [0.48, 0.6]], t: [0.15, 0.2] },
  open: { f: [[0.1, 0.45], [0.05, 0.5], [0.08, 0.5], [0.14, 0.5]], t: [-0.15, 0.1] },
  grip: { f: [[0.75, 0.75], [0.8, 0.8], [0.85, 0.85], [0.9, 0.9]], t: [0.5, 0.45] },
  point: { f: [[0.05, 0.1], [1.25, 1.5], [1.35, 1.5], [1.4, 1.5]], t: [0.6, 0.7] },
};

export class Hand {
  constructor(lab) {
    this.lab = lab;
    const skin = glove();
    const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    const bone = (parent, r, len) => { const g = new THREE.CapsuleGeometry(r, len, 4, 10); g.rotateX(Math.PI / 2); g.translate(0, 0, -len / 2); return add(parent, g, skin); };

    this.group = new THREE.Group();          // its origin is the point that touches things
    const body = (this.body = new THREE.Group());
    this.group.add(body);
    const palm = new THREE.SphereGeometry(1, 20, 14); palm.scale(0.043, 0.017, 0.052);
    add(body, palm, skin, 0, 0, 0.045);
    const heel = new THREE.SphereGeometry(1, 16, 12); heel.scale(0.032, 0.018, 0.034);
    add(body, heel, skin, -0.006, -0.002, 0.075);
    add(body, new THREE.CylinderGeometry(0.0235, 0.0235, 0.03, 24).rotateX(Math.PI / 2), skin, 0, 0, 0.097);
    add(body, new THREE.TorusGeometry(0.0235, 0.003, 8, 28), skin, 0, 0, 0.112); // rolled edge of the glove
    const end = new THREE.SphereGeometry(0.0232, 20, 12); end.scale(1, 1, 0.45);
    add(body, end, skin, 0, 0, 0.112);

    this.fingers = [[-0.028, 0.041, 0.04], [-0.0095, 0.045, 0.044], [0.0095, 0.042, 0.041], [0.027, 0.034, 0.033]].map(([x, a, b], i) => {
      const k = new THREE.Group(); k.position.set(x, 0.002, 0.004 + Math.abs(i - 1) * 0.004); k.rotation.y = -x * 2.2;
      bone(k, 0.0088 - i * 0.0004, a);
      const m = new THREE.Group(); m.position.z = -a; k.add(m);
      bone(m, 0.0078 - i * 0.0004, b);
      const tip = new THREE.Object3D(); tip.position.set(0, -0.004, -b - 0.006); m.add(tip);
      body.add(k);
      return { k, m, tip };
    });
    const tk = new THREE.Group(); tk.position.set(-0.034, -0.006, 0.062); tk.rotation.order = 'YXZ';
    bone(tk, 0.0105, 0.038);
    const tm = new THREE.Group(); tm.position.z = -0.038; tk.add(tm);
    bone(tm, 0.0092, 0.03);
    const ttip = new THREE.Object3D(); ttip.position.set(0, 0, -0.038); tm.add(ttip);
    body.add(tk);
    this.thumb = { k: tk, m: tm, tip: ttip };

    this.cur = structuredClone(POSES.rest);
    this.touch = 0; // 0: the index fingertip is the contact point; 1: between finger and thumb
    this.want = { kind: 'rest' };
    this.settled = false;
    this.side = 1;
    lab.scene.add(this.group);
  }

  /** Swap to the left hand, or back to the right. */
  set left(on) { this.side = on ? -1 : 1; this.body.scale.x = this.side; this.settled = false; this.lab.invalidate(); }
  get left() { return this.side === -1; }

  /** what: {kind:'rest'} | {kind:'open'|'grip'|'point'|'pinch', at:Vector3} */
  set(what) { if (what.kind !== this.want.kind) this.settled = false; this.want = what; }

  update(dt) {
    const { lab, want, group } = this, cam = lab.camera;
    const ease = (k) => 1 - Math.exp(-dt * k);
    // fingers
    const pose = POSES[want.kind === 'pinch' ? 'grip' : want.kind], c = this.cur;
    let change = 0;
    const to = (o, i, v) => { const d = (v - o[i]) * ease(16); o[i] += d; change = Math.max(change, Math.abs(d)); };
    pose.f.forEach((f, i) => { to(c.f[i], 0, f[0]); to(c.f[i], 1, f[1]); });
    to(c.t, 0, pose.t[0]); to(c.t, 1, pose.t[1]);
    this.fingers.forEach((f, i) => { f.k.rotation.x = -c.f[i][0]; f.m.rotation.x = -c.f[i][1]; });
    this.thumb.k.rotation.set(-0.25 - c.t[0] * 0.55, 0.35 - c.t[0] * 0.95, 0); this.thumb.m.rotation.y = -c.t[1] * 0.9;

    // put the touching point at the group's origin
    const pinch = want.kind === 'point' || want.kind === 'rest' ? 0 : 1;
    this.touch += (pinch - this.touch) * ease(16);
    this.body.position.set(0, 0, 0); this.body.updateMatrixWorld(true);
    const inv = group.matrixWorld.clone().invert(), v = new THREE.Vector3();
    const tip = this.fingers[0].tip.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv);
    const mid = this.thumb.tip.getWorldPosition(v).applyMatrix4(inv).add(tip).multiplyScalar(0.5);
    this.body.position.copy(tip.lerp(mid, this.touch)).negate();

    // where it should be, and which way it comes in: from the student's lower right
    const { side } = this;
    const shoulder = new THREE.Vector3(0.46 * side, -0.46, 0.02).applyQuaternion(cam.quaternion).add(cam.position);
    const pos = new THREE.Vector3(), rot = new THREE.Quaternion();
    if (want.at) {
      pos.copy(want.at);
      rot.setFromRotationMatrix(new THREE.Matrix4().lookAt(shoulder, pos, THREE.Object3D.DEFAULT_UP))
        .multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(want.kind === 'point' ? -0.1 : -0.4, 0.12 * side, -0.15 * side, 'YXZ')));
    } else {
      const { w, h } = lab.size, { vw, vh } = lab._visible(lab.inset);
      const fwd = cam.getWorldDirection(new THREE.Vector3());
      v.set(((vw * (0.5 + 0.3 * side)) / w) * 2 - 1, 1 - ((vh * (vw < 620 ? 0.62 : 0.84)) / h) * 2, 0.5).unproject(cam).sub(cam.position).normalize();
      pos.copy(cam.position).addScaledVector(v, 0.62 / v.dot(fwd));
      rot.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0.45, 0.3 * side, -0.25 * side, 'YXZ')));
    }
    // leaning in close, the resting hand would be inside the bench: put it out of sight instead
    const sunk = !want.at && pos.y < BENCH_Y + 0.08 && Math.abs(pos.x) < MAIN_BENCH.w / 2 && Math.abs(pos.z) < MAIN_BENCH.d / 2;
    if (group.visible === sunk) { group.visible = !sunk; lab.invalidate(); }
    const was = group.position.clone();
    // once holding something, or while resting as you walk, stay locked on so nothing lags or swims
    const tight = this.settled && (want.kind === 'grip' || want.kind === 'rest');
    if (tight) { group.position.copy(pos); group.quaternion.copy(rot); } else {
      group.position.lerp(pos, ease(want.kind === 'grip' ? 26 : 13));
      group.quaternion.slerp(rot, ease(13));
      if (group.position.distanceTo(pos) < 0.004) this.settled = true;
    }
    group.updateMatrixWorld(true);
    if (change > 0.002 || was.distanceToSquared(group.position) > 1e-8) lab.invalidate();
  }
}
