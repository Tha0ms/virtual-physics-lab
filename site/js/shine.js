// What shiny things in the lab reflect: a rough copy of the room, with daylight and ceiling lights far brighter than the
// walls, which is what makes metal look like metal and glass look like glass. Drawn once, when the lab opens.
import * as THREE from 'three';

export function labReflections() {
  const s = new THREE.Scene(), flat = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide });
  const put = (w, h, m, x, y, z, rx = 0, ry = 0) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.set(rx, ry, 0); s.add(p); };
  const Q = Math.PI / 2, wall = flat(0xe9dcc4, 0.8), dado = flat(0x8a979a, 0.72), wood = flat(0xb7a48c, 0.8);
  put(9, 9, flat(0xe9eef4, 0.9), 0, 2.5, 0, Q); put(9, 9, wood, 0, -1.7, 0, Q); put(3.8, 2.6, flat(0x9fb4b8, 0.82), 0, -0.8, 0, Q); // ceiling, floor, and the bench you are looking down at
  for (const [x, z, r] of [[0, -4, 0], [0, 4, 0], [-4, 0, Q], [4, 0, Q]]) { put(9, 2.9, wall, x, 1.1, z, 0, r); put(9, 1.7, dado, x * 0.995, -0.95, z * 0.995, 0, r); }
  put(7, 1.1, flat(0xb98a4e, 0.55), 0, -1, -3.9); put(7, 0.09, flat(0x39424a, 0.5), 0, -0.42, -3.86); put(2.3, 1.2, flat(0xffffff, 1.05), 0, 1, -3.9); // cupboards, worktop, whiteboard
  put(1.1, 2.4, flat(0x6e4526, 0.4), 3.9, -0.3, 1.6, 0, Q); put(0.9, 2.6, flat(0x20262c, 0.5), 1.9, 0.1, 3.95); put(3.4, 1.5, flat(0xfff3df, 2.4), -0.9, 0.75, 3.93); // the door, a dark cupboard, and light from the end you are standing at
  for (const z of [-1.7, 0.4, 2.5]) { put(1.5, 1.9, flat(0xe8f3ff, 13), -3.9, 0.95, z, 0, Q); put(0.07, 1.9, flat(0xffffff, 0.7), -3.86, 0.95, z, 0, Q); put(1.5, 0.07, flat(0xffffff, 0.7), -3.86, 1.1, z, 0, Q); } // windows
  for (const x of [-1.9, 1.3]) for (const z of [-1.5, 1.3]) put(1.7, 0.42, flat(0xf6f8ff, 10), x, 2.44, z, Q); // ceiling lights
  return s;
}
