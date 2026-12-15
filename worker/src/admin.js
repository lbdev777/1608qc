/* 1608 / Administration (Worker PRIVÉ, séparé du Worker public) : commandes, statistiques de visite et état du système dans une seule page.
   Protection en 3 couches : Cloudflare Access devant le nom de domaine + vérification du jeton Access dans le code
   (signature RS256, expiration, audience, émetteur) + liste blanche de courriels. Sans configuration complète : tout est refusé. */
const STATUSES = ['Commande reçue','Total confirmé','Payé (Interac)','En production','Expédié','Livré','Annulé'];
const te = new TextEncoder(), td = new TextDecoder();
const nowIso = () => new Date().toISOString();
const CTRL = new RegExp('[\\u0000-\\u001F\\u007F\\u200B-\\u200F\\u2028\\u2029\\uFEFF]', 'g');
const clean = (v, max) => typeof v === 'string' ? v.normalize('NFC').replace(CTRL, ' ').replace(/\s+/g, ' ').trim().slice(0, max) : '';
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const b64url = s => unb64(s.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(s.length / 4) * 4, '='));
const SEC = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'x-frame-options': 'DENY',
  'strict-transport-security': 'max-age=31536000; includeSubDomains', 'x-robots-tag': 'noindex, nofollow',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'" };
const send = (body, status, type) => new Response(body, { status, headers: { ...SEC, 'content-type': type } });
const json = (d, s = 200) => send(JSON.stringify(d), s, 'application/json; charset=utf-8');

async function piiKey(env) { const raw = unb64(env.PII_KEY || ''); if (raw.length !== 32) throw new Error('clé invalide'); return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']); }
async function decryptPII(env, s) { const [iv, ct] = s.split('.'); return JSON.parse(td.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await piiKey(env), unb64(ct)))); }
let jwks = { at: 0, keys: null };
async function getJwks(env) {
  if (jwks.keys && Date.now() - jwks.at < 3600e3) return jwks.keys;
  const r = await fetch(`https://${env.ACCESS_TEAM_DOMAIN}/cdn-cgi/access/certs`);
  if (!r.ok) throw new Error('jwks'); jwks = { at: Date.now(), keys: (await r.json()).keys || [] }; return jwks.keys;
}
export async function verifyAccess(req, env) {
  const emails = String(env.ADMIN_EMAILS || '').toLowerCase().split(',').map(x => x.trim()).filter(Boolean);
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD || !emails.length) return { configured: false };
  const tok = req.headers.get('cf-access-jwt-assertion');
  if (!tok) return { configured: true, ok: false };
  try {
    const [h, p, s] = tok.split('.');
    const head = JSON.parse(td.decode(b64url(h))), pay = JSON.parse(td.decode(b64url(p)));
    if (head.alg !== 'RS256') return { configured: true, ok: false };
    const jwk = (await getJwks(env)).find(k => k.kid === head.kid);
    if (!jwk) return { configured: true, ok: false };
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    const good = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, b64url(s), te.encode(h + '.' + p));
    const aud = Array.isArray(pay.aud) ? pay.aud : [pay.aud];
    const ok = good && pay.exp * 1000 > Date.now() && pay.iss === `https://${env.ACCESS_TEAM_DOMAIN}` && aud.includes(env.ACCESS_AUD) && emails.includes(String(pay.email || '').toLowerCase());
    return { configured: true, ok, email: pay.email };
  } catch (_) { return { configured: true, ok: false }; }
}

const RANGES = { '24h': 864e5, '7d': 7 * 864e5, '30d': 30 * 864e5 };
const OWNER_CITY = 'Rimouski'; // les visites du propriétaire : masquées par défaut dans les chiffres et les parcours (?moi=1 pour les voir)
// char(67,65) = 'CA' : seules les visites du Canada comptent (la boutique ne livre qu'au Canada ; ailleurs, ce sont surtout des robots).
export async function stats(env, range, now = Date.now(), mine = false) {
  const ms = RANGES[range] || RANGES['24h'];
  const since = new Date(now - ms).toISOString(), prevSince = new Date(now - 2 * ms).toISOString(), liveSince = new Date(now - 300e3).toISOString();
  const q = (sql, ...a) => env.DB.prepare(mine ? sql : sql.replace('country=char(67,65) AND', "country=char(67,65) AND ifnull(city,'')<>'" + OWNER_CITY + "' AND")).bind(...a);
  const one = async (sql, ...a) => (await q(sql, ...a).first()) || {};
  const all = async (sql, ...a) => (await q(sql, ...a).all()).results || [];
  const cut = range === '24h' ? 13 : 10;
  const [s, ps, live, ord, pord, pages, locs, devs, refs, prods, fun, ser, oser, lp, op, pser, sser] = await Promise.all([
    one('SELECT COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=?', since),
    one('SELECT COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=? AND ts<?', prevSince, since),
    one('SELECT COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=?', liveSince),
    one("SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM orders WHERE created_at>=? AND status<>'Annulé'", since),
    one("SELECT COUNT(*) n, COALESCE(SUM(total),0) s FROM orders WHERE created_at>=? AND created_at<? AND status<>'Annulé'", prevSince, since),
    all("SELECT path, COUNT(*) c FROM hits WHERE country=char(67,65) AND ts>=? AND type='pageview' AND path IS NOT NULL GROUP BY path ORDER BY c DESC LIMIT 8", since),
    all('SELECT city, country, COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=? AND city IS NOT NULL GROUP BY city, country ORDER BY c DESC LIMIT 6', since),
    all('SELECT device, COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=? GROUP BY device ORDER BY c DESC', since),
    all("SELECT ref, COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=? AND ref IS NOT NULL AND ref<>'' GROUP BY ref ORDER BY c DESC LIMIT 6", since),
    all("SELECT product, COUNT(*) c FROM hits WHERE country=char(67,65) AND ts>=? AND type='product' AND product IS NOT NULL GROUP BY product ORDER BY c DESC LIMIT 6", since),
    all('SELECT type, COUNT(DISTINCT sid) c FROM hits WHERE country=char(67,65) AND ts>=? GROUP BY type', since),
    all(`SELECT substr(ts,1,${cut}) b, COUNT(DISTINCT sid) v FROM hits WHERE country=char(67,65) AND ts>=? GROUP BY b ORDER BY b`, since),
    all(`SELECT substr(created_at,1,${cut}) b, COUNT(*) v FROM orders WHERE created_at>=? AND status<>'Annulé' GROUP BY b`, since),
    all('SELECT lat, lon, city FROM hits WHERE country=char(67,65) AND ts>=? AND lat IS NOT NULL GROUP BY sid LIMIT 200', liveSince),
    all("SELECT lat, lon, city, ts FROM hits WHERE country=char(67,65) AND ts>=? AND type='purchase' AND lat IS NOT NULL ORDER BY ts DESC LIMIT 40", since),
    all('SELECT substr(ts,1,' + cut + ') b, COUNT(DISTINCT sid) v FROM hits WHERE country=char(67,65) AND ts>=? AND ts<? GROUP BY b ORDER BY b', prevSince, since),
    all("SELECT substr(created_at,1," + cut + ") b, COUNT(*) v, COALESCE(SUM(total),0) s FROM orders WHERE created_at>=? AND status<>'Annulé' GROUP BY b", prevSince)
  ]);
  return { range, sessions: s.c || 0, live: live.c || 0, orders: ord.n || 0, sales: ord.s || 0, prev: { sessions: ps.c || 0, orders: pord.n || 0, sales: pord.s || 0 },
    pages, locations: locs, devices: devs, refs, products: prods, funnel: Object.fromEntries(fun.map(f => [f.type, f.c])), series: ser, orderSeries: oser, livePoints: lp, orderPoints: op, prevSeries: pser, salesSeries: sser };
}

export async function system(env) {
  const q = (sql, ...a) => env.DB.prepare(sql).bind(...a);
  const one = async (sql, ...a) => (await q(sql, ...a).first()) || {};
  const all = async (sql, ...a) => (await q(sql, ...a).all()).results || [];
  const [byStatus, counter, notif, errors, hits, events] = await Promise.all([
    all('SELECT status, COUNT(*) c, COALESCE(SUM(total),0) s FROM orders GROUP BY status'),
    one("SELECT n FROM counter WHERE name='order'"),
    one('SELECT COUNT(*) total, COALESCE(SUM(sent_at IS NULL),0) pending, MAX(sent_at) last_sent FROM notifications'),
    all('SELECT order_id, last_error, last_try FROM notifications WHERE last_error IS NOT NULL ORDER BY last_try DESC LIMIT 5'),
    one('SELECT COUNT(*) c, MIN(ts) first, MAX(ts) last FROM hits'),
    all('SELECT order_id, at, type, note FROM events ORDER BY at DESC LIMIT 30')
  ]);
  return { byStatus, nextNumber: (counter.n || 0) + 1, notifications: { ...notif, errors }, hits, events };
}

// Parcours par session (identifiant d'onglet anonyme) : quand, d'où, quelles pages, jusqu'à quelle étape. Canada seulement.
export async function sessions(env, range, now = Date.now(), mine = false) {
  const since = new Date(now - (RANGES[range] || RANGES['7d'])).toISOString();
  const rows = (await env.DB.prepare('SELECT ts, sid, type, path, ref, product, device, city, region, country FROM hits WHERE ts>=? ORDER BY ts DESC LIMIT 4000').bind(since).all()).results || [];
  const by = new Map(), foreign = new Set(), own = new Set();
  for (const r of rows) {
    if (r.country !== 'CA') { foreign.add(r.sid); continue; }
    if (r.city === OWNER_CITY) { own.add(r.sid); if (!mine) continue; }
    let s = by.get(r.sid); if (!s) by.set(r.sid, s = { sid: r.sid, first: r.ts, last: r.ts, city: r.city, region: r.region, device: r.device, ref: '', events: [] });
    s.first = r.ts; if (r.ref) s.ref = r.ref; if (!s.city && r.city) s.city = r.city;
    s.events.unshift({ t: r.ts, type: r.type, path: r.path, product: r.product });
  }
  return { range: RANGES[range] ? range : '7d', sessions: [...by.values()].slice(0, 300), foreign: foreign.size, own: own.size, ownCity: OWNER_CITY };
}

async function api(req, env, url, auth) {
  const origin = req.headers.get('origin');
  if (req.method !== 'GET' && origin !== url.origin) return json({ error: 'Origine refusée.' }, 403);
  const parts = url.pathname.replace(/^\/api\/admin\//, '').split('/').filter(Boolean);
  if (req.method === 'GET' && parts[0] === 'orders' && !parts[1]) {
    const rows = (await env.DB.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 300').all()).results || [];
    const notes = (await env.DB.prepare('SELECT order_id, SUM(sent_at IS NULL) pending, MAX(last_error) err FROM notifications GROUP BY order_id').all()).results || [];
    const nm = Object.fromEntries(notes.map(n => [n.order_id, n]));
    const out = [];
    for (const o of rows) {
      let customer; try { customer = await decryptPII(env, o.pii_enc); } catch (_) { customer = { error: 'Déchiffrement impossible' }; }
      out.push({ id: o.id, created_at: o.created_at, status: o.status, items: JSON.parse(o.items_json), subtotal: o.subtotal, discount: o.discount, total: o.total, customer, note: o.admin_note, notify_pending: nm[o.id]?.pending || 0, notify_error: nm[o.id]?.err || null });
    }
    return json({ orders: out, statuses: STATUSES, me: auth.email });
  }
  if (req.method === 'POST' && parts[0] === 'orders' && parts[1] && parts[2] === 'status') {
    if (!/^application\/json/i.test(req.headers.get('content-type') || '')) return json({ error: 'Type invalide.' }, 415);
    let b; try { b = await req.json(); } catch (_) { return json({ error: 'JSON invalide.' }, 400); }
    if (!STATUSES.includes(b.status)) return json({ error: 'Statut invalide.' }, 400);
    const note = clean(b.note, 500), at = nowIso(), id = clean(parts[1], 20);
    const r = await env.DB.batch([
      env.DB.prepare("UPDATE orders SET status=?, updated_at=?, admin_note=CASE WHEN ?<>'' THEN ? ELSE admin_note END WHERE id=?").bind(b.status, at, note, note, id),
      env.DB.prepare('INSERT INTO events(order_id,at,type,note) SELECT id,?,?,? FROM orders WHERE id=?').bind(at, 'statut → ' + b.status, (auth.email || '') + (note ? ' · ' + note : ''), id)
    ]);
    if (!r[0].meta || r[0].meta.changes !== 1) return json({ error: 'Commande introuvable.' }, 404);
    return json({ ok: true });
  }
  const mine = url.searchParams.get('moi') === '1';
  if (req.method === 'GET' && parts[0] === 'stats') return json(await stats(env, url.searchParams.get('range'), Date.now(), mine));
  if (req.method === 'GET' && parts[0] === 'sessions') return json(await sessions(env, url.searchParams.get('range'), Date.now(), mine));
  if (req.method === 'GET' && parts[0] === 'system') return json({ ...(await system(env)), me: auth.email });
  return json({ error: 'Introuvable.' }, 404);
}

const NAMES = __NAMES__, CAT = __CAT__, HTML = __HTML__, APP_JS = __APP_JS__, APP_CSS = __APP_CSS__, STATS_JS = __STATS_JS__, LAND_JS = __LAND_JS__;
export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    try {
      const auth = await verifyAccess(req, env);
      if (!auth.configured) return json({ error: 'Administration non configurée.' }, 503);
      if (!auth.ok) return json({ error: 'Accès refusé.' }, 403);
      if (url.pathname.startsWith('/api/admin/')) return await api(req, env, url, auth);
      if (req.method !== 'GET') return json({ error: 'Méthode non permise.' }, 405);
      if (url.pathname === '/' || url.pathname === '/commandes' || url.pathname === '/stats' || url.pathname === '/systeme') return send(HTML, 200, 'text/html; charset=utf-8');
      if (url.pathname === '/app.js') return send(APP_JS, 200, 'application/javascript; charset=utf-8');
      if (url.pathname === '/app.css') return send(APP_CSS, 200, 'text/css; charset=utf-8');
      if (url.pathname === '/stats.js') return send(STATS_JS, 200, 'application/javascript; charset=utf-8');
      if (url.pathname === '/land.js') return send(LAND_JS, 200, 'application/javascript; charset=utf-8');
      if (url.pathname === '/names.js') return send('window.__NAMES=' + JSON.stringify(NAMES) + ';window.__CAT=' + JSON.stringify(CAT) + ';', 200, 'application/javascript; charset=utf-8');
      return json({ error: 'Introuvable.' }, 404);
    } catch (e) { console.error('erreur', String(e && e.message).slice(0, 100)); return json({ error: 'Erreur du serveur.' }, 500); }
  }
};
