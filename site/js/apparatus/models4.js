// Apparatus models, part 4: for the OCR and Edexcel practicals.
import {
  THREE, std, metal, plastic, rubber, glass, mesh, box, cyl, sphere, rodX, rodZ, at, group,
  canvasTexture, panel, lcd, labelTexture, scaleTexture, terminal,
} from './kit.js';
import { componentBase } from './models2.js';

const PI = Math.PI;

function frontTerminal(color, x, y, z) {
  const t = terminal(color);
  t.rotation.x = PI / 2;
  t.position.set(x, y, z);
  return t;
}

// ----------------------------------------------------------- viscosity tube
/** Tall tube of glycerol with a mm scale and two rubber-band markers. userData.set(ballY, bandA, bandB). */
export function viscosityTube() {
  const H = 0.62, r = 0.022;
  const base = box(0.12, 0.015, 0.12, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.0075;
  const tube = cyl(r, r, H, glass(0xeaf6ff, { opacity: 0.25 }), 28); tube.position.y = 0.015 + H / 2;
  const liquid = cyl(r - 0.002, r - 0.002, H - 0.04, new THREE.MeshStandardMaterial({ color: 0xe8b84a, transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }), 28);
  liquid.position.y = 0.015 + (H - 0.04) / 2;
  const sc = scaleTexture({ lengthMm: 600, pxPerMm: 4, height: 120, bg: '#fbf6e9', label: (v) => String(v / 10), labelEvery: 50 });
  sc.center.set(0.5, 0.5); sc.rotation = PI / 2;
  const scale = panel(0.03, 0.6, sc); scale.position.set(-r - 0.017, 0.015 + 0.3 + 0.002, 0);
  const scaleBack = box(0.032, 0.6, 0.004, std(0xe2c88f)); scaleBack.position.set(-r - 0.017, 0.317, -0.0025);
  const bandM = rubber(0xd23b3b);
  const bandA = mesh(new THREE.TorusGeometry(r + 0.001, 0.0018, 6, 28), bandM); bandA.rotation.x = PI / 2;
  const bandB = mesh(new THREE.TorusGeometry(r + 0.001, 0.0018, 6, 28), bandM.clone()); bandB.rotation.x = PI / 2;
  const ball = sphere(0.0015, metal(0xdfe3e8, { roughness: 0.15 }), 12);
  const g = group(base, tube, liquid, scaleBack, scale, bandA, bandB, ball);
  g.userData.top = 0.015 + H - 0.04;
  g.userData.bottom = 0.03;
  g.userData.set = (ballY, a, b, rBall) => {
    ball.position.set(0, ballY, 0); ball.scale.setScalar((rBall || 0.0015) / 0.0015); ball.visible = ballY > 0;
    bandA.position.y = a; bandB.position.y = b;
  };
  g.userData.set(-1, 0.45, 0.15);
  return g;
}

// ------------------------------------------------------------ sound
/** Loudspeaker on a stand; faces local +x. */
export function loudspeaker() {
  const cab = box(0.07, 0.1, 0.09, std(0x2b2f36, { roughness: 0.7 }), 0.006); cab.position.y = 0.065;
  const cone = mesh(new THREE.CylinderGeometry(0.03, 0.012, 0.015, 28, 1, true), std(0x1a1a1a, { side: THREE.DoubleSide }));
  cone.rotation.z = PI / 2; cone.position.set(0.04, 0.065, 0);
  const dust = sphere(0.009, std(0x333333), 12); dust.scale.x = 0.4; dust.position.set(0.034, 0.065, 0);
  const foot = box(0.08, 0.015, 0.1, plastic(0x24272c), 0.004); foot.position.y = 0.0075;
  return group(foot, cab, cone, dust, at(terminal(0xd23b3b), -0.02, 0.115, -0.02), at(terminal(0x1b1b1b), -0.02, 0.115, 0.02));
}

/** Microphone on a stand; listens along local −x. */
export function microphone() {
  const base = box(0.06, 0.012, 0.06, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.003, 0.003, 0.06, metal(), 10); post.position.y = 0.04;
  const body = rodX(0.008, 0.05, plastic(0x1d2025), 16); body.position.set(0.005, 0.065, 0);
  const head = sphere(0.011, metal(0x9aa0a6, { roughness: 0.6 }), 16); head.position.set(-0.025, 0.065, 0);
  return group(base, post, body, head, at(terminal(0xf2c230), 0.025, 0.012, 0.018), at(terminal(0x1b1b1b), 0.025, 0.012, -0.018));
}

// --------------------------------------------------------- collisions (ICT)
/** A table-top with a launch ramp, two ball bearings and a camera for video analysis. */
export function collisionTable() {
  const g = new THREE.Group();
  const W = 0.6, D = 0.45;
  const tex = canvasTexture(1200, 900);
  const board = mesh(new THREE.PlaneGeometry(W, D), std(0xffffff, { map: tex, roughness: 0.9 }), { shadow: false });
  board.rotation.x = -PI / 2; board.position.y = 0.002;
  const frame = box(W + 0.02, 0.004, D + 0.02, std(0x24272c)); frame.position.y = 0.0005;
  const ramp = group(at(box(0.18, 0.01, 0.03, std(0xc79a62)), 0, 0.03, 0), at(box(0.02, 0.05, 0.03, std(0x8b6a43)), -0.08, 0.025, 0));
  ramp.children[0].rotation.z = -0.3;
  ramp.position.set(-W / 2 - 0.06, 0, -0.05);
  const camPost = cyl(0.004, 0.004, 0.5, metal(), 10); camPost.position.set(W / 2 + 0.05, 0.25, -D / 2 - 0.02);
  const camArm = rodX(0.004, 0.36, metal()); camArm.position.set(W / 2 - 0.13, 0.5, -D / 2 - 0.02);
  const cam = box(0.05, 0.035, 0.04, plastic(0x1d2025), 0.005); cam.position.set(W / 2 - 0.3, 0.48, -D / 2 - 0.02);
  const ballM = metal(0xdfe3e8, { roughness: 0.15 });
  const A = sphere(0.0125, ballM, 20), B = sphere(0.0125, ballM.clone(), 20);
  g.add(frame, board, ramp, camPost, camArm, cam, A, B);
  const ctx = tex.userData.ctx;
  const px = (x, z) => [((x + W / 2) / W) * 1200, ((z + D / 2) / D) * 900];
  g.userData.draw = (dotsA = [], dotsB = []) => {
    ctx.fillStyle = '#fbfbf7'; ctx.fillRect(0, 0, 1200, 900);
    ctx.strokeStyle = '#c9d6e6'; ctx.lineWidth = 1;
    for (let cm = 0; cm <= 60; cm++) { const [x] = px(-W / 2 + cm / 100, 0); ctx.lineWidth = cm % 10 ? 1 : 2.5; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 900); ctx.stroke(); }
    for (let cm = 0; cm <= 45; cm++) { const [, y] = px(0, -D / 2 + cm / 100); ctx.lineWidth = cm % 10 ? 1 : 2.5; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(1200, y); ctx.stroke(); }
    ctx.fillStyle = '#5a6b80'; ctx.font = 'bold 22px Arial';
    for (let cm = 0; cm <= 60; cm += 10) { const [x] = px(-W / 2 + cm / 100, 0); ctx.fillText(String(cm), x + 3, 892); }
    for (const [dots, col] of [[dotsA, '#c0392b'], [dotsB, '#2f6fde']]) {
      ctx.fillStyle = col;
      for (const [x, z] of dots) { const [u, v] = px(x, z); ctx.beginPath(); ctx.arc(u, v, 7, 0, 7); ctx.fill(); }
    }
    tex.needsUpdate = true;
  };
  g.userData.draw();
  g.userData.setBalls = (a, b) => { A.position.set(a[0], 0.0145, a[1]); B.position.set(b[0], 0.0145, b[1]); };
  g.userData.size = [W, D];
  return g;
}

// ---------------------------------------------------------------- LED
const LED_COLOURS = { red: 0xff2a1a, amber: 0xffa020, yellow: 0xffe030, green: 0x30ff50, blue: 0x3060ff };
/** LED on a component board (a = anode, left). userData.setColour(name), setGlow(0..1). */
export function led() {
  const g = componentBase(0.11, { label: 'LED' });
  const domeM = std(0xff2a1a, { transparent: true, opacity: 0.75, emissive: 0x000000, roughness: 0.2 });
  const dome = group(at(cyl(0.0055, 0.0055, 0.009, domeM, 20), 0, 0, 0), at(sphere(0.0055, domeM, 16), 0, 0.0045, 0));
  dome.position.y = 0.045;
  const rim = cyl(0.0065, 0.0065, 0.0015, domeM, 20); rim.position.y = 0.0405;
  g.add(dome, rim,
    at(cyl(0.0006, 0.0006, 0.018, metal(), 6), -0.002, 0.031, 0), at(cyl(0.0006, 0.0006, 0.018, metal(), 6), 0.002, 0.031, 0));
  let col = 0xff2a1a;
  g.userData.setColour = (name) => { col = LED_COLOURS[name] || 0xffffff; domeM.color.setHex(col); };
  g.userData.setGlow = (b) => { domeM.emissive.setHex(col); domeM.emissiveIntensity = Math.min(2, b * 2); };
  return g;
}

// ---------------------------------------------------------- absorber
/** Absorber holder: plates stack perpendicular to local x. userData.set(material, thicknessMm). */
export function absorber() {
  const base = box(0.06, 0.012, 0.06, std(0x2a3a52, { metalness: 0.3 }), 0.004); base.position.y = 0.006;
  const post = cyl(0.004, 0.004, 0.03, metal(), 10); post.position.y = 0.027;
  const clip = box(0.012, 0.012, 0.05, plastic(0x24272c)); clip.position.y = 0.04;
  const plate = box(1, 0.05, 0.05, std(0x6b6f76, { metalness: 0.4, roughness: 0.6 })); plate.position.y = 0.071;
  const g = group(base, post, clip, plate);
  const cols = { lead: 0x6b6f76, aluminium: 0xc8ccd2, paper: 0xf4f1e8 };
  g.userData.set = (mat, mm) => { plate.scale.x = Math.max(0.0005, mm / 1000); plate.visible = mm > 0; plate.material.color.setHex(cols[mat] || 0x888888); };
  g.userData.set('lead', 5);
  return g;
}

// ----------------------------------------------------------- pressure law
/** Flask of air in a water bath connected to a pressure gauge. userData.set(pressureKPa, waterC). */
export function pressureLaw() {
  const g = new THREE.Group();
  const r = 0.075, h = 0.18;
  const prof = [[0, 0.0005], [r - 0.002, 0.0005], [r, 0.003], [r, h], [r + 0.002, h + 0.002]].map(([x, y]) => new THREE.Vector2(x, y));
  g.add(mesh(new THREE.LatheGeometry(prof, 40), glass(0xe6f3ff, { opacity: 0.22 })));
  const waterM = new THREE.MeshStandardMaterial({ color: 0x6fb8ff, transparent: true, opacity: 0.3, roughness: 0.1, depthWrite: false });
  const water = cyl(r - 0.002, r - 0.002, 0.15, waterM, 40); water.position.y = 0.077;
  const flask = sphere(0.045, glass(0xf2f8ff, { opacity: 0.35 }), 24); flask.position.y = 0.065;
  const neck = cyl(0.012, 0.012, 0.08, glass(0xf2f8ff, { opacity: 0.35 }), 16); neck.position.y = 0.14;
  const tube = cyl(0.003, 0.003, 0.12, plastic(0x2b2f36), 8); tube.position.set(0, 0.22, 0);
  const tex = canvasTexture(256, 256);
  const gctx = tex.userData.ctx;
  const gauge = rodZ(0.042, 0.02, metal(0xc0c4ca), 32); gauge.position.set(0, 0.32, 0);
  const dial = panel(0.078, 0.078, tex); dial.position.set(0, 0.32, 0.0102);
  const stand = cyl(0.004, 0.004, 0.32, metal(), 8); stand.position.set(-0.11, 0.16, -0.03);
  const arm = rodX(0.003, 0.11, metal()); arm.position.set(-0.055, 0.3, -0.03);
  const therm = group(at(cyl(0.004, 0.004, 0.26, glass(0xeaf6ff, { opacity: 0.4 }), 12), 0, 0.13, 0), at(sphere(0.005, std(0xc0392b)), 0, 0.005, 0));
  const liquid = cyl(0.001, 0.001, 1, std(0xd0312d), 8); therm.add(liquid); therm.position.set(0.05, 0.01, 0.03);
  const stir = cyl(0.002, 0.002, 0.24, metal(), 8); stir.position.set(-0.05, 0.12, 0.03);
  g.add(water, flask, neck, tube, gauge, dial, stand, arm, therm, stir);
  g.userData.set = (p, T) => {
    gctx.fillStyle = '#fff'; gctx.fillRect(0, 0, 256, 256);
    gctx.strokeStyle = '#222'; gctx.fillStyle = '#222'; gctx.textAlign = 'center'; gctx.font = 'bold 20px Arial';
    for (let v = 80; v <= 140; v += 1) {
      const a = PI * 0.75 + ((v - 80) / 60) * PI * 1.5;
      const big = v % 10 === 0, mid = v % 5 === 0;
      const r1 = big ? 90 : mid ? 98 : 104;
      gctx.lineWidth = big ? 3 : 1.4;
      gctx.beginPath(); gctx.moveTo(128 + Math.cos(a) * r1, 128 + Math.sin(a) * r1); gctx.lineTo(128 + Math.cos(a) * 114, 128 + Math.sin(a) * 114); gctx.stroke();
      if (big) gctx.fillText(String(v), 128 + Math.cos(a) * 70, 134 + Math.sin(a) * 70);
    }
    gctx.font = '15px Arial'; gctx.fillText('kPa', 128, 190);
    const a = PI * 0.75 + ((p - 80) / 60) * PI * 1.5;
    gctx.strokeStyle = '#c0392b'; gctx.lineWidth = 4;
    gctx.beginPath(); gctx.moveTo(128, 128); gctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102); gctx.stroke();
    tex.needsUpdate = true;
    const tl = 0.02 + ((T + 10) / 120) * 0.24;
    liquid.scale.y = tl; liquid.position.y = tl / 2;
    waterM.color.setHSL(0.58 - Math.min(0.5, T / 200), 0.7, 0.62);
  };
  g.userData.set(101, 20);
  return g;
}

// --------------------------------------------------------------- metal rod
/** 1.0 m steel rod, clamped at its centre (origin). Lies along local x. */
export function metalRod() {
  const rod = rodX(0.006, 1.0, metal(0xb9bec5, { roughness: 0.3 }), 16);
  const g = group(rod);
  return g;
}

export function hammer() {
  const handle = rodX(0.006, 0.2, std(0x8b6a43, { roughness: 0.8 }), 12); handle.position.set(0.02, 0.007, 0);
  const head = rodZ(0.012, 0.045, rubber(0x2b2f36), 16); head.position.set(-0.09, 0.012, 0);
  return group(handle, head);
}

// ------------------------------------------------------------- plane mirror
/** Plane mirror in a holder; reflecting face at local +z. */
export function planeMirror() {
  const back = box(0.1, 0.03, 0.004, std(0x2b2f36)); back.position.set(0, 0.015, -0.002);
  const face = mesh(new THREE.PlaneGeometry(0.1, 0.03), metal(0xf2f5f8, { roughness: 0.02, metalness: 1 }), { shadow: false });
  face.position.set(0, 0.015, 0.0002);
  const foot = box(0.1, 0.006, 0.02, plastic(0x24272c)); foot.position.set(0, 0.003, -0.008);
  return group(back, face, foot);
}

// ------------------------------------------------------------- unknown mass
export function unknownMass() {
  const body = cyl(0.022, 0.022, 0.05, metal(0x8b6a43, { metalness: 0.6, roughness: 0.4 }), 28); body.position.y = -0.04;
  const hook = mesh(new THREE.TorusGeometry(0.006, 0.0015, 8, 16), metal()); hook.rotation.y = PI / 2; hook.position.y = -0.006;
  const lbl = panel(0.028, 0.02, labelTexture('X', { w: 128, h: 96, bg: '#f2c230', fg: '#111', font: 'bold 70px system-ui' }));
  lbl.position.set(0, -0.04, 0.0221);
  return group(body, hook, lbl);
}

// ---------------------------------------------------- protactinium generator
/** Sealed bottle: the top (organic) layer holds the protactinium after shaking. userData.setGlow(0..1). */
export function protactinium() {
  const tray = box(0.11, 0.008, 0.09, plastic(0xd9dee4), 0.003); tray.position.y = 0.004;
  const bottle = cyl(0.026, 0.026, 0.085, glass(0xeaf6ff, { opacity: 0.35 }), 28); bottle.position.y = 0.0505;
  const lower = cyl(0.0242, 0.0242, 0.034, std(0xe7d27a, { transparent: true, opacity: 0.65, depthWrite: false }), 28); lower.position.y = 0.0255;
  const upperM = std(0xf3ead0, { transparent: true, opacity: 0.6, depthWrite: false });
  const upper = cyl(0.0242, 0.0242, 0.034, upperM, 28); upper.position.y = 0.0605;
  const cap = cyl(0.014, 0.014, 0.016, plastic(0x1d2025), 20); cap.position.y = 0.101;
  const sym = panel(0.026, 0.02, labelTexture('☢', { w: 160, h: 120, bg: '#f2c230', fg: '#111', font: 'bold 92px system-ui' }));
  sym.position.set(0, 0.028, 0.0263);
  return group(tray, lower, upper, bottle, cap, sym);
}
