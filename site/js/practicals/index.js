// Registry of practicals. To add one: create a file in this folder (copy
// force-extension.js as a template), import it here and add it to PRACTICALS.
import forceExtension from './force-extension.js';

export const PRACTICALS = [forceExtension];

// Shown as "coming soon" so students can see what's planned.
export const PLANNED = [
  { title: 'Resistance of a wire', levels: ['GCSE', 'A-level'], summary: 'How does the length of a wire affect its resistance? Find the resistivity.' },
  { title: 'I–V characteristics', levels: ['GCSE'], summary: 'Current–voltage graphs for a resistor, a filament lamp and a diode.' },
  { title: 'Specific heat capacity', levels: ['GCSE'], summary: 'Heat an aluminium block and find how much energy it takes to warm 1 kg by 1 °C.' },
  { title: 'Refraction of light', levels: ['GCSE', 'A-level'], summary: 'Trace rays through a glass block and find its refractive index.' },
  { title: 'Acceleration: force and mass', levels: ['GCSE'], summary: 'Use light gates and a trolley to test Newton\'s second law.' },
  { title: 'Waves on a string', levels: ['GCSE', 'A-level'], summary: 'Find the speed of a wave from its frequency and wavelength.' },
  { title: 'Young modulus of a wire', levels: ['A-level'], summary: 'Load a long wire and use stress and strain to find the Young modulus.' },
  { title: 'Simple harmonic motion', levels: ['A-level'], summary: 'Investigate how the period of a mass–spring system depends on mass.' },
];
