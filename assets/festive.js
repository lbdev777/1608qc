/* 1608 — couche festive : neige, sprinkles à l'ajout au panier, compte à rebours Noël, prix des idées cadeaux.
   Aucune donnée envoyée. Respecte prefers-reduced-motion. Réglage neige mémorisé localement (facultatif). */
(function(){
'use strict';
var d=document,w=window;
var reduce=!!(w.matchMedia&&w.matchMedia('(prefers-reduced-motion: reduce)').matches);
var page=(d.body&&d.body.getAttribute('data-page'))||'';
var quiet=/^(checkout|legal|suivi)$/.test(page);
var COLORS=['#c0392b','#2f6b4f','#e8b64c','#f2a7b8','#fff6e6','#7fb7d6'];

/* ---------- Prix des idées cadeaux (depuis le catalogue) ---------- */
(function(){
 var P=w.STORE_PRODUCTS||[],cur=w.STORE_CURRENCY||function(c){return (c/100).toFixed(2)+' $'};
 function price(id){for(var i=0;i<P.length;i++)if(P[i].id===id)return P[i].price;return null}
 [].forEach.call(d.querySelectorAll('[data-fx-price]'),function(el){
  var k=el.getAttribute('data-fx-price'),v=null;
  if(k==='uniforme'){var a=price('uniforme-zip'),b=price('uniforme-jogger');if(a!=null&&b!=null)v=a+b}else v=price(k);
  if(v!=null)el.textContent=cur(v);
 });
})();

/* ---------- Date limite pour Noël (estimation : 17 jours max avant le 24 déc.) ---------- */
(function(){
 var boxes=d.querySelectorAll('[data-deadline-wrap]');if(!boxes.length)return;
 var y=new Date().getFullYear(),target=new Date(y,11,7,23,59,59);
 function pad(n){return n}
 function tick(){
  var ms=target-new Date();
  [].forEach.call(boxes,function(b){b.hidden=ms<=0});
  if(ms<=0)return;
  var v={d:Math.floor(ms/864e5),h:Math.floor(ms%864e5/36e5),m:Math.floor(ms%36e5/6e4)};
  [].forEach.call(d.querySelectorAll('[data-dl]'),function(el){el.textContent=pad(v[el.getAttribute('data-dl')])});
 }
 tick();setInterval(tick,30000);
})();

/* ---------- Neige ---------- */
var KEY='1608-snow',snowOn=true;
try{if(localStorage.getItem(KEY)==='off')snowOn=false}catch(_){}
if(!reduce&&!quiet){
 var cv=d.createElement('canvas');cv.className='fx-snow';cv.setAttribute('aria-hidden','true');d.body.appendChild(cv);
 var ctx=cv.getContext('2d'),W=0,H=0,dpr=1,flakes=[],raf=0,last=0;
 function size(){dpr=Math.min(w.devicePixelRatio||1,2);W=w.innerWidth;H=w.innerHeight;cv.width=W*dpr;cv.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0)}
 function make(init){
  var big=Math.random()<.14,r=big?3.4+Math.random()*2.4:1.2+Math.random()*2.2;
  return{x:Math.random()*W,y:init?Math.random()*H:-12,r:r,big:big,vy:(.35+Math.random()*.7)*(big?.8:1)+r*.08,ph:Math.random()*6.28,sw:.4+Math.random()*.9,rot:Math.random()*6.28,vr:(Math.random()-.5)*.02};
 }
 function fill(){var n=W<700?26:56;flakes=[];for(var i=0;i<n;i++)flakes.push(make(true))}
 function crystal(f){
  ctx.save();ctx.translate(f.x,f.y);ctx.rotate(f.rot);ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=1.6;ctx.lineCap='round';
  ctx.shadowColor='rgba(110,140,170,.9)';ctx.shadowBlur=3;
  for(var i=0;i<3;i++){ctx.rotate(Math.PI/3);ctx.beginPath();ctx.moveTo(0,-f.r*1.5);ctx.lineTo(0,f.r*1.5);ctx.moveTo(-f.r*.5,-f.r*.9);ctx.lineTo(0,-f.r*.4);ctx.lineTo(f.r*.5,-f.r*.9);ctx.stroke()}
  ctx.restore();
 }
 function frame(t){
  raf=requestAnimationFrame(frame);
  var dt=Math.min(2.2,(t-last)/16.67||1);last=t;
  ctx.clearRect(0,0,W,H);
  for(var i=0;i<flakes.length;i++){
   var f=flakes[i];f.y+=f.vy*dt;f.ph+=.012*dt*f.sw;f.x+=Math.sin(f.ph)*.5*dt;f.rot+=f.vr*dt;
   if(f.y>H+14||f.x<-20||f.x>W+20){flakes[i]=make(false);continue}
   if(f.big){crystal(f)}else{
    ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.283);ctx.fillStyle='rgba(255,255,255,.96)';ctx.shadowColor='rgba(110,140,170,.85)';ctx.shadowBlur=3;ctx.fill();
   }
  }
  ctx.shadowBlur=0;
 }
 function start(){if(raf)return;last=performance.now();raf=requestAnimationFrame(frame);cv.style.display='block'}
 function stop(){if(raf)cancelAnimationFrame(raf);raf=0;ctx.clearRect(0,0,W,H);cv.style.display='none'}
 size();fill();
 w.addEventListener('resize',function(){size();fill()});
 d.addEventListener('visibilitychange',function(){if(d.hidden){if(raf){cancelAnimationFrame(raf);raf=0}}else if(snowOn)start()});
 var btn=d.createElement('button');btn.type='button';btn.className='fx-snow-toggle';btn.setAttribute('aria-pressed',String(snowOn));btn.setAttribute('aria-label','Neige décorative');btn.title='Neige';
 btn.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M4 7l16 10M4 17L20 7M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5"/></svg>';
 btn.addEventListener('click',function(){snowOn=!snowOn;btn.setAttribute('aria-pressed',String(snowOn));try{localStorage.setItem(KEY,snowOn?'on':'off')}catch(_){}snowOn?start():stop()});
 d.body.appendChild(btn);
 if(snowOn)start();else cv.style.display='none';
}

/* ---------- Sprinkles à l'ajout au panier ---------- */
var lastPt=null;
d.addEventListener('click',function(e){
 var x=e.clientX,y=e.clientY;
 if(!x&&!y&&e.target&&e.target.getBoundingClientRect){var r=e.target.getBoundingClientRect();x=r.left+r.width/2;y=r.top+r.height/2}
 lastPt={x:x,y:y};
},true);
function burst(){
 if(reduce)return;
 var p=lastPt||{x:w.innerWidth/2,y:w.innerHeight/3};
 var c=d.createElement('canvas');c.className='fx-burst';c.setAttribute('aria-hidden','true');
 var dp=Math.min(w.devicePixelRatio||1,2),Wd=w.innerWidth,Hd=w.innerHeight;c.width=Wd*dp;c.height=Hd*dp;d.body.appendChild(c);
 var g=c.getContext('2d');g.setTransform(dp,0,0,dp,0,0);
 var ps=[],i;
 for(i=0;i<54;i++){var a=-Math.PI/2+(Math.random()-.5)*2.3,s=5+Math.random()*10;ps.push({x:p.x,y:p.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,r:Math.random()*6.28,vr:(Math.random()-.5)*.5,c:COLORS[i%COLORS.length],t:0,spr:true,l:16+Math.random()*10})}
 for(i=0;i<14;i++){var b=-Math.PI/2+(Math.random()-.5)*2.6,u=3+Math.random()*7;ps.push({x:p.x,y:p.y,vx:Math.cos(b)*u,vy:Math.sin(b)*u,r:0,vr:0,c:'#fff',t:0,spr:false,l:3+Math.random()*3})}
 var f=0;
 (function loop(){
  f++;g.clearRect(0,0,Wd,Hd);var alive=0;
  for(var k=0;k<ps.length;k++){var q=ps[k];q.vy+=.42;q.vx*=.985;q.x+=q.vx;q.y+=q.vy;q.r+=q.vr;
   var al=Math.max(0,1-(f-30)/40);if(f<30)al=1;if(al<=0)continue;alive++;
   g.globalAlpha=al;
   if(q.spr){g.save();g.translate(q.x,q.y);g.rotate(q.r);g.fillStyle=q.c;g.beginPath();var w2=q.l/2;g.moveTo(-w2+2.5,-2.5);g.lineTo(w2-2.5,-2.5);g.arc(w2-2.5,0,2.5,-1.5708,1.5708);g.lineTo(-w2+2.5,2.5);g.arc(-w2+2.5,0,2.5,1.5708,4.7124);g.fill();g.restore()}
   else{g.beginPath();g.arc(q.x,q.y,q.l,0,6.283);g.fillStyle='#fff';g.shadowColor='rgba(110,140,170,.9)';g.shadowBlur=4;g.fill();g.shadowBlur=0}
  }
  g.globalAlpha=1;
  if(alive&&f<90)requestAnimationFrame(loop);else c.remove();
 })();
}
w.addEventListener('1608:cart-added',burst);
})();
