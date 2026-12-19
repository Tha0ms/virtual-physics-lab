// Risk assessments. Each hazard says what could go wrong, who or what it could harm, and how to control it.
//   l, s – how likely and how serious before any precautions (1 low to 3 high); l2 – how likely once controlled
//   r, c – words that show a student has the right idea when they write their own risk or control

export const HAZARDS = {
  snap: { name: 'A stretched spring, wire or string could snap', risk: 'It could whip back and injure someone’s eyes', control: 'Wear safety specs and don’t overload it', l: 2, s: 3, l2: 1, r: /eye|face|whip|cut|hit/, c: /spec|goggle|eye protection|glasses|overload|limit/, specs: true },
  falling: { name: 'Masses could fall', risk: 'They could land on someone’s feet', control: 'Keep feet clear and put a box or sand tray underneath', l: 2, s: 2, l2: 1, r: /foot|feet|toe|bruis|injur|floor/, c: /clear|away|tray|box|sand|cushion|foam|mat|under/ },
  topple: { name: 'The clamp stand could topple over', risk: 'It could hit someone or break apparatus', control: 'Fix the base to the bench with a G-clamp', l: 2, s: 2, l2: 1, r: /hit|fall|bruis|injur|hand|feet|foot|break|damage/, c: /g.?clamp|clamp|counter|weigh|base|bolt/, gclamp: true },
  hotWire: { name: 'The wire or resistor could get hot', risk: 'It could burn your fingers', control: 'Use a low current and switch off between readings', l: 2, s: 1, l2: 1, r: /burn|hot|finger|hand|skin/, c: /low|small|switch|off|cool|limit/ },
  hotWater: { name: 'Hot water could spill', risk: 'It could scald your skin', control: 'Keep it away from the edge and don’t carry it when full', l: 2, s: 3, l2: 1, r: /scald|burn|skin|hand/, c: /edge|carry|tongs|glove|careful|slow|heat.?proof|mat|lid|middle|small/ },
  steam: { name: 'Steam from boiling water', risk: 'It could scald your hands or face', control: 'Keep hands and face away from the top of the beaker', l: 2, s: 3, l2: 1, r: /scald|burn|hand|face/, c: /away|distance|back|lid|clear|glove/ },
  hotHeater: { name: 'The heater and whatever it heats get very hot', risk: 'They could burn your hands', control: 'Let them cool before touching, and only switch the heater on once it’s in place', l: 2, s: 2, l2: 1, r: /burn|hand|skin|finger/, c: /cool|touch|glove|switch|off|tongs/ },
  hotLamp: { name: 'The lamp or ray box gets hot', risk: 'It could burn your fingers', control: 'Let it cool before you move it, and switch it off when you’re not using it', l: 2, s: 1, l2: 1, r: /burn|finger|hand|skin/, c: /cool|switch|off|touch/ },
  waterElec: { name: 'Water near electrical equipment', risk: 'It could cause an electric shock', control: 'Keep supplies and leads dry, away from the water, and mop up spills', l: 1, s: 3, l2: 1, r: /shock|electro|short/, c: /dry|away|mop|wipe|low|distance/ },
  electric: { name: 'A wrong connection could cause a short circuit', risk: 'It could overheat the leads or damage the meters', control: 'Switch off while building, check the circuit and start at a low voltage', l: 2, s: 1, l2: 1, r: /overheat|burn|damage|hot|fire|shock/, c: /check|off|low|switch|voltage|resistor|series/ },
  capacitor: { name: 'The capacitor could be connected the wrong way round', risk: 'It could overheat and burst', control: 'Match + to +, and keep below its voltage rating', l: 1, s: 3, l2: 1, r: /burst|explode|overheat|leak|damage/, c: /polarity|right way|positive|\+|rating|voltage|check/ },
  laser: { name: 'The laser beam', risk: 'It could damage someone’s eyes', control: 'Never look into it or point it at anyone, and take off shiny watches and rings', l: 2, s: 3, l2: 1, r: /eye|sight|blind|retina/, c: /look|point|aim|reflect|shiny|bench|goggle|sign|below eye/ },
  radiation: { name: 'The radioactive source', risk: 'Ionising radiation could damage living cells', control: 'Use tongs, point it away from people and put it back in its lead pot straight after', l: 2, s: 3, l2: 1, r: /cell|cancer|dna|ionis|mutat|tissue|burn/, c: /tongs|distance|lead|away|time|shield|box|pot/ },
  protactinium: { name: 'The liquid in the bottle is radioactive and corrosive', risk: 'A leak could get on your skin or into your body', control: 'Never open the bottle, stand it in a tray and wear gloves', l: 1, s: 3, l2: 1, r: /skin|body|swallow|contaminat|cell|burn|cancer/, c: /open|sealed|tray|glove|wash|specs|goggle/ },
  lead: { name: 'Lead is poisonous', risk: 'It could get from your hands to your mouth', control: 'Wash your hands afterwards and don’t eat in the lab', l: 2, s: 2, l2: 1, r: /poison|toxic|mouth|swallow|eat|ingest/, c: /wash|glove|eat/ },
  pressure: { name: 'The glass tube is under pressure', risk: 'It could shatter and injure someone’s eyes', control: 'Wear safety specs and stay below the maximum pressure', l: 1, s: 3, l2: 1, r: /eye|cut|shatter|glass|face/, c: /spec|goggle|eye protection|screen|maximum|limit|below/, specs: true },
  glass: { name: 'Glassware could break', risk: 'Broken glass could cut you', control: 'Handle it gently, keep it away from the edge and use a brush to clear up', l: 2, s: 2, l2: 1, r: /cut|skin|hand|finger/, c: /gentl|careful|edge|brush|slow|lower|clamp/ },
  spill: { name: 'Water on the floor', risk: 'Someone could slip', control: 'Mop up spills straight away', l: 2, s: 2, l2: 1, r: /slip|fall/, c: /mop|wipe|clean|dry|tray/ },
  glycerol: { name: 'Glycerol is very slippery', risk: 'Someone could slip on a spill', control: 'Stand the tube in a tray and wipe up spills straight away', l: 2, s: 2, l2: 1, r: /slip|fall/, c: /mop|wipe|clean|tray/ },
  balls: { name: 'Ball bearings could roll onto the floor', risk: 'Someone could slip on them', control: 'Keep them in a tray and pick up any that drop', l: 2, s: 2, l2: 1, r: /slip|trip|fall/, c: /tray|pick|box|catch|contain|edge|barrier/ },
  trolley: { name: 'The trolley could run off the end of the bench', risk: 'It could land on someone’s feet', control: 'Put a stop or a box of foam at the end', l: 2, s: 2, l2: 1, r: /foot|feet|toe|injur|hit|bruis/, c: /stop|buffer|block|box|foam|catch|barrier|clear|away/ },
  swing: { name: 'The bob or mass is moving', risk: 'It could hit someone', control: 'Use small swings and keep your face and hands clear', l: 1, s: 1, l2: 1, r: /hit|bruis|face|hand|injur/, c: /small|clear|away|distance|back/ },
  noise: { name: 'A loud or high-pitched sound', risk: 'It could harm your hearing', control: 'Keep the volume low and don’t stay close to it for long', l: 1, s: 2, l2: 1, r: /hear|ear|deaf/, c: /low|quiet|volume|short|distance|ear|away/ },
  dark: { name: 'Working in a dim room', risk: 'Someone could trip', control: 'Clear bags and stools away before you turn the lights down', l: 2, s: 1, l2: 1, r: /trip|fall|bump/, c: /clear|bag|tidy|floor|stool/ },
  block: { name: 'A heavy metal block could be dropped', risk: 'It could injure someone’s feet or hands', control: 'Carry it with both hands and keep it in the middle of the bench', l: 1, s: 2, l2: 1, r: /foot|feet|toe|hand|finger/, c: /both|middle|edge|two|careful/ },
  strobe: { name: 'A flashing or flickering light', risk: 'It could set off a seizure in someone with photosensitive epilepsy', control: 'Ask whether anyone is affected before you switch it on', l: 1, s: 3, l2: 1, r: /epilep|seizure|fit|headache/, c: /ask|check|warn|avoid|off/ },
};

/** The hazards that matter in each practical, the most important first. */
const IN = {
  'a1-stationary-waves': 'snap falling', 'a-string-length': 'snap falling', 'g-string-waves': 'snap falling',
  'a2-interference': 'laser dark', 'a-grating': 'laser dark',
  'a3-free-fall': 'topple balls', 'a4-young-modulus': 'snap falling',
  'a5-resistivity': 'hotWire electric', 'g-resistance': 'hotWire electric', 'a6-emf-internal-resistance': 'electric hotWire',
  'a7-mass-spring': 'snap topple falling', 'a7-pendulum': 'topple swing',
  'a8-boyle': 'pressure glass', 'a8-charles': 'hotWater glass spill', 'o-pressure-law': 'hotWater glass spill',
  'a9-capacitor': 'capacitor electric', 'a-capacitor-charging': 'capacitor electric',
  'a10-force-on-wire': 'hotWire electric', 'a-force-length': 'hotWire electric', 'a11-search-coil': 'hotWire electric', 'a-emf-frequency': 'hotWire electric',
  'a12-inverse-square': 'radiation lead', 'e-gamma-absorption': 'radiation lead', 'a-half-life': 'protactinium radiation',
  'e-viscosity': 'glycerol balls glass', 'e-speed-of-sound': 'noise electric', 'e-momentum': 'falling trolley', 'e-collisions': 'balls swing',
  'e-thermistor': 'hotWater waterElec glass', 'a-thermistor-resistance': 'hotWater waterElec glass',
  'e-latent-heat': 'steam hotWater waterElec', 'e-unknown-mass': 'snap topple falling', 'o-planck': 'electric dark',
  'g-shc': 'hotHeater electric block', 'g-insulation': 'hotWater glass spill', 'g-iv': 'hotLamp electric', 'g-density': 'spill glass block',
  'g-force-extension': 'snap topple falling', 'g-acceleration': 'falling trolley', 'g-acceleration-mass': 'falling trolley', 'g-ramp': 'trolley hotLamp',
  'g-waves': 'waterElec spill strobe', 'g-refraction': 'hotLamp dark', 'g-reflection': 'hotLamp dark', 'g-infrared': 'hotWater glass',
  'g-series-parallel': 'hotLamp electric', 'g-waves-solid': 'noise topple', 'g-water-ice': 'hotHeater waterElec spill', 'g-resistor-networks': 'hotWire electric',
  'g-weight-mass': 'falling topple', 'g-ldr': 'hotLamp dark', 'a-potential-divider': 'hotWire electric', 'a-oscilloscope': 'electric waterElec', 'a-cooling-curve': 'hotWater glass spill',
};
IN['g-ramp'] = 'trolley dark';
IN['a-oscilloscope'] = 'electric strobe';

export const hazardsFor = (id) => (IN[id] || '').split(' ').filter(Boolean).map((k) => ({ key: k, ...HAZARDS[k] }));
export const needsSpecs = (id) => hazardsFor(id).some((h) => h.specs);
/** Practicals where a G-clamp goes on the stand. (In waves in a solid the rod is too long to work at the edge.) */
export const needsClamp = (id) => id !== 'g-waves-solid' && hazardsFor(id).some((h) => h.gclamp);

export const LIKELY = ['', 'Unlikely', 'Possible', 'Likely'], SERIOUS = ['', 'Minor', 'Moderate', 'Serious'];
/** Likelihood × severity: 1 to 9. */
export const rating = (l, s) => { const n = l * s; return { n, word: n >= 6 ? 'High' : n >= 3 ? 'Medium' : 'Low' }; };
