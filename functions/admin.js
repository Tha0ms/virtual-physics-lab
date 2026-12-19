// The owner's page. Only the Google account whose address is in the ADMIN_EMAIL secret can open it, for 12 hours at a time.
// It shows totals, usernames and scores, and feedback. It never sends anyone's write-ups or results.
import { reply, ours, body, sha, random, googleClaims } from '../lib/server.js';
import { today } from '../lib/count.js';

const OWNER = '@owner', STAY = 12 * 36e5, DAY = 864e5;
const cookie = (v, age) => ({ 'set-cookie': `__Host-ohm-owner=${v}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}` });
const held = (req) => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ohm-owner=([0-9a-f]{64})(?:;|$)/)?.[1];

export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST' || !ours(req)) return reply(404, { ok: false });
  const b = await body(req, 6000), db = env.DB, now = Date.now(); if (!b || !env.ADMIN_EMAIL) return reply(404, { ok: false });
  if (b.do === 'signin') {
    const c = await googleClaims(b.token, b.raw, env.GOOGLE_CLIENT_ID);
    if (!c || c.email_verified !== true || String(c.email).toLowerCase() !== env.ADMIN_EMAIL.trim().toLowerCase()) return reply(403, { ok: false });
    const t = random();
    await db.prepare('INSERT INTO sessions (id, user, expires) VALUES (?, ?, ?)').bind(await sha(t), OWNER, now + STAY).run();
    return reply(200, { ok: true }, cookie(t, STAY / 1000));
  }
  const t = held(req), id = t && await sha(t);
  if (!id || !await db.prepare('SELECT 1 AS yes FROM sessions WHERE id = ? AND user = ? AND expires > ?').bind(id, OWNER, now).first()) return reply(401, { ok: false });
  if (b.do === 'signout') { await db.prepare('DELETE FROM sessions WHERE id = ?').bind(id).run(); return reply(200, { ok: true }, cookie('', 0)); }
  if (b.do === 'hide') {
    const u = await db.prepare('SELECT id FROM users WHERE name = ?').bind(String(b.name)).first(); if (!u) return reply(404, { ok: false });
    await db.prepare('INSERT INTO scores (user, hidden) VALUES (?1, ?2) ON CONFLICT (user) DO UPDATE SET hidden = ?2').bind(u.id, b.hidden ? 1 : 0).run();
    return reply(200, { ok: true });
  }
  if (b.do !== 'data') return reply(400, { ok: false });

  const days = [7, 30, 90].includes(b.days) ? b.days : 30, last = today(), first = last - days + 1, all = async (q, ...a) => (await db.prepare(q).bind(...a).all()).results;
  const [counts, before, joins, totals, work, people, notes, live] = await Promise.all([
    all('SELECT day, what, n FROM counts WHERE day >= ?', first),
    db.prepare("SELECT COALESCE(SUM(n), 0) AS n FROM counts WHERE what = 'visit' AND day >= ? AND day < ?").bind(first - days, first).first(),
    all('SELECT CAST(created / 86400000 AS INTEGER) AS day, COUNT(*) AS n FROM users WHERE created >= ? GROUP BY 1', first * DAY),
    db.prepare('SELECT COUNT(*) AS users, COALESCE(SUM(seen > ?1), 0) AS week, COALESCE(SUM(seen > ?2), 0) AS month, COALESCE(SUM(created >= ?3 AND created < ?4), 0) AS joinedBefore FROM users').bind(now - 7 * DAY, now - 30 * DAY, (first - days) * DAY, first * DAY).first(),
    all(`SELECT substr(key, 10) AS id, COUNT(*) AS saved, COUNT(json_extract(value, '$.report.best.mark')) AS marked, AVG(json_extract(value, '$.report.best.mark')) AS mean FROM saves WHERE key LIKE 'vpl-prac-%' AND json_valid(value) GROUP BY key`),
    all('SELECT users.name, users.created, users.seen, COALESCE(scores.points, 0) AS points, COALESCE(scores.marked, 0) AS marked, COALESCE(scores.hidden, 0) AS hidden FROM users LEFT JOIN scores ON scores.user = users.id ORDER BY users.created DESC LIMIT 100'),
    all('SELECT at, kind, place, text, about FROM notes ORDER BY at DESC LIMIT 50'),
    db.prepare('SELECT COUNT(*) AS n FROM live WHERE at > ?').bind(now - 270e3).first(),
  ]);
  return reply(200, { days, first, last, counts: counts.map((c) => [c.day, c.what, c.n]), before: before.n, joins: joins.map((j) => [j.day, j.n]), totals, work, people, notes, here: live.n });
}
