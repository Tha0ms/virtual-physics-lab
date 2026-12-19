// How many people are on the site. Each open page checks in every two minutes with a random number that it forgets when it closes.
// Nothing else is kept, and a number that stops checking in is deleted.
import { reply, ours, body } from '../lib/server.js';
const WINDOW = 270e3;

export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST' || !ours(req)) return reply(404, { ok: false });
  const b = await body(req, 200), now = Date.now();
  if (!b || typeof b.id !== 'string' || !/^[0-9a-f]{16}$/.test(b.id)) return reply(400, { ok: false });
  if (b.bye) { await env.DB.prepare('DELETE FROM live WHERE id = ?').bind(b.id).run(); return reply(200, { ok: true }); }
  await env.DB.batch([
    env.DB.prepare('DELETE FROM live WHERE at < ?').bind(now - WINDOW),
    env.DB.prepare('INSERT INTO live (id, at) SELECT ?1, ?2 WHERE (SELECT COUNT(*) FROM live) < 5000 ON CONFLICT (id) DO UPDATE SET at = ?2').bind(b.id, now),
  ]);
  const { here } = await env.DB.prepare('SELECT COUNT(*) AS here FROM live').bind().first();
  return reply(200, { here, google: env.GOOGLE_CLIENT_ID || null, email: !!env.PEPPER, community: env.COMMUNITY === 'on' });
}
