import { DatabaseSync } from 'node:sqlite'; import fs from 'node:fs'; import assert from 'node:assert/strict';
import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url));
const W = await import(path.join(here, '../dist/worker.js'));
const db = new DatabaseSync(':memory:'); db.exec(fs.readFileSync(path.join(here, '../schema.sql'), 'utf8'));
const mk = (sql, args = []) => ({
  bind: (...a) => mk(sql, a),
  first: async () => db.prepare(sql).get(...args) ?? null,
  all: async () => ({ results: db.prepare(sql).all(...args) }),
  run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; }
});
const DB = { prepare: s => mk(s), batch: async st => { db.exec('BEGIN'); try { const o = []; for (const s of st) o.push(await s.run()); db.exec('COMMIT'); return o; } catch (e) { db.exec('ROLLBACK'); throw e; } } };
const key = Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64');
const sent = []; let tgFail = false;
globalThis.fetch = async (u, o) => { if (String(u).includes('api.telegram.org')) { if (tgFail) return new Response('{"ok":false,"description":"down"}', { status: 500 }); sent.push(JSON.parse(o.body)); return new Response('{"ok":true}'); } throw new Error('réseau inattendu ' + u); };
const env = { DB, PII_KEY: key, TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_IDS: '111', ALLOWED_ORIGINS: 'https://1608qc.com', ADMIN_URL: 'https://x/admin.html', NOTIFY_DETAILS: 'full' };
const waits = []; const ctx = { waitUntil: p => waits.push(p) };
const cat = JSON.parse(fs.readFileSync(path.join(here, '../catalog.json'), 'utf8')); const ids = Object.keys(cat);
const good = (over = {}) => ({ idem: 'abcdefgh-1234-5678-' + Math.random().toString(16).slice(2, 10), items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 1 }],
  customer: { name: 'Jean Tremblay', email: 'Jean@Test.ca', phone: '418 555-0100', street: '1 rue Test', city: 'Rimouski', postal: 'g5l 1a1', note: '' }, ...over });
const post = (b, h = {}) => W.default.fetch(new Request('https://api/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://1608qc.com', 'cf-connecting-ip': '1.2.3.4', ...h }, body: JSON.stringify(b) }), env, ctx);
let n = 0; const ok = (name, f) => f().then(() => { n++; console.log('✓', name); }, e => { console.log('✗', name, e.message); process.exitCode = 1; });
const tables = () => db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);
const before = tables();
await ok('XSS : <script> dans nom/note → stocké, échappé dans Telegram', async () => {
  const x = '<script>alert(1)</script><img src=x onerror=alert(2)>';
  const r = await post(good({ customer: { name: x, email: 'a@b.ca', phone: '418 555-0100', street: x, city: x, postal: 'G5L1A1', note: x } }));
  assert.equal(r.status, 201); await Promise.all(waits);
  const t = sent[sent.length - 1].text; assert.ok(!t.includes('<script>') && !t.includes('<img'), 'balise brute dans Telegram'); assert.ok(t.includes('&lt;script&gt;'));
});
await ok('SQL injection : DROP TABLE dans nom, note, numéro de suivi', async () => {
  const x = "Robert'); DROP TABLE orders;--";
  const r = await post(good({ customer: { name: x, email: 'a@b.ca', phone: '418 555-0100', street: x, city: x, postal: 'G5L1A1', note: x } })); assert.equal(r.status, 201);
  for (const number of ["3001' OR '1'='1", "3001; DROP TABLE orders", "1 UNION SELECT * FROM orders"]) {
    const s = await W.default.fetch(new Request('https://api/api/order-status', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://1608qc.com', 'cf-connecting-ip': '9.9.9.9' }, body: JSON.stringify({ email: "x'@y.ca", number }) }), env, ctx);
    assert.ok([400, 404, 429].includes(s.status), 'statut ' + s.status);
  }
  assert.deepEqual(tables(), before); assert.ok(db.prepare('SELECT COUNT(*) c FROM orders').get().c > 0);
});
await ok('rabais : même modèle ×10 = 0 %, code promo ignoré, ×100 refusé', async () => {
  const j = await (await post(good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 10 }], promo: 'GRATUIT', discount: 99999 }))).json();
  assert.equal(j.percent, 0); assert.equal(j.discount, 0); assert.equal(j.total, cat[ids[0]].price * 10);
  assert.equal((await post(good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 100 }] }))).status, 400);
  assert.equal((await post(good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 1.5 }] }))).status, 400);
  assert.equal((await post(good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: '1' }] }))).status, 400);
});
await ok('identifiants piégés : __proto__, constructor, toString → refusés sans erreur 500', async () => {
  for (const id of ['__proto__', 'constructor', 'toString', 'hasOwnProperty']) {
    const r = await post(good({ items: [{ id, size: 'M', qty: 1 }] })); assert.equal(r.status, 400, id + ' → ' + r.status);
  }
});
await ok('mauvaises méthodes / routes inconnues : pas de fuite', async () => {
  for (const [m, p] of [['GET', '/api/orders'], ['PUT', '/api/orders'], ['GET', '/.env'], ['GET', '/api/admin/orders'], ['POST', '/api/admin/orders/3001/status'], ['GET', '/api/admin/stats']]) {
    const r = await W.default.fetch(new Request('https://api' + p, { method: m, headers: { origin: 'https://evil.example' } }), env, ctx);
    assert.ok(r.status >= 400 && r.status < 600 && r.status !== 500 || r.status === 503, m + ' ' + p + ' → ' + r.status);
    assert.ok(!(await r.text()).includes('Tremblay'));
  }
});
await ok('livraison : 14,99 $ sous 150 $, gratuite dès 150 $, calculée par le serveur', async () => {
  const P = b => post(b, { 'cf-connecting-ip': '8.8.' + Math.floor(Math.random() * 250) + '.' + Math.floor(Math.random() * 250) });
  const one = await (await P(good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 1 }], shipping: 0, total: 1 }))).json();
  assert.equal(one.shipping, 1499); assert.equal(one.total, cat[ids[0]].price + 1499);
  const two = await (await P(good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 2 }] }))).json();
  assert.equal(two.shipping, 0); assert.equal(two.total, cat[ids[0]].price * 2);
  const cheap = ids.find(i => cat[i].price === 6900); assert.ok(cheap);
  const edge = await (await P(good({ items: [{ id: cheap, size: cat[cheap].sizes[0], qty: 2 }] }))).json(); // 138 $ : sous le seuil
  assert.equal(edge.shipping, 1499); assert.equal(edge.total, 13800 + 1499);
  const t3 = await (await P(good({ items: [{ id: cheap, size: cat[cheap].sizes[0], qty: 3 }] }))).json(); // 207 $
  assert.equal(t3.shipping, 0);
});
console.log(n + ' tests sécurité réussis');
