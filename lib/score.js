import { ALL_IDS } from '../site/js/practicals/specs.js';
import { workPoints, otherPoints, faultPoints, examPoints } from '../site/js/points.js';
const FASTEST = 10000;

/** Work out someone's score from the marks they have saved. Nobody can send in a total of their own. */
export async function score(db, id) {
  const { results } = await db.prepare(`SELECT key, json_extract(value, '$.report.best.mark') AS mark, json_extract(value, '$.report.best.skills') AS skills, json_extract(value, '$.report.best.mode') AS mode
    FROM saves WHERE user = ? AND key LIKE 'vpl-prac-%' AND json_valid(value) AND json_extract(value, '$.report.best.mark') IS NOT NULL`).bind(id).all();
  const work = results.filter((r) => ALL_IDS.includes(r.key.slice(9)));
  const row = await db.prepare("SELECT value FROM saves WHERE user = ? AND key = 'vpl-stats'").bind(id).first();
  let s = {}; try { s = JSON.parse(row?.value) || {}; } catch { /* nothing yet */ }
  const n = (v, max) => Math.min(max, Math.max(0, Math.round(+v) || 0)), reads = n(s.reads, 1e6), first = Math.min(reads, n(s.first, 1e6));
  const ms = n(s.best?.ms, 999999), race = ms >= FASTEST ? n(s.best?.score, 10) : 0; // nobody can read ten scales that fast
  const { pts } = await db.prepare('SELECT COALESCE(SUM(pts), 0) AS pts FROM mystery WHERE user = ?').bind(id).first();
  const row2 = [work.reduce((t, b) => t + workPoints(b), 0) + otherPoints(first, race) + faultPoints(s.faults) + examPoints(s.exams, ALL_IDS) + pts, work.length, reads ? Math.round((first / reads) * 100) : null, race, race ? ms : 0, race ? race * 1e6 - ms : 0];
  await db.prepare(`INSERT INTO scores (user, points, marked, accuracy, race, ms, speed) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT (user) DO UPDATE SET points = excluded.points, marked = excluded.marked, accuracy = excluded.accuracy, race = excluded.race, ms = excluded.ms, speed = excluded.speed
    WHERE (points, marked, accuracy, race, ms) IS NOT (excluded.points, excluded.marked, excluded.accuracy, excluded.race, excluded.ms)`).bind(id, ...row2).run();
}
