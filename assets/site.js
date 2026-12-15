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
productStories['jamais-noir']=productStories['jamais-bleu']=productStories['jamais-brun']=productStories['jamais-vert']=productStories['jamais-prune']={title:'JAMAIS DEUX SANS TROIS.',copy:'1980. 1995. Deux cases cochées. La troisième attend.'};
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
const links='<a href="index.html#boutique">Boutique</a><a href="index.html?cat=numeros#boutique">Les numéros</a><a href="index.html?cat=quebec#boutique">Collection Québec</a><a href="commande.html">Suivre ma commande</a>';
return `<a class="skip-link" href="#main">Aller au contenu</a>
<p class="b-bar">Livraison incluse partout au Canada</p>
<header class="b-header"><div class="b-header-in">
<button class="b-icon b-menu" type="button" data-menu-toggle aria-label="Ouvrir le menu" aria-expanded="false">${iconMenu}</button>
<a class="b-logo" href="index.html" aria-label="1608, accueil"><img src="assets/logo-1608.svg" alt="1608" width="110" height="22"></a>
<nav class="b-nav" aria-label="Navigation">${links}</nav>
<div class="b-actions">
<button class="b-icon" type="button" data-search-open aria-label="Rechercher">${iconSearch}</button>
<button class="b-icon" type="button" data-cart-open aria-label="Ouvrir le panier">${iconBag}<span class="b-count" data-cart-count hidden>0</span></button>
</div></div>
<nav class="b-mobile-nav" data-mobile-nav hidden aria-label="Menu mobile">${links}<a href="index.html#infos">Livraison et paiement</a><a href="index.html#questions">Questions</a></nav></header>`;
}
function footer(){
const mail=(window.STORE_MANUAL_PAYMENT&&window.STORE_MANUAL_PAYMENT.ordersEmail)||'paiementsmillesixcenthuit@gmail.com';
return `<footer class="b-footer"><div class="b-footer-in">
<div><img src="assets/logo-1608-neige.svg" alt="1608" width="130" height="26"><p>Mille-Six-Cent-Huit. Marque indépendante du Québec.</p></div>
<nav aria-label="Boutique"><h2>Boutique</h2><a href="index.html#boutique">Tous les hoodies</a><a href="index.html?cat=numeros#boutique">Les numéros</a><a href="index.html?cat=quebec#boutique">Collection Québec</a><a href="commande.html">Suivre ma commande</a></nav>
<nav aria-label="Aide"><h2>Aide</h2><a href="index.html#infos">Livraison et paiement</a><a href="index.html#questions">Questions</a><a href="conditions-de-vente.html">Conditions de vente</a><a href="conditions.html">Conditions d’utilisation</a><a href="politique-confidentialite.html">Confidentialité</a></nav>
<div><h2>Nous joindre</h2><p><a href="mailto:${mail}">${mail}</a></p><p>Réponse en français, habituellement en moins de 48 h.</p></div>
</div><p class="b-copy">© 2026 1608 · Québec · <a href="conditions.html#propriete-intellectuelle">Propriété intellectuelle</a></p></footer>`;
}
function wishList(){try{return JSON.parse(localStorage.getItem('1608-wish')||'[]')}catch(_){return []}}
function saveWish(list){try{localStorage.setItem('1608-wish',JSON.stringify(list))}catch(_){}}
const iconHeart='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15 3.5 9.2A4.7 4.7 0 0 1 12 6.6a4.7 4.7 0 0 1 8.5 2.6C20.5 15 12 20.5 12 20.5Z"></path></svg>';
const colorKey=v=>String(v.variant||'').split(' / ')[0].trim();
const cap=t=>t.charAt(0)+t.slice(1).toLowerCase();
const groupOf=p=>P.filter(x=>x.name===p.name);
const shortName=p=>p.name.replace(' 1608','');
const quickSizesHtml=v=>`<span>Ajouter au panier · taille</span><div>${v.sizes.map(z=>`<button type="button" data-quick-size="${v.id}:${z}" aria-label="Ajouter ${v.name} en taille ${z} au panier">${z}</button>`).join('')}</div>`;
function shopCard(p){
 const g=groupOf(p),liked=wishList().includes(p.id);
 const sw=g.length>1?`<div class="b-sw" role="group" aria-label="Couleur de ${p.name}">${g.map(v=>`<button type="button" data-swatch="${v.id}" aria-pressed="${v.id===p.id}" aria-label="${cap(colorKey(v))}" title="${cap(colorKey(v))}" style="--sw:${v.swatch||'#999'}"></button>`).join('')}</div>`:'';
 return `<article class="b-card" data-id="${p.id}">
<div class="b-card-media"><a class="b-card-img" data-card-link href="${productUrl(p.id)}" tabindex="-1" aria-hidden="true">
<img src="${p.photos[0]}" alt="" loading="lazy" decoding="async" width="900" height="900"><img class="b-card-alt" src="${p.photos[1]}" alt="" loading="lazy" decoding="async" width="900" height="900"></a>
<button class="b-wish" type="button" data-wish="${p.id}" aria-pressed="${liked}" aria-label="${liked?'Retirer des favoris':'Ajouter aux favoris'} : ${p.name}">${iconHeart}</button>
<div class="b-quick" data-quick="${p.id}"><button class="b-quick-toggle" type="button" data-quick-toggle aria-expanded="false" aria-label="Ajout rapide : ${p.name}">+</button>
<div class="b-quick-panel" role="group" aria-label="Choisir une taille pour ${p.name}" data-quick-panel>${quickSizesHtml(p)}</div></div></div>
<a class="b-card-text" data-card-link href="${productUrl(p.id)}"><h3>${shortName(p)}</h3><p data-card-price>${currency(p.price)}</p></a>${sw}</article>`;
}
function applyVariant(art,v){
 const liked=wishList().includes(v.id);
 art.dataset.id=v.id;
 art.querySelectorAll('[data-card-link]').forEach(a=>{a.href=productUrl(v.id)});
 const im=art.querySelectorAll('.b-card-img img');if(im[0])im[0].src=v.photos[0];if(im[1])im[1].src=v.photos[1];
 const pr=art.querySelector('[data-card-price]');if(pr)pr.textContent=currency(v.price);
 const w=art.querySelector('.b-wish');if(w){w.dataset.wish=v.id;w.setAttribute('aria-pressed',String(liked));w.setAttribute('aria-label',(liked?'Retirer des favoris':'Ajouter aux favoris')+' : '+v.name)}
 const q=art.querySelector('.b-quick');if(q){q.dataset.quick=v.id;q.classList.remove('is-open');q.querySelector('[data-quick-toggle]')?.setAttribute('aria-expanded','false');const pn=q.querySelector('[data-quick-panel]');if(pn)pn.innerHTML=quickSizesHtml(v)}
 art.querySelectorAll('[data-swatch]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.swatch===v.id)));
}
function mountShell(){
const h=$('[data-site-header]'),f=$('[data-site-footer]');if(h)h.innerHTML=header();if(f)f.innerHTML=footer();
document.body.insertAdjacentHTML('beforeend',`
<div class="backdrop" data-backdrop></div>
<aside class="drawer" data-cart-drawer role="dialog" aria-modal="true" aria-hidden="true" aria-labelledby="cart-heading">
 <div class="drawer-head"><h2 id="cart-heading">Votre panier <span data-drawer-count></span></h2><button type="button" data-overlay-close aria-label="Fermer le panier">×</button></div>
 <div class="drawer-body" data-cart-lines></div>
 <div class="drawer-footer"><div class="drawer-subtotal"><span>Articles</span><b data-cart-subtotal>0 $</b></div><div class="drawer-promo" data-cart-promo hidden><span data-cart-promo-label>Rabais</span><b data-cart-discount>−0 $</b></div><div class="drawer-promo" data-cart-ship-row><span>Livraison</span><b data-cart-shipping>—</b></div><div class="drawer-total"><span>Total</span><strong data-cart-total>0 $</strong></div><button class="button dark" type="button" data-checkout-info>Passer à la caisse</button><p class="drawer-ship" data-cart-ship-note></p></div>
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
{const gm=$('[data-gift-meter]');if(gm){const ratio=cart.length?Math.min(1,pricing.total/window.STORE_FREE_SHIPPING_FROM):0;gm.style.setProperty('--gm',String(ratio));gm.classList.toggle('done',ratio>=1)}const sh=$('[data-cart-shipping]');if(sh)sh.textContent=cart.length?(pricing.shipping?currency(pricing.shipping):'Incluse'):'—';const nt=$('[data-cart-ship-note]');if(nt)nt.textContent='Livraison incluse partout au Canada. Aucune taxe ajoutée.'}
$('[data-cart-subtotal]').textContent=currency(pricing.subtotal);
$('[data-cart-promo]').hidden=!pricing.percent;
$('[data-cart-promo-label]').textContent='Rabais −'+pricing.percent+' %';
$('[data-cart-discount]').textContent='−'+currency(pricing.discount);

if(!cart.length){el.innerHTML='<div class="drawer-empty"><strong>Votre panier est vide.</strong><a href="index.html#boutique" class="button outline" data-overlay-close>Voir la boutique</a></div>';return;}
el.innerHTML=cart.map((line,i)=>{const p=productById(line.id);if(!p)return '';return `
<div class="cart-line"><a href="${productUrl(p.id)}"><img src="${p.photos[0]}" alt="${p.name}"></a><div><a href="${productUrl(p.id)}"><h3>${p.name}</h3></a><p>${cap(colorKey(p))} · taille ${line.size}</p><strong>${currency(p.price*line.qty)}</strong>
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
 cart=next;save();syncCart();try{window.dispatchEvent(new CustomEvent('1608:cart-added',{detail:items[0].id}))}catch(_){}openOverlay('cart');toast(message);return true;
}
function addToCart(id,size,qty){
 return addItemsToCart([{id,size,qty}],'Pièce ajoutée au panier.');
}
function search(query){
const el=$('[data-search-results]');if(!el)return;
const q=(query||'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
if(!q){el.innerHTML='<p>Cherche un hoodie par son nom.</p>';return}
const results=P.filter(p=>[p.name,p.variant,p.fit,p.material].join(' ').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').includes(q));
el.innerHTML=results.length?results.map(p=>`<a class="search-result" href="${productUrl(p.id)}"><img src="${p.photos[0]}" alt=""><span>${p.name}<small>${cap(colorKey(p))}</small></span><b>${currency(p.price)}</b></a>`).join(''):'<p>Aucune pièce trouvée.</p>';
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
const count=$('[data-collection-count]');const modelCount=l=>new Set(l.map(p=>p.name)).size;
const state={cat:'all',sort:'default',sizes:[]};
const params=new URLSearchParams(location.search);
if(['numeros','quebec','wish'].includes(params.get('cat')))state.cat=params.get('cat');
function visible(){
 let list=P.filter(p=>state.cat==='all'||(state.cat==='wish'?wishList().includes(p.id):state.cat==='numeros'?!!p.launch:state.cat==='quebec'?!p.launch:p.category===state.cat));
 if(state.sizes.length)list=list.filter(p=>state.sizes.some(z=>p.sizes.includes(z)));
 if(state.sort==='asc')list=[...list].sort((x,y)=>x.price-y.price);
 if(state.sort==='desc')list=[...list].sort((x,y)=>y.price-x.price);
 const seen=new Set();
 return list.filter(p=>seen.has(p.name)?false:(seen.add(p.name),true));
}
function draw(){
 const list=visible();
 const head=(t,x)=>`<div class="b-group"><h2>${t}</h2><p>${x}</p></div>`,part=f=>list.filter(f).map(shopCard).join('');
 grid.innerHTML=list.length?(state.cat==='all'&&state.sort==='default'?head('Les numéros','Chaque numéro est une date du Québec.')+part(p=>p.launch)+head('Collection Québec','Fleurdelisé, Je me souviens, Kébec et les autres.')+part(p=>!p.launch):list.map(shopCard).join('')):'<p class="b-empty">'+(state.cat==='wish'?'Aucun favori pour l’instant. Touche le cœur sur un hoodie pour le garder ici.':'Aucun hoodie ne correspond à ces filtres.')+'</p>';
 if(count)count.textContent=list.length+(list.length>1?' designs':' design');
 $$('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===state.cat)));
 $$('[data-size-filter]').forEach(b=>b.setAttribute('aria-pressed',String(state.sizes.includes(b.dataset.sizeFilter))));
 const w=$('[data-wish-count]');if(w)w.textContent=wishList().length?'('+wishList().length+')':'';
}
draw();
$$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>{state.cat=btn.dataset.filter;draw()}));
$$('[data-go]').forEach(a=>a.addEventListener('click',()=>{state.cat=a.dataset.go;draw()}));
$$('[data-size-filter]').forEach(btn=>btn.addEventListener('click',()=>{const z=btn.dataset.sizeFilter;state.sizes=state.sizes.includes(z)?state.sizes.filter(x=>x!==z):[...state.sizes,z];draw()}));
$('[data-sort]')?.addEventListener('change',e=>{state.sort=e.target.value;draw()});
$('[data-clear-filters]')?.addEventListener('click',()=>{state.cat='all';state.sort='default';state.sizes=[];const so=$('[data-sort]');if(so)so.value='default';draw()});
bindCards(grid,()=>{if(state.cat==='wish')draw()});
}
function bindCards(grid,onWish){
grid.addEventListener('click',e=>{
 const swb=e.target.closest('[data-swatch]');
 if(swb){const v=P.find(x=>x.id===swb.dataset.swatch);const art=swb.closest('.b-card');if(v&&art)applyVariant(art,v);return}
 const wish=e.target.closest('[data-wish]');
 if(wish){const id=wish.dataset.wish;let l=wishList();const on=!l.includes(id);l=on?[...l,id]:l.filter(x=>x!==id);saveWish(l);
  wish.setAttribute('aria-pressed',String(on));toast(on?'Ajouté aux favoris.':'Retiré des favoris.');
  const w=$('[data-wish-count]');if(w)w.textContent=l.length?'('+l.length+')':'';
  if(onWish)onWish();return}
 const tog=e.target.closest('[data-quick-toggle]');
 if(tog){const q=tog.closest('.b-quick');const open=!q.classList.contains('is-open');$$('.b-quick.is-open',grid).forEach(x=>{x.classList.remove('is-open');x.querySelector('[data-quick-toggle]').setAttribute('aria-expanded','false')});
  if(open){q.classList.add('is-open');tog.setAttribute('aria-expanded','true')}return}
 const sz=e.target.closest('[data-quick-size]');
 if(sz){const [id,size]=sz.dataset.quickSize.split(':');addToCart(id,size,1);
  const q=sz.closest('.b-quick');q?.classList.remove('is-open');q?.querySelector('[data-quick-toggle]')?.setAttribute('aria-expanded','false')}
});
document.addEventListener('click',e=>{if(!e.target.closest('.b-quick'))$$('.b-quick.is-open',grid).forEach(x=>{x.classList.remove('is-open');x.querySelector('[data-quick-toggle]').setAttribute('aria-expanded','false')})});
}
function updateGallery(i){
if(!selectedProduct)return;
currentImage=i;
const main=$('[data-gallery-main]'),img=$('[data-gallery-image]');
if(img){img.src=selectedProduct.photos[i];img.alt=`${selectedProduct.name} — ${/-dos\./.test(selectedProduct.photos[i])?'dos':'devant'}`;}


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
    <div class="outfit-prices">${pricing.discount>0?`<del>${currency(pricing.subtotal)}</del>`:''}<strong>${currency(pricing.total)}</strong></div>
    ${pricing.discount>0?`<span class="outfit-savings">ÉCONOMISE ${currency(pricing.discount)} SUR LES DEUX PIÈCES</span>`:'<span class="outfit-savings">LES DEUX PIÈCES EN UN CLIC</span>'}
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
  <div class="outfit-foot"><span>1 DE CHAQUE · TAILLES AU CHOIX · AUCUNE TAXE AJOUTÉE</span>
    <a href="${productUrl(matching.id)}">VOIR LE ${pairName} <span aria-hidden="true">↗</span></a>
  </div>
 </section>`;
}
function initProduct(){
const id=document.body.dataset.productId || new URLSearchParams(location.search).get('id');
const p=productById(id);
if(!p){$('#main').innerHTML='<div class="b-wrap b-plain"><h1>Ce hoodie est introuvable.</h1><p>Cette fiche n’existe pas ou n’est plus offerte.</p><a class="button dark" href="index.html#boutique">Voir la boutique</a></div>';document.title='Introuvable — 1608';return;}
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
const side=u=>/-dos\./.test(u)?'dos':'devant';
const g=groupOf(p),story=productStories[p.id]||p.story;
const colors=g.length>1?`<div class="b-opt"><span>Couleur : <b>${cap(colorKey(p))}</b></span></div>
    <div class="b-colors">${g.map(v=>`<a href="${productUrl(v.id)}" title="${cap(colorKey(v))}" aria-label="${cap(colorKey(v))}"${v.id===p.id?' aria-current="true"':''} style="--sw:${v.swatch||'#999'}"></a>`).join('')}</div>`:'';
const target=$('[data-product-shell]');
target.innerHTML=`
<div class="b-wrap b-product" id="product-top">
  <div class="b-gallery">
    <button class="b-gallery-main" data-gallery-main type="button" aria-label="Agrandir la photo"><img data-gallery-image src="${p.photos[0]}" alt="${p.name} — ${side(p.photos[0])}" width="1200" height="1200"></button>
    <div class="b-thumbs" role="group" aria-label="Photos du hoodie">
      ${p.photos.map((url,i)=>`<button type="button" data-gallery-thumb="${i}" aria-label="Voir le ${side(url)}" aria-pressed="${i===0}"><img src="${url}" alt="" width="300" height="300" loading="lazy"></button>`).join('')}
    </div>
  </div>
  <div class="b-buy">
    <h1>${shortName(p)}</h1>
    <p class="b-price">${currency(p.price)}<span>Livraison incluse · aucune taxe ajoutée</span></p>
    ${colors}
    <div class="b-opt"><span>Taille</span><button type="button" class="b-link" data-guide-open>Guide des tailles</button></div>
    <div class="b-sizes" data-size-list-placeholder role="group" aria-label="Choisir une taille">${p.sizes.map(size=>`<button type="button" data-size="${size}" aria-pressed="false">${size}</button>`).join('')}</div>
    <p class="size-error" data-size-error role="status"></p>
    <div class="b-row"><div class="b-qty"><button type="button" data-qty-minus aria-label="Diminuer la quantité">−</button><span data-quantity>1</span><button type="button" data-qty-plus aria-label="Augmenter la quantité">+</button></div>
      <button class="b-btn" type="button" data-add-main>Ajouter au panier</button>
    </div>
    ${renderProductOffer(p)}
    <p class="b-desc">${p.description}</p>
    ${story&&story.copy?`<p class="b-desc">${story.copy}</p>`:''}
    <ul class="b-points"><li>Livraison incluse partout au Canada</li><li>Imprimé sur commande : compte 10 à 17 jours (estimation)</li><li>Paiement par virement Interac à la caisse</li></ul>
    <div class="b-acc">
      <details><summary>Détails</summary><ul>${p.features.map(x=>`<li>${x}</li>`).join('')}</ul></details>
      <details data-size-guide><summary>Tailles</summary><p>Tailles offertes : ${p.sizes.join(', ')}. Coupe oversize. Ouvre le guide des tailles pour trouver la tienne.</p></details>
      <details><summary>Livraison et retours</summary><p>Livraison incluse partout au Canada. Fabrication en 1 à 3 jours, transport en 9 à 14 jours : ce sont des estimations, pas des garanties.</p><p>Vente finale : pas de retour ni d’échange pour un changement d’avis ou une erreur de taille. On rembourse ou on remplace si tu reçois le mauvais article, un article défectueux, ou si ton colis n’est pas arrivé 30 jours après ton paiement. Tes garanties légales s’appliquent toujours.</p></details>
    </div>
  </div>
</div>`;
const seen=new Set([p.name]);
const related=P.filter(x=>seen.has(x.name)?false:(seen.add(x.name),true)).slice(0,4);
const relatedGrid=$('[data-related-grid]');if(relatedGrid){relatedGrid.innerHTML=related.map(shopCard).join('');bindCards(relatedGrid)}
$$('[data-gallery-thumb]').forEach(btn=>btn.addEventListener('click',()=>updateGallery(Number(btn.dataset.galleryThumb))));
$('[data-gallery-main]')?.addEventListener('click',e=>e.currentTarget.classList.toggle('zoomed'));
$$('[data-size]').forEach(btn=>btn.addEventListener('click',()=>{
 chosenSize=btn.dataset.size;
 $$('[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(b===btn)));
 $('[data-size-error]').textContent='';
 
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
const sticky=$('[data-mobile-product]');if(sticky){sticky.hidden=false;sticky.innerHTML=`<span>${shortName(p)}<strong>${currency(p.price)}</strong></span><button class="b-btn" type="button" data-add-mobile>Ajouter au panier</button>`;sticky.querySelector('[data-add-mobile]').addEventListener('click',purchase);}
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
 if(/[?&]notrack=1/.test(location.search)){localStorage.setItem('1608-notrack','1');document.addEventListener('DOMContentLoaded',()=>{const t=document.querySelector('[data-toast]');if(t){t.textContent='Cet appareil ne compte plus dans les statistiques.';t.classList.add('show');setTimeout(()=>t.classList.remove('show'),5000)}})}
 if(/[?&]notrack=0/.test(location.search))localStorage.removeItem('1608-notrack');
 if(localStorage.getItem('1608-notrack')==='1')return;
}catch(_){}
if(navigator.doNotTrack==='1'||navigator.globalPrivacyControl===true)return;
let sid='';
try{sid=sessionStorage.getItem('1608-sid')||'';if(!/^[a-z0-9]{12,32}$/.test(sid)){const b=new Uint8Array(10);crypto.getRandomValues(b);sid=Array.from(b).map(v=>(v%36).toString(36)).join('')+Date.now().toString(36);sessionStorage.setItem('1608-sid',sid)}}catch(_){return}
const device=/ipad|tablet/i.test(navigator.userAgent)?'tablet':/mobi|android|iphone/i.test(navigator.userAgent)?'mobile':'desktop';
const path=()=>location.pathname.replace(/^\/1608qc(?=\/)/,'')||'/';
function send(events){
 const base=(window.STORE_MANUAL_PAYMENT||{}).trackUrl||'https://1608-track.1608qc.workers.dev';if(typeof base!=='string'||!/^https:\/\//.test(base))return;
 try{fetch(base.replace(/\/$/,'')+'/api/t',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({sid,device,events}),keepalive:true,mode:'cors',credentials:'omit'}).catch(()=>{})}catch(_){}
}
document.addEventListener('DOMContentLoaded',()=>{
 let ref='';try{const h=new URL(document.referrer).hostname.replace(/^www\./,'');if(h&&h!==location.hostname)ref=h}catch(_){}
 const p=path(),ev=[{type:'pageview',path:p,ref}];
 const m=p.match(/^\/produit-([a-z0-9-]+)\.html$/);if(m)ev.push({type:'product',path:p,product:m[1]});
 if(/^\/checkout(\.html)?$/.test(p))ev.push({type:'checkout',path:p});
 send(ev);
 window.addEventListener('1608:cart-added',e=>send([{type:'cart',path:path(),product:typeof e.detail==='string'?e.detail:''}]));
 window.addEventListener('1608:purchase',()=>send([{type:'purchase',path:path()}]));
});
})();
