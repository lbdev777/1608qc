/* Administration 1608 (protégée par Cloudflare Access). Toutes les données sont insérées via textContent. */
(()=>{'use strict';
const $=s=>document.querySelector(s);
const money=c=>(c/100).toFixed(2).replace('.',',')+' $';
const CAT=window.__CAT||{};
let statuses=[],filter='',query='',orders=[],tab='home',statsLoaded=false,openId=null,homeStats=null;
let range='30d',vrange='7d',metric='sales',visits=[],foreign=0,vfilter='',openSid=null,showMe=false,own=0,ownCity='';
const me=()=>showMe?'&moi=1':'';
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
const reload=()=>tab==='home'?loadHome():tab==='orders'?loadOrders():tab==='visitors'?loadVisitors():tab==='system'?loadSystem():window.dispatchEvent(new Event('1608:refresh'));
const redraw=()=>tab==='home'?drawHome():tab==='visitors'?drawVisitors():drawOrders();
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
function pct(cur,prev){if(!prev)return[cur?'nouveau':'—',''];const p=Math.round((cur-prev)/prev*100);return[(p>=0?'↗ ':'↘ ')+Math.abs(p)+' %',p>=0?'up':'down']}
const METRICS=[['sessions','Sessions'],['sales','Ventes totales'],['orders','Commandes'],['conv','Taux de conversion']];
const NS='http://www.w3.org/2000/svg';
function svg(tag,attrs,txt){const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(txt!=null)e.textContent=txt;return e}
/* Les seaux (heures ou jours, en UTC comme sur le serveur) de la période choisie et de la période d'avant. */
function buckets(r){const h=r==='24h',n=h?24:r==='7d'?7:30,step=h?36e5:864e5,now=Date.now(),key=t=>new Date(t).toISOString().slice(0,h?13:10),cur=[],prev=[];
 for(let i=n;i>=0;i--){cur.push(key(now-i*step));prev.push(key(now-(i+n)*step))}return{cur,prev,h}}
function seriesFor(s,m,B){
 const map=a=>Object.fromEntries((a||[]).map(r=>[r.b,r.v])),cs=map(s.series),ps=map(s.prevSeries),od=Object.fromEntries((s.salesSeries||[]).map(r=>[r.b,r]));
 const val=(k,ses)=>m==='sessions'?(ses[k]||0):m==='sales'?(od[k]?od[k].s:0):m==='orders'?(od[k]?od[k].v:0):(ses[k]&&od[k]?od[k].v/ses[k]*100:0);
 return{cur:B.cur.map(k=>val(k,cs)),prev:B.prev.map(k=>val(k,ps))};
}
function drawChart(){
 const s=homeStats,box=$('#hm-chart'),leg=$('#hm-leg');box.textContent='';leg.textContent='';if(!s)return;
 /* le dessin prend la largeur réelle de la carte : le texte des axes reste lisible au téléphone */
 const B=buckets(range),d=seriesFor(s,metric,B),W=Math.max(300,Math.round(box.getBoundingClientRect().width)||800),H=W<520?190:230,L=52,R=10,T=12,M=28,n=d.cur.length;
 box.setAttribute('viewBox','0 0 '+W+' '+H);
 const max=Math.max(1,...d.cur,...d.prev),x=i=>L+i/(n-1)*(W-L-R),y=v=>T+(1-v/max)*(H-T-M);
 const fmt=v=>metric==='sales'?Math.round(v/100)+' $':metric==='conv'?v.toFixed(v<10?1:0).replace('.',',')+' %':String(Math.round(v));
 [0,.5,1].forEach(f=>{const yy=y(max*f);box.append(svg('line',{x1:L,x2:W-R,y1:yy,y2:yy,class:'gr'}),svg('text',{x:L-8,y:yy+4,class:'ax','text-anchor':'end'},fmt(max*f)))});
 const path=a=>a.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join(' ');
 box.append(svg('path',{d:path(d.cur)+' L'+x(n-1)+' '+y(0)+' L'+x(0)+' '+y(0)+' Z',class:'ar'}),svg('path',{d:path(d.prev),class:'pv'}),svg('path',{d:path(d.cur),class:'ln'}));
 const lab=k=>B.h?new Date(k+':00:00Z').toLocaleTimeString('fr-CA',{hour:'2-digit',minute:'2-digit'}):new Date(k+'T12:00:00Z').toLocaleDateString('fr-CA',{day:'numeric',month:'short'});
 [0,Math.floor((n-1)/2),n-1].forEach((i,j)=>box.append(svg('text',{x:x(i),y:H-8,class:'ax','text-anchor':j===0?'start':j===2?'end':'middle'},lab(B.cur[i]))));
 leg.append(el('span',lab(B.cur[0])+' – '+lab(B.cur[n-1]),'lg-cur'),el('span',lab(B.prev[0])+' – '+lab(B.prev[n-1]),'lg-prev'));
}
function drawHome(){
 const s=homeStats,k=$('#hm-kpis');k.textContent='';
 if(s){const cv=(o,n)=>n?o/n*100:0,vals={sessions:[String(s.sessions),pct(s.sessions,s.prev.sessions)],sales:[money(s.sales),pct(s.sales,s.prev.sales)],orders:[String(s.orders),pct(s.orders,s.prev.orders)],
   conv:[s.sessions?cv(s.orders,s.sessions).toFixed(2).replace('.',',')+' %':'—',pct(cv(s.orders,s.sessions),cv(s.prev.orders,s.prev.sessions))]};
  METRICS.forEach(([id,l])=>{const b=el('button',null,'mt-b');b.type='button';b.setAttribute('aria-pressed',String(id===metric));b.append(el('span',l,'mt-l'),el('b',vals[id][0]),el('small',vals[id][1][0],'delta '+vals[id][1][1]));b.onclick=()=>{metric=id;drawHome()};k.append(b)});
  $('#hm-live').textContent=s.live+(s.live>1?' visiteurs en ce moment':' visiteur en ce moment');
 }
 drawChart();
 const todo=$('#hm-todo');todo.textContent='';
 const tile=(st,label)=>{const l=orders.filter(o=>st.includes(o.status)),b=el('button',null,'tile'+(l.length?'':' off'));b.type='button';
  b.append(el('b',String(l.length)),el('span',label),el('small',l.length?money(l.reduce((t,o)=>t+o.total,0)):'rien à faire'));b.onclick=()=>{filter=l.length?l[0].status:'';show('orders')};todo.append(b)};
 tile(UNPAID,'Paiements en attente');tile(['Payé (Interac)'],'À lancer en production');tile(['En production'],'En production');
 const ul=$('#hm-recent');ul.textContent='';orders.slice(0,5).forEach(o=>ul.append(row(o)));
 if(!orders.length)ul.append(el('li','Aucune commande pour l’instant.','muted pad'));
 const vu=$('#hm-visitors');vu.textContent='';visits.slice(0,5).forEach(v=>vu.append(vrow(v)));
 if(!visits.length)vu.append(el('li','Aucun visiteur du Canada depuis 7 jours.','muted pad'));
 $('#hm-note').textContent='Sessions et visiteurs : Canada seulement'+(showMe?'':', sans tes propres visites ('+ownCity+')')+'. Ventes : commandes réelles, sauf les annulées. Courbe pointillée : la période précédente.';
 navCount();
}
async function loadHome(){
 try{const [s,j,v]=await Promise.all([api('stats?range='+range+me()),api('orders'),api('sessions?range=7d'+me())]);homeStats=s;orders=j.orders;statuses=j.statuses;visits=v.sessions;foreign=v.foreign;own=v.own;ownCity=v.ownCity;$('#hm-state').textContent='';drawHome()}
 catch(e){$('#hm-state').textContent=e.message}
}
/* ---------- Visiteurs : le parcours de chaque session et une estimation de la raison du départ ---------- */
const fmtDur=s=>s<60?Math.round(s)+' s':Math.floor(s/60)+' min '+String(Math.round(s%60)).padStart(2,'0');
const clock=iso=>{const d=new Date(iso);return isNaN(d)?'':d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0')};
const SRC=r=>!r?'Direct':/google\./.test(r)?'Google':/facebook\./.test(r)?'Facebook':/instagram\./.test(r)?'Instagram':/tiktok\./.test(r)?'TikTok':r;
const DEV={mobile:'Téléphone',desktop:'Ordinateur',tablet:'Tablette'};
const STEP=[['Accueil seulement','ghost'],['A vu un hoodie','info'],['Panier abandonné','attn'],['Caisse abandonnée','warn'],['Commande','ok']];
const pname=id=>CAT[id]?CAT[id].n+(CAT[id].v?' ('+CAT[id].v.split(' / ')[0].toLowerCase()+')':''):id+' (retiré de la boutique)';
function look(s){
 /* une fiche ou la caisse envoie déjà son propre événement : on ne garde pas la « page vue » en double */
 const ev=s.events.filter(e=>!(e.type==='pageview'&&/^\/(produit-|checkout)/.test(e.path||''))),has=t=>s.events.some(e=>e.type===t);
 const prods=[...new Set(s.events.filter(e=>e.type==='product'&&e.product).map(e=>e.product))];
 return{ev,prods,step:has('purchase')?4:has('checkout')?3:has('cart')?2:prods.length?1:0,dur:(new Date(s.last)-new Date(s.first))/1000};
}
function why(s,k){
 const gone=k.prods.filter(p=>!CAT[p]),d=fmtDur(k.dur);let t;
 if(k.step===4)t='A passé une commande. Rien à corriger ici.';
 else if(k.step===3)t='S’est rendu jusqu’à la caisse sans commander. Hypothèse la plus probable : le paiement par virement Interac seulement, sans carte. Autres possibilités : le formulaire, ou le délai de 10 à 17 jours.';
 else if(k.step===2)t='A mis un hoodie au panier, puis est parti avant la caisse. C’est le visiteur le plus proche d’un achat. Hypothèses : il voulait voir le total, comparer ou y repenser.';
 else if(k.prods.length>=3)t='A ouvert '+k.prods.length+' fiches en '+d+' sans rien ajouter au panier : il magasinait pour vrai. Hypothèses : aucun design ne l’a décidé, pas de photo portée ni d’avis pour le rassurer, ou le prix.';
 else if(k.step===1)t='A ouvert '+(k.prods.length>1?'deux fiches':'une fiche')+', sans ajouter au panier ni aller plus loin. Hypothèses : simple curiosité, pas assez de preuve (photo portée, avis), ou le prix.';
 else if(k.ev.length<=1)t='Une seule page vue, puis départ'+(s.ref?' (arrivé de '+SRC(s.ref)+')':'')+'. Hypothèse : clic de curiosité, ou la page n’a pas donné envie d’ouvrir un hoodie.';
 else t='A parcouru l’accueil sans ouvrir une seule fiche. Hypothèse : rien ne lui a donné envie de cliquer.';
 if(gone.length)t+=' À noter : '+(gone.length>1?gone.length+' des pièces regardées ne sont':'une pièce regardée n’est')+' plus en vente.';
 return t;
}
function trail(s,k){
 const ul=el('ul',null,'tl');
 k.ev.forEach((e,i)=>{const nx=k.ev[i+1],li=el('li');
  const lab=e.type==='product'?'Regarde '+pname(e.product):e.type==='cart'?'Ajoute au panier'+(e.product?' : '+pname(e.product):''):e.type==='checkout'?'Arrive à la caisse':e.type==='purchase'?'Passe la commande':(e.path==='/'||e.path==='/index.html'?'Accueil':'Page '+String(e.path||'').replace(/^\//,''))+(i===0&&s.ref?' (arrive de '+SRC(s.ref)+')':'');
  li.append(el('time',clock(e.t)),el('span',lab),el('small',nx?fmtDur((new Date(nx.t)-new Date(e.t))/1000):'puis plus rien'));ul.append(li)});
 return ul;
}
function vrow(s){
 const k=look(s),li=el('li',null,'or'),b=el('button',null,'or-row vs-row');b.type='button';b.setAttribute('aria-expanded',String(openSid===s.sid));
 const cell=(t,cls)=>{const x=el('span',t,cls);b.append(x);return x},place=s.city||'Ville inconnue',dev=DEV[s.device]||s.device||'';
 cell(short(s.first),'or-date');cell(place,'or-name');cell(SRC(s.ref),'vs-src');cell(dev,'vs-dev');
 cell(k.ev.length+(k.ev.length>1?' étapes':' étape')+(k.prods.length?' · '+k.prods.length+(k.prods.length>1?' hoodies':' hoodie'):''),'vs-path');
 cell(null,'or-ful').append(badge(STEP[k.step][0],STEP[k.step][1]));cell(k.ev.length>1?fmtDur(k.dur):'—','or-n');
 b.onclick=()=>{openSid=openSid===s.sid?null:s.sid;redraw()};li.append(b);
 if(openSid===s.sid){const d=el('div',null,'cm-card'),w=el('div',null,'why');
  d.append(el('div',when(s.first)+' · '+place+(s.region?', '+s.region:'')+' · '+SRC(s.ref)+' · '+dev,'cm-meta'),trail(s,k));
  w.append(el('b','Pourquoi ce visiteur est parti (estimation)'),el('p',why(s,k)),el('small','Estimation automatique tirée du parcours : une piste, pas une certitude. Le temps passé sur la dernière page n’est pas mesuré.'));d.append(w);li.append(d)}
 return li;
}
function drawVisitors(){
 const all=visits.map(s=>[s,look(s)]),cnt=n=>all.filter(x=>x[1].step>=n).length,share=a=>all.length?Math.round(a/all.length*100)+' % des visiteurs':'';
 const k=$('#vs-kpis');k.textContent='';
 k.append(kpi('Visiteurs',String(all.length),'sessions du Canada'),kpi('Ont vu un hoodie',String(cnt(1)),share(cnt(1))),kpi('Ajout au panier',String(cnt(2)),share(cnt(2))),kpi('Rendus à la caisse',String(cnt(3)),cnt(4)+' commande(s)'));
 const f=$('#vs-filters');f.textContent='';
 [['','Tous'],['1','Ont vu un hoodie'],['2','Panier'],['3','Caisse'],['4','Commande']].forEach(([v,l])=>{const b=el('button',l);b.setAttribute('aria-pressed',String(v===vfilter));b.onclick=()=>{vfilter=v;drawVisitors()};f.append(b)});
 const ul=$('#vs-list'),list=all.filter(x=>!vfilter||x[1].step>=Number(vfilter));ul.textContent='';
 list.forEach(x=>ul.append(vrow(x[0])));
 if(!list.length)ul.append(el('li','Aucun visiteur pour ce filtre.','muted pad'));
 const mine=$('#vs-me'),t=el('button',showMe?'Les masquer':'Les afficher','lnk');t.type='button';t.onclick=()=>{showMe=!showMe;reload()};mine.textContent='';
 mine.append(el('span',own+' session(s) de '+ownCity+(showMe?' affichée(s)':' masquée(s)')+' : ce sont probablement tes propres visites. '),t,document.createTextNode(' · Pour ne plus être compté du tout, ouvre ce lien une fois sur chacun de tes appareils : '),link('exclure cet appareil','https://1608qc.com/?notrack=1'));
 $('#vs-note').textContent='Canada seulement'+(foreign?' : '+foreign+' session(s) venue(s) d’ailleurs masquée(s), surtout des robots.':'.')+' Aucun nom ni adresse IP : seulement la ville approximative, la source et les pages vues.';
}
async function loadVisitors(){
 try{const j=await api('sessions?range='+vrange+me());visits=j.sessions;foreign=j.foreign;own=j.own;ownCity=j.ownCity;$('#vs-state').textContent='';drawVisitors()}catch(e){$('#vs-state').textContent=e.message}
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
const TABS={home:'#tab-home',orders:'#tab-orders',visitors:'#tab-visitors',stats:'#tab-stats',system:'#tab-system'};
function show(t){
 if(!TABS[t])t='home';tab=t;
 Object.entries(TABS).forEach(([k,sel])=>{$(sel).hidden=k!==t});
 document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===t)));
 try{history.replaceState(null,'','#'+(t==='home'?'':t))}catch(_){}
 document.title='Administration — 1608 · '+({home:'Accueil',orders:'Commandes',visitors:'Visiteurs',stats:'Analyses',system:'Système'})[t];
 if(t==='stats'){loadStatsScripts();setTimeout(()=>window.dispatchEvent(new Event('resize')),0)}
 if(t==='system')loadSystem();
 if(t==='orders')loadOrders();
 if(t==='home')loadHome();
 if(t==='visitors')loadVisitors();
}
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>show(b.dataset.tab)));
$('#cm-refresh').onclick=reload;
function seg(id,set){const bs=document.querySelectorAll(id+' button');bs.forEach(b=>b.addEventListener('click',()=>{set(b.dataset.r);bs.forEach(x=>x.setAttribute('aria-pressed',String(x===b)));reload()}))}
seg('#hm-range',r=>{range=r});seg('#vs-range',r=>{vrange=r});
setInterval(()=>{if(document.hidden||openId||openSid||tab==='stats')return;reload()},60000);
window.addEventListener('hashchange',()=>show((location.hash||'').replace('#','')));
show((location.hash||'').replace('#','')||({'/commandes':'orders','/stats':'stats','/systeme':'system'})[location.pathname]||'home');
})();
