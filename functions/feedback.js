// A small private inbox for the feedback box: a Cloudflare Pages Function at /feedback, with a D1 database.
// It only takes notes in. There is no way to read them from the web: the owner reads them with
//   npx wrangler d1 execute ohmwork-notes --remote --command "SELECT * FROM notes ORDER BY at DESC"
// Nothing about the sender is stored: no IP address, no browser fingerprint.
const KINDS = ['bug', 'idea', 'confusing', 'physics'], A_DAY = 300;
const personal = (t) => /[\w.+-]+@[\w-]+\.\w/.test(t) || /(?:\+?\d[\s-]?){10,}/.test(t);
const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });

export async function onRequest({ request: req, env }) {
  const from = req.headers.get('origin'), ours = from === new URL(req.url).origin || ((!from || from === 'null') && req.headers.get('sec-fetch-site') === 'same-origin'); // some browsers hide the origin
  if (req.method !== 'POST' || !ours) return reply(404, { ok: false });
  if (+(req.headers.get('content-length') || 0) > 20000) return reply(413, { ok: false });
  const raw = await req.text(); if (raw.length > 8000) return reply(413, { ok: false });
  let n; try { n = JSON.parse(raw); } catch { return reply(400, { ok: false }); }
  const line = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : ''), text = line(n?.text, 3000);
  if (!text || !KINDS.includes(n.kind)) return reply(400, { ok: false });
  if (personal(text)) return reply(422, { ok: false, why: 'personal' });
  const now = Date.now(), { count } = await env.DB.prepare('SELECT COUNT(*) AS count FROM notes WHERE at > ?').bind(now - 864e5).first();
  if (count >= A_DAY) return reply(429, { ok: false });
  await env.DB.prepare('DELETE FROM notes WHERE at < ?').bind(now - 365 * 864e5).run(); // kept for a year at most
  await env.DB.prepare('INSERT INTO notes (at, kind, place, text, about) VALUES (?, ?, ?, ?, ?)').bind(now, n.kind, line(n.where, 120), text, line(n.about, 1500)).run();
  return reply(200, { ok: true });
}
