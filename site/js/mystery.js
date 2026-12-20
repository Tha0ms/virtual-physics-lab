// The weekly mystery: one hidden value, the same for everyone, to be worked out with proper apparatus.
// The server picks the value (functions/mystery.js) and uses this file too, so both agree about what is being asked.
export const DAY = 864e5;
/** Weeks start on Mondays. 1 January 1970 was a Thursday. */
export const weekOf = (t) => Math.floor((Math.floor(t / DAY) + 3) / 7);
export const endOf = (week) => ((week + 1) * 7 - 3) * DAY;

// range: the smallest and largest values. fix: the thing that hides it, and which settings it goes in. kit: [apparatus, x, z, settings].
export const KINDS = [
  { id: 'resistor', title: 'The painted-over resistor', ask: 'What is its resistance?', unit: 'Ω', range: [14, 140], thing: 'fixedResistor', set: (v) => ({ R: v, secret: 'R' }),
    about: 'Somebody has painted over the colour code. Find its resistance.', hint: 'Measure the current through it and the pd across it. A bigger current is easier to read precisely, and several readings beat one.',
    kit: [['fixedResistor', 0.1, -0.16], ['powerSupply', -0.48, -0.14, { on: false, V: 3 }], ['ammeter', -0.14, 0.16], ['voltmeter', 0.2, 0.16]] },
  { id: 'spring', title: 'The spring with no label', ask: 'What is its spring constant?', unit: 'N/m', range: [17, 62], thing: 'spring', set: (v) => ({ k: v, secret: 'k' }),
    about: 'Nobody remembers how stiff this spring is. Find its spring constant.', hint: 'You could measure extensions, or time oscillations. Don’t stretch it past 20 cm, or it stops obeying Hooke’s law.',
    kit: [['spring', 0.3, 0.2], ['clampStand', -0.2, -0.05, { h: 0.7 }], ['massHanger', 0.46, 0.2], ['slottedMasses', 0.6, 0.0], ['metreRule', 0, 0.34], ['stopwatch', 0.72, 0.22]] },
  { id: 'mass', title: 'The mass with no number', ask: 'What is its mass?', unit: 'g', range: [230, 690], thing: 'unknownMass', set: (v) => ({ m: v, secret: 'm' }),
    about: 'It’s marked X, and all the balances are locked away. Find its mass.', hint: 'Hang known masses on the spring first. Then hang X on the same spring and compare, by extension or by period.',
    kit: [['unknownMass', 0.34, 0.2], ['clampStand', -0.2, -0.05, { h: 0.74 }], ['spring', 0.2, 0.22, { k: 50 }], ['massHanger', 0.48, 0.2], ['slottedMasses', 0.62, 0.0], ['metreRule', 0, 0.34], ['stopwatch', 0.74, 0.22]] },
  { id: 'cell', title: 'The tired cell', ask: 'What is its internal resistance?', unit: 'Ω', range: [0.6, 3.4], thing: 'cellHolder', set: (v) => ({ emf: 1.53, r: v, secret: 'type' }),
    about: 'This cell has seen better days. Find its internal resistance.', hint: 'Change the current with the rheostat, and read the terminal pd each time. The gradient of V against I gives you −r.',
    kit: [['cellHolder', -0.4, -0.14], ['rheostat', 0.02, -0.16, { f: 0.5 }], ['ammeter', -0.24, 0.16], ['voltmeter', 0.08, 0.16], ['switchSPST', 0.38, -0.1, { closed: false }]] },
  { id: 'pendulum', title: 'The pendulum without a ruler', ask: 'How long is it, from the cork pads to the middle of the bob?', unit: 'cm', range: [28, 84], thing: 'pendulum', set: (v) => ({ L: v / 100, secret: 'L' }),
    about: 'There are no rulers today. Find the length of this pendulum.', hint: 'Time lots of small swings, work out the period, then use T = 2π√(L/g).',
    kit: [['pendulum', 0.3, 0.2], ['clampStand', -0.2, -0.05, { h: 0.75 }], ['stopwatch', 0.5, 0.2], ['fiducialMarker', 0.56, -0.02]] },
  { id: 'glass', title: 'The block of who knows what', ask: 'What is its refractive index?', unit: '', range: [1.34, 1.78], thing: 'glassBlock', set: (v) => ({ n: v, secret: 'n' }),
    about: 'It’s clear and it bends light, but nobody is sure what it’s made of. Find its refractive index.', hint: 'Shine a ray in at an angle, mark it on the paper, and lift the block off. Measure i and r from the normal, then use n = sin i ÷ sin r. Big angles are easier to measure precisely.',
    kit: [['glassBlock', 0.05, -0.02], ['rayBox', -0.35, 0.02], ['protractor', 0.42, 0.2]] },
  { id: 'laser', title: 'The laser with a missing label', ask: 'What is its wavelength?', unit: 'nm', range: [604, 696], thing: 'laser', set: (v) => ({ on: false, colour: 'red', nm: v, secret: 'colour' }),
    about: 'It’s red, but which red? Find its wavelength to the nearest few nanometres.', hint: 'Use the grating, and measure from the middle to the spots on the screen. d sin θ = nλ. A higher order is further out, so it’s more precise.',
    kit: [['laser', -0.95, 0], ['diffractionGrating', -0.6, 0, { N: 300 }], ['screen', 0.6, 0], ['metreRule', 0, 0.36]] },
  { id: 'stone', title: 'The stone from nowhere', ask: 'What is its density?', unit: 'g/cm³', range: [2.1, 3.9], thing: 'stone', set: (v) => ({ m: Math.round(v * 234) / 10, vol: 23.4 }),
    about: 'It’s an odd shape, so a ruler is no use. Find its density.', hint: 'Find its mass first, while it’s dry. Then fill the can to the spout, put the empty cylinder underneath, and lower the stone in.',
    kit: [['stone', -0.34, 0.24], ['balance', -0.36, -0.1], ['eurekaCan', 0.06, -0.12, { full: false }], ['measuringCylinder', 0.3, 0.16]] },
  { id: 'halflife', title: 'The fading source', ask: 'What is its half-life?', unit: 's', range: [42, 118], thing: 'protactinium', set: (v) => ({ A: 0, half: v }),
    about: 'Shake the bottle and it starts to decay. Find its half-life.', hint: 'Count for 10 seconds at a time, again and again. Take away the background. Use as much of the curve as you can, not just the first halving.',
    kit: [['protactinium', -0.1, 0], ['gmTube', 0.06, 0], ['counter', 0.1, 0.3], ['stopwatch', 0.4, 0.2]] },
  { id: 'capacitor', title: 'The capacitor with no name', ask: 'What is its capacitance?', unit: 'µF', range: [480, 2100], thing: 'capacitor', set: (v) => ({ C: v, v: 0, secret: 'C' }),
    about: 'The label has rubbed off. Find its capacitance.', hint: 'Charge it, then let it discharge through the 47 kΩ resistor and record V against t. The time to fall to 37% of the start is RC.',
    kit: [['powerSupply', -0.5, -0.12, { on: false, V: 6 }], ['switchSPDT', -0.14, -0.16, { pos: 'A' }], ['capacitor', 0.1, -0.16], ['fixedResistor', 0.1, 0.02, { R: 47000 }], ['voltmeter', 0.36, 0.14], ['stopwatch', -0.1, 0.26]] },
];
export const kindOf = (week) => KINDS[((week % KINDS.length) + KINDS.length) % KINDS.length];
/** f: a number from 0 to 1. Three significant figures. */
export const valueOf = (kind, f) => Number((kind.range[0] + (kind.range[1] - kind.range[0]) * f).toPrecision(3));
/** How far out an answer is, as a percentage to two decimal places. */
export const errorOf = (answer, value) => Math.round((Math.abs(answer - value) / value) * 1e4) / 100;
export const mysteryPoints = (e) => (e <= 1 ? 30 : e <= 2 ? 20 : e <= 5 ? 10 : 5);
export const benchOf = (kind, value) => ({ v: 1, specs: false, leads: [], items: kind.kit.map(([type, x, z, state = {}], i) => ({ uid: i + 1, type, x, z, yaw: 0, parent: null, state: type === kind.thing ? { ...state, ...kind.set(value) } : state })) });
