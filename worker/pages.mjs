// Fabrique les fiches produit (produit-<id>.html), les pages « pièce retirée » et sitemap.xml à partir de assets/catalog.js.
// Usage : node worker/pages.mjs   (à relancer après chaque changement du catalogue, avec worker/build.mjs)
import fs from 'node:fs'; import vm from 'node:vm'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const win = {}; vm.runInNewContext(fs.readFileSync(path.join(root, 'assets/catalog.js'), 'utf8'), { window: win, Intl });
const P = win.STORE_PRODUCTS, SITE = 'https://1608qc.com/', V = 'blanc-2';
const esc = s => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const CSP = `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https://1608-orders.1608qc.workers.dev https://1608-track.1608qc.workers.dev; font-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self' mailto:">`;
const head = extra => `<!doctype html>
<html lang="fr-CA">
<head>
<meta charset="utf-8">
${CSP}
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="theme-color" content="#ffffff">
${extra}
<link rel="icon" type="image/svg+xml" href="assets/favicon.svg">
<link rel="stylesheet" href="assets/site.css">`;
const scripts = `<script src="assets/catalog.js?v=${V}" defer></script>
<script src="assets/site.js?v=${V}" defer></script>`;

const shell = (headExtra, id, ld) => `${head(headExtra)}
<link rel="stylesheet" href="assets/size-guide.css?v=finder-1">
<link rel="stylesheet" href="assets/boutique.css?v=2">
${scripts}
<script src="assets/size-finder.js?v=1" defer></script><script src="assets/size-guide-v2.js?v=finder-2" defer></script>
<script src="assets/qc-polish.js?v=edition-02" defer></script>
${ld ? `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>\n` : ''}</head>
<body data-page="product"${id ? ` data-product-id="${id}"` : ''}>
<div data-site-header></div>
<main id="main">
<section data-product-shell aria-live="polite"><div class="b-wrap b-plain">Chargement…</div></section>
<section class="b-wrap b-related" aria-labelledby="related-title">
  <h2 id="related-title">Tu pourrais aussi aimer</h2>
  <div class="b-grid" data-related-grid></div>
</section>
</main>
<div data-site-footer></div>
<div class="mobile-buy" data-mobile-product hidden></div>
<noscript><p class="b-wrap">Active JavaScript pour choisir une taille et commander. <a href="index.html">Retour à la boutique</a>.</p></noscript>
</body>
</html>
`;
function product(p) {
  const color = p.variant.split(' / ')[0].toLowerCase(), url = `${SITE}produit-${p.id}.html`, price = (p.price / 100).toFixed(2);
  const name = p.name.replace(' 1608', ''), title = `Hoodie ${name} (${color}) | 1608`;
  const desc = `Hoodie ${name} (${color}) : ${p.description} ${Math.round(p.price / 100)} $, livraison incluse.`;
  const ld = { '@context': 'https://schema.org', '@type': 'Product', name: `Hoodie ${name} (${color})`, sku: `${p.ref}-${p.id}`,
    image: p.photos.map(f => SITE + f), description: p.description, brand: { '@type': 'Brand', name: '1608' },
    offers: { '@type': 'Offer', url, priceCurrency: 'CAD', price, availability: 'https://schema.org/MadeToOrder', itemCondition: 'https://schema.org/NewCondition',
      shippingDetails: { '@type': 'OfferShippingDetails', shippingRate: { '@type': 'MonetaryAmount', value: '0', currency: 'CAD' }, shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'CA' } } } };
  return shell(`<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:type" content="product"><meta property="og:site_name" content="1608"><meta property="og:locale" content="fr_CA">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}${p.photos[0]}">
<meta property="og:image:alt" content="${esc(name)} — dos">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<link rel="canonical" href="${url}">`, p.id, ld);
}
const retired = `${head(`<meta name="robots" content="noindex">
<title>Hoodie retiré | 1608</title>`)}
<link rel="stylesheet" href="assets/boutique.css?v=2">
${scripts}
</head>
<body data-page="retired">
<div data-site-header></div>
<main id="main" class="b-wrap b-plain">
 <h1>Ce hoodie n’est plus offert.</h1>
 <p>Il a été retiré de la boutique. Tous les hoodies offerts en ce moment sont sur la page d’accueil.</p>
 <a class="button dark" href="index.html#boutique">Voir la boutique</a>
</main>
<div data-site-footer></div>
</body>
</html>
`;

const ids = new Set(P.map(p => p.id));
for (const p of P) fs.writeFileSync(path.join(root, `produit-${p.id}.html`), product(p));
fs.writeFileSync(path.join(root, 'produit.html'), shell(`<meta name="robots" content="noindex">\n<title>Hoodie | 1608</title>`));
let gone = 0;
for (const f of fs.readdirSync(root)) { const m = f.match(/^produit-(.+)\.html$/); if (m && !ids.has(m[1])) { fs.writeFileSync(path.join(root, f), retired); gone++; } }
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE}</loc><priority>1.0</priority></url>
${['conditions-de-vente', 'conditions', 'politique-confidentialite'].map(f => `  <url><loc>${SITE}${f}.html</loc><priority>0.3</priority></url>`).join('\n')}
${P.map(p => `  <url><loc>${SITE}produit-${p.id}.html</loc><lastmod>${today}</lastmod></url>`).join('\n')}
</urlset>
`);
console.log('ok', P.length, 'fiches,', gone, 'pages retirées, sitemap', P.length + 4, 'adresses');
