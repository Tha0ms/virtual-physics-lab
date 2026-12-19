// Accounts, with Google or with an email address and password.
// Google is only asked for an anonymous id: never a name, an email address or a picture.
// Email addresses and passwords are scrambled in the browser before they are sent (see online.js), and again here with a secret
// that isn't in the database. So neither is ever seen or stored, and no email can be sent: a recovery code resets a password.
import { reply, ours, body, sha, seal, random, googleId, who, token } from '../lib/server.js';
import { score } from '../lib/score.js';
import { count, label } from '../lib/count.js';

const DAY = 864e5, STAY = 60 * DAY, UNUSED = 548 * DAY; // signed in for 60 days; unused accounts go after 18 months
const KEY = /^vpl-(prac-[a-z0-9-]{1,40}|stats|rivals|cards|board|level|lefty)$/; // never a name, a class or a teacher's lists
const VALUE = 200e3, TOTAL = 3e6, ITEMS = 40, // Cloudflare's free plan allows 50 queries a request
  NEW_A_DAY = 500;
const NAME = /^[A-Za-z][A-Za-z0-9_]{2,19}$/, TAKEN = /^(admin|administrator|moderator|mod|staff|support|teacher|ohmwork\w*|official|guest|google|aqa|ocr|edexcel|pearson)$/i;
const RUDE = /fuck|shit|cunt|bitch|wank|twat|bollock|bastard|slut|whore|nigg|faggot|paki|retard|rapist|nazi|hitler|penis|vagina|porn|dildo/;
const plain = (t) => t.toLowerCase().replace(/[01345_7]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't' }[c] || ''));
const cookie = (v, age) => ({ 'set-cookie': `__Host-ohm=${v}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${age}` });

const MADE = /^[0-9a-f]{64}$/, TRIES = 10, WAIT = 15 * 6e4, LETTERS = 'ABCDEFGHJKMNPQRSTVWXYZ23456789';
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((x, i) => (i && i % 4 === 0 ? '-' : '') + LETTERS[x % LETTERS.length]).join('');
const bare = (c) => String(c).toUpperCase().replace(/[^A-Z0-9]/g, '');

/** Make an account, or say what is wrong with the username. key: what makes this person unique. */
async function create(db, key, b, now) {
  const name = String(b.name ?? '').trim();
  if (b.old !== true) return { why: 'age' };
  if (!NAME.test(name) || /\d{6}/.test(name)) return { why: 'shape' };
  if (TAKEN.test(name) || RUDE.test(plain(name)) || RUDE.test(name.toLowerCase())) return { why: 'choose' };
  if ((await db.prepare('SELECT COUNT(*) AS n FROM users WHERE created > ?').bind(now - DAY).first()).n >= NEW_A_DAY) return { why: 'busy' };
  const user = { id: random(), name };
  try { await db.prepare('INSERT INTO users (id, google, name, created, seen) VALUES (?, ?, ?, ?, ?)').bind(user.id, key, name, now, now).run(); } catch (e) {
    if (/UNIQUE/i.test(String(e?.message))) return { why: /google/i.test(String(e.message)) ? 'exists' : 'taken' };
    throw e;
  }
  await count(db, `joined:${await label(db, b.from)}`); // a total, not linked to the account
  return { user };
}
const STATUS = { age: 400, shape: 400, choose: 400, busy: 429, taken: 409, exists: 409 };

/** Sign this browser in, and clear out old sessions and unused accounts. */
async function enter(db, user, now, extra = {}) {
  const t = random(), old = 'SELECT id FROM users WHERE seen < ?', gone = now - UNUSED;
  await db.batch([
    db.prepare('UPDATE users SET seen = ? WHERE id = ?').bind(now, user.id),
    db.prepare('INSERT INTO sessions (id, user, expires) VALUES (?, ?, ?)').bind(await sha(t), user.id, now + STAY),
    db.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    ...['saves', 'sessions', 'logins', 'scores'].map((x) => db.prepare(`DELETE FROM ${x} WHERE user IN (${old})`).bind(gone)),
    db.prepare('DELETE FROM users WHERE seen < ?').bind(gone),
  ]);
  return reply(200, { name: user.name, ...extra }, cookie(t, STAY / 1000));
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
      const made = await create(db, google, b, now); if (made.why) return reply(STATUS[made.why], { why: made.why });
      user = made.user;
    }
    return enter(db, user, now);
  }

  if (['join', 'login', 'reset'].includes(b.do)) {
    if (!env.PEPPER) return reply(404, { ok: false });
    if (!MADE.test(b.who) || !MADE.test(b.key)) return reply(400, { ok: false });
    const id = await seal(env.PEPPER, `email:${b.who}`), lock = (salt, t) => seal(env.PEPPER, `${salt}:${t}`);
    if (b.do === 'join') {
      const made = await create(db, `email:${id}`, b, now); if (made.why) return reply(STATUS[made.why], { why: made.why });
      const salt = random(), code = newCode();
      await db.prepare('INSERT OR REPLACE INTO logins (id, user, salt, pass, code) VALUES (?, ?, ?, ?, ?)').bind(id, made.user.id, salt, await lock(salt, b.key), await lock(salt, bare(code))).run();
      return enter(db, made.user, now, { code });
    }
    const l = await db.prepare('SELECT logins.user AS id, logins.salt, logins.pass, logins.code, logins.fails, logins.until, users.name FROM logins JOIN users ON users.id = logins.user WHERE logins.id = ?').bind(id).first();
    if (!l) return reply(403, { why: 'wrong' });
    if (l.fails >= TRIES && l.until > now) return reply(429, { why: 'wait' });
    const right = b.do === 'login' ? await lock(l.salt, b.key) === l.pass : await lock(l.salt, bare(b.code)) === l.code;
    if (!right) {
      await db.prepare('UPDATE logins SET fails = CASE WHEN until > ?1 THEN fails + 1 ELSE 1 END, until = ?2 WHERE id = ?3').bind(now, now + WAIT, id).run();
      return reply(403, { why: 'wrong' });
    }
    if (b.do === 'login') { if (l.fails) await db.prepare('UPDATE logins SET fails = 0, until = 0 WHERE id = ?').bind(id).run(); return enter(db, l, now); }
    const salt = random(), code = newCode(); // a used code is replaced, and everywhere else is signed out
    await db.batch([
      db.prepare('UPDATE logins SET salt = ?, pass = ?, code = ?, fails = 0, until = 0 WHERE id = ?').bind(salt, await lock(salt, b.key), await lock(salt, bare(code)), id),
      db.prepare('DELETE FROM sessions WHERE user = ?').bind(l.id),
    ]);
    return enter(db, l, now, { code });
  }

  const me = await who(req, env); if (!me) return reply(401, { ok: false });
  if (b.do === 'save') {
    const items = Array.isArray(b.items) ? b.items : [];
    if (!items.length || items.length > ITEMS || !items.every((i) => Array.isArray(i) && KEY.test(i[0]) && typeof i[1] === 'string' && i[1].length <= VALUE && Number.isFinite(i[2]))) return reply(400, { ok: false });
    const { n, size } = await db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(LENGTH(value)), 0) AS size FROM saves WHERE user = ?').bind(me.id).first();
    if (n > 120 || size + items.reduce((t, i) => t + i[1].length, 0) > TOTAL) return reply(413, { ok: false });
    await db.batch(items.map(([k, v, at]) => db.prepare('INSERT INTO saves (user, key, value, at) VALUES (?, ?, ?, ?) ON CONFLICT (user, key) DO UPDATE SET value = excluded.value, at = excluded.at WHERE excluded.at >= saves.at').bind(me.id, k, v, Math.min(now, Math.max(0, Math.round(at))))));
    if (items.some((i) => i[0] === 'vpl-stats' || i[0].startsWith('vpl-prac-'))) await score(db, me.id);
    return reply(200, { ok: true });
  }
  if (b.do === 'hide') {
    await db.prepare('INSERT INTO scores (user, hidden) VALUES (?1, ?2) ON CONFLICT (user) DO UPDATE SET hidden = ?2').bind(me.id, b.hidden ? 1 : 0).run();
    return reply(200, { ok: true });
  }
  if (b.do === 'signout') {
    await db.prepare('DELETE FROM sessions WHERE id = ?').bind(await sha(token(req))).run();
    return reply(200, { ok: true }, cookie('', 0));
  }
  if (b.do === 'delete') {
    await db.batch(['saves', 'sessions', 'logins', 'scores'].map((t) => db.prepare(`DELETE FROM ${t} WHERE user = ?`).bind(me.id)).concat(db.prepare('DELETE FROM users WHERE id = ?').bind(me.id)));
    return reply(200, { ok: true }, cookie('', 0));
  }
  return reply(400, { ok: false });
}
