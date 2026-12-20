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

export const FAULTS = Object.values(all), faultById = all;
export const PAR = { Easy: 20, Medium: 40, Hard: 75 }; // seconds for a gold
export const medal = (f, r) => (!r ? '' : r[1] ? 'bronze' : r[0] <= PAR[f.level] * 1000 ? 'gold' : 'silver');
