// The weekly mystery. Everyone gets the same hidden value, and one go at it. Names are only shown to people who are signed in.
import { reply, ours, body, who, seal } from '../lib/server.js';
import { score } from '../lib/score.js';
import { weekOf, endOf, kindOf, valueOf, errorOf, mysteryPoints } from '../site/js/mystery.js';

const FIRST = 2972, SHOW = 10; // the week this went live, so there is nothing to show from before it
/** This week's value comes from the server's own secret, so nobody can work out next week's from the code. */
async function secret(env, week) { const kind = kindOf(week), f = parseInt((await seal(env.PEPPER, `mystery:${week}`)).slice(0, 8), 16) / 0xffffffff; return { kind, value: valueOf(kind, f) }; }

export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST' || !ours(req) || !env.PEPPER) return reply(404, { ok: false });
  const b = await body(req, 300), db = env.DB; if (!b) return reply(400, { ok: false });
  const me = await who(req, env), now = Date.now(), week = weekOf(now), { kind, value } = await secret(env, week);
  if (b.do === 'enter') {
    if (!me) return reply(401, { ok: false });
    if (b.week !== week) return reply(409, { why: 'over' });
    if (typeof b.answer !== 'number' || !Number.isFinite(b.answer) || b.answer <= 0 || b.answer > 1e6) return reply(400, { why: 'answer' });
    const e = Math.min(999, errorOf(b.answer, value));
    await db.prepare('INSERT OR IGNORE INTO mystery (week, user, answer, error, pts, at) VALUES (?, ?, ?, ?, ?, ?)').bind(week, me.id, b.answer, e, mysteryPoints(e), now).run(); // the first answer is the one that counts
    await score(db, me.id);
  } else if (b.do !== 'look') return reply(400, { ok: false });

  const seen = "FROM mystery JOIN users ON users.id = mystery.user LEFT JOIN scores ON scores.user = mystery.user WHERE mystery.week = ? AND COALESCE(scores.hidden, 0) = 0";
  const top = async (w, n) => (me ? (await db.prepare(`SELECT users.name, mystery.error ${seen} ORDER BY mystery.error, mystery.at LIMIT ${n}`).bind(w).all()).results : []);
  const mine = me ? await db.prepare('SELECT answer, error, pts, at FROM mystery WHERE week = ? AND user = ?').bind(week, me.id).first() : null;
  const place = mine ? (await db.prepare('SELECT COUNT(*) AS n FROM mystery WHERE week = ?1 AND (error < ?2 OR (error = ?2 AND at < ?3))').bind(week, mine.error, mine.at).first()).n + 1 : null;
  const tried = (await db.prepare('SELECT COUNT(*) AS n FROM mystery WHERE week = ?').bind(week).first()).n, was = week > FIRST ? await secret(env, week - 1) : null;
  return reply(200, { week, ends: endOf(week), kind: kind.id, value, tried, top: await top(week, SHOW), mine: mine && { answer: mine.answer, error: mine.error, pts: mine.pts, place }, last: was && { kind: was.kind.id, value: was.value, top: await top(week - 1, 3) } });
}
