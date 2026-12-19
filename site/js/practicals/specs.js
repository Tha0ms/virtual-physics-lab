// Which exam-board specification each practical belongs to, and its topic.
// This file has no other imports, so the home page can use it without loading the lab.
export const BOARDS = ['AQA', 'Edexcel', 'OCR'];
export const LEVELS = ['GCSE', 'A-level'];

/** [board, level, code] for each practical, with codes as used in each specification. */
export const SPECS = {
  'a1-stationary-waves': [['AQA', 'A-level', 'RP1'], ['Edexcel', 'A-level', 'CP7'], ['OCR', 'A-level', 'PAG5']],
  'a2-interference': [['AQA', 'A-level', 'RP2'], ['Edexcel', 'A-level', 'CP8'], ['OCR', 'A-level', 'PAG5']],
  'a3-free-fall': [['AQA', 'A-level', 'RP3'], ['Edexcel', 'A-level', 'CP1'], ['OCR', 'A-level', 'PAG1']],
  'a4-young-modulus': [['AQA', 'A-level', 'RP4'], ['Edexcel', 'A-level', 'CP5'], ['OCR', 'A-level', 'PAG2']],
  'a5-resistivity': [['AQA', 'A-level', 'RP5'], ['Edexcel', 'A-level', 'CP2'], ['OCR', 'A-level', 'PAG3']],
  'a6-emf-internal-resistance': [['AQA', 'A-level', 'RP6'], ['Edexcel', 'A-level', 'CP3'], ['OCR', 'A-level', 'PAG4']],
  'a7-mass-spring': [['AQA', 'A-level', 'RP7'], ['OCR', 'A-level', 'PAG10']],
  'a7-pendulum': [['AQA', 'A-level', 'RP7'], ['OCR', 'A-level', 'PAG10']],
  'a8-boyle': [['AQA', 'A-level', 'RP8'], ['Edexcel', 'A-level', 'CP14'], ['OCR', 'A-level', 'PAG8']],
  'a8-charles': [['AQA', 'A-level', 'RP8'], ['OCR', 'A-level', 'PAG8']],
  'a9-capacitor': [['AQA', 'A-level', 'RP9'], ['Edexcel', 'A-level', 'CP11'], ['OCR', 'A-level', 'PAG9']],
  'a10-force-on-wire': [['AQA', 'A-level', 'RP10']],
  'a11-search-coil': [['AQA', 'A-level', 'RP11']],
  'a12-inverse-square': [['AQA', 'A-level', 'RP12'], ['OCR', 'A-level', 'PAG7']],
  'e-viscosity': [['Edexcel', 'A-level', 'CP4']],
  'e-speed-of-sound': [['Edexcel', 'A-level', 'CP6'], ['OCR', 'A-level', 'PAG5']],
  'e-momentum': [['Edexcel', 'A-level', 'CP9']],
  'e-collisions': [['Edexcel', 'A-level', 'CP10']],
  'e-thermistor': [['Edexcel', 'A-level', 'CP12'], ['OCR', 'A-level', 'PAG4']],
  'e-latent-heat': [['Edexcel', 'A-level', 'CP13'], ['OCR', 'A-level', 'PAG11']],
  'e-gamma-absorption': [['Edexcel', 'A-level', 'CP15'], ['OCR', 'A-level', 'PAG7']],
  'e-unknown-mass': [['Edexcel', 'A-level', 'CP16'], ['OCR', 'A-level', 'PAG10']],
  'o-planck': [['OCR', 'A-level', 'PAG6']],
  'o-pressure-law': [['OCR', 'A-level', 'PAG8']],
  'g-shc': [['AQA', 'GCSE', 'RP1'], ['OCR', 'GCSE', 'PAG P5'], ['OCR', 'A-level', 'PAG11']],
  'g-insulation': [['AQA', 'GCSE', 'RP2']],
  'g-resistance': [['AQA', 'GCSE', 'RP3']],
  'g-iv': [['AQA', 'GCSE', 'RP4'], ['Edexcel', 'GCSE', 'CP 10.17'], ['OCR', 'GCSE', 'PAG P6'], ['OCR', 'A-level', 'PAG3']],
  'g-density': [['AQA', 'GCSE', 'RP5'], ['Edexcel', 'GCSE', 'CP 14.3'], ['OCR', 'GCSE', 'PAG P1']],
  'g-force-extension': [['AQA', 'GCSE', 'RP6'], ['Edexcel', 'GCSE', 'CP 15.6'], ['OCR', 'GCSE', 'PAG P2'], ['OCR', 'A-level', 'PAG2']],
  'g-acceleration': [['AQA', 'GCSE', 'RP7'], ['Edexcel', 'GCSE', 'CP 2.19'], ['OCR', 'GCSE', 'PAG P3']],
  'g-waves': [['AQA', 'GCSE', 'RP8'], ['Edexcel', 'GCSE', 'CP 4.17'], ['OCR', 'GCSE', 'PAG P4']],
  'g-refraction': [['AQA', 'GCSE', 'RP9'], ['Edexcel', 'GCSE', 'CP 5.9'], ['OCR', 'GCSE', 'PAG P8'], ['OCR', 'A-level', 'PAG5']],
  'g-infrared': [['AQA', 'GCSE', 'RP10'], ['Edexcel', 'GCSE', 'CP 5.19']],
  'g-series-parallel': [['Edexcel', 'GCSE', 'CP 10.17'], ['OCR', 'GCSE', 'PAG P7']],
  'g-waves-solid': [['Edexcel', 'GCSE', 'CP 4.17']],
  'g-water-ice': [['Edexcel', 'GCSE', 'CP 14.11']],
  'g-reflection': [['AQA', 'GCSE', 'RP9'], ['OCR', 'GCSE', 'PAG P8']],
  // alternative routes through the same specification points
  'g-resistor-networks': [['AQA', 'GCSE', 'RP3']],
  'g-string-waves': [['AQA', 'GCSE', 'RP8']],
  'g-acceleration-mass': [['AQA', 'GCSE', 'RP7'], ['Edexcel', 'GCSE', 'CP 2.19']],
  'g-ramp': [['OCR', 'GCSE', 'PAG P3'], ['OCR', 'A-level', 'PAG1']],
  'a-string-length': [['AQA', 'A-level', 'RP1'], ['Edexcel', 'A-level', 'CP7']],
  'a-grating': [['AQA', 'A-level', 'RP2'], ['Edexcel', 'A-level', 'CP8'], ['OCR', 'A-level', 'PAG5']],
  'a-capacitor-charging': [['AQA', 'A-level', 'RP9'], ['Edexcel', 'A-level', 'CP11'], ['OCR', 'A-level', 'PAG9']],
  'a-force-length': [['AQA', 'A-level', 'RP10']],
  'a-half-life': [['OCR', 'A-level', 'PAG7']],
};

/** Topic → practicals. Anything listed here but not in SPECS is extra practice. */
const BY_TOPIC = {
  'Forces and motion': 'a3-free-fall a7-mass-spring a7-pendulum e-momentum e-collisions e-unknown-mass g-acceleration g-acceleration-mass g-ramp g-weight-mass',
  'Materials': 'a4-young-modulus e-viscosity g-density g-force-extension',
  'Electricity': 'a5-resistivity a6-emf-internal-resistance a9-capacitor a-capacitor-charging e-thermistor a-thermistor-resistance a-potential-divider g-resistance g-resistor-networks g-iv g-series-parallel g-ldr',
  'Waves': 'a1-stationary-waves a-string-length a2-interference a-grating e-speed-of-sound a-oscilloscope g-waves g-string-waves g-waves-solid g-refraction g-reflection',
  'Thermal physics': 'a8-boyle a8-charles e-latent-heat o-pressure-law g-shc g-insulation g-water-ice g-infrared a-cooling-curve',
  'Fields': 'a10-force-on-wire a-force-length a11-search-coil a-emf-frequency',
  'Quantum and nuclear': 'a12-inverse-square e-gamma-absorption a-half-life o-planck',
};
/** Each topic's colour and what you write on it. tone: the matching page colour in style.css. */
export const TOPIC_LOOK = { 'Forces and motion': ['#c8352b', 'red'], Materials: ['#2a63cf', 'blue'], Electricity: ['#ffc629', 'yellow'], Waves: ['#0c7852', 'green'], 'Thermal physics': ['#bd4a10', 'orange'], Fields: ['#6b46a8', 'violet'], 'Quantum and nuclear': ['#a82a78', 'magenta'] };
export const topicStyle = (t) => { const [c, tone] = TOPIC_LOOK[t] || []; return c ? `--t:${c};--to:${tone === 'yellow' ? '#17150f' : '#fff'}` : ''; };
export const TOPICS = Object.keys(BY_TOPIC);
export const TOPIC_OF = Object.fromEntries(Object.entries(BY_TOPIC).flatMap(([t, ids]) => ids.split(' ').map((id) => [id, t])));
export const ALL_IDS = Object.keys(TOPIC_OF);

/** How many practicals a board sets at a level. */
export const countFor = (board, level) => ALL_IDS.filter((id) => (SPECS[id] || []).some(([b, l]) => b === board && l === level)).length;
