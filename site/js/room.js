// The lab room: floor, walls, benches, stools, whiteboard and posters.
import * as THREE from 'three';
import { std, metal, box, cyl, at, group, canvasTexture, mesh, plastic } from './apparatus/kit.js';

export const BENCH_Y = 0.92;          // height of the main bench top surface
export const MAIN_BENCH = { w: 3.6, d: 1.4, x: 0, z: 0 };
/** The apparatus cupboards stand along the left of the room, doors towards the bench (see cupboards.js). */
export const CUPBOARDS = { front: -3.95, d: 0.42, z: 0.15, length: 5.16 };
export const BACK_BENCH = { w: 7.0, d: 0.8, x: 0, z: -3.9 };

const ROOM = { w: 12, d: 10, h: 3.2 };

function floorTexture() {
  const t = canvasTexture(512, 512, (ctx) => {
    ctx.fillStyle = '#cdd3da'; ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
      const shade = 200 + ((i * 7 + j * 13) % 9);
      ctx.fillStyle = `rgb(${shade - 4},${shade},${shade + 6})`;
      ctx.fillRect(i * 128 + 1, j * 128 + 1, 126, 126);
    }
    // speckles
    for (let k = 0; k < 1800; k++) {
      ctx.fillStyle = `rgba(60,70,80,${Math.random() * 0.12})`;
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(ROOM.w / 2, ROOM.d / 2);
  return t;
}

function whiteboardTexture() {
  return canvasTexture(1600, 640, (ctx, w, h) => {
    ctx.fillStyle = '#fbfcfd'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1f3a5f';
    ctx.font = 'bold 84px "Segoe Print", "Comic Sans MS", cursive';
    ctx.fillText('Physics Lab', 70, 130);
    ctx.font = '48px "Segoe Print", "Comic Sans MS", cursive';
    ctx.fillStyle = '#2f6fde';
    ctx.fillText('Today: practical skills', 74, 210);
    ctx.fillStyle = '#c0392b';
    const lines = ['F = k e', 'V = I R', 'ρ = R A / L', 'v = f λ', 'E = m c Δθ', 'n = sin i / sin r'];
    ctx.font = '50px "Segoe Print", "Comic Sans MS", cursive';
    lines.forEach((l, i) => ctx.fillText(l, 90 + (i % 2) * 520, 320 + Math.floor(i / 2) * 95));
    // little graph sketch
    ctx.strokeStyle = '#1f3a5f'; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(1180, 560); ctx.lineTo(1180, 230); ctx.moveTo(1180, 560); ctx.lineTo(1520, 560); ctx.stroke();
    ctx.strokeStyle = '#2f6fde';
    ctx.beginPath(); ctx.moveTo(1180, 560); ctx.lineTo(1480, 270); ctx.stroke();
    ctx.fillStyle = '#1f3a5f';
    [[1240, 505], [1300, 440], [1360, 390], [1420, 322]].forEach(([x, y]) => { ctx.beginPath(); ctx.arc(x, y, 9, 0, 7); ctx.fill(); });
    ctx.font = '36px "Segoe Print", "Comic Sans MS", cursive';
    ctx.fillText('F / N', 1100, 230); ctx.fillText('e / m', 1440, 610);
  });
}

function posterTexture(title, color, items) {
  return canvasTexture(512, 720, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = color; ctx.fillRect(0, 0, w, 150);
    ctx.fillStyle = '#fff'; ctx.font = 'bold 56px system-ui, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(title, w / 2, 98);
    ctx.textAlign = 'left'; ctx.fillStyle = '#1d2733'; ctx.font = '34px system-ui, sans-serif';
    items.forEach((t, i) => {
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(52, 228 + i * 96, 13, 0, 7); ctx.fill();
      ctx.fillStyle = '#1d2733'; ctx.fillText(t, 82, 240 + i * 96);
    });
  });
}

function bench({ w, d }, topColor = 0x2e3338, cabinetColor = 0xa9b9c9) {
  const g = new THREE.Group();
  const top = box(w, 0.05, d, std(topColor, { roughness: 0.35 }), 0.01);
  top.position.y = BENCH_Y - 0.025;
  top.userData.benchTop = true;
  g.add(top);
  const cab = box(w - 0.12, BENCH_Y - 0.12, d - 0.16, std(cabinetColor, { roughness: 0.7 }));
  cab.position.y = (BENCH_Y - 0.12) / 2 + 0.07;
  g.add(cab);
  const kick = box(w - 0.2, 0.07, d - 0.24, std(0x30363d));
  kick.position.y = 0.035;
  g.add(kick);
  // doors and handles on both long sides
  const doors = Math.max(2, Math.round(w / 0.6));
  for (const side of [1, -1]) {
    for (let i = 0; i < doors; i++) {
      const x = -((w - 0.12) / 2) + ((w - 0.12) / doors) * (i + 0.5);
      const seam = box(0.006, BENCH_Y - 0.22, 0.004, std(0x7d8d9d));
      seam.position.set(x + (w - 0.12) / doors / 2, (BENCH_Y - 0.12) / 2 + 0.07, side * ((d - 0.16) / 2 + 0.002));
      if (i < doors - 1) g.add(seam);
      const handle = box(0.12, 0.014, 0.02, metal(0xd0d4d8), 0.004);
      handle.position.set(x, BENCH_Y - 0.17, side * ((d - 0.16) / 2 + 0.012));
      g.add(handle);
    }
  }
  return g;
}

function stool() {
  const seatM = std(0x2b4c7e, { roughness: 0.6 });
  const legM = metal(0x9aa3ad);
  const g = group(at(cyl(0.17, 0.17, 0.05, seatM), 0, 0.66, 0));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = cyl(0.012, 0.012, 0.66, legM, 10);
    leg.position.set(Math.cos(a) * 0.13, 0.33, Math.sin(a) * 0.13);
    leg.rotation.z = Math.cos(a) * 0.1;
    leg.rotation.x = -Math.sin(a) * 0.1;
    g.add(leg);
  }
  const ring = mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 32), legM);
  ring.rotation.x = Math.PI / 2; ring.position.y = 0.25;
  g.add(ring);
  return g;
}

function socketTower() {
  const g = group(at(box(0.18, 0.12, 0.08, plastic(0xe9ecef), 0.01), 0, 0.06, 0));
  for (const s of [-1, 1]) {
    const plate = box(0.06, 0.06, 0.004, plastic(0xffffff));
    plate.position.set(s * 0.045, 0.065, 0.041);
    g.add(plate);
    const sw = box(0.012, 0.016, 0.006, plastic(0xd23b3b));
    sw.position.set(s * 0.045 + 0.018, 0.08, 0.044);
    g.add(sw);
  }
  return g;
}

export function buildRoom(scene) {
  const room = new THREE.Group();
  room.name = 'room';

  const floor = mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), std(0xffffff, { map: floorTexture(), roughness: 0.8 }));
  floor.rotation.x = -Math.PI / 2;
  room.add(floor);

  const wallM = std(0xeef1f4, { roughness: 0.95 });
  const accentM = std(0x3f6c99, { roughness: 0.9 });
  const mkWall = (w, x, z, ry) => {
    const wall = mesh(new THREE.PlaneGeometry(w, ROOM.h), wallM, { shadow: false });
    wall.position.set(x, ROOM.h / 2, z); wall.rotation.y = ry;
    const stripe = mesh(new THREE.PlaneGeometry(w, 0.12), accentM, { shadow: false });
    stripe.position.set(0, -ROOM.h / 2 + 1.25, 0.002);
    wall.add(stripe);
    const skirting = mesh(new THREE.PlaneGeometry(w, 0.1), std(0x5b6670), { shadow: false });
    skirting.position.set(0, -ROOM.h / 2 + 0.05, 0.002);
    wall.add(skirting);
    room.add(wall);
    return wall;
  };
  mkWall(ROOM.w, 0, -ROOM.d / 2, 0);
  mkWall(ROOM.w, 0, ROOM.d / 2, Math.PI);
  mkWall(ROOM.d, -ROOM.w / 2, 0, Math.PI / 2);
  mkWall(ROOM.d, ROOM.w / 2, 0, -Math.PI / 2);

  const ceiling = mesh(new THREE.PlaneGeometry(ROOM.w, ROOM.d), std(0xf7f8f9), { shadow: false });
  ceiling.rotation.x = Math.PI / 2; ceiling.position.y = ROOM.h;
  room.add(ceiling);
  for (const x of [-3, 0, 3]) for (const z of [-2.5, 0, 2.5]) {
    const lp = mesh(new THREE.PlaneGeometry(1.2, 0.6), new THREE.MeshBasicMaterial({ color: 0xffffff }), { shadow: false });
    lp.rotation.x = Math.PI / 2; lp.position.set(x, ROOM.h - 0.005, z);
    room.add(lp);
  }

  // Whiteboard on back wall
  const wb = group(
    at(box(3.2, 1.3, 0.03, std(0xb9c0c8)), 0, 0, 0),
    at(mesh(new THREE.PlaneGeometry(3.1, 1.2), std(0xffffff, { map: whiteboardTexture(), roughness: 0.3 }), { shadow: false }), 0, 0, 0.017),
    at(box(3.0, 0.03, 0.08, std(0xb9c0c8)), 0, -0.66, 0.04),
  );
  wb.position.set(0, 1.85, -ROOM.d / 2 + 0.03);
  room.add(wb);

  // Posters
  const posters = [
    ['Lab safety', '#c0392b', ['Wear eye protection', 'Bags under benches', 'Report breakages', 'Hot ≠ looks hot', 'Clamp stands secure'], -3.6],
    ['Practical skills', '#1e8a5a', ['Read at eye level', 'Repeat & average', 'Check zero errors', 'Record units', 'Spot anomalies'], 3.6],
  ];
  for (const [title, col, items, x] of posters) {
    const p = mesh(new THREE.PlaneGeometry(0.7, 0.98), std(0xffffff, { map: posterTexture(title, col, items) }), { shadow: false });
    p.position.set(x, 1.9, -ROOM.d / 2 + 0.01);
    room.add(p);
  }

  // Windows on the left wall
  const glassM = new THREE.MeshBasicMaterial({ color: 0xcfe7ff });
  for (const z of [-2.4, 0, 2.4]) {
    const frame = box(0.06, 1.4, 1.6, std(0xffffff));
    frame.position.set(-ROOM.w / 2 + 0.03, 1.85, z);
    room.add(frame);
    const pane = mesh(new THREE.PlaneGeometry(1.5, 1.3), glassM, { shadow: false });
    pane.rotation.y = Math.PI / 2; pane.position.set(-ROOM.w / 2 + 0.065, 1.85, z);
    room.add(pane);
    const mull = box(0.02, 1.3, 0.04, std(0xffffff));
    mull.position.set(-ROOM.w / 2 + 0.07, 1.85, z);
    room.add(mull);
  }

  // Door on the right wall
  const door = group(
    at(box(0.06, 2.1, 1.0, std(0x8a6a4a, { roughness: 0.6 })), 0, 1.05, 0),
    at(box(0.04, 0.03, 0.14, metal()), -0.05, 1.0, 0.36),
  );
  door.position.set(ROOM.w / 2 - 0.03, 0, 2.6);
  room.add(door);

  // Benches
  const main = bench(MAIN_BENCH);
  main.position.set(MAIN_BENCH.x, 0, MAIN_BENCH.z);
  room.add(main);
  const back = bench(BACK_BENCH, 0x2e3338, 0xc9d3dc);
  back.position.set(BACK_BENCH.x, 0, BACK_BENCH.z);
  room.add(back);

  for (const x of [-3.0, 3.0]) {
    const tower = socketTower();
    tower.position.set(x, BENCH_Y, BACK_BENCH.z - 0.25);
    room.add(tower);
  }

  for (const [x, z] of [[-1.5, 1.1], [1.5, 1.1], [-1.1, -1.15], [1.1, -1.15]]) {
    const s = stool(); s.position.set(x, 0, z); room.add(s);
  }

  // The room is scenery: cheap (Lambert) materials, no shadow casting, and only the
  // bench tops receive shadows. This keeps the GPU cost low on school laptops.
  room.traverse((o) => {
    if (!o.isMesh) return;
    o.userData.room = true;
    o.castShadow = false;
    o.receiveShadow = !!o.userData.benchTop;
    const m = o.material;
    if (m && m.isMeshStandardMaterial && !o.userData.benchTop) {
      o.material = new THREE.MeshLambertMaterial({ color: m.color, map: m.map, side: m.side });
      m.dispose();
    }
  });
  room.matrixAutoUpdate = false;
  room.traverse((o) => { o.updateMatrix(); o.matrixAutoUpdate = false; });
  room.updateMatrixWorld(true);
  scene.add(room);
  return room;
}

export const ROOM_BOUNDS = { minX: -ROOM.w / 2 + 0.3, maxX: ROOM.w / 2 - 0.3, minZ: -ROOM.d / 2 + 0.3, maxZ: ROOM.d / 2 - 0.3, maxY: ROOM.h - 0.15 };
