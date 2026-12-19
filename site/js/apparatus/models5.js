// Apparatus models, part 5: safety kit.
import { THREE, std, metal, plastic, mesh, box, cyl, at, group } from './kit.js';

/**
 * A G-clamp. The origin is the underside of the top jaw, where it presses on whatever it is holding,
 * and the frame stands out in front (+z) and reaches down behind the edge of the bench.
 */
export function gClamp() {
  const iron = std(0x2459a8, { roughness: 0.45, metalness: 0.35 }), steel = metal(0xc3c9cf);
  const back = 0.034, drop = 0.1;
  const pad = cyl(0.011, 0.011, 0.005, steel, 24);
  const screw = cyl(0.0048, 0.0048, 0.085, steel, 16);
  const bar = cyl(0.0026, 0.0026, 0.06, steel, 12); bar.rotation.z = Math.PI / 2;
  return group(
    at(box(0.018, 0.016, back + 0.022, iron, 0.004), 0, 0.011, back / 2),      // top jaw
    at(box(0.018, drop + 0.032, 0.016, iron, 0.004), 0, -drop / 2 + 0.003, back + 0.008), // back of the G
    at(box(0.018, 0.016, back + 0.022, iron, 0.004), 0, -drop, back / 2),      // bottom arm
    at(cyl(0.01, 0.01, 0.022, iron, 20), 0, -drop, 0),                          // threaded boss
    at(cyl(0.0095, 0.0095, 0.004, steel, 20), 0, 0.001, 0),                     // top foot
    at(pad, 0, -0.06, 0), at(screw, 0, -0.105, 0), at(bar, 0, -0.145, 0),
  );
}

/** Safety specs, folded open and sitting on the bench. */
export function specs() {
  const lensM = std(0xbfe4ff, { transparent: true, opacity: 0.38, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false });
  const frame = plastic(0xf2c230), arm = plastic(0x26313d);
  const g = new THREE.Group(), w = 0.062, h = 0.042;
  for (const s of [-1, 1]) {
    const shape = new THREE.Shape(), r = 0.013, x0 = -w / 2, y0 = -h / 2;
    shape.moveTo(x0 + r, y0); shape.lineTo(x0 + w - r, y0); shape.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); shape.lineTo(x0 + w, y0 + h - r);
    shape.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h); shape.lineTo(x0 + r, y0 + h); shape.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); shape.lineTo(x0, y0 + r); shape.quadraticCurveTo(x0, y0, x0 + r, y0);
    const lens = new THREE.Group();
    lens.add(mesh(new THREE.ShapeGeometry(shape, 8), lensM, { shadow: false }));
    const pts = shape.getPoints(8).map((p) => new THREE.Vector3(p.x, p.y, 0));
    lens.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 60, 0.0021, 8, true), frame));
    lens.position.set(s * 0.037, 0.026, 0); lens.rotation.y = s * 0.24;
    g.add(lens);
    g.add(at(box(0.004, 0.011, 0.1, arm, 0.0015), s * 0.07, 0.034, -0.057), at(box(0.004, 0.022, 0.014, arm, 0.0015), s * 0.07, 0.023, -0.108));
    g.add(at(box(0.0015, 0.03, 0.026, lensM), s * 0.07, 0.026, -0.02)); // side shields
  }
  g.add(at(box(0.014, 0.005, 0.005, frame, 0.002), 0, 0.032, 0.006));
  return g;
}
