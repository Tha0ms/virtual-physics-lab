// Searching the practicals. It ignores capitals and punctuation, knows the names people really use, and forgives a small typo.

/** Other names people search for: practical → words. The title, summary, topic and board codes are searched already. */
const ALSO = {
  'a1-stationary-waves': 'standing waves melde vibration generator harmonics nodes antinodes tension',
  'a-string-length': 'standing waves harmonics nodes', 'a2-interference': 'youngs slits yds diffraction superposition laser',
  'a-grating': 'diffraction laser orders interference', 'a3-free-fall': 'gravity acceleration trapdoor electromagnet suvat',
  'a4-young-modulus': 'youngs modulus stress strain searle materials elastic', 'a5-resistivity': 'resistance micrometer constantan rho ohm',
  'a6-emf-internal-resistance': 'electromotive force battery cell terminal pd lost volts', 'a7-mass-spring': 'simple harmonic motion oscillations oscillator shm hookes',
  'a7-pendulum': 'simple harmonic motion oscillations shm gravity', 'a8-boyle': 'gas laws pressure volume', 'a8-charles': 'gas laws temperature volume absolute zero capillary',
  'a9-capacitor': 'capacitance discharging time constant exponential rc', 'a-capacitor-charging': 'capacitance charge time constant exponential rc',
  'a10-force-on-wire': 'motor effect bil magnetic flux density flemings left hand rule magnetism', 'a-force-length': 'motor effect bil magnetic flux density magnetism',
  'a11-search-coil': 'electromagnetic induction magnetic flux faraday lenz magnetism', 'a-emf-frequency': 'electromagnetic induction faraday ac magnetism',
  'a12-inverse-square': 'radioactivity radioactive nuclear radiation geiger gm tube', 'e-viscosity': 'stokes law drag terminal velocity fluids',
  'e-speed-of-sound': 'oscilloscope cro microphone', 'e-momentum': 'impulse newtons second law light gates', 'e-collisions': 'elastic inelastic momentum energy',
  'e-thermistor': 'temperature sensor ntc', 'e-latent-heat': 'slh boiling steam evaporation', 'e-gamma-absorption': 'radioactivity radioactive nuclear radiation half thickness attenuation shielding',
  'e-unknown-mass': 'resonance simple harmonic motion oscillation shm', 'o-planck': 'plancks quantum photon light emitting diode', 'o-pressure-law': 'gas laws gay lussac kelvin',
  'a-half-life': 'radioactivity radioactive nuclear decay geiger gm tube exponential', 'a-potential-divider': 'potentiometer voltage divider rheostat',
  'a-oscilloscope': 'cro ac alternating current signal generator frequency', 'g-shc': 'shc thermal heating energy', 'g-insulation': 'insulator heat loss cooling',
  'g-resistance': 'ohm ohms law length', 'g-resistor-networks': 'ohm circuits combining', 'g-iv': 'iv ohms law current voltage graph bulb ohmic non ohmic led characteristic',
  'g-density': 'mass volume eureka can displacement archimedes', 'g-force-extension': 'hooke hookes law elastic spring constant stretching limit of proportionality',
  'g-acceleration': 'newtons second law f ma light gates', 'g-acceleration-mass': 'newtons second law f ma inertia light gates', 'g-ramp': 'slope inclined plane trolley speed',
  'g-waves': 'wave speed frequency water', 'g-string-waves': 'standing stationary wave speed frequency', 'g-refraction': 'snells law glass block ray box refractive index critical',
  'g-reflection': 'law of reflection ray box', 'g-infrared': 'ir emission absorption leslies cube radiation heat', 'g-series-parallel': 'circuits bulbs',
  'g-waves-solid': 'speed of sound youngs', 'g-water-ice': 'latent heat change of state heating curve', 'g-weight-mass': 'gravity gravitational field strength g newtonmeter newtons',
  'g-ldr': 'sensor light intensity photoresistor', 'a-thermistor-resistance': 'temperature sensor ntc', 'a-cooling-curve': 'newtons law of cooling exponential',
};
const SKIP = new Set('the of a an and for in to on with by how do i find required practical practicals experiment experiments physics gcse alevel level'.split(' '));

const plain = (s) => String(s).normalize('NFKD').replace(/[\u0300-\u036f'’‘]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, ' ').trim();
const wordsOf = (s) => { const w = plain(s).split(' ').map((x) => x.replace(/^\.+|\.+$/g, '')).filter(Boolean); return w; };
const joined = (w) => w.slice(1).map((x, i) => w[i] + x);
const near = (a, b, most) => { // how many letters have to change, giving up once it's more than `most`. Two swapped letters count as one.
  if (Math.abs(a.length - b.length) > most) return false;
  let p = null, q = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(q[j] + 1, r[j - 1] + 1, q[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (p && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p[j - 2] + 1); }
    p = q; q = r;
  }
  return q[b.length] <= most;
};

const index = new Map();
const wordsFor = (p) => {
  if (!index.has(p.id)) {
    const w = [p.title, p.summary, p.topic, ALSO[p.id] || '', ...p.specs.map((s) => `${s.board} ${s.level} ${s.code}`)].map(wordsOf);
    index.set(p.id, [...new Set([...w.flat(), ...w.flatMap(joined)])]);
  }
  return index.get(p.id);
};
const starts = (words, t) => words.some((w) => w === t || (t.length > 2 && w.startsWith(t)) || (t.length > 4 && t.endsWith('s') && w === t.slice(0, -1)));
const close = (words, t) => starts(words, t) || (t.length > 4 && words.some((w) => w.length > 3 && w[0] === t[0] && near(t, w, t.length > 7 ? 2 : 1)));

/** The practicals that match what was typed. A typo is only allowed for when nothing matches as it stands. */
export function search(list, q) {
  const all = wordsOf(q), some = all.filter((t) => !SKIP.has(t)), t = some.length ? some : []; if (!t.length) return list;
  const pass = (by) => list.filter((p) => { const w = wordsFor(p); return t.every((x, i) => by(w, x) || (t[i + 1] && w.includes(x + t[i + 1])) || (i && w.includes(t[i - 1] + x))); });
  const exact = pass(starts); return exact.length ? exact : pass(close);
}
