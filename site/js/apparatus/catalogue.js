// The apparatus catalogue: what each item is, how to use it, and how to build it.
// To add a new piece of apparatus: write a model in models.js, then add an entry here.
import * as M from './models.js';
import * as M2 from './models2.js';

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
    build: (o) => M.clampStand({ rodHeight: 0.8, ...o }),
    summary: 'Holds apparatus steady at a chosen height: the heavy base and rod support a boss, which grips a clamp.',
    howTo: ['Tighten the boss onto the rod, then the clamp into the boss.', 'Make sure whatever hangs from it sits over the base so it cannot tip over.', 'Use a G-clamp or heavy mass on the base when hanging loads.'],
    tips: ['Cork lining in the jaws stops glass and rules from slipping or cracking.'],
  },
  {
    id: 'spring', name: 'Spring', category: 'Forces & motion', levels: G,
    build: (o) => M.spring({ pointer: true, ...o }),
    summary: 'A steel helical spring. Its extension depends on the force stretching it (Hooke\'s law: F = k e, up to the limit of proportionality).',
    howTo: ['Hang it from a clamp so it hangs freely without touching anything.', 'Attach a pointer to the bottom so you can read its position against a rule.'],
    tips: ['If loaded past its elastic limit it will not return to its original length.'],
  },
  {
    id: 'massHanger', name: 'Mass hanger', category: 'Forces & motion', levels: G,
    build: (o) => M.massHanger({ masses: 0, ...o }),
    summary: 'A 100 g hanger that slotted masses sit on. Weight W = mg, so with g = 9.8 N/kg each 100 g adds 0.98 N.',
    howTo: ['Hang it by its hook.', 'Add slotted masses one at a time, with the slots turned to different sides so they cannot fall off.'],
  },
  {
    id: 'slottedMasses', name: 'Slotted masses (set of 9 × 100 g)', category: 'Forces & motion', levels: G,
    build: () => M.slottedMasses({ count: 9 }),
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
    id: 'beaker', name: 'Beaker (250 ml)', category: 'Thermal & gases', levels: G,
    build: M.beaker,
    summary: 'A glass container for holding and heating liquids.',
    howTo: ['Measure volumes with a measuring cylinder — the marks on a beaker are only approximate.'],
    tips: ['Hot glass looks the same as cold glass.'],
  },
  {
    id: 'aluminiumBlock', name: 'Aluminium block (1 kg)', category: 'Thermal & gases', levels: G,
    build: M.aluminiumBlock,
    summary: 'A metal block with two holes: one for an immersion heater and one for a thermometer. Used to find specific heat capacity.',
    howTo: ['Wrap it in insulation to reduce energy lost to the surroundings.', 'Put a little water or oil in the thermometer hole for good thermal contact.'],
  },
  {
    id: 'immersionHeater', name: 'Immersion heater', category: 'Thermal & gases', levels: G,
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
  // ------------------------------------------------------------ new apparatus
  {
    id: 'cellHolder', name: 'Cell in holder', category: 'Electricity', levels: G,
    build: M2.cellHolder,
    summary: 'A cell provides an emf. Real cells have internal resistance, so their terminal pd falls as more current is drawn (V = ε − Ir).',
    howTo: ['Connect + to the side of the circuit you want at the higher potential.', 'Never connect a lead straight across the cell — that is a short circuit.'],
  },
  {
    id: 'fixedResistor', name: 'Fixed resistor', category: 'Electricity', levels: G,
    build: M2.fixedResistor,
    summary: 'A resistor whose resistance stays the same at constant temperature — an ohmic conductor. Choose its value in the controls.',
    howTo: ['Connect it using the two 4 mm terminals on its board.', 'Use one as a protective resistor to limit the current in a circuit.'],
  },
  {
    id: 'diode', name: 'Diode', category: 'Electricity', levels: G,
    build: M2.diode,
    summary: 'Lets current flow easily in one direction only. In forward bias it conducts once the pd is above about 0.6 V; in reverse bias the current is almost zero.',
    howTo: ['The left (red) terminal is the anode: current flows from left to right.', 'Always use a protective resistor in series with a diode.'],
  },
  {
    id: 'thermistor', name: 'Thermistor (NTC)', category: 'Electricity', levels: G,
    build: M2.thermistor,
    summary: 'A resistor whose resistance falls as its temperature rises.',
    howTo: ['Set the temperature around it in the controls (as if it were in a water bath).'],
  },
  {
    id: 'ldr', name: 'Light-dependent resistor', category: 'Electricity', levels: G,
    build: M2.ldr,
    summary: 'A resistor whose resistance falls as the light on it gets brighter.',
    howTo: ['Change the light level in the controls.'],
  },
  {
    id: 'capacitor', name: 'Capacitor', category: 'Electricity', levels: ['A-level'],
    build: M2.capacitor,
    summary: 'Stores charge. Charging or discharging through a resistor R, the pd changes exponentially with time constant τ = RC.',
    howTo: ['Use a two-way switch so you can charge it from a supply, then discharge it through a resistor.', 'Connect a voltmeter across it.', 'Electrolytic capacitors must be connected the right way round: + (left) to the higher potential.'],
    tips: ['Discharge it before handling.'],
  },
  {
    id: 'switchSPST', name: 'Switch', category: 'Electricity', levels: G,
    build: M2.switchSPST,
    summary: 'Opens or closes a circuit. Keeping it open between readings stops components heating up.',
    howTo: ['Open and close it from the controls.'],
  },
  {
    id: 'switchSPDT', name: 'Two-way switch', category: 'Electricity', levels: ['A-level', 'GCSE'],
    build: M2.switchSPDT,
    summary: 'Connects the common terminal (back) to either A (left) or B (right). Used to charge then discharge a capacitor.',
    howTo: ['Wire the common terminal to the component you want to switch between two circuits.'],
  },
  {
    id: 'resistanceWire', name: 'Resistance wire on a metre rule', category: 'Electricity', levels: G,
    build: M2.resistanceWire,
    summary: 'A thin constantan wire stretched along a metre rule. The crocodile clip lets you choose the length of wire in the circuit.',
    howTo: ['Connect one lead to the fixed end and one to the crocodile clip.', 'Measure the length between the zero end and the clip on the rule.', 'Measure the diameter with a micrometer in several places.'],
    tips: ['Keep the current small so the wire does not heat up and change its resistance.'],
  },
  {
    id: 'vibrationGenerator', name: 'Vibration generator', category: 'Waves & light', levels: G,
    build: M2.vibrationGenerator,
    summary: 'A loudspeaker-like driver that moves a peg up and down at the frequency of the signal generator connected to it.',
    howTo: ['Connect it to the output of a signal generator.', 'Tie a string from its peg over a bench pulley, with masses hanging on the end to set the tension.'],
  },
  {
    id: 'benchPulley', name: 'Bench pulley', category: 'Forces & motion', levels: G,
    build: M2.benchPulley,
    summary: 'A pulley that clamps to the edge of the bench, so a string can pass over it and hold hanging masses.',
    howTo: ['It always snaps onto the nearest edge of the bench.', 'Hang a mass hanger from the string to set the tension (T = mg).'],
  },
  {
    id: 'laser', name: 'Laser', category: 'Waves & light', levels: G,
    build: M2.laser,
    summary: 'A source of monochromatic, coherent light — ideal for interference and diffraction.',
    howTo: ['Point it along the bench, at the slits or grating and then the screen.', 'Make sure everything in the path is at the same height.'],
    tips: ['Never look into the beam or point it at anyone. Remove reflective items (watches, rings) from the beam path.'],
  },
  {
    id: 'doubleSlit', name: 'Double slit', category: 'Waves & light', levels: ['A-level'],
    build: M2.doubleSlit,
    summary: 'Two narrow, close slits. Light from each slit overlaps and interferes, making equally spaced bright fringes: w = λD / s.',
    howTo: ['Put it in the laser beam with the slits facing the laser.', 'Measure across several fringes and divide, to reduce uncertainty in the fringe spacing w.'],
  },
  {
    id: 'diffractionGrating', name: 'Diffraction grating', category: 'Waves & light', levels: ['A-level'],
    build: M2.diffractionGrating,
    summary: 'Hundreds of slits per millimetre. Bright orders appear at angles given by d sin θ = nλ.',
    howTo: ['Put it in the beam, perpendicular to it.', 'Measure the distance between orders on the screen and from the grating to the screen, to find θ.'],
  },
  {
    id: 'screen', name: 'Screen with scale', category: 'Waves & light', levels: G,
    build: M2.screen,
    summary: 'A white screen with a millimetre scale along the bottom, to measure interference fringes and diffraction orders.',
    howTo: ['Place it far from the slits (D of 1 m or more) so the pattern is spread out.', 'Turn it to face the laser.'],
  },
  {
    id: 'rippleTank', name: 'Ripple tank', category: 'Waves & light', levels: ['GCSE'],
    build: M2.rippleTank,
    summary: 'A shallow tray of water with a vibrating bar that makes plane waves. A lamp above projects the wave crests onto paper below.',
    howTo: ['Measure across 10 wavelengths on the paper and divide by 10.', 'Wave speed v = f λ.'],
  },
  {
    id: 'pendulum', name: 'Simple pendulum', category: 'Forces & motion', levels: G,
    build: M2.pendulum,
    summary: 'A small bob on a light string. For small swings its period is T = 2π √(L / g).',
    howTo: ['Hang it from a clamp between two cork pads.', 'Measure L from the point of suspension to the centre of the bob.', 'Time 10 oscillations and divide by 10. Use small angles (under 10°).'],
  },
  {
    id: 'electromagnet', name: 'Electromagnet and steel ball', category: 'Forces & motion', levels: ['A-level'],
    build: M2.electromagnet,
    summary: 'Holds a steel ball while current flows. Switching it off releases the ball and starts the timer at the same moment.',
    howTo: ['Hang it from a clamp above the trapdoor.', 'Connect it to the MAGNET terminals of the timer.'],
    tips: ['There is a short delay before the ball falls (residual magnetism) — a systematic error.'],
  },
  {
    id: 'trapdoor', name: 'Trapdoor switch', category: 'Forces & motion', levels: ['A-level'],
    build: M2.trapdoor,
    summary: 'A hinged flap that is part of a circuit. When the ball hits it, the circuit breaks and the timer stops.',
    howTo: ['Place it directly under the ball.', 'Connect it to the STOP terminals of the timer.', 'Measure the height h from the bottom of the ball to the top of the flap.'],
  },
  {
    id: 'digitalTimer', name: 'Digital timer', category: 'Measuring instruments', levels: ['A-level'],
    build: M2.digitalTimer,
    summary: 'Powers the electromagnet, starts timing when the magnet is switched off and stops when the STOP circuit breaks.',
    resolution: '0.001 s',
    howTo: ['Wire the electromagnet to MAGNET and the trapdoor to STOP.', 'Close the trapdoor before releasing the ball.'],
  },
  {
    id: 'youngModulusRig', name: 'Young modulus wire', category: 'Forces & motion', levels: ['A-level'],
    build: M2.youngModulusRig,
    summary: 'A 2.0 m steel wire clamped at one end and passing over a pulley at the bench edge. A marker on the wire moves along a scale as it stretches.',
    howTo: ['Hang a mass hanger from the end of the wire.', 'Add masses one at a time and read the marker each time.', 'Measure the diameter with a micrometer and the original length with a metre rule.'],
    tips: ['Wear safety goggles: a wire under tension can snap.'],
  },
  {
    id: 'boylesApparatus', name: "Boyle's law apparatus", category: 'Thermal & gases', levels: ['A-level'],
    build: M2.boylesApparatus,
    summary: 'Air trapped above a column of oil. A pump pushes the oil up, compressing the air; the gauge shows the pressure.',
    howTo: ['Pump to a new pressure, then wait for the temperature to return to normal before reading the volume.', 'Plot p against 1/V.'],
  },
  {
    id: 'charlesApparatus', name: "Charles's law apparatus", category: 'Thermal & gases', levels: ['A-level'],
    build: M2.charlesApparatus,
    summary: 'A capillary tube with air trapped by a bead of liquid, in a water bath. As the air warms it expands, pushing the bead up.',
    howTo: ['Change the water temperature, stir and wait, then read the length of the air column and the temperature.', 'Plot length against temperature and extrapolate to absolute zero.'],
  },
  {
    id: 'magnetYoke', name: 'Magnets on a steel yoke', category: 'Fields & nuclear', levels: ['A-level'],
    build: M2.magnetYoke,
    summary: 'Pairs of magnets on a U-shaped yoke give a uniform field across the gap. Placed on a balance it measures the force on a current-carrying wire.',
    howTo: ['Put it on the top-pan balance and press TARE.', 'Change the number of magnet pairs to change the length of wire in the field.'],
  },
  {
    id: 'wireHolder', name: 'Stiff wire on a stand', category: 'Fields & nuclear', levels: ['A-level'],
    build: M2.wireHolder,
    summary: 'A rigid copper wire held horizontally, so it can pass through the gap between the magnets without touching them.',
    howTo: ['Position it so the wire runs through the middle of the magnet gap, at right angles to the field.', 'Connect it in series with an ammeter and a variable supply.'],
  },
  {
    id: 'fieldCoil', name: 'Large coil (field coil)', category: 'Fields & nuclear', levels: ['A-level'],
    build: M2.fieldCoil,
    summary: 'A large coil that produces an alternating magnetic field along its axis when connected to a signal generator.',
    howTo: ['Connect it to the signal generator output.', 'Put the search coil at its centre.'],
  },
  {
    id: 'searchCoil', name: 'Search coil', category: 'Fields & nuclear', levels: ['A-level'],
    build: M2.searchCoil,
    summary: 'A small coil of many turns. An alternating field through it induces an emf, ε = NAωB cos θ, which you see on an oscilloscope.',
    howTo: ['Place it at the centre of the large coil.', 'Rotate it in steps and read the angle on its protractor.', 'Connect it to the oscilloscope input and measure the peak voltage.'],
  },
  {
    id: 'gmTube', name: 'Geiger–Müller tube', category: 'Fields & nuclear', levels: G,
    build: M2.gmTube,
    summary: 'Detects ionising radiation. Each particle or photon that ionises the gas inside produces a pulse.',
    howTo: ['Connect it to a counter.', 'Measure background count first, with no source nearby.'],
  },
  {
    id: 'counter', name: 'Counter (scaler)', category: 'Fields & nuclear', levels: G,
    build: M2.counter,
    summary: 'Counts pulses from the GM tube over a time you choose. Count rate = counts ÷ time.',
    howTo: ['Count for a long time (e.g. 60 s or more) when the rate is low — radioactive decay is random.'],
  },
  {
    id: 'gammaSource', name: 'Sealed gamma source (Co-60)', category: 'Fields & nuclear', levels: ['A-level'],
    build: M2.gammaSource,
    summary: 'A sealed radioactive source emitting gamma rays. The intensity falls with the inverse square of distance.',
    howTo: ['Handle only with tongs, holding it at arm\'s length and pointing it away from people.', 'Return it to its lead pot as soon as you have finished.'],
    tips: ['Never point it at anyone. Minimise time near it and maximise distance.'],
  },
  {
    id: 'leadPot', name: 'Lead storage pot', category: 'Fields & nuclear', levels: G,
    build: M2.leadPot,
    summary: 'Radioactive sources are kept in lead-lined pots when not in use.',
    howTo: ['Take the source out only when you need it, using tongs.'],
  },
  {
    id: 'fiducialMarker', name: 'Fiducial marker', category: 'Forces & motion', levels: G,
    build: M2.fiducialMarker,
    summary: 'A pointer placed at the centre of a swing. Start and stop timing as the object passes it, where it moves fastest.',
    howTo: ['Place it directly below the pendulum bob or mass when at rest.'],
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
