// Accounts. Google says who someone is, but is only asked for an anonymous id: never a name, an email address or a picture.
// What is stored: a scrambled copy of that id, the username they chose, and their saved work.
import { reply, ours, body, sha, random, googleId } from '../lib/server.js';

const DAY = 864e5, STAY = 60 * DAY, UNUSED = 548 * DAY; // signed in for 60 days; unused accounts go after 18 months
const KEY = /^vpl-(prac-[a-z0-9-]{1,40}|stats|nick|rivals|board|level|lefty)$/; // never a name, a class or a teacher's lists
const VALUE = 200e3, TOTAL = 3e6, ITEMS = 40, // Cloudflare's free plan allows 50 queries a request
  NEW_A_DAY = 500;
const NAME = /^[A-Za-z][A-Za-z0-9_]{2,19}$/, TAKEN = /^(admin|administrator|moderator|mod|staff|support|teacher|ohmwork\w*|official|google|aqa|ocr|edexcel|pearson)$/i;
const RUDE = /fuck|shit|cunt|bitch|wank|twat|bollock|bastard|slut|whore|nigg|faggot|paki|retard|rapist|nazi|hitler|penis|vagina|porn|dildo/;
const plain = (t) => t.toLowerCase().replace(/[01345_7]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' }[c] || ''));
const cookie = (v, age) => ({ 'set-cookie': `__Host-ohm=${v}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}` });

async function who(req, env) {
  const t = (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ohm=([0-9a-f]{64})(?:;|$)/)?.[1]; if (!t) return null;
  return env.DB.prepare('SELECT users.id, users.name, users.seen FROM sessions JOIN users ON users.id = sessions.user WHERE sessions.id = ? AND sessions.expires > ?').bind(await sha(t), Date.now()).first();
}

export async function onRequest({ request: req, env }) {
  const db = env.DB, now = Date.now();
  if (req.method === 'GET') {
    const me = await who(req, env); if (!me) return reply(401, { ok: false });
    if (now - me.seen > DAY) await db.prepare('UPDATE users SET seen = ? WHERE id = ?').bind(now, me.id).run();
    const { results } = await db.prepare('SELECT key, value, at FROM saves WHERE user = ?').bind(me.id).all();
    return reply(200, { name: me.name, now, saves: results.map((r) => [r.key, r.value, r.at]) });
  }
  if (req.method !== 'POST' || !ours(req)) return reply(404, { ok: false });
  const b = await body(req, 1.5e6); if (!b) return reply(400, { ok: false });

  if (b.do === 'signin') {
    const sub = await googleId(b.token, b.raw, env.GOOGLE_CLIENT_ID); if (!sub) return reply(403, { ok: false });
    const google = await sha(`ohmwork:${sub}`);
    let user = await db.prepare('SELECT id, name FROM users WHERE google = ?').bind(google).first();
    if (!user) {
      if (b.name === undefined) return reply(200, { fresh: true });
      const name = String(b.name).trim();
      if (b.old !== true) return reply(400, { why: 'age' });
      if (!NAME.test(name) || /\d{6}/.test(name)) return reply(400, { why: 'shape' });
      if (TAKEN.test(name) || RUDE.test(plain(name)) || RUDE.test(name.toLowerCase())) return reply(400, { why: 'choose' });
      if ((await db.prepare('SELECT COUNT(*) AS n FROM users WHERE created > ?').bind(now - DAY).first()).n >= NEW_A_DAY) return reply(429, { why: 'busy' });
      user = { id: random(), name };
      try { await db.prepare('INSERT INTO users (id, google, name, created, seen) VALUES (?, ?, ?, ?, ?)').bind(user.id, google, name, now, now).run(); } catch (e) {
        if (/UNIQUE/i.test(String(e?.message))) return reply(409, { why: 'taken' });
        throw e;
      }
    }
    const t = random(), old = 'SELECT id FROM users WHERE seen < ?';
    await db.batch([
      db.prepare('UPDATE users SET seen = ? WHERE id = ?').bind(now, user.id),
      db.prepare('INSERT INTO sessions (id, user, expires) VALUES (?, ?, ?)').bind(await sha(t), user.id, now + STAY),
      db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
      db.prepare(`DELETE FROM saves WHERE user IN (${old})`).bind(now - UNUSED),
      db.prepare(`DELETE FROM sessions WHERE user IN (${old})`).bind(now - UNUSED),
      db.prepare('DELETE FROM users WHERE seen < ?').bind(now - UNUSED),
    ]);
    return reply(200, { name: user.name }, cookie(t, STAY / 1000));
  }

  const me = await who(req, env); if (!me) return reply(401, { ok: false });
  if (b.do === 'save') {
    const items = Array.isArray(b.items) ? b.items : [];
    if (!items.length || items.length > ITEMS || !items.every((i) => Array.isArray(i) && KEY.test(i[0]) && typeof i[1] === 'string' && i[1].length <= VALUE && Number.isFinite(i[2]))) return reply(400, { ok: false });
    const { n, size } = await db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(value)), 0) AS size FROM saves WHERE user = ?').bind(me.id).first();
    if (n > 120 || size + items.reduce((t, i) => t + i[1].length, 0) > TOTAL) return reply(413, { ok: false });
    await db.batch(items.map(([k, v, at]) => db.prepare('INSERT INTO saves (user, key, value, at) VALUES (?, ?, ?, ?) ON CONFLICT (user, key) DO UPDATE SET value = excluded.value, at = excluded.at WHERE excluded.at >= saves.at').bind(me.id, k, v, Math.min(now, Math.max(0, Math.round(at))))));
    return reply(200, { ok: true });
  }
  if (b.do === 'signout') {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha(req.headers.get('cookie').match(/__Host-ohm=([0-9a-f]{64})/)[1])).run();
    return reply(200, { ok: true }, cookie('', 0));
  }
  if (b.do === 'delete') {
    await db.batch(['saves', 'sessions'].map((t) => db.prepare(`DELETE FROM ${t} WHERE user = ?`).bind(me.id)).concat(db.prepare('DELETE FROM users WHERE id = ?').bind(me.id)));
    return reply(200, { ok: true }, cookie('', 0));
  }
  return reply(400, { ok: false });
}
