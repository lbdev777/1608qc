// Fabrique dist/worker.js : le catalogue public (prix, tailles) est copié depuis assets/catalog.js,
// pour que le serveur recalcule lui-même les prix et ne fasse jamais confiance au navigateur.
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/catalog.js'), 'utf8'), { window: win, Intl });
const cat = {}; for (const p of win.STORE_PRODUCTS) cat[p.id] = { name: p.name, variant: p.variant, price: p.price, sizes: p.sizes };
const src = fs.readFileSync(path.join(root, 'worker/src/index.js'), 'utf8');
fs.mkdirSync(path.join(root, 'worker/dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'worker/dist/worker.js'), `const CATALOG=${JSON.stringify(cat)};\n${src}`);
fs.writeFileSync(path.join(root, 'worker/catalog.json'), JSON.stringify(cat, null, 1));
console.log('ok', Object.keys(cat).length, 'modèles');
// --- Worker d'administration (privé) : commandes + statistiques + système dans une seule page ---
{
  const rd = f => fs.readFileSync(path.join(root, 'worker/admin-ui', f), 'utf8');
  const ui = f => JSON.stringify(rd(f));
  // Le script des statistiques (ancien Worker d'analytique) est adapté à l'onglet : pas de rafraîchissement quand il est caché,
  // pas de redimensionnement à largeur nulle, bouton Actualiser commun et API sous /api/admin/.
  const rep = (s, a, b2) => { if (!s.includes(a)) throw new Error('patch stats.js introuvable : ' + a); return s.replace(a, () => b2); };
  let st = rd('stats.js');
  st = rep(st, 'async function load(){', "async function load(){if(data&&document.getElementById('tab-stats').hidden)return;");
  st = rep(st, 'function size(){const r=cv.getBoundingClientRect();', 'function size(){const r=cv.getBoundingClientRect();if(!r.width)return;');
  st = rep(st, "'/api/stats?range='", "'/api/admin/stats?range='");
  st = rep(st, 'load();setInterval(load,30000);', "window.addEventListener('1608:refresh',load);load();setInterval(load,30000);");
  const names = Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, v.name]));
  const meta = Object.fromEntries(Object.entries(cat).map(([k, v]) => [k, { n: v.name, v: v.variant }]));
  const a = fs.readFileSync(path.join(root, 'worker/src/admin.js'), 'utf8')
    .replace('__NAMES__', () => JSON.stringify(names)).replace('__CAT__', () => JSON.stringify(meta))
    .replace('__HTML__', () => ui('index.html')).replace('__APP_JS__', () => ui('app.js')).replace('__APP_CSS__', () => ui('app.css'))
    .replace('__STATS_JS__', () => JSON.stringify(st)).replace('__LAND_JS__', () => ui('land.js'));
  fs.writeFileSync(path.join(root, 'worker/dist/admin.js'), a);
  console.log('admin ok');
}
// --- Worker de collecte des visites ---
fs.copyFileSync(path.join(root, 'worker/src/track.js'), path.join(root, 'worker/dist/track.js'));
console.log('track ok');
