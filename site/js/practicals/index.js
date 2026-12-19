// The list of practicals. To add one: write it (see more.js for short examples and the
// README for the format), import it here, then give it a topic and its board codes in specs.js.
import { rp1, rp2, rp3, rp4, rp5, rp6 } from './alevel1.js';
import { rp7a, rp7b, rp8a, rp8b, rp9, rp10, rp11, rp12 } from './alevel2.js';
import { gHooke, gSHC, gResistance, gIV, gWaves, gAccel, gDensity, gInsulation, gRefraction, gInfrared } from './gcse.js';
import {
  eViscosity, eSound, eMomentum, eCollisions, eThermistor, eLatent, eAbsorption, eUnknownMass,
  oPlanck, oPressure, gSeriesParallel, gWavesSolid, gWaterIce, gReflection,
} from './boards.js';
import {
  gResistorNetworks, gString, aStringLength, gAccelMass, gRamp, aCharging, aHalfLife, aGrating,
  aForceLength, aEmfFrequency, gLDR, aThermistorR, aCooling, gWeight, aDivider, aScope,
} from './more.js';
import { needsSpecs, needsClamp } from './safety.js';
import { SPECS, TOPIC_OF, TOPICS, LEVELS } from './specs.js';

export const PRACTICALS = [
  rp1, aStringLength, rp2, aGrating, rp3, rp4, rp5, rp6, rp7a, rp7b, rp8a, rp8b, rp9, aCharging, rp10, aForceLength, rp11, aEmfFrequency, rp12,
  eViscosity, eSound, eMomentum, eCollisions, eThermistor, eLatent, eAbsorption, eUnknownMass, oPlanck, oPressure, aHalfLife, aDivider, aScope,
  gSHC, gInsulation, gResistance, gResistorNetworks, gIV, gDensity, gHooke, gAccel, gAccelMass, gRamp, gWaves, gString, gRefraction, gReflection, gInfrared,
  gSeriesParallel, gWavesSolid, gWaterIce, gWeight, gLDR, aThermistorR, aCooling,
];

for (const p of PRACTICALS) {
  p.specs = (SPECS[p.id] || []).map(([board, level, code]) => ({ board, level, code }));
  const levels = p.specs.length ? p.specs.map((s) => s.level) : p.levels;
  p.levels = LEVELS.filter((l) => levels.includes(l));
  p.topic = TOPIC_OF[p.id];
  if (needsClamp(p.id)) p.kit.push({ id: 'gClamp' });
  if (needsSpecs(p.id)) p.kit.unshift({ id: 'goggles' });
}

export const byPracticalId = Object.fromEntries(PRACTICALS.map((p) => [p.id, p]));

const num = (code) => parseFloat(code.match(/[\d.]+/)?.[0] || 0);
const specOf = (p, board, level) => p.specs.find((s) => (board === 'all' || s.board === board) && (level === 'all' || s.level === level));

/** Filtered practicals as sections [{ title, items: [{ p, code }] }]. */
export function library({ board = 'all', level = 'all', topic = 'all', q = '' } = {}) {
  const needle = q.trim().toLowerCase();
  const hit = (p) => (topic === 'all' || p.topic === topic)
    && (!needle || `${p.title} ${p.summary} ${p.topic} ${p.specs.map((s) => `${s.board} ${s.code}`).join(' ')}`.toLowerCase().includes(needle));
  const list = PRACTICALS.filter((p) => hit(p) && (level === 'all' || p.levels.includes(level)));
  if (board === 'all') {
    return TOPICS.map((t) => ({ title: t, items: list.filter((p) => p.topic === t).map((p) => ({ p, code: '' })) })).filter((s) => s.items.length);
  }
  const out = LEVELS.filter((l) => level === 'all' || l === level).map((l) => ({
    title: `${board} ${l}`,
    items: list.map((p) => ({ p, code: specOf(p, board, l)?.code })).filter((x) => x.code).sort((a, b) => num(a.code) - num(b.code)),
  }));
  out.push({ title: 'Extra practice', note: `Not on the ${board} list, but useful for the same skills.`, items: list.filter((p) => !p.specs.length).map((p) => ({ p, code: '' })) });
  return out.filter((s) => s.items.length);
}
