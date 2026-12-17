// The apparatus catalogue: what each item is, how to use it, and how to build it.
// To add a new piece of apparatus: write a model in models.js, then add an entry here.
import * as M from './models.js';

export const CATEGORIES = [
  'Measuring instruments',
  'Forces & motion',
  'Electricity',
  'Waves & light',
  'Thermal physics',
  'Safety',
];

const G = ['GCSE', 'A-level'];

export const APPARATUS = [
  // ---------------------------------------------------------------- measuring
  {
    id: 'metreRule', name: 'Metre rule', category: 'Measuring instruments', levels: G,
    build: M.rule,
    summary: 'A one-metre wooden rule marked in millimetres. Used to measure lengths and positions, such as the length of a spring or a wire.',
    resolution: '1 mm',
    howTo: [
      'Line the zero of the scale (or a known mark) up with the start of the length you are measuring.',
      'Read the scale with your eye level with the mark, looking straight at it, to avoid parallax error.',
      'Clamp it vertically when measuring heights or extensions, and check it is vertical with a set square.',
    ],
    tips: ['The ends of old rules wear down, so measuring from the 10 cm mark and subtracting can be more accurate.', 'Uncertainty in a single reading is usually ±0.5 mm, but a length needs two readings so is often quoted as ±1 mm.'],
  },
  {
    id: 'ruler30', name: '30 cm ruler', category: 'Measuring instruments', levels: G,
    build: (o) => M.rule({ length: 0.3, colour: 0xf3f4f6, bg: '#fbfbfb', width: 0.032, thick: 0.003, ...o }),
    summary: 'A short plastic ruler for small lengths, such as the dimensions of a glass block or the spacing on a ripple tank image.',
    resolution: '1 mm',
    howTo: ['Place the ruler flat against the object.', 'Read at eye level, directly above the mark.'],
    tips: ['For lengths of a few mm, a micrometer or vernier caliper gives much smaller uncertainty.'],
  },
  {
    id: 'setSquare', name: 'Set square', category: 'Measuring instruments', levels: G,
    build: M.setSquare,
    summary: 'A right-angled triangle used to check that a rule or stand is vertical, or that a line is at 90° to another.',
    howTo: ['Stand one short edge on the bench and slide it against the metre rule — if the rule is vertical it will touch along the whole edge.', 'Use it to draw normals at 90° to the surface of a glass block.'],
  },
  {
    id: 'protractor', name: 'Protractor', category: 'Measuring instruments', levels: G,
    build: M.protractor,
    summary: 'Measures angles in degrees, for example the angles of incidence and refraction in a light practical.',
    resolution: '1°',
    howTo: ['Put the centre cross exactly on the point where the ray meets the surface.', 'Line up the 0° line with the normal (not with the surface) when measuring angles of incidence and refraction.', 'Read the scale that starts at 0 on your normal.'],
    tips: ['Use a sharp pencil — thick lines can add a couple of degrees of uncertainty.'],
  },
  {
    id: 'micrometer', name: 'Micrometer screw gauge', category: 'Measuring instruments', levels: ['A-level'],
    build: M.micrometer,
    summary: 'Measures small thicknesses and diameters, such as the diameter of a wire, to 0.01 mm.',
    resolution: '0.01 mm',
    howTo: [
      'Close the jaws with nothing in them and check the reading is zero — record any zero error.',
      'Close the jaws on the wire using the ratchet, so you always apply the same small force.',
      'Read the sleeve (mm and half mm) and add the thimble reading (hundredths of a mm).',
      'Take readings at several points along the wire, and at right angles, then average.',
    ],
    tips: ['Correct every reading for the zero error.', 'Never tighten using the thimble itself — it can squash the wire.'],
  },
  {
    id: 'stopwatch', name: 'Stopwatch', category: 'Measuring instruments', levels: G,
    build: M.stopwatch,
    summary: 'Measures time intervals, such as the period of a pendulum or the time for a heater to warm a block.',
    resolution: '0.01 s (but your reaction time is about 0.2 s)',
    howTo: ['Reset to zero before starting.', 'Time several oscillations (e.g. 10) and divide, to reduce the effect of reaction time.', 'Start and stop at a clear marker, such as when a pendulum passes the centre.'],
    tips: ['Human reaction time, not the display, sets the real uncertainty. Light gates are more accurate for short times.'],
  },
  {
    id: 'thermometer', name: 'Thermometer', category: 'Measuring instruments', levels: G,
    build: M.thermometer,
    summary: 'A liquid-in-glass thermometer that measures temperature from −10 °C to 110 °C.',
    resolution: '1 °C',
    howTo: ['Make sure the bulb is fully in the substance being measured.', 'Wait for the liquid to stop moving before reading.', 'Read at eye level with the top of the liquid column.'],
    tips: ['Do not use it to stir.', 'In a metal block, a drop of oil or water in the hole improves thermal contact.'],
  },
  {
    id: 'newtonMeter', name: 'Newton meter', category: 'Measuring instruments', levels: G,
    build: M.newtonMeter,
    summary: 'A spring balance that measures force (including weight) in newtons.',
    resolution: '0.1 N to 0.5 N depending on range',
    howTo: ['Check it reads zero when nothing hangs on it, and adjust if needed.', 'Hold it vertically when measuring weight.', 'Choose a range that suits the force — a 10 N meter is poor for 0.3 N.'],
  },
  {
    id: 'balance', name: 'Top-pan balance', category: 'Measuring instruments', levels: G,
    build: M.balance,
    summary: 'An electronic balance that measures mass in grams.',
    resolution: '0.01 g',
    howTo: ['Place it on a level surface away from draughts.', 'Press TARE to zero it, including with an empty container on the pan.', 'Add the object and wait for the reading to settle.'],
  },

  // ---------------------------------------------------------- forces & motion
  {
    id: 'clampStand', name: 'Clamp stand, boss and clamp', category: 'Forces & motion', levels: G,
    build: (o) => M.clampStand({ rodHeight: 0.6, clamps: [{ height: 0.45, angle: 0, reach: 0.16 }], ...o }),
    summary: 'Holds apparatus steady at a chosen height: the heavy base and rod support a boss, which grips a clamp.',
    howTo: ['Tighten the boss onto the rod, then the clamp into the boss.', 'Make sure whatever hangs from it sits over the base so it cannot tip over.', 'Use a G-clamp or heavy mass on the base when hanging loads.'],
    tips: ['Cork lining in the jaws stops glass and rules from slipping or cracking.'],
  },
  {
    id: 'spring', name: 'Spring', category: 'Forces & motion', levels: G,
    build: (o) => M.spring({ pointer: false, ...o }),
    exploreRotation: [0, 0, Math.PI / 2],
    summary: 'A steel helical spring. Its extension depends on the force stretching it (Hooke\'s law: F = k e, up to the limit of proportionality).',
    howTo: ['Hang it from a clamp so it hangs freely without touching anything.', 'Attach a pointer to the bottom so you can read its position against a rule.'],
    tips: ['If loaded past its elastic limit it will not return to its original length.'],
  },
  {
    id: 'massHanger', name: 'Mass hanger', category: 'Forces & motion', levels: G,
    build: (o) => M.massHanger({ masses: 0, ...o }),
    exploreRotation: [0, 0, 0],
    summary: 'A 100 g hanger that slotted masses sit on. Weight W = mg, so with g = 9.8 N/kg each 100 g adds 0.98 N.',
    howTo: ['Hang it by its hook.', 'Add slotted masses one at a time, with the slots turned to different sides so they cannot fall off.'],
  },
  {
    id: 'slottedMasses', name: 'Slotted masses (100 g)', category: 'Forces & motion', levels: G,
    build: M.slottedMasses,
    summary: 'Steel discs of known mass, with a slot so they can be added to a mass hanger.',
    howTo: ['Add masses gently, then wait for any bouncing to stop before taking a reading.', 'Do not stand with your feet underneath hanging masses.'],
    tips: ['Masses are not exactly 100 g — weighing them on a balance improves accuracy.'],
  },
  {
    id: 'trolley', name: 'Dynamics trolley', category: 'Forces & motion', levels: G,
    build: M.trolley,
    summary: 'A low-friction trolley for investigating force, mass and acceleration. The card on top cuts through light gates.',
    howTo: ['Measure the length of the card with a rule — the data logger needs it to work out speed.', 'Release from rest from the same point each time.'],
  },
  {
    id: 'ramp', name: 'Ramp (runway)', category: 'Forces & motion', levels: G,
    build: M.ramp,
    summary: 'A wooden runway that can be tilted with a block, used with trolleys to study motion or to compensate for friction.',
    howTo: ['Tilt the ramp until a trolley, given a small push, rolls at constant speed — this compensates for friction.', 'Keep the angle the same for a fair test.'],
  },
  {
    id: 'lightGate', name: 'Light gate', category: 'Forces & motion', levels: G,
    build: M.lightGate,
    summary: 'A beam of light shines across the gate. A data logger times how long an object blocks the beam, so speed = card length ÷ time.',
    resolution: 'about 0.001 s',
    howTo: ['Position the gate so the card (not the trolley body) breaks the beam.', 'Enter the card length into the data logger.', 'Two gates, or a double card, let the logger calculate acceleration.'],
    tips: ['Far more precise than a stopwatch because there is no reaction time.'],
  },

  // ---------------------------------------------------------------- electricity
  {
    id: 'powerSupply', name: 'DC power supply', category: 'Electricity', levels: G,
    build: M.powerSupply,
    summary: 'Provides a steady, adjustable direct potential difference (voltage) to a circuit.',
    howTo: ['Turn it on only after checking the circuit.', 'Start at a low voltage and increase it.', 'Switch off between readings so components do not heat up.'],
    tips: ['Never connect the two terminals directly together — that is a short circuit.'],
  },
  {
    id: 'ammeter', name: 'Ammeter', category: 'Electricity', levels: G,
    build: M.ammeter,
    summary: 'Measures current in amps (A). It must be connected in series, so the same current flows through it as through the component.',
    resolution: '0.01 A',
    howTo: ['Break the circuit and connect the ammeter into the gap (in series).', 'Current flows in at the red (+) terminal and out of the black (COM) terminal.', 'Check it reads zero before switching on.'],
  },
  {
    id: 'voltmeter', name: 'Voltmeter', category: 'Electricity', levels: G,
    build: M.voltmeter,
    summary: 'Measures potential difference in volts (V). It is connected in parallel, across the component.',
    resolution: '0.01 V',
    howTo: ['Build the main circuit first, then add the voltmeter across the component.', 'Connect red (+) to the side nearer the positive terminal of the supply.'],
  },
  {
    id: 'resistor', name: 'Fixed resistor', category: 'Electricity', levels: G,
    build: M.resistor,
    summary: 'A component with a fixed resistance. At constant temperature the current through it is directly proportional to the potential difference (an ohmic conductor).',
    howTo: ['Connect it using the 4 mm terminals on its holder.', 'Read its value from the colour bands (brown–black–black = 10 Ω).'],
    tips: ['Resistors warm up if large currents flow — keep currents small and switch off between readings.'],
  },
  {
    id: 'filamentLamp', name: 'Filament lamp', category: 'Electricity', levels: G,
    build: M.filamentLamp,
    summary: 'A lamp whose metal filament gets hot. Its resistance increases as the temperature rises, so its I–V graph curves.',
    howTo: ['Use it to investigate I–V characteristics, reversing the supply to take negative readings.'],
    tips: ['The bulb gets hot — do not touch it while it is lit.'],
  },
  {
    id: 'rheostat', name: 'Variable resistor (rheostat)', category: 'Electricity', levels: G,
    build: M.rheostat,
    summary: 'A coil of resistance wire with a sliding contact. Moving the slider changes the resistance in the circuit, and so changes the current.',
    howTo: ['Connect it in series to control the current.', 'Connected using all three terminals it acts as a potential divider, giving a voltage from zero upwards (A-level).'],
  },
  {
    id: 'leads', name: 'Connecting leads', category: 'Electricity', levels: G,
    build: M.leads,
    summary: 'Insulated wires with 4 mm plugs (and sometimes crocodile clips) to connect components.',
    howTo: ['Use red for the positive side and black for the negative side, to make circuits easy to check.', 'Build one loop at a time: the main series loop first, then anything in parallel.'],
  },
  {
    id: 'signalGenerator', name: 'Signal generator', category: 'Electricity', levels: ['A-level', 'GCSE'],
    build: M.signalGenerator,
    summary: 'Produces an alternating signal of chosen frequency, used to drive a vibration generator, loudspeaker or stretched string.',
    resolution: '0.1 Hz',
    howTo: ['Start with the amplitude low.', 'Adjust the frequency slowly to find resonance (e.g. standing waves on a string).'],
  },
  {
    id: 'oscilloscope', name: 'Oscilloscope', category: 'Electricity', levels: ['A-level'],
    build: M.oscilloscope,
    summary: 'Displays how a voltage changes with time. Used to measure the period, frequency and amplitude of signals.',
    howTo: ['Use the time-base setting (s/div) and count squares to find the period T, then f = 1/T.', 'Use the Y-gain (V/div) to find the peak voltage.', 'Measure across several cycles to reduce uncertainty.'],
  },

  // ------------------------------------------------------------ waves & light
  {
    id: 'rayBox', name: 'Ray box', category: 'Waves & light', levels: G,
    build: M.rayBox,
    exploreOpts: { beam: true, beamLength: 0.16 },
    summary: 'A lamp in a box with a slit that produces a narrow ray of light for reflection and refraction experiments.',
    howTo: ['Use it in a dim room so the ray is easy to see.', 'Mark the ray with two crosses far apart, then join them with a ruler.'],
    tips: ['The ray box gets hot — handle it by the base and let it cool.'],
  },
  {
    id: 'glassBlock', name: 'Glass block', category: 'Waves & light', levels: G,
    build: M.glassBlock,
    summary: 'A rectangular block of glass (or Perspex) used to investigate refraction: light slows down and changes direction as it enters.',
    howTo: ['Draw around the block on paper so you can put it back in the same place.', 'Shine a ray in at an angle, mark the ray going in and coming out, then join them through the outline.', 'Refractive index n = sin i ÷ sin r.'],
  },

  // ---------------------------------------------------------------- thermal
  {
    id: 'beaker', name: 'Beaker (250 ml)', category: 'Thermal physics', levels: G,
    build: M.beaker,
    summary: 'A glass container for holding and heating liquids.',
    howTo: ['Measure volumes with a measuring cylinder — the marks on a beaker are only approximate.'],
    tips: ['Hot glass looks the same as cold glass.'],
  },
  {
    id: 'aluminiumBlock', name: 'Aluminium block (1 kg)', category: 'Thermal physics', levels: G,
    build: M.aluminiumBlock,
    summary: 'A metal block with two holes: one for an immersion heater and one for a thermometer. Used to find specific heat capacity.',
    howTo: ['Wrap it in insulation to reduce energy lost to the surroundings.', 'Put a little water or oil in the thermometer hole for good thermal contact.'],
  },
  {
    id: 'immersionHeater', name: 'Immersion heater', category: 'Thermal physics', levels: G,
    build: M.immersionHeater,
    summary: 'An electric heater sealed in a metal tube. Energy supplied E = V I t (or P t).',
    howTo: ['Only switch it on when it is inside a block or liquid.', 'Measure the current and potential difference with an ammeter and voltmeter, and time with a stopwatch.'],
    tips: ['It stays hot for a long time after switching off.'],
  },

  // ------------------------------------------------------------------- safety
  {
    id: 'goggles', name: 'Safety goggles', category: 'Safety', levels: G,
    build: M.goggles,
    summary: 'Eye protection. Wear them whenever things could break, snap, splash or fly — such as springs and wires under tension.',
    howTo: ['Put them on before starting and keep them on until everything is put away.'],
  },
];

export const byId = Object.fromEntries(APPARATUS.map((a) => [a.id, a]));

/** Build a piece of apparatus, tagged so it can be clicked and highlighted. */
export function createApparatus(id, opts = {}) {
  const def = byId[id];
  if (!def) throw new Error(`Unknown apparatus: ${id}`);
  const obj = def.build(opts);
  obj.userData.apparatusId = id;
  obj.name = id;
  return obj;
}
