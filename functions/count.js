// Adds one to today's totals when the site is opened or a practical is started. No ids, no visitors' IP addresses, nothing stored on the device.
// The owner's own visits are left out.
import { reply, ours, body, fromOwner } from '../lib/server.js';
import { count, label, today } from '../lib/count.js';
import { ALL_IDS } from '../site/js/practicals/specs.js';

export async function onRequest({ request: req, env }) {
  if (req.method !== 'POST' || !ours(req)) return reply(404, { ok: false });
  const b = await body(req, 300), db = env.DB; if (!b) return reply(400, { ok: false });
  if (await fromOwner(req, env)) return reply(200, { ok: true });
  if (b.visit) {
    const so = await db.prepare("SELECT n FROM counts WHERE day = ? AND what = 'visit'").bind(today()).first();
    if (so?.n > 20000) return reply(200, { ok: true }); // leave room for saving work
    await count(db, 'visit', `from:${await label(db, b.from)}`, `on:${['phone', 'tablet', 'computer'].includes(b.on) ? b.on : 'computer'}`);
  } else if (ALL_IDS.includes(b.open)) await count(db, `${b.read ? 'read' : b.watch ? 'watch' : 'do'}:${b.open}`);
  else if (['sandbox', 'race', 'leaderboard', 'account', 'revise', 'fault', 'mystery', 'exam'].includes(b.see)) await count(db, `see:${b.see}`);
  else return reply(400, { ok: false });
  return reply(200, { ok: true });
}
