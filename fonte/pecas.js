import * as T from 'three';import D from './dados.json';
T.ColorManagement.enabled=false;
export const N=7500,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*x*(x*(x*6-15)+10)};
let sem=11;const rn=()=>(sem=(sem*16807)%2147483647)/2147483647;
export const ALT=1.75/140; // altura dos prédios, um pouco exagerada
/* dia de trabalho de exemplo: [hora final, atividade] 0 descanso, 1 outro trabalho, 2 direção, 3 pausa */
export const DIA=[[6,0],[6.25,1],[10.75,2],[11.5,3],[16,2],[16.25,1],[24,0]]; // UE 561/2006: 4h30 direção, pausa 45 min, 4h30, total 9h/dia
export const ativ=h=>DIA.find(d=>h<d[0])||DIA[6];
const CA=[[.26,.36,.62],[1,.66,.16],[.25,.88,.98],[.60,.46,1]];
export const FONE={w:4.2,h:4.2*1661/768,c:54,l:117};
/* cada estado tem 4 linhas na textura: posição, tamanho, giro, cor (cor.w = dado extra) */
export function pecas(telas){
  const E=5,tx=new Float32Array(N*E*4*4),q=new T.Quaternion(),e=new T.Euler(),v=new T.Vector3(),z=new T.Vector3(0,0,1);
  const poe=(s,i,p,t,g,c)=>{[[p[0],p[1],p[2],0],[t[0],t[1],t[2],0],[g.x,g.y,g.z,g.w],c].forEach((l,k)=>tx.set(l,((s*4+k)*N+i)*4))};
  const ord=[...Array(N).keys()];for(let i=N-1;i>0;i--){const j=rn()*(i+1)|0;[ord[i],ord[j]]=[ord[j],ord[i]]}
  // 0 cidade
  for(let i=0;i<N;i++){const [x,y,a,b,h,r]=D.p.slice(i*6,i*6+6),H=Math.max(.05,h*ALT),k=clamp(h/90,0,1);poe(0,i,[x,H/2,y],[a,H,b],q.setFromEuler(e.set(0,-r,0)),[mix(.10,.16,k),mix(.30,.52,k),mix(.52,.78,k),h])}
  // 1 disco de 24 horas
  const F=10,A=N/F;for(let k=0;k<N;k++){const i=ord[k],a=k/F|0,f=k%F,h=(a+.5)/A*24,at=ativ(h)[1],an=h/24*Math.PI*2,r=2.75+f*.27+(f>6?.10:0);let H;const on=Math.sin(h*9.7)*.5+Math.sin(h*23.1)*.3+Math.sin(h*51.)*.2;
    if(f<=6)H=[.10,.34,.62,.22][at]*(1-.05*f);else H=at===2?.45+.42*(.6+.4*on)*(1-(f-7)*.18):.05;
    const larg=2*Math.PI*r/A*.80;poe(1,i,[Math.sin(an)*r,H/2,Math.cos(an)*r],[larg,H,.215],q.setFromEuler(e.set(0,an,0)),[...CA[at],h])}
  // 2 globo
  const G=D.g.length/3,Rg=4.1;for(let k=0;k<N;k++){const i=ord[k],m=k%G,lo=D.g[m*3]*Math.PI/180,la=D.g[m*3+1]*Math.PI/180,br=(D.g[m*3]>-12&&D.g[m*3]<33&&D.g[m*3+1]>35&&D.g[m*3+1]<72)?1:0;v.set(Math.cos(la)*Math.sin(lo),Math.sin(la),Math.cos(la)*Math.cos(lo));const H=br?.30:.10;q.setFromUnitVectors(z,v);const o=k<G?1:0;poe(2,i,v.clone().multiplyScalar(Rg+H/2).toArray(),[.115*o,.115*o,H*o],q,br?[.35,.95,1,1]:[.16,.42,.80,0])}
  // 3 anel de órbita
  for(let k=0;k<N;k++){const i=ord[k],an=rn()*6.2832,u=(rn()+rn()+rn())/1.5-1,r=5+u*.62,t=.05+rn()*.10;poe(3,i,[Math.sin(an)*r,(rn()-.5)*.22*(1-Math.abs(u)),Math.cos(an)*r],[t*(1+rn()*2.4),t*.55,t],q.setFromEuler(e.set(rn()*.3,an,rn()*.3)),[mix(.2,.45,rn()),mix(.6,.9,rn()),1,rn()])}
  // 4 tela do celular
  const {w,h,c,l}=FONE;for(let k=0;k<N;k++){const i=k<c*l?ord[k]:ord[k],a=k%c,b=k/c|0;if(b<l)poe(4,i,[(a+.5)/c*w-w/2,(b+.5)/l*h-h/2,0],[w/c*1.002,h/l*1.002,.06],q.identity(),[a/c,b/l,0,1]);else poe(4,i,[0,0,-.3],[0,0,0],q.identity(),[0,0,0,0])}
  const t=new T.DataTexture(tx,N,E*4,T.RGBAFormat,T.FloatType);t.needsUpdate=true;
  const g=new T.InstancedBufferGeometry(),cx=new T.BoxGeometry(1,1,1);g.index=cx.index;g.setAttribute('position',cx.attributes.position);g.setAttribute('normal',cx.attributes.normal);g.setAttribute('uv',cx.attributes.uv);g.instanceCount=N;g.setAttribute('aI',new T.InstancedBufferAttribute(new Float32Array([...Array(N).keys()]),1));g.setAttribute('aR',new T.InstancedBufferAttribute(new Float32Array(N*2).map(()=>rn()),2));
  const U={uTx:{value:t},uA:{value:0},uB:{value:1},uM:{value:0},uT:{value:0},uG:{value:0},uH:{value:11},uO:{value:[new T.Vector4(0,0,-9,0),new T.Vector4(0,0,-9,0)]},uTela:{value:telas[0]},uTela2:{value:telas[1]},uVira:{value:0},uDia:{value:0},uOff:{value:0},uPing:{value:new T.Vector3()}};
  const m=new T.ShaderMaterial({uniforms:U,vertexShader:`precision highp float;uniform sampler2D uTx;uniform float uA,uB,uM,uT,uG,uVira;uniform vec4 uO[2];attribute float aI;attribute vec2 aR;varying vec3 vN,vC,vW,vS;varying vec2 vU;varying float vE,vF,vTl,vX,vOn;
vec3 qr(vec4 q,vec3 v){return v+2.*cross(q.xyz,cross(q.xyz,v)+q.w*v);}
vec4 L(float s,float k){return texelFetch(uTx,ivec2(int(aI+.5),int(s*4.+k+.5)),0);}
vec3 gira(vec3 p,float s){float a=(s>.5&&s<3.5)?uG:0.;float c=cos(a),n=sin(a);return vec3(c*p.x+n*p.z,p.y,c*p.z-n*p.x);}
void main(){float d=aR.x*.52,m=smoothstep(d,d+.48,uM);vec4 pa=L(uA,0.),pb=L(uB,0.),ta=L(uA,1.),tb=L(uB,1.),qa=L(uA,2.),qb=L(uB,2.),ca=L(uA,3.),cb=L(uB,3.);
if(dot(qa,qb)<0.)qb=-qb;vec4 q=normalize(mix(qa,qb,m));vec3 t=mix(ta.xyz,tb.xyz,m);vec3 A=gira(pa.xyz,uA),B=gira(pb.xyz,uB);float ar=sin(m*3.14159);
vec3 c=mix(A,B,m);float an=(aR.y-.3)*2.4*ar;float cs=cos(an),sn=sin(an);c=vec3(cs*c.x+sn*c.z,c.y,cs*c.z-sn*c.x);c+=vec3((aR.y-.5)*3.,1.6+aR.x*2.6,(aR.x-.5)*3.)*ar;
float ci=(uA<.5?1.-m:0.)+(uB<.5?m:0.),tl=(uA>3.5?1.-m:0.)+(uB>3.5?m:0.);vOn=0.;
if(ci>.01){for(int i=0;i<2;i++){float dt=uO[i].z;if(dt>0.&&dt<3.){float r=distance(c.xz,uO[i].xy);float w=exp(-pow((r-dt*8.5)*1.5,2.))*exp(-dt*.9);t.y*=1.+w*2.6*ci;c.y+=w*ci*(ta.y*1.3+.10);vOn+=w*(i==0?1.:.8);}}}
vec3 p=position*t;float vi=0.;if(tl>.98&&uVira>0.){float f=clamp(uVira*2.2-(cb.y*.9+aR.y*.18),0.,1.);f=f*f*(3.-2.*f);float a=f*3.14159;p=vec3(p.x*cos(a),p.y,p.z+abs(sin(a))*.25+p.x*sin(a));vi=step(.5,f);}
vec3 gn=gira(qr(q,normal),mix(uA,uB,step(.5,m)));vec3 w=c+gira(qr(q,p),mix(uA,uB,step(.5,m)));vN=gn;vU=uv;vC=mix(uA>3.5?vec3(.1,.3,.5):ca.xyz,uB>3.5?vec3(.1,.3,.5):cb.xyz,m);vX=mix(ca.w,cb.w,step(.5,m));vS=t*vec3(1.);vE=ar;vF=vi;vTl=tl;
if(tl>.5){vec4 k=uB>3.5?cb:ca;vS=vec3(k.xy,tl);if(abs(normal.z)>.5)vS.xy+=vec2(vi>.5?uv.x:uv.x,uv.y)/vec2(${c}.,${l}.);}
vec4 mw=modelMatrix*vec4(w,1.);vW=mw.xyz;gl_Position=projectionMatrix*viewMatrix*mw;vC=vC;vN=normalize(mat3(modelMatrix)*vN);if(tl>.5&&abs(normal.z)>.5){vE=-1.;vF=step(normal.z,0.);}}`,
  fragmentShader:`precision highp float;uniform sampler2D uTela,uTela2;uniform float uA,uB,uM,uH,uT,uDia,uOff;uniform vec3 uPing;varying vec3 vN,vC,vW,vS;varying vec2 vU;varying float vE,vF,vTl,vX,vOn;
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec3 n=normalize(vN);float st=uM<.5?uA:uB;float ar=max(vE,0.);
if(vTl>.5&&vE<-.5){vec2 p=(vS.xy-.5)*vec2(${w.toFixed(3)},${h.toFixed(3)});vec2 qd=abs(p)-vec2(${(w/2).toFixed(3)},${(h/2).toFixed(3)})+.46;if(length(max(qd,0.))>.46)discard;vec3 c=vF>.5?texture2D(uTela2,vS.xy).rgb:texture2D(uTela,vS.xy).rgb;gl_FragColor=vec4(mix(vC*1.4,c,smoothstep(.5,1.,vTl)),1.);return;}
vec2 a=vec2(abs(n.y)>.5?vS.x:max(vS.x,vS.z),abs(n.y)>.5?vS.z:vS.y);vec2 b=min(vU,1.-vU);vec2 fw=fwidth(vU);float ed=1.-min(smoothstep(0.,1.,b.x/(fw.x*1.3)),smoothstep(0.,1.,b.y/(fw.y*1.3)));
float lu=.30+.45*max(dot(n,normalize(vec3(-.4,.8,.45))),0.);float al=1.;vec3 c=vC*lu;
if(st<.5){float cid=1.-ar;vec2 g=vec2(vU.x*max(1.,floor(max(vS.x,vS.z)*16.)),vW.y*22.);float jn=step(.62,h1(floor(g)+floor(vX)))*step(.22,fract(g.x))*step(.35,fract(g.y))*step(abs(n.y),.5)*step(9.,vX);c=vC*(.30+lu*1.15*(.45+.75*smoothstep(0.,1.6,vW.y)))+vec3(.02,.10,.16)*step(.5,n.y);c+=jn*mix(vec3(1.,.74,.38),vec3(.55,.9,1.),h1(vec2(floor(vX),3.)))*.95*cid*(1.-uOff);c+=vC*ed*(.30+.75*step(.5,n.y));c*=1.-.5*uOff;
float r=distance(vW.xz,uPing.xy);float pg=exp(-pow((r-fract(uT*.22)*9.)*1.8,2.))*(1.-fract(uT*.22));c+=vec3(.2,.8,1.)*pg*.55*(1.-uOff);c+=mix(vec3(1.,.66,.2),vec3(1.),.15)*vOn*1.5;
c=mix(c,vec3(.016,.036,.075),smoothstep(7.,11.4,length(vW.xz))*cid);}
else if(st<1.5){float pas=smoothstep(.04,-.04,vX-uH);c=vC*(lu*1.2+.12)*mix(.26,1.,pas);c+=vC*ed*mix(.18,.75,pas);float ag=exp(-pow((vX-uH)*5.,2.));c+=vec3(1.)*ag*.7*(1.-ar);}
else if(st<2.5){c=vC*(lu*1.1+.45);c+=vC*ed*.4;if(vX>.5)c*=1.12+.25*sin(uT*2.6);}
else if(st<3.5){c=vC*(lu+.35+.5*step(.8,fract(vX*7.+uT*.12)));}
c+=vC*ar*.9;gl_FragColor=vec4(c,1.);}`});
  const o=new T.Mesh(g,m);o.frustumCulled=false;return {o,U};
}
/* chão da cidade: ruas, rio e grade */
export function chao(rio){
  const g=new T.Group(),U={uO:{value:1},uT:{value:0},uPing:{value:new T.Vector3()},uW:{value:[new T.Vector4(0,0,-9,0),new T.Vector4(0,0,-9,0)]},uRio:{value:rio},uOff:{value:0}};
  const p=new T.Mesh(new T.CircleGeometry(16,72).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,vertexShader:`varying vec3 vP;void main(){vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);}`,fragmentShader:`uniform sampler2D uRio;uniform float uO,uT,uOff;uniform vec3 uPing;uniform vec4 uW[2];varying vec3 vP;float n2(vec2 p){return sin(p.x*3.1+uT*.7)*sin(p.y*2.7-uT*.5);}void main(){vec2 u=vP.xz/${D.R.toFixed(1)}*.5+.5;float r=length(vP.xz);float w=texture2D(uRio,vec2(u.x,1.-u.y)).r*step(r,${D.R.toFixed(1)});vec3 c=vec3(.016,.036,.075);c=mix(c,vec3(.03,.13,.26)+.04*n2(vP.xz*2.),w);
 float d=distance(vP.xz,uPing.xy);float f=fract(uT*.22);c+=vec3(.15,.75,1.)*exp(-pow((d-f*9.)*3.,2.))*(1.-f)*.7*(1.-uOff);for(int i=0;i<2;i++){float t=uW[i].z;if(t>0.&&t<3.)c+=vec3(1.,.62,.18)*exp(-pow((distance(vP.xz,uW[i].xy)-t*8.5)*1.6,2.))*exp(-t*.9)*.9;}
 gl_FragColor=vec4(c,uO*smoothstep(15.,8.,r));}`}));p.position.y=-.012;g.add(p);
  D.ruas.forEach((l,k)=>{const larg=[.075,.05,.026][k],pp=[],uu=[],ix=[];for(let i=0;i<l.length;i+=4){const [a,b,c,d]=l.slice(i,i+4),L=Math.hypot(c-a,d-b)||1,nx=-(d-b)/L*larg/2,ny=(c-a)/L*larg/2,o=pp.length/3;pp.push(a+nx,0,b+ny,a-nx,0,b-ny,c+nx,0,d+ny,c-nx,0,d-ny);ix.push(o,o+1,o+2,o+1,o+3,o+2)}
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(pp,3));q.setIndex(ix);const m=new T.Mesh(q,new T.ShaderMaterial({uniforms:Object.assign({uK:{value:new T.Color(...[[.16,.42,.66],[.10,.28,.48],[.07,.19,.34]][k])}},U),transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:`varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform vec3 uK;uniform float uO,uOff;varying vec3 vP;void main(){gl_FragColor=vec4(uK*(1.-.6*uOff),uO*smoothstep(11.5,7.,length(vP.xz)));}`}));m.position.y=.003*(3-k);m.renderOrder=1;g.add(m)});
  return {g,U};
}
/* rota: fita de luz que se desenha */
export function rota(l,cor){
  const n=l.length/2,ac=[0];for(let i=1;i<n;i++)ac.push(ac[i-1]+Math.hypot(l[2*i]-l[2*i-2],l[2*i+1]-l[2*i-1]));const T0=ac[n-1];
  const U={uD:{value:0},uO:{value:1},uT:{value:0},uK:{value:new T.Color(...cor)},uP:{value:0}};const gr=new T.Group();
  for(const [larg,y,gl] of [[.6,.02,1],[.13,.045,0]]){const p=[],u=[],ix=[];for(let i=0;i<n;i++){const a=Math.max(0,i-1),b=Math.min(n-1,i+1),dx=l[2*b]-l[2*a],dy=l[2*b+1]-l[2*a+1],L=Math.hypot(dx,dy)||1;for(const s of[-1,1]){p.push(l[2*i]-dy/L*larg/2*s,y,l[2*i+1]+dx/L*larg/2*s);u.push(s,ac[i]/T0)}if(i<n-1){const k=2*i;ix.push(k,k+1,k+2,k+1,k+3,k+2)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:U,transparent:true,depthWrite:false,depthTest:gl?true:false,blending:T.AdditiveBlending,side:T.DoubleSide,vertexShader:`varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float uD,uO,uT,uP;uniform vec3 uK;varying vec2 vU;void main(){float a=step(vU.y,uD);float pu=pow(.5+.5*sin((vU.y*26.-uT*4.)),8.);float po=exp(-pow((vU.y-uD)*40.,2.))*step(uD,.995);${gl?'float e=pow(1.-abs(vU.x),2.2)*.55;':'float e=smoothstep(1.,.7,abs(vU.x));'}gl_FragColor=vec4((uK*(1.+pu*.35)+uK.b*(pu*.35+po))*e*a*uO*(vU.y<uP?.45:1.),1.);}`}));m.renderOrder=gl?2:6;m.frustumCulled=false;gr.add(m)}
  const em=t=>{const d=clamp(t,0,1)*T0;let i=0;while(i<n-2&&ac[i+1]<d)i++;const f=(d-ac[i])/((ac[i+1]-ac[i])||1);return [mix(l[2*i],l[2*i+2],f),mix(l[2*i+1],l[2*i+3],f),Math.atan2(l[2*i+2]-l[2*i],l[2*i+3]-l[2*i+1])]};
  return {g:gr,U,em};
}
export function ceu(){const U={uDia:{value:0},uT:{value:0},uTom:{value:new T.Color(.05,.16,.28)}};const m=new T.Mesh(new T.SphereGeometry(200,32,16),new T.ShaderMaterial({uniforms:U,side:T.BackSide,depthWrite:false,vertexShader:`varying vec4 vC;varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.);vC=p;gl_Position=p.xyww;}`,fragmentShader:`uniform float uDia,uT;uniform vec3 uTom;varying vec4 vC;varying vec3 vD;float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
void main(){vec2 s=vC.xy/vC.w;float y=s.y*.5+.5;vec3 n=mix(vec3(.016,.034,.072),vec3(.010,.018,.044),y)+uTom*.55*exp(-dot(s*vec2(.8,1.1),s*vec2(.8,1.1))*1.6);vec3 d=normalize(vD);vec2 g=vec2(atan(d.x,-d.z)*46.,d.y*60.);vec2 i=floor(g);float r=h1(i);n+=step(.972,r)*smoothstep(.09,0.,length(fract(g)-.5-(vec2(h1(i+3.),h1(i+7.))-.5)*.7))*(.35+.3*sin(uT+r*80.))*vec3(.8,.92,1.);
vec3 a=mix(vec3(1.,.76,.53),vec3(.94,.60,.43),smoothstep(0.,.25,y));a=mix(a,vec3(.54,.35,.49),smoothstep(.2,.62,y));a=mix(a,vec3(.13,.20,.37),smoothstep(.55,1.05,y));gl_FragColor=vec4(mix(n,a,uDia),1.);}`}));m.frustumCulled=false;m.renderOrder=-10;return {m,U}}
export function texto(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.anisotropy=8;return t}
export {T,D};
