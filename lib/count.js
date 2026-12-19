// Daily totals, such as "34 visits on 12 December". There is nothing here about any one person.
export const today = () => Math.floor(Date.now() / 864e5);
export const FROM = /^[a-z0-9][a-z0-9-]{0,29}$/;
const add = (db, what) => db.prepare('INSERT INTO counts (day, what, n) VALUES (?, ?, 1) ON CONFLICT (day, what) DO UPDATE SET n = n + 1').bind(today(), what);
export const count = (db, ...whats) => db.batch(whats.map((w) => add(db, w)));
/** Where someone came from, as a short label. After 80 different labels in a day, new ones are lumped together. */
export async function label(db, from) {
  if (typeof from !== 'string' || !FROM.test(from)) return 'direct';
  const { known, all } = await db.prepare("SELECT COALESCE(SUM(what = ?1), 0) AS known, COUNT(*) AS \"all\" FROM counts WHERE day = ?2 AND what >= 'from:' AND what < 'from;'").bind(`from:${from}`, today()).first();
  return known || all < 80 ? from : 'other';
}
