/* 1608 / architecture sans Shopify — navigation native, états légers, aucune vente simulée. */
(() => {
'use strict';
const P = window.STORE_PRODUCTS || [];
const currency = window.STORE_CURRENCY || (c=>`${(c/100).toFixed(2)} $`);
const priceCart=lines=>window.STORE_BUNDLE_PRICING.calculate(lines);
const $ = (s,scope=document) => scope.querySelector(s);
const $$ = (s,scope=document) => [...scope.querySelectorAll(s)];
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const productUrl = id => 'produit-'+encodeURIComponent(id)+'.html';
const productById = id => P.find(p=>p.id===id);
const productStories={
'orbite-noir':{title:'LE CENTRE DE GRAVITÉ.',copy:'Devant, les fleurs de lys encadrent 1608. Derrière, une orbite, un globe et notre signature QC/CA. Deux vues, une identité qui reste en tête.'},
'terrain-camo':{title:"SORTIR DU CADRE.",copy:"Devant, la signature reste discrète. Derrière, un paysage prend toute la place. Le camouflage forêt rencontre une coupe boxy."},
'horizon-noir':{title:"DEUX FACES. UNE SIGNATURE.",copy:"Un logo devant, un globe derrière. HORIZON prend une silhouette noire essentielle et lui donne sa perspective."},
'signature-brode':{title:"RIEN À AJOUTER.",copy:"Le lettrage brodé fait tout le travail. Un détail blanc sur noir, une coupe boxy et un dos volontairement uni."},
'contraste-marine':{title:"LE CONTRASTE JUSTE.",copy:"Marine profond. Capuche ivoire. Deux fleurs de lys en façade, un emblème au dos. Les détails portent la pièce."},
'archive-denim':{title:"LE DENIM, SANS DÉTOUR.",copy:"Un gris délavé, une coupe large et un marquage vertical. ARCHIVE joue sur les proportions, pas sur les artifices."},
'heritage-noir':{title:"SIGNÉ DE PARTOUT.",copy:"Une signature compacte devant, des manches travaillées et un dos graphique. HÉRITAGE rassemble les codes 1608."}
};
productStories['uniforme-zip']={title:'LE ZIP. LA SIGNATURE.',copy:'Un effet délavé, une signature manuscrite et un grand 1608 au dos. Combine-le au jogger coordonné pour faire le look complet.'};
productStories['uniforme-jogger']={title:'LA SILHOUETTE COMPLÈTE.',copy:'Une jambe ample, une signature discrète et les bons détails. Le jogger vient compléter le zip UNIFORME 1608.'};
productStories['chasse-noir']=productStories['chasse-brun']=productStories['chasse-vert']={title:'PAS DE SACRES. PAS DE CLOCHERS.',copy:'La chasse-galerie, version 1608 : un canot, des clochers, des sapins, le 31 décembre à minuit. Signature 1608 devant, la légende dans le dos.'};
productStories['jamais-noir']=productStories['jamais-bleu']=productStories['jamais-brun']=productStories['jamais-vert']=productStories['jamais-prune']={title:'JAMAIS DEUX SANS TROIS.',copy:'1980. 1995. Une ligne laissée vide. Une signature discrète devant, et au dos la phrase qu’on connaît, en lettres gothiques. À la prochaine.'};
productStories['tournee-noir']=productStories['tournee-brun']=productStories['tournee-vert']={title:'LA TOURNÉE DES FÊTES.',copy:'Une signature 1608 devant. Derrière, la tournée du temps des fêtes : chez ma tante, chez grand-maman, les restes, le sous-sol de mon oncle et le divan.'};
let cart=[];
try {
  const saved=JSON.parse(localStorage.getItem('1608-cart-v2')||'[]');
  if(Array.isArray(saved))cart=saved.filter(x=>productById(x.id)&&productById(x.id).sizes.includes(x.size)&&Number.isInteger(x.qty)&&x.qty>0&&x.qty<=10);
}catch(_){}
let activeOverlay=null, lastFocus=null, toastTimer=null;
let selectedProduct=null, chosenSize=null, quantity=1, currentImage=0;

const iconSearch='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.9" cy="10.9" r="7.2"></circle><path d="m16.5 16.5 5 5"></path></svg>';
const iconBag='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h16l-1 13H5L4 8Z"></path><path d="M9 9V6a3 3 0 0 1 6 0v3"></path></svg>';
const iconMenu='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"></path></svg>';
function header(){
return `<a class="skip-link" href="#main">Aller au contenu</a>
<div class="hm-bar" role="region" aria-label="Informations"><span>Commandes ouvertes · paiement par virement Interac</span><span>Livraison 14,99 $ · gratuite dès 150 $</span><span>Aucune taxe de vente ajoutée</span><span>Imaginé au Québec</span></div>
<header class="site-header"><div class="header-inner">
<a class="wordmark" href="index.html" aria-label="1608, accueil"><span class="wordmark-number">1608</span><span class="wordmark-sub">MILLE-SIX-CENT-HUIT</span></a>
<nav class="nav-main" aria-label="Navigation"><a href="index.html#collection">Tout voir</a><a href="index.html?cat=hoodies#collection">Cotons ouatés</a><a href="index.html?cat=denim#collection">Denim</a><a href="index.html?cat=pants#collection">Pantalons</a><a href="index.html#l-uniforme">L'uniforme</a><a href="index.html#notre-histoire">La marque</a></nav>
<div class="header-actions">
<button class="header-icon" type="button" data-search-open aria-label="Rechercher">${iconSearch}</button>
<button class="header-icon" type="button" data-cart-open aria-label="Ouvrir le panier">${iconBag}<span class="bag-count" data-cart-count hidden>0</span></button>
<button class="header-icon menu-button" type="button" data-menu-toggle aria-label="Ouvrir le menu" aria-expanded="false">${iconMenu}</button>
</div></div>
<nav class="mobile-nav" data-mobile-nav hidden aria-label="Menu mobile">
<a href="index.html#collection">Tout voir</a><a href="index.html?cat=hoodies#collection">Cotons ouatés</a><a href="index.html?cat=denim#collection">Denim</a><a href="index.html?cat=pants#collection">Pantalons</a><a href="index.html#l-uniforme">L'uniforme</a>
<a href="index.html#notre-histoire">La marque</a><a href="index.html#questions">Infos</a>
</nav></header>`;
}
function footer(){
return `<footer class="site-footer ed-footer">
<div class="fx-hills" aria-hidden="true"></div>
<div class="ed-footer-main">
<div><a class="ed-footer-logo" href="index.html" aria-label="1608, retour à l'accueil">1608.</a><p>Mille-Six-Cent-Huit<br>Une marque indépendante du Québec.</p></div>
<nav aria-label="Pied de page"><a href="index.html#collection">Collection</a><a href="index.html#l-uniforme">L'uniforme</a><a href="index.html#notre-histoire">La marque</a><a href="index.html#questions">Informations</a><a href="commande.html">Suivre ma commande</a><a href="conditions-de-vente.html">Conditions de vente</a><a href="conditions.html">Conditions d'utilisation</a><a href="politique-confidentialite.html">Confidentialité</a></nav>
</div>
<div class="fx-greet">Joyeuses fêtes de la part de 1608.<span>Couvrez-vous. Prenez soin de vous.</span></div>
<div class="ed-footer-bottom"><span>© 2026 1608QC. Tous droits réservés. <a href="conditions.html#propriete-intellectuelle" style="text-decoration:underline">Propriété intellectuelle</a></span><span>QUÉBEC, CANADA</span><span>Paiement par virement Interac</span></div></footer>`;
}
function wishList(){try{return JSON.parse(localStorage.getItem('1608-wish')||'[]')}catch(_){return []}}
function saveWish(list){try{localStorage.setItem('1608-wish',JSON.stringify(list))}catch(_){}}
const iconHeart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.6C20.5 15 12 20.5 12 20.5Z"></path></svg>';
function card(p){
const liked=wishList().includes(p.id);
return `<article class="product-card" data-category="${p.category}" data-id="${p.id}">
<a class="card-link" href="${productUrl(p.id)}" aria-label="Découvrir ${p.name}, ${p.variant}, ${currency(p.price)}">
<div class="product-visual">
<img class="product-primary" src="${p.photos[0]}" alt="${p.name} — devant" loading="lazy" decoding="async" width="900" height="900">
<img class="product-alt" src="${p.photos[1]}" alt="" loading="lazy" decoding="async" width="900" height="900"></div>
<div class="card-copy"><div class="card-title"><h3>${p.name.replace(' 1608','')}</h3><b>${currency(p.price)}</b></div>
<p class="card-sub">${p.variant.toLowerCase()}</p></div></a>
<button class="wish" type="button" data-wish="${p.id}" aria-pressed="${liked}" aria-label="${liked?'Retirer des favoris':'Ajouter aux favoris'} : ${p.name}">${iconHeart}</button>
<div class="quick" data-quick="${p.id}">
<button class="quick-toggle" type="button" data-quick-toggle aria-expanded="false" aria-label="Ajout rapide : ${p.name}"><span aria-hidden="true">+</span></button>
<div class="quick-panel" role="group" aria-label="Choisir une taille pour ${p.name}"><span class="quick-title">Ajout rapide · taille</span><div class="quick-sizes">${p.sizes.map(z=>`<button type="button" data-quick-size="${p.id}:${z}" aria-label="Ajouter ${p.name} en taille ${z} au panier">${z}</button>`).join('')}</div></div>
</div></article>`;
}
/* ===== Grille boutique : une carte par modèle, couleurs au choix, style des fêtes ===== */
const SWATCH={'NOIR':'#16161a','BRUN':'#4a2c22','VERT FORÊT':'#2c4a3e'};
const TINT_COLOR={'NOIR':'#dfe3e8','BRUN':'#ecd8c2','VERT FORÊT':'#d3e3d7'};
const TINTS=['#f4e6d2','#f6dfe0','#dcebe0','#dde8f0','#f4ecd2'];
const colorKey=v=>String(v.variant||'').split(' / ')[0].trim();
const cap=t=>t.charAt(0)+t.slice(1).toLowerCase();
const groupOf=p=>P.filter(x=>x.name===p.name);
const isNew=p=>/^(tournee|chasse|jamais)-/.test(p.id);
const quickSizesHtml=v=>`<span class="quick-title">Ajout rapide · taille</span><div class="quick-sizes">${v.sizes.map(z=>`<button type="button" data-quick-size="${v.id}:${z}" aria-label="Ajouter ${v.name} en taille ${z} au panier">${z}</button>`).join('')}</div>`;
function shopCard(p,i){
 const g=groupOf(p),multi=g.length>1,liked=wishList().includes(p.id),ck=colorKey(p);
 const tint=multi?(p.tint||TINT_COLOR[ck]||TINTS[0]):TINTS[i%TINTS.length];
 const sub=String(p.variant||'').split(' / ');
 const sw=multi?`<div class="swatches" role="group" aria-label="Couleur de ${p.name}">${g.map(v=>`<button type="button" class="sw" data-swatch="${v.id}" aria-pressed="${v.id===p.id}" aria-label="${cap(colorKey(v))}" title="${cap(colorKey(v))}" style="--sw:${v.swatch||SWATCH[colorKey(v)]||'#999'}"></button>`).join('')}<span class="sw-name" data-sw-name>${cap(ck)}</span></div>`:'';
 return `<article class="product-card${multi?' is-feature':''}" data-category="${p.category}" data-id="${p.id}" data-group="${p.name}" style="--tint:${tint}">
<a class="card-link" href="${productUrl(p.id)}" aria-label="Découvrir ${p.name}, ${p.variant}, ${currency(p.price)}">
<div class="product-visual">${isNew(p)?'<span class="card-badge">NOUVEAU</span>':''}
<img class="product-primary" src="${p.photos[0]}" alt="${p.name} — devant" loading="lazy" decoding="async" width="900" height="900">
<img class="product-alt" src="${p.photos[1]}" alt="${multi?p.name+' — dos':''}" loading="lazy" decoding="async" width="900" height="900"></div>
<div class="card-copy">${multi?`<span class="card-eyebrow" data-card-eyebrow>${sub[1]||''}</span>`:''}<div class="card-title"><h3>${p.name.replace(' 1608','')}</h3><b data-card-price>${currency(p.price)}</b></div>
<p class="card-sub" data-card-sub>${multi?cap(String(p.fit||'')).replace('Coupe','Coupe')+' · '+cap(String(p.material||'')):p.variant.toLowerCase()}</p></div></a>${sw}
<button class="wish" type="button" data-wish="${p.id}" aria-pressed="${liked}" aria-label="${liked?'Retirer des favoris':'Ajouter aux favoris'} : ${p.name}">${iconHeart}</button>
<div class="quick" data-quick="${p.id}">
<button class="quick-toggle" type="button" data-quick-toggle aria-expanded="false" aria-label="Ajout rapide : ${p.name}"><span aria-hidden="true">+</span></button>
<div class="quick-panel" role="group" aria-label="Choisir une taille pour ${p.name}" data-quick-panel>${quickSizesHtml(p)}</div>
</div></article>`;
}
function applyVariant(art,v){
 const liked=wishList().includes(v.id),ck=colorKey(v),sub=String(v.variant||'').split(' / ');
 art.dataset.id=v.id;art.style.setProperty('--tint',v.tint||TINT_COLOR[ck]||TINTS[0]);
 const a=art.querySelector('.card-link');a.href=productUrl(v.id);a.setAttribute('aria-label',`Découvrir ${v.name}, ${v.variant}, ${currency(v.price)}`);
 const im=art.querySelectorAll('.product-visual img');if(im[0])im[0].src=v.photos[0];if(im[1])im[1].src=v.photos[1];
 const pr=art.querySelector('[data-card-price]');if(pr)pr.textContent=currency(v.price);
 const ey=art.querySelector('[data-card-eyebrow]');if(ey)ey.textContent=sub[1]||'';
 const w=art.querySelector('.wish');if(w){w.dataset.wish=v.id;w.setAttribute('aria-pressed',String(liked));w.setAttribute('aria-label',(liked?'Retirer des favoris':'Ajouter aux favoris')+' : '+v.name)}
 const q=art.querySelector('.quick');if(q){q.dataset.quick=v.id;q.classList.remove('is-open');q.querySelector('[data-quick-toggle]')?.setAttribute('aria-expanded','false');const pn=q.querySelector('[data-quick-panel]');if(pn)pn.innerHTML=quickSizesHtml(v)}
 art.querySelectorAll('[data-swatch]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.swatch===v.id)));
 const nm=art.querySelector('[data-sw-name]');if(nm)nm.textContent=cap(ck);
}
function promoTile(cells){
 const rem=(4-cells%4)%4,m=cells%2?1:2;if(!rem)return '';const fs=Math.round(window.STORE_FREE_SHIPPING_FROM/100)+' $';
 return `<div class="promo-tile${rem===1?' is-narrow':''}" style="--span:${rem};--m:${m}"><svg class="promo-gift" viewBox="0 0 120 122" aria-hidden="true"><rect x="14" y="54" width="92" height="64" rx="4" fill="#b3261e"/><rect x="6" y="38" width="108" height="22" rx="4" fill="#b3261e"/><rect x="6" y="38" width="108" height="22" rx="4" fill="#000" opacity=".14"/><rect x="52" y="38" width="16" height="80" fill="#e8b64c"/><path d="M60 38C40 10 14 22 34 38ZM60 38C80 10 106 22 86 38Z" fill="#e8b64c"/><circle cx="60" cy="38" r="8" fill="#e8b64c"/></svg><div><b>Livraison gratuite dès ${fs}</b><span>Dès ${fs} d’articles, le transport est pour nous. Sinon ${currency(window.STORE_SHIPPING_FLAT)} par commande, peu importe le nombre d’articles.</span></div></div>`;
}
function mountShell(){
const h=$('[data-site-header]'),f=$('[data-site-footer]');if(h)h.innerHTML=header();if(f)f.innerHTML=footer();
document.body.insertAdjacentHTML('beforeend',`
<div class="backdrop" data-backdrop></div>
<aside class="drawer" data-cart-drawer role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="cart-heading">
 <div class="drawer-head"><h2 id="cart-heading">Votre panier <span data-drawer-count></span></h2><button type="button" data-overlay-close aria-label="Fermer le panier">×</button></div>
 <div class="drawer-body" data-cart-lines></div>
 <div class="drawer-footer"><div class="gift-meter" data-gift-meter><div class="gm-track"><i></i></div><svg class="gm-gift" viewBox="0 0 40 40" aria-hidden="true"><rect x="6" y="18" width="28" height="18" rx="2" fill="currentColor"/><rect x="18" y="18" width="4" height="18" fill="#e8b64c"/><g class="lid"><rect x="4" y="12" width="32" height="8" rx="2" fill="currentColor"/><rect x="4" y="12" width="32" height="8" rx="2" fill="#000" opacity=".15"/><rect x="18" y="12" width="4" height="8" fill="#e8b64c"/><path d="M20 12C14 3 6 7 12 12ZM20 12C26 3 34 7 28 12Z" fill="#e8b64c"/></g><g class="spark" fill="#e8b64c"><path d="M33 4l1.2 3 3 1.2-3 1.2L33 12.4l-1.2-3-3-1.2 3-1.2z"/><circle cx="6" cy="6" r="1.6"/></g></svg></div><div class="drawer-subtotal"><span>ARTICLES</span><b data-cart-subtotal>0 $</b></div><div class="drawer-promo" data-cart-promo hidden><span data-cart-promo-label>RABAIS ENSEMBLE</span><b data-cart-discount>−0 $</b></div><div class="drawer-promo" data-cart-ship-row><span>LIVRAISON</span><b data-cart-shipping>—</b></div><div class="drawer-total"><span>TOTAL</span><strong data-cart-total>0 $</strong></div><button class="button dark" type="button" data-checkout-info>Voir le récapitulatif <span class="button-arrow">↗</span></button><p class="drawer-ship" data-cart-ship-note></p></div>
</aside>
<div class="search-panel" data-search-panel role="dialog" aria-modal="true" aria-hidden="true" aria-label="Recherche de produits"><div class="search-head"><input type="search" data-search-input placeholder="Rechercher une pièce…" aria-label="Rechercher une pièce" autocomplete="off"><button type="button" data-overlay-close aria-label="Fermer la recherche">×</button></div><div class="search-results" data-search-results></div></div>
<div class="toast" data-toast role="status" aria-live="polite"></div>`);
$$('[data-cart-drawer], [data-search-panel]').forEach(panel=>{panel.inert=true;});
}
function save(){try{localStorage.setItem('1608-cart-v2',JSON.stringify(cart));}catch(_){}}
function cartCount(){return cart.reduce((n,x)=>n+x.qty,0)}
function syncCart(){
const pricing=priceCart(cart);
$$('[data-cart-count]').forEach(el=>{const n=cartCount();el.textContent=n;el.hidden=n===0});
const n=$('[data-drawer-count]');if(n)n.textContent='('+cartCount()+')';
const el=$('[data-cart-lines]');if(!el)return;
$('[data-cart-total]').textContent=currency(pricing.grand);
{const gm=$('[data-gift-meter]');if(gm){const ratio=cart.length?Math.min(1,pricing.total/window.STORE_FREE_SHIPPING_FROM):0;gm.style.setProperty('--gm',String(ratio));gm.classList.toggle('done',ratio>=1)}const sh=$('[data-cart-shipping]');if(sh)sh.textContent=cart.length?(pricing.shipping?currency(pricing.shipping):'Gratuite'):'—';const nt=$('[data-cart-ship-note]');if(nt){const left=window.STORE_FREE_SHIPPING_FROM-pricing.total;nt.textContent=!cart.length?'Livraison '+currency(window.STORE_SHIPPING_FLAT)+' · gratuite dès '+currency(window.STORE_FREE_SHIPPING_FROM)+'.':(pricing.shipping&&left>0?'Plus que '+currency(left)+' pour la livraison gratuite.':'Livraison gratuite sur cette commande.')}}
$('[data-cart-subtotal]').textContent=currency(pricing.subtotal);
$('[data-cart-promo]').hidden=!pricing.percent;
$('[data-cart-promo-label]').textContent='ENSEMBLE 1608 / −'+pricing.percent+' %';
$('[data-cart-discount]').textContent='−'+currency(pricing.discount);

if(!cart.length){el.innerHTML='<div class="drawer-empty"><strong>Votre panier est vide.</strong><p>Explorez les pièces de la collection 1608.</p><a href="index.html#collection" class="button outline" data-overlay-close>Voir la collection ↗</a></div>';return;}
el.innerHTML=cart.map((line,i)=>{const p=productById(line.id);if(!p)return '';return `
<div class="cart-line"><a href="${productUrl(p.id)}"><img src="${p.photos[0]}" alt="${p.name}"></a><div><a href="${productUrl(p.id)}"><h3>${p.name}</h3></a><p>${p.variant} · TAILLE ${line.size}</p><strong>${currency(p.price*line.qty)}</strong>
<div class="cart-line-actions"><button type="button" data-cart-change="${i}:-1" aria-label="Diminuer la quantité">−</button><span>${line.qty}</span><button type="button" data-cart-change="${i}:1" aria-label="Augmenter la quantité">+</button><button type="button" class="cart-remove" data-cart-remove="${i}">Retirer</button></div></div></div>`;}).join('');
}
function toast(message){const el=$('[data-toast]');if(!el)return;el.textContent=message;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),3200)}
function openOverlay(which){
closeOverlay(false);
lastFocus=document.activeElement;activeOverlay=which;
$('[data-backdrop]').classList.add('is-open');
const element=which==='cart'?$('[data-cart-drawer]'):$('[data-search-panel]');
element.inert=false;
element.classList.add('is-open');element.setAttribute('aria-hidden','false');document.body.style.overflow='hidden';
if(which==='cart')syncCart();
setTimeout(()=>{const target=which==='search'?$('[data-search-input]'):$('[data-cart-drawer] [data-overlay-close]');target?.focus()},120);
}
function closeOverlay(restore=true){
if(activeOverlay){
for(const sel of ['[data-cart-drawer]','[data-search-panel]']){const panel=$(sel);if(panel){panel.classList.remove('is-open');panel.setAttribute('aria-hidden','true');panel.inert=true;}}
$('[data-backdrop]')?.classList.remove('is-open');document.body.style.overflow='';activeOverlay=null;
if(restore&&lastFocus?.isConnected)lastFocus.focus();
}
}
/* Validation atomique : jamais une moitié d'ensemble ajoutée si l'autre taille atteint 10. */
function addItemsToCart(items,message){
 const next=cart.map(line=>({...line}));
 for(const item of items){
  const product=productById(item.id);
  if(!product||!product.sizes.includes(item.size)||!Number.isInteger(item.qty)||item.qty<1||item.qty>10)return false;
  const existing=next.find(line=>line.id===item.id&&line.size===item.size);
  if(existing){
   if(existing.qty+item.qty>10){toast('Maximum 10 exemplaires par taille.');return false;}
   existing.qty+=item.qty;
  }else next.push({...item});
 }
 cart=next;save();syncCart();try{window.dispatchEvent(new Event('1608:cart-added'))}catch(_){}openOverlay('cart');toast(message);return true;
}
function addToCart(id,size,qty){
 return addItemsToCart([{id,size,qty}],'Pièce ajoutée au panier.');
}
function search(query){
const el=$('[data-search-results]');if(!el)return;
const q=(query||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
if(!q){el.innerHTML='<p class="upper" style="color:#777">RECHERCHEZ PAR NOM, STYLE OU MATIÈRE.</p>';return}
const results=P.filter(p=>[p.name,p.variant,p.fit,p.material].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q));
el.innerHTML=results.length?results.map(p=>`<a class="search-result" href="${productUrl(p.id)}"><img src="${p.photos[0]}" alt=""><span>${p.name}<small>${p.variant}</small></span><b>${currency(p.price)}</b></a>`).join(''):'<p>Aucune pièce trouvée.</p>';
}
function initHome(){
const gallery=$('[data-campaign-gallery]');
if(gallery){
 const images=$$('[data-campaign-image]',gallery);
 // Never display a broken or mismatched image while media uploads are incomplete.
 if(images.length) Promise.all(images.map(img=>new Promise((resolve,reject)=>{
   const probe=new Image();probe.onload=resolve;probe.onerror=reject;probe.src=img.getAttribute('src');
 }))).then(()=>{gallery.hidden=false}).catch(()=>{gallery.hidden=true});
}
const grid=$('[data-product-grid]');if(!grid)return;
const count=$('[data-collection-count]');const modelCount=l=>new Set(l.map(p=>p.name)).size;if(count)count.textContent=String(modelCount(P)).padStart(2,'0')+' MODÈLES';
const state={cat:'all',sort:'default',sizes:[]};
const params=new URLSearchParams(location.search);
if(['hoodies','denim','pants','wish'].includes(params.get('cat')))state.cat=params.get('cat');
function visible(){
 let list=P.filter(p=>state.cat==='all'||(state.cat==='wish'?wishList().includes(p.id):p.category===state.cat));
 if(state.sizes.length)list=list.filter(p=>state.sizes.some(z=>p.sizes.includes(z)));
 if(state.sort==='asc')list=[...list].sort((x,y)=>x.price-y.price);
 if(state.sort==='desc')list=[...list].sort((x,y)=>y.price-x.price);
 const seen=new Set();
 return list.filter(p=>seen.has(p.name)?false:(seen.add(p.name),true));
}
function draw(){
 const list=visible();
 const nFeat=list.filter(p=>groupOf(p).length>1).length;
 grid.innerHTML=list.length?list.map(shopCard).join('')+(state.cat==='all'&&!state.sizes.length?promoTile(nFeat*2+(list.length-nFeat)):''):'<p class="grid-empty">'+(state.cat==='wish'?'Aucun favori pour l’instant. Touche le cœur sur une pièce pour la garder ici.':'Aucune pièce ne correspond à ces filtres.')+'</p>';
 if(count)count.textContent=String(list.length).padStart(2,'0')+(list.length>1?' MODÈLES':' MODÈLE');
 $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===state.cat)));
 $$('[data-size-filter]').forEach(b=>b.setAttribute('aria-pressed',String(state.sizes.includes(b.dataset.sizeFilter))));
 const w=$('[data-wish-count]');if(w)w.textContent=wishList().length?'('+wishList().length+')':'';
}
draw();
$$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{state.cat=btn.dataset.filter;draw()}));
$$('[data-size-filter]').forEach(btn=>btn.addEventListener('click',()=>{const z=btn.dataset.sizeFilter;state.sizes=state.sizes.includes(z)?state.sizes.filter(x=>x!==z):[...state.sizes,z];draw()}));
$('[data-sort]')?.addEventListener('change',e=>{state.sort=e.target.value;draw()});
$('[data-clear-filters]')?.addEventListener('click',()=>{state.cat='all';state.sort='default';state.sizes=[];const so=$('[data-sort]');if(so)so.value='default';draw()});
grid.addEventListener('click',e=>{
 const swb=e.target.closest('[data-swatch]');
 if(swb){const v=P.find(x=>x.id===swb.dataset.swatch);const art=swb.closest('.product-card');if(v&&art)applyVariant(art,v);return}
 const wish=e.target.closest('[data-wish]');
 if(wish){const id=wish.dataset.wish;let l=wishList();const on=!l.includes(id);l=on?[...l,id]:l.filter(x=>x!==id);saveWish(l);
  wish.setAttribute('aria-pressed',String(on));toast(on?'Ajouté aux favoris.':'Retiré des favoris.');
  const w=$('[data-wish-count]');if(w)w.textContent=l.length?'('+l.length+')':'';
  if(state.cat==='wish')draw();return}
 const tog=e.target.closest('[data-quick-toggle]');
 if(tog){const q=tog.closest('.quick');const open=!q.classList.contains('is-open');$$('.quick.is-open',grid).forEach(x=>{x.classList.remove('is-open');x.querySelector('[data-quick-toggle]').setAttribute('aria-expanded','false')});
  if(open){q.classList.add('is-open');tog.setAttribute('aria-expanded','true')}return}
 const sz=e.target.closest('[data-quick-size]');
 if(sz){const [id,size]=sz.dataset.quickSize.split(':');addToCart(id,size,1);
  const q=sz.closest('.quick');q?.classList.remove('is-open');q?.querySelector('[data-quick-toggle]')?.setAttribute('aria-expanded','false')}
});
document.addEventListener('click',e=>{if(!e.target.closest('.quick'))$$('.quick.is-open',grid).forEach(x=>{x.classList.remove('is-open');x.querySelector('[data-quick-toggle]').setAttribute('aria-expanded','false')})});
}
function updateGallery(i){
if(!selectedProduct)return;
currentImage=i;
const main=$('[data-gallery-main]'),img=$('[data-gallery-image]');
if(img){img.src=selectedProduct.photos[i];img.alt=`${selectedProduct.name} — vue ${i===0?'avant':'arrière'}`;}
if(main)main.setAttribute('aria-label','Agrandir la vue '+(i===0?'avant':'arrière'));
const idx=$('[data-gallery-index]');if(idx)idx.textContent=`${String(i+1).padStart(2,'0')} / 02`;
$$('[data-gallery-thumb]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.galleryThumb)===i)));
if(main)main.classList.remove('zoomed');
}

/* Une seule promotion lisible par fiche; la remise vient du calcul du vrai panier. */
function renderProductOffer(p){
 const matching=p.pairedWith&&productById(p.pairedWith);
 if(!matching)return '';
 const pricing=priceCart([{id:p.id,qty:1},{id:matching.id,qty:1}]);
 const pairName=matching.id==='uniforme-zip'?'ZIP':'JOGGER';
 return `<section class="outfit-offer" aria-label="Offre ensemble ${p.name} et ${matching.name}">
  <div class="outfit-heading"><span>1608 / L'ENSEMBLE UNIFORME</span><strong>${currency(pricing.total)} LES 2</strong></div>
  <div class="outfit-main">
   <a class="outfit-image" href="${productUrl(matching.id)}" aria-label="Voir ${matching.name}">
    <img src="${matching.photos[0]}" alt="${matching.name}, pièce assortie" loading="lazy" width="250" height="250">
   </a>
   <div class="outfit-details">
    <h2>LE LOOK<br>COMPLET.</h2>
    <span class="outfit-items">UNIFORME ZIP + UNIFORME JOGGER</span>
    <div class="outfit-prices"><del>${currency(pricing.subtotal)}</del><strong>${currency(pricing.total)}</strong></div>
    <span class="outfit-savings">ÉCONOMISE ${currency(pricing.discount)} SUR LES DEUX PIÈCES</span>
   </div>
  </div>
  <div class="outfit-controls">
   <div class="outfit-size-group"><label for="outfit-paired-size">TAILLE DU ${pairName} ASSORTI</label>
    <select id="outfit-paired-size" data-outfit-size>
      <option value="">Choisir une taille</option>
      ${matching.sizes.map(size=>`<option value="${size}">${size}</option>`).join('')}
    </select></div>
   <button class="outfit-add" type="button" data-add-outfit>AJOUTER L'ENSEMBLE <span aria-hidden="true">↗</span></button>
  </div>
  <p class="outfit-error" role="status" data-outfit-error></p>
  <div class="outfit-foot"><span>1 DE CHAQUE · TAILLES AU CHOIX · AVANT TAXES ET LIVRAISON</span>
    <a href="${productUrl(matching.id)}">VOIR LE ${pairName} <span aria-hidden="true">↗</span></a>
  </div>
 </section>`;
}
function initProduct(){
const id=document.body.dataset.productId || new URLSearchParams(location.search).get('id');
const p=productById(id);
if(!p){$('#main').innerHTML='<div class="container" style="padding:100px 0 180px"><span class="eyebrow">1608 / 404</span><h1 class="display" style="font-size:clamp(36px,10.5vw,110px);overflow-wrap:anywhere">PIÈCE INTROUVABLE.</h1><p>Cette fiche n’existe pas dans notre collection.</p><a class="button dark" href="index.html#collection">VOIR LA COLLECTION →</a></div>';document.title='Pièce introuvable — 1608';return;}
selectedProduct=p;chosenSize=null;quantity=1;
document.title=`${p.name} — ${p.variant} | 1608`;
const meta=$('meta[name="description"]');if(meta)meta.content=p.description;
const setSocialMeta=(selector,value)=>{const el=$(selector);if(el)el.content=value;};
setSocialMeta('meta[property="og:title"]',p.name+' — '+p.variant+' | 1608');
setSocialMeta('meta[property="og:description"]',p.description);
setSocialMeta('meta[property="og:image"]',new URL(p.photos[0],document.baseURI).href);
setSocialMeta('meta[property="og:url"]',new URL(productUrl(p.id),document.baseURI).href);
let canonical=$('link[rel="canonical"]');
if(!canonical){canonical=document.createElement('link');canonical.rel='canonical';document.head.appendChild(canonical);}
canonical.href=new URL(productUrl(p.id),document.baseURI).href;
const index=String(P.indexOf(p)+1).padStart(3,'0');
const target=$('[data-product-shell]');
target.innerHTML=`
<div class="container" id="product-top"><nav class="breadcrumbs" aria-label="Fil d’Ariane"><a href="index.html">ACCUEIL</a><span>/</span><a href="index.html#collection">COLLECTION</a><span>/</span><span>${p.name}</span></nav>
<div class="product-layout">
  <div class="product-gallery">
    <button class="gallery-main" data-gallery-main type="button" aria-label="Agrandir la vue avant"><span class="gallery-index" data-gallery-index>01 / 02</span><img data-gallery-image src="${p.photos[0]}" alt="${p.name} — vue avant" width="1200" height="1200"></button>
    <div class="gallery-thumbs" role="group" aria-label="Photographies du vêtement">
      ${p.photos.map((url,i)=>`<button type="button" class="gallery-thumb" data-gallery-thumb="${i}" aria-label="Afficher la vue ${i===0?'avant':'arrière'}" aria-pressed="${i===0}"><img src="${url}" alt="" width="550" height="550" loading="lazy"><span>${i===0?'01 / AVANT':'02 / ARRIÈRE'}</span></button>`).join('')}
    </div>
  </div>
  <div class="product-info">
    ${p.isNew?'<div class="product-new">NOUVELLE PIÈCE / COLLECTION 1608</div>':''}
    <span class="product-number">1608 / COLLECTION 01 — RÉF. ${p.ref}</span>
    <h1 class="display">${p.name}</h1>
    <div class="product-variant">${p.variant} <span class="product-madehere">· IMAGINÉ AU QUÉBEC</span></div>
    <div class="product-price">${currency(p.price)} <span style="font-size:11px;color:#777;font-weight:500">CAD</span></div>
    <p class="product-desc">${p.description}</p>
    <div class="product-facts"><span>${p.fit}</span><span>${p.material}</span><span>IMAGINÉ AU QUÉBEC</span></div>
    <div class="option-label"><span>01 / CHOISIR UNE TAILLE</span><button type="button" class="text-link" data-guide-open>Guide des tailles ↗</button></div>
    <div class="size-list" data-size-list-placeholder role="group" aria-label="Choisir une taille">${p.sizes.map(size=>`<button class="size-option" type="button" data-size="${size}" aria-pressed="false">${size}</button>`).join('')}</div>
    <p class="size-feedback" data-size-feedback>SÉLECTIONNE TA TAILLE POUR CONTINUER.</p>
    <p class="size-error" data-size-error role="status"></p>
    <div class="option-label"><span>02 / QUANTITÉ</span></div>
    <div class="purchase-row"><div class="quantity"><button type="button" data-qty-minus aria-label="Diminuer quantité">−</button><span data-quantity>1</span><button type="button" data-qty-plus aria-label="Augmenter quantité">+</button></div>
      <button class="button dark" type="button" data-add-main>AJOUTER AU PANIER <span class="button-arrow" aria-hidden="true">↗</span></button>
    </div>
    ${renderProductOffer(p)}
    <div class="ship-card" aria-label="Livraison"><div class="ship-card-row"><div><span>Fabrication</span><b>1 à 3 jours</b></div><div><span>Livraison</span><b>9 à 14 jours</b></div><div><span>Total estimé</span><b>10 à 17 jours</b></div></div><p>Livraison <b>14,99 $</b>, <b>gratuite dès 150 $</b> d'articles. Aucune taxe de vente ajoutée.</p></div>
    <div class="product-specs" aria-label="Informations sur la pièce">
      <div><span>CONCEPTION</span><strong>IMAGINÉ AU QUÉBEC</strong></div>
      <div><span>COUPE</span><strong>${p.fit}</strong></div>
      <div><span>DÉTAIL</span><strong>${p.material}</strong></div>
    </div>
    <div class="product-accordion">
      <details><summary>DÉTAILS DE LA PIÈCE</summary><ul>${p.features.map(x=>`<li>${x}</li>`).join('')}</ul></details>
      <details data-size-guide><summary>GUIDE DES TAILLES</summary><p>Tailles proposées : ${p.sizes.join(' / ')}. Les mesures exactes du fabricant seront affichées avant l’ouverture des commandes. Pour l’instant, les tailles ne constituent pas une recommandation personnalisée.</p></details>
      <details><summary>LIVRAISON ET RETOURS</summary><p><strong>VENTE FINALE.</strong> Aucun retour ni échange pour changement d’avis ou erreur de taille. Les garanties légales et les droits applicables aux articles défectueux ou non conformes restent en vigueur. Les frais et délais de livraison seront communiqués avant tout paiement.</p></details>
    </div>
  </div></div></div>`;
const story=productStories[p.id] || {title:'UNE PIÈCE. UNE SIGNATURE.',copy:p.description};
const next=P[(P.indexOf(p)+1)%P.length];
target.insertAdjacentHTML('beforeend',`
<section class="product-editorial" aria-labelledby="editorial-title">
 <div class="product-editorial-copy">
  <span class="eyebrow">1608 / LE DÉTAIL QUI FAIT LA DIFFÉRENCE</span>
  <h2 class="display" id="editorial-title">${story.title}</h2>
  <p>${story.copy}</p>
  <div class="product-editorial-rule"><span>DEVANT / DOS</span><span>${p.name} — ${p.variant}</span></div>
  <a href="#product-top" class="editorial-link">REVOIR LA PIÈCE <span aria-hidden="true">↗</span></a>
 </div>
 <div class="product-editorial-media">
  <img src="${p.photos[1]}" alt="${p.name} — vue arrière" loading="lazy" width="1000" height="1000">
  <span>1608 / VUE ARRIÈRE</span>
 </div>
</section>
<div class="container product-next">
 <span>EXPLORER LA PIÈCE SUIVANTE</span>
 <a href="${productUrl(next.id)}"><strong>${next.name}</strong><span aria-hidden="true">↗</span></a>
</div>`);
const related=P.filter(x=>x.id!==p.id).sort((a,b)=>(a.category===p.category?-1:1)-(b.category===p.category?-1:1)).slice(0,3);
const relatedGrid=$('[data-related-grid]');if(relatedGrid)relatedGrid.innerHTML=related.map(card).join('');
$$('[data-gallery-thumb]').forEach(btn=>btn.addEventListener('click',()=>updateGallery(Number(btn.dataset.galleryThumb))));
$('[data-gallery-main]')?.addEventListener('click',e=>e.currentTarget.classList.toggle('zoomed'));
$$('[data-size]').forEach(btn=>btn.addEventListener('click',()=>{
 chosenSize=btn.dataset.size;
 $$('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 $('[data-size-error]').textContent='';
 const feedback=$('[data-size-feedback]');if(feedback)feedback.textContent='TAILLE '+chosenSize+' SÉLECTIONNÉE ✓';
 const pairSelect=$('[data-outfit-size]');
 if(pairSelect&&!pairSelect.value&&[...pairSelect.options].some(option=>option.value===chosenSize))pairSelect.value=chosenSize;
 const pairError=$('[data-outfit-error]');if(pairError)pairError.textContent='';
}));
$('[data-guide-open]')?.addEventListener('click',event=>{
 event.preventDefault();
 const modal=document.querySelector('[data-sizeguide-modal]');
 if(modal){
  if(!modal.open && typeof modal.showModal==='function')modal.showModal();
  else if(!modal.open)modal.setAttribute('open','');
  return;
 }
 const hasVerifiedGuide=['signature-brode','terrain-camo','horizon-noir','contraste-marine'].includes(p.id);
 if(hasVerifiedGuide){
  toast('Le guide des tailles se charge. Actualise la page si nécessaire.');
  return;
 }
 const details=$('[data-size-guide]');
 if(details){details.open=true;details.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'center'});}
});
$('[data-qty-minus]')?.addEventListener('click',()=>{quantity=Math.max(1,quantity-1);$('[data-quantity]').textContent=quantity});
$('[data-qty-plus]')?.addEventListener('click',()=>{quantity=Math.min(10,quantity+1);$('[data-quantity]').textContent=quantity});
function purchase(){if(!chosenSize){$('[data-size-error]').textContent='Choisis une taille avant d’ajouter au panier.';$('[data-size-list-placeholder]')?.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'center'});$$('[data-size]')[0]?.focus();return}addToCart(p.id,chosenSize,quantity)}
$('[data-add-main]')?.addEventListener('click',purchase);
$('[data-outfit-size]')?.addEventListener('change',()=>{
 const error=$('[data-outfit-error]');if(error)error.textContent='';
});
$('[data-add-outfit]')?.addEventListener('click',()=>{
 const pair=productById(p.pairedWith);
 if(!pair)return;
 if(!chosenSize){
  $('[data-size-error]').textContent='Choisis d’abord ta taille pour cette pièce.';
  $('[data-size-list-placeholder]')?.scrollIntoView({behavior:reduceMotion?'auto':'smooth',block:'center'});
  $$('[data-size]')[0]?.focus();
  return;
 }
 const sizeControl=$('[data-outfit-size]');
 const pairSize=sizeControl?.value;
 if(!pairSize||!pair.sizes.includes(pairSize)){
  $('[data-outfit-error]').textContent='Choisis la taille de la pièce assortie.';
  sizeControl?.focus();return;
 }
 if(addItemsToCart([{id:p.id,size:chosenSize,qty:1},{id:pair.id,size:pairSize,qty:1}],'Ensemble ajouté au panier.')){
  $('[data-outfit-error]').textContent='';
 }
});
const sticky=$('[data-mobile-product]');if(sticky){sticky.hidden=false;sticky.innerHTML=`<span>${p.name}<strong>${currency(p.price)}</strong></span><button class="button dark" type="button" data-add-mobile>AJOUTER ↗</button>`;sticky.querySelector('[data-add-mobile]').addEventListener('click',purchase);}
}
function listeners(){
document.addEventListener('click',e=>{
const openCart=e.target.closest('[data-cart-open]');if(openCart){openOverlay('cart');return}
if(e.target.closest('[data-search-open]')){openOverlay('search');search('');return}
if(e.target.closest('[data-overlay-close]')||e.target.closest('[data-backdrop]')){closeOverlay();return}
const menu=e.target.closest('[data-menu-toggle]');if(menu){const nav=$('[data-mobile-nav]');const next=nav.hidden;nav.hidden=!next;menu.setAttribute('aria-expanded',String(next));return}
const change=e.target.closest('[data-cart-change]');if(change){const [i,n]=change.dataset.cartChange.split(':').map(Number);const line=cart[i];if(!line)return;line.qty+=n;if(line.qty<=0)cart.splice(i,1);save();syncCart();return}
const remove=e.target.closest('[data-cart-remove]');if(remove){cart.splice(Number(remove.dataset.cartRemove),1);save();syncCart();return}
if(e.target.closest('[data-checkout-info]')){location.href='checkout.html';return}
});
$('[data-search-input]')?.addEventListener('input',e=>search(e.target.value));
document.addEventListener('keydown',e=>{
if(e.key==='Escape'){closeOverlay();$('[data-mobile-nav]')&&( $('[data-mobile-nav]').hidden=true);}
if(e.key==='Tab'&&activeOverlay){const root=activeOverlay==='cart'?$('[data-cart-drawer]'):$('[data-search-panel]');const focusables=$$('button:not([disabled]),a[href],input:not([disabled])',root).filter(el=>el.offsetParent!==null);if(focusables.length){const first=focusables[0],last=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}}
});
$('[data-mobile-nav]')?.addEventListener('click',e=>{if(e.target.closest('a'))$('[data-mobile-nav]').hidden=true});
}
window.addEventListener('1608:cart-changed',()=>{
 try{
  const saved=JSON.parse(localStorage.getItem('1608-cart-v2')||'[]');
  cart=Array.isArray(saved)?saved.filter(x=>productById(x.id)&&productById(x.id).sizes.includes(x.size)&&Number.isInteger(x.qty)&&x.qty>=1&&x.qty<=10):[];
 }catch(_){cart=[];}
 syncCart();
});
document.addEventListener('DOMContentLoaded',()=>{
mountShell();syncCart();listeners();
if(document.body.dataset.page==='product')initProduct();else if(document.body.dataset.page==='home')initHome();
});
})();

/* Statistiques de visite 1608 : sans cookie, sans adresse IP, sans identifiant persistant. Désactivées si le navigateur
   demande de ne pas être suivi (DNT / GPC) ou après ?notrack=1 (pour exclure tes propres visites). */
(()=>{'use strict';
try{
 if(/[?&]notrack=1/.test(location.search))localStorage.setItem('1608-notrack','1');
 if(/[?&]notrack=0/.test(location.search))localStorage.removeItem('1608-notrack');
 if(localStorage.getItem('1608-notrack')==='1')return;
}catch(_){}
if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
let sid='';
try{sid=sessionStorage.getItem('1608-sid')||'';if(!/^[a-z0-9]{12,32}$/.test(sid)){const b=new Uint8Array(10);crypto.getRandomValues(b);sid=Array.from(b).map(v=>(v%36).toString(36)).join('')+Date.now().toString(36);sessionStorage.setItem('1608-sid',sid)}}catch(_){return}
const device=/ipad|tablet/i.test(navigator.userAgent)?'tablet':/mobi|android|iphone/i.test(navigator.userAgent)?'mobile':'desktop';
const path=()=>location.pathname.replace(/^\/1608qc(?=\/)/,'')||'/';
function send(events){
 const base=(window.STORE_MANUAL_PAYMENT||{}).trackUrl||'https://1608-track.louisbeaulieu33.workers.dev';if(typeof base!=='string'||!/^https:\/\//.test(base))return;
 try{fetch(base.replace(/\/$/,'')+'/api/t',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sid,device,events}),keepalive:true,mode:'cors',credentials:'omit'}).catch(()=>{})}catch(_){}
}
document.addEventListener('DOMContentLoaded',()=>{
 let ref='';try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');if(h&&h!==location.hostname)ref=h}catch(_){}
 const p=path(),ev=[{type:'pageview',path:p,ref}];
 const m=p.match(/^\/produit-([a-z0-9-]+)\.html$/);if(m)ev.push({type:'product',path:p,product:m[1]});
 if(/^\/checkout(\.html)?$/.test(p))ev.push({type:'checkout',path:p});
 send(ev);
 window.addEventListener('1608:cart-added',()=>send([{type:'cart',path:path()}]));
 window.addEventListener('1608:purchase',()=>send([{type:'purchase',path:path()}]));
});
})();
