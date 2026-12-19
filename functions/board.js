// The leaderboard. Only people who are signed in can see it. It shows usernames and scores, and nothing else.
import { reply, ours, body, who } from '../lib/server.js';
import { score } from '../lib/score.js';

const SHOW = 50, NAME = /^[A-Za-z][A-Za-z0-9_]{2,19}$/;
const COLS = 'users.name, scores.points, scores.marked, scores.accuracy, scores.race, scores.ms';

export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST' || !ours(req)) return reply(404, { ok: false });
  const b = await body(req, 3000), db = env.DB; if (!b) return reply(400, { ok: false });
  const me = await who(req, env); if (!me) return reply(401, { ok: false });
  const by = b.by === 'race' ? 'speed' : 'points'; // the only two names that ever reach the query
  const look = () => db.prepare(`SELECT ${COLS}, scores.speed, scores.hidden FROM scores JOIN users ON users.id = scores.user WHERE scores.user = ?`).bind(me.id).first();
  let mine = await look(); if (!mine) { await score(db, me.id); mine = await look(); } // joined before there was a leaderboard
  let rows;
  if (Array.isArray(b.names)) {
    const names = [...new Set(b.names.filter((n) => typeof n === 'string' && NAME.test(n)))].slice(0, 50);
    rows = names.length ? (await db.prepare(`SELECT ${COLS} FROM users JOIN scores ON scores.user = users.id WHERE users.name IN (${names.map(() => '?').join()}) AND scores.hidden = 0 AND users.id <> ? ORDER BY scores.${by} DESC`).bind(...names, me.id).all()).results : [];
  } else rows = (await db.prepare(`SELECT ${COLS} FROM scores JOIN users ON users.id = scores.user WHERE scores.hidden = 0 AND scores.${by} > 0 ORDER BY scores.${by} DESC LIMIT ${SHOW}`).all()).results;
  const ahead = mine && !mine.hidden && mine[by] > 0 ? (await db.prepare(`SELECT COUNT(*) AS n FROM scores WHERE hidden = 0 AND ${by} > ?`).bind(mine[by]).first()).n : null;
  const tidy = ({ name, points, marked, accuracy, race, ms }) => ({ name, points, marked, accuracy, race, ms });
  return reply(200, { rows: rows.map(tidy), me: { ...tidy(mine || { name: me.name, points: 0, marked: 0, accuracy: null, race: 0, ms: 0 }), place: ahead === null ? null : ahead + 1, hidden: !!mine?.hidden } });
}
