/* Administration 1608 (protégée par Cloudflare Access). Toutes les données sont insérées via textContent. */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const money=c=>(c/100).toFixed(2).replace('.',',')+' $';
const CAT=window.__CAT||{};
let statuses=[],filter='',query='',orders=[],tab='orders',statsLoaded=false;
const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
async function api(path,opt){
 const r=await fetch('/api/admin/'+path,{credentials:'same-origin',...opt,headers:{'content-type':'application/json'}});
 if(!r.ok)throw new Error(r.status===403?'Accès refusé (connexion Cloudflare Access requise).':r.status===503?'Administration non configurée côté serveur.':'Erreur '+r.status);
 return r.json();
}
const when=iso=>{try{return new Date(iso).toLocaleString('fr-CA')}catch(_){return iso||''}};
function link(text,href){const a=el('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
/* ---------- Commandes ---------- */
function card(o){
 const li=el('li',null,'cm-card');
 li.append(el('h2','#'+o.id+' · '+money(o.total)));
 li.append(el('div',when(o.created_at)+' · '+o.status,'cm-meta'));
 const ul=el('ul',null,'cm-items');
 o.items.forEach(i=>{const p=CAT[i.id],it=el('li',(p?p.n:i.id)+' — taille '+i.size+' × '+i.qty);if(p&&p.v){it.append(document.createElement('br'),el('small',p.v))}ul.append(it)});li.append(ul);
 const ship=o.total-o.subtotal+o.discount;
 li.append(el('div','Sous-total '+money(o.subtotal)+(o.discount?' · rabais −'+money(o.discount):'')+' · livraison '+(ship>0?money(ship):'gratuite'),'cm-meta'));
 const c=o.customer||{},cu=el('div',null,'cm-cust');
 if(c.error)cu.append(el('div',c.error));
 else{
  if(c.name)cu.append(el('div',c.name));
  if(c.email){const d=el('div');d.append(link(c.email,'mailto:'+c.email));cu.append(d)}
  if(c.phone){const d=el('div');d.append(link(c.phone,'tel:'+c.phone.replace(/[^\d+]/g,'')));cu.append(d)}
  const addr=[c.street,c.city,c.postal].filter(Boolean).join(', ');
  if(addr){const d=el('div');d.append(link(addr,'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(addr+', Canada')));cu.append(d)}
  if(c.note)cu.append(el('div','Note du client : '+c.note));
 }
 li.append(cu);
 if(o.notify_pending)li.append(el('div','⚠ Notification Telegram non confirmée'+(o.notify_error?' ('+o.notify_error+')':''),'cm-warn'));
 const row=el('div',null,'cm-row'),sel=el('select');
 statuses.forEach(s=>{const op=el('option',s);op.value=s;if(s===o.status)op.selected=true;sel.append(op)});
 const note=el('input');note.placeholder='Note interne (facultatif)';note.maxLength=500;note.value=o.note||'';
 const ok=el('button','Enregistrer');
 ok.onclick=async()=>{ok.disabled=true;try{await api('orders/'+encodeURIComponent(o.id)+'/status',{method:'POST',body:JSON.stringify({status:sel.value,note:note.value})});await loadOrders()}catch(e){alert(e.message)}ok.disabled=false};
 row.append(sel,note,ok);
 li.append(row);return li;
}
const hay=o=>{const c=o.customer||{};return [o.id,c.name,c.email,c.phone,c.city,c.postal,o.status].filter(Boolean).join(' ').toLowerCase()};
function drawOrders(){
 const f=$('#cm-filters');f.textContent='';
 ['',...statuses].forEach(s=>{const b=el('button',s||'Toutes');b.setAttribute('aria-pressed',String(s===filter));b.onclick=()=>{filter=s;drawOrders()};f.append(b)});
 const q=query.trim().toLowerCase();
 const list=orders.filter(o=>(!filter||o.status===filter)&&(!q||hay(o).includes(q))),ul=$('#cm-list');ul.textContent='';
 list.forEach(o=>ul.append(card(o)));
 $('#cm-state').textContent=list.length?list.length+' commande(s)':'Aucune commande.';
 const open=orders.filter(o=>o.status==='Commande reçue'||o.status==='Total confirmé'),sum=open.reduce((t,o)=>t+o.total,0);
 const s=$('#cm-summary');s.textContent='';
 [['À encaisser',open.length+' · '+money(sum)],['Total des commandes',String(orders.length)]].forEach(([l,v])=>{const d=el('div',l);d.prepend(el('b',v));s.append(d)});
}
async function loadOrders(){
 try{const j=await api('orders');orders=j.orders;statuses=j.statuses;drawOrders()}catch(e){$('#cm-state').textContent=e.message}
}
$('#cm-search').addEventListener('input',e=>{query=e.target.value;drawOrders()});
/* ---------- Système ---------- */
function sycard(title,big,lines,cls){const d=el('div',null,'sy-card');d.append(el('h3',title));const b=el('div',big,'big');if(cls)b.classList.add(cls);d.append(b);(lines||[]).forEach(t=>d.append(el('p',t)));return d}
async function loadSystem(){
 try{
  const j=await api('system');$('#sy-state').textContent='Connecté : '+(j.me||'');
  const g=$('#sy-grid');g.textContent='';
  const n=j.notifications||{},st=Object.fromEntries((j.byStatus||[]).map(r=>[r.status,r]));
  const total=(j.byStatus||[]).reduce((t,r)=>t+r.c,0),open=['Commande reçue','Total confirmé'].reduce((t,k)=>t+(st[k]?st[k].c:0),0),openSum=['Commande reçue','Total confirmé'].reduce((t,k)=>t+(st[k]?st[k].s:0),0);
  g.append(sycard('Prochain numéro de commande','#'+j.nextNumber,['Total reçu jusqu’ici : '+total+' commande(s)']));
  g.append(sycard('À encaisser',String(open),[money(openSum)+' en attente de virement Interac']));
  g.append(sycard('Alertes Telegram',n.pending?String(n.pending)+' en attente':'Tout est envoyé',[n.last_sent?'Dernier envoi : '+when(n.last_sent):'Aucun envoi pour l’instant',(n.errors&&n.errors.length)?'Dernière erreur : '+n.errors[0].last_error:'Aucune erreur'],n.pending?'sy-bad':'sy-ok'));
  g.append(sycard('Visites enregistrées',String(j.hits.c||0),[j.hits.last?'Dernière visite : '+when(j.hits.last):'Aucune visite pour l’instant','Seulement 1608qc.com']));
  (j.byStatus||[]).forEach(r=>g.append(sycard(r.status,String(r.c),[money(r.s)])));
  const ul=$('#sy-events');ul.textContent='';
  (j.events||[]).forEach(e=>{const li=el('li');li.append(el('time',when(e.at)),document.createTextNode('#'+e.order_id+' · '+e.type+(e.note?' · '+e.note:'')));ul.append(li)});
  if(!(j.events||[]).length)ul.append(el('li','Aucun événement.'));
 }catch(e){$('#sy-state').textContent=e.message}
}
/* ---------- Statistiques (chargées à la première ouverture) ---------- */
function loadStatsScripts(){
 if(statsLoaded)return;statsLoaded=true;
 ['/land.js','/stats.js'].reduce((p,src)=>p.then(()=>new Promise(res=>{const s=document.createElement('script');s.src=src;s.onload=s.onerror=res;document.body.append(s)})),Promise.resolve());
}
/* ---------- Onglets ---------- */
const TABS={orders:'#tab-orders',stats:'#tab-stats',system:'#tab-system'};
function show(t){
 if(!TABS[t])t='orders';tab=t;
 Object.entries(TABS).forEach(([k,sel])=>{$(sel).hidden=k!==t});
 document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
 try{history.replaceState(null,'','#'+(t==='orders'?'':t))}catch(_){}
 document.title='Administration — 1608 · '+({orders:'Commandes',stats:'Statistiques',system:'Système'})[t];
 if(t==='stats'){loadStatsScripts();setTimeout(()=>window.dispatchEvent(new Event('resize')),0)}
 if(t==='system')loadSystem();
 if(t==='orders')loadOrders();
}
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
$('#cm-refresh').onclick=()=>{if(tab==='orders')loadOrders();else if(tab==='system')loadSystem();else window.dispatchEvent(new Event('1608:refresh'))};
setInterval(()=>{if(document.hidden)return;if(tab==='orders')loadOrders();else if(tab==='system')loadSystem()},60000);
window.addEventListener('hashchange',()=>show((location.hash||'').replace('#','')));
show((location.hash||'').replace('#','')||({'/stats':'stats','/systeme':'system'})[location.pathname]||'orders');
})();
