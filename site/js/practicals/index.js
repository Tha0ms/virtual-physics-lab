// Registry of practicals and which exam-board specifications they belong to.
// To add one, write it (see alevel1.js for examples and README.md for the format),
// import it here, add it to ALL, and give it its board codes in SPECS.
import { rp1, rp2, rp3, rp4, rp5, rp6 } from './alevel1.js';
import { rp7a, rp7b, rp8a, rp8b, rp9, rp10, rp11, rp12 } from './alevel2.js';
import { gHooke, gSHC, gResistance, gIV, gWaves, gAccel, gDensity, gInsulation, gRefraction, gInfrared } from './gcse.js';
import {
  eViscosity, eSound, eMomentum, eCollisions, eThermistor, eLatent, eAbsorption, eUnknownMass,
  oPlanck, oPressure, gSeriesParallel, gWavesSolid, gWaterIce, gReflection,
} from './boards.js';

const ALL = [
  rp1, rp2, rp3, rp4, rp5, rp6, rp7a, rp7b, rp8a, rp8b, rp9, rp10, rp11, rp12,
  eViscosity, eSound, eMomentum, eCollisions, eThermistor, eLatent, eAbsorption, eUnknownMass, oPlanck, oPressure,
  gSHC, gInsulation, gResistance, gIV, gDensity, gHooke, gAccel, gWaves, gRefraction, gInfrared,
  gSeriesParallel, gWavesSolid, gWaterIce, gReflection,
];

export const BOARDS = ['AQA', 'Edexcel', 'OCR'];

/** [board, level, code] for each practical, with codes as used in each specification. */
const SPECS = {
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
  'g-reflection': [['OCR', 'GCSE', 'PAG P8']],
};

for (const p of ALL) {
  p.specs = (SPECS[p.id] || []).map(([board, level, code]) => ({ board, level, code }));
  p.spec = p.specs.map((s) => `${s.board} ${s.level === 'GCSE' ? 'GCSE ' : ''}${s.code}`).join(' · ');
  p.levels = [...new Set(p.specs.map((s) => s.level))];
  p.group = p.levels.includes('A-level') && !p.levels.includes('GCSE') ? 'A-level' : p.levels[0];
}

export const PRACTICALS = ALL;
export const PLANNED = [];

const codeOrder = (code) => { const m = code.match(/([\d.]+)/); return m ? parseFloat(m[1]) : 0; };
/** Practicals for a board and level, in specification order. */
export function practicalsFor(board, level) {
  return ALL.map((p) => ({ p, s: p.specs.find((x) => x.board === board && x.level === level) }))
    .filter((x) => x.s)
    .sort((a, b) => codeOrder(a.s.code) - codeOrder(b.s.code));
}
