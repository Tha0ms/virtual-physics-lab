// Labs we built ourselves, for the community page. Each opens on the sandbox bench, wired up and working.
// things: { name: [apparatus, x, z, settings, held by] }. wires: 'name.terminal name.terminal colour'.
export const lab = (id, title, topic, about, things, wires) => {
  const names = Object.keys(things), uid = (n) => names.indexOf(n) + 1, end = (s) => { const [n, t] = s.split('.'); return { uid: uid(n), id: t }; };
  const items = names.map((n) => { const [type, x, z, state = {}, held] = things[n]; return { uid: uid(n), type, x, z, yaw: 0, state, parent: held ? { uid: uid(held.split('.')[0]), socket: held.split('.')[1] } : null }; });
  return { id, title, topic, about, bench: { v: 1, specs: false, items, leads: wires.map((w) => { const [a, b, color = 'red'] = w.split(' '); return { a: end(a), b: end(b), color }; }) } };
};

export const READY = [
  lab('stairs', 'The light on the stairs', 'Electricity', 'Two switches, one lamp. Flick either switch and the light changes. Can you work out why it needs two wires between them?', {
    psu: ['powerSupply', -0.5, -0.12, { on: true, V: 6 }], down: ['switchSPDT', -0.18, 0.12, { pos: 'A' }], up: ['switchSPDT', 0.14, 0.12, { pos: 'A' }], lamp: ['filamentLamp', 0.42, -0.1],
  }, ['psu.+ down.C', 'down.A up.A yellow', 'down.B up.B blue', 'up.C lamp.a', 'lamp.b psu.- black']),

  lab('rectifier', 'The bridge that only goes one way', 'Electricity', 'Four diodes make a bridge. Move both switches to B to swap the supply round: the meter on the left reverses, but the lamp’s current doesn’t.', {
    psu: ['powerSupply', -0.82, -0.14, { on: true, V: 8 }], s1: ['switchSPDT', -0.48, -0.16, { pos: 'A' }], s2: ['switchSPDT', -0.48, 0.1, { pos: 'A' }], vin: ['galvanometer', -0.72, 0.3], rin: ['fixedResistor', -0.5, 0.3, { R: 4700 }],
    d1: ['diode', -0.18, -0.24], d2: ['diode', -0.18, -0.08], d3: ['diode', -0.18, 0.08], d4: ['diode', -0.18, 0.24], lamp: ['filamentLamp', 0.16, 0.02], amps: ['ammeter', 0.42, 0.2],
  }, ['psu.+ s1.A', 'psu.+ s2.B', 'psu.- s1.B black', 'psu.- s2.A black', 's1.C d1.a yellow', 's2.C d2.a blue', 'd1.b d2.b', 'd3.b d1.a yellow', 'd4.b d2.a blue', 'd3.a d4.a black', 'd2.b lamp.a', 'lamp.b amps.+ green', 'amps.- d4.a black', 's1.C vin.+ yellow', 'vin.- rin.a blue', 'rin.b s2.C blue']),

  lab('night-light', 'A light that knows when it’s dark', 'Electricity', 'An LDR and a resistor share the voltage. Turn the light level down on the LDR and the LED comes on.', {
    psu: ['powerSupply', -0.46, -0.12, { on: true, V: 12 }], r: ['fixedResistor', -0.12, -0.12, { R: 4700 }], ldr: ['ldr', 0.12, 0.06, { light: 100 }], led: ['led', 0.12, 0.22, { colour: 'blue' }], volts: ['voltmeter', 0.42, 0.14],
  }, ['psu.+ r.a', 'r.b ldr.a yellow', 'ldr.b psu.- black', 'ldr.a led.a yellow', 'led.b ldr.b black', 'volts.+ ldr.a', 'volts.- ldr.b black']),

  lab('capacitor', 'Fill it slowly, empty it fast', 'Electricity', 'Switch to A and the capacitor charges through a big resistor. Switch to B and it empties through a small one. Watch the needle and compare.', {
    psu: ['powerSupply', -0.56, -0.12, { on: true, V: 5 }], slow: ['fixedResistor', -0.22, -0.2, { R: 4700 }], sw: ['switchSPDT', 0.02, -0.04, { pos: 'B' }], fast: ['fixedResistor', 0.28, -0.2, { R: 470 }], cap: ['capacitor', 0.02, 0.18, { C: 2200, v: 0 }], volts: ['analogueVoltmeter', 0.36, 0.2, { r: 5 }],
  }, ['psu.+ slow.a', 'slow.b sw.A', 'sw.C cap.a yellow', 'sw.B fast.a blue', 'fast.b cap.b black', 'cap.b psu.- black', 'volts.+ cap.a', 'volts.- cap.b black']),

  lab('bridge', 'A thermometer made of resistors', 'Electricity', 'This is a Wheatstone bridge. Change the thermistor’s temperature until the needle points to zero. The two sides only balance at one temperature.', {
    psu: ['powerSupply', -0.6, -0.12, { on: true, V: 12 }], r1: ['fixedResistor', -0.2, -0.2, { R: 4700 }], r2: ['fixedResistor', -0.2, 0.2, { R: 4700 }], r3: ['fixedResistor', 0.24, -0.2, { R: 4700 }], th: ['thermistor', 0.24, 0.2, { T: 70 }], g: ['galvanometer', 0.02, 0.02],
  }, ['psu.+ r1.a', 'r1.a r3.b', 'r1.b r2.b yellow', 'r3.a th.a blue', 'r2.a psu.- black', 'th.b r2.a black', 'r1.b g.+ yellow', 'r3.a g.- blue']),

  lab('branches', 'Where does the current go?', 'Electricity', 'Two lamps side by side, each with its own switch and ammeter. Open a switch and see which readings change.', {
    psu: ['powerSupply', -0.72, -0.16, { on: true, V: 6 }], total: ['ammeter', -0.44, 0.12], s1: ['switchSPST', -0.14, -0.18, { closed: true }], l1: ['filamentLamp', 0.1, -0.18], a1: ['ammeter', 0.36, -0.2], s2: ['switchSPST', -0.14, 0.16, { closed: true }], l2: ['filamentLamp', 0.1, 0.16], a2: ['ammeter', 0.36, 0.16],
  }, ['psu.+ total.+', 'total.- s1.a', 's1.a s2.a', 's1.b l1.a yellow', 'l1.b a1.+ yellow', 's2.b l2.a blue', 'l2.b a2.+ blue', 'a1.- a2.- black', 'a2.- psu.- black']),

  lab('meters', 'One voltage, three meters', 'Electricity', 'A digital voltmeter, a needle and a multimeter, all across the same resistor. Which can you read most precisely? Try the other ranges.', {
    psu: ['powerSupply', -0.5, -0.14, { on: true, V: 4.3 }], r: ['fixedResistor', -0.12, -0.14, { R: 100 }], dig: ['voltmeter', -0.3, 0.2], ana: ['analogueVoltmeter', -0.04, 0.2, { r: 5 }], multi: ['multimeter', 0.24, 0.12, { pos: 2 }],
  }, ['psu.+ r.a', 'r.b psu.- black', 'dig.+ r.a', 'dig.- r.b black', 'ana.+ r.a', 'ana.- r.b black', 'multi.+ r.a', 'multi.- r.b black']),

  lab('free-fall', 'Ready to drop', 'Forces and motion', 'Everything for measuring g, already wired. Switch the timer’s magnet off to drop the ball, then move the clamp and try again.', {
    stand: ['clampStand', -0.3, 0, { h: 0.6 }], magnet: ['electromagnet', -0.1, 0.3, {}, 'stand.clamp'], door: ['trapdoor', -0.11, 0], timer: ['digitalTimer', 0.28, 0.14],
  }, ['magnet.+ timer.M+', 'magnet.- timer.M- black', 'door.+ timer.S+ yellow', 'door.- timer.S- blue']),

  lab('sound', 'See a sound', 'Waves', 'A signal generator drives the speaker, and the microphone shows its sound on the oscilloscope. Change the frequency and watch the wave squash up.', {
    gen: ['signalGenerator', -0.6, -0.1, { on: true, f: 500, amp: 4 }], speaker: ['loudspeaker', -0.22, 0.1], mic: ['microphone', 0.06, 0.1], scope: ['oscilloscope', 0.42, -0.1],
  }, ['gen.+ speaker.+', 'gen.- speaker.- black', 'mic.+ scope.Y+ yellow', 'mic.- scope.Y- black']),
];
