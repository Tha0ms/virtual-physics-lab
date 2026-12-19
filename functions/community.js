// Labs that students choose to share. Nothing is shown until the owner has approved it, and there are no comments or messages.
// Every lab is rebuilt by site/js/bench.js, so only known apparatus and plain settings are ever stored.
import { reply, ours, body, who, random, isOwner } from '../lib/server.js';
import { rude, personal, contact } from '../lib/words.js';
import { cleanBench, kindsIn } from '../site/js/bench.js';
import { TOPICS } from '../site/js/practicals/specs.js';

const DAY = 864e5, A_DAY = 3, EACH = 20, PAGE = 24, FLAGS = 3, ID = /^[0-9a-f]{16}$/, WHY = ['rude', 'personal', 'unsafe', 'other'];
const neat = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '');
const COLS = "posts.id, posts.title, posts.about, posts.topic, posts.kinds, posts.likes, posts.opens, posts.at, users.name AS by";

export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST' || !ours(req)) return reply(404, { ok: false });
  const b = await body(req, 60000), db = env.DB; if (!b) return reply(400, { ok: false });
  const owner = await isOwner(req, env); if (env.COMMUNITY !== 'on' && !owner) return reply(404, { ok: false });
  const me = await who(req, env), now = Date.now(), all = async (q, ...a) => (await db.prepare(q).bind(...a).all()).results;

  if (b.do === 'list') {
    const order = b.sort === 'top' ? 'posts.likes DESC, posts.at DESC' : 'posts.at DESC', topic = TOPICS.includes(b.topic) ? b.topic : null, skip = Number.isInteger(b.skip) && b.skip > 0 && b.skip < 2000 ? b.skip : 0;
    const rows = await all(`SELECT ${COLS} FROM posts JOIN users ON users.id = posts.user WHERE posts.status = 'live' AND (?1 IS NULL OR posts.topic = ?1) ORDER BY ${order} LIMIT ${PAGE + 1} OFFSET ?2`, topic, skip);
    const liked = me ? (await all("SELECT post FROM votes WHERE user = ? AND kind = 'like'", me.id)).map((x) => x.post) : [], mine = me && !skip ? await all(`SELECT ${COLS}, posts.status FROM posts JOIN users ON users.id = posts.user WHERE posts.user = ? ORDER BY posts.at DESC`, me.id) : [];
    return reply(200, { posts: rows.slice(0, PAGE), more: rows.length > PAGE, liked, mine });
  }
  if (b.do === 'open') {
    if (!ID.test(b.id)) return reply(404, { ok: false });
    const p = await db.prepare(`SELECT ${COLS}, posts.bench, posts.status, posts.user FROM posts JOIN users ON users.id = posts.user WHERE posts.id = ?`).bind(b.id).first();
    if (!p || (p.status !== 'live' && !owner && p.user !== me?.id)) return reply(404, { ok: false });
    if (p.status === 'live') await db.prepare('UPDATE posts SET opens = opens + 1 WHERE id = ?').bind(p.id).run();
    return reply(200, { id: p.id, title: p.title, about: p.about, by: p.by, bench: JSON.parse(p.bench) });
  }
  if (owner && ['waiting', 'approve', 'reject'].includes(b.do)) {
    if (b.do === 'waiting') return reply(200, { posts: await all(`SELECT ${COLS}, posts.status, (SELECT GROUP_CONCAT(why) FROM votes WHERE post = posts.id AND kind = 'flag') AS flags FROM posts JOIN users ON users.id = posts.user WHERE posts.status <> 'live' OR EXISTS (SELECT 1 FROM votes WHERE post = posts.id AND kind = 'flag') ORDER BY posts.at LIMIT 50`) });
    if (!ID.test(b.id)) return reply(404, { ok: false });
    await db.batch(b.do === 'approve' ? [db.prepare("UPDATE posts SET status = 'live' WHERE id = ?").bind(b.id), db.prepare("DELETE FROM votes WHERE post = ? AND kind = 'flag'").bind(b.id)] : [db.prepare('DELETE FROM posts WHERE id = ?').bind(b.id), db.prepare('DELETE FROM votes WHERE post = ?').bind(b.id)]);
    return reply(200, { ok: true });
  }
  if (!me) return reply(401, { ok: false });
  if (b.do === 'share') {
    const title = neat(b.title, 60), about = neat(b.about, 240), words = `${title} ${about}`, bench = cleanBench(b.bench);
    if (title.length < 3) return reply(400, { why: 'title' });
    if (!bench || bench.items.length < 2) return reply(400, { why: 'bench' });
    if (rude(words)) return reply(400, { why: 'rude' });
    if (personal(words) || contact(words)) return reply(400, { why: 'contact' });
    const n = await db.prepare('SELECT COUNT(*) AS n, COALESCE(SUM(at > ?), 0) AS today FROM posts WHERE user = ?').bind(now - DAY, me.id).first(); if (n.today >= A_DAY || n.n >= EACH) return reply(429, { why: n.n >= EACH ? 'full' : 'busy' });
    const text = JSON.stringify(bench); if (text.length > 40000) return reply(413, { why: 'bench' });
    await db.prepare('INSERT INTO posts (id, user, title, about, topic, bench, kinds, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').bind(random().slice(0, 16), me.id, title, about, TOPICS.includes(b.topic) ? b.topic : 'Other', text, kindsIn(bench).slice(0, 6).join(), now).run();
    return reply(200, { ok: true });
  }
  if (!ID.test(b.id)) return reply(404, { ok: false });
  if (b.do === 'remove') {
    if (!await db.prepare('SELECT 1 AS yes FROM posts WHERE id = ? AND user = ?').bind(b.id, me.id).first()) return reply(404, { ok: false });
    await db.batch([db.prepare('DELETE FROM posts WHERE id = ?').bind(b.id), db.prepare('DELETE FROM votes WHERE post = ?').bind(b.id)]); return reply(200, { ok: true });
  }
  const post = await db.prepare("SELECT user FROM posts WHERE id = ? AND status = 'live'").bind(b.id).first(); if (!post) return reply(404, { ok: false });
  if (b.do === 'like') {
    if (post.user === me.id) return reply(400, { why: 'own' });
    await db.batch([b.on ? db.prepare("INSERT OR IGNORE INTO votes (post, user, kind) VALUES (?, ?, 'like')").bind(b.id, me.id) : db.prepare("DELETE FROM votes WHERE post = ? AND user = ? AND kind = 'like'").bind(b.id, me.id), db.prepare("UPDATE posts SET likes = (SELECT COUNT(*) FROM votes WHERE post = ?1 AND kind = 'like') WHERE id = ?1").bind(b.id)]);
    return reply(200, { ok: true });
  }
  if (b.do === 'report') {
    await db.batch([db.prepare("INSERT OR IGNORE INTO votes (post, user, kind, why) VALUES (?, ?, 'flag', ?)").bind(b.id, me.id, WHY.includes(b.why) ? b.why : 'other'), db.prepare(`UPDATE posts SET status = 'held' WHERE id = ?1 AND (SELECT COUNT(*) FROM votes WHERE post = ?1 AND kind = 'flag') >= ${FLAGS}`).bind(b.id)]);
    return reply(200, { ok: true });
  }
  return reply(400, { ok: false });
}
