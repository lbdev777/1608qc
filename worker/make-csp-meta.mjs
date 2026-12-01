// GitHub Pages ignore _headers : on met la même CSP stricte dans une balise <meta> de chaque page (scripts en ligne par empreinte SHA-256).
import fs from 'node:fs'; import crypto from 'node:crypto'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
for (const f of fs.readdirSync(root).filter(f => f.endsWith('.html'))) {
  let html = fs.readFileSync(path.join(root, f), 'utf8');
  html = html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n?/g, '');
  const hashes = [...html.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${crypto.createHash('sha256').update(m[1]).digest('base64')}'`);
  const csp = ["default-src 'self'", `script-src 'self' ${hashes.join(' ')}`.trim(), "style-src 'self' 'unsafe-inline'", "img-src 'self' data: blob:",
    "connect-src 'self' https://1608-orders.1608qc.workers.dev https://1608-track.1608qc.workers.dev", "font-src 'self'", "object-src 'none'", "base-uri 'none'", "form-action 'self' mailto:"].join('; ');
  html = html.replace(/(<meta charset="utf-8">)/i, `$1\n<meta http-equiv="Content-Security-Policy" content="${csp}">`);
  fs.writeFileSync(path.join(root, f), html);
}
console.log('csp meta ok');
