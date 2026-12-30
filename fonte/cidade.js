// Cidade real: ruas, prédios, água e parques do mapa do próprio app (Paris), em metros
import * as T from 'three';
export const S=1/45, MODO={};
const hash=n=>{const x=Math.sin(n*127.1)*43758.5453;return x-Math.floor(x)};
export function le(buf){
  const a=new Int16Array(buf);let i=0;const out={chao:[],predios:[],rota:null};
  while(i<a.length){const t=a[i++],h=a[i++]/10,m=a[i++]/10,nr=a[i++],R=[];
    for(let r=0;r<nr;r++){const n=a[i++],p=[];let x=0,y=0;for(let k=0;k<n;k++){x+=a[i++];y+=a[i++];p.push(new T.Vector2(x/4,y/4))}R.push(p)}
    if(t===5)out.predios.push({h,m,R});else if(t===6)out.rota=R[0];else out.chao.push({t,w:h,R})}
  return out}
// chão: camadas desenhadas em ordem (água, verde, ruas)
export function chao(L){const P=[],K=[],I=[];
  const base=6500;[[-base,-base],[base,-base],[base,base],[-base,base]].forEach(([x,y])=>{P.push(x,0,y);K.push(0,0)});I.push(0,2,1,0,3,2);
  const pol=(R,k)=>{const b=P.length/3,c=R[0].slice(),f=R.slice(1);const fs=T.ShapeUtils.triangulateShape(c,f);[c,...f].flat().forEach(v=>{P.push(v.x,0,v.y);K.push(k,0)});fs.forEach(t=>I.push(b+t[0],b+t[1],b+t[2],b+t[0],b+t[2],b+t[1]))};
  const fita=(p,w,k)=>{const n=p.length;if(n<2)return;const b=P.length/3;for(let i=0;i<n;i++){const a=p[Math.max(0,i-1)],c=p[Math.min(n-1,i+1)];let dx=c.x-a.x,dy=c.y-a.y,l=Math.hypot(dx,dy)||1;dx/=l;dy/=l;let q=w/2;if(i&&i<n-1){const e=p[i],ux=e.x-a.x,uy=e.y-a.y,ul=Math.hypot(ux,uy)||1;q/=Math.max(.5,(ux*dx+uy*dy)/ul)}
      P.push(p[i].x-dy*q,0,p[i].y+dx*q,p[i].x+dy*q,0,p[i].y-dx*q);K.push(k,-1,k,1);if(i)I.push(b+i*2-2,b+i*2,b+i*2-1,b+i*2-1,b+i*2,b+i*2+1)}};
  L.filter(x=>x.t===1).forEach(x=>pol(x.R,1));L.filter(x=>x.t===2).forEach(x=>pol(x.R,2));L.filter(x=>x.t===3).forEach(x=>pol(x.R,3));
  L.filter(x=>x.t===4).sort((a,b)=>a.w-b.w).forEach(x=>fita(x.R[0],x.w>=12?x.w*1.7:x.w*1.35,x.w<3?3:x.w<9?4:5));
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('k',new T.Float32BufferAttribute(K,2));g.setIndex(I);return g}
export function predios(L){const P=[],N=[],W=[],I=[];let s=0;
  for(const {h,m,R} of L){s++;const sem=hash(s),H=Math.max(h,4);
    for(const r of R){let u=0;const n=r.length;let ar=0;for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n];ar+=a.x*b.y-b.x*a.y}
      const c=ar>0?1:-1,ext=r===R[0]?1:-1;
      for(let i=0;i<n;i++){const a=r[i],b=r[(i+1)%n],l=Math.hypot(b.x-a.x,b.y-a.y);if(l<.05)continue;const nx=(b.y-a.y)/l*c*ext,nz=-(b.x-a.x)/l*c*ext,o=P.length/3;
        P.push(a.x,m,a.y,b.x,m,b.y,b.x,H,b.y,a.x,H,a.y);for(let q=0;q<4;q++)N.push(nx,0,nz);W.push(u,H,sem,u+l,H,sem,u+l,H,sem,u,H,sem);I.push(o,o+1,o+2,o,o+2,o+3);u+=l}}
    const f=T.ShapeUtils.triangulateShape(R[0].slice(),R.slice(1)),b=P.length/3;R.flat().forEach(v=>{P.push(v.x,H,v.y);N.push(0,1,0);W.push(-1,H,sem)});f.forEach(t=>I.push(b+t[0],b+t[1],b+t[2]))}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('w',new T.Float32BufferAttribute(W,3));g.setIndex(I);return g}
export function torre(cx,cy){ // torre Eiffel simplificada, em vigas
  const P=[],N=[],W=[],I=[],lar=h=>{const t=[[0,62],[57,34],[115,18.5],[190,9.5],[276,4.5],[312,1.2],[330,.4]];for(let i=1;i<t.length;i++)if(h<=t[i][0]){const [a,x]=t[i-1],[b,y]=t[i];return x+(y-x)*Math.pow((h-a)/(b-a),.8)}return .4};
  const viga=(a,b,e)=>{const d=new T.Vector3().subVectors(b,a),L=d.length(),g=new T.BoxGeometry(e,L,e),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());g.applyQuaternion(q);g.translate((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);const o=P.length/3,p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));W.push(-2,400,.5)}for(const i of g.index.array)I.push(o+i)};
  const c=(h,i)=>{const w=lar(h),a=i*Math.PI/2+Math.PI/4+.78;return new T.Vector3(cx+Math.cos(a)*w*1.2,h,cy+Math.sin(a)*w*1.2)};
  let h=0;while(h<318){const d=h<57?14:h<115?11:h<200?12:16,g=Math.min(330,h+d);for(let i=0;i<4;i++){const a=c(h,i),b=c(g,i),p=c(h,(i+1)%4),q=c(g,(i+1)%4);
      if(h<115){const f=h<57?.34:.4;const a2=a.clone().lerp(p,f),b2=b.clone().lerp(q,f),p2=p.clone().lerp(a,f),q2=q.clone().lerp(b,f);viga(a,b,3);viga(a2,b2,2);viga(p2,q2,2);viga(a,b2,1.6);viga(p,q2,1.6);viga(a2,b,1.6);viga(p2,q,1.6)}
      else{viga(a,b,2.4);viga(a,q,1.4);viga(p,b,1.4)}}h=g}
  for(const y of [57,115,276])for(let i=0;i<4;i++)viga(c(y,i),c(y,(i+1)%4),y>200?5:7);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('w',new T.Float32BufferAttribute(W,3));g.setIndex(I);return g}
export class Rota{constructor(p){this.p=p;const n=p.length;this.c=[0];for(let i=0;i<n;i++){const a=p[i],b=p[(i+1)%n];this.c.push(this.c[i]+a.distanceTo(b))}this.L=this.c[n]}
  em(s){s=((s%this.L)+this.L)%this.L;let a=0,b=this.c.length-1;while(b-a>1){const m=(a+b)>>1;this.c[m]<=s?a=m:b=m}const n=this.p.length,t=(s-this.c[a])/(this.c[a+1]-this.c[a]||1),q=this.p[a%n],r=this.p[(a+1)%n];return [q.x+(r.x-q.x)*t,q.y+(r.y-q.y)*t]}
  rumo(s,j=22){const a=this.em(s-j*.6),b=this.em(s+j);return Math.atan2(b[0]-a[0],-(b[1]-a[1]))} // 0 = norte, horário
  fita(){const n=this.p.length,P=[],N=[],D=[],I=[];for(let i=0;i<=n;i++){const s=this.c[i]===undefined?this.L:this.c[i],a=this.em(s-3),b=this.em(s+3),q=this.em(s===this.L?0:s);let dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;for(const k of [-1,1]){P.push(q[0],0,q[1]);N.push(-dy/l*k,dx/l*k);D.push(s,k)}if(i)I.push(i*2-2,i*2,i*2-1,i*2-1,i*2,i*2+1)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('n',new T.Float32BufferAttribute(N,2));g.setAttribute('d',new T.Float32BufferAttribute(D,2));g.setIndex(I);return g}}

export function arvores(ro){const P=[],N=[],W=[],I=[],g0=new T.IcosahedronGeometry(1,0),p=g0.attributes.position,n=g0.attributes.normal;let k=0;
  for(let s=0;s<ro.L-20;s+=11)for(const l of [-1,1]){k++;const q=ro.em(s),g=ro.rumo(s,8),g2=ro.rumo(s+22,8);if(Math.abs(Math.sin((g2-g)/2))>.12)continue;const d=l*(17+hash(k)*1.5),x=q[0]+Math.cos(g)*d,y=q[1]+Math.sin(g)*d,r=3.1+hash(k+.5)*1.5,o=P.length/3,a=hash(k+.2)*6;
    if(Math.hypot(x,y)<95||Math.hypot(x-1105,y-533)<70)continue;
    for(let i=0;i<p.count;i++){const u=p.getX(i),v=p.getZ(i),X=u*Math.cos(a)-v*Math.sin(a),Z=u*Math.sin(a)+v*Math.cos(a),nx=n.getX(i),nz=n.getZ(i);P.push(x+X*r,6.5+p.getY(i)*r*1.25,y+Z*r);N.push(nx*Math.cos(a)-nz*Math.sin(a),n.getY(i),nx*Math.sin(a)+nz*Math.cos(a));W.push(-3,20,hash(k+.7));I.push(o+i)}
    const b=P.length/3;for(const [e,f] of [[-.4,0],[.4,0],[.4,4],[-.4,4]]){P.push(x+e,f,y+e);N.push(0,0,1);W.push(-3,20,0)}I.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('normal',new T.Float32BufferAttribute(N,3));g.setAttribute('w',new T.Float32BufferAttribute(W,3));g.setIndex(I);return g}

export function arco(){const g=[],s=new T.Shape();s.moveTo(-22.5,0);s.lineTo(-22.5,50);s.lineTo(22.5,50);s.lineTo(22.5,0);s.lineTo(8,0);s.lineTo(8,21);s.absarc(0,21,8,0,Math.PI);s.lineTo(-8,0);
  const e=new T.ExtrudeGeometry(s,{depth:22,bevelEnabled:false,curveSegments:14});e.translate(0,0,-11);g.push(e.index?e.toNonIndexed():e);for(const y of [35,46]){const b=new T.BoxGeometry(48,2.4,25).toNonIndexed();b.translate(0,y,0);g.push(b)}
  const P=[],N=[],W=[],a=Math.atan2(533,1105);for(const q of g){q.rotateY(Math.PI/2-a);const p=q.attributes.position,n=q.attributes.normal;for(let i=0;i<p.count;i++){P.push(p.getX(i),p.getY(i),p.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));W.push(-1,80,.9)}}
  const o=new T.BufferGeometry();o.setAttribute('position',new T.Float32BufferAttribute(P,3));o.setAttribute('normal',new T.Float32BufferAttribute(N,3));o.setAttribute('w',new T.Float32BufferAttribute(W,3));return o}
