// Registry of practicals. To add one, write it (see alevel1.js for examples and
// README.md for the format), import it here and add it to PRACTICALS.
import { rp1, rp2, rp3, rp4, rp5, rp6 } from './alevel1.js';
import { rp7a, rp7b, rp8a, rp8b, rp9, rp10, rp11, rp12 } from './alevel2.js';
import { gHooke, gSHC, gResistance, gIV, gWaves } from './gcse.js';

export const PRACTICALS = [
  rp1, rp2, rp3, rp4, rp5, rp6, rp7a, rp7b, rp8a, rp8b, rp9, rp10, rp11, rp12,
  gHooke, gSHC, gResistance, gIV, gWaves,
];

// Shown as "coming soon".
export const PLANNED = [
  { title: 'Density', group: 'GCSE', levels: ['GCSE'], summary: 'Measure the density of regular and irregular objects and liquids.' },
  { title: 'Thermal insulation', group: 'GCSE', levels: ['GCSE'], summary: 'Compare how well different materials insulate a beaker of hot water.' },
  { title: 'Acceleration: force and mass', group: 'GCSE', levels: ['GCSE'], summary: 'Use light gates and a trolley to test Newton\'s second law.' },
  { title: 'Light: refraction', group: 'GCSE', levels: ['GCSE'], summary: 'Trace rays through a glass block and measure angles of refraction.' },
  { title: 'Infrared radiation', group: 'GCSE', levels: ['GCSE'], summary: 'Compare the infrared emitted by different surfaces with a Leslie cube.' },
];
