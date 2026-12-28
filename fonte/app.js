import {T,D,pecas,chao,rota,ceu,texto,ativ,FONE,clamp,mix,ss} from './pecas.js';
const LINK_DOWNLOAD='https://aventor-marcas.aventorgo.workers.dev/teste'; // vazio ('') = botão "Em breve"
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],raiz=document.documentElement,tela=Q('#mundo');
QA('[data-baixar]').forEach(a=>{if(LINK_DOWNLOAD)a.href=LINK_DOWNLOAD;else{a.textContent='Em breve';a.removeAttribute('href')}});
const calmo=matchMedia('(prefers-reduced-motion: reduce)').matches;
const curva=K=>x=>{let i=0;while(i<K.length-2&&x>K[i+1][0])i++;const a=K[i],b=K[i+1],t=ss(a[0],b[0],x);return a.slice(1).map((v,j)=>mix(v,b[j+1],t))};
export const TELAS=11;
const MUDA=[[4.0,4.62],[5.95,6.55],[7.3,7.85],[9.85,10.6]]; // quando as peças se transformam
// câmera: elevação, volta, raio que precisa caber, altura do alvo
const CAM=curva([[0,24,28,5.6,.5],[.8,30,10,5.8,.3],[1.3,50,-6,6.0,0],[2.4,47,-16,5.6,0],[2.95,30,-34,4.9,.2],[3.9,27,-62,5.0,.2],[4.55,52,0,6.9,0],[5.9,49,0,6.9,0],[6.5,14,0,4.9,0],[7.3,10,10,4.9,0],[7.85,15,0,5.6,-.1],[9.8,13,0,5.6,-.1],[10.6,0,0,5,0],[11,0,0,5,0]]);
const TOM=curva([[0,.04,.20,.34],[2.6,.04,.20,.34],[3.1,.22,.13,.10],[3.9,.22,.13,.10],[4.5,.05,.17,.34],[5.9,.12,.10,.36],[6.5,.03,.16,.40],[7.8,.12,.12,.42],[11,.12,.12,.42]]);
const paineis=QA('[data-de]').map(e=>({e,a:+e.dataset.de,b:+e.dataset.ate}));
const funcs=QA('#funcoes li');
let vw=1,vh=1,p=0,alvo=0,mx=0,mxS=0,vel=0,ok=false;
const ler=()=>{alvo=clamp(scrollY/(Q('#viagem').offsetHeight-vh),0,1)*TELAS};
let rend,cena,cam,P,C,R1,R2,S,globo,horas,agulha,icones,seta,marcos,placa,corpo,telas,alto=true,tTroca=-9;
const img=u=>new Promise(r=>{const i=new Image();i.onload=()=>{const t=new T.Texture(i);t.anisotropy=8;t.needsUpdate=true;r(t)};i.onerror=()=>r(new T.Texture());i.src=(window.IMGS||{})[u]||'img/'+u+'.webp'});
const spr=(m,w,h=w,o={})=>{const s=new T.Sprite(new T.SpriteMaterial(Object.assign({map:m,transparent:true,depthTest:false},o)));s.scale.set(w,h,1);s.renderOrder=9;return s};
async function monta(){
  rend=new T.WebGLRenderer({canvas:tela,antialias:true,powerPreference:'high-performance'});rend.outputColorSpace=T.LinearSRGBColorSpace;
  cena=new T.Scene();cam=new T.PerspectiveCamera(40,1,.1,500);
  const nomes=['cartao-visita','sos','help','acidente','clock','money'];
  const [rio,se,t1,t2,t3,t4,...ic]=await Promise.all(['rio','seta','tela-mapa','tela-tacografo','tela-sos','tela-mapas',...nomes.map(n=>'ic-'+n)].map(img));
  await Promise.race([document.fonts?document.fonts.load('800 40px Sora'):0,new Promise(r=>setTimeout(r,1500))]);
  telas=[t1,t2,t3,t4];S=ceu();cena.add(S.m);P=pecas(telas);cena.add(P.o);C=chao(rio);cena.add(C.g);
  R1=rota(D.curta,[.25,.86,1]);R2=rota(D.desvio,[.25,.86,1]);cena.add(R1.g,R2.g);
  // globo: miolo escuro com borda acesa
  globo=new T.Mesh(new T.SphereGeometry(4.06,64,40),new T.ShaderMaterial({uniforms:{uO:{value:0}},transparent:true,vertexShader:`varying vec3 vN,vV;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform float uO;varying vec3 vN,vV;void main(){float f=pow(1.-max(dot(vN,vV),0.),3.);gl_FragColor=vec4(vec3(.015,.05,.12)+vec3(.12,.50,.85)*f,uO);}`}));cena.add(globo);
  // horas do disco
  horas=new T.Group();for(let h=0;h<24;h+=3){const s=spr(texto(128,80,(x,w,a)=>{x.fillStyle='#cfe6f3';x.font='800 58px Sora,Arial';x.textAlign='center';x.fillText(h,w/2,62)}),.86,.54);const a=h/24*Math.PI*2;s.position.set(Math.sin(a)*6.15,.1,Math.cos(a)*6.15);horas.add(s)}cena.add(horas);
  agulha=new T.Mesh(new T.ConeGeometry(.2,.62,3).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0xffffff,transparent:true}));agulha.position.set(0,.5,5.62);cena.add(agulha);
  // funções em órbita
  icones=new T.Group();ic.forEach((m,i)=>{const s=spr(m,2);const a=i/6*Math.PI*2;s.position.set(Math.sin(a)*5,.9,Math.cos(a)*5);icones.add(s)});cena.add(icones);
  // eu, amigo e placa
  seta=new T.Mesh(new T.PlaneGeometry(.95,.9).rotateX(-Math.PI/2),new T.MeshBasicMaterial({map:se,color:new T.Color(1.5,1.5,1.5),transparent:true,depthTest:false}));seta.renderOrder=8;cena.add(seta);
  marcos=spr(texto(512,180,(x,w)=>{x.fillStyle='#ffb84a';x.beginPath();x.roundRect(6,6,w-12,132,66);x.fill();x.beginPath();x.moveTo(w/2-26,136);x.lineTo(w/2+26,136);x.lineTo(w/2,176);x.fill();x.fillStyle='#2a1503';x.font='800 76px Sora,Arial';x.textAlign='center';x.fillText('Amigo',w/2,98)}),2.1,.74);marcos.center.set(.5,0);cena.add(marcos);
  placa=spr(texto(256,300,x=>{x.fillStyle='#fff';x.fillRect(122,240,12,60);x.fillStyle='#e0262f';x.beginPath();x.arc(128,124,122,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(128,124,98,0,7);x.fill();x.fillStyle='#111';x.font='800 64px Sora,Arial';x.textAlign='center';x.fillText('4,10',128,146);x.beginPath();x.moveTo(104,40);x.lineTo(152,40);x.lineTo(128,68);x.fill();x.beginPath();x.moveTo(104,208);x.lineTo(152,208);x.lineTo(128,180);x.fill()}),1.15,1.35);placa.center.set(.5,0);placa.position.set(D.ponte[0],.05,D.ponte[1]);cena.add(placa);
  // corpo do celular
  const arr=(w,h,r)=>{const s=new T.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.absarc(x-r,-y+r,r,-Math.PI/2,0);s.lineTo(x,y-r);s.absarc(x-r,y-r,r,0,Math.PI/2);s.lineTo(-x+r,y);s.absarc(-x+r,y-r,r,Math.PI/2,Math.PI);s.lineTo(-x,-y+r);s.absarc(-x+r,-y+r,r,Math.PI,Math.PI*1.5);return s};
  corpo=new T.Group();const mt=(c)=>new T.MeshBasicMaterial({color:c,transparent:true});const f1=new T.Mesh(new T.ExtrudeGeometry(arr(FONE.w+.36,FONE.h+.36,.64),{depth:.3,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:3,curveSegments:16}),mt(0x5c7088));f1.position.z=-.42;const f2=new T.Mesh(new T.ShapeGeometry(arr(FONE.w+.26,FONE.h+.26,.59),16),mt(0x05080d));f2.position.z=-.055;corpo.add(f1,f2);cena.add(corpo);
  tamanho();ok=true;raiz.classList.add('pronto');
}
let lento=0;
function tamanho(){vw=innerWidth;vh=innerHeight;if(!rend)return;rend.setPixelRatio(Math.min(devicePixelRatio||1,vw<800?2:1.75)*(1-lento*.22));rend.setSize(vw,vh,false);cam.aspect=vw/vh}
/* tempos do tacógrafo numa hora h */
const hm=x=>{const m=Math.max(0,Math.round(x*60));return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
export function tempos(h){let c=0,t=0,a=0;for(const [f,k] of [[6,0],[6.25,1],[10.75,2],[11.5,3],[16,2],[16.25,1],[24,0]]){const d=Math.max(0,Math.min(h,f)-a);if(k===2){c+=d;t+=d}else if((k===0||k===3)&&d>=.499)c=0;if(h<f)return {k,c,t,falta:k===2?4.5-c:f-h};a=f}return {k:0,c:0,t,falta:0}}
let arrasto=0,arrAlvo=0,ondas=[[0,0,-9],[0,0,-9]],tG=0,vira=0,tv=0,qual=0,ativo=-1;
const v3=new T.Vector3(),centro=Q('#centro'),num=Q('#num'),rot=Q('#rot'),lugar=Q('#lugar');
function atualiza(dt,t){mxS+=(mx-mxS)*(1-Math.exp(-dt*3.2));
  if(calmo){p=alvo;vel=0}else{const w=7.5,e=Math.exp(-w*dt),d=p-alvo;p=alvo+(d+(vel+w*d)*dt)*e;vel=(vel-w*(vel+w*d)*dt)*e;if(Math.abs(alvo-p)<.0004&&Math.abs(vel)<.002){p=alvo;vel=0}}tG+=dt;
  // transformação das peças
  let a=0,b=1,m=0;MUDA.forEach(([x,y],i)=>{if(p>=x){a=i;b=i+1;m=clamp((p-x)/(y-x),0,1)}});if(p<MUDA[0][0]){a=0;b=1;m=0}
  const U=P.U;U.uA.value=a;U.uB.value=b;U.uM.value=m;U.uT.value=calmo?0:t;
  const pes=[0,1,2,3,4].map(i=>(i===a?1-m:0)+(i===b?m:0)),dia=ss(9.9,10.7,p),ret=vw/vh<.8;
  U.uDia.value=dia;S.U.uDia.value=dia;S.U.uT.value=t;S.U.uTom.value.setRGB(...TOM(p));raiz.style.setProperty('--dia',dia.toFixed(3));
  // hora do disco
  arrasto+=(arrAlvo-arrasto)*(1-Math.exp(-dt*7));const h=clamp(mix(6,11.134,ss(4.45,5.25,p))+arrasto,.02,23.98);U.uH.value=h;
  const gd=-h/24*Math.PI*2,gg=mix(-1.42,-.6,ss(6.1,6.8,p))+Math.sin(t*.25)*.10*(calmo?0:1),gh=gg+(p-7.3)*.5+t*.04;
  U.uG.value=p<MUDA[1][0]?gd:p<MUDA[1][1]?mix(gd+Math.round((gg-gd)/6.2832)*6.2832,gg,ss(MUDA[1][0],MUDA[1][1],p)):p<MUDA[2][0]?gg:gh;
  // cidade
  const oc=pes[0]>.98?1:ss(.55,1,pes[0]);C.U.uO.value=oc;C.g.visible=oc>.01;C.U.uT.value=U.uT.value;
  const gps=ss(.85,1.1,p)*(1-ss(2.45,2.7,p)),am=ss(2.7,3,p)*(1-ss(3.85,4,p));
  if(tTroca<0)tTroca=t;const d1=calmo?1:ss(0,1.7,t-tTroca);
  R2.U.uD.value=alto?d1:1;R2.U.uO.value=oc*(alto?1:1-ss(0,.35,t-tTroca));R1.U.uD.value=alto?1:d1;R1.U.uO.value=oc*(alto?.62*gps:1);R1.U.uK.value.setRGB(...(alto?[1,.16,.14]:[.25,.86,1]));R1.U.uT.value=R2.U.uT.value=calmo?0:t;
  const R=alto?R2:R1,ande=curva([[0,.05],[1,.13],[2.4,.34],[3.9,.52]])(p)[0]+(calmo?0:.045*(1-Math.exp(-tG/20))),[x,z,g]=R.em(ande);R1.U.uP.value=alto?0:ande;R2.U.uP.value=ande;
  seta.visible=marcos.visible=oc>.02;seta.position.set(x,.14,z);seta.rotation.y=g+Math.PI;seta.material.opacity=oc;const es=mix(1.25,1.7,am);seta.scale.setScalar(es);
  U.uPing.value.set(x,z,0);C.U.uPing.value.set(x,z,0);
  const [ax,az]=R.em(mix(.99,.70,ss(2.7,3.7,p)));marcos.position.set(ax,.35+Math.sin(t*2)*.05,az);marcos.material.opacity=oc*am;
  placa.material.opacity=oc*gps*(alto?1:.55);placa.visible=placa.material.opacity>.01;
  ondas.forEach((o,i)=>{if(o[2]>-5)o[2]+=dt;const w=o[2]>3?-9:o[2];o[2]=w;U.uO.value[i].set(o[0],o[1],w,0);C.U.uW.value[i].set(o[0],o[1],w,0)});
  // disco, globo, órbita
  const di=pes[1]>.98?1:ss(.7,1,pes[1]);horas.visible=agulha.visible=di>.01;horas.rotation.y=gd;horas.children.forEach(s=>s.material.opacity=di*.85);agulha.material.opacity=di;
  globo.material.uniforms.uO.value=ss(.5,.95,pes[2]);globo.visible=pes[2]>.5;
  const oi=ss(.6,1,pes[3]);icones.visible=oi>.01;const qf=clamp((p-7.95)/(9.75-7.95)*6-.5,0,5),i0=Math.floor(qf),pf=i0+ss(.62,1,qf-i0);icones.rotation.y=-pf/6*Math.PI*2;
  icones.children.forEach((s,i)=>{const d=Math.abs(((i-pf)%6+9)%6-3),fr=ss(.55,1,1-d/3+0),k=mix(1.25,3.5,fr)*(.5+.5*oi);s.scale.set(k,k,1);s.material.opacity=oi*mix(.45,1,fr);s.position.y=.55+k*.32+Math.sin(t*1.3+i)*.07});
  const at=Math.round(pf);if(at!==ativo){ativo=at;funcs.forEach((l,i)=>l.classList.toggle('on',i===at))}
  // celular
  const fo=ss(.6,1,pes[4]);corpo.visible=fo>.01;corpo.children.forEach(o=>o.material.opacity=fo);
  if(pes[4]>=1&&!calmo){tv+=dt;if(tv>3.6){vira+=dt/1.25;if(vira>=1){vira=0;tv=0;qual=(qual+1)%4;U.uTela.value=telas[qual];U.uTela2.value=telas[(qual+1)%4]}}}else{vira=0;tv=0}U.uVira.value=vira;
  // câmera
  let [el,az2,fit,ty]=CAM(p);const vf=40,ta=Math.tan(vf*Math.PI/360),th=ta*cam.aspect,rf=ss(9.95,10.6,p);
  let dist=fit/Math.min(th*(ret?1:.62),ta*.94);if(ret)dist*=mix(1,.80,pes[0]);
  const lr=lugar.getBoundingClientRect(),fh=Math.min(lr.height,lr.width/FONE.w*FONE.h)*.965,df=vh*(FONE.h+.36)/(2*ta*fh);dist=mix(dist,df,rf);
  const vv=calmo?0:1,er=(el+Math.sin(t*.3)*.45*vv*(1-rf))*Math.PI/180,ar=(az2*(ret?mix(1,.55,pes[0]):1)+(Math.sin(t*.17)*1.4*vv)*(1-.4*rf)+mxS*(rf>0?16:7)+t*0)*Math.PI/180;
  cam.position.set(Math.sin(ar)*Math.cos(er)*dist,Math.sin(er)*dist+ty,Math.cos(ar)*Math.cos(er)*dist);cam.lookAt(0,ty,0);cam.fov=vf;
  const sx=ret?0:vw*.17*(1-pes[0]*.35),sy=ret?vh*mix(.15,.13,pes[1]):vh*.03;const dx=mix(sx,lr.left+lr.width/2-vw/2,rf),dy=mix(sy,lr.top+lr.height/2-vh/2,rf);
  cam.setViewOffset(vw,vh,-dx,-dy,vw,vh);cam.updateProjectionMatrix();cam.updateMatrixWorld();
  // número no centro do disco
  const tp=tempos(h);centro.style.opacity=di;centro.style.visibility=di>.02?'visible':'hidden';if(di>.02){v3.set(0,0,0).project(cam);centro.style.transform=`translate(${(v3.x*.5+.5)*vw}px,${(-v3.y*.5+.5)*vh}px) translate(-50%,-50%)`;num.textContent=hm(tp.falta);rot.textContent=['de descanso','de outro trabalho','até a pausa','de pausa'][tp.k];centro.dataset.k=tp.k;Q('#rel').textContent=hm(h);Q('#dir').textContent=hm(tp.t)}
  paineis.forEach(x=>{const m=.38,o=x.a<=0?1-ss(x.b-m,x.b,p):ss(x.a,x.a+m,p)*(x.b>=TELAS?1:1-ss(x.b-m,x.b,p));x.e.style.opacity=o;x.e.style.filter=o>.98?'none':`blur(${((1-o)*3).toFixed(1)}px)`;x.e.style.visibility=o<.02?'hidden':'visible';x.e.style.setProperty('--d',((1-ss(x.a,x.a+.38,p))*(x.a<=0?0:18)-(x.b>=TELAS?0:ss(x.b-.38,x.b,p)*18)).toFixed(1)+'px')});
  Q('nav').classList.toggle('so',p>10.1);
}
addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mx=e.clientX/vw-.5},{passive:true});
/* arrastar o disco */
{const z=Q('#arrasta');let x0=null,a0=0;z.addEventListener('pointerdown',e=>{x0=e.clientX;a0=arrAlvo;try{z.setPointerCapture(e.pointerId)}catch(_){ }});z.addEventListener('pointermove',e=>{if(x0===null)return;arrAlvo=clamp(a0-(e.clientX-x0)/Math.min(vw,700)*9,-11.1,12.8);raiz.classList.add('arrastou')});for(const n of ['pointerup','pointercancel'])z.addEventListener(n,()=>x0=null);
 z.addEventListener('keydown',e=>{const k={ArrowRight:.25,ArrowLeft:-.25}[e.key];if(k){arrAlvo=clamp(arrAlvo+k,-11.1,12.8);e.preventDefault()}})}
let ant=0,soma=0,qs=0;
function laco(ms){requestAnimationFrame(laco);if(!ok||document.hidden)return;soma+=ms-ant;if(++qs===50){if(soma/qs>30&&lento<2){lento++;tamanho()}soma=qs=0}const dt=Math.min(.05,(ms-ant)/1000||.016);ant=ms;if(scrollY>Q('#viagem').offsetHeight)return;atualiza(dt,ms/1000);rend.render(cena,cam)}
/* buzina */
let ac;function bi(q,dur,vol,tom){const g=ac.createGain(),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;g.connect(f);f.connect(ac.destination);g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(vol,q+.04);g.gain.setValueAtTime(vol,q+dur-.07);g.gain.exponentialRampToValueAtTime(.0005,q+dur);[174.6,220,261.6].forEach((h,i)=>[0,3].forEach(d=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(h*tom*.97,q);o.frequency.linearRampToValueAtTime(h*tom,q+.06);o.detune.value=d*3+i;const k=ac.createGain();k.gain.value=.16;o.connect(k);k.connect(g);o.start(q);o.stop(q+dur+.02)}))}
function buzina(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const q=ac.currentTime+.02;bi(q,.24,.5,1);bi(q+.32,.5,.5,1);bi(q+1.05,.2,.26,1.19);bi(q+1.33,.42,.26,1.19)}catch(e){}
  if(navigator.vibrate)navigator.vibrate([60,60,120]);if(!seta)return;ondas[0]=[seta.position.x,seta.position.z,.001];setTimeout(()=>{ondas[1]=[marcos.position.x,marcos.position.z,.001];Q('#resp').textContent='Seu amigo buzinou de volta.'},1000)}
QA('[data-buzina]').forEach(b=>b.addEventListener('click',buzina));
QA('[data-alt]').forEach(b=>b.addEventListener('click',()=>{const n=b.dataset.alt==='4.4';if(n!==alto){alto=n;tTroca=-1}QA('[data-alt]').forEach(x=>x.setAttribute('aria-pressed',x===b));Q('#rota').classList.toggle('baixo',!n)}));
addEventListener('scroll',ler,{passive:true});addEventListener('resize',()=>{if(innerWidth!==vw||Math.abs(innerHeight-vh)>140)tamanho();ler()});
vw=innerWidth;vh=innerHeight;ler();
monta().then(()=>{ler();p=alvo;requestAnimationFrame(laco)}).catch(e=>{console.warn(e);raiz.classList.add('semgl')});
window.__v={quadro:(q,t=8)=>{alvo=p=q;tTroca=t-3;atualiza(.016,t);atualiza(.016,t);rend.render(cena,cam)},onda(s){ondas[0]=[seta.position.x,seta.position.z,s]},vira(x){vira=x;P.U.uVira.value=x;rend.render(cena,cam)},arr(x){arrasto=arrAlvo=x},get ok(){return ok},para(){ok=false},fase:()=>p};
