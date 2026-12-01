/* 1608 / Vue 360° des pièces.
   Données : window.STORE_VIEW360[id] = { frames:[url, …] } — des photos réelles prises
   en rotation (idéalement 24 ou 36 images, même cadrage, fond uni).
   Sans photos tournantes pour un modèle, le visualiseur fait pivoter en 3D les deux vraies
   photos (devant / dos). Aucune image n'est générée ni inventée.
   Deux formats : { frames:[…] } = tour complet régulier ; { frames:[…], angles:[0, 28, …] } = « arc » de
   vraies photos prises sous des angles connus (degrés, 0 = devant, 180 = dos), sans besoin de couvrir 360°. */
window.STORE_VIEW360 = window.STORE_VIEW360 || Object.freeze({
  /* JAMAIS DEUX SANS TROIS 1608 — noir : 8 vraies vues du mockup Tapstitch (devant -> dos -> ¾ arrière côté opposé) */
  'jamais-noir': {
    frames: ['00','01','02','03','04','05','06','07'].map(n=>'assets/360/jamais-noir-'+n+'.webp'),
    angles: [0, 28, 48, 78, 96, 135, 180, 225],
    bg: '#eaeaea'
  }
});
(()=>{
'use strict';
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const $=(s,r=document)=>r.querySelector(s);
const mod=(n,m)=>((n%m)+m)%m;
let dlg=null,stateRef=null;

function framesFor(p){
  const m=(window.STORE_VIEW360||{})[p.id];
  return m&&Array.isArray(m.frames)&&m.frames.length>=8?m.frames:null;
}
function anglesFor(p){
  const m=(window.STORE_VIEW360||{})[p.id],f=framesFor(p);
  return f&&Array.isArray(m.angles)&&m.angles.length===f.length&&m.angles.every((a,i)=>typeof a==='number'&&(!i||a>m.angles[i-1]))?m.angles:null;
}
/* ===== Arc de vraies photos : chaque photo reste nette à son angle, fondu rapide entre deux photos voisines ===== */
function makeArcRenderer(stage,cv,imgs,angles){
  const ctx=cv.getContext('2d'),ss=x=>x*x*(3-2*x);let W=0,H=0,dpr=1,last=null;
  // bords adoucis : la photo se fond dans le fond de la zone, sans cadre visible
  const lay=imgs.map(img=>{
    const n=img.naturalWidth||1100,c=document.createElement('canvas');c.width=c.height=n;const g=c.getContext('2d');g.drawImage(img,0,0,n,n);
    g.globalCompositeOperation='destination-in';
    {
      const gr=g.createLinearGradient(0,0,n,0);gr.addColorStop(0,'rgba(0,0,0,0)');gr.addColorStop(.08,'#000');gr.addColorStop(.92,'#000');gr.addColorStop(1,'rgba(0,0,0,0)');
      g.fillStyle=gr;g.fillRect(0,0,n,n);
    }
    return c;
  });
  function size(){
    dpr=Math.min(devicePixelRatio||1,2);W=stage.clientWidth;H=stage.clientHeight;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);if(last!==null)render(last);
  }
  function render(pos){
    last=pos;
    let i=0;while(i<angles.length-2&&pos>angles[i+1])i++;
    const a0=angles[i],a1=angles[i+1],t=Math.max(0,Math.min(1,(pos-a0)/(a1-a0))),w=ss(Math.max(0,Math.min(1,(t-.41)/.18)));
    const side=Math.min(H,W*1.15),x=(W-side)/2,y=(H-side)/2;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);ctx.imageSmoothingQuality='high';
    ctx.globalAlpha=1;
    if(w>=.995)ctx.drawImage(lay[i+1],x,y,side,side);
    else{ctx.drawImage(lay[i],x,y,side,side);if(w>.004){ctx.globalAlpha=w;ctx.drawImage(lay[i+1],x,y,side,side);ctx.globalAlpha=1}}
  }
  // vitesse d'auto-rotation : lente sur les vues, plus vive pendant le fondu entre deux photos
  function speed(pos){
    let i=0;while(i<angles.length-2&&pos>angles[i+1])i++;
    const t=Math.max(0,Math.min(1,(pos-angles[i])/(angles[i+1]-angles[i])));const k=Math.max(0,1-Math.abs(2*t-1)/.22);return .3+2.2*k*k;
  }
  size();
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(size):null;if(ro)ro.observe(stage);
  return{render,speed,dispose(){if(ro)ro.disconnect()}};
}
/* ===== Relief 3D à partir des deux vraies photos (devant / dos) =====
   Les photos sont détourées dans le navigateur (fond uni -> transparent), puis enroulées sur une forme
   ovale (devant d'un côté, dos de l'autre) et projetées en vue orthographique : aucune déformation de
   perspective, la pièce garde ses proportions pendant toute la rotation.
   Rien n'est inventé : seules les deux photos du modèle servent de texture. */
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=src})}
function makeCutout(img,size){
  const c=document.createElement('canvas');c.width=c.height=size;
  const g=c.getContext('2d',{willReadFrequently:true});
  const iw=img.naturalWidth,ih=img.naturalHeight,sc=Math.min(size/iw,size/ih),w=iw*sc,h=ih*sc;
  g.fillStyle='#fff';g.fillRect(0,0,size,size);g.imageSmoothingQuality='high';g.drawImage(img,(size-w)/2,(size-h)/2,w,h);
  const d=g.getImageData(0,0,size,size),px=d.data,n=size*size;
  const at=(x,y)=>(y*size+x)*4,cs=[[2,2],[size-3,2],[2,size-3],[size-3,size-3]].map(([x,y])=>{const k=at(x,y);return[px[k],px[k+1],px[k+2]]});
  const bg=[0,1,2].map(j=>Math.round(cs.reduce((a,v)=>a+v[j],0)/4));
  if(cs.some(v=>Math.hypot(v[0]-bg[0],v[1]-bg[1],v[2]-bg[2])>24))return null; // fond non uni : pas de détourage fiable
  const tol2=30*30,isBg=i=>{const k=i*4,a=px[k]-bg[0],b=px[k+1]-bg[1],e=px[k+2]-bg[2];return a*a+b*b+e*e<tol2};
  const out=new Uint8Array(n),q=new Int32Array(n);let qh=0,qt=0;
  const push=i=>{if(!out[i]&&isBg(i)){out[i]=1;q[qt++]=i}};
  for(let x=0;x<size;x++){push(x);push((size-1)*size+x)}for(let y=0;y<size;y++){push(y*size);push(y*size+size-1)}
  while(qh<qt){const i=q[qh++],x=i%size;if(x>0)push(i-1);if(x<size-1)push(i+1);if(i>=size)push(i-size);if(i<n-size)push(i+size)}
  // érosion d'un pixel : retire le liséré clair laissé par l'anti-crénelage
  const edge=new Uint8Array(n);
  for(let y=1;y<size-1;y++)for(let x=1;x<size-1;x++){const i=y*size+x;if(!out[i]&&(out[i-1]||out[i+1]||out[i-size]||out[i+size]))edge[i]=1}
  let cnt=0,minx=size,maxx=0,miny=size,maxy=0,sr=0,sg=0,sb=0,sn=0;
  for(let i=0;i<n;i++){
    if(out[i]||edge[i]){px[i*4+3]=0;continue}
    cnt++;const x=i%size,y=(i/size)|0;if(x<minx)minx=x;if(x>maxx)maxx=x;if(y<miny)miny=y;if(y>maxy)maxy=y;
    if(i%5===0){sr+=px[i*4];sg+=px[i*4+1];sb+=px[i*4+2];sn++}
  }
  const cov=cnt/n;if(cov<.04||cov>.8||!sn)return null;
  g.putImageData(d,0,0);
  // largeur du buste rangée par rangée (pas de 4 px, bande continue autour de l'axe central) :
  // sert à remplir l'épaisseur entre devant et dos sans combler les vides entre manches et corps
  const rows=[],cx=(minx+maxx)/2,xc=Math.round(cx);
  for(let y=miny;y<=maxy;y+=4){
    if(px[(y*size+xc)*4+3]<=128)continue;
    let L=xc,R=xc;
    while(L>minx&&px[(y*size+L-1)*4+3]>128)L--;
    while(R<maxx&&px[(y*size+R+1)*4+3]>128)R++;
    rows.push([y,Math.max(cx-L,R-cx)]);
  }
  return{canvas:c,size,bbox:{minx,maxx,miny,maxy},mean:[sr/sn,sg/sn,sb/sn],rows};
}
async function build3D(p){
  try{
    const a=await loadImg(p.photos[0]),b=await loadImg(p.photos[1]||p.photos[0]);
    const SZ=800,f=makeCutout(a,SZ),k=makeCutout(b,SZ);if(!f||!k)return null;
    return{f,k};
  }catch(_){return null}
}
function make3DRenderer(stage,cv,data){
  const {f,k}=data,ctx=cv.getContext('2d'),tmp=document.createElement('canvas'),tg=tmp.getContext('2d');
  const wf=f.bbox.maxx-f.bbox.minx,wk=k.bbox.maxx-k.bbox.minx,hf=f.bbox.maxy-f.bbox.miny,hk=k.bbox.maxy-k.bbox.miny;
  const Hg=Math.max(hf,hk),Wmax=Math.max(wf,wk),B=Wmax*.12; // B = demi-épaisseur de la pièce
  const NS=56;let W=0,H=0,dpr=1,S=1;
  function size(){
    dpr=Math.min(devicePixelRatio||1,1.5);W=stage.clientWidth;H=stage.clientHeight;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);tmp.width=cv.width;tmp.height=cv.height;
    S=Math.min(H*.76/Hg,W*.9/Wmax);
  }
  size();
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(size):null;if(ro)ro.observe(stage);
  const rgb=(m,t)=>'rgb('+m.map(v=>Math.round(v*t)).join(',')+')';
  // coupe de la pièce : ovale « carré » (n=3) -> le devant reste plat, les côtés s'enroulent vite
  const NP=3,zOf=(u,A)=>B*Math.pow(Math.max(0,1-Math.pow(Math.min(1,Math.abs(u)/A),NP)),1/NP);
  const lum=m=>.299*m[0]+.587*m[1]+.114*m[2],dark=lum(f.mean)<80;
  // demi-étendue horizontale (px source) d'une rangée de demi-largeur ar : symétrique car devant + dos
  function span(A,ar,c,s){
    let M=0;for(let k=0;k<=12;k++){const u=-ar+2*ar*k/12,v=Math.abs(u*c+zOf(u,A)*s);if(v>M)M=v}
    return M;
  }
  // remplit l'épaisseur de la pièce : polygone lisse (bords anticrénelés), couleur tirée de la photo
  function core(img,c,s,X0,Y0){
    const bb=img.bbox,A=(bb.maxx-bb.minx)/2,cy=(bb.miny+bb.maxy)/2,R=img.rows;if(R.length<2)return;
    const L=[],H=[];
    for(const [y,ar] of R){const M=span(A,ar,c,s),yy=Y0+(y+2-cy)*S;L.push([X0-M*S,yy]);H.push([X0+M*S,yy])}
    tg.beginPath();tg.moveTo(L[0][0],L[0][1]-2*S);
    for(const q of L)tg.lineTo(q[0],q[1]);
    tg.lineTo(L[L.length-1][0],L[L.length-1][1]+2*S);tg.lineTo(H[H.length-1][0],H[H.length-1][1]+2*S);
    for(let i=H.length-1;i>=0;i--)tg.lineTo(H[i][0],H[i][1]);
    tg.lineTo(H[0][0],H[0][1]-2*S);tg.closePath();
    const m=img.mean;
    tg.fillStyle=dark?'rgb('+m.map(v=>Math.round(v*.5+22)).join(',')+')':rgb(m,.66);tg.fill();
  }
  // dessine une face (bandes verticales, plus serrées vers les bords) ; remplit les crans d'ombrage [x, orientation]
  function face(img,front,c,s,X0,Y0,stops){
    const bb=img.bbox,A=(bb.maxx-bb.minx)/2,cx=(bb.minx+bb.maxx)/2,cy=(bb.miny+bb.maxy)/2,cf=front?c:-c,sf=front?s:-s;
    const xs=u=>u*cf+zOf(u,A)*sf;
    let u0=-A,x0=xs(u0);
    for(let i=1;i<=NS;i++){
      const u1=A*Math.sin(-Math.PI/2+Math.PI*i/NS),x1=xs(u1),dx=x1-x0,du=u1-u0;
      if(dx>0&&du>0){
        const zp=(zOf(u1,A)-zOf(u0,A))/du,fc=(cf+zp*sf)/Math.hypot(1,zp);
        if(fc>0.005){
          const xd=X0+x0*S,wd=dx*S+.9;
          tg.drawImage(img.canvas,cx+u0,0,du+.25,img.size,xd,Y0+(0-cy)*S,wd,img.size*S);
          stops.push([xd+wd/2,fc]);
        }
      }
      u0=u1;x0=x1;
    }
  }
  function render(deg){
    const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
    const X0=W/2,Y0=H*.47;
    ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,cv.width,cv.height);
    ctx.setTransform(dpr,0,0,dpr,0,0);
    // ombre au sol
    const sw=Math.max(10,span(Wmax/2,Wmax/2,c,s)*S*1.02),sy=Y0+Hg*S/2+H*.015;
    const gr=ctx.createRadialGradient(X0,sy,2,X0,sy,sw);
    gr.addColorStop(0,'rgba(30,24,18,.24)');gr.addColorStop(1,'rgba(30,24,18,0)');
    ctx.save();ctx.translate(0,sy);ctx.scale(1,.1);ctx.translate(0,-sy);ctx.fillStyle=gr;ctx.beginPath();ctx.arc(X0,sy,sw,0,6.2832);ctx.fill();ctx.restore();
    tg.setTransform(dpr,0,0,dpr,0,0);tg.clearRect(0,0,W,H);tg.globalCompositeOperation='source-over';tg.imageSmoothingQuality='high';
    const stops=[];
    core(k,c,s,X0,Y0);core(f,c,s,X0,Y0);
    face(k,false,c,s,X0,Y0,stops);
    face(f,true,c,s,X0,Y0,stops);
    // ombrage : plus sombre là où la surface regarde de côté, léger reflet qui glisse avec la rotation
    if(stops.length>1){
      stops.sort((u,v)=>u[0]-v[0]);
      const x0=stops[0][0],x1=stops[stops.length-1][0],span=Math.max(1,x1-x0);
      const gd=tg.createLinearGradient(x0,0,x1,0);
      for(const [x,fc] of stops){gd.addColorStop(Math.min(1,Math.max(0,(x-x0)/span)),dark?'rgba(168,170,188,'+(.2*(1-Math.pow(fc,.5))).toFixed(3)+')':'rgba(14,11,9,'+(.36*(1-Math.pow(fc,.7))).toFixed(3)+')')}
      tg.globalCompositeOperation='source-atop';tg.fillStyle=gd;tg.fillRect(0,0,W,H);
      const gx=X0+Math.sin(a*1.0-.6)*W*.18,gl=tg.createLinearGradient(gx-W*.18,0,gx+W*.18,0);
      gl.addColorStop(0,'rgba(255,255,255,0)');gl.addColorStop(.5,'rgba(255,255,255,.07)');gl.addColorStop(1,'rgba(255,255,255,0)');
      tg.fillStyle=gl;tg.fillRect(0,0,W,H);tg.globalCompositeOperation='source-over';
    }
    ctx.drawImage(tmp,0,0,W,H);
  }
  return{render,dispose(){if(ro)ro.disconnect()}};
}
function build(){
  if(dlg)return dlg;
  dlg=document.createElement('dialog');dlg.className='v360';dlg.setAttribute('aria-label','Vue 360° de la pièce');
  dlg.innerHTML=`<div class="v360-box">
    <header class="v360-head"><div><b class="v360-title"></b><span class="v360-mode"></span></div><button type="button" class="v360-close" data-close aria-label="Fermer la vue 360°">Fermer ✕</button></header>
    <div class="v360-stage" tabindex="0" role="application" aria-label="Zone de rotation. Glisse ou utilise les flèches gauche et droite pour tourner la pièce.">
      <div class="v360-frames" hidden><img class="v360-frame" alt="" draggable="false"></div>
      <canvas class="v360-canvas" hidden></canvas>
      <div class="v360-card" hidden><div class="v360-card-in"><img class="v360-face v360-front" alt="" draggable="false"><img class="v360-face v360-back" alt="" draggable="false"></div></div>
      <span class="v360-hint" aria-hidden="true">← Glisse pour tourner →</span>
      <span class="v360-label" aria-live="polite"></span>
    </div>
    <footer class="v360-foot">
      <button type="button" class="v360-btn" data-left aria-label="Tourner vers la gauche">◀</button>
      <button type="button" class="v360-btn v360-play" data-auto aria-pressed="false">Rotation auto</button>
      <button type="button" class="v360-btn" data-right aria-label="Tourner vers la droite">▶</button>
      <button type="button" class="v360-btn v360-reset" data-reset>Face avant</button>
      <button type="button" class="v360-btn" data-back>Dos</button>
    </footer>
    <p class="v360-note"></p></div>`;
  document.body.appendChild(dlg);
  dlg.addEventListener('click',e=>{if(e.target===dlg||e.target.closest('[data-close]'))dlg.close()});
  dlg.addEventListener('close',()=>{if(stateRef){stateRef.stop();stateRef=null}});
  return dlg;
}
function open(p){
  const d=build();const frames=framesFor(p),angles=anglesFor(p),arc=!!(frames&&angles);
  $('.v360-title',d).textContent=p.name+' — '+p.variant;
  const stage=$('.v360-stage',d),cvs=$('.v360-canvas',d),fr=$('.v360-frames',d),card=$('.v360-card',d),label=$('.v360-label',d),note=$('.v360-note',d),hint=$('.v360-hint',d);
  hint.style.opacity='1';stage.style.background='';
  let pos=0,vel=0,auto=false,raf=0,dragging=false,lastX=0,lastT=0,lo=0,hi=360,dir=1,hold=0,arcR=null;
  const autoBtn=$('[data-auto]',d);const token={};
  let N,render,labelFor,perPx,r3=null,tween=null;
  cvs.hidden=true;
  if(arc){
    const meta=window.STORE_VIEW360[p.id];
    N=360;lo=angles[0];hi=angles[angles.length-1];pos=lo+20;fr.hidden=true;card.hidden=true;cvs.hidden=false;
    stage.style.background=meta.bg||'#eaeaea';
    $('.v360-mode',d).textContent='Rotation · '+frames.length+' photos réelles';
    note.textContent='Photos réelles de la pièce, prises sous '+frames.length+' angles.';
    perPx=240/Math.max(320,stage.clientWidth||600);
    const lab=a=>{label.textContent=a<10?'DEVANT':a<70?'¾ AVANT':a<110?'CÔTÉ':a<168?'¾ ARRIÈRE':a<192?'DOS':'¾ ARRIÈRE'};
    render=()=>{if(pos<lo||pos>hi){pos=Math.min(hi,Math.max(lo,pos));vel=0}if(arcR)arcR.render(pos);lab(pos)};
    Promise.all(frames.map(u=>new Promise(res=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>res(null);i.src=u}))).then(imgs=>{
      if(!dlg.open||stateRef===null||stateRef.token!==token)return;
      if(imgs.some(i=>!i)){note.textContent='Les photos de rotation n’ont pas pu être chargées.';return}
      arcR=makeArcRenderer(stage,cvs,imgs,angles);render();
    });
  }else if(frames){
    N=frames.length;fr.hidden=false;card.hidden=true;
    const img=$('.v360-frame',fr);img.alt=p.name+' — vue en rotation';
    frames.forEach(u=>{const i=new Image();i.src=u});
    $('.v360-mode',d).textContent='Vue 360° · '+N+' images';
    note.textContent='Photos réelles de la pièce, prises en rotation.';
    perPx=N/Math.max(320,stage.clientWidth||600)*1.15;
    render=()=>{const i=mod(Math.round(pos),N);img.src=frames[i];const deg=Math.round(i/N*360);label.textContent=deg+'°'};
  }else{
    N=360;fr.hidden=true;card.hidden=true;
    const f=$('.v360-front',card),b=$('.v360-back',card),inn=$('.v360-card-in',card);
    f.src=p.photos[0];f.alt=p.name+' — devant';b.src=p.photos[1]||p.photos[0];b.alt=p.name+' — dos';
    $('.v360-mode',d).textContent='Rotation devant / dos';
    note.textContent='Relief construit à partir des deux vraies photos du modèle (devant et dos). Une vue 360° en photos réelles sera ajoutée plus tard.';
    perPx=360/Math.max(320,stage.clientWidth||600)*1.1;
    const lab=a=>{const front=a<90||a>270;label.textContent=Math.abs(a-180)<12?'DOS':(a<12||a>348)?'DEVANT':(Math.abs(a-90)<10||Math.abs(a-270)<10)?'CÔTÉ':front?'¾ AVANT':'¾ ARRIÈRE'};
    render=()=>{const a=mod(pos,360);if(r3)r3.render(a);else inn.style.transform='rotateY('+a+'deg)';lab(a)};
    build3D(p).then(data=>{
      if(!dlg.open||stateRef===null||stateRef.token!==token)return;
      if(data){r3=make3DRenderer(stage,cvs,data);cvs.hidden=false;card.hidden=true}else card.hidden=false;
      render();
    });
  }
  render();
  const step=()=>{
    if(!dragging){
      if(tween){tween.t++;const u=Math.min(1,tween.t/28),e=u<.5?2*u*u:1-Math.pow(-2*u+2,2)/2;pos=tween.from+(tween.to-tween.from)*e;if(u>=1)tween=null;vel=0}
      else if(auto){
        if(arc){
          if(hold>0)hold--;
          else if(arcR){pos+=dir*arcR.speed(pos);if(pos>=hi){pos=hi;dir=-1;hold=45}else if(pos<=lo){pos=lo;dir=1;hold=45}}
        }else pos+=frames?0.18:(r3?0.45+0.9*Math.abs(Math.sin(pos*Math.PI/180)):0.9);
      }
      if(Math.abs(vel)>0.01){pos+=vel;vel*=0.93}else vel=0;
      render();
    }
    raf=requestAnimationFrame(step);
  };
  const setAuto=v=>{auto=v;autoBtn.setAttribute('aria-pressed',String(v));autoBtn.textContent=v?'Pause':'Rotation auto'};
  const nudge=d2=>{setAuto(false);pos+=arc?-d2*12:d2*(frames?1:20);render()};
  const down=e=>{dragging=true;lastX=e.clientX;lastT=performance.now();vel=0;setAuto(false);hint.style.opacity='0';stage.setPointerCapture(e.pointerId);stage.classList.add('is-drag')};
  const move=e=>{if(!dragging)return;const dx=e.clientX-lastX,now=performance.now();pos-=dx*perPx*(frames?1:-1);const dt=Math.max(1,now-lastT);vel=-dx*perPx*(frames?1:-1)/dt*14;lastX=e.clientX;lastT=now;render()};
  const up=()=>{dragging=false;stage.classList.remove('is-drag');const cap=arc?2.2:6;if(Math.abs(vel)>cap)vel=Math.sign(vel)*cap};
  stage.onpointerdown=down;stage.onpointermove=move;stage.onpointerup=up;stage.onpointercancel=up;
  stage.onkeydown=e=>{if(e.key==='ArrowLeft'){e.preventDefault();nudge(-1)}else if(e.key==='ArrowRight'){e.preventDefault();nudge(1)}else if(e.key===' '){e.preventDefault();setAuto(!auto)}};
  $('[data-left]',d).onclick=()=>nudge(-1);$('[data-right]',d).onclick=()=>nudge(1);
  autoBtn.onclick=()=>setAuto(!auto);
  const snap=deg=>{setAuto(false);vel=0;if(arc){tween={from:pos,to:Math.min(hi,Math.max(lo,deg)),t:0};return}const tgt=deg/360*N,cur=mod(pos,N);let dl=tgt-cur;if(dl>N/2)dl-=N;if(dl<-N/2)dl+=N;tween={from:pos,to:pos+dl,t:0}};
  $('[data-reset]',d).onclick=()=>snap(0);$('[data-back]',d).onclick=()=>snap(180);
  if(!reduce){setAuto(true)}
  stateRef={token,stop:()=>{cancelAnimationFrame(raf);if(r3)r3.dispose();if(arcR)arcR.dispose()},get pos(){return pos},set pos(v){pos=v;render()},get N(){return N},get is3D(){return !!r3},get arc(){return arc}};
  window.__v360=stateRef;
  raf=requestAnimationFrame(step);
  d.showModal();stage.focus();
}
function inject(){
  const thumbs=$('.gallery-thumbs');if(!thumbs||$('.view360-btn'))return;
  const id=document.body.dataset.productId;const p=(window.STORE_PRODUCTS||[]).find(x=>x.id===id);if(!p)return;
  const b=document.createElement('button');b.type='button';b.className='view360-btn';
  b.innerHTML='<span class="view360-ico" aria-hidden="true">360°</span><span><b>Voir en 3D</b><small>'+(anglesFor(p)?'Photos réelles sous '+framesFor(p).length+' angles':framesFor(p)?'Rotation complète, photos réelles':'Faire tourner devant / dos')+'</small></span>';
  b.addEventListener('click',()=>open(p));
  thumbs.after(b);
}
const start=()=>{inject();new MutationObserver(inject).observe(document.body,{childList:true,subtree:true})};
if(document.readyState==='loading')addEventListener('DOMContentLoaded',start);else start();
})();
