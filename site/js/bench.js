// Checks a lab made by somebody else. The server uses this before storing one, and the page uses it again before opening one.
// It rebuilds the lab from scratch out of known apparatus, numbers and short plain words, so nothing else can come along with it.
export const TYPES = 'metreRule ruler30 setSquare protractor micrometer stopwatch thermometer newtonMeter balance clampStand spring massHanger slottedMasses trolley ramp lightGate powerSupply ammeter voltmeter multimeter analogueAmmeter analogueVoltmeter galvanometer stopClock digitalThermometer filamentLamp rheostat signalGenerator oscilloscope rayBox glassBlock beaker aluminiumBlock immersionHeater goggles gClamp cellHolder fixedResistor diode thermistor ldr capacitor switchSPST switchSPDT resistanceWire vibrationGenerator benchPulley laser doubleSlit diffractionGrating screen rippleTank pendulum electromagnet trapdoor digitalTimer youngModulusRig boylesApparatus charlesApparatus magnetYoke wireHolder fieldCoil searchCoil gmTube counter gammaSource leadPot fiducialMarker dataLogger measuringCylinder eurekaCan stone metalCube tracingSheet leslieCube irDetector viscosityTube loudspeaker microphone collisionTable led absorber pressureLaw metalRod hammer planeMirror unknownMass ohmmeter protactinium barMagnet plottingCompass ironFilings vernierCaliper'.split(' ');
const KNOWN = new Set(TYPES), WORD = /^[A-Za-z0-9 .+-]{0,24}$/, KEY = /^[a-zA-Z][a-zA-Z0-9]{0,19}$/, BANNED = new Set(['constructor', 'prototype', 'toString', 'valueOf', 'hasOwnProperty']);
const num = (v, max) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(-max, v)) : 0), uid = (v) => (Number.isInteger(v) && v > 0 && v < 1e7 ? v : 0);
const end = (e, ids) => (ids.has(e?.uid) && typeof e.id === 'string' && WORD.test(e.id) ? { uid: e.uid, id: e.id } : null);

/** A safe copy, or null if there is nothing usable in it. */
export function cleanBench(b) {
  if (!b || !Array.isArray(b.items) || !b.items.length || b.items.length > 60) return null;
  const ids = new Set(), items = [];
  for (const i of b.items) {
    if (!i || !KNOWN.has(i.type) || !uid(i.uid) || ids.has(i.uid)) return null;
    ids.add(i.uid); const state = {};
    for (const [k, v] of Object.entries(i.state && typeof i.state === 'object' ? i.state : {}).slice(0, 30)) {
      if (!KEY.test(k) || BANNED.has(k)) continue;
      if (typeof v === 'boolean' || v === null) state[k] = v; else if (typeof v === 'number') state[k] = num(v, 1e5); else if (typeof v === 'string' && WORD.test(v)) state[k] = v;
    }
    items.push({ uid: i.uid, type: i.type, x: num(i.x, 5), z: num(i.z, 5), yaw: num(i.yaw, 7), state, parent: i.parent ? { uid: uid(i.parent.uid), socket: String(i.parent.socket) } : null, ...(uid(i.on) ? { on: i.on } : {}) });
  }
  for (const i of items) if (i.parent && (!ids.has(i.parent.uid) || i.parent.uid === i.uid || !WORD.test(i.parent.socket))) i.parent = null;
  for (const i of items) if (i.on && (!ids.has(i.on) || i.on === i.uid)) delete i.on;
  const leads = (Array.isArray(b.leads) ? b.leads : []).slice(0, 80).map((l) => ({ a: end(l?.a, ids), b: end(l?.b, ids), color: WORD.test(l?.color) ? l.color : 'red' })).filter((l) => l.a && l.b);
  return { v: 1, specs: b.specs === true, items, leads };
}
/** The different apparatus in a lab, most eye-catching first, for its picture. */
const DULL = new Set(['clampStand', 'gClamp', 'goggles', 'metreRule', 'fiducialMarker', 'switchSPST', 'ruler30']);
export const kindsIn = (b) => [...new Set((b?.items || []).map((i) => i.type).filter((t) => KNOWN.has(t)))].sort((x, y) => DULL.has(x) - DULL.has(y));
