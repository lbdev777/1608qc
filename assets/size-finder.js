/* 1608 / Trouve ta taille.
   Recommande une taille à partir des mesures RÉELLES du vêtement (tableau du fournisseur, à plat)
   et du tour de poitrine du client : mesuré s'il l'entre, sinon estimé d'après sa grandeur et son poids.
   Aucune donnée ne quitte l'appareil : tout est calculé ici. Les réponses sont gardées dans ce navigateur
   pour ne pas les redemander sur les autres fiches. */
(() => {
  'use strict';
  const STORE='1608-fit-v1';
  const PREFS={
    ajuste:{label:'Plus ajusté',hint:'Près du corps, sans être serré.'},
    prevu:{label:'Comme sur les photos',hint:'La coupe prévue pour cette pièce.'},
    ample:{label:'Encore plus ample',hint:'Plus de volume, plus décontracté.'}
  };
  const read=()=>{try{const v=JSON.parse(localStorage.getItem(STORE)||'null');return v&&typeof v==='object'?v:null}catch(_){return null}};
  const write=v=>{try{localStorage.setItem(STORE,JSON.stringify(v))}catch(_){}};
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const round=v=>Math.round(v);

  // Tour de poitrine approximatif (cm) d'après la grandeur (cm) et l'IMC. Ordre de grandeur seulement :
  // la recommandation le dit, et une mesure au ruban le remplace.
  function estimateChest(h,w){const bmi=w/((h/100)**2);return clamp(4.2+1.97*bmi+0.267*h,72,160)}
  // Taille de départ : repères unisexes standards de tour de poitrine du corps (cm), haut de chaque taille.
  const BANDS=[['S',94],['M',102],['L',110],['XL',118],['2XL',126],['3XL',999]];
  const HEIGHT=[['S',170],['M',178],['L',185],['XL',192],['2XL',999]];
  const bandIndex=(table,v)=>table.findIndex(b=>v<b[1]);
  const feel=e=>e<8?'Trop serré':e<18?'Ajusté':e<28?'Régulier':e<40?'Ample':'Très ample';

  function chestColumn(g){return g.columns.findIndex(c=>/POITRINE/.test(c))+1}
  function lengthColumn(g){return g.columns.findIndex(c=>/LONGUEUR/.test(c))+1}

  function recommend(g,product,a){
    const ci=chestColumn(g),li=lengthColumn(g);
    const sizes=(product&&product.sizes)||g.rows.map(r=>r[0]);
    const rows=g.rows.filter(r=>sizes.includes(r[0]));
    const body=a.chest||estimateChest(a.h,a.w);
    const list=rows.map(r=>({size:r[0],garment:r[ci]*2,ease:r[ci]*2-body,length:li?r[li]:null}));
    const order=BANDS.map(b=>b[0]);
    const want=Math.max(bandIndex(BANDS,body),bandIndex(HEIGHT,a.h)-1);
    let i=list.findIndex(x=>order.indexOf(x.size)>=want); if(i<0)i=list.length-1;
    if(a.pref==='ample'&&list[i+1])i++;
    if(a.pref==='ajuste'&&i>0&&list[i-1].ease>=10)i--;
    while(list[i].ease<(a.pref==='ajuste'?8:14)&&list[i+1])i++;      // jamais trop serré selon les vraies mesures
    let note='';
    if(list[i].ease<(a.pref==='ajuste'?8:14))note='Même en '+list[i].size+', cette pièce sera plus près du corps que prévu.';
    else if(a.h>=185&&!/BOXY/i.test((product&&product.fit)||'')&&list[i].length&&list[i].length<a.h*0.385-2&&list[i+1])note='Tu es grand : le '+list[i].size+' mesure '+list[i].length+' cm de long. Si tu aimes un hoodie plus long, prends le '+list[i+1].size+'.';
    return {list,index:i,body:round(body),measured:!!a.chest,note};
  }

  const MANNEQUIN='<svg class="sf-figure" viewBox="0 0 120 300" aria-hidden="true"><g fill="#c9cfc6"><circle cx="60" cy="24" r="17"/><path d="M38 52 Q60 44 82 52 L92 64 L100 140 Q101 147 95 147 L88 146 L82 92 L80 150 L84 288 Q84 294 77 294 L67 294 L62 176 L58 176 L53 294 L43 294 Q36 294 36 288 L40 150 L38 92 L32 146 L25 147 Q19 147 20 140 L28 64 Z"/></g></svg>';
  const ICON={
    ajuste:'<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M24 6 Q32 2 40 6 L48 10 L58 38 L50 41 L44 24 L44 52 L20 52 L20 24 L14 41 L6 38 L16 10 Z"/></svg>',
    prevu:'<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M23 6 Q32 2 41 6 L52 11 L61 39 L52 42 L46 25 L47 52 L17 52 L18 25 L12 42 L3 39 L12 11 Z"/></svg>',
    ample:'<svg viewBox="0 0 64 56" aria-hidden="true"><path d="M22 5 Q32 1 42 5 L56 11 L63 40 L53 43 L48 26 L50 53 L14 53 L16 26 L11 43 L1 40 L8 11 Z"/></svg>'
  };

  function html(){
    const prefs=Object.entries(PREFS).map(([k,v])=>'<label class="sf-pref"><input type="radio" name="sf-pref" value="'+k+'"'+(k==='prevu'?' checked':'')+'><span class="sf-pref-card">'+ICON[k]+'<strong>'+v.label+'</strong><small>'+v.hint+'</small></span></label>').join('');
    return [
      '<div class="sf" data-sf>',
      '<ol class="sf-steps" aria-hidden="true"><li data-sf-dot="1"><span>1</span></li><li data-sf-dot="2"><span>2</span></li><li data-sf-dot="3"><span>3</span></li><li data-sf-dot="4"><span>✓</span></li></ol>',
      // 1. grandeur et poids
      '<section class="sf-step" data-sf-step="1" aria-labelledby="sf-t1"><h3 id="sf-t1">Ta grandeur et ton poids</h3>',
      '<div class="sf-split">'+MANNEQUIN+'<div class="sf-fields">',
      '<div class="sf-field"><div class="sf-row"><label for="sf-h">Grandeur</label><output data-sf-hout></output></div><input id="sf-h" type="range" min="140" max="210" step="1" value="175" data-sf-h><div class="sf-scale"><span data-sf-hmin></span><span data-sf-hmax></span></div></div>',
      '<div class="sf-field"><div class="sf-row"><label for="sf-w">Poids</label><output data-sf-wout></output></div><input id="sf-w" type="range" min="40" max="150" step="1" value="70" data-sf-w><div class="sf-scale"><span data-sf-wmin></span><span data-sf-wmax></span></div></div>',
      '<div class="sf-units" role="group" aria-label="Unités"><button type="button" data-sf-units="metric" aria-pressed="true">cm · kg</button><button type="button" data-sf-units="imperial" aria-pressed="false">pi · lb</button></div>',
      '</div></div><button type="button" class="sf-next" data-sf-go="2">CONTINUER</button></section>',
      // 2. coupe
      '<section class="sf-step" data-sf-step="2" aria-labelledby="sf-t2" hidden><h3 id="sf-t2">Tu le veux comment ?</h3><div class="sf-prefs" role="radiogroup" aria-labelledby="sf-t2">'+prefs+'</div>',
      '<div class="sf-nav"><button type="button" class="sf-back" data-sf-go="1">← RETOUR</button><button type="button" class="sf-next" data-sf-go="3">CONTINUER</button></div></section>',
      // 3. tour de poitrine facultatif
      '<section class="sf-step" data-sf-step="3" aria-labelledby="sf-t3" hidden><h3 id="sf-t3">Ton tour de poitrine <em>(facultatif)</em></h3>',
      '<p class="sf-help">Pour une recommandation plus précise : fais le tour de ta poitrine avec un ruban à mesurer, sous les aisselles, sans serrer.</p>',
      '<div class="sf-chest"><input type="number" inputmode="decimal" min="60" max="170" step="0.5" placeholder="ex. 98" data-sf-chest aria-label="Tour de poitrine"><span data-sf-chest-unit>cm</span></div><p class="sf-error" data-sf-error role="alert"></p>',
      '<div class="sf-nav"><button type="button" class="sf-back" data-sf-go="2">← RETOUR</button><button type="button" class="sf-next" data-sf-result="1">VOIR MA TAILLE</button></div>',
      '<button type="button" class="sf-skip" data-sf-result="0">Je n’ai pas de ruban : estimer avec ma grandeur et mon poids</button></section>',
      // 4. résultat
      '<section class="sf-step sf-result" data-sf-step="4" aria-labelledby="sf-t4" hidden tabindex="-1"><p class="sf-kicker">TA TAILLE RECOMMANDÉE</p><h3 id="sf-t4" class="sf-big" data-sf-size></h3>',
      '<p class="sf-why" data-sf-why></p><p class="sf-note" data-sf-note hidden></p>',
      '<div class="sf-compare" data-sf-compare></div>',
      '<button type="button" class="sf-next sf-choose" data-sf-choose></button>',
      '<div class="sf-nav sf-nav-end"><button type="button" class="sf-back" data-sf-go="1">MODIFIER MES RÉPONSES</button></div>',
      '<p class="sf-fine">Estimation : taille de départ selon les repères unisexes standards, vérifiée avec les mesures du vêtement à plat (variation possible de 1 à 3 cm). Tes réponses restent sur ton appareil : rien n’est envoyé.</p></section>',
      '</div>'
    ].join('');
  }

  function init(modal,g,product){
    const root=modal.querySelector('[data-sf]'); if(!root)return;
    const $=s=>root.querySelector(s), $$=s=>[...root.querySelectorAll(s)];
    const st=Object.assign({h:175,w:70,pref:'prevu',chest:null,units:'metric',done:false},read()||{});
    const H=$('[data-sf-h]'),W=$('[data-sf-w]'),C=$('[data-sf-chest]');
    const ftIn=cm=>{const t=Math.round(cm/2.54);return Math.floor(t/12)+' pi '+(t%12)+' po'};
    function units(){
      const m=st.units==='metric';
      $$('[data-sf-units]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.sfUnits===st.units)));
      $('[data-sf-hmin]').textContent=m?'140':ftIn(140); $('[data-sf-hmax]').textContent=m?'210':ftIn(210);
      $('[data-sf-wmin]').textContent=m?'40':'88'; $('[data-sf-wmax]').textContent=m?'150':'331';
      $('[data-sf-chest-unit]').textContent=m?'cm':'po';
      C.placeholder=m?'ex. 98':'ex. 38,5';
      if(st.chest)C.value=m?String(st.chest):String(Math.round(st.chest/2.54*2)/2);
      show();
    }
    function show(){
      const m=st.units==='metric';
      $('[data-sf-hout]').textContent=m?st.h+' cm':ftIn(st.h);
      $('[data-sf-wout]').textContent=m?st.w+' kg':Math.round(st.w*2.20462)+' lb';
      H.value=st.h; W.value=st.w;
      const fig=$('.sf-figure'); if(fig)fig.style.height=(150+(st.h-140)*1.15)+'px';
    }
    function step(n){
      $$('[data-sf-step]').forEach(s=>{s.hidden=s.dataset.sfStep!==String(n)});
      $$('[data-sf-dot]').forEach(d=>{const k=Number(d.dataset.sfDot);d.classList.toggle('is-done',k<n);d.classList.toggle('is-on',k===n)});
    }
    function result(){
      const r=recommend(g,product,st), pick=r.list[r.index];
      $('[data-sf-size]').textContent=pick.size;
      const m=st.units==='metric', cm=v=>m?v+' cm':(v/2.54).toFixed(1).replace('.',',')+' po';
      $('[data-sf-why]').textContent='En '+pick.size+', ce vêtement fait '+cm(pick.garment)+' de tour de poitrine. Avec ton tour de poitrine '+(r.measured?'de ':'estimé à environ ')+cm(r.body)+', ça donne '+cm(Math.max(0,round(pick.ease)))+' d’aisance : '+feel(pick.ease).toLowerCase()+'.';
      const note=$('[data-sf-note]'); note.hidden=!r.note; note.textContent=r.note;
      const box=$('[data-sf-compare]'); box.textContent='';
      const max=Math.max(...r.list.map(x=>x.ease),45);
      r.list.forEach((x,k)=>{
        const row=document.createElement('button'); row.type='button'; row.className='sf-bar'+(k===r.index?' is-pick':'');
        row.setAttribute('aria-label','Taille '+x.size+' : '+feel(x.ease));
        const a=document.createElement('b'); a.textContent=x.size;
        const t=document.createElement('span'); t.className='sf-track';
        const f=document.createElement('i'); f.style.width=clamp(x.ease/max*100,3,100)+'%'; t.append(f);
        const l=document.createElement('em'); l.textContent=feel(x.ease);
        row.append(a,t,l); row.addEventListener('click',()=>choose(x.size)); box.append(row);
      });
      const btn=$('[data-sf-choose]'); btn.textContent='CHOISIR LA TAILLE '+pick.size; btn.onclick=()=>choose(pick.size);
      st.done=true; write(st); step(4);
      $('[data-sf-step="4"]').focus({preventScroll:true});
      try{window.dispatchEvent(new CustomEvent('1608:size-finder',{detail:{product:product&&product.id,size:pick.size}}))}catch(_){}
    }
    function choose(size){
      const b=document.querySelector('[data-size="'+size+'"]');
      modal.close();
      if(b){b.click();b.scrollIntoView({behavior:'smooth',block:'center'})}
    }
    H.addEventListener('input',()=>{st.h=Number(H.value);show()});
    W.addEventListener('input',()=>{st.w=Number(W.value);show()});
    $$('[data-sf-units]').forEach(b=>b.addEventListener('click',()=>{st.units=b.dataset.sfUnits;units()}));
    $$('input[name="sf-pref"]').forEach(r=>{r.checked=r.value===st.pref;r.addEventListener('change',()=>{if(r.checked)st.pref=r.value})});
    $$('[data-sf-go]').forEach(b=>b.addEventListener('click',()=>step(Number(b.dataset.sfGo))));
    $$('[data-sf-result]').forEach(b=>b.addEventListener('click',()=>{
      const err=$('[data-sf-error]'); err.textContent='';
      if(b.dataset.sfResult==='1'&&C.value.trim()){
        let v=Number(C.value.replace(',','.')); if(st.units!=='metric')v*=2.54;
        if(!(v>=60&&v<=170)){err.textContent='Entre un tour de poitrine entre '+(st.units==='metric'?'60 et 170 cm':'24 et 67 po')+'.';C.focus();return}
        st.chest=Math.round(v*2)/2;
      }else{st.chest=null;C.value=''}
      result();
    }));
    units();
    if(st.done)result(); else step(1);
  }
  window.SizeFinder={html,init,recommend,estimateChest};
})();
