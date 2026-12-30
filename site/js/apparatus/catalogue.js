// The apparatus catalogue: what each item is, how to use it, and how to build it.
// To add a new piece of apparatus: write a model in models.js, then add an entry here.
import * as P from './panels.js';
import * as T from './meters.js';
import * as E from './electrical.js';
import * as K from './mechanics.js';
import * as W from './waves.js';
import * as H from './thermal.js';
import * as F from './fields.js';
import { fuse } from './parts.js';

export const CATEGORIES = [
  'Measuring instruments',
  'Forces & motion',
  'Electricity',
  'Waves & light',
  'Thermal & gases',
  'Fields & nuclear',
  'Safety',
];

const G = ['GCSE', 'A-level'];

export const APPARATUS = [
  // ---------------------------------------------------------------- measuring
  {
    id: 'metreRule', name: 'Metre rule', category: 'Measuring instruments', levels: G,
    build: () => K.rule(),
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
    build: K.ruler30,
    summary: 'A short plastic ruler for small lengths, such as the dimensions of a glass block or the spacing on a ripple tank image.',
    resolution: '1 mm',
    howTo: ['Place the ruler flat against the object.', 'Read at eye level, directly above the mark.'],
    tips: ['For lengths of a few mm, a micrometer or vernier caliper gives much smaller uncertainty.'],
  },
  {
    id: 'setSquare', name: 'Set square', category: 'Measuring instruments', levels: G,
    build: K.setSquare,
    summary: 'A right-angled triangle used to check that a rule or stand is vertical, or that a line is at 90° to another.',
    howTo: ['Stand one short edge on the bench and slide it against the metre rule — if the rule is vertical it will touch along the whole edge.', 'Use it to draw normals at 90° to the surface of a glass block.'],
  },
  {
    id: 'protractor', name: 'Protractor', category: 'Measuring instruments', levels: G,
    build: K.protractor,
    summary: 'A full-circle angle measurer. 0° lines up with the normal, so you can read angles of incidence and refraction directly.',
    resolution: '1°',
    howTo: ['Put the centre exactly on the point where the ray meets the surface (drag it onto a ray tracing and it snaps there).', 'The dashed 0° line lies along the normal; read where each pencil ray crosses the scale.'],
    tips: ['Use a sharp pencil — thick lines can add a couple of degrees of uncertainty.'],
  },
  {
    id: 'vernierCaliper', name: 'Vernier calipers', category: 'Measuring instruments', levels: G,
    build: K.vernierCaliper,
    summary: 'Measures the outside of something, the inside of a hole, or a depth, up to 150 mm. A second, sliding scale lets you read tenths of a millimetre.',
    resolution: '0.1 mm',
    howTo: ['Close the jaws and check they read zero. If not, note the zero error.', 'Slide the jaws until they just touch.', 'Read the main scale just to the left of the sliding 0. Then find the line on the sliding scale that matches one above it, and add that many tenths of a millimetre.'],
    tips: ['Use them for things too big for a micrometer, such as the diameter of a pendulum bob or a beaker.', 'Measure in several places and take a mean, in case it isn’t perfectly round.', 'Hold the jaws square to what you’re measuring, or the reading will be too big.'],
  },
  {
    id: 'micrometer', name: 'Micrometer screw gauge', category: 'Measuring instruments', levels: ['A-level'],
    build: K.micrometer,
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
    build: P.stopwatch,
    summary: 'Measures time intervals, such as the period of a pendulum or the time for a heater to warm a block.',
    resolution: '0.01 s (but your reaction time is about 0.2 s)',
    howTo: ['Reset to zero before starting.', 'Time several oscillations (e.g. 10) and divide, to reduce the effect of reaction time.', 'Start and stop at a clear marker, such as when a pendulum passes the centre.'],
    tips: ['Human reaction time, not the display, sets the real uncertainty. Light gates are more accurate for short times.'],
  },
  {
    id: 'thermometer', name: 'Thermometer', category: 'Measuring instruments', levels: G,
    build: H.thermometer,
    summary: 'A liquid-in-glass thermometer that measures temperature from −10 °C to 110 °C.',
    resolution: '1 °C',
    howTo: ['Make sure the bulb is fully in the substance being measured.', 'Wait for the liquid to stop moving before reading.', 'Read at eye level with the top of the liquid column.'],
    tips: ['Do not use it to stir.', 'In a metal block, a drop of oil or water in the hole improves thermal contact.'],
  },
  {
    id: 'stopClock', name: 'Stop clock', category: 'Measuring instruments', levels: G,
    build: T.stopClock,
    summary: 'A mechanical stop clock. The long hand goes round once a minute and the small dial counts the minutes.',
    resolution: '0.2 s',
    howTo: ['Press the grey button to send the hands back to zero.', 'Press the red button to start and again to stop.', 'Read the minutes on the small dial, then the seconds under the long hand.'],
    tips: ['Your reaction time is about 0.2 s, so timing several oscillations matters as much as it does with a digital one.'],
  },
  {
    id: 'digitalThermometer', name: 'Digital thermometer', category: 'Measuring instruments', levels: G,
    build: T.digitalThermometer,
    summary: 'An electronic thermometer with a steel probe. Use it anywhere you would use a glass one.',
    resolution: '0.1 °C',
    howTo: ['Put the tip of the probe right into the substance.', 'Wait until the reading stops changing.'],
    tips: ['More decimal places do not make it more accurate. Check it in melting ice: it should read 0.0 °C.'],
  },
  {
    id: 'newtonMeter', name: 'Newton meter', category: 'Measuring instruments', levels: G,
    build: K.newtonMeter,
    summary: 'A spring balance that measures force (including weight) in newtons.',
    resolution: '0.1 N to 0.5 N depending on range',
    howTo: ['Hang it from a clamp, and hang the object (or a mass hanger) from its hook.', 'Check it reads zero first, and read the pointer at eye level.', 'Choose a range that suits the force — a 10 N meter is poor for 0.3 N.'],
  },
  {
    id: 'balance', name: 'Top-pan balance', category: 'Measuring instruments', levels: G,
    build: P.balance,
    summary: 'An electronic balance that measures mass in grams.',
    resolution: '0.01 g',
    howTo: ['Place it on a level surface away from draughts.', 'Press TARE to zero it, including with an empty container on the pan.', 'Add the object and wait for the reading to settle.'],
  },

  // ---------------------------------------------------------- forces & motion
  {
    id: 'clampStand', name: 'Clamp stand, boss and clamp', category: 'Forces & motion', levels: G,
    build: (o) => K.clampStand({ rodHeight: 0.8, ...o }),
    summary: 'Holds apparatus steady at a chosen height: the heavy base and rod support a boss, which grips a clamp.',
    howTo: ['Tighten the boss onto the rod, then the clamp into the boss.', 'Make sure whatever hangs from it sits over the base so it cannot tip over.', 'Use a G-clamp or heavy mass on the base when hanging loads.'],
    tips: ['Cork lining in the jaws stops glass and rules from slipping or cracking.'],
  },
  {
    id: 'spring', name: 'Spring', category: 'Forces & motion', levels: G,
    build: (o) => K.spring({ pointer: true, ...o }),
    summary: 'A steel helical spring. Its extension depends on the force stretching it (Hooke\'s law: F = k e, up to the limit of proportionality).',
    howTo: ['Hang it from a clamp so it hangs freely without touching anything.', 'Attach a pointer to the bottom so you can read its position against a rule.'],
    tips: ['If loaded past its elastic limit it will not return to its original length.'],
  },
  {
    id: 'massHanger', name: 'Mass hanger', category: 'Forces & motion', levels: G,
    build: (o) => K.massHanger({ masses: 0, ...o }),
    summary: 'A 100 g hanger that slotted masses sit on. Weight W = mg, so with g = 9.8 N/kg each 100 g adds 0.98 N.',
    howTo: ['Hang it by its hook.', 'Add slotted masses one at a time, with the slots turned to different sides so they cannot fall off.'],
  },
  {
    id: 'slottedMasses', name: 'Slotted masses (set of 9 × 100 g)', category: 'Forces & motion', levels: G,
    build: () => K.slottedMasses({ count: 9 }),
    summary: 'Steel discs of known mass, with a slot so they can be added to a mass hanger.',
    howTo: ['Add masses gently, then wait for any bouncing to stop before taking a reading.', 'Do not stand with your feet underneath hanging masses.'],
    tips: ['Masses are not exactly 100 g — weighing them on a balance improves accuracy.'],
  },
  {
    id: 'trolley', name: 'Dynamics trolley', category: 'Forces & motion', levels: G,
    build: K.trolley,
    summary: 'A low-friction trolley for investigating force, mass and acceleration. The 10 cm card on top cuts through light gates.',
    howTo: ['Put it on the runway (drag it onto the high end).', 'Tie a string from its hook over a bench pulley, with a mass hanger on the end, to pull it.', 'Release it from rest from the same point each time.'],
  },
  {
    id: 'ramp', name: 'Ramp (runway)', category: 'Forces & motion', levels: G,
    build: K.ramp,
    summary: 'A 1 m runway that tilts on a block. Tilting it slightly compensates for friction, so a trolley rolls at a steady speed.',
    howTo: ['Set the angle in its controls.', 'Friction is compensated when a trolley, given a push, passes both light gates at the same speed.', 'Put the low end near the pulley at the end of the bench.'],
  },
  {
    id: 'lightGate', name: 'Light gate', category: 'Forces & motion', levels: G,
    build: K.lightGate,
    summary: 'A beam of light shines across the gate. A data logger times how long the card on a trolley blocks the beam, so speed = card length ÷ time.',
    resolution: 'about 0.001 s',
    howTo: ['Stand it across the runway so the card (not the trolley body) breaks the beam — adjust the beam height.', 'Connect it to input A or B of a data logger.', 'With two gates the logger also calculates the acceleration.'],
    tips: ['Far more precise than a stopwatch because there is no reaction time.'],
  },

  // ---------------------------------------------------------------- electricity
  {
    id: 'powerSupply', name: 'DC power supply', category: 'Electricity', levels: G,
    build: P.powerSupply,
    summary: 'Provides a steady, adjustable direct potential difference (voltage) to a circuit.',
    howTo: ['Turn it on only after checking the circuit.', 'Start at a low voltage and increase it.', 'Switch off between readings so components do not heat up.'],
    tips: ['Never connect the two terminals directly together — that is a short circuit.'],
  },
  {
    id: 'ammeter', name: 'Ammeter', category: 'Electricity', levels: G,
    build: () => P.meter('A', 'AMMETER', 'DC 10 A'),
    summary: 'Measures current in amps (A). It must be connected in series, so the same current flows through it as through the component.',
    resolution: '0.01 A',
    howTo: ['Break the circuit and connect the ammeter into the gap (in series).', 'Current flows in at the red (+) terminal and out of the black (COM) terminal.', 'Check it reads zero before switching on.'],
    tips: ['A multimeter set to amps, or an analogue ammeter, works in any practical that asks for an ammeter.'],
  },
  {
    id: 'voltmeter', name: 'Voltmeter', category: 'Electricity', levels: G,
    build: () => P.meter('V', 'VOLTMETER', 'DC 200 V'),
    summary: 'Measures potential difference in volts (V). It is connected in parallel, across the component.',
    resolution: '0.01 V',
    howTo: ['Build the main circuit first, then add the voltmeter across the component.', 'Connect red (+) to the side nearer the positive terminal of the supply.'],
    tips: ['A multimeter set to volts, or an analogue voltmeter, works in any practical that asks for a voltmeter.'],
  },

  {
    id: 'multimeter', name: 'Multimeter', category: 'Electricity', levels: G,
    build: T.multimeter,
    summary: 'One meter that measures current, potential difference or resistance. Turn the dial to choose what it measures and the range.',
    resolution: 'Depends on the range: 0.01 V on the 20 V range, 0.01 A on the 10 A range',
    howTo: ['The black lead always goes in COM.', 'For volts, ohms or a small current, put the red lead in VΩmA. For a current over 200 mA, put it in 10 A.', 'Turn the dial to the highest range first, then turn it down until you get the most decimal places without OL.', 'Connect it in series for current and in parallel for potential difference, just like a separate ammeter or voltmeter.'],
    tips: ['Never connect it across a supply while it is set to amps. That blows the fuse.', 'Switch it off when you finish, to save the battery.'],
  },
  {
    id: 'analogueAmmeter', name: 'Analogue ammeter', category: 'Electricity', levels: G,
    build: () => T.coilMeter('analogueAmmeter'),
    summary: 'A moving-coil ammeter with a needle and two ranges, 0–1 A and 0–5 A. Connect it in series.',
    resolution: '0.02 A on the 1 A range, 0.1 A on the 5 A range',
    howTo: ['Check the needle rests on zero before you connect it.', 'Start on the 5 A range. If the needle hardly moves, switch to 1 A.', 'Read the row of numbers that matches the range, with the needle covering its reflection in the mirror.'],
    tips: ['If the needle tries to go backwards, swap the leads over.', 'The uncertainty is about half a small division.'],
  },
  {
    id: 'analogueVoltmeter', name: 'Analogue voltmeter', category: 'Electricity', levels: G,
    build: () => T.coilMeter('analogueVoltmeter'),
    summary: 'A moving-coil voltmeter with a needle and two ranges, 0–5 V and 0–15 V. Connect it across the component.',
    resolution: '0.1 V on the 5 V range, 0.3 V on the 15 V range',
    howTo: ['Check the needle rests on zero before you connect it.', 'Start on the 15 V range, then switch to 5 V if the reading is small enough.', 'Read the row of numbers that matches the range, with the needle covering its reflection in the mirror.'],
    tips: ['It takes a small current to move the needle, so it can lower the pd across a very large resistance. A digital meter hardly does.'],
  },
  {
    id: 'galvanometer', name: 'Galvanometer (centre zero)', category: 'Electricity', levels: ['A-level'],
    build: () => T.coilMeter('galvanometer'),
    summary: 'A sensitive moving-coil meter with zero in the middle, so it shows the size and the direction of a small current.',
    resolution: '0.2 mA',
    howTo: ['Connect it in series with a large resistor to protect it.', 'The needle swings right when current flows in at the red terminal, and left when it flows the other way.'],
    tips: ['Use it to find a null point: the place where no current flows.'],
  },
  {
    id: 'filamentLamp', name: 'Filament lamp', category: 'Electricity', levels: G,
    build: E.filamentLamp,
    summary: 'A lamp whose metal filament gets hot. Its resistance increases as the temperature rises, so its I–V graph curves.',
    howTo: ['Use it to investigate I–V characteristics, reversing the supply to take negative readings.'],
    tips: ['The bulb gets hot — do not touch it while it is lit.'],
  },
  {
    id: 'rheostat', name: 'Variable resistor (rheostat)', category: 'Electricity', levels: G,
    build: E.rheostat,
    summary: 'A coil of resistance wire with a sliding contact. Moving the slider changes the resistance in the circuit, and so changes the current.',
    howTo: ['Connect it in series to control the current.', 'Connected using all three terminals it acts as a potential divider, giving a voltage from zero upwards (A-level).'],
  },

  {
    id: 'signalGenerator', name: 'Signal generator', category: 'Electricity', levels: ['A-level', 'GCSE'],
    build: P.signalGenerator,
    summary: 'Produces an alternating signal of chosen frequency, used to drive a vibration generator, loudspeaker or stretched string.',
    resolution: '0.1 Hz',
    howTo: ['Start with the amplitude low.', 'Adjust the frequency slowly to find resonance (e.g. standing waves on a string).'],
  },
  {
    id: 'oscilloscope', name: 'Oscilloscope', category: 'Electricity', levels: ['A-level'],
    build: P.oscilloscope,
    summary: 'Displays how a voltage changes with time. Used to measure the period, frequency and amplitude of signals.',
    howTo: ['Use the time-base setting (s/div) and count squares to find the period T, then f = 1/T.', 'Use the Y-gain (V/div) to find the peak voltage.', 'Measure across several cycles to reduce uncertainty.'],
  },

  // ------------------------------------------------------------ waves & light
  {
    id: 'rayBox', name: 'Ray box', category: 'Waves & light', levels: G,
    build: W.rayBox,
    summary: 'A lamp in a box with a slit that produces a narrow ray of light for reflection and refraction experiments.',
    howTo: ['Use it in a dim room so the ray is easy to see.', 'Mark the ray with two crosses far apart, then join them with a ruler.'],
    tips: ['The ray box gets hot — handle it by the base and let it cool.'],
  },
  {
    id: 'glassBlock', name: 'Glass block', category: 'Waves & light', levels: G,
    build: W.glassBlock,
    summary: 'A rectangular block of glass (or Perspex) used to investigate refraction: light slows down and changes direction as it enters.',
    howTo: ['Draw around the block on paper so you can put it back in the same place.', 'Shine a ray in at an angle, mark the ray going in and coming out, then join them through the outline.', 'Refractive index n = sin i ÷ sin r.'],
  },

  // ---------------------------------------------------------------- thermal
  {
    id: 'beaker', name: 'Beaker (250 ml)', category: 'Thermal & gases', levels: G,
    build: H.beaker,
    summary: 'A glass container of water. It can be filled with hot water, cold water or crushed ice, heated with an immersion heater, and wrapped in insulation.',
    howTo: ['Measure volumes with a measuring cylinder — the marks on a beaker are only approximate.'],
    tips: ['Hot glass looks the same as cold glass.'],
  },
  {
    id: 'aluminiumBlock', name: 'Aluminium block (1 kg)', category: 'Thermal & gases', levels: G,
    build: H.aluminiumBlock,
    summary: 'A metal block with two holes: one for an immersion heater and one for a thermometer. Used to find specific heat capacity.',
    howTo: ['Wrap it in insulation to reduce energy lost to the surroundings.', 'Put a little water or oil in the thermometer hole for good thermal contact.'],
  },
  {
    id: 'immersionHeater', name: 'Immersion heater', category: 'Thermal & gases', levels: G,
    build: H.immersionHeater,
    summary: 'An electric heater sealed in a metal tube. Energy supplied E = V I t (or P t).',
    howTo: ['Only switch it on when it is inside a block or liquid.', 'Measure the current and potential difference with an ammeter and voltmeter, and time with a stopwatch.'],
    tips: ['It stays hot for a long time after switching off.'],
  },

  // ------------------------------------------------------------------- safety
  {
    id: 'goggles', name: 'Safety specs', category: 'Safety', levels: G,
    build: K.specs,
    summary: 'Eye protection. Wear them whenever things could break, snap, splash or fly — such as springs and wires under tension.',
    howTo: ['Put them on before starting and keep them on until everything is put away.'],
  },
  {
    id: 'gClamp', name: 'G-clamp', category: 'Safety', levels: G,
    build: K.gClamp,
    summary: 'Grips the base of a clamp stand to the edge of the bench, so it can’t topple when something heavy hangs from it.',
    howTo: ['Put the stand at the edge of the bench.', 'Hook the top jaw over the base of the stand and the bottom jaw under the bench.', 'Tighten the screw until nothing moves.'],
    tips: ['If you have no G-clamp, hang the load over the base and put a heavy mass on it.'],
  },
  // ------------------------------------------------------------ new apparatus
  {
    id: 'cellHolder', name: 'Cell in holder', category: 'Electricity', levels: G,
    build: E.cellHolder,
    summary: 'A cell provides an emf. Real cells have internal resistance, so their terminal pd falls as more current is drawn (V = ε − Ir).',
    howTo: ['Connect + to the side of the circuit you want at the higher potential.', 'Never connect a lead straight across the cell — that is a short circuit.'],
  },
  {
    id: 'fixedResistor', name: 'Fixed resistor', category: 'Electricity', levels: G,
    build: E.fixedResistor,
    summary: 'A resistor whose resistance stays the same at constant temperature — an ohmic conductor. Choose its value in the controls.',
    howTo: ['Connect it using the two 4 mm terminals on its board.', 'Use one as a protective resistor to limit the current in a circuit.'],
  },
  {
    id: 'diode', name: 'Diode', category: 'Electricity', levels: G,
    build: E.diode,
    summary: 'Lets current flow easily in one direction only. In forward bias it conducts once the pd is above about 0.6 V; in reverse bias the current is almost zero.',
    howTo: ['The left (red) terminal is the anode: current flows from left to right.', 'Always use a protective resistor in series with a diode.'],
  },
  {
    id: 'thermistor', name: 'Thermistor (NTC)', category: 'Electricity', levels: G,
    build: E.thermistor,
    summary: 'A resistor whose resistance falls as its temperature rises.',
    howTo: ['Set the temperature around it in the controls (as if it were in a water bath).'],
  },
  {
    id: 'ldr', name: 'Light-dependent resistor', category: 'Electricity', levels: G,
    build: E.ldr,
    summary: 'A resistor whose resistance falls as the light on it gets brighter.',
    howTo: ['Change the light level in the controls.'],
  },
  {
    id: 'capacitor', name: 'Capacitor', category: 'Electricity', levels: ['A-level'],
    build: E.capacitor,
    summary: 'Stores charge. Charging or discharging through a resistor R, the pd changes exponentially with time constant τ = RC.',
    howTo: ['Use a two-way switch so you can charge it from a supply, then discharge it through a resistor.', 'Connect a voltmeter across it.', 'Electrolytic capacitors must be connected the right way round: + (left) to the higher potential.'],
    tips: ['Discharge it before handling.'],
  },
  {
    id: 'switchSPST', name: 'Switch', category: 'Electricity', levels: G,
    build: E.switchSPST,
    summary: 'Opens or closes a circuit. Keeping it open between readings stops components heating up.',
    howTo: ['Open and close it from the controls.'],
  },
  {
    id: 'switchSPDT', name: 'Two-way switch', category: 'Electricity', levels: ['A-level', 'GCSE'],
    build: E.switchSPDT,
    summary: 'Connects the common terminal (back) to either A (left) or B (right). Used to charge then discharge a capacitor.',
    howTo: ['Wire the common terminal to the component you want to switch between two circuits.'],
  },
  {
    id: 'resistanceWire', name: 'Resistance wire on a metre rule', category: 'Electricity', levels: G,
    build: E.resistanceWire,
    summary: 'A thin constantan wire stretched along a metre rule. The crocodile clip lets you choose the length of wire in the circuit.',
    howTo: ['Connect one lead to the fixed end and one to the crocodile clip.', 'Measure the length between the zero end and the clip on the rule.', 'To find the resistivity (A-level), measure the diameter with a micrometer in several places.'],
    tips: ['Keep the current small so the wire does not heat up and change its resistance.'],
  },
  {
    id: 'vibrationGenerator', name: 'Vibration generator', category: 'Waves & light', levels: G,
    build: W.vibrationGenerator,
    summary: 'A loudspeaker-like driver that moves a peg up and down at the frequency of the signal generator connected to it.',
    howTo: ['Connect it to the output of a signal generator.', 'Tie a string from its peg over a bench pulley, with masses hanging on the end to set the tension.'],
  },
  {
    id: 'benchPulley', name: 'Bench pulley', category: 'Forces & motion', levels: G,
    build: K.benchPulley,
    summary: 'A pulley that clamps to the edge of the bench, so a string can pass over it and hold hanging masses.',
    howTo: ['It always snaps onto the nearest edge of the bench.', 'Hang a mass hanger from the string to set the tension (T = mg).'],
  },
  {
    id: 'laser', name: 'Laser', category: 'Waves & light', levels: G,
    build: W.laser,
    summary: 'A source of monochromatic, coherent light — ideal for interference and diffraction.',
    howTo: ['Point it along the bench, at the slits or grating and then the screen.', 'Make sure everything in the path is at the same height.'],
    tips: ['Never look into the beam or point it at anyone. Remove reflective items (watches, rings) from the beam path.'],
  },
  {
    id: 'doubleSlit', name: 'Double slit', category: 'Waves & light', levels: ['A-level'],
    build: W.doubleSlit,
    summary: 'Two narrow, close slits. Light from each slit overlaps and interferes, making equally spaced bright fringes: w = λD / s.',
    howTo: ['Put it in the laser beam with the slits facing the laser.', 'Measure across several fringes and divide, to reduce uncertainty in the fringe spacing w.'],
  },
  {
    id: 'diffractionGrating', name: 'Diffraction grating', category: 'Waves & light', levels: ['A-level'],
    build: W.diffractionGrating,
    summary: 'Hundreds of slits per millimetre. Bright orders appear at angles given by d sin θ = nλ.',
    howTo: ['Put it in the beam, perpendicular to it.', 'Measure the distance between orders on the screen and from the grating to the screen, to find θ.'],
  },
  {
    id: 'screen', name: 'Screen with scale', category: 'Waves & light', levels: G,
    build: W.screen,
    summary: 'A white screen with a millimetre scale along the bottom, to measure interference fringes and diffraction orders.',
    howTo: ['Place it far from the slits (D of 1 m or more) so the pattern is spread out.', 'Turn it to face the laser.'],
  },
  {
    id: 'rippleTank', name: 'Ripple tank', category: 'Waves & light', levels: ['GCSE'],
    build: W.rippleTank,
    summary: 'A shallow tray of water with a vibrating bar that makes plane waves. A lamp above projects the wave crests onto paper below.',
    howTo: ['Measure across 10 wavelengths on the paper and divide by 10.', 'Wave speed v = f λ.'],
  },
  {
    id: 'pendulum', name: 'Simple pendulum', category: 'Forces & motion', levels: G,
    build: K.pendulum,
    summary: 'A small bob on a light string. For small swings its period is T = 2π √(L / g).',
    howTo: ['Hang it from a clamp between two cork pads.', 'Measure L from the point of suspension to the centre of the bob.', 'Time 10 oscillations and divide by 10. Use small angles (under 10°).'],
  },
  {
    id: 'electromagnet', name: 'Electromagnet and steel ball', category: 'Forces & motion', levels: ['A-level'],
    build: K.electromagnet,
    summary: 'Holds a steel ball while current flows. Switching it off releases the ball and starts the timer at the same moment.',
    howTo: ['Hang it from a clamp above the trapdoor.', 'Connect it to the MAGNET terminals of the timer.'],
    tips: ['There is a short delay before the ball falls (residual magnetism) — a systematic error.'],
  },
  {
    id: 'trapdoor', name: 'Trapdoor switch', category: 'Forces & motion', levels: ['A-level'],
    build: K.trapdoor,
    summary: 'A hinged flap that is part of a circuit. When the ball hits it, the circuit breaks and the timer stops.',
    howTo: ['Place it directly under the ball.', 'Connect it to the STOP terminals of the timer.', 'Measure the height h from the bottom of the ball to the top of the flap.'],
  },
  {
    id: 'digitalTimer', name: 'Digital timer', category: 'Measuring instruments', levels: ['A-level'],
    build: P.digitalTimer,
    summary: 'Powers the electromagnet, starts timing when the magnet is switched off and stops when the STOP circuit breaks.',
    resolution: '0.001 s',
    howTo: ['Wire the electromagnet to MAGNET and the trapdoor to STOP.', 'Close the trapdoor before releasing the ball.'],
  },
  {
    id: 'youngModulusRig', name: 'Young modulus wire', category: 'Forces & motion', levels: ['A-level'],
    build: K.youngModulusRig,
    summary: 'A 2.0 m steel wire clamped at one end and passing over a pulley at the bench edge. A marker on the wire moves along a scale as it stretches.',
    howTo: ['Hang a mass hanger from the end of the wire.', 'Add masses one at a time and read the marker each time.', 'Measure the diameter with a micrometer and the original length with a metre rule.'],
    tips: ['Wear safety goggles: a wire under tension can snap.'],
  },
  {
    id: 'boylesApparatus', name: "Boyle's law apparatus", category: 'Thermal & gases', levels: ['A-level'],
    build: H.boylesApparatus,
    summary: 'Air trapped above a column of oil. A pump pushes the oil up, compressing the air; the gauge shows the pressure.',
    howTo: ['Pump to a new pressure, then wait for the temperature to return to normal before reading the volume.', 'Plot p against 1/V.'],
  },
  {
    id: 'charlesApparatus', name: "Charles's law apparatus", category: 'Thermal & gases', levels: ['A-level'],
    build: H.charlesApparatus,
    summary: 'A capillary tube with air trapped by a bead of liquid, in a water bath. As the air warms it expands, pushing the bead up.',
    howTo: ['Change the water temperature, stir and wait, then read the length of the air column and the temperature.', 'Plot length against temperature and extrapolate to absolute zero.'],
  },
  {
    id: 'magnetYoke', name: 'Magnets on a steel yoke', category: 'Fields & nuclear', levels: ['A-level'],
    build: F.magnetYoke,
    summary: 'Pairs of magnets on a U-shaped yoke give a uniform field across the gap. Placed on a balance it measures the force on a current-carrying wire.',
    howTo: ['Put it on the top-pan balance and press TARE.', 'Change the number of magnet pairs to change the length of wire in the field.'],
  },
  {
    id: 'wireHolder', name: 'Stiff wire on a stand', category: 'Fields & nuclear', levels: ['A-level'],
    build: F.wireHolder,
    summary: 'A rigid copper wire held horizontally, so it can pass through the gap between the magnets without touching them.',
    howTo: ['Position it so the wire runs through the middle of the magnet gap, at right angles to the field.', 'Connect it in series with an ammeter and a variable supply.'],
  },
  {
    id: 'fieldCoil', name: 'Large coil (field coil)', category: 'Fields & nuclear', levels: ['A-level'],
    build: F.fieldCoil,
    summary: 'A large coil that produces an alternating magnetic field along its axis when connected to a signal generator.',
    howTo: ['Connect it to the signal generator output.', 'Put the search coil at its centre.'],
  },
  {
    id: 'searchCoil', name: 'Search coil', category: 'Fields & nuclear', levels: ['A-level'],
    build: F.searchCoil,
    summary: 'A small coil of many turns. An alternating field through it induces an emf, ε = NAωB cos θ, which you see on an oscilloscope.',
    howTo: ['Place it at the centre of the large coil.', 'Rotate it in steps and read the angle on its protractor.', 'Connect it to the oscilloscope input and measure the peak voltage.'],
  },
  {
    id: 'gmTube', name: 'Geiger–Müller tube', category: 'Fields & nuclear', levels: G,
    build: F.gmTube,
    summary: 'Detects ionising radiation. Each particle or photon that ionises the gas inside produces a pulse.',
    howTo: ['Connect it to a counter.', 'Measure background count first, with no source nearby.'],
  },
  {
    id: 'counter', name: 'Counter (scaler)', category: 'Fields & nuclear', levels: G,
    build: P.counter,
    summary: 'Counts pulses from the GM tube over a time you choose. Count rate = counts ÷ time.',
    howTo: ['Count for a long time (e.g. 60 s or more) when the rate is low — radioactive decay is random.'],
  },
  {
    id: 'gammaSource', name: 'Sealed gamma source (Co-60)', category: 'Fields & nuclear', levels: ['A-level'],
    build: F.gammaSource,
    summary: 'A sealed radioactive source emitting gamma rays. The intensity falls with the inverse square of distance.',
    howTo: ['Handle only with tongs, holding it at arm\'s length and pointing it away from people.', 'Return it to its lead pot as soon as you have finished.'],
    tips: ['Never point it at anyone. Minimise time near it and maximise distance.'],
  },
  {
    id: 'leadPot', name: 'Lead storage pot', category: 'Fields & nuclear', levels: G,
    build: F.leadPot,
    summary: 'Radioactive sources are kept in lead-lined pots when not in use.',
    howTo: ['Take the source out only when you need it, using tongs.'],
  },
  {
    id: 'fiducialMarker', name: 'Fiducial marker', category: 'Forces & motion', levels: G,
    build: K.fiducialMarker,
    summary: 'A pointer placed at the centre of a swing. Start and stop timing as the object passes it, where it moves fastest.',
    howTo: ['Place it directly below the pendulum bob or mass when at rest.'],
  },
  {
    id: 'dataLogger', name: 'Data logger', category: 'Measuring instruments', levels: G,
    build: P.dataLogger,
    summary: 'Times how long the card blocks each light gate, and calculates speeds and acceleration.',
    resolution: '0.001 s',
    howTo: ['Connect light gates to inputs A and B.', 'Enter the length of the card in its controls.', 'Gate A must be the first gate the trolley passes.'],
  },
  {
    id: 'measuringCylinder', name: 'Measuring cylinder (100 ml)', category: 'Measuring instruments', levels: G,
    build: H.measuringCylinder,
    summary: 'Measures the volume of a liquid. Lowering an object into the water raises the level by the object\'s volume.',
    resolution: '1 ml',
    howTo: ['Read the bottom of the meniscus at eye level.', 'Stand it on a flat surface.'],
  },
  {
    id: 'eurekaCan', name: 'Eureka can', category: 'Measuring instruments', levels: ['GCSE'],
    build: H.eurekaCan,
    summary: 'A displacement can. Fill it until water drips from the spout, then lower an object in: the water it displaces flows out of the spout into a measuring cylinder.',
    howTo: ['Fill it past the spout and let it drip until it stops.', 'Put an empty measuring cylinder under the spout before lowering the object in.'],
  },
  {
    id: 'stone', name: 'Irregular object (stone)', category: 'Measuring instruments', levels: ['GCSE'],
    build: K.stone,
    summary: 'An object with an irregular shape. Find its volume by displacement and its mass with a balance.',
    howTo: ['Weigh it on a top-pan balance.', 'Lower it gently into a eureka can or measuring cylinder.'],
  },
  {
    id: 'metalCube', name: 'Metal cube', category: 'Measuring instruments', levels: ['GCSE'],
    build: K.metalCube,
    summary: 'A regular solid. Measure its sides with a ruler to find its volume, and weigh it to find its mass.',
    howTo: ['Measure each side in cm with a 30 cm ruler. Volume = length × width × height.'],
  },
  {
    id: 'tracingSheet', name: 'Ray tracing on paper', category: 'Waves & light', levels: ['GCSE'], hidden: true,
    build: W.tracingSheet,
    summary: 'Paper with the outline of the glass block and the rays marked on it in pencil, with the normal drawn at the point where the ray entered.',
    howTo: ['Put the protractor on it — it snaps to the point where the ray entered the block.', 'Measure the angle of incidence (outside) and refraction (inside) from the normal.'],
  },
  {
    id: 'leslieCube', name: 'Leslie cube', category: 'Thermal & gases', levels: ['GCSE'],
    build: H.leslieCube,
    summary: 'A metal cube filled with hot water. Its four sides are matt black, shiny black, matt white and shiny silver, so you can compare the infrared each one emits.',
    howTo: ['Fill it with hot water from the controls.', 'Point an infrared detector at each face in turn, from the same distance.'],
    tips: ['It is full of very hot water — do not touch it.'],
  },
  {
    id: 'irDetector', name: 'Infrared detector', category: 'Thermal & gases', levels: ['GCSE'],
    build: H.irDetector,
    summary: 'A thermopile that measures infrared radiation, with a meter that reads in millivolts.',
    howTo: ['Point the open cone at the surface, from a fixed distance (use a ruler).', 'Keep the distance the same for a fair test.'],
  },
  {
    id: 'viscosityTube', name: 'Viscosity tube (glycerol)', category: 'Forces & motion', levels: ['A-level'],
    build: H.viscosityTube,
    summary: 'A tall tube of glycerol with a scale and two rubber bands. A ball bearing dropped in quickly reaches terminal velocity, which depends on the viscosity (Stokes\' law).',
    howTo: ['Set the upper band low enough that the ball has reached terminal velocity before it passes.', 'Time the ball between the bands with a stopwatch; measure the distance between them on the scale.', 'Measure the ball\'s diameter with a micrometer.'],
  },
  {
    id: 'loudspeaker', name: 'Loudspeaker', category: 'Waves & light', levels: G,
    build: W.loudspeaker,
    summary: 'Turns an alternating signal from a signal generator into a sound wave of the same frequency.',
    howTo: ['Connect it to a signal generator.', 'Point it at the microphone.'],
  },
  {
    id: 'microphone', name: 'Microphone', category: 'Waves & light', levels: G,
    build: W.microphone,
    summary: 'Turns sound into an electrical signal that you can display on an oscilloscope.',
    howTo: ['Connect it to an oscilloscope input (channel 2 if you are comparing it with the signal generator).'],
  },
  {
    id: 'collisionTable', name: 'Collision table with video camera', category: 'Forces & motion', levels: ['A-level'],
    build: K.collisionTable,
    summary: 'A ball bearing rolls down a short ramp and hits a second ball. An overhead camera records the motion; the video frames are analysed to find velocities and check momentum is conserved.',
    howTo: ['Set how far off-centre the collision is.', 'Record a video, then use the frame positions (every 0.04 s) to work out each ball\'s velocity before and after.'],
  },
  {
    id: 'led', name: 'LED', category: 'Electricity', levels: G,
    build: E.led,
    summary: 'A light-emitting diode. It only lights once the pd across it reaches a threshold that depends on the photon energy: eV ≈ hc/λ.',
    howTo: ['Connect it in series with a protective resistor, anode (left) to the positive side.', 'Increase the pd slowly until it just lights.'],
  },
  {
    id: 'absorber', name: 'Absorber holder', category: 'Fields & nuclear', levels: G,
    build: F.absorber,
    summary: 'Holds sheets of lead, aluminium or paper between a radioactive source and a GM tube.',
    howTo: ['Place it in line between the source and the GM tube.', 'Choose the material and thickness in its controls.'],
  },
  {
    id: 'pressureLaw', name: 'Pressure law apparatus', category: 'Thermal & gases', levels: ['A-level'],
    build: H.pressureLaw,
    summary: 'A flask of air in a water bath, connected to a pressure gauge. Heating the air at constant volume increases its pressure.',
    howTo: ['Change the water temperature, stir and wait before reading the gauge and thermometer.', 'Plot pressure against temperature and extrapolate to zero pressure.'],
  },
  {
    id: 'metalRod', name: 'Metal rod (1.0 m)', category: 'Waves & light', levels: ['GCSE'],
    build: K.metalRod,
    summary: 'A steel rod clamped at its centre. Struck on the end, it rings at a frequency whose wavelength is twice the rod\'s length.',
    howTo: ['Clamp it at its centre.', 'Strike one end with the hammer and record the sound with a microphone and oscilloscope.'],
  },
  {
    id: 'hammer', name: 'Hammer', category: 'Waves & light', levels: ['GCSE'],
    build: K.hammer,
    summary: 'A small rubber-headed hammer for striking a metal rod.',
    howTo: ['Click the rod and strike it (the hammer must be on the bench).'],
  },
  {
    id: 'planeMirror', name: 'Plane mirror', category: 'Waves & light', levels: ['GCSE'],
    build: W.planeMirror,
    summary: 'A flat mirror in a holder. The angle of reflection equals the angle of incidence.',
    howTo: ['Shine a ray at it, mark the rays and lift it off, then measure both angles from the normal.'],
  },
  {
    id: 'unknownMass', name: 'Unknown mass (X)', category: 'Forces & motion', levels: ['A-level'],
    build: K.unknownMass,
    summary: 'A mass with a hook and no label — find its mass from how it oscillates on a spring.',
    howTo: ['Hang it on a spring and time its oscillations.'],
  },
  {
    id: 'ohmmeter', name: 'Ohmmeter', category: 'Electricity', levels: G,
    build: () => P.meter('Ω', 'OHMMETER', 'auto range'),
    summary: 'Measures the resistance of a component directly, using its own small battery.',
    resolution: '3 significant figures',
    howTo: ['Disconnect the component from any other circuit first.', 'Connect one lead to each end of the component.'],
    tips: ['Never connect an ohmmeter to a component that is part of a live circuit.'],
  },
  {
    id: 'protactinium', name: 'Protactinium generator', category: 'Fields & nuclear', levels: ['A-level'],
    build: F.protactinium,
    summary: 'A sealed bottle. Shaking it moves protactinium-234 into the top layer, where it decays with a half-life of just over a minute.',
    howTo: ['Put it right in front of the GM tube window.', 'Shake it, let the layers separate, then start counting.'],
    tips: ['Never open the bottle. Stand it in a tray in case of leaks.'],
  },
  {
    id: 'barMagnet', name: 'Bar magnet', category: 'Fields & nuclear', levels: G,
    build: F.barMagnet,
    summary: 'A permanent magnet with a north pole at one end and a south pole at the other. Its field is strongest at the poles.',
    howTo: ['Lay it on the bench with plenty of space around it.', 'Put a plotting compass near one pole and mark where the needle points.', 'Slide a second magnet towards it: opposite poles attract, and like poles repel.', 'Turn on Invisible to see how the two fields combine.'],
    tips: ['Field lines go from north to south, and never cross.', 'Where the lines are closest together, the field is strongest.', 'Keep magnets away from phones and bank cards.'],
  },
  {
    id: 'plottingCompass', name: 'Plotting compass', category: 'Fields & nuclear', levels: G,
    build: F.plottingCompass,
    summary: 'A small compass used to draw a magnetic field. The red end of its needle points along the field, away from a north pole.',
    howTo: ['Put it next to the north pole of a magnet and mark both ends of the needle.', 'Move it so the tail of the needle is on the dot you just made, and mark the new tip.', 'Carry on until you reach the south pole, then start again from another place.'],
    tips: ['Far from any magnet it points north, because the Earth has a magnetic field too.', 'Tap a real compass gently before you read it, in case the needle is sticking.'],
  },
  {
    id: 'ironFilings', name: 'Iron filings', category: 'Fields & nuclear', levels: G,
    build: F.ironFilings,
    summary: 'A pot of iron filings and a clear sheet on legs. Sprinkled over a magnet, each filing becomes a tiny magnet itself and turns to lie along the field.',
    howTo: ['Slide one or two bar magnets under the sheet.', 'Sprinkle the filings thinly.', 'Tap the sheet gently, two or three times, until the pattern is clear.'],
    tips: ['Tapping matters: it frees the filings from friction, so they can turn.', 'Filings show the shape of the field but not its direction. Use a plotting compass for that.', 'Keep the sheet between the filings and the magnet, or you’ll never get them off. Wear eye protection.'],
  },
];

export const byId = Object.fromEntries(APPARATUS.map((a) => [a.id, a]));

/** Build a piece of apparatus, tagged so it can be clicked and highlighted. */
export function createApparatus(id, opts = {}) {
  const def = byId[id];
  if (!def) throw new Error(`Unknown apparatus: ${id}`);
  const obj = fuse(def.build(opts));
  obj.userData.apparatusId = id;
  obj.name = id;
  return obj;
}
