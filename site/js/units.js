// Units used in results tables, so a reading can be converted to whatever its column uses.
const U = { mm: ['len', 0.001], cm: ['len', 0.01], m: ['len', 1], '°C': ['temp', 1], N: ['force', 1], kPa: ['pressure', 1], 'cm³': ['vol', 1], ml: ['vol', 1], g: ['mass', 1], kg: ['mass', 1000], s: ['time', 1], V: ['pd', 1], A: ['current', 1], 'Ω': ['res', 1], 'kΩ': ['res', 1000], Hz: ['freq', 1], mV: ['ir', 1], 'm/s²': ['acc', 1] };
/** The unit in a column heading: "Length L (m)" is m. */
export const unitOf = (label) => (label.match(/\(([^()]+)\)/g) || []).map((x) => x.slice(1, -1)).find((x) => U[x]) || '';
export const sameKind = (a, b) => !!U[a] && !!U[b] && U[a][0] === U[b][0];
/** Convert the text of a reading, keeping its precision: 61.3 cm is 0.613 m. */
export function convert(text, from, to) {
  const k = U[from][1] / U[to][1], dp = (String(text).split('.')[1] || '').length;
  return (parseFloat(text) * k).toFixed(Math.max(0, dp - Math.round(Math.log10(k))));
}
/** A current, in whichever unit suits its size. */
export const amps = (I) => { const a = Math.abs(I); return a >= 0.1 ? `${a.toFixed(2)} A` : a >= 1e-3 ? `${(a * 1e3).toFixed(a < 0.01 ? 2 : 1)} mA` : `${(a * 1e6).toFixed(0)} µA`; };
