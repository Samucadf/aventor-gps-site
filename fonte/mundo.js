import * as T from 'three';
T.ColorManagement.enabled=false;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export {clamp,mix,ss};
/* ---- traçado da estrada: s = metros percorridos ---- */
export const S={ponte:330,tun0:560,tun1:760,amigo:905,parada:1130,fim:1420};
const cx=s=>30*Math.sin(s/150)*ss(60,200,s)*(1-ss(470,560,s))+ (s>560?46*(1-Math.cos((s-560)/210))*ss(760,900,s):0)*(1-.35*ss(1250,1700,s));
const cy=s=>5*ss(900,1080,s)*0+6*Math.sin(s/230)*0;
const FAIXA=1.9;
const desvL=s=>27*ss(232,318,s)*(1-ss(342,428,s)),desvH=s=>5.3*ss(266,326,s)*(1-ss(334,396,s));
export function P(s,lat,b=0,h=0,v=new T.Vector3()){
  const e=.5,xa=cx(s-e)+b*desvL(s-e),xb=cx(s+e)+b*desvL(s+e),dx=xb-xa,L=Math.hypot(dx,1);
  return v.set(cx(s)+b*desvL(s)+lat/L,cy(s)+b*desvH(s)+h,-s+lat*dx/L);
}
export function rumo(s,b=0){const a=P(s-4,0,b),c=P(s+4,0,b);return {yaw:Math.atan2(-(c.x-a.x),-(c.z-a.z)),pitch:Math.atan2(c.y-a.y,8)}}

const GL=`
uniform vec3 uH[2];uniform vec3 uHd[2];uniform float uHi[2];uniform vec3 uFog;uniform float uDen;uniform float uDia;uniform vec3 uCam;uniform vec3 uLp;uniform float uLi;uniform float uT;uniform vec3 uFre;
float farol(vec3 p){float r=0.;for(int i=0;i<2;i++){vec3 v=p-uH[i];float d=dot(v,uHd[i]);float l=length(v-d*uHd[i]);r+=uHi[i]*smoothstep(.5,5.,d)*exp(-max(d,0.)/34.)*smoothstep(.30*d+2.4,.05*d+.2,l);}return r;}
vec3 posto(vec3 p){float d=distance(p,uLp);return vec3(1.,.74,.42)*uLi*exp(-d*d/620.);}
vec3 freio(vec3 p){vec3 v=p-uFre;float d=dot(v,uHd[0]);float l=length(v-d*uHd[0]);return vec3(1.,.07,.05)*.55*smoothstep(1.,-1.5,d)*exp(min(d,0.)/7.)*exp(-l*l/9.);}
vec3 nevoa(vec3 c,vec3 p){float f=1.-exp(-pow(distance(p,uCam)*uDen,1.6));return mix(c,uFog,f);}
float hh(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hh(i),hh(i+vec2(1,0)),f.x),mix(hh(i+vec2(0,1)),hh(i+vec2(1,1)),f.x),f.y);}
`;
export const U={uH:{value:[new T.Vector3(),new T.Vector3()]},uHd:{value:[new T.Vector3(0,0,-1),new T.Vector3(0,0,1)]},uHi:{value:[1,0]},uFog:{value:new T.Color(.02,.04,.08)},uDen:{value:.0062},uDia:{value:0},uCam:{value:new T.Vector3()},uLp:{value:new T.Vector3()},uLi:{value:1},uT:{value:0},uFre:{value:new T.Vector3()},uB:{value:1},uTs:{value:0},uTun:{value:0},uRot:{value:1}};
const mat=(vs,fs,o={})=>new T.ShaderMaterial(Object.assign({uniforms:Object.assign({},U,o.u||{}),vertexShader:vs,fragmentShader:GL+fs},(delete o.u,o)));
/* material comum: cor, luar, faróis, posto, neblina */
const VS=`varying vec3 vP,vN;varying vec2 vU;varying vec3 vC;
#ifdef USE_INSTANCING_COLOR
#endif
void main(){vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
p=instanceMatrix*p;n=mat3(instanceMatrix)*n;
#endif
p=modelMatrix*p;vP=p.xyz;vN=normalize(mat3(modelMatrix)*n);vU=uv;gl_Position=projectionMatrix*viewMatrix*p;}`;
export const solido=(cor,o={})=>mat(VS,`uniform vec3 uCor;uniform float uEm,uFa,uGr;varying vec3 vP,vN;varying vec2 vU;void main(){vec3 k=uCor;if(uGr>.5){float q=ns(vP.xz*.09)*.6+ns(vP.xz*.55)*.4;float fi=ns(vP.xz*vec2(5.,5.));k*=.55+q*.95+.35*(fi-.5)*smoothstep(70.,8.,distance(vP,uCam));k=mix(k,k.grb*vec3(1.25,.8,.8),smoothstep(.55,.8,q)*.35);}vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;float lu=max(dot(n,normalize(vec3(-.5,.7,.35))),0.);float so=max(dot(n,normalize(vec3(.25,.25,-1.))),0.);
vec3 a=mix(vec3(.27,.38,.58)+vec3(.55,.75,1.08)*lu,vec3(.62,.50,.56)+vec3(1.7,1.02,.55)*so+vec3(.12,.16,.25)*max(n.y,0.),uDia);
vec3 c=k*(a+uFa*farol(vP)*vec3(3.2,2.9,2.4)+posto(vP)*1.3+freio(vP)*.8)+uCor*uEm;gl_FragColor=vec4(nevoa(c,vP),1.);}`,Object.assign({side:T.DoubleSide,u:{uCor:{value:new T.Color(...cor)},uEm:{value:o.em||0},uFa:{value:o.fa??1},uGr:{value:o.gr||0}}}));
const tela=(tx,o={})=>mat(VS,`uniform sampler2D uTx;uniform float uEm,uFa;varying vec3 vP,vN;varying vec2 vU;void main(){vec4 t=texture2D(uTx,vU);if(t.a<.35)discard;vec3 c=t.rgb*(mix(.80,1.05,uDia)*uEm+uFa*farol(vP)*1.6+posto(vP)*.6);gl_FragColor=vec4(nevoa(c,vP),1.);}`,{side:o.side??T.DoubleSide,u:{uTx:{value:tx},uEm:{value:o.em??1},uFa:{value:o.fa??1}}});

/* ---- fita: faixa que segue a estrada ---- */
function fita(s0,s1,ds,lats,b,hf=()=>0){
  const n=Math.ceil((s1-s0)/ds),m=lats.length,p=[],a=[],ix=[],v=new T.Vector3();
  for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;for(let j=0;j<m;j++){const l=typeof lats[j]==='function'?lats[j](s):lats[j];P(s,l,b,hf(s,l,j),v);p.push(v.x,v.y,v.z);a.push(l,s);if(i<n&&j<m-1){const k=i*m+j;ix.push(k,k+1,k+m,k+1,k+m+1,k+m)}}}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(a,2));g.setIndex(ix);g.computeVertexNormals();return g;
}
export function textoTx(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');f(x,w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
const brilho=(()=>{let t;return()=>t||(t=textoTx(128,128,(x)=>{const g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.18,'rgba(255,255,255,.55)');g.addColorStop(.5,'rgba(255,255,255,.12)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128)}))})();
export function luz(cor,tam,op=1){const s=new T.Sprite(new T.SpriteMaterial({map:brilho(),color:new T.Color(...cor),blending:T.AdditiveBlending,depthWrite:false,transparent:true,opacity:op}));s.scale.set(tam,tam,1);return s}

/* ---- caminhão ---- */
export function caminhao(txE,txD,tom){
  const g=new T.Group(),corpo=new T.Group(),L=16.5,A=4.4;g.add(corpo);
  const cx3=(w,h,d,x,y,z,m)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);e.position.set(x,y,z);corpo.add(e);return e};
  const esc=solido([.035,.09,.13],{fa:.0}),chapa=solido(tom?tom:[.07,.26,.36],{fa:0,em:.12}),neon=new T.MeshBasicMaterial({color:tom?0xffb45a:0x59e2ff,fog:false});
  // frente do caminhão = z 0; traseira = z 16,5
  const zB=4.08,zF=16.1; // baú
  cx3(2.5,2.86,zF-zB,0,2.93,(zB+zF)/2,chapa);
  cx3(1.0,.35,12.3,0,1.05,9.8,esc);cx3(2.44,.16,zF-zB,0,1.42,(zB+zF)/2,esc);
  for(const [m,x] of [[txE,-1.262],[txD,1.262]]){const e=new T.Mesh(new T.PlaneGeometry(L,A),tela(m,{side:T.FrontSide,fa:.35,em:tom?.8:1}));e.position.set(x,A/2,L/2);e.rotation.y=x<0?-Math.PI/2:Math.PI/2;corpo.add(e)}
  const fio=(w,h,d,x,y,z)=>cx3(w,h,d,x,y,z,neon),f=.035;
  for(const x of [-1.25,1.25]){fio(f,2.86,f,x,2.93,zF);fio(f,f,zF-zB,x,4.36,(zB+zF)/2)}
  fio(2.5,f,f,0,4.36,zF);fio(2.5,f,f,0,1.5,zF);
  // portas traseiras
  const pt=textoTx(512,600,(x,w,h)=>{const c=tom?['#6b3a12','#4a270b']:['#12506a','#0b3448'],gr=x.createLinearGradient(0,0,0,h);gr.addColorStop(0,c[0]);gr.addColorStop(1,c[1]);x.fillStyle=gr;x.fillRect(0,0,w,h);
    x.fillStyle='rgba(0,0,0,.35)';x.fillRect(w/2-2,0,4,h);x.fillStyle='rgba(190,235,250,.5)';for(const k of [.14,.38,.62,.86]){x.fillRect(w*k-3,18,6,h-36)}
    x.fillStyle='rgba(190,235,250,.35)';for(const y of [.12,.5,.88])for(const k of [0,.955]){x.fillRect(w*k,h*y,w*.045,10)}
    for(let i=0;i<16;i++){x.fillStyle=i%2?'#f4f4f4':'#e0262f';x.fillRect(i*w/16,h-26,w/16,16)}});
  const porta=new T.Mesh(new T.PlaneGeometry(2.46,2.84),tela(pt,{fa:0,em:.95}));porta.position.set(0,2.93,zF+.02);corpo.add(porta);g.userData.porta=porta;
  // cabine
  const perfil=[[.02,.42],[0,1.35],[.18,2.05],[.72,3.3],[1.05,3.72],[3.1,4.32],[3.4,4.26],[3.4,.95],[.4,.42]],sh=new T.Shape(perfil.map(([z,y])=>new T.Vector2(z,y)));
  const cg=new T.ExtrudeGeometry(sh,{depth:2.4,bevelEnabled:false});cg.rotateY(-Math.PI/2);cg.translate(1.2,0,0);corpo.add(new T.Mesh(cg,chapa));
  const fr=[[-.03,.36],[-.05,1.35],[.13,2.05],[.67,3.32],[1.02,3.76],[1.9,4.04]];let ac=[0];for(let i=1;i<fr.length;i++)ac.push(ac[i-1]+Math.hypot(fr[i][0]-fr[i-1][0],fr[i][1]-fr[i-1][1]));
  const tot=ac[ac.length-1],pp=[],uu=[],ii=[];fr.forEach(([z,y],i)=>{pp.push(-1.24,y,z,1.24,y,z);uu.push(1,ac[i]/tot,0,ac[i]/tot);if(i)ii.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1)});
  const fg=new T.BufferGeometry();fg.setAttribute('position',new T.Float32BufferAttribute(pp,3));fg.setAttribute('uv',new T.Float32BufferAttribute(uu,2));fg.setIndex(ii);fg.computeVertexNormals();
  const ft=textoTx(512,1000,(x,w,h)=>{const Y=k=>h-k/tot*h;x.fillStyle=tom?'#7a4315':'#125069';x.fillRect(0,0,w,h);
    x.fillStyle='#061019';x.fillRect(0,Y(ac[3]-.02),w,Y(ac[2]+.05)-Y(ac[3]-.02));const g2=x.createLinearGradient(0,Y(ac[3]),0,Y(ac[2]));g2.addColorStop(0,'rgba(120,190,220,.32)');g2.addColorStop(1,'rgba(120,190,220,.03)');x.fillStyle=g2;x.fillRect(16,Y(ac[3]-.05),w-32,Y(ac[2]+.1)-Y(ac[3]-.05));
    x.fillStyle='#0a1a24';x.fillRect(90,Y(1.62),w-180,Y(.55)-Y(1.62));x.fillStyle=tom?'#ffb45a':'#59e2ff';for(let i=0;i<6;i++)x.fillRect(100,Y(1.55-i*.17),w-200,5);x.fillRect(0,Y(ac[3]+.04),w,6);x.fillRect(0,Y(.03),w,6);
    x.fillStyle='#fff';x.font='800 58px Sora,Arial';x.textAlign='center';x.fillText('AVENTOR',w/2,Y(ac[3]+.17));
    for(const k of [40,w-40]){x.fillStyle='#fff';x.beginPath();x.ellipse(k,Y(.72),34,24,0,0,7);x.fill()}});
  corpo.add(new T.Mesh(fg,tela(ft,{fa:0,em:1.1})));
  // rodas
  const rg=new T.CylinderGeometry(.54,.54,.36,20);rg.rotateZ(Math.PI/2);const pneu=solido([.03,.035,.04],{fa:.1}),rodas=[];
  for(const z of [2.33,6.1,11.95,13.4,14.85])for(const x of [-1.02,1.02]){const r=new T.Mesh(rg,pneu);r.position.set(x,.54,z);corpo.add(r);rodas.push(r)}
  // luzes
  const verm=new T.MeshBasicMaterial({color:0xff2a22}),amb=new T.MeshBasicMaterial({color:0xffb03a});
  for(const x of [-.98,.98]){cx3(.42,.16,.06,x,1.2,zF+.04,verm);const l=luz([1,.12,.08],2.3,.95);l.position.set(x,1.2,zF+.2);g.add(l)}
  cx3(2.4,.1,.08,0,.72,zF+.02,esc);
  for(const x of [-1.1,-.4,.4,1.1]){cx3(.12,.05,.05,x,4.28,zF+.03,verm)}
  for(let z=5;z<16;z+=2.1)for(const x of [-1.27,1.27])cx3(.04,.07,.14,x,1.36,z,amb);
  const fa=[];for(const x of [-.98,.98]){const l=luz([1,.95,.82],3.4,1);l.position.set(x,1.05,-.25);g.add(l);fa.push(l);const l2=luz([.6,.85,1],10,.25);l2.position.set(x,1.05,-.3);g.add(l2);fa.push(l2)}
  // feixe no ar
  const bg=new T.PlaneGeometry(1,1);const feixe=new T.Mesh(bg,mat(`varying vec2 vU;void main(){vU=uv;vec3 p=vec3((uv.x-.5)*mix(1.6,11.,uv.y),1.05+uv.y*.4,-uv.y*30.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,`varying vec2 vU;uniform float uO;void main(){float a=smoothstep(.5,.05,abs(vU.x-.5))*pow(1.-vU.y,2.)*.20*uO;gl_FragColor=vec4(vec3(1.,.95,.82)*a,a);}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,u:{uO:{value:1}}}));feixe.frustumCulled=false;g.add(feixe);
  Object.assign(g.userData,{corpo,rodas,fa,feixe});return g;
}

/* ---- mundo ---- */
export function mundo(cena,tx){
  const M={};
  // céu
  const ceu=new T.Mesh(new T.SphereGeometry(900,48,24),mat(`varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,`varying vec3 vD;
  float serra(float a,float f,float s){return ns(vec2(a*f,s))*.6+ns(vec2(a*f*2.7,s+9.))*.28+ns(vec2(a*f*7.,s+20.))*.12;}
  void main(){vec3 d=normalize(vD);float a=atan(d.x,-d.z),h=d.y;
  vec3 nz=vec3(.012,.030,.082),nb=vec3(.07,.19,.33);vec3 no=mix(nb,nz,smoothstep(-.02,.42,h));no+=vec3(.05,.18,.26)*exp(-abs(h-.02)*9.)*.55;
  vec2 g=vec2(a*70.,h*95.);vec2 i=floor(g);float r=hh(i);vec2 c=fract(g)-.5-(vec2(hh(i+3.),hh(i+7.))-.5)*.7;float e=step(.965,r)*smoothstep(.10,.0,length(c))*(.6+.4*sin(uT*2.+r*90.));no+=e*smoothstep(.04,.2,h)*vec3(.85,.95,1.);
  no+=vec3(.16,.30,.42)*pow(ns(vec2(a*2.2+h*3.,h*5.-a*.6))*ns(vec2(a*6.,h*11.)),2.)*smoothstep(.05,.35,h)*.7;
  float sd=distance(vec2(a*.95,h),vec2(.02,.035));
  vec3 di=mix(vec3(1.,.60,.34),vec3(.98,.46,.44),smoothstep(.0,.16,h));di=mix(di,vec3(.44,.34,.58),smoothstep(.10,.34,h));di=mix(di,vec3(.13,.22,.44),smoothstep(.28,.8,h));di+=vec3(1.,.72,.38)*exp(-sd*5.)*.75+vec3(1.,.95,.8)*smoothstep(.052,.044,sd);
  float nu=ns(vec2(a*3.+h*2.,h*26.))*ns(vec2(a*7.,h*40.+3.));di+=vec3(1.,.55,.38)*nu*smoothstep(.05,.2,h)*smoothstep(.55,.2,h)*.5;
  vec3 col=mix(no,di,uDia);
  for(int k=0;k<3;k++){float fk=float(k);float t=.125-.038*fk;float m=serra(a+3.,2.6+fk*1.7,fk*13.)*t+.012-.006*fk;float q=smoothstep(m+.002,m-.002,h);
    vec3 cn=mix(vec3(.050,.125,.215),vec3(.016,.045,.085),fk/2.),cd=mix(vec3(.70,.38,.42),vec3(.20,.14,.26),fk/2.);col=mix(col,mix(cn,cd,uDia),q);}
  {vec2 q=vec2(a*260.,h*330.);float r2=hh(floor(q));float z=step(.80,r2)*step(.52,ns(vec2(a*5.,4.)))*smoothstep(.030,.012,h)*smoothstep(.002,.008,h)*smoothstep(.42,.1,length(fract(q)-.5));col+=z*vec3(1.,.72,.38)*(1.-uDia)*.9;}
  col=mix(col,uFog,smoothstep(.010,-.03,h));gl_FragColor=vec4(col,1.);}`,{side:T.BackSide,depthWrite:false,depthTest:true}));ceu.renderOrder=-10;ceu.frustumCulled=false;cena.add(ceu);
  // asfalto
  const asf=(b)=>mat(`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,`varying vec2 vU;varying vec3 vP;uniform float uB,uTun,uTs;
  float lin(float x,float c,float w){float a=fwidth(x)*1.1+.0005;return smoothstep(w+a,w-a*.3,abs(x-c))*min(1.,w*2.2/(a+w));}
  void main(){float l=vU.x,s=vU.y;float g=.75+.25*ns(vP.xz*3.)+.16*(hh(floor(vP.xz*34.))-.5)*smoothstep(60.,10.,distance(vP,uCam));vec3 c=vec3(.075,.085,.10)*g;c*=1.-.22*smoothstep(.9,.2,abs(abs(l)-1.9+.0));
  float bo=lin(abs(l),3.75,.075);float dc=${b?'lin(l,0.,.06)*0.':'max(lin(l,-.13,.055),lin(l,.13,.055)*step(.4,fract(s/11.)))'};
  vec3 pin=vec3(.92)*bo+vec3(1.,.72,.12)*dc;
  float f=farol(vP);vec3 am=mix(vec3(.85,1.15,1.6),vec3(4.4,3.1,2.6),uDia);
  float tach=smoothstep(.16,.06,length(vec2(abs(l)-3.95,mod(s,12.)-6.)*vec2(1.,.6)));
  vec3 o=(c+pin*.34)*am+(c*5.2+pin*1.3)*f*vec3(1.08,.99,.82)+(c*4.+pin*.5)*posto(vP)+(vec3(.5)+pin*.3)*freio(vP)*.75;o+=tach*vec3(1.,.75,.2)*(f*1.6+.04);
  o+=vec3(1.,.7,.42)*uTun*step(${S.tun0}.,s)*step(s,${S.tun1}.)*(.10+pin.r*.25)*(.6+.4*cos(s*6.2831/14.));
  gl_FragColor=vec4(nevoa(o,vP),1.);}`,{extensions:{}});
  cena.add(new T.Mesh(fita(-60,1900,3,[-5.4,-2.7,0,2.7,5.4],0,(s,l)=>.03),asf(0)));
  cena.add(new T.Mesh(fita(232,428,2,[-4.6,0,4.6],1,()=>.05),asf(1)));
  // taludes da alça
  cena.add(new T.Mesh(fita(234,426,3,[s=>-4.6-desvH(s)*1.1,-4.6,4.6,s=>4.6+desvH(s)*1.3],1,(s,l,j)=>j===0||j===3?-desvH(s)-.02:-.02),solido([.10,.14,.11])));
  // terreno
  const mor=(s,l)=>{const a=Math.abs(l),n=Math.sin(s*.021+l*.03)*.5+Math.sin(s*.047-l*.05+2)*.3+Math.sin(l*.09+s*.013)*.3;const t0=ss(520,570,s)*(1-ss(752,800,s));return ss(l>0&&s>225&&s<435?52:9,90,a)*(7+7*n)+t0*0};
  const la=[-240,-170,-120,-85,-60,-42,-30,-20,-13,-8,-5.4,5.4,8,13,20,30,42,60,85,120,170,240];
  cena.add(new T.Mesh(fita(-60,1900,7,la,0,(s,l)=>-.04-(Math.abs(l)>5.4?.12:0)+mor(s,l)),solido([.095,.17,.135],{gr:1})));
  // ponte
  const bt=solido([.42,.45,.50],{em:.05}),Pp=(w,h,d,l,y,s,m)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);P(s,l,0,y,e.position);e.rotation.y=rumo(s).yaw;cena.add(e);return e};
  const sp=S.ponte;
  Pp(96,1.15,9,14,4.68,sp,bt);for(const k of [-4.4,4.4]){Pp(96,.8,.18,14,5.65,sp+k,solido([.42,.44,.47]))}
  for(const l of [-9.4,9.4])Pp(4.6,4.15,9,l,2.05,sp,bt);
  const emb=(l0,l1)=>{const w=Math.abs(l1-l0),e=new T.Mesh(new T.CylinderGeometry(6,13,5.1,4,1),solido([.09,.13,.10]));P(sp,(l0+l1)/2,0,2.5,e.position);e.rotation.y=Math.PI/4+rumo(sp).yaw;e.scale.x=1;const g=new T.Group();cena.add(e);return e};
  Pp(62,5.2,8.6,43,2.5,sp,solido([.09,.13,.10]));Pp(26,5.2,8.6,-24.5,2.5,sp,solido([.09,.13,.10]));
  for(const l of [-30,-12,12,46,62]){Pp(.16,7,.16,l,8.6,sp+4.2,bt);const e=luz([1,.78,.48],7,.85);P(sp+3.4,l,0,12,e.position);cena.add(e);const e2=luz([1,.7,.4],20,.16);P(sp+2,l,0,6.5,e2.position);cena.add(e2)}
  // zebrado da viga
  const zb=textoTx(1024,96,(x,w,h)=>{x.fillStyle='#f2c21b';x.fillRect(0,0,w,h);x.fillStyle='#111';for(let i=-2;i<24;i++){x.beginPath();x.moveTo(i*48,h);x.lineTo(i*48+24,h);x.lineTo(i*48+24+h*.7,0);x.lineTo(i*48+h*.7,0);x.fill()}});
  const placa=(tx,w,h,l,y,s,em=1.25)=>{const e=new T.Mesh(new T.PlaneGeometry(w,h),tela(tx,{em,fa:.7}));P(s,l,0,y,e.position);e.rotation.y=rumo(s).yaw;cena.add(e);return e};
  placa(zb,14,.62,0,4.42,sp-4.56,.95);
  const alt=textoTx(256,256,(x)=>{x.fillStyle='#e0262f';x.beginPath();x.arc(128,128,124,0,7);x.fill();x.fillStyle='#fff';x.beginPath();x.arc(128,128,100,0,7);x.fill();x.fillStyle='#111';x.font='800 66px Inter,Arial';x.textAlign='center';x.fillText('4,10',122,150);x.font='700 34px Inter,Arial';x.fillText('m',206,150);x.beginPath();x.moveTo(104,40);x.lineTo(152,40);x.lineTo(128,70);x.fill();x.beginPath();x.moveTo(104,216);x.lineTo(152,216);x.lineTo(128,186);x.fill()});
  M.placaAlt=placa(alt,2.3,2.3,0,6.0,sp-4.8,1.25);
  // feixe vermelho na altura da ponte
  M.laser=new T.Mesh(new T.PlaneGeometry(9.6,.10),new T.MeshBasicMaterial({color:0xff3b3b,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));P(sp-5.2,0,0,4.08,M.laser.position);M.laser.rotation.y=rumo(sp).yaw;cena.add(M.laser);
  // túnel
  const t0=S.tun0,t1=S.tun1,arc=[];for(let i=0;i<=18;i++)arc.push(i/18*Math.PI);
  const tg=(()=>{const p=[],u=[],ix=[],v=new T.Vector3(),m=arc.length,n=100;for(let i=0;i<=n;i++){const s=t0+(t1-t0)*i/n;arc.forEach((a,j)=>{P(s,-Math.cos(a)*7,0,Math.pow(Math.sin(a),.72)*7.2,v);p.push(v.x,v.y,v.z);u.push(a/Math.PI,s);if(i<n&&j<m-1){const k=i*m+j;ix.push(k,k+1,k+m,k+1,k+m+1,k+m)}})}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g})();
  cena.add(new T.Mesh(tg,mat(`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 p=modelMatrix*vec4(position,1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,`varying vec2 vU;varying vec3 vP;uniform float uTun,uTs;void main(){float a=vU.x,s=vU.y;vec3 c=vec3(.12,.13,.15)*(.8+.3*ns(vec2(a*30.,s*.7)));c*=.75+.25*smoothstep(.0,.05,abs(fract(s/6.)-.5)*2.);
   float la=smoothstep(.022,.012,abs(abs(a-.5)-.17))*smoothstep(.30,.27,abs(fract(s/14.)-.5));float hal=exp(-pow((abs(a-.5)-.17)*9.,2.))*(.35+.65*smoothstep(.5,.1,abs(fract(s/14.)-.5)));
   vec3 o=c*.10+uTun*(vec3(1.,.78,.5)*la*1.5+c*vec3(2.6,1.8,1.05)*hal);
   float bx=1.-smoothstep(.0,.42,min(a,1.-a));o+=c*vec3(.25,2.6,3.2)*(.24+.8*bx)*(1.-.75*uTun)*(.6+.25*sin((s-uT*26.)*.16))*smoothstep(-40.,20.,s-uTs+40.)*exp(-max(s-uTs-20.,0.)/70.);
   o+=c*farol(vP)*vec3(3.,2.8,2.3)*.8+c*freio(vP)*3.;gl_FragColor=vec4(o,1.);}`,{side:T.DoubleSide})));
  // montanha e boca do túnel
  {const boca=(s,inv)=>{const sh=new T.Shape();sh.moveTo(-120,-2);sh.lineTo(-120,14);sh.lineTo(-60,30);sh.lineTo(-22,21);sh.lineTo(-11,12.5);sh.lineTo(11,12.5);sh.lineTo(24,24);sh.lineTo(70,36);sh.lineTo(120,15);sh.lineTo(120,-2);sh.lineTo(-120,-2);const f=new T.Path();for(let i=0;i<=18;i++){const a=i/18*Math.PI,x=-Math.cos(a)*7,y=Math.pow(Math.sin(a),.72)*7.2;i?f.lineTo(x,y):f.moveTo(x,y)}f.lineTo(-7,-.5);sh.holes.push(f);
     const e=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:false}),solido([.10,.13,.13]));P(s,0,0,0,e.position);e.rotation.y=rumo(s).yaw;cena.add(e);
     const ab=new T.Shape();ab.absarc(0,0,1,0,Math.PI);const an=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI;an.push(a)}
     const p=[],ix=[];an.forEach((a,i)=>{for(const k of [1,1.13])p.push(-Math.cos(a)*7*k,Math.pow(Math.sin(a),.72)*7.2*k,0);if(i<24)ix.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2)});const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(p.length/3*2),2));g.setIndex(ix);g.computeVertexNormals();const m=new T.Mesh(g,solido([.55,.57,.6]));P(s+(inv?.3:-.2),0,0,0,m.position);m.rotation.y=rumo(s).yaw;cena.add(m)};
   boca(t0,0);boca(t1,1)}
  // balizadores, defensas, árvores
  const inst=(g,m,n,f)=>{const e=new T.InstancedMesh(g,m,n),d=new T.Object3D();for(let i=0;i<n;i++){d.scale.set(1,1,1);d.rotation.set(0,0,0);f(d,i);d.updateMatrix();e.setMatrixAt(i,d.matrix)}e.frustumCulled=false;cena.add(e);return e};
  const nb=150;inst(new T.BoxGeometry(.12,1,.08),solido([.75,.78,.8]),nb,(d,i)=>{const s=(i>>1)*24-20,l=i%2?6.3:-6.3;P(s,l,0,.45,d.position);if((s>t0-6&&s<t1+6)||(s>226&&s<434&&l>0)||(Math.abs(s-sp)<14)||(l>0&&s>1070&&s<1190))d.scale.setScalar(0)});
  inst(new T.BoxGeometry(.14,.18,.10),new T.MeshBasicMaterial({color:0xffc23a}),nb,(d,i)=>{const s=(i>>1)*24-20,l=i%2?6.3:-6.3;P(s,l,0,.86,d.position);if((s>t0-6&&s<t1+6)||(s>226&&s<434&&l>0)||(Math.abs(s-sp)<14)||(l>0&&s>1070&&s<1190))d.scale.setScalar(0)});
  let sd=7;const rn=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const pin=new T.CylinderGeometry(.18,.3,1,5);pin.translate(0,.5,0);const copa=new T.IcosahedronGeometry(1,1);
  const arv=[];while(arv.length<420){const s=rn()*1850-20,k=rn()<.5?-1:1,l=k*((s>880&&s<1130?24:14)+Math.pow(rn(),1.7)*110);if((s>t0-20&&s<t1+20)||(k<0&&s>120&&s<335&&l>-48)||(k>0&&s>215&&s<445&&l<62)||(Math.abs(s-sp)<18&&Math.abs(l)<70)||(k>0&&s>1050&&s<1210&&l<75))continue;arv.push([s,l,4+rn()*6,rn()])}
  const vt=solido([.055,.11,.085]),tr=solido([.07,.065,.06]);
  inst(pin,tr,arv.length,(d,i)=>{const [s,l,h]=arv[i];P(s,l,0,mor(s,l)-.4,d.position);d.scale.set(1,h*.8,1)});
  for(const q of [0,1])inst(copa,vt,arv.length,(d,i)=>{const [s,l,h,r]=arv[i];P(s,l+(q?r-.5:0)*2,0,mor(s,l)+h*(q?.95:.72),d.position);const w=h*(q?.27:.36);d.scale.set(w*(1+r*.25),w*(q?.8:.72),w);d.rotation.y=r*6});
  // linha de luz (rota)
  const rota=(larg,h,b0)=>{const p=[],q=[],u=[],ix=[],a=new T.Vector3(),n=800,s0=-40,s1=1900;for(let i=0;i<=n;i++){const s=s0+(s1-s0)*i/n;for(const k of [-1,1]){P(s,FAIXA+k*larg/2,0,h,a);p.push(a.x,a.y,a.z);P(s,FAIXA+k*larg/2,1,h+.03,a);q.push(a.x,a.y,a.z);u.push(k,s)}if(i<n){const k=2*i;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('aB',new T.Float32BufferAttribute(q,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);return g};
  const vr=`attribute vec3 aB;uniform float uB;varying vec2 vU;varying vec3 vP;void main(){vU=uv;vec4 p=vec4(mix(position,aB,uB),1.);vP=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`;
  const linha=(g,fs)=>{const m=new T.Mesh(g,mat(vr,fs,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.frustumCulled=false;m.renderOrder=3;cena.add(m);return m};
  linha(rota(1.25,.07),`varying vec2 vU;varying vec3 vP;uniform float uTs,uRot;void main(){float d=vU.y-uTs;float e=smoothstep(1.,.62,abs(vU.x));float pu=pow(.5+.5*sin((vU.y-uT*30.)*.115),10.);float at=smoothstep(-14.,2.,d);float lo=exp(-distance(vP,uCam)/420.);vec3 c=mix(vec3(.16,.78,.95),vec3(.72,.98,1.),pu*.9+.25*(1.-abs(vU.x)));gl_FragColor=vec4(c*e*(.72+.5*pu)*at*lo*uRot,1.);}`);
  linha(rota(7.5,.06),`varying vec2 vU;varying vec3 vP;uniform float uTs,uRot;void main(){float d=vU.y-uTs;float e=pow(max(0.,1.-abs(vU.x)),2.4);float pu=pow(.5+.5*sin((vU.y-uT*30.)*.115),8.);float at=smoothstep(-10.,6.,d);float lo=exp(-distance(vP,uCam)/300.);gl_FragColor=vec4(vec3(.05,.55,.75)*e*(.42+.45*pu)*at*lo*uRot*(1.-.45*uDia),1.);}`);
  // trecho proibido (vermelho) por baixo da ponte
  {const g=fita(262,sp+6,3,[FAIXA-.62,FAIXA+.62],0,()=>.08);M.proib=new T.Mesh(g,mat(`varying vec2 vU;varying vec3 vP;void main(){vU=uv;vP=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`varying vec2 vU;varying vec3 vP;uniform float uB;void main(){float t=step(.45,fract((vU.y)/5.));gl_FragColor=vec4(vec3(1.,.16,.14)*t*.95*uB*smoothstep(262.,285.,vU.y),1.);}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));M.proib.renderOrder=2;cena.add(M.proib)}
  // avisos marcados por motoristas: colunas de luz com os ícones do app
  M.avisos=[];const av=(s,l,ic,cor)=>{const g=new T.Group();P(s,l,0,0,g.position);const c=new T.Mesh(new T.PlaneGeometry(1.5,24),mat(`varying vec2 vU;void main(){vU=uv;vec4 p=modelViewMatrix*vec4(0.,position.y,0.,1.);p.x+=position.x;gl_Position=projectionMatrix*p;}`,`varying vec2 vU;uniform vec3 uK;void main(){float e=pow(1.-abs(vU.x-.5)*2.,2.);gl_FragColor=vec4(uK*e*pow(1.-vU.y,1.6)*.75,1.);}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,u:{uK:{value:new T.Color(...cor)}}}));c.position.y=12;g.add(c);
    const i=new T.Sprite(new T.SpriteMaterial({map:tx[ic],transparent:true,depthWrite:false}));i.scale.set(3.6,3.6,1);i.position.y=5.6;g.add(i);cena.add(g);M.avisos.push(i)};
  av(820,6.8,'obra',[1,.55,.12]);av(1010,-6.8,'radar',[.2,.6,1]);
  // parada
  {const s=S.parada,L=(w,h,d,l,y,ds,m)=>{const e=new T.Mesh(new T.BoxGeometry(w,h,d),m);P(s+ds,l,0,y,e.position);e.rotation.y=rumo(s).yaw;cena.add(e);return e};
   cena.add(new T.Mesh(fita(s-52,s+52,4,[5.2,18,48],0,()=>.02),solido([.12,.13,.15])));
   const lz=new T.MeshBasicMaterial({color:0xffe2b0}),br=solido([.75,.72,.66],{em:.1});
   L(22,.5,16,24,6.2,-22,br);L(21.4,.12,15.4,24,5.92,-22,lz);for(const a of [16,32])for(const b of [-27,-17])L(.45,6,.45,a,3,b,br);
   for(const b of [-26,-18]){L(1.1,1.9,.7,21,.95,b,solido([.2,.55,.7],{em:.3}));L(1.1,1.9,.7,28,.95,b,solido([.2,.55,.7],{em:.3}))}
   L(26,5,12,39,2.5,14,solido([.42,.38,.35]));const vit=textoTx(1024,200,(x,w,h)=>{x.fillStyle='#2a2320';x.fillRect(0,0,w,h);for(let i=0;i<9;i++){const g=x.createLinearGradient(0,30,0,h);g.addColorStop(0,'#ffe9bf');g.addColorStop(1,'#f0a850');x.fillStyle=g;x.fillRect(24+i*111,54,92,h-64)}x.fillStyle='#fff3d8';x.font='800 40px Sora,Arial';x.fillText('BANHO   ·   RESTAURANTE   ·   DESCANSO',60,40)});
   const v=new T.Mesh(new T.PlaneGeometry(12,4.6),tela(vit,{em:1.25,fa:0}));P(s+14,25.9,0,2.4,v.position);v.rotation.y=rumo(s).yaw-Math.PI/2;cena.add(v);const v2=new T.Mesh(new T.PlaneGeometry(26,4.6),tela(vit,{em:1.25,fa:0}));P(s+7.9,39,0,2.4,v2.position);v2.rotation.y=rumo(s).yaw;cena.add(v2);
   const tt=textoTx(256,768,(x,w,h)=>{x.fillStyle='#1257d6';x.beginPath();x.roundRect(0,0,w,h,28);x.fill();x.fillStyle='#fff';x.font='800 230px Sora,Arial';x.textAlign='center';x.fillText('P',w/2,230);x.font='800 62px Sora,Arial';x.fillText('24 h',w/2,330);['duche','restaurante','dormir'].forEach((k,i)=>tx[k]&&x.drawImage(tx[k].image,68,370+i*128,120,120))});
   L(.4,5,.4,8.3,2.5,-40,br);const to=new T.Mesh(new T.PlaneGeometry(3.4,10.2),tela(tt,{em:1.2,fa:.2}));P(s-40,8.3,0,9.4,to.position);to.rotation.y=rumo(s).yaw;cena.add(to);
   P(s-10,24,0,5,U.uLp.value);
   M.lum=[];for(const [l,b,k] of [[24,-22,20],[30,14,16],[14,40,10]]){const e=luz([1,.72,.4],k,.35);P(s+b,l,0,5.5,e.position);cena.add(e);M.lum.push(e)}
   for(const [l,b] of [[13,34],[17.4,34]]){L(.3,8,.3,l-2,4,b,br)}
   M.vagas=[[13.5,36],[18.2,36],[22.9,36]].map(([l,b])=>({s:s+b,l}));}
  // cidade ao amanhecer
  {const n=90,cid=solido([.16,.15,.24]);const e=inst(new T.BoxGeometry(1,1,1),cid,n,(d,i)=>{const l=(rn()-.5)*330,h=14+rn()*rn()*75*Math.exp(-Math.pow(l/110,2)*.8);P(1830+rn()*50,l,0,h/2-2,d.position);d.scale.set(8+rn()*10,h,8)});M.cidade=e}
  // partículas no ar
  {const n=260,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[3*i]=(rn()-.5)*40;p[3*i+1]=rn()*9;p[3*i+2]=-rn()*60}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));
   M.po=new T.Points(g,mat(`uniform float uT;varying float vA;varying vec3 vP;void main(){vec3 p=position;p.x+=sin(uT*.4+p.z)*.8;p.y+=sin(uT*.3+p.x)*.4;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;gl_PointSize=clamp(46./-v.z,1.,5.);vA=1.;}`,`varying vec3 vP;void main(){float r=length(gl_PointCoord-.5);float a=smoothstep(.5,.0,r)*(.05+farol(vP)*.8);gl_FragColor=vec4(vec3(.9,.95,1.)*a,1.);}`,{transparent:true,depthWrite:false,blending:T.AdditiveBlending}));M.po.frustumCulled=false;cena.add(M.po)}
  M.ceu=ceu;return M;
}
export {T,FAIXA};
