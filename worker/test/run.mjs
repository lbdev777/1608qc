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
const env = { DB, PII_KEY: key, TELEGRAM_BOT_TOKEN: 't', TELEGRAM_CHAT_IDS: '111', ALLOWED_ORIGINS: 'https://1608qc.com', ADMIN_URL: 'https://x/admin.html' };
const waits = []; const ctx = { waitUntil: p => waits.push(p) };
const cat = JSON.parse(fs.readFileSync(path.join(here, '../catalog.json'), 'utf8')); const ids = Object.keys(cat);
const good = (over = {}) => ({ idem: 'abcdefgh-1234-5678-' + Math.random().toString(16).slice(2, 10), items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 1 }],
  customer: { name: 'Jean Tremblay', email: 'Jean@Test.ca', phone: '418 555-0100', street: '1 rue Test', city: 'Rimouski', postal: 'g5l 1a1', note: '' }, ...over });
const post = (b, h = {}) => W.default.fetch(new Request('https://api/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://1608qc.com', 'cf-connecting-ip': '1.2.3.4', ...h }, body: JSON.stringify(b) }), env, ctx);
let n = 0; const ok = (name, f) => f().then(() => { n++; console.log('✓', name); }, e => { console.log('✗', name, e.message); process.exitCode = 1; });

await ok('commande valide : 201, stockée, notifiée', async () => {
  const b = good(); const r = await post(b); assert.equal(r.status, 201); const j = await r.json();
  assert.match(j.id, /^30\d\d$/); assert.equal(j.id, '3001'); await Promise.all(waits);
  assert.equal(sent.length, 1); assert.ok(sent[0].text.includes(j.id)); assert.ok(!sent[0].text.includes('Test.ca'), 'pas de courriel dans la notif');
  assert.ok(!sent[0].text.includes('rue Test'));
});
await ok('PII chiffrée en base (aucun texte clair)', async () => {
  const row = db.prepare('SELECT * FROM orders').get(); const all = JSON.stringify(row);
  for (const s of ['Tremblay', 'Test.ca', '555-0100', 'rue Test', 'G5L']) assert.ok(!all.includes(s), s);
  assert.equal((await W.decryptPII(env, row.pii_enc)).postal, 'G5L 1A1'.replace(' ', ' ') === 'G5L 1A1' ? 'G5L 1A1' : '');
});
await ok('idempotence : même idem = même commande', async () => {
  const b = good(); const a = await (await post(b)).json(); const c = await (await post(b)).json();
  assert.equal(a.id, c.id); assert.equal(c.duplicate, true); assert.equal(db.prepare('SELECT COUNT(*) c FROM orders WHERE idem=?').get(b.idem).c, 1);
});
await ok('prix recalculé côté serveur (prix client ignoré)', async () => {
  const b = good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[0], qty: 2, price: 1 }, { id: ids[1], size: cat[ids[1]].sizes[0], qty: 1 }], total: 1 });
  const j = await (await post(b)).json(); const sub = cat[ids[0]].price * 2 + cat[ids[1]].price;
  assert.equal(j.subtotal, sub); assert.equal(j.percent, 0); assert.equal(j.total, sub);
});
await ok('refus : article inconnu, taille invalide, qty négative', async () => {
  for (const it of [{ id: 'nope', size: 'M', qty: 1 }, { id: ids[0], size: 'ZZ', qty: 1 }, { id: ids[0], size: cat[ids[0]].sizes[0], qty: -1 }, { id: ids[0], size: cat[ids[0]].sizes[0], qty: 99 }])
    assert.equal((await post(good({ items: [it] }))).status, 400);
});
await ok('refus : courriel, code postal, nom invalides', async () => {
  for (const c of [{ email: 'x' }, { postal: '12345' }, { name: '' }, { street: '' }]) assert.equal((await post(good({ customer: { ...good().customer, ...c } }))).status, 400);
});
await ok('CORS : origine inconnue refusée', async () => assert.equal((await post(good(), { origin: 'https://evil.com' })).status, 403));
await ok('honeypot : faux succès sans écriture', async () => {
  const c = db.prepare('SELECT COUNT(*) c FROM orders').get().c; const r = await post(good({ website: 'http://spam' })); assert.equal(r.status, 200);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM orders').get().c, c);
});
await ok('trop gros / mauvais type', async () => {
  assert.equal((await post(good({ customer: { ...good().customer, note: 'x'.repeat(20000) } }))).status, 413);
  const r = await W.default.fetch(new Request('https://api/api/orders', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: '{}' }), env, ctx); assert.equal(r.status, 415);
});
await ok('panne Telegram : commande gardée, notif en attente, cron la renvoie', async () => {
  tgFail = true; const j = await (await post(good())).json(); await Promise.all(waits);
  assert.ok(db.prepare('SELECT COUNT(*) c FROM notifications WHERE sent_at IS NULL AND order_id=?').get(j.id).c === 1);
  tgFail = false; db.prepare('UPDATE notifications SET last_try=NULL').run();
  const before = sent.length; await W.sendPending(env); assert.equal(sent.length, before + 1);
  assert.equal(db.prepare('SELECT COUNT(*) c FROM notifications WHERE sent_at IS NULL').get().c, 0);
});
await ok('limite de débit : 6e commande/10 min refusée (429)', async () => {
  let last; for (let i = 0; i < 8; i++) last = (await post(good(), { 'cf-connecting-ip': '9.9.9.9' })).status; assert.equal(last, 429);
});
await ok('admin sans Access configuré : 503 ; avec Access mais sans jeton : 403', async () => {
  const get = e => W.default.fetch(new Request('https://api/api/admin/orders'), e, ctx);
  assert.equal((await get(env)).status, 503);
  assert.equal((await get({ ...env, ACCESS_TEAM_DOMAIN: 'x.cloudflareaccess.com', ACCESS_AUD: 'a' })).status, 403);
  const r = await W.default.fetch(new Request('https://api/api/admin/orders', { headers: { 'cf-access-jwt-assertion': 'a.b.c' } }), { ...env, ACCESS_TEAM_DOMAIN: 'x.cloudflareaccess.com', ACCESS_AUD: 'a' }, ctx); assert.equal(r.status, 403);
});
await ok('erreur serveur : aucune fuite de détails', async () => {
  const r = await post(good(), {}); const bad = { ...env, PII_KEY: undefined };
  const r2 = await W.default.fetch(new Request('https://api/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://1608qc.com' }, body: JSON.stringify(good()) }), bad, ctx);
  assert.equal(r2.status, 500); assert.ok(!(await r2.text()).includes('PII_KEY'));
});
await ok('numéros séquentiels 3001, 3002… sans doublon', async () => {
  const a = await (await post(good(), { 'cf-connecting-ip': '5.5.5.5' })).json(); const b = await (await post(good(), { 'cf-connecting-ip': '5.5.5.5' })).json();
  assert.equal(Number(b.id), Number(a.id) + 1);
});
const look = (email, number, ip = '7.7.7.7') => W.default.fetch(new Request('https://api/api/order-status', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://1608qc.com', 'cf-connecting-ip': ip }, body: JSON.stringify({ email, number }) }), env, ctx);
await ok('suivi : bon courriel + numéro → statut, sans coordonnées', async () => {
  const r = await look('JEAN@test.ca', '#3001'); assert.equal(r.status, 200); const j = await r.json();
  assert.equal(j.id, '3001'); assert.equal(j.status, 'Commande reçue'); const all = JSON.stringify(j);
  for (const x of ['Tremblay', 'rue Test', 'G5L', '555-0100', 'pii_enc']) assert.ok(!all.includes(x), x);
});
await ok('suivi : mauvais courriel ou numéro inconnu → 404 identique', async () => {
  const a = await look('autre@test.ca', '3001'), b = await look('jean@test.ca', '3999');
  assert.equal(a.status, 404); assert.equal(b.status, 404); assert.equal((await a.text()), (await b.text()));
});
await ok('suivi : limite de 10 essais / 10 min', async () => {
  let last; for (let i = 0; i < 12; i++) last = (await look('x@test.ca', '3001', '8.8.8.8')).status; assert.equal(last, 429);
});

/* ---------- téléphone obligatoire + alerte Telegram complète ---------- */
const fullEnv = { ...env, NOTIFY_DETAILS: 'full' };
const UA_IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148';
const postFull = (b, h = {}, e = fullEnv, cf) => { const r = new Request('https://api/api/orders', { method: 'POST', headers: { 'content-type': 'application/json', origin: 'https://1608qc.com', 'cf-connecting-ip': '5.5.5.' + (h.n || 1), 'user-agent': UA_IPHONE, ...h }, body: JSON.stringify(b) }); if (cf) Object.defineProperty(r, 'cf', { value: cf }); return W.default.fetch(r, e, ctx); };
await ok('téléphone obligatoire : absent, trop court ou invalide → 400 clair', async () => {
  for (const phone of ['', '   ', '123', '418-555', 'abcdefghij', '4185550100'.slice(0, 9)]) {
    const r = await postFull(good({ customer: { ...good().customer, phone } }), { n: 21 }); assert.equal(r.status, 400, 'phone=' + JSON.stringify(phone));
    assert.match((await r.json()).error, /Téléphone/);
  }
});
await ok('téléphone : formats courants acceptés (418 555-0100, (418) 555-0100, +1 418-555-0100)', async () => {
  let k = 30; for (const phone of ['418 555-0100', '(418) 555-0100', '+1 418-555-0100', '4185550100']) { const r = await postFull(good({ customer: { ...good().customer, phone } }), { n: k++ }); assert.equal(r.status, 201, phone); } await Promise.all(waits);
});
await ok('alerte complète : articles+couleur+taille, montants, client, tél., adresse, carte, contexte', async () => {
  await Promise.all(waits); const before = sent.length; const b = good({ items: [{ id: ids[0], size: cat[ids[0]].sizes[1] || cat[ids[0]].sizes[0], qty: 2 }] });
  b.customer = { name: 'Marie-Ève Côté', email: 'marie.eve@exemple.ca', phone: '(418) 555-0199', street: '74 rue du Juan, app. 3', city: 'Rimouski', postal: 'g5l 1t5', note: 'Sonner deux fois' };
  const r = await postFull(b, { n: 50, origin: 'https://lbdev777.github.io' }, { ...fullEnv, ALLOWED_ORIGINS: 'https://1608qc.com,https://lbdev777.github.io' }, { city: 'Rimouski', regionCode: 'QC', country: 'CA' });
  assert.equal(r.status, 201); const j = await r.json(); await Promise.all(waits);
  const m = sent[sent.length - 1]; assert.equal(sent.length, before + 1); const t = m.text; if (process.env.SHOW_MSG) console.log('\n----- ALERTE TELEGRAM (exemple) -----\n' + t.replace(/<[^>]+>/g, '') + '\n-------------------------------------\n');
  const must = ['NOUVELLE COMMANDE #' + j.id, cat[ids[0]].name, cat[ids[0]].variant, 'Taille', '× 2', 'Sous-total', 'Livraison', 'TOTAL À RECEVOIR', 'Marie-Ève Côté', 'marie.eve@exemple.ca', '(418) 555-0199', '74 rue du Juan, app. 3', 'Rimouski (QC) G5L 1T5', 'google.com/maps/search', 'Sonner deux fois', 'produit-' + ids[0] + '.html', 'nouveau (1re commande)', 'Téléphone · Rimouski, QC, CA', 'aperçu de test', 'À encaisser', '#' + j.id];
  for (const x of must) assert.ok(t.includes(x), 'manque : ' + x);
  assert.ok(t.length < 4096); assert.equal(m.parse_mode, 'HTML'); assert.ok(m.reply_markup.inline_keyboard[0][0].url);
});
await ok('alerte : 2e commande avec le même courriel signalée', async () => {
  const mk2 = () => { const b = good(); b.customer = { ...b.customer, email: 'recurrent@exemple.ca' }; return b; };
  await postFull(mk2(), { n: 61 }); await Promise.all(waits); await postFull(mk2(), { n: 62 }); await Promise.all(waits);
  const t = sent[sent.length - 1].text; assert.ok(t.includes('2e commande avec ce courriel'), t.slice(-260));
});
await ok('alerte : 20 articles différents restent sous la limite Telegram (4096) et gardent le total', async () => {
  const items = ids.slice(0, 20).map(id => ({ id, size: cat[id].sizes[0], qty: 1 }));
  const r = await postFull(good({ items }), { n: 71 }); assert.equal(r.status, 201); await Promise.all(waits);
  const t = sent[sent.length - 1].text; assert.ok(t.length < 4096, 'longueur ' + t.length); assert.ok(t.includes('TOTAL À RECEVOIR') && t.includes('CLIENT'));
});
await ok('mode minimal inchangé : aucune coordonnée dans l’alerte', async () => {
  const r = await post(good({ customer: { ...good().customer, email: 'secret@exemple.ca', street: '99 rue Secrète' } }), { 'cf-connecting-ip': '7.7.7.7' }); assert.equal(r.status, 201); await Promise.all(waits);
  const t = sent[sent.length - 1].text; assert.ok(!t.includes('secret@exemple.ca') && !t.includes('Secrète') && !t.includes('555-0100'));
});
await ok('rappel d’une heure : nom, courriel et téléphone pour relancer le client', async () => {
  const r = await postFull(good({ customer: { ...good().customer, name: 'Paul Relance', phone: '514 555-0123' } }), { n: 81 }); const j = await r.json(); await Promise.all(waits);
  db.prepare('UPDATE orders SET created_at=?, reminded_at=NULL WHERE id=?').run(new Date(Date.now() - 2 * 3600e3).toISOString(), j.id);
  const before = sent.length; await W.default.scheduled({ cron: '* * * * *' }, fullEnv, ctx); await Promise.all(waits);
  const rem = sent.slice(before).map(x => x.text).find(x => x.includes('#' + j.id) && x.includes('⏰'));
  assert.ok(rem, 'rappel absent'); assert.ok(rem.includes('Paul Relance') && rem.includes('514 555-0123') && rem.includes('jean@test.ca'), rem);
});
console.log(n, 'tests réussis');
