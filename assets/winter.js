/* Compte à rebours décoratif jusqu'à minuit le 31 décembre (heure de l'appareil). Aucune donnée envoyée. */
(function(){
 var box=document.querySelector('[data-countdown]');if(!box)return;
 var now=new Date(),y=now.getFullYear(),target=new Date(y,11,31,23,59,59);
 function tick(){
  var ms=target-new Date();
  if(ms<=0){box.hidden=true;return}
  var d=Math.floor(ms/864e5),h=Math.floor(ms%864e5/36e5),m=Math.floor(ms%36e5/6e4);
  box.querySelector('[data-cd="d"]').textContent=d;box.querySelector('[data-cd="h"]').textContent=h;box.querySelector('[data-cd="m"]').textContent=m;box.hidden=false;
 }
 tick();setInterval(tick,30000);
})();
