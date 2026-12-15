/* Administration 1608 (protégée par Cloudflare Access). Toutes les données sont insérées via textContent. */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const money=c=>(c/100).toFixed(2).replace('.',',')+' $';
const CAT=window.__CAT||{};
let statuses=[],filter='',query='',orders=[],tab='home',statsLoaded=false,openId=null,homeStats=null;
const el=(t,txt,cls)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;if(cls)e.className=cls;return e};
async function api(path,opt){
 const r=await fetch('/api/admin/'+path,{credentials:'same-origin',...opt,headers:{'content-type':'application/json'}});
 if(!r.ok)throw new Error(r.status===403?'Accès refusé (connexion Cloudflare Access requise).':r.status===503?'Administration non configurée côté serveur.':'Erreur '+r.status);
 return r.json();
}
const when=iso=>{try{return new Date(iso).toLocaleString('fr-CA')}catch(_){return iso||''}};
const short=iso=>{try{return new Date(iso).toLocaleString('fr-CA',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}catch(_){return iso||''}};
const UNPAID=['Commande reçue','Total confirmé'],OPEN=[...UNPAID,'Payé (Interac)','En production'];
const badge=(t,c)=>el('span',t,'badge'+(c?' '+c:''));
const payBadge=s=>s==='Annulé'?badge('Annulée'):UNPAID.includes(s)?badge('Paiement en attente','warn'):badge('Payée');
const fulBadge=s=>s==='Payé (Interac)'?badge('À lancer','attn'):s==='En production'?badge('En production','info'):s==='Expédié'?badge('Expédiée'):s==='Livré'?badge('Livrée','ok'):badge(s==='Annulé'?'—':'En attente','ghost');
function kpi(label,value,sub,cls){const d=el('div',null,'card kpi');d.append(el('h3',label),el('div',value,'big'),el('div',sub||'','delta'+(cls?' '+cls:'')));return d}
const reload=()=>tab==='home'?loadHome():tab==='orders'?loadOrders():tab==='system'?loadSystem():window.dispatchEvent(new Event('1608:refresh'));
const redraw=()=>tab==='home'?drawHome():drawOrders();
function navCount(){const n=orders.filter(o=>OPEN.includes(o.status)).length,b=$('#nav-open');b.textContent=n;b.hidden=!n}
function link(text,href){const a=el('a',text);a.href=href;a.target='_blank';a.rel='noopener noreferrer';return a}
/* ---------- Commandes ---------- */
function card(o){
 const li=el('div',null,'cm-card');
 li.append(el('div',when(o.created_at)+' · '+o.status,'cm-meta'));
 const ul=el('ul',null,'cm-items');
 o.items.forEach(i=>{const p=CAT[i.id],it=el('li',(p?p.n:i.id)+' — taille '+i.size+' × '+i.qty);if(p&&p.v){it.append(document.createElement('br'),el('small',p.v))}ul.append(it)});li.append(ul);
 const ship=o.total-o.subtotal+o.discount;
 li.append(el('div','Sous-total '+money(o.subtotal)+(o.discount?' · rabais −'+money(o.discount):'')+' · livraison '+(ship>0?money(ship):'incluse'),'cm-meta'));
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
 ok.onclick=async()=>{ok.disabled=true;try{await api('orders/'+encodeURIComponent(o.id)+'/status',{method:'POST',body:JSON.stringify({status:sel.value,note:note.value})});await reload()}catch(e){alert(e.message)}ok.disabled=false};
 row.append(sel,note,ok);
 li.append(row);return li;
}
function row(o){
 const li=el('li',null,'or'),b=el('button',null,'or-row'),c=o.customer||{},n=o.items.reduce((t,i)=>t+i.qty,0);
 b.type='button';b.setAttribute('aria-expanded',String(openId===o.id));
 const cell=(t,cls)=>{const x=el('span',t,cls);b.append(x);return x};
 cell('#'+o.id,'or-id');cell(short(o.created_at),'or-date');cell(c.name||'—','or-name');cell(money(o.total),'or-total');
 cell(null,'or-pay').append(payBadge(o.status));cell(null,'or-ful').append(fulBadge(o.status));cell(n+(n>1?' articles':' article'),'or-n');
 b.onclick=()=>{openId=openId===o.id?null:o.id;redraw()};
 li.append(b);if(openId===o.id)li.append(card(o));return li;
}
const hay=o=>{const c=o.customer||{};return [o.id,c.name,c.email,c.phone,c.city,c.postal,o.status].filter(Boolean).join(' ').toLowerCase()};
function drawOrders(){
 const f=$('#cm-filters');f.textContent='';
 ['',...statuses].forEach(s=>{const b=el('button',s||'Toutes');b.setAttribute('aria-pressed',String(s===filter));b.onclick=()=>{filter=s;drawOrders()};f.append(b)});
 const q=query.trim().toLowerCase();
 const list=orders.filter(o=>(!filter||o.status===filter)&&(!q||hay(o).includes(q))),ul=$('#cm-list');ul.textContent='';
 list.forEach(o=>ul.append(row(o)));
 $('#cm-state').textContent=list.length?list.length+' commande(s)':'Aucune commande.';navCount();
 const open=orders.filter(o=>o.status==='Commande reçue'||o.status==='Total confirmé'),sum=open.reduce((t,o)=>t+o.total,0);
 const s=$('#cm-summary');s.textContent='';
 s.append(kpi('À encaisser',money(sum),open.length+' commande(s) en attente du virement'),kpi('Commandes',String(orders.length),'au total'));
}
async function loadOrders(){
 try{const j=await api('orders');orders=j.orders;statuses=j.statuses;drawOrders()}catch(e){$('#cm-state').textContent=e.message}
}
$('#cm-search').addEventListener('input',e=>{query=e.target.value;if(tab==='orders')drawOrders();else show('orders')});
/* ---------- Accueil ---------- */
function pct(cur,prev){if(!prev)return[cur?'nouveau':'',''];const p=Math.round((cur-prev)/prev*100);return[(p>=0?'▲ ':'▼ ')+Math.abs(p)+' % vs 30 jours précédents',p>=0?'up':'down']}
function drawHome(){
 const s=homeStats,k=$('#hm-kpis');k.textContent='';
 if(s)k.append(kpi('Ventes totales',money(s.sales),...pct(s.sales,s.prev.sales)),kpi('Commandes',String(s.orders),...pct(s.orders,s.prev.orders)),kpi('Sessions',String(s.sessions),...pct(s.sessions,s.prev.sessions)),
  kpi('Taux de conversion',s.sessions?(s.orders/s.sessions*100).toFixed(1).replace('.',',')+' %':'—','commandes ÷ sessions'));
 const todo=$('#hm-todo');todo.textContent='';
 const grp=(st,txt)=>{const l=orders.filter(o=>st.includes(o.status));if(!l.length)return;
  const li=el('li'),b=el('button',null,'todo-row');b.type='button';b.append(el('b',String(l.length)),el('span',(l.length>1?'Commandes ':'Commande ')+txt+' · '+money(l.reduce((t,o)=>t+o.total,0))),el('i','›'));
  b.onclick=()=>{filter=l[0].status;show('orders')};li.append(b);todo.append(li)};
 grp(UNPAID,'en attente du virement Interac');grp(['Payé (Interac)'],'payée(s) : à lancer en production');grp(['En production'],'en production');
 if(!todo.children.length)todo.append(el('li','Rien à traiter pour l’instant.','muted'));
 const ul=$('#hm-recent');ul.textContent='';orders.slice(0,5).forEach(o=>ul.append(row(o)));
 if(!orders.length)ul.append(el('li','Aucune commande pour l’instant.','muted pad'));
 navCount();
}
async function loadHome(){
 try{const [s,j]=await Promise.all([api('stats?range=30d'),api('orders')]);homeStats=s;orders=j.orders;statuses=j.statuses;$('#hm-state').textContent='';drawHome()}
 catch(e){$('#hm-state').textContent=e.message}
}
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
const TABS={home:'#tab-home',orders:'#tab-orders',stats:'#tab-stats',system:'#tab-system'};
function show(t){
 if(!TABS[t])t='home';tab=t;
 Object.entries(TABS).forEach(([k,sel])=>{$(sel).hidden=k!==t});
 document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
 try{history.replaceState(null,'','#'+(t==='home'?'':t))}catch(_){}
 document.title='Administration — 1608 · '+({home:'Accueil',orders:'Commandes',stats:'Analyses',system:'Système'})[t];
 if(t==='stats'){loadStatsScripts();setTimeout(()=>window.dispatchEvent(new Event('resize')),0)}
 if(t==='system')loadSystem();
 if(t==='orders')loadOrders();
 if(t==='home')loadHome();
}
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
$('#cm-refresh').onclick=reload;
setInterval(()=>{if(document.hidden||openId||tab==='stats')return;reload()},60000);
window.addEventListener('hashchange',()=>show((location.hash||'').replace('#','')));
show((location.hash||'').replace('#','')||({'/commandes':'orders','/stats':'stats','/systeme':'system'})[location.pathname]||'home');
})();
