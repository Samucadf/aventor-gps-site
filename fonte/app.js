import * as T from 'three';
import {S,le,chao,predios,torre,arvores,arco,Rota} from './cidade.js';
import Robo from './robo.js';
T.ColorManagement.enabled=false;
const LINK_DOWNLOAD='https://aventor-marcas.aventorgo.workers.dev/teste';
const Q=s=>document.querySelector(s),QA=s=>[...document.querySelectorAll(s)],clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*x*(x*(x*6-15)+10)};
const calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,FIM=12.4,V=window.__v={ok:false};
QA('[data-baixar]').forEach(a=>a.href=LINK_DOWNLOAD);
const paineis=QA('[data-de]').map(e=>({e,a:+e.dataset.de,b:+e.dataset.ate}));
const IMG=window.__img||(f=>'img/'+f),DADOS=window.__dados||(()=>fetch('paris.bin').then(r=>r.arrayBuffer()));

/* o dia: cor do céu e da cidade a cada hora */
const DIA=[ // h, céu, horizonte, chão, rua, parede, sol, noite
 [0,'#01030d','#0d3273','#02060f','#0ea2dc','#1b2b63','#5f8fe0',1],[4.8,'#050c26','#2c4a96','#071129','#0f9bd2','#20357a','#6f86d8',.95],[6.4,'#24408f','#ff9f7c','#3b4772','#8f98c8','#b98f9c','#ffb08a',.4],
 [8,'#1a62c8','#a8d6f7','#6c93b4','#cfdfeb','#f3dfc2','#ffeecb',0],[13,'#0f57c9','#8fcaf7','#6f9abd','#dbe8f2','#f8e8cc','#fff6e2',0],[16.5,'#235fb8','#ffdba8','#77849b','#d6d3d2','#f5dcb6','#ffe0a8',0],
 [18.6,'#2c3f96','#ff9d78','#54598c','#b7a2c4','#dba892','#ffb184',.4],[20.2,'#0b1448','#7a5fb4','#0a1230','#1793cc','#2b3a80','#a48ae0',.88],[21.6,'#01030d','#0d3273','#02060f','#0ea2dc','#1b2b63','#5f8fe0',1],[24,'#01030d','#0d3273','#02060f','#0ea2dc','#1b2b63','#5f8fe0',1]].map(d=>d.map((v,i)=>i&&i<7?new T.Color(v):v));
export const REGRA=[[6,0],[6.25,1],[10.75,2],[11.5,3],[16,2],[16.25,1],[24,0]]; // UE 561/2006: 4h30, pausa 45 min, 4h30
function tempos(h){let c=0,t=0,a=0;for(const [f,k] of REGRA){const d=Math.max(0,Math.min(h,f)-a);if(k===2){c+=d;t+=d}else if((k===0||k===3)&&d>=.7499)c=0;if(h<f)return {k,t,falta:k===2?4.5-c:f-h};a=f}return {k:0,t,falta:0}}
const hm=x=>{const m=Math.round(x*60);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};

const U={uT:{value:0},uC:{value:new T.Vector3(2.1,4.54,.42)},uCeu:{value:new T.Color},uHor:{value:new T.Color},uChao:{value:new T.Color},uRua:{value:new T.Color},uPar:{value:new T.Color},uSol:{value:new T.Color},uDir:{value:new T.Vector3(0,1,0)},uN:{value:1},uNev:{value:0},uO:{value:[0,1,2,3].map(()=>new T.Vector3(0,0,-1))},uOc:{value:[0,1,2,3].map(()=>new T.Color('#5fe3ff'))},uSobe:{value:0},uPx:{value:new T.Vector2(1,1)},uH:{value:14},uAnel:{value:0},uA:{value:new T.Vector2},uRaio:{value:3.6},uHz:{value:.6}};
const COM=`uniform float uT,uN,uNev;uniform vec3 uC,uCeu,uHor,uChao,uRua,uPar,uSol,uDir;uniform vec3 uO[4];uniform vec3 uOc[4];
float cx(vec2 p){vec2 q=abs(p)-uC.xy+uC.z;return length(max(q,0.))+min(max(q.x,q.y),0.)-uC.z;}
vec3 nev(vec3 c,float d,float k){float f=1.-exp(-pow(max(0.,d-9.)*.047,1.7));return mix(c,uHor,f*uNev*k);}
vec3 ond(vec3 c,vec2 p){for(int i=0;i<4;i++){float r=uO[i].z;if(r>=0.){float d=distance(p,uO[i].xy);c=mix(c,uOc[i],smoothstep(.55,0.,abs(d-r))*max(0.,1.-r/5.)*.7);}}return c;}`;
const VX=`varying vec2 vT;varying float vD;`;
const POS=`vec4 w4=modelMatrix*vec4(position,1.);vT=w4.xz;vec4 mv=viewMatrix*w4;vD=-mv.z;gl_Position=projectionMatrix*mv;`;
let rend,cena,cam,grupo,rota,D,seta,amigo,amigoTag,robo,roboTex,roboCv,pinos=[],faixa,anel,torreM,arcoM,facho;
let vw=1,vh=1,p=0,vel=0,alvo=0,mx=0,mxS=0,s=1010,hd=0,ok=false,arr=0,arrA=0,semNet=false,netV=0,q4=0,lento=0;

const mat=(vs,fs,o={})=>new T.ShaderMaterial({uniforms:U,vertexShader:VX+vs,fragmentShader:COM+VX+fs,side:T.DoubleSide,...o});
function monta(buf,tx){
  D=le(buf);rota=new Rota(D.rota);grupo=new T.Group();cena.add(grupo);
  const ceu=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:`varying vec2 v;uniform vec3 uCeu,uHor;uniform float uNev,uN,uT,uHz;uniform vec2 uPx;
   float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
   void main(){float y=v.y;vec3 a=mix(uHor,uCeu,smoothstep(uHz,uHz+.30,y));vec3 b=mix(uCeu*.55,mix(uCeu,uHor,.42),exp(-pow(distance(v*vec2(uPx.x/uPx.y,1.),vec2(uPx.x/uPx.y*.5,.42)),2.)*5.));
    vec3 c=mix(b,a,uNev);vec2 g=floor(gl_FragCoord.xy/3.);float e=step(.9985,h(g))*uN*smoothstep(.55,.9,y)*(.5+.5*sin(uT*1.5+h(g+3.)*40.));c+=e*.8;c+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(c,1.);}`}));ceu.frustumCulled=false;ceu.renderOrder=-10;cena.add(ceu);
  // chão
  const c=new T.Mesh(chao(D.chao),mat(`attribute vec2 k;varying vec2 vK;void main(){vK=k;${POS}}`,`varying vec2 vK;void main(){float d=cx(vT);if(d>0.)discard;vec3 c=uChao;float k=floor(vK.x+.5);
    if(k==1.)c=mix(mix(uCeu,uHor,.35),vec3(.02,.12,.28),.35)*(.96+.06*sin(vT.x*9.+vT.y*4.+uT*1.3));else if(k==2.)c=mix(vec3(.36,.60,.36),vec3(.05,.20,.24),uN)*mix(1.,.9,uN);else if(k==3.)c=mix(uChao,uRua,.20);else if(k==4.)c=mix(uChao,uRua,.62);else if(k==5.)c=mix(uRua,uChao,.05);
    if(k>=4.)c=mix(c,uRua*1.12,smoothstep(.72,.95,abs(vK.y))*uN*.8);
    c=ond(c,vT);c+=vec3(.2,.75,1.)*smoothstep(-.10,0.,d)*step(uC.x,20.)*.8;c=nev(c,vD,1.);gl_FragColor=vec4(c,1.);}`,{depthWrite:false}));c.renderOrder=1;c.frustumCulled=false;grupo.add(c);
  // prédios
  const mp=()=>mat(`attribute vec3 w;uniform float uSobe;varying vec3 vN,vW;varying float vY;void main(){vN=normalize(mat3(modelMatrix)*normal);vW=w;vY=position.y;vec4 w4=modelMatrix*vec4(position.x,0.,position.z,1.);float a=distance(w4.xz,vec2(0.,1.5));float e=smoothstep(0.,1.,uSobe*2.6-a*.05);e=1.-pow(1.-e,3.)*cos(e*4.5);w4.y+=position.y*${S.toFixed(6)}*1.12*e;vT=w4.xz;vec4 mv=viewMatrix*w4;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
   `varying vec3 vN,vW;varying float vY;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
   void main(){float d=cx(vT);if(d>0.)discard;float l=max(0.,dot(normalize(vN),uDir));vec3 b=uPar*(.93+.14*vW.z);vec3 c=b*(.50+.10*(1.-uN))+b*uSol*l*(.62-.12*uN);
    if(vW.x<-2.5){c=mix(mix(vec3(.26,.52,.25),vec3(.44,.68,.30),vW.z),vec3(.05,.19,.25),uN)*(.55+.65*l+.012*vY)*mix(vec3(1.),uSol,.35);gl_FragColor=vec4(nev(ond(c,vT),vD,1.),1.);return;}
    if(vW.x<-1.5){c=mix(vec3(.42,.32,.27)*(.55+.7*l),vec3(1.,.74,.34)*(.95+.9*step(.975,h(floor(vec2(vT.x*26.+vY*.9,vY*1.3)+floor(uT*6.))))),uN);gl_FragColor=vec4(nev(c,vD,.62),1.);return;}
    if(vW.x<-.5){c=mix(c,b*mix(vec3(.60,.73,.88),vec3(.72,.80,1.),uN),.6);}
    else{c*=mix(.62,1.,smoothstep(0.,14.,vY));vec2 g=vec2(vW.x/3.1,vY/3.3),i=floor(g),f=fract(g);float aa=clamp(1.6-max(fwidth(g.x),fwidth(g.y))*2.2,0.,1.);float j=step(.28,f.x)*step(f.x,.72)*step(.22,f.y)*step(f.y,.80)*step(1.,i.y)*step(vY,vW.y-1.5);float r=h(i+vW.z*91.);
      vec3 luz=mix(vec3(1.,.72,.36),vec3(.55,.85,1.),step(.78,r));c=mix(c,mix(c*.62,mix(c*.55,luz*1.05,step(.56,fract(r*7.3))),uN),j*aa);c+=uN*(1.-aa)*vec3(.20,.14,.07);
      float t=smoothstep(1.1,.2,vW.y-vY);c=mix(c,mix(b*1.12,vec3(.25,.78,1.),uN*.85),t*.75);}
    c=ond(c,vT);c+=vec3(.2,.75,1.)*smoothstep(-.07,0.,d)*step(uC.x,20.)*.9;c=nev(c,vD,1.);gl_FragColor=vec4(c,1.);}`);
  const m=new T.Mesh(predios(D.predios.filter(b=>Math.hypot(b.R[0][0].x,b.R[0][0].y)>60)),mp());m.renderOrder=3;m.frustumCulled=false;grupo.add(m);
  torreM=new T.Mesh(torre(-36.6,1714),m.material);torreM.renderOrder=3;torreM.frustumCulled=false;grupo.add(torreM);
  arcoM=new T.Mesh(arco(),m.material);arcoM.renderOrder=3;arcoM.frustumCulled=false;grupo.add(arcoM);
  const arv=new T.Mesh(arvores(rota),m.material);arv.renderOrder=3;arv.frustumCulled=false;grupo.add(arv);
  // facho de luz da torre, girando como o de verdade
  facho=new T.Group();[0,Math.PI].forEach(a=>[0,1].forEach(k=>{const g=new T.BufferGeometry(),w=70;g.setAttribute('position',new T.Float32BufferAttribute(k?[0,0,0,1900,-w,0,1900,w,0]:[0,0,0,1900,0,-w,1900,0,w],3));g.setAttribute('e',new T.Float32BufferAttribute([0,-1,1],1));const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,vertexShader:'attribute float e;varying vec2 d;void main(){d=vec2(position.x/1900.,e);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 d;uniform float uN,uNev;void main(){float q=1.-smoothstep(0.,1.,abs(d.y)/max(d.x,.001));gl_FragColor=vec4(vec3(.62,.80,1.)*pow(max(0.,1.-d.x),1.4)*.42*q*smoothstep(.6,1.,uN)*uNev,1.);}'}));m.rotation.y=a;m.frustumCulled=false;m.renderOrder=5;facho.add(m)}));facho.position.set(-36.6,310/1,1714);grupo.add(facho);
  // rota
  const gr=rota.fita(),ur={...U,uS:{value:0},uL:{value:rota.L},uW:{value:7},uOp:{value:1}};
  const fr=op=>new T.ShaderMaterial({uniforms:{...ur,uOp:{value:op}},transparent:true,depthWrite:false,depthTest:op===1,side:T.DoubleSide,vertexShader:VX+`attribute vec2 n,d;uniform float uW;varying vec2 vS;void main(){vS=d;vec4 w4=modelMatrix*vec4(position.x+n.x*uW,${op===1?'.5':'0.'},position.z+n.y*uW,1.);vT=w4.xz;vec4 mv=viewMatrix*w4;vD=-mv.z;gl_Position=projectionMatrix*mv;}`,
    fragmentShader:COM+VX+`varying vec2 vS;uniform float uS,uL,uOp;void main(){if(cx(vT)>0.)discard;float a=mod(vS.x-uS+uL,uL);float f=a<uL*.62?1.:0.;vec3 c=mix(vec3(.36,.89,1.),vec3(.12,.62,1.),smoothstep(.45,.95,abs(vS.y)));float q=fract(a/170.-uT*.42);c+=vec3(.5,.4,.3)*exp(-pow((q-.5)*9.,2.))*f;c=ond(c,vT);float o=mix(.28,1.,f)*smoothstep(1.,.86,abs(vS.y));o*=mix(1.,exp(-max(0.,vD-20.)*.05),uNev);gl_FragColor=vec4(c,o*uOp);}`});
  const f1=new T.Mesh(gr,fr(1)),f2=new T.Mesh(gr,fr(.2));f1.renderOrder=4;f2.renderOrder=2;f1.frustumCulled=f2.frustumCulled=false;grupo.add(f1,f2);faixa=ur;
  // seta (a do app: azul com borda branca)
  const mk=(a,b,bo)=>{const g=new T.Group(),G=(pts,h,cs)=>{const P=[],C=[];const ap=[0,h,.16];for(let i=0;i<4;i++){const x=pts[i],y=pts[(i+1)%4];P.push(...x,...y,...ap);const k=new T.Color(cs[i]);for(let j=0;j<3;j++)C.push(k.r,k.g,k.b)}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(P,3));e.setAttribute('color',new T.Float32BufferAttribute(C,3));return new T.Mesh(e,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))};
    g.add(G([[0,0,-1.12],[-.92,0,.94],[0,0,.58],[.92,0,.94]],.12,[bo,bo,bo,bo]));const t=G([[0,.05,-.86],[-.70,.05,.76],[0,.05,.43],[.70,.05,.76]],.40,[a,b,b,b]);t.geometry.attributes.color.setXYZ(9,...new T.Color(b).toArray());g.add(t);g.renderOrder=6;g.traverse(o=>o.renderOrder=6);return g};
  seta=mk('#5fb4f5','#1b6fd0','#ffffff');cena.add(seta);amigo=mk('#5fe0a0','#12915c','#ffffff');cena.add(amigo);
  const etiq=(txt,cor)=>{const c=document.createElement('canvas');c.width=640;c.height=190;const x=c.getContext('2d');x.fillStyle=cor;x.beginPath();x.roundRect(8,8,624,134,67);x.fill();x.beginPath();x.moveTo(292,138);x.lineTo(348,138);x.lineTo(320,182);x.fill();x.fillStyle='#fff';x.font='800 74px Sora,Arial';x.textAlign='center';x.fillText(txt,320,101);const t=new T.CanvasTexture(c);t.anisotropy=4;return new T.Sprite(new T.SpriteMaterial({map:t,transparent:true,depthTest:false,fog:false}))};
  amigoTag=etiq('Seu amigo','#0f8f5a');amigoTag.center.set(.5,0);amigoTag.renderOrder=9;cena.add(amigoTag);
  // anel do dia (tacógrafo)
  const ag=new T.PlaneGeometry(2,2);ag.rotateX(-Math.PI/2);anel=new T.Mesh(ag,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'varying vec2 v;uniform float uRaio;void main(){v=position.xz*(uRaio+1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(v.x,position.y,v.y,1.);}',fragmentShader:`varying vec2 v;uniform float uRaio,uH,uAnel,uT;
   vec3 cor(float h){return h<6.?vec3(.24,.32,.62):h<6.25?vec3(1.,.72,.29):h<10.75?vec3(.24,.86,1.):h<11.5?vec3(.72,.61,1.):h<16.?vec3(.24,.86,1.):h<16.25?vec3(1.,.72,.29):vec3(.24,.32,.62);}
   void main(){float r=length(v),w=fwidth(r)*1.2;float h=mod(atan(v.x,-v.y)/6.28318*24.+24.,24.);float a=smoothstep(uRaio+.16-w,uRaio+.16,r)*smoothstep(uRaio+.62+w,uRaio+.62,r);
    float on=step(h,uH);vec3 c=cor(h)*mix(.34,1.,on);float t=abs(fract(h+.5)-.5)*r*.2618;a*=smoothstep(.012,.03,t);
    float d=abs(mod(h-uH+12.,24.)-12.)*r*.2618;float ag=smoothstep(.075,.05,d)*step(uRaio+.02,r)*step(r,uRaio+.82);c=mix(c,vec3(1.),ag);a=max(a,ag);
    float br=exp(-pow(max(0.,r-uRaio-.62)*5.,1.))*step(uRaio+.6,r)*.25*on+exp(-max(0.,uRaio+.16-r)*9.)*step(r,uRaio+.16)*step(uRaio,r)*.0;gl_FragColor=vec4(mix(cor(h),c,step(.05,a)),max(a,br)*uAnel*smoothstep(uRaio+1.,uRaio+.8,r));}`}));anel.renderOrder=5;anel.position.y=.02;cena.add(anel);
  // robô AVENTOR, o do app, gigante atrás dos prédios
  roboCv=document.createElement('canvas');roboCv.width=960;roboCv.height=470;roboTex=new T.CanvasTexture(roboCv);roboTex.minFilter=T.LinearFilter;roboTex.generateMipmaps=false;
  robo=new T.Mesh(new T.PlaneGeometry(1,470/960).translate(0,470/1920,0),new T.MeshBasicMaterial({map:roboTex,transparent:true,alphaTest:.01}));robo.renderOrder=4;robo.visible=false;cena.add(robo);Robo.monta();
  // marcações
  V.tx=tx;for(let i=0;i<5;i++){const e=new T.Sprite(new T.SpriteMaterial({transparent:true,depthTest:false}));e.center.set(.5,.06);e.visible=false;e.renderOrder=10+i;cena.add(e);pinos.push({e,s:0,t:9,on:false})}
}
/* do metro do mapa para a mesa */
const lugar=(m)=>{const [x,y]=m,c=Math.cos(hd),n=Math.sin(hd),dx=(x-pos[0])*S,dy=(y-pos[1])*S;return [dx*c+dy*n,-dx*n+dy*c+zA]};let pos=[0,0],zA=2.9;
const onda=(x,z,cor,i=0)=>{U.uO.value[i].set(x,z,.001);U.uOc.value[i].set(cor)};let oi=0;
const NOME={policia:'Polícia',acidente:'Acidente',obra:'Obra',objeto:'Objeto na via',gelo:'Gelo',animal:'Animal na via','radar-movel':'Radar móvel'},CORP={policia:'#4aa0ff',acidente:'#ff4b4b',obra:'#ffc23d',objeto:'#ffc23d',gelo:'#7fe8ff',animal:'#ffc23d','radar-movel':'#ff9a3d'};
let pi=0;function marca(k,dist){const o=pinos[pi++%pinos.length];const t=V.tx['p-'+k];o.e.material.map=t;o.e.material.needsUpdate=true;o.s=s+(dist||mix(62,150,((pi*.618)%1)));o.lado=((pi*.37)%1-.5)*16;o.t=0;o.on=true;o.k=k;o.bateu=false;o.e.visible=true;return o}
QA('[data-pino]').forEach(b=>b.addEventListener('click',()=>{const k=b.dataset.pino;marca(k);Q('#marcado').textContent=NOME[k]+' marcado. Quem vem atrás recebe o aviso.'.replace('marcado',/^(Polícia|Obra)/.test(NOME[k])?'marcada':'marcado');if(navigator.vibrate)navigator.vibrate(18)}));

/* câmera: quadros por momento da página */
const QD=()=>{const r=vw/vh,R=r<.8,a=R?1:0;return [ // p, alvo(x,y,z), dist, elevação, giro, desloca x, desloca y
 [0,0,1.15,-3,R?9.5:9.5,7.5,R?5:7,R?0:.0,R?.20:.16],
 [.9,0,.9,-3,R?9:9,9,3,0,R?.19:.16],
 [1.75,0,.2,-1.5,R?16:15,17,9,0,R?.17:.16],
 [2.9,0,.4,-2.5,R?15:14,12.5,-7,0,R?.16:.17],
 [3.4,0,.2,-1.6,R?16:14.5,25,-14,0,R?.07:.12],
 [4.6,0,.2,-1.6,R?15.5:14,27,12,0,R?.07:.12],
 [5.1,0,.2,-1.4,R?15.5:14,17,20,0,R?.14:.16],
 [6.1,0,.2,-.6,R?14:13,20,8,0,R?.13:.15],
 [6.7,0,0,0,R?27.5:17,R?54:50,0,R?0:.23,R?.05:.02],
 [8.0,0,0,0,R?27:17,R?52:48,0,R?0:.23,R?.05:.02],
 [8.6,0,1.1,-4,R?16.5:14,12,-5,R?0:.17,R?.05:.12],
 [10.0,0,1.1,-4,R?16:13.6,13,5,R?0:.17,R?.05:.12],
 [10.5,0,.2,-2,R?17:15,15,-16,0,R?.17:.16],
 [11.3,0,.2,-1,R?18:16,21,-4,0,R?.15:.15],
 [12.2,0,1.1,-3,R?11:11,11,-5,0,R?.18:.15],
 [99,0,1.1,-3,R?11:11,11,-5,0,R?.18:.15]]};
const HR=[[0,22],[.6,22],[1.55,32.2],[3,33.4],[4.8,36.5],[6.4,38.4],[7.2,39.3],[8,39.6],[8.7,42.4],[10,42.9],[10.6,46.4],[99,46.4]];
const QC=[[0,90,90,1],[6.2,90,90,1],[6.65,3.6,3.6,3.6],[8.05,3.6,3.6,3.6],[8.6,90,90,1],[99,90,90,1]];
const QZ=[[0,1.6],[6.2,1.6],[6.6,0],[8.1,0],[8.6,1.6],[99,1.6]];
const vale=(K,x,lg)=>{let i=0;while(i<K.length-2&&K[i+1][0]<x)i++;const a=K[i],b=K[i+1],t=ss(a[0],b[0],x);return a.slice(1).map((v,j)=>lg?Math.exp(mix(Math.log(v),Math.log(b[j+1]),t)):mix(v,b[j+1],t))};
const vv0=calmo?0:1,fone=Q('#fone'),filme=Q('#filme'),lados=QA('.lateral');function toca(){V.pf=true;const q=filme.play();if(q)q.then(()=>V.pf=false).catch(()=>{setTimeout(()=>V.pf=false,1500)});else V.pf=false}
['touchstart','pointerdown','click'].forEach(n=>addEventListener(n,()=>{if(filme.paused&&fone.style.visibility!=='hidden')filme.play().catch(()=>{})},{passive:true}));
let KQ,hora=20,falando=0;const v3=new T.Vector3();
function atualiza(dt,t){
  mxS+=(mx-mxS)*(1-Math.exp(-dt*3));if(calmo){p=alvo;vel=0}else{const w=13,e=Math.exp(-w*dt),d=p-alvo;p=alvo+(d+(vel+w*d)*dt)*e;vel=(vel-w*(vel+w*d)*dt)*e;if(Math.abs(alvo-p)<.0004&&Math.abs(vel)<.002){p=alvo;vel=0}}
  U.uT.value=t%1000;if(!calmo)s+=dt*mix(7,17,ss(.5,1.4,p)*(1-ss(11.4,12,p)))*(1-.55*ss(6.2,6.7,p)*(1-ss(8,8.6,p)));
  const alv=rota.rumo(s,24);let dh=alv-hd;dh=Math.atan2(Math.sin(dh),Math.cos(dh));hd+=dh*(1-Math.exp(-dt*2.2));pos=rota.em(s);
  zA=vale(QZ,p)[0];const [ca,cb,cr]=vale(QC,p,true);U.uC.value.set(ca,cb,Math.min(cr,ca));
  grupo.scale.setScalar(S);grupo.rotation.y=hd;const [ox,oz]=(()=>{const c=Math.cos(hd),n=Math.sin(hd);return [-(pos[0]*c+pos[1]*n)*S,(pos[0]*n-pos[1]*c)*S+zA]})();grupo.position.set(ox,0,oz);
  U.uSobe.value=Math.min(1.6,U.uSobe.value+dt*.55);U.uNev.value=1-ss(6.1,6.6,p)+ss(8.1,8.6,p);
  // hora do dia
  const disco=ss(6.2,6.6,p)*(1-ss(8,8.4,p));arr+=(arrA-arr)*(1-Math.exp(-dt*7));hora=((vale(HR,p)[0]+arr*disco)%24+24)%24;U.uH.value=hora;
  let i=0;while(DIA[i+1][0]<hora)i++;const a=DIA[i],b=DIA[i+1],k=(hora-a[0])/(b[0]-a[0]);['uCeu','uHor','uChao','uRua','uPar','uSol'].forEach((n,j)=>U[n].value.copy(a[j+1]).lerp(b[j+1],k));U.uN.value=mix(a[7],b[7],k);
  const an=(hora-6)/12*Math.PI,noite=hora<5.5||hora>19.5;U.uDir.value.set(noite?-.45:Math.cos(an)*.9,noite?.7:Math.max(.22,Math.sin(an)),.5).normalize();
  // ondas
  U.uO.value.forEach(o=>{if(o.z>=0){o.z+=dt*4.6;if(o.z>5)o.z=-1}});
  facho.rotation.y=t*.55;facho.scale.set(1,1,1);
  // seta
  seta.position.set(0,.16+Math.sin(t*2)*.015,zA);seta.scale.setScalar(.5*(ss(.75,1.2,p)*(1-ss(11.5,11.9,p)))+.0001);seta.rotation.z=-dh*.35;faixa.uS.value=((s%rota.L)+rota.L)%rota.L;faixa.uW.value=mix(6.5,6,ss(1,2,p));
  // celular de verdade (HTML): começa de pé na avenida, a pessoa atravessa a tela, e ele volta no fim
  {const e=ss(0,1.05,p),f=ss(11.45,12.1,p),v=f>0?f:1-ss(.45,.95,p),b=Math.sin(t*.7)*vv0,R=vw/vh<.8;fone.style.visibility=v<.01?'hidden':'visible';if(v>=.01){fone.style.opacity=v;const k=f>0?mix(.7,.9,f):Math.exp(e*1.75),y=f>0?mix(16,R?0:-1.5,f):e*7,ry=(f>0?0:R?-13:-19)*(1-e)+b*2.6+mxS*5,rx=(f>0?3:5)*(1-e)+Math.cos(t*.55)*vv0*1.2;fone.style.transform=`translate3d(0,${(y+b*.35).toFixed(2)}svh,0) scale(${k.toFixed(4)}) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`}
   const fi=f>.5;if(fi!==V.fi){V.fi=fi;document.documentElement.classList.toggle('final',fi)}
   if(v>.05){if(filme.paused&&!V.pf)toca()}else if(!filme.paused)filme.pause();
   lados.forEach((x,j)=>{const g=ss(11.8,12.35,p);x.style.visibility=g<.01?'hidden':'visible';if(g>=.01){x.style.opacity=g;const q=j?1:-1;x.style.transform=`translate3d(${(q*mix(20,R?50:78,g)).toFixed(1)}%,${mix(8,R?5:4,g).toFixed(1)}%,-90px) rotateY(${(-q*mix(0,24,g)+b*1.5).toFixed(1)}deg) rotateZ(${(q*mix(0,3.5,g)).toFixed(2)}deg) scale(${R?.76:.86})`}})}
  // amigo
  const am=ss(4.75,5,p)*(1-ss(6.05,6.3,p));amigo.visible=amigoTag.visible=am>.01;if(am>.01){const d=mix(175,20,ss(4.8,6.05,p)),q=rota.em(s+d),g=rota.rumo(s+d),lx=-13,[x,z]=lugar([q[0]+Math.cos(g)*lx,q[1]+Math.sin(g)*lx]);amigo.position.set(x,.16,z);amigo.rotation.y=-(g-hd)+Math.PI;amigo.scale.setScalar(.46*am);amigoTag.position.set(x,.72,z);const e=mix(1.9,1.5,ss(4.8,6,p));amigoTag.scale.set(e*am,e*am*.297,1)}
  // marcações: uma cai sozinha ao chegar, as outras a pessoa solta
  const m3=ss(2.95,3.15,p)*(1-ss(4.65,4.85,p));if(m3>.4&&!V.m1){V.m1=true;marca('acidente',95);setTimeout(()=>marca('radar-movel',150),650)}if(p<2.6)V.m1=false;
  pinos.forEach(o=>{if(!o.on)return;o.t+=dt;const f=o.s-s;if(f<-55||m3<.01){o.on=false;o.e.visible=false;return}const q=rota.em(o.s),g=rota.rumo(o.s),[x,z]=lugar([q[0]+Math.cos(g)*o.lado,q[1]+Math.sin(g)*o.lado]);const c=Math.min(1,o.t/.5);let y=(1-c*c)*7;if(o.t>.5){if(!o.bateu){o.bateu=true;onda(x,z,CORP[o.k],oi++%4)}y=Math.abs(Math.sin((o.t-.5)*9))*.5*Math.exp(-(o.t-.5)*5)}
    o.e.position.set(x,.02+y,z);const e=1.42*Math.min(m3,ss(-55,-25,f)*1);o.e.scale.set(e*.727,e,1)});
  // anel do dia
  U.uAnel.value=disco;anel.visible=disco>.01;
  // robô
  const rb=ss(8.25,8.9,p)*(1-ss(10.05,10.4,p));robo.visible=rb>.01;arcoM.visible=rb<.12;if(robo.visible){const R=vw/vh<.8,w=R?5.7:8.6;robo.scale.setScalar(w);robo.position.set(R?-.2:0,mix(-w*.55,R?.1:-.1,rb),R?-3.6:-4.6);robo.rotation.y=Math.sin(t*.3)*.03;if((q4+=dt)>.033){q4=0;if(Robo._pronto()){Robo._quadro(roboCv,performance.now());const x=roboCv.getContext('2d');x.setTransform(1,0,0,1,0,0);x.globalCompositeOperation='destination-out';const g=x.createLinearGradient(0,400,0,470);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'#000');x.fillStyle=g;x.fillRect(0,400,960,70);x.globalCompositeOperation='source-over';roboTex.needsUpdate=true}}}
  // sem internet
  netV+=((semNet?1:0)-netV)*(1-Math.exp(-dt*4));
  // câmera
  const [tx,ty,tz,di,el,az,dx,dy]=vale(KQ,p),vv=calmo?0:1,er=(el+Math.sin(t*.31)*.5*vv)*Math.PI/180,aR=(az+Math.sin(t*.19)*2.2*vv+mxS*7)*Math.PI/180;
  v3.set(tx,ty,tz);cam.position.set(tx+Math.sin(aR)*Math.cos(er)*di,ty+Math.sin(er)*di,tz+Math.cos(aR)*Math.cos(er)*di);cam.lookAt(v3);cam.setViewOffset(vw,vh,-dx*vw,-dy*vh,vw,vh);
  U.uHz.value=.5+Math.tan(er)/(2*Math.tan(Math.PI/12))-dy;
  // textos
  paineis.forEach(x=>{const m=.3,o=x.a<=0?1-ss(x.b-m,x.b,p):ss(x.a,x.a+m,p)*(x.b>=FIM?1:1-ss(x.b-m,x.b,p));if(o===x.o)return;x.o=o;x.e.style.opacity=o;x.e.style.visibility=o<.02?'hidden':'visible';x.e.style.setProperty('--d',((1-ss(x.a,x.a+m,p))*(x.a<=0?0:22)-(x.b>=FIM?0:ss(x.b-m,x.b,p)*22)).toFixed(1)+'px')});
  if(disco>.01){const r=tempos(hora),e=Q('#centro');Q('#num').textContent=hm(r.falta);const tx=['em descanso','outro trabalho','até a pausa','de pausa ainda'][r.k];if(Q('#rot').textContent!==tx)Q('#rot').textContent=tx;Q('#rel').textContent=hm(Math.floor(hora*60)/60).padStart(5,'0');Q('#dir').textContent=hm(r.t);e.dataset.k=r.k}
  if(p<8&&falando)cala();
}
/* robô: responde com a voz do próprio aparelho */
const RESP=[['Depois de 4 horas e 30 minutos dirigindo, pare 45 minutos.','Depois de quatro horas e meia dirigindo, pare quarenta e cinco minutos.'],['Até 9 horas. Duas vezes por semana, pode chegar a 10.','Até nove horas. Duas vezes por semana, pode chegar a dez.'],['Sinalize, ligue 112 e fotografe tudo. Eu guio você, passo a passo.','Sinalize, ligue um, um, dois e fotografe tudo. Eu guio você, passo a passo.']];
function cala(){falando=0;Robo.cala();try{speechSynthesis.cancel()}catch(e){}}
function fala(i){cala();falando=1;const [t,v]=RESP[i];Q('#dito').textContent=t;QA('[data-perg]').forEach((b,j)=>b.setAttribute('aria-pressed',j===i));let foi=false;const ja=()=>{if(!foi){foi=true;Robo.finge(v)}};
  try{const u=new SpeechSynthesisUtterance(v);u.lang='pt-BR';const z=speechSynthesis.getVoices().filter(x=>/^pt[-_]BR/i.test(x.lang))[0];if(z)u.voice=z;u.rate=1.04;u.pitch=.95;u.onstart=ja;u.onend=()=>Robo.cala();speechSynthesis.speak(u)}catch(e){}setTimeout(ja,450)}
QA('[data-perg]').forEach((b,i)=>b.addEventListener('click',()=>fala(i)));try{speechSynthesis.getVoices()}catch(e){}
/* internet desligada: o mapa continua */
Q('#rede').addEventListener('click',()=>{semNet=!semNet;const b=Q('#rede');b.setAttribute('aria-checked',!semNet);document.documentElement.classList.toggle('semnet',semNet);Q('#redet').textContent=semNet?'Internet desligada. O mapa continua andando.':'Baixe o país antes de sair e desligue a internet.';onda(0,zA,semNet?'#ffb84a':'#5fe3ff',3)});
/* buzina */
let ac;function bi(q,dur,vol,tom){const g=ac.createGain(),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=1700;g.connect(f);f.connect(ac.destination);g.gain.setValueAtTime(0,q);g.gain.linearRampToValueAtTime(vol,q+.04);g.gain.setValueAtTime(vol,q+dur-.07);g.gain.exponentialRampToValueAtTime(.0005,q+dur);[174.6,220,261.6].forEach((h,i)=>[0,3].forEach(d=>{const o=ac.createOscillator();o.type='sawtooth';o.frequency.setValueAtTime(h*tom*.97,q);o.frequency.linearRampToValueAtTime(h*tom,q+.06);o.detune.value=d*3+i;const k=ac.createGain();k.gain.value=.16;o.connect(k);k.connect(g);o.start(q);o.stop(q+dur+.02)}))}
function buzina(){try{ac=ac||new (window.AudioContext||window.webkitAudioContext)();ac.resume();const q=ac.currentTime+.02;bi(q,.24,.5,1);bi(q+.32,.5,.5,1);bi(q+1.05,.2,.26,1.19);bi(q+1.33,.42,.26,1.19)}catch(e){}
  if(navigator.vibrate)navigator.vibrate([60,60,120]);if(!ok)return;onda(0,zA,'#ffb84a',0);setTimeout(()=>{onda(amigo.position.x,amigo.position.z,'#3fe39a',1);Q('#resp').textContent='Ele buzinou de volta.'},1000)}
Q('[data-buzina]').addEventListener('click',buzina);
/* arrastar o dia */
{const e=Q('#arrasta');let x0=null,b0=0;e.addEventListener('pointerdown',v=>{x0=v.clientX;b0=arrA;e.setPointerCapture(v.pointerId)});e.addEventListener('pointermove',v=>{if(x0===null)return;arrA=b0+(v.clientX-x0)/Math.min(vw,900)*20;document.documentElement.classList.add('arrastou')});['pointerup','pointercancel'].forEach(n=>e.addEventListener(n,()=>x0=null));e.addEventListener('keydown',v=>{const d={ArrowLeft:-.5,ArrowRight:.5}[v.key];if(d){arrA+=d;v.preventDefault();document.documentElement.classList.add('arrastou')}})}

function tamanho(){const c=Q('#mundo');vw=c.clientWidth;vh=c.clientHeight;const R=vw/vh<.8;rend.setPixelRatio(Math.min(devicePixelRatio||1,[2,1.75,1.5][lento]));rend.setSize(vw,vh,false);cam.aspect=vw/vh;cam.fov=30;cam.updateProjectionMatrix();U.uPx.value.set(vw,vh);KQ=QD();if(R&&vw/vh>.52)KQ.forEach(k=>{if(k[0]>6.5&&k[0]<8.2){k[4]*=1.17;k[8]+=.045}});if(vw/vh<.52)KQ.forEach(k=>k[4]*=Math.min(1.25,.52/(vw/vh))*.98+.02)}
const PASSO=[[0,0],[48,1.75],[95,2.6],[125,3.3],[188,4.4],[218,5.05],[268,5.95],[300,6.75],[370,7.85],[402,8.9],[472,9.8],[502,10.75],[548,11.25],[590,12.4],[610,12.4]];
const inter=(K,x,a,b)=>{let i=0;while(i<K.length-2&&K[i+1][a]<x)i++;return mix(K[i][b],K[i+1][b],clamp((x-K[i][a])/((K[i+1][a]-K[i][a])||1),0,1))};V.rolar=x=>inter(PASSO,x,1,0)/610*(Q('#viagem').offsetHeight-innerHeight);
const rola=()=>{const e=Q('#viagem'),m=e.offsetHeight-innerHeight;alvo=inter(PASSO,clamp((scrollY-e.offsetTop)/m,0,1)*610,0,1);document.querySelector('nav').classList.toggle('so',alvo<.5||alvo>FIM-.5)};
let ant=0,soma=0,qs=0,parado=false;function laco(ms){requestAnimationFrame(laco);if(!ok||document.hidden||parado)return;soma+=ms-ant;if(ms<V.t0+2500){soma=0;qs=0}else if(++qs===60){if(soma/qs>42&&lento<2){lento++;tamanho()}soma=qs=0}const dt=Math.min(.1,(ms-ant)/1000||.016);ant=ms;if(scrollY>Q('#viagem').offsetHeight)return;atualiza(dt,ms/1000);rend.render(cena,cam)}
V.para=()=>parado=true;V.quadro=(x,n=40,t=20)=>{alvo=p=x;vel=0;for(let i=0;i<n;i++)atualiza(.033,t+i*.033);rend.render(cena,cam)};V.arr=x=>{arrA=arr=x};V.s=x=>{s=x;hd=rota.rumo(s)};
async function comeca(){
  try{rend=new T.WebGLRenderer({canvas:Q('#mundo'),antialias:true,powerPreference:'high-performance'})}catch(e){document.documentElement.classList.add('semgl');return}
  rend.outputColorSpace=T.LinearSRGBColorSpace;cena=new T.Scene();cam=new T.PerspectiveCamera(30,1,.5,160);tamanho();
  const L=new T.TextureLoader(),t=f=>L.loadAsync(IMG(f)).then(x=>{x.anisotropy=8;return x}),pn=Object.keys(NOME);
  const [buf,ps]=await Promise.all([DADOS(),Promise.all(pn.map(k=>t(`pino-${k}.webp`))),document.fonts.load('800 74px Sora').catch(()=>0)]);
  const tx={};pn.forEach((k,i)=>tx['p-'+k]=ps[i]);monta(buf,tx);hd=rota.rumo(s,24);rola();p=alvo;atualiza(.016,0);rend.render(cena,cam);ok=V.ok=true;V.t0=performance.now();document.documentElement.classList.add('pronto');requestAnimationFrame(laco)}
addEventListener('resize',()=>{if(rend){tamanho();rola()}});addEventListener('scroll',rola,{passive:true});addEventListener('pointermove',e=>{if(e.pointerType==='mouse')mx=e.clientX/innerWidth*2-1});
comeca().catch(e=>{console.error(e);document.documentElement.classList.add('semgl')});
