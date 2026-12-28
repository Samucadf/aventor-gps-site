(function(){
'use strict';
/* Link do botão "Baixar grátis". Deixe vazio ('') para mostrar "Em breve". */
var LINK_DOWNLOAD='https://aventor-marcas.aventorgo.workers.dev/teste';
var Q=function(s,r){return (r||document).querySelector(s)},QA=function(s,r){return [].slice.call((r||document).querySelectorAll(s))};
var calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
QA('[data-baixar]').forEach(function(a){
  if(LINK_DOWNLOAD){a.href=LINK_DOWNLOAD;return}
  a.textContent='Em breve';a.href='#baixar';a.removeAttribute('target');
});

/* hora, data e chegada nos telefones */
function relogio(){
  var d=new Date(),h=function(x){return x.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'})},M=function(t){t=t.replace('.','');return t.charAt(0).toUpperCase()+t.slice(1)};
  var dia=M(d.toLocaleDateString('pt-BR',{weekday:'short'}))+', '+d.getDate()+' '+M(d.toLocaleDateString('pt-BR',{month:'short'}))+' '+d.getFullYear();
  QA('.hora').forEach(function(e){e.textContent=h(d)});QA('.dia').forEach(function(e){e.textContent=dia});
  var c=h(new Date(+d+82*6e4));QA('.cheg').forEach(function(e){e.textContent=c});
}
relogio();setInterval(relogio,20000);

/* avisa quando um bloco entra ou sai da tela */
function olhar(el,fn,op){
  var antes=false;
  new IntersectionObserver(function(es){var v=es[es.length-1].isIntersecting;if(v!==antes){antes=v;fn(v)}},op||{threshold:.15}).observe(el);
}

/* mapa em movimento: um vídeo por estilo, copiado para todos os telefones visíveis */
var EST={};
QA('canvas[data-v]').forEach(function(c){
  var k=c.getAttribute('data-v'),e=EST[k]||(EST[k]={k:k,cv:[]});e.cv.push(c);c.ctx=c.getContext('2d');
});
Object.keys(EST).forEach(function(k){
  var e=EST[k],im=new Image();
  im.onload=function(){e.cv.forEach(function(c){if(!c.vivo)c.ctx.drawImage(im,0,0,c.width,c.height)})};im.src='v/'+k+'.jpg';
  e.cv.forEach(function(c){olhar(c,function(v){c.vis=v;tocar(e)},{rootMargin:'80px'})});
});
function tocar(e){
  if(calmo)return;
  var on=e.cv.some(function(c){return c.vis})&&!document.hidden;
  if(on&&!e.v){
    var v=e.v=document.createElement('video');v.muted=true;v.defaultMuted=true;v.loop=true;v.playsInline=true;v.setAttribute('muted','');v.setAttribute('playsinline','');v.preload='auto';
    v.style.cssText='position:fixed;left:0;top:0;width:2px;height:2px;opacity:.01;pointer-events:none;z-index:-4';v.setAttribute('aria-hidden','true');v.src='v/'+e.k+'.mp4';document.body.appendChild(v);
  }
  if(!e.v)return;
  if(on){var p=e.v.play();if(p&&p.catch)p.catch(function(){})}else e.v.pause();
}
var nomes=Object.keys(EST),ult=0;
if(!calmo)(function quadro(t){
  requestAnimationFrame(quadro);
  if(document.hidden||t-ult<38)return;ult=t;
  nomes.forEach(function(k){var e=EST[k],v=e.v;if(!v||v.readyState<2||v.paused||v.currentTime===e.t)return;e.t=v.currentTime;
    e.cv.forEach(function(c){if(c.vis){c.vivo=true;c.ctx.drawImage(v,0,0,c.width,c.height)}})});
})(0);
function todos(){nomes.forEach(function(k){tocar(EST[k])})}
document.addEventListener('visibilitychange',todos);
addEventListener('touchstart',todos,{once:true,passive:true}); /* celular em economia de bateria só toca depois do 1.º toque */

/* contagem e aparecer ao rolar */
function contar(el){
  var n=+el.getAttribute('data-n'),s=performance.now();if(calmo)return;
  (function f(t){var p=Math.min(1,Math.max(0,(t-s)/1400));el.textContent=Math.round(n*(1-Math.pow(1-p,3)))+'+';if(p<1)requestAnimationFrame(f)})(s);
}
QA('[data-n]').forEach(contar);
var ap=new IntersectionObserver(function(es){es.forEach(function(e){if(!e.isIntersecting)return;ap.unobserve(e.target);e.target.classList.add('on');if(e.target.id==='dialbox')mostrador()})},{threshold:.12});
QA('.rv').forEach(function(e){ap.observe(e)});
function mostrador(){
  if(calmo)return;var a=Q('#arc'),b=Q('#dt'),s=performance.now();
  (function f(t){var p=Math.min(1,Math.max(0,(t-s)/2200)),m=188*(1-Math.pow(1-p,3));a.style.strokeDashoffset=779*(1-m/270);b.textContent=Math.floor(m/60)+':'+('0'+Math.floor(m%60)).slice(-2);if(p<1)requestAnimationFrame(f)})(s);
}
/* faixas, órbita e menu só animam quando aparecem */
QA('.mq,.orbit,.mp,.road,.stage,.end').forEach(function(e){e.classList.add('pausa');olhar(e,function(v){e.classList.toggle('pausa',!v)},{rootMargin:'60px'})});

/* mão que toca na tela */
function mao(caixa){
  var h=document.createElement('div');h.className='hand';h.innerHTML=Q('#mao').innerHTML;caixa.appendChild(h);
  return {ir:function(el){var b=caixa.getBoundingClientRect(),r=el.getBoundingClientRect();if(!b.width)return;h.style.left=(r.left+r.width*.55-b.left)/b.width*100+'%';h.style.top=(r.top+r.height*.6-b.top)/b.height*100+'%';h.classList.add('s')},
    toca:function(){h.classList.remove('t');void h.offsetWidth;h.classList.add('t')},some:function(){h.classList.remove('s','t')}};
}
/* roteiro: passos com hora marcada; para quando sai da tela */
function roteiro(){
  var ts=[],iv=[];
  return {em:function(ms,f){ts.push(setTimeout(f,ms))},cada:function(ms,f){iv.push(setInterval(f,ms))},limpa:function(){ts.forEach(clearTimeout);iv.forEach(clearInterval);ts=[];iv=[]}};
}

/* 1. funções */
(function(){
  var p=Q('#fph'),live=Q('.live',p),bs=QA('.fb button'),K=['musica','radar','parada','amigos','fronteira','sos'],H=mao(live),R=roteiro(),cur=0,vis=false;
  function toque(ms,s,f){R.em(ms-1000,function(){H.ir(Q(s))});R.em(ms,function(){H.toca();f()})}
  function abre(){p.classList.add('open')}
  function desce(id,de,ate,casas,ms){var e=Q(id),n=Math.round((de-ate)*Math.pow(10,casas)),i=0,f=function(v){return v.toFixed(casas).replace('.',',')};e.textContent=f(de);R.cada(ms/n,function(){if(++i<=n)e.textContent=f(de-i/Math.pow(10,casas))})}
  function barra(a,b,ms){var e=Q('#mbar');e.style.transition='none';e.style.width=a+'%';void e.offsetWidth;e.style.transition='width '+ms+'ms linear';e.style.width=b+'%'}
  var C={
    musica:function(){Q('#mtt').textContent='Estrada aberta';barra(24,46,8000);R.em(300,abre);toque(3600,'#mnx',function(){Q('#mtt').textContent='Noite na pista';barra(0,14,6000)});R.em(4600,H.some);return 7400},
    radar:function(){R.em(300,function(){abre();desce('#rkm',1.2,.4,1,6000)});toque(3600,'#rok',function(){Q('#rok').classList.add('hit')});R.em(4600,H.some);return 7000},
    parada:function(){R.em(300,abre);toque(3400,'#pgo',function(){Q('#pgo').classList.add('hit');Q('#pgo').textContent='A caminho'});R.em(4400,H.some);return 6600},
    amigos:function(){toque(1800,'#fmk',abre);R.em(2500,H.some);QA('.chat p',p).forEach(function(m,i){R.em(2700+i*1100,function(){m.classList.add('v')})});return 9000},
    fronteira:function(){R.em(300,function(){abre();desce('#fkm',18,14,0,5000)});return 6400},
    sos:function(){R.em(300,abre);toque(3200,'#sgo',function(){Q('#sgo').classList.add('hit');Q('#sgo').textContent='A caminho'});R.em(4200,H.some);return 6400}};
  function zera(){R.limpa();H.some();QA('.hit',p).concat(QA('.v',Q('.chat',p))).forEach(function(e){e.classList.remove('hit','v')});Q('#pgo').textContent='Ir para a parada';Q('#sgo').textContent='Ir até a Ana'}
  function toca(i){zera();cur=i;p.classList.remove('open');QA('.sc',p).forEach(function(s){s.classList.toggle('on',s.getAttribute('data-c')===K[i])});
    bs.forEach(function(b){var o=b.getAttribute('data-k')===K[i];b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});
    if(calmo){abre();QA('.chat p',p).forEach(function(m){m.classList.add('v')});return}
    var d=C[K[i]]();R.em(d,function(){toca((i+1)%6)})}
  bs.forEach(function(b){b.addEventListener('click',function(){toca(K.indexOf(b.getAttribute('data-k')))})});
  toca(0);zera();olhar(p,function(v){vis=v;if(v)toca(cur);else zera()});
})();

/* 2. escolher a rota */
(function(){
  var l=Q('#rp .live'),q=Q('#rq'),es=QA('#es li'),H=mao(l),R=roteiro(),W='Campinas';
  function st(p,t){l.className='live '+p+(t?' tap':'');es.forEach(function(e){e.classList.toggle('on',e.getAttribute('data-p').split(' ').indexOf(p)>=0)})}
  function roda(){R.limpa();H.some();q.textContent='';st('p1');
    W.split('').forEach(function(_,i){R.em(700+i*170,function(){q.textContent=W.slice(0,i+1)})});
    R.em(2400,function(){st('p2')});R.em(2800,function(){H.ir(Q('.hit',l))});R.em(3800,H.toca);R.em(4200,function(){H.some();st('p3')});
    R.em(6200,function(){H.ir(Q('.go',l))});R.em(7300,function(){H.toca();st('p3',1)});R.em(7800,function(){H.some();st('p4')});R.em(15500,roda)}
  if(calmo){q.textContent=W;st('p3');return}
  olhar(Q('#rp'),function(v){if(v)roda();else R.limpa()});
})();

/* 3. tudo na mesma tela */
(function(){
  var L=QA('#vg li'),D=QA('#vg .dot'),k=0,R=roteiro(),vis=false;
  function on(i){k=i;L.concat(D).forEach(function(e){e.classList.toggle('on',+e.getAttribute('data-i')===i)})}
  function anda(){R.limpa();if(vis&&!calmo)R.cada(2200,function(){on((k+1)%8)})}
  L.forEach(function(e){e.addEventListener('click',function(){on(+e.getAttribute('data-i'));anda()});e.addEventListener('mouseenter',function(){on(+e.getAttribute('data-i'));anda()})});
  on(0);olhar(Q('#vg'),function(v){vis=v;anda()});
})();

/* 4. marcar na via */
(function(){
  var d=Q('#demo'),l=Q('.live',d),cel=QA('.sheet span',d),H=mao(l),R=roteiro(),n=0,seq=['obra','acidente','policia','radar-movel','objeto'];
  function st(s){l.className='live '+s}
  function roda(){R.limpa();H.some();var k=seq[n++%seq.length],c=cel.filter(function(x){return x.getAttribute('data-k')===k})[0];
    cel.forEach(function(x){x.classList.remove('hit')});st('');
    R.em(300,function(){H.ir(Q('.mk',l))});R.em(1300,H.toca);R.em(1600,function(){st('s2')});R.em(2300,function(){H.ir(c)});R.em(3300,function(){H.toca();st('s3');c.classList.add('hit')});
    R.em(4100,function(){Q('#dpin').src=Q('#dti').src='img/m/'+k+'.webp';Q('#dtt').textContent='Marcado: '+c.textContent;H.some();st('s4')});R.em(7600,roda)}
  if(calmo){st('s2');cel[10].classList.add('hit');return}
  olhar(d,function(v){if(v)roda();else R.limpa()});
})();

/* 5. estilos do mapa */
(function(){
  var f=Q('#flip'),cv=QA('canvas',f).concat(Q('.foto',f)),bs=QA('.tabs button'),R=roteiro(),k=0,vis=false;
  function mostra(i){k=i;cv.forEach(function(c,j){c.classList.toggle('vis',j===i)});
    bs.forEach(function(b,j){b.classList.remove('on');void b.offsetWidth;b.classList.toggle('on',j===i);b.setAttribute('aria-pressed',j===i)});
    R.limpa();if(vis&&!calmo)R.em(4000,function(){mostra((k+1)%4)})}
  bs.forEach(function(b,i){b.addEventListener('click',function(){mostra(i)})});
  mostra(0);olhar(f,function(v){vis=v;mostra(k)});
})();

/* 6. robô */
(function(){
  if(calmo)return;
  var b=Q('#bub'),w=Q('#quem'),R=roteiro(),i=0,F=[['Você','Onde faço a pausa de 45 minutos?'],['Robô AVENTOR','Há uma parada com chuveiro a 12 km.'],['Você','Este túnel aceita carga perigosa?'],['Robô AVENTOR','Não. A rota já desvia dele.']];
  function fala(){R.limpa();var x=F[i++%F.length];w.textContent=x[0];b.textContent='';x[1].split('').forEach(function(_,j){R.em(38*(j+1),function(){b.textContent=x[1].slice(0,j+1)})});R.em(38*x[1].length+2600,fala)}
  olhar(Q('.bubble'),function(v){if(v)fala();else R.limpa()});
})();

/* 7. fundo: rodovias de luz com carros passando */
(function(){
  var cv=Q('#bg'),c=cv.getContext('2d'),W,H,D,ult=0,px=0,py=0,ax=0,ay=0,larg=0;
  var N=innerWidth<700?5:9,L=[];
  for(var i=0;i<N;i++){var r=Math.random,car=[];for(var j=0;j<3;j++)car.push({u:r(),v:(.02+r()*.04)*(r()<.5?1:-1),cor:r()<.25?'245,166,35':'63,224,245'});L.push({y:(i+.5)/N,a:30+r()*60,f:.0016+r()*.0022,p:r()*6.28,k:.35+r()*.9,car:car})}
  function tam(){if(innerWidth===larg&&Math.abs(innerHeight-H)<130)return;larg=innerWidth;D=Math.min(devicePixelRatio||1,1.5);W=innerWidth;H=innerHeight;cv.width=W*D;cv.height=H*D}
  tam();addEventListener('resize',tam);
  addEventListener('pointermove',function(e){px=e.clientX/W-.5;py=e.clientY/H-.5},{passive:true});
  function Y(l,x,t,o){return o+Math.sin(x*l.f+l.p+t*.0002)*l.a+Math.sin(x*l.f*2.3+l.p*2-t*.00018)*l.a*.4}
  function des(t){
    if(!calmo)requestAnimationFrame(des);
    if(document.hidden||(t-ult<33&&ult))return;var dt=Math.min(.06,(t-ult)/1000);ult=t;ax+=(px-ax)*.08;ay+=(py-ay)*.08;
    c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
    L.forEach(function(l){
      var v=H*1.3,o=((l.y*v-scrollY*.14*l.k-ay*60*l.k)%v+v)%v-H*.15,dx=-ax*90*l.k,x;
      c.beginPath();for(x=-120;x<=W+120;x+=26)c.lineTo(x+dx,Y(l,x,t,o));c.strokeStyle='rgba(63,224,245,'+(.05+.05*l.k)+')';c.lineWidth=.6+l.k;c.stroke();
      l.car.forEach(function(q){
        q.u=(q.u+q.v*dt+1)%1;var x0=q.u*(W+200)-100,n=120*(q.v>0?1:-1)*l.k,g=c.createLinearGradient(x0-n+dx,0,x0+dx,0);g.addColorStop(0,'rgba('+q.cor+',0)');g.addColorStop(1,'rgba('+q.cor+',.85)');
        c.beginPath();for(var k=0;k<=8;k++){x=x0-n+n*k/8;c.lineTo(x+dx,Y(l,x,t,o))}c.strokeStyle=g;c.lineWidth=1+l.k*1.4;c.stroke();
        c.beginPath();c.arc(x0+dx,Y(l,x0,t,o),1.2+l.k*1.4,0,7);c.fillStyle='rgb('+q.cor+')';c.fill();
      });
    });
  }
  requestAnimationFrame(des);
})();
})();
