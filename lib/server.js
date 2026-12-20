// Shared by the functions: replies, who may call, and checking a Google sign-in.
export const reply = (status, body, headers = {}) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });

/** Only pages on this same site may send anything here. */
export function ours(req) {
  const from = req.headers.get('origin');
  return from === new URL(req.url).origin || ((!from || from === 'null') && req.headers.get('sec-fetch-site') === 'same-origin'); // some browsers hide the origin
}
/** The JSON that was sent, or null if it is too long or isn't JSON. */
export async function body(req, max) {
  if (+(req.headers.get('content-length') || 0) > max * 2) return null;
  const raw = await req.text(); if (raw.length > max) return null;
  try { const v = JSON.parse(raw); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; }
}
export const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
export const sha = async (t) => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
/** A scramble that can't be repeated or guessed at without the server's own secret. */
export async function seal(secret, t) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(t)));
}
export const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));

/** The sign-in this browser is holding, if any. */
export const token = (req) => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ohm=([0-9a-f]{64})(?:;|$)/)?.[1];
/** Who is signed in, or null. */
export async function who(req, env) {
  const t = token(req); if (!t) return null;
  return env.DB.prepare('SELECT users.id, users.name, users.seen FROM sessions JOIN users ON users.id = sessions.user WHERE sessions.id = ? AND sessions.expires > ?').bind(await sha(t), Date.now()).first();
}

/** The owner's own sign-in, which is separate from a student's account (see functions/admin.js). */
export const OWNER = '@owner';
export const ownerToken = (req) => (req.headers.get('cookie') || '').match(/(?:^|;\s*)__Host-ohm-owner=([0-9a-f]{64})(?:;|$)/)?.[1];
export async function isOwner(req, env) {
  const t = ownerToken(req); if (!t) return false;
  return !!await env.DB.prepare('SELECT 1 AS yes FROM sessions WHERE id = ? AND user = ? AND expires > ?').bind(await sha(t), OWNER, Date.now()).first();
}

/** The owner's own visits are not counted. When they open their page we keep a scramble of the connection they are on, and nobody else's.
    A home connection keeps the first half of an IPv6 address while the rest changes, so only that half is used. */
const line = (req) => { const ip = req.headers.get('cf-connecting-ip') || ''; if (!ip.includes(':')) return ip; const [a, b] = ip.toLowerCase().split('::'), l = a.split(':'), r = b ? b.split(':') : []; return [...l, ...Array(ip.includes('::') ? Math.max(0, 8 - l.length - r.length) : 0).fill('0'), ...r].slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':'); };
const KEEP = 60 * 864e5;
export async function rememberOwner(req, env) {
  const l = line(req); if (!l || !env.PEPPER) return false;
  await env.DB.batch([env.DB.prepare('DELETE FROM mine WHERE at < ?').bind(Date.now() - KEEP), env.DB.prepare('INSERT INTO mine (line, at) VALUES (?1, ?2) ON CONFLICT (line) DO UPDATE SET at = ?2').bind(await seal(env.PEPPER, `line:${l}`), Date.now())]);
  return true;
}
/** Is this the owner, by their sign-in or the connection they are on? Anyone else's address is compared and forgotten. */
export async function fromOwner(req, env) {
  if (await isOwner(req, env)) return true;
  const l = line(req); if (!l || !env.PEPPER) return false;
  return !!await env.DB.prepare('SELECT 1 AS yes FROM mine WHERE line = ? AND at > ?').bind(await seal(env.PEPPER, `line:${l}`), Date.now() - KEEP).first();
}

let keys = { at: 0, list: [] };
async function googleKey(kid) {
  const find = () => keys.list.find((k) => k.kid === kid && k.kty === 'RSA');
  if (Date.now() - keys.at > 36e5 || (!find() && Date.now() - keys.at > 6e4)) {
    const r = await fetch('https://www.googleapis.com/oauth2/v3/certs'); if (!r.ok) throw new Error('Google keys unavailable');
    keys = { at: Date.now(), list: (await r.json()).keys || [] };
  }
  return find();
}
const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const json = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));
/** What Google says about this person, if the token is genuine, meant for this site, current, and asked for by this browser. Otherwise null. */
export async function googleClaims(token, raw, client) {
  const p = typeof token === 'string' && token.length < 4000 ? token.split('.') : [];
  if (p.length !== 3 || !client || typeof raw !== 'string' || !/^[0-9a-f]{64}$/.test(raw)) return null;
  let head, claims, sig; try { head = json(p[0]); claims = json(p[1]); sig = bytes(p[2]); } catch { return null; }
  if (head?.alg !== 'RS256') return null;
  const jwk = await googleKey(head.kid); if (!jwk) return null;
  const key = await crypto.subtle.importKey('jwk', { kty: 'RSA', n: jwk.n, e: jwk.e }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, sig, new TextEncoder().encode(`${p[0]}.${p[1]}`))) return null;
  const now = Date.now() / 1000;
  const good = ['https://accounts.google.com', 'accounts.google.com'].includes(claims.iss) && claims.aud === client && claims.exp > now - 30 && claims.iat < now + 300 && claims.nonce === await sha(raw) && typeof claims.sub === 'string' && claims.sub;
  return good ? claims : null;
}
/** Google's lasting id for this person, or null. */
export const googleId = async (...a) => (await googleClaims(...a))?.sub || null;
