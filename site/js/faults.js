// Find the fault: experiments that somebody has set up wrongly. Each opens on the bench, and is done when it really works.
// done(w, kit, seen): kit gives each thing by its name below. seen is a notebook for faults that have to be shown working in two ways; it is wiped when a lead moves.
import { lab } from './ready.js';
import { FAULT_POINTS } from './points.js';

const I = (it) => Math.abs(it?.elec?.main?.I || 0), num = (it) => parseFloat(it?.rt?.lastText), near = (a, b, k = 0.04) => Math.abs(a - b) <= Math.max(0.002, Math.abs(b) * k);
const live = (psu) => psu?.state.on && !psu.state.tripped;
const all = {};
const fault = (id, level, title, topic, story, things, wires, rest) => { all[id] = { ...lab(id, title, topic, story, things, wires), level, names: Object.keys(things), points: FAULT_POINTS[id], ...rest }; };

fault('minus', 'Easy', 'Less than nothing', 'Electricity', 'The circuit works, but the ammeter insists the current is negative.', {
  psu: ['powerSupply', -0.42, -0.1, { on: true, V: 6 }], lamp: ['filamentLamp', 0.16, -0.14], amps: ['ammeter', -0.06, 0.16],
}, ['psu.+ amps.-', 'amps.+ lamp.a yellow', 'lamp.b psu.- black'], {
  done: (w, k) => live(k.psu) && I(k.lamp) > 0.2 && num(k.amps) > 0.2,
  hints: ['Conventional current flows from + to −. Follow it round to the ammeter.', 'It should go in at the ammeter’s red + socket and come out of COM.'],
  why: 'The leads to the ammeter were the wrong way round, so the current went through it backwards.', tip: 'On a needle meter this would push the pointer off the end of the scale and could damage it. Always connect + towards the + of the supply.',
});
fault('break', 'Easy', 'The lamp that won’t light', 'Electricity', 'The power is on and the switch is closed. Nothing happens.', {
  psu: ['powerSupply', -0.46, -0.12, { on: true, V: 6 }], sw: ['switchSPST', -0.1, -0.16, { closed: true }], lamp: ['filamentLamp', 0.16, -0.16], amps: ['ammeter', 0.14, 0.18],
}, ['psu.+ sw.a', 'sw.b lamp.a yellow', 'lamp.a amps.+ yellow', 'amps.- psu.- black'], {
  done: (w, k) => live(k.psu) && I(k.lamp) > 0.2 && near(num(k.amps), I(k.lamp)),
  hints: ['Follow the current with your finger. Does it ever go through the lamp?', 'Both leads are on the same side of the lamp. One of them belongs on the other side.'],
  why: 'Both leads were on the same terminal, so the current skipped the lamp. With nothing to limit it, that was a short circuit and the supply cut out.', tip: 'A component only does something if the current goes in at one end and out at the other.',
});
fault('zero', 'Easy', 'A head start', 'Forces and motion', 'This balance says an empty pan has a mass. Someone is about to record every reading wrongly.', {
  bal: ['balance', 0, 0, { tare: -12.4 }], cube: ['metalCube', 0.3, 0.1],
}, [], {
  done: (w, k) => Math.abs(k.bal.state.tare) < 0.005 && Math.abs(num(k.bal)) < 0.005,
  hints: ['What should a balance read with nothing on it?', 'Press the blue TARE button.'],
  why: 'It had a zero error of 12.4 g, which would have been added to every reading.', tip: 'A zero error is a systematic error. Repeating readings and taking a mean doesn’t remove it. You have to zero the instrument, or subtract the error.',
});
fault('voltmeter', 'Easy', 'Six volts and no light', 'Electricity', 'The voltmeter reads 6 V, so there’s plenty of voltage. Why is the lamp off?', {
  psu: ['powerSupply', -0.42, -0.12, { on: true, V: 6 }], lamp: ['filamentLamp', 0.14, -0.16], volts: ['voltmeter', 0.06, 0.18],
}, ['psu.+ volts.+', 'volts.- lamp.a yellow', 'lamp.b psu.- black'], {
  done: (w, k) => live(k.psu) && I(k.lamp) > 0.2 && near(Math.abs(num(k.volts)), Math.abs(k.lamp.elec.main.V), 0.02),
  hints: ['Is the voltmeter in series or in parallel?', 'Connect the supply straight to the lamp. Then put the voltmeter across the lamp.'],
  why: 'The voltmeter was in series. Its resistance is huge, about 10 MΩ, so hardly any current could get through to the lamp.', tip: 'A voltmeter always goes in parallel with the component, because it measures a difference between two points.',
});
fault('ammeter', 'Medium', 'The supply keeps cutting out', 'Electricity', 'Every time the power goes on, the supply trips. The aim is to measure the current in the resistor.', {
  psu: ['powerSupply', -0.44, -0.12, { on: true, V: 5 }], r: ['fixedResistor', 0.08, -0.16, { R: 22 }], amps: ['ammeter', 0.06, 0.16],
}, ['psu.+ r.a', 'r.b psu.- black', 'amps.+ r.a', 'amps.- r.b black'], {
  done: (w, k) => live(k.psu) && I(k.r) > 0.1 && near(Math.abs(num(k.amps)), I(k.r)),
  hints: ['An ammeter has almost no resistance. What happens when you put one straight across a supply?', 'Put the ammeter in series: supply, ammeter, resistor, then back to the supply. Switch the supply off and on to reset it.'],
  why: 'The ammeter was in parallel, so nearly all the current rushed through it instead of the resistor. That was a short circuit.', tip: 'An ammeter goes in series, so that the current you’re measuring flows through it.',
});
fault('led', 'Medium', 'The stubborn LED', 'Electricity', 'A brand new LED, a resistor and 5 volts. It should glow, but it doesn’t.', {
  psu: ['powerSupply', -0.42, -0.1, { on: true, V: 5 }], r: ['fixedResistor', -0.04, -0.14, { R: 470 }], led: ['led', 0.2, 0.06, { colour: 'green' }],
}, ['psu.+ r.a', 'r.b led.b yellow', 'led.a psu.- black'], {
  done: (w, k) => live(k.psu) && (k.led.rt.glow || 0) > 0.2 && I(k.r) > 0.001 && I(k.r) < 0.03,
  hints: ['An LED is a diode. Current can only go through it one way.', 'The anode is the left-hand terminal. It should be nearer to the + of the supply.'],
  why: 'The LED was in backwards, so it blocked the current.', tip: 'The triangle in a diode’s symbol points the way conventional current can flow.',
});
fault('dimmer', 'Medium', 'The dimmer that doesn’t dim', 'Electricity', 'Sliding the rheostat should change the brightness of the lamp. It makes no difference at all.', {
  psu: ['powerSupply', -0.56, -0.12, { on: true, V: 6 }], rh: ['rheostat', -0.06, 0.12, { f: 0.5 }], lamp: ['filamentLamp', 0.34, -0.12],
}, ['psu.+ rh.A', 'rh.B lamp.a yellow', 'lamp.b psu.- black'], {
  done: (w, k, seen) => { if (!live(k.psu)) return false; const f = Math.round(k.rh.state.f * 100); (seen.at ||= new Map()).set(f, I(k.lamp)); const v = [...seen.at.values()]; return Math.max(...v) - Math.min(...v) > 0.08; },
  hints: ['The slider has its own terminal. Is anything connected to it?', 'Use one end and the slider, not both ends. Then move the slider to check that it works.'],
  why: 'Both leads were on the fixed ends, so the current always went through the whole coil, wherever the slider was.', tip: 'As a variable resistor, a rheostat needs the slider and one end. Using all three terminals makes a potential divider.',
});
fault('meter', 'Medium', 'OL', 'Electricity', 'The multimeter only says OL. Get it to show the voltage across the resistor, to two decimal places.', {
  psu: ['powerSupply', -0.42, -0.1, { on: true, V: 7.4 }], r: ['fixedResistor', -0.02, -0.14, { R: 1000 }], multi: ['multimeter', 0.2, 0.12, { pos: 3 }],
}, ['psu.+ r.a', 'r.b psu.- black', 'multi.+ r.a', 'multi.- r.b black'], {
  done: (w, k) => live(k.psu) && /^-?\d+\.\d\d V$/.test(k.multi.rt.lastText || '') && near(Math.abs(num(k.multi)), Math.abs(k.r.elec.main.V), 0.01) && k.multi.state.pos === 2,
  hints: ['OL means overload: the voltage is too big for the range the dial is on.', 'Turn the dial to the 20 V range. The 200 V range works too, but you lose a decimal place.'],
  why: 'It was on the 2 V range, and the supply gives more than 7 V.', tip: 'Start on the highest range, then turn down one step at a time. Stop at the last range that doesn’t show OL: it has the best resolution.',
});
fault('scope', 'Medium', 'Lost in the trace', 'Waves', 'There’s a perfectly good 500 Hz signal in there. Get between one and five clear waves on the screen, and make them tall enough to measure.', {
  gen: ['signalGenerator', -0.36, -0.08, { on: true, f: 500, amp: 2 }], scope: ['oscilloscope', 0.18, -0.08, { tb: 50, vd: 5 }],
}, ['gen.+ scope.Y+ yellow', 'gen.- scope.Y- black'], {
  done: (w, k) => { const s = k.scope.state, n = (k.gen.state.f * 10 * s.tb) / 1000, tall = k.gen.state.amp / s.vd; return k.gen.state.on && k.gen.state.f >= 400 && k.gen.state.f <= 600 && k.gen.state.amp >= 1 && w.joined(k.gen, '+', k.scope, 'Y+') && n >= 1 && n <= 5.01 && tall >= 1.5 && tall <= 4; },
  hints: ['One wave at 500 Hz lasts 2 ms. How long is the whole screen showing now?', 'Try a time-base of 0.5 ms or 1 ms per division, and a Y-gain of 1 V per division.'],
  why: 'The time-base was so slow that hundreds of waves were squashed together, and the Y-gain made them too short to see.', tip: 'Period = divisions for one wave × time-base. You get a more precise answer by measuring across several waves.',
});
fault('drop', 'Medium', 'The clock that never stops', 'Forces and motion', 'Press Release on the timer. The ball drops, but the clock just keeps going.', {
  stand: ['clampStand', -0.3, 0, { h: 0.6 }], magnet: ['electromagnet', -0.1, 0.3, {}, 'stand.clamp'], door: ['trapdoor', 0.12, 0.26], timer: ['digitalTimer', 0.42, 0.14],
}, ['magnet.+ timer.M+', 'magnet.- timer.M- black', 'door.+ timer.S+ yellow', 'door.- timer.S- blue'], {
  done: (w, k) => !k.timer.state.running && !k.timer.state.magnet && k.timer.state.t > 0.15 && k.timer.state.t < 0.6 && k.door.state.open,
  hints: ['What is supposed to stop the clock? Did it happen?', 'Put the trapdoor on the base of the stand, right under the ball. Turn the magnet on, put the ball back, and drop it again.'],
  why: 'The trapdoor wasn’t under the ball, so the ball missed it and the stop circuit never opened.', tip: 'Check that the trapdoor is directly below using a plumb line, or by looking from the front and from the side.',
});
fault('nightlight', 'Hard', 'The daylight light', 'Electricity', 'A night light should come on in the dark. This one comes on in bright sunshine. Fix it, then show it working: bright, then dark.', {
  psu: ['powerSupply', -0.5, -0.12, { on: true, V: 12 }], ldr: ['ldr', -0.12, -0.14, { light: 100 }], r: ['fixedResistor', 0.12, 0.04, { R: 4700 }], led: ['led', 0.12, 0.2, { colour: 'blue' }], volts: ['voltmeter', 0.42, 0.12],
}, ['psu.+ ldr.a', 'ldr.b r.a yellow', 'r.b psu.- black', 'led.a r.a yellow', 'led.b r.b black', 'volts.+ led.a', 'volts.- led.b black'], {
  done: (w, k, seen) => { if (!live(k.psu)) return false; const g = k.led.rt.glow || 0, l = k.ldr.state.light; if (l > 85) seen.day = g < 0.03; if (l < 15) seen.night = g > 0.1; return !!seen.day && !!seen.night; },
  hints: ['In the dark, an LDR’s resistance is high, so it takes a bigger share of the voltage. Which component should the LED be across?', 'Swap the LDR and the resistor, so that the LED is in parallel with the LDR. Then try it at both light levels.'],
  why: 'The LED was across the fixed resistor. In bright light the LDR’s resistance is low, so the resistor got nearly all the voltage.', tip: 'In a potential divider, the bigger resistance gets the bigger share of the voltage.',
});
fault('bridge', 'Hard', 'One of these four is wrong', 'Electricity', 'A bridge rectifier should light the lamp whichever way round the supply is. This one trips the supply. Fix it, then show it working with both switches at A, and both at B.', {
  psu: ['powerSupply', -0.72, -0.14, { on: true, V: 8 }], s1: ['switchSPDT', -0.4, -0.18, { pos: 'A' }], s2: ['switchSPDT', -0.4, 0.1, { pos: 'A' }],
  d1: ['diode', -0.1, -0.24], d2: ['diode', -0.1, -0.08], d3: ['diode', -0.1, 0.08], d4: ['diode', -0.1, 0.24], lamp: ['filamentLamp', 0.24, 0.02], amps: ['ammeter', 0.48, 0.2],
}, ['psu.+ s1.A', 'psu.+ s2.B', 'psu.- s1.B black', 'psu.- s2.A black', 's1.C d1.a yellow', 's2.C d2.b blue', 'd1.b d2.a', 'd3.b d1.a yellow', 'd4.b d2.b blue', 'd3.a d4.a black', 'd2.a lamp.a', 'lamp.b amps.+ green', 'amps.- d4.a black'], {
  done: (w, k, seen) => { if (!live(k.psu)) return false; const p = k.s1.state.pos; if (p === k.s2.state.pos) seen[p] = I(k.lamp) > 0.3; return !!seen.A && !!seen.B; },
  hints: ['The supply trips, so the current has found a way round that misses the lamp. It can go straight through two of the diodes. Which two?', 'Diode 2 (the second one down) is backwards. Swap the leads on its two ends, then switch the supply off and on to reset it.'],
  why: 'One diode was backwards, so the current could go straight through two diodes and back to the supply without touching the lamp. That’s a short circuit.', tip: 'A bridge rectifier uses four diodes to turn alternating current into direct current. Two of them conduct at a time.',
});
fault('socket', 'Hard', 'Nothing on the meter', 'Electricity', 'There’s definitely a current in this resistor, but the multimeter reads 0.0 mA. Get it to show the real value.', {
  psu: ['powerSupply', -0.46, -0.1, { on: true, V: 6 }], r: ['fixedResistor', -0.04, -0.16, { R: 47 }], multi: ['multimeter', 0.2, 0.12, { pos: 15 }],
}, ['psu.+ r.a', 'r.b multi.10A yellow', 'multi.- psu.- black'], {
  done: (w, k) => live(k.psu) && I(k.r) > 0.05 && / m?A$/.test(k.multi.rt.lastText || '') && near(Math.abs(num(k.multi)) * (/mA/.test(k.multi.rt.lastText) ? 0.001 : 1), I(k.r), 0.05),
  hints: ['Look closely at which socket the lead is in, and which range the dial is on. Do they match?', 'Either move the lead to VΩmA, or turn the dial to 10 A.'],
  why: 'The lead was in the 10 A socket while the dial was on a milliamp range. The current went through a part of the meter that wasn’t being read.', tip: 'For up to 200 mA, use the VΩmA socket. For anything bigger use 10 A, because the other socket has a fuse that will blow.',
});

fault('range', 'Easy', 'Off the end of the scale', 'Forces and motion', 'The pointer has gone as far as it can, so nobody knows what this weighs. Set the newton meter so it can be read as precisely as possible.', {
  stand: ['clampStand', -0.15, 0, { h: 0.7 }], meter: ['newtonMeter', 0.2, 0.2, { max: 1 }, 'stand.clamp'], load: ['massHanger', 0.3, 0.2, { masses: 3 }, 'meter.hook'],
}, [], {
  done: (w, k) => k.meter.parent && k.load.parent?.uid === k.meter.uid && k.meter.state.max === 5,
  hints: ['Four 100 g masses weigh about 4 N. Which ranges can show that?', 'Both 5 N and 10 N are big enough. The smaller one has finer divisions.'],
  why: 'It was on the 1 N range, with about 4 N hanging from it. That can also stretch the spring inside for good.', tip: 'Choose the smallest range that still fits your biggest reading. The divisions are smaller, so the resolution is better.',
});
fault('heater', 'Easy', 'Heating the room', 'Thermal physics', 'The heater is on and the supply shows a big current, but the block is stone cold. Get it warming up, and measure its temperature.', {
  block: ['aluminiumBlock', 0.06, -0.1, { insulated: true }], heater: ['immersionHeater', 0.34, 0.12], thermo: ['thermometer', 0.02, 0.3], psu: ['powerSupply', -0.46, -0.06, { on: true, V: 12 }],
}, ['psu.+ heater.+', 'heater.- psu.- black'], {
  done: (w, k) => live(k.psu) && k.heater.parent?.uid === k.block.uid && k.thermo.parent?.uid === k.block.uid && I(k.heater) > 1,
  hints: ['Where is the energy from the heater going at the moment?', 'The block has two holes: a wide one for the heater, and a narrow one for the thermometer. Drag them in.'],
  why: 'The heater was lying on the bench, so it was warming the air. Heaters like this overheat quickly out in the open.', tip: 'Any energy that doesn’t reach the block makes your value for its specific heat capacity too big. Insulation helps for the same reason.',
});
fault('counts', 'Easy', 'Hardly a click', 'Quantum and nuclear', 'There’s a gamma source in front of the tube, but the counter is barely moving. Get at least 5 counts a second.', {
  src: ['gammaSource', -0.12, 0], lead: ['absorber', 0.02, 0, { mat: 'lead', mm: 25 }], gm: ['gmTube', 0.34, 0], count: ['counter', 0.3, 0.3, { running: true }],
}, ['gm.sig count.sig yellow'], {
  done: (w, k, seen) => { const c = k.count.state, n = performance.now(); if (!c.running || !seen.at || c.counts < seen.c) { seen.at = n; seen.c = c.counts; return false; } if (n - seen.at < 2500) return false; const rate = (c.counts - seen.c) / ((n - seen.at) / 1000); seen.at = n; seen.c = c.counts; seen.ok = rate >= 5; return seen.ok; }, keeps: 1,
  hints: ['Is anything in the way?', 'Take the lead out from between them, then slide the tube closer to the source.'],
  why: 'There was 25 mm of lead in the way, and the tube was too far back. Both cut the count rate.', tip: 'With no lead in the way, halving the distance gives about four times the count rate. Always take away the background count first.',
});
fault('slits', 'Medium', 'A laser and no fringes', 'Waves', 'There should be a row of bright fringes on the screen. All it shows is a plain red dot.', {
  laser: ['laser', -0.75, 0, { on: true, colour: 'red' }], slits: ['doubleSlit', -0.5, 0.11, { s: 0.3 }], screen: ['screen', 0.75, 0],
}, [], {
  done: (w, k) => k.laser.state.on && /\|doubleSlit\|/.test(k.screen.rt.key || ''),
  hints: ['Follow the beam from the laser. Does it go through the slits?', 'Slide the double slit across until the beam hits it. Look from above to line it up.'],
  why: 'The beam was going straight past the slits, so there was only one source of light and nothing to interfere with it.', tip: 'Fringes need two coherent sources. One laser shining on both slits gives you that.',
});
fault('string', 'Medium', 'The string that won’t stand still', 'Waves', 'The frequency is wrong, so the string only shivers. Find the first harmonic: one big loop.', {
  pulley: ['benchPulley', 1.8, 0], vib: ['vibrationGenerator', 0.7, 0, { string: 'medium' }], hang: ['massHanger', 1.2, 0.4, { masses: 1 }, 'pulley.hook'], gen: ['signalGenerator', 0.62, 0.4, { on: true, f: 27, amp: 4 }],
}, ['vib.peg pulley.top', 'gen.+ vib.+', 'gen.- vib.- black'], {
  done: (w, k) => { const i = k.vib.rt.info; if (!i || !k.gen.state.on || i.T < 0.01) return false; const f1 = Math.sqrt(i.T / i.mu) / (2 * i.L); return Math.abs(k.gen.state.f / f1 - 1) < 0.022; },
  hints: ['One loop is the lowest frequency that works. Try going down.', 'Work it out with f = (1/2L)√(T/μ). L is about 1.2 m, T is 1.96 N and μ is 0.0011 kg/m.'],
  why: 'A stationary wave only builds up at certain frequencies, when the reflected wave lines up with the one arriving. 27 Hz was between two of them.', tip: 'Go slowly through resonance from both sides, and use the frequency that gives the biggest amplitude.',
});
fault('coil', 'Medium', 'A coil that feels nothing', 'Fields', 'The big coil makes a strong alternating field, and the search coil is right inside it. The trace is still flat. Get the biggest signal you can.', {
  coil: ['fieldCoil', -0.05, -0.05], gen: ['signalGenerator', -0.55, 0.2, { on: true, f: 100, amp: 8 }], search: ['searchCoil', 0.07, -0.05, { angle: 90 }], scope: ['oscilloscope', 0.5, 0.12, { tb: 2, vd: 0.1 }],
}, ['gen.+ coil.a', 'gen.- coil.b black', 'search.a scope.Y+ yellow', 'search.b scope.Y- black'], {
  done: (w, k) => k.gen.state.on && Math.abs(Math.cos((k.search.state.angle * Math.PI) / 180)) > 0.98 && Math.abs(k.search.rt.emf || 0) / k.scope.state.vd > 0.8,
  hints: ['How much of the field goes through a coil that’s edge on to it?', 'Turn the search coil until its axis lines up with the big coil’s axis. If the trace is still small, change the Y-gain.'],
  why: 'At 90° the field skimmed past the search coil instead of going through it, so the flux linkage was zero.', tip: 'Flux linkage = BAN cos θ, where θ is the angle between the field and the coil’s axis. The peak emf follows the same pattern.',
});
fault('stone', 'Medium', 'The stone that’s too big', 'Materials', 'This stone’s volume is about 20 cm³. The way things are set up, the cylinder will say something very different. Measure it properly.', {
  can: ['eurekaCan', -0.1, -0.1, { full: true }], cyl: ['measuringCylinder', 0.3, 0.12, { V: 12 }], stone: ['stone', -0.36, 0.14],
}, [], {
  done: (w, k) => k.stone.parent?.uid === k.can.uid && k.cyl.state.V >= 17.5 && k.cyl.state.V <= 21.5,
  hints: ['The cylinder should only collect the water the stone pushes out. What’s already in it? Is it in the right place?', 'Empty the cylinder and stand it under the spout. Then lower the stone into the full can. If it goes wrong, press Start again.'],
  why: 'The cylinder already had water in it, and it wasn’t under the spout.', tip: 'The volume of water displaced equals the volume of the object. Let the can finish dripping before you put the cylinder underneath.',
});
fault('gates', 'Hard', 'The logger that only half works', 'Forces and motion', 'The data logger should work out the trolley’s acceleration, but it never does. Find out why, then let the trolley go to prove it.', {
  ramp: ['ramp', 0.1, -0.05, { angle: 4 }], car: ['trolley', -0.5, 0.2, {}, 'ramp.deck'], gateA: ['lightGate', -0.08, -0.05, { h: 0.14 }], gateB: ['lightGate', 0.42, -0.05, { h: 0.26 }], log: ['dataLogger', 0.1, 0.36],
}, ['gateA.sig log.A yellow', 'gateB.sig log.B blue'], {
  done: (w, k) => /^a = \d/.test(k.log.rt.lastText || ''),
  hints: ['It needs two speeds to work out an acceleration. Does the card cut both beams?', 'The second beam is far above the card. Lower it, put the trolley back at the start, and let it go again.'],
  why: 'The second beam was too high, so the card passed underneath it. With only one speed, there’s nothing to compare.', tip: 'Acceleration = (v − u) ÷ t. The card’s length matters too: a wrong length makes both speeds wrong in the same way, which is a systematic error.',
});
fault('series', 'Medium', 'Two dim lamps', 'Electricity', 'These are both 6 V lamps on a 6 V supply, so they should both be bright. They’re not. Rewire them, without touching the voltage.', {
  psu: ['powerSupply', -0.44, -0.12, { on: true, V: 6 }], one: ['filamentLamp', 0.06, -0.18], two: ['filamentLamp', 0.06, 0.08],
}, ['psu.+ one.a', 'one.b two.a yellow', 'two.b psu.- black'], {
  done: (w, k) => live(k.psu) && Math.abs(k.psu.state.V - 6) < 0.05 && I(k.one) > 0.47 && I(k.two) > 0.47,
  hints: ['In series the lamps share the 6 V. How could they each get all of it?', 'Put them in parallel: both left-hand terminals to +, and both right-hand terminals to −.'],
  why: 'The lamps were in series, so each one only got 3 V.', tip: 'In series the pd is shared and the current is the same. In parallel the pd is the same and the current is shared.',
});
fault('divider', 'Hard', 'It won’t go to zero', 'Electricity', 'This rheostat should take the lamp all the way from off to full brightness. At the moment it never goes out. Fix it, then show both: under 0.2 V, and over 5.5 V.', {
  psu: ['powerSupply', -0.6, -0.14, { on: true, V: 6 }], rh: ['rheostat', -0.06, -0.12, { f: 0.5 }], lamp: ['filamentLamp', 0.32, -0.14], volts: ['voltmeter', 0.3, 0.16],
}, ['psu.+ rh.A', 'rh.W lamp.a yellow', 'lamp.b psu.- black', 'volts.+ lamp.a yellow', 'volts.- lamp.b black'], {
  done: (w, k, seen) => { if (!live(k.psu)) return false; const v = Math.abs(num(k.volts)); if (Math.abs(v - Math.abs(k.lamp.elec.main.V)) > 0.05) return false; if (v < 0.2) seen.low = 1; if (v > 5.5) seen.high = 1; return !!seen.low && !!seen.high; },
  hints: ['A variable resistor can’t cut the current off completely. A potential divider can. It uses all three terminals.', 'Add a lead from the rheostat’s other fixed end to the − of the supply. Then slide it to each end.'],
  why: 'It was wired as a variable resistor. Even with all its resistance in the circuit, some current still flowed.', tip: 'A potential divider gives a range right down to 0 V, which is why it’s better for plotting an I–V graph.',
});

export const FAULTS = Object.values(all), faultById = all;
export const PAR = { Easy: 20, Medium: 40, Hard: 75 }; // seconds for a gold
export const medal = (f, r) => (!r ? '' : r[1] ? 'bronze' : r[0] <= PAR[f.level] * 1000 ? 'gold' : 'silver');
