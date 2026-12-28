import {T,S,P,U,rumo,mundo,caminhao,textoTx,clamp,mix,ss,FAIXA} from './mundo.js';
const LINK_DOWNLOAD='https://aventor-marcas.aventorgo.workers.dev/teste'; // vazio ('') = botão "Em breve"
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)];
QA('[data-baixar]').forEach(a=>{if(LINK_DOWNLOAD)a.href=LINK_DOWNLOAD;else{a.textContent='Em breve';a.removeAttribute('href')}});
const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches,raiz=document.documentElement,tela=Q('#mundo');

/* curva suave por pontos: [x, valores...] */
const curva=(K)=>x=>{let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const a=K[i],b=K[i+1],t=ss(a[0],b[0],x);return a.slice(1).map((v,j)=>mix(v,b[j+1],t))};
const reta=(K)=>x=>{let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const a=K[i],b=K[i+1];return mix(a[1],b[1],clamp((x-a[0])/(b[0]-a[0]),0,1))};
// rolagem (em telas) -> metros de estrada
const metros=reta([[0,36],[1,212],[2.1,286],[2.9,470],[3.4,592],[4.3,722],[4.9,838],[5.55,884],[5.95,905],[6.5,922],[7.05,1052],[7.9,1100],[8.8,1290],[9.7,1400],[10.2,1412]]);
export const TELAS=10.2;
// câmera por metro: atrás, lado, altura, olhar à frente, olhar lado, olhar altura, abertura
const CAM=curva([[36,31,-8.4,5.6,46,3.5,2.6,46],[130,34,-9,8.5,52,5,1.5,47],[212,38,-10,14,62,9,.5,48],[290,42,-11,15.5,46,3,.5,48],[390,40,-9,14,44,0,2,47],[475,31,-7,5.6,46,2,3,47],[575,27,-3.9,4.1,46,1.6,3,50],[722,26,-4.2,4.3,46,1.8,2.8,51],[790,30,-6.4,5.4,60,1,3,46],[842,30,-6.6,5.6,70,-1,3,42],[868,27,-6,5.2,60,-2,3,42],[887,20,7.6,4,20,0,2.6,45],[899,3,12.5,3.2,-3,-1,2.3,46],[911,-15,7.6,2.5,-6,-2.2,2.5,46],[926,-13,8.6,2.8,-5,-2.4,2.4,46],[968,8,12,3.8,3,0,2.4,46],[1040,40,-6,8,44,8,3,46],[1100,40,-8,9.5,46,13,2.5,46],[1190,36,-7,6.5,50,2,4,46],[1290,44,-7,11,70,2,4,46],[1400,46,-5,13,80,1.6,3,46],[1412,46,-4.6,13.2,80,1.2,3,46]]);
const DIA=reta([[1080,0],[1190,.35],[1300,1],[1420,1]]);

/* painéis de texto: aparecem num trecho da rolagem */
const paineis=QA('[data-de]').map(e=>({e,a:+e.dataset.de,b:+e.dataset.ate}));
let p=0,alvo=0,vh=1,vw=1;
const altura=()=>{vh=innerHeight;vw=innerWidth};
const ler=()=>{alvo=clamp(scrollY/(Q('#viagem').offsetHeight-vh),0,1)*TELAS};

let rend,cena,cam,M,eu,ele,uB=1,uBalvo=1,ok=false;
const carrega=(u)=>new Promise(r=>{const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.anisotropy=8;t.needsUpdate=true;t.generateMipmaps=true;r(t)};i.onerror=()=>r(null);i.src=u});
async function monta(){
  rend=new T.WebGLRenderer({canvas:tela,antialias:true,powerPreference:'high-performance'});
  rend.outputColorSpace=T.LinearSRGBColorSpace;rend.toneMapping=T.NoToneMapping;
  cena=new T.Scene();cam=new T.PerspectiveCamera(45,1,.3,2400);
  const I=window.IMGS||{},n=k=>I[k]||'img/'+k+'.webp';
  const [le,ld,lg,ob,rd,du,re,dm]=await Promise.all(['lado-e','lado-d','logo','m/obra','m/radar-fixo','s/duche','s/restaurante','s/dormir'].map(k=>carrega(n(k))));
  M=mundo(cena,{obra:ob,radar:rd,duche:du,restaurante:re,dormir:dm});
  eu=caminhao(le,ld);cena.add(eu);
  {const lt=textoTx(512,96,(x,w,h)=>{if(lg)x.drawImage(lg.image,20,8,472,472*lg.image.height/lg.image.width)}),m=new T.Mesh(new T.PlaneGeometry(2.3,.43),new T.MeshBasicMaterial({map:lt,transparent:true}));m.position.set(0,3.3,16.14);eu.userData.corpo.add(m)}
  ele=caminhao(le,ld,[.55,.27,.08]);cena.add(ele);ele.userData.corpo.traverse(o=>{if(o.geometry&&o.geometry.type==='PlaneGeometry'&&o.geometry.parameters.width>10)o.visible=false});
  etq=new T.Sprite(new T.SpriteMaterial({map:textoTx(512,180,(x,w,h)=>{x.fillStyle='#ffb84a';x.beginPath();x.roundRect(6,6,w-12,132,66);x.fill();x.beginPath();x.moveTo(w/2-26,136);x.lineTo(w/2+26,136);x.lineTo(w/2,174);x.fill();x.fillStyle='#2a1503';x.font='800 74px Sora,Arial';x.textAlign='center';x.fillText('Marcos',w/2,98)}),transparent:true,depthTest:false,fog:false}));etq.renderOrder=9;ele.add(etq);
  // laterais do amigo: baú laranja com frisos
  {const c=textoTx(1100,292,(x,w,h)=>{x.fillStyle='#8a4a14';x.fillRect(272,2,w-280,188);x.strokeStyle='#ffb45a';x.lineWidth=5;x.strokeRect(278,8,w-292,176);x.fillStyle='#ffe3bd';x.font='800 92px Sora,Arial';x.textAlign='center';x.fillText('MARCOS',(w+272)/2,132)});
   for(const l of [-1.27,1.27]){const m=new T.Mesh(new T.PlaneGeometry(16.5,4.4),new T.MeshBasicMaterial({map:c,transparent:true,alphaTest:.3}));m.position.set(l,2.2,8.25);m.rotation.y=l<0?-Math.PI/2:Math.PI/2;if(l>0){const g=m.geometry.attributes.uv;const c2=textoTx(1100,292,(x,w,h)=>{x.fillStyle='#8a4a14';x.fillRect(8,2,w-280,188);x.strokeStyle='#ffb45a';x.lineWidth=5;x.strokeRect(14,8,w-292,176);x.fillStyle='#ffe3bd';x.font='800 92px Sora,Arial';x.textAlign='center';x.fillText('MARCOS',(w-272)/2,132)});m.material=new T.MeshBasicMaterial({map:c2,transparent:true,alphaTest:.3})}ele.userData.corpo.add(m)}}
  // caminhões parados na parada
  M.vagas.forEach((v,i)=>{const k=i===1?ele.clone(true):eu.clone(true);k.children.forEach(o=>{if(o.isSprite||(o.material&&o.material.transparent))o.visible=false});P(v.s,v.l,0,0,k.position);k.rotation.y=rumo(v.s).yaw+Math.PI;cena.add(k)});
  tamanho();ok=true;raiz.classList.add('pronto');
}
let dpr=1,lento=0;
function tamanho(){altura();if(!rend)return;dpr=Math.min(devicePixelRatio||1,vw<800?2:1.75)*(1-lento*.22);rend.setPixelRatio(dpr);rend.setSize(vw,vh,false);cam.aspect=vw/vh}

/* posição do caminhão na pista */
const a3=new T.Vector3(),b3=new T.Vector3(),d3=new T.Vector3();
function poe(g,s,lat,b,sent=1){P(s,lat,b,.03,a3);P(s-sent*13,lat,b,.03,b3);d3.subVectors(a3,b3);g.position.copy(a3);g.rotation.order='YXZ';g.rotation.y=Math.atan2(-d3.x,-d3.z);g.rotation.x=Math.atan2(d3.y,Math.hypot(d3.x,d3.z));return g}
let etq,t0=performance.now()/1000,sAnt=36,vel=0,pisca=0,tr=0;
function atualiza(dt,t){
  p+= (alvo-p)*(calmo?1:1-Math.exp(-dt*5));if(Math.abs(alvo-p)<.0004)p=alvo;
  const s=metros(p)+(calmo?0:24*(1-Math.exp(-Math.max(0,t-t0)/16))*(1-ss(0,.7,p)));U.uT.value=calmo?0:t;
  uB+=(uBalvo-uB)*(1-Math.exp(-dt*4));
  const v=clamp(Math.abs(s-sAnt)/Math.max(dt,.008)*2.2,0,88);vel+=(v-vel)*(1-Math.exp(-dt*4));sAnt=s;
  const dia=DIA(s);U.uDia.value=dia;U.uB.value=uB;U.uTs.value=s;U.uRot.value=1;
  U.uFog.value.setRGB(mix(.034,.86,dia),mix(.078,.52,dia),mix(.135,.44,dia));U.uDen.value=mix(.0050,.0026,dia);
  const nt=ss(S.tun0-30,S.tun0+10,s)*(1-ss(S.tun1-6,S.tun1+24,s));
  U.uTun.value=1-ss(600,636,s)*(1-ss(728,752,s));
  // eu
  poe(eu,s,FAIXA,uB);const c=eu.userData.corpo;c.scale.y=mix(3.8/4.4,1,uB);c.position.y=calmo?0:Math.sin(t*34)*.004;c.rotation.z=calmo?0:Math.sin(t*1.7+s*.09)*.0035;
  eu.userData.rodas.forEach(r=>r.rotation.x=-s/.54);
  U.uH.value[0].copy(eu.position).y+=1.05;U.uHd.value[0].copy(d3).normalize();U.uHd.value[0].y-=.012;
  U.uHi.value[0]=mix(1,.15,dia);const fz=mix(1,.35,dia);eu.userData.fa.forEach((l,i)=>l.material.opacity=(i%2?.22:1)*fz);eu.userData.feixe.material.uniforms.uO.value=1-dia;
  U.uFre.value.copy(eu.position).addScaledVector(U.uHd.value[0],-16.6).y+=1.1;
  // amigo
  const sf=944-(s-890)*2.5;ele.visible=s>770&&sf>600&&s<1040;pisca=Math.max(0,pisca-dt);
  if(ele.visible){poe(ele,sf,-FAIXA,0,-1);ele.userData.rodas.forEach(r=>r.rotation.x=-sf/.54);U.uH.value[1].copy(ele.position).y+=1.05;U.uHd.value[1].copy(d3).normalize();
    const f=pisca>0?(Math.sin(pisca*22)>0?2.4:.1):1;U.uHi.value[1]=.8*f;{const lj=clamp((sf-s)/90,1,3.2);ele.userData.fa.forEach((l,i)=>{l.material.opacity=(i%2?.3:.9)*Math.min(1.6,f);l.scale.setScalar((i%2?10:3.4)*lj)})};etq.material.opacity=ss(790,830,s)*(1-ss(888,897,s));{const q=clamp((sf-s)/70,1,4);etq.scale.set(7.4*q,2.6*q,1);etq.position.y=5.2+1.9*q}}else U.uHi.value[1]=0;
  U.uLi.value=ss(980,1050,s)*mix(1,.25,dia);M.lum.forEach(l=>l.material.opacity=.36*(1-dia*.8)*ss(900,1000,s));
  M.laser.material.opacity=uB*(.65+.35*Math.sin(t*5))*(1-dia);M.po.position.copy(eu.position);M.po.rotation.y=eu.rotation.y;
  M.avisos.forEach((i,k)=>i.position.y=5.6+Math.sin(t*1.6+k*2)*.25);
  // câmera
  const f0=ss(8.95,9.75,p);
  const k=CAM(s),ret=vw/vh<.8;let [at,la,al,fr,fl,fa,ab]=k;if(ret){const tras=ss(0,12,at),pt=ss(225,285,s)*(1-ss(320,380,s)),chg=ss(150,212,s)*(1-ss(240,285,s));la*=mix(.8,.5,tras);fl=mix(fl*.8,fl*.35+.6,tras)-pt*7-chg*3+2.6*ss(785,830,s)*(1-ss(866,882,s));at*=mix(1.05,1.22,tras);al*=mix(1,1.12,tras)}
  P(s-at,FAIXA+la,uB*(at>0?1:1),al,cam.position);if(nt>.01){}
  const o=P(s+fr,FAIXA+fl,uB,fa,a3);
  if(!calmo){cam.position.x+=Math.sin(t*.7)*.05;cam.position.y+=Math.sin(t*1.1)*.035}
  cam.up.set(0,1,0);cam.lookAt(o);cam.rotateZ(mx*-.012);
  cam.fov=mix(ret?clamp(ab*1.28,50,64):ab,ret?66:58,f0);U.uCam.value.copy(cam.position);
  // halo dos faróis: só aparece para quem está na frente, sem corte no chão
  for(const [g,sinal] of [[eu,0],[ele,1]]){b3.subVectors(cam.position,g.position).normalize();const fr2=clamp(b3.dot(U.uHd.value[sinal])*1.6+.15,0,1);g.userData.fa.forEach((l,i)=>{l.material.opacity*=i%2?fr2*.9:.25+.75*fr2;l.material.depthTest=fr2<.55})}
  Q('nav').classList.toggle('so',p>9.2);
  // celular
  const f=ss(8.95,9.75,p),r=quadro();let dx=0,dy=0;
  if(f>0){const l=mix(0,r.x,f),tp=mix(0,r.y,f),w=mix(vw,r.w,f),h=mix(vh,r.h,f),rr=mix(0,r.w*.115,f);tela.style.clipPath=`inset(${tp}px ${vw-l-w}px ${vh-tp-h}px ${l}px round ${rr}px)`;
    dx=(r.x+r.w/2-vw/2)*f;dy=(r.y+r.h*.47-vh/2)*f;fone.style.cssText=`left:${l}px;top:${tp}px;width:${w}px;height:${h}px;border-radius:${rr}px;opacity:${ss(.55,1,f)}`;fone.classList.toggle('ligado',f>.93)}
  else{tela.style.clipPath='';fone.style.opacity=0;fone.classList.remove('ligado')}
  const topo=ret?mix(vh*.13,0,ss(8.6,9.2,p)):vh*.02;cam.setViewOffset(vw,vh,-dx,-dy-topo*(1-f),vw,vh);cam.updateProjectionMatrix();
  raiz.style.setProperty('--dia',dia.toFixed(3));
  paineis.forEach(x=>{const m=.22,o=x.a<=0?1-ss(x.b-m,x.b,p):ss(x.a,x.a+m,p)*(x.b>=TELAS?1:1-ss(x.b-m,x.b,p));x.e.style.opacity=o;x.e.style.visibility=o<.02?'hidden':'visible';x.e.style.setProperty('--d',((1-ss(x.a,x.a+.3,p))*(x.a<=0?0:26)-(x.b>=TELAS?0:ss(x.b-.3,x.b,p)*26)).toFixed(1)+'px')});
  velo.textContent=Math.round(vel);
}
const velo=Q('#kmh'),fone=Q('#fone');
function quadro(){const c=Q('#lugar').getBoundingClientRect(),h=Math.min(c.height,c.width*2.06),w=h/2.06;return {x:c.left+(c.width-w)/2,y:c.top+(c.height-h)/2,w,h}}
let mx=0;addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mx=e.clientX/vw-.5},{passive:true});

let ant=0,soma=0,qs=0;
function laco(ms){requestAnimationFrame(laco);if(!ok||document.hidden)return;const dt=Math.min(.05,(ms-ant)/1000||.016);
  soma+=ms-ant;qs++;if(qs===50){if(soma/qs>30&&lento<2){lento++;tamanho()}soma=qs=0}ant=ms;
  if(scrollY>Q('#viagem').offsetHeight)return;atualiza(dt,ms/1000);rend.render(cena,cam)}

/* buzina a ar: três notas, sem arquivo de som */
let ac;
function bi(q,dur,vol,tom){const g=ac.createGain(),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;g.connect(f);f.connect(ac.destination);g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(vol,q+.04);g.gain.setValueAtTime(vol,q+dur-.07);g.gain.exponentialRampToValueAtTime(.0005,q+dur);
  [174.6,220,261.6].forEach((h,i)=>[0,3].forEach(d=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(h*tom*.97,q);o.frequency.linearRampToValueAtTime(h*tom,q+.06);o.detune.value=d*3+i;const k=ac.createGain();k.gain.value=.16;o.connect(k);k.connect(g);o.start(q);o.stop(q+dur+.02)}))}
function buzina(){
  try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const q=ac.currentTime+.02;bi(q,.24,.5,1);bi(q+.32,.5,.5,1);if(ele&&ele.visible){bi(q+1.05,.2,.26,1.19);bi(q+1.33,.42,.26,1.19)}}catch(e){}
  if(ele&&ele.visible)setTimeout(()=>{pisca=1.3},950);
  const o=Q('#onda');o.classList.remove('vai');void o.offsetWidth;o.classList.add('vai');if(navigator.vibrate)navigator.vibrate([60,60,120]);
  const r=Q('#resp');if(p>5&&p<6.6){r.textContent='Marcos buzinou de volta';}
}
QA('[data-buzina]').forEach(b=>b.addEventListener('click',buzina));
QA('[data-alt]').forEach(b=>b.addEventListener('click',()=>{const alto=b.dataset.alt==='4.4';uBalvo=alto?1:0;QA('[data-alt]').forEach(x=>x.setAttribute('aria-pressed',x===b));Q('#ponte').classList.toggle('baixo',!alto)}));
addEventListener('scroll',ler,{passive:true});addEventListener('resize',()=>{if(innerWidth!==vw||Math.abs(innerHeight-vh)>140)tamanho();ler()});
altura();ler();
monta().then(()=>{ler();p=alvo;sAnt=metros(p);t0=performance.now()/1000;requestAnimationFrame(laco)}).catch(e=>{console.warn(e);raiz.classList.add('semgl')});
const hora=()=>{const d=new Date(),f=x=>x.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'});QA('.hora').forEach(e=>e.textContent=f(d));QA('.cheg').forEach(e=>e.textContent=f(new Date(+d+82*6e4)))};hora();setInterval(hora,2e4);
window.__v={quadro:(q,t=3)=>{alvo=p=q;sAnt=metros(q);uB=uBalvo;atualiza(.016,t);atualiza(.016,t);rend.render(cena,cam)},get ok(){return ok},para(){ok=false},buzina};
