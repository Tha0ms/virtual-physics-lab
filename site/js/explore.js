// Lays every piece of apparatus out on the benches for "Explore the lab".
import * as THREE from 'three';
import { APPARATUS, createApparatus } from './apparatus/catalogue.js';
import { MAIN_BENCH, BACK_BENCH, BENCH_Y } from './room.js';

const GAP = 0.09;

/** Wrap obj so its bounding box sits on y = 0, centred on x and z. */
function normalise(obj) {
  const box = new THREE.Box3().setFromObject(obj);
  const c = box.getCenter(new THREE.Vector3());
  obj.position.x -= c.x;
  obj.position.z -= c.z;
  obj.position.y -= box.min.y;
  return box.getSize(new THREE.Vector3());
}

export function layoutExplore(lab, filter = () => true) {
  lab.clear();
  const items = [];
  for (const def of APPARATUS) {
    if (!filter(def)) continue;
    const obj = createApparatus(def.id, def.exploreOpts || {});
    if (def.exploreRotation) obj.rotation.set(...def.exploreRotation);
    obj.updateMatrixWorld(true);
    const holder = new THREE.Group();
    holder.add(obj);
    const size = normalise(obj);
    items.push({ def, obj, holder, size });
  }
  // tall things at the back
  items.sort((a, b) => b.size.y - a.size.y);

  const benches = [
    { x0: MAIN_BENCH.x - 1.15, x1: MAIN_BENCH.x + 1.15, z0: MAIN_BENCH.z - MAIN_BENCH.d / 2 + 0.1, z1: MAIN_BENCH.z + MAIN_BENCH.d / 2 - 0.08 },
    { x0: BACK_BENCH.x - BACK_BENCH.w / 2 + 0.15, x1: BACK_BENCH.x + BACK_BENCH.w / 2 - 0.15, z0: BACK_BENCH.z - BACK_BENCH.d / 2 + 0.08, z1: BACK_BENCH.z + BACK_BENCH.d / 2 - 0.05 },
  ];
  let b = 0;
  let row = [], rowDepth = 0, x = benches[0].x0, z = benches[0].z0;

  const flush = () => {
    if (!row.length) return;
    const used = x - GAP - benches[b].x0;
    const shift = (benches[b].x1 - benches[b].x0 - used) / 2; // centre the row
    for (const it of row) {
      it.holder.position.set(it.cx + shift, BENCH_Y, z + rowDepth / 2);
      lab.add(it.holder);
    }
    z += rowDepth + GAP;
    row = []; rowDepth = 0; x = benches[b].x0;
  };

  for (const it of items) {
    const w = it.size.x, d = it.size.z;
    if (x + w > benches[b].x1) flush();
    if (z + d > benches[b].z1 && b < benches.length - 1) {
      flush();
      b += 1; x = benches[b].x0; z = benches[b].z0;
    }
    it.cx = x + w / 2;
    row.push(it);
    rowDepth = Math.max(rowDepth, d);
    x += w + GAP;
  }
  flush();
  return items.map((i) => i.obj);
}
