// 関節で人体を動かす。静止モデルの各頂点に、骨格の部分ごとの重みを付けて変形する(座標は m、x+ が左、z+ が前)
import*as T from'three';
export const NB=31; // 0骨盤 1腰 2胸 3首 4頭、左右各13
const [cl,shH,hu,elH,fo,tw,ha,hiH,th,knH,sk,ft,to]=[...Array(13).keys()],B=(s,i)=>5+(s==='R'?13:0)+i;
const V=(x,y,z)=>new T.Vector3(x,y,z),clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),D=Math.PI/180;
const J0={hip:V(.085,.892,-.001),knee:V(.073,.452,-.002),ank:V(.069,.070,-.003),ball:V(.108,.018,.100),sh:V(.162,1.393,-.001),el:V(.213,1.121,-.012),wr:V(.250,.887,.036),scap:V(.09,1.36,-.03),ulna:V(.239,.891,.035)};
const HC=V(0,.892,-.001),L5=V(0,.99,-.015),T12=V(0,1.15,-.005),C7=V(0,1.45,-.015),C1=V(0,1.55,-.012);
const jo=(n,s)=>s==='R'?V(-J0[n].x,J0[n].y,J0[n].z):J0[n].clone();
const JJ={L:{},R:{}};for(const s of'LR')for(const n in J0)JJ[s][n]=jo(n,s);
const RX=a=>new T.Matrix4().makeRotationX(a*D),RY=a=>new T.Matrix4().makeRotationY(a*D),RZ=a=>new T.Matrix4().makeRotationZ(a*D),TR=v=>new T.Matrix4().makeTranslation(v.x,v.y,v.z);
const at=(j,r)=>TR(j).multiply(r).multiply(TR(j.clone().negate())),mul=(a,...b)=>b.reduce((m,x)=>m.multiply(x),a.clone());
const half=r=>new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().slerp(new T.Quaternion().setFromRotationMatrix(r),.5));

// ── 重み ──
const hat=u=>{u=clamp(u);return[Math.max(0,1-2*u),1-Math.abs(2*u-1),Math.max(0,2*u-1)]};
function axial(y,k,add){if(y<1.07){const u=clamp((y-.97)/.10);add(0,k*(1-u));add(1,k*u)}else if(y<1.18){const u=clamp((y-1.07)/.11);add(1,k*(1-u));add(2,k*u)}else if(y<1.49){const u=clamp((y-1.42)/.07);add(2,k*(1-u));add(3,k*u)}else{const u=clamp((y-1.49)/.06);add(3,k*(1-u));add(4,k*u)}}
const ISCH=new Set(['bflong','semiten','semimem','addmag','addbrev','addlong','gracilis','quadfem','obtext','pectineus']);
const LEGR=new Set(['hip','thigh','leg','foot']),ARMR=new Set(['arm','forearm','hand']);
const RIGID={hip:0,sacrum:0,sternum:2,manubrium:2,ribs:2,costalcart:2,hyoid:3,clavicle:cl,scapula:cl,humerus:hu,carpal:ha,metacarpal:ha,phalhand:ha,femur:th,tibia:sk,fibula:sk,talus:ft,calcaneus:ft,tarsal:ft,metatarsal:ft,phalfoot:to};
const SIDED=new Set(['clavicle','scapula','humerus','carpal','metacarpal','phalhand','femur','tibia','fibula','talus','calcaneus','tarsal','metatarsal','phalfoot','patella','radius','ulna']);
const tmp=V(),dirA=JJ.L.el.clone().sub(JJ.L.sh).normalize(),lenA=JJ.L.el.distanceTo(JJ.L.sh),dirF=JJ.L.wr.clone().sub(JJ.L.el).normalize(),lenF=JJ.L.wr.distanceTo(JJ.L.el);
function legW(p,s,c,add){ // p は左側にそろえた座標
 const y=p.y,isc=ISCH.has(c),s0=isc?.115:c==='glutmax'?.055:c==='itb'?.05:.025,W=isc?.055:c==='glutmax'?.085:c==='psoas'||c==='iliacus'?.045:.075;
 if(y>.62){const h=hat((J0.hip.y-y-s0+W)/(2*W));if(c==='psoas'){axial(y,h[0],add)}else add(0,h[0]);add(B(s,hiH),h[1]);add(B(s,th),h[2])}
 else if(y>.25){const h=hat((J0.knee.y-y+.065)/.13);add(B(s,th),h[0]);add(B(s,knH),h[1]);add(B(s,sk),h[2])}
 else footW(p,s,add)}
function footW(p,s,add){const u=clamp((J0.ank.y+.022-p.y+Math.max(0,p.z-.02)*1.2)/.045),zl=.113-(p.x-.09)*.75,v=u*clamp((p.z-zl+.008)/.016);add(B(s,sk),1-u);add(B(s,ft),u-v);add(B(s,to),v)}
function foreW(p,s,add){tmp.copy(p).sub(J0.el);const t=tmp.dot(dirF),h=hat((t+.045)/.09);add(B(s,hu),h[0]);add(B(s,elH),h[1]);const u=clamp((t-.05)/(lenF-.07)),w=clamp((t-lenF+.015)/.03);add(B(s,fo),h[2]*(1-u));add(B(s,tw),h[2]*u*(1-w));add(B(s,ha),h[2]*u*w)}
function shaft(p){tmp.copy(p).sub(J0.sh);const t=clamp(tmp.dot(dirA),0,lenA);return tmp.addScaledVector(dirA,-t).length()}
function weigh(o,byId,p,ctr,add){const u=o.userData,c=u.c,s=u.s||(p.x<0?'R':'L'),x=byId[c];
 if(u.l==='bone'){if(['cervical','thoracic','lumbar','disc'].includes(c))return axial(c==='thoracic'?Math.max(ctr.y,1.16):ctr.y,1,add);
  if(c==='patella'){add(B(s,knH),1);return}if(c==='ulna'){add(B(s,fo),1);return}
  const q=V(Math.abs(p.x),p.y,p.z);if(c==='radius'){const t=clamp((q.sub(J0.el).dot(dirF)-.02)/(lenF-.04));add(B(s,fo),1-t);add(B(s,tw),t);return}
  if(c==='phalfoot'||c==='metatarsal'){const q=V(Math.abs(ctr.x),ctr.y,ctr.z);add(B(s,c==='phalfoot'?to:ft),1);return}
  const r=RIGID[c];return add(r===undefined?4:SIDED.has(c)?B(s,r):r,1)}
 if(u.l==='face')return add(4,1);
 const q=V(Math.abs(p.x),p.y,p.z),r=x.r;
 if(r==='head')return add(4,1);
 if(LEGR.has(r)&&c!=='pelvicfloor')return r==='foot'?footW(q,s,add):r==='leg'&&q.y<.25?footW(q,s,add):legW(q,s,c,add);
 if(ARMR.has(r)){if(r==='hand')return add(B(s,ha),1);tmp.copy(q).sub(J0.sh);const t=tmp.dot(dirA);if(t>lenA*.62)return foreW(q,s,add);const h=hat((t+.02)/.13);add(B(s,cl),h[0]);add(B(s,shH),h[1]);add(B(s,hu),h[2]);return}
 if(c==='deltfront'||c==='deltmid'||c==='deltrear'){tmp.copy(q).sub(J0.sh);const h=hat((tmp.dot(dirA)+.03+clamp(q.x-.17,0,.05)*.8)/.15);add(B(s,cl),h[0]);add(B(s,shH),h[1]);add(B(s,hu),h[2]);return}
 if(['supraspin','infraspin','teresmin','subscap','teresmaj'].includes(c)){const h=hat(1-(shaft(q)-.012)/.06);add(B(s,cl),h[0]);add(B(s,shH),h[1]);add(B(s,hu),h[2]);return}
 if(['pecup','pecmid','peclow','lats'].includes(c)){const h=hat(1-(shaft(q)-.012)/(c==='lats'?.03+.09*clamp((q.y-1.22)/.12):.12));axial(Math.min(q.y,1.42),h[0],add);add(B(s,shH),h[1]);add(B(s,hu),h[2]);return}
 if(['trapup','trapmid','traplow','rhomboid','levscap','pecmin','subclav','serrant'].includes(c)){const k=clamp((q.x-.035)/.07)*(c==='serrant'||c==='pecmin'?.5:1)*(q.y>1.45?0:1);add(B(s,cl),k);axial(q.y,1-k,add);return}
 axial(q.y,1,add)}
// 頂点属性 aI(番号4つ)と aW(重み4つ)を付ける。付いているものは飛ばすので、何度呼んでもよい
export function bind(meshes,byId){const seen=new Set(),p=V(),c=V(),w=new Float32Array(NB);for(const o of meshes){if(o.userData.l==='organ'||o.geometry.attributes.aW)continue;if(seen.has(o.geometry))o.geometry=o.geometry.clone();seen.add(o.geometry);const P=o.geometry.attributes.position,n=P.count,I=new Uint8Array(n*4),W=new Uint8Array(n*4);c.copy(o.userData.ctr);const add=(i,k)=>{w[i]+=k},bone=o.userData.l==='bone'&&o.userData.c!=='radius',one=bone||o.userData.l==='face';
  for(let i=0;i<n;i++){if(!one||!i){w.fill(0);p.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);weigh(o,byId,bone?c:p,c,add)}else{I.copyWithin(i*4,0,4);W.copyWithin(i*4,0,4);continue}
   let t=0;const ix=[];for(let k=0;k<4;k++){let b=-1,v=0;for(let j=0;j<NB;j++)if(w[j]>v){v=w[j];b=j}if(b<0)break;ix.push([b,v]);t+=v;w[b]=0}if(!ix.length){W[i*4]=255;continue}let left=255;ix.forEach(([b,v],k)=>{const q=k===ix.length-1?left:Math.min(left,Math.round(v/t*255));left-=q;I[i*4+k]=b;W[i*4+k]=q})}
  o.geometry.userData.bones=[...new Set(I.filter((_,i)=>W[i]))];o.geometry.setAttribute('aI',new T.BufferAttribute(I,4));o.geometry.setAttribute('aW',new T.BufferAttribute(W,4,true))}}

// ── 姿勢 → 行列 ──
const CH=['z','y','pitch','spine','twist','neck'],SC=['hip','hipAbd','hipRot','knee','ank','toe','sh','shAbd','shRot','el','pro','wr'];
const get=(p,k)=>p[k]||0;
function trunk(p){const pel=mul(TR(V(0,p.y,p.z)),RX(get(p,'pitch')),TR(HC.clone().negate())),r1=mul(RY(-get(p,'twist')*.4),RX(get(p,'spine')*.5)),r2=mul(RY(-get(p,'twist')*.6),RX(get(p,'spine')*.5)),lum=mul(pel,at(L5,r1)),tho=mul(lum,at(T12,r2)),nk=mul(RY(get(p,'twist')*.45),RX(-get(p,'neck')*.5-Math.max(0,get(p,'pitch')-30)*.12)),neck=mul(tho,at(C7,nk)),head=mul(neck,at(C1,nk));return[pel,lum,tho,neck,head]}
const legR=(q,m)=>mul(RZ(m*get(q,'hipAbd')),RY(-m*get(q,'hipRot'))),armR=(q,m)=>{const a=get(q,'shAbd');return mul(RZ(m*(a>0?a*.68:a)),RY(-m*get(q,'shRot')))};
const scapR=(q,m)=>RZ(m*Math.max(0,get(q,'shAbd'))*.32);
// 毎フレーム呼ぶので、行列は使い回す
const m0=new T.Matrix4(),m1=new T.Matrix4(),m2=new T.Matrix4(),mh=new T.Matrix4(),ma=new T.Matrix4(),mn=new T.Matrix4(),qi=new T.Quaternion(),qt=new T.Quaternion();
const around=(j,r)=>ma.makeTranslation(j.x,j.y,j.z).multiply(r).multiply(mn.makeTranslation(-j.x,-j.y,-j.z)),halfOf=r=>mh.makeRotationFromQuaternion(qi.identity().slerp(qt.setFromRotationMatrix(r),.5)),rx=a=>m0.makeRotationX(a*D),AXP={L:JJ.L.ulna.clone().sub(JJ.L.el).normalize(),R:JJ.R.ulna.clone().sub(JJ.R.el).normalize()};
export function solve(p,out){const pi=get(p,'pitch'),sp=get(p,'spine')*.5,tw0=get(p,'twist');
 out[0].makeTranslation(0,p.y,p.z).multiply(rx(pi)).multiply(m1.makeTranslation(-HC.x,-HC.y,-HC.z));
 const yx=(y,x)=>m0.makeRotationY(y*D).multiply(m1.makeRotationX(x*D));out[1].multiplyMatrices(out[0],around(L5,yx(-tw0*.4,sp)));out[2].multiplyMatrices(out[1],around(T12,yx(-tw0*.6,sp)));
 yx(tw0*.45,-get(p,'neck')*.5-Math.max(0,pi-30)*.12);out[3].multiplyMatrices(out[2],around(C7,m0));out[4].multiplyMatrices(out[3],around(C1,m0));
 for(const s of'LR'){const q=p[s],m=s==='R'?-1:1,j=JJ[s],o=i=>out[B(s,i)],ball=(x,z,y)=>rx(x).multiply(m1.makeRotationZ(z*D)).multiply(m2.makeRotationY(y*D)),set=(i,par,c)=>o(i).multiplyMatrices(par,around(c,m0)),mid=(i,par,c)=>o(i).multiplyMatrices(par,around(c,halfOf(m0)));
  ball(-get(q,'hip'),m*get(q,'hipAbd'),-m*get(q,'hipRot'));mid(hiH,out[0],j.hip);const t=set(th,out[0],j.hip);rx(get(q,'knee'));mid(knH,t,j.knee);const sh=set(sk,t,j.knee);rx(-get(q,'ank'));const f=set(ft,sh,j.ank);rx(-get(q,'toe'));set(to,f,j.ball);
  const a=get(q,'shAbd');m0.makeRotationZ(m*Math.max(0,a)*.32*D);const c=set(cl,out[2],j.scap);ball(-get(q,'sh'),m*(a>0?a*.68:a),-m*get(q,'shRot'));mid(shH,c,j.sh);const h=set(hu,c,j.sh);rx(-get(q,'el'));mid(elH,h,j.el);const g=set(fo,h,j.el);
  m0.makeRotationAxis(AXP[s],m*get(q,'pro')*D);const x=set(tw,g,j.el);rx(get(q,'wr'));set(ha,x,j.wr)}return out}

// ── 逆運動学(横から見た平面で解く)──
const ang=v=>Math.atan2(v.z,-v.y);
function two(H,tz,ty,v1,v2,knee){const l1=Math.hypot(v1.y,v1.z),l2=Math.hypot(v2.y,v2.z);let dz=tz-H.z,dy=ty-H.y,d=clamp(Math.hypot(dz,dy),Math.abs(l1-l2)+.02,(l1+l2)*.997);const b=Math.atan2(dz,-dy),A=Math.acos(clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1)),up=b+(knee?A:-A),kz=H.z+l1*Math.sin(up),ky=H.y-l1*Math.cos(up),ez=H.z+d*Math.sin(b),ey=H.y-d*Math.cos(b);return[(up-ang(v1))/D,Math.atan2(ez-kz,-(ey-ky))/D-ang(v2)/D]}
function legIK(p,s,q,ball,phi,slope){const m=s==='R'?-1:1,j=JJ[s],pel=trunk(p)[0],H=j.hip.clone().applyMatrix4(pel),R=legR(q,m),v1=j.knee.clone().sub(j.hip).applyMatrix4(R),v2=j.ank.clone().sub(j.knee).applyMatrix4(R),a=V(0,j.ank.y-j.ball.y,j.ank.z-j.ball.z).applyMatrix4(RX(phi)),[ta,sa]=two(H,ball[0]+a.z,ball[1]+a.y,v1,v2,true),hip=ta+get(p,'pitch'),knee=ta-sa;return{hip,knee,ank:get(p,'pitch')-hip+knee-phi,toe:phi-slope}}
function armIK(p,s,q,w){const m=s==='R'?-1:1,j=JJ[s],tho=mul(trunk(p)[2],at(j.scap,scapR(q,m))),H=j.sh.clone().applyMatrix4(tho),R=armR(q,m),v1=j.el.clone().sub(j.sh).applyMatrix4(R),v2=j.wr.clone().sub(j.el).applyMatrix4(R),[ta,fa]=two(H,w[0],w[1],v1,v2,false),lean=get(p,'pitch')+get(p,'spine');return{sh:ta+lean,el:fa-ta,wr:0}}

// ── なめらかな補間(行き過ぎない3次)──
function curve(K){K=K.slice().sort((a,b)=>a[0]-b[0]).filter((k,i,a)=>!i||k[0]-a[i-1][0]>1e-6);const n=K.length;if(n===1)return()=>K[0][1];const h=[],d=[],g=Array(n).fill(0);for(let i=0;i<n-1;i++){h[i]=K[i+1][0]-K[i][0];d[i]=(K[i+1][1]-K[i][1])/h[i]}for(let i=1;i<n-1;i++)g[i]=d[i-1]*d[i]<=0?0:(h[i-1]+h[i])*3/((2*h[i]+h[i-1])/d[i-1]+(h[i]+2*h[i-1])/d[i]);
 return t=>{if(t<=K[0][0])return K[0][1];if(t>=K[n-1][0])return K[n-1][1];let i=0;while(t>K[i+1][0])i++;const u=(t-K[i][0])/h[i],a=u*u*(3-2*u),b=u*(1-u)*(1-u),c=u*u*(u-1);return K[i][1]*(1-a)+K[i+1][1]*a+h[i]*(g[i]*b+g[i+1]*c)}}
// 動き1つを、時刻ごとの姿勢の表にする
export function bake(m){const T0=m.dur,N=Math.round(m.kind==='run'?T0*240:T0*50),W=(l,dz=0)=>m.loop?[-1,0,1].flatMap(k=>l.map(([t,v])=>[t+k*T0,v+k*dz])):l,mir=m.mirror;
 let keys=m.keys;if(mir)keys=[...keys,...keys.map(k=>({...k,t:k.t+T0/2,z:k.z+m.stride/2,twist:-(k.twist||0)}))];
 const cen={};for(const c of CH)cen[c]=curve(W(keys.map(k=>[k.t,k[c]??0]),c==='z'?m.stride||0:0));const P=t=>{const o={};for(const c of CH)o[c]=cen[c](t);return o};
 const sh=(l,d)=>l?.map(k=>({...k,t:k.t+d})),K={L:{leg:m.L||(mir?sh(m.leg,T0/2):[]),arm:m.armL||m.arm2||(mir?sh(m.arm,T0/2):[])},R:{leg:m.R||m.leg||[],arm:m.armR||m.arm2||m.arm||[]}};
 let con=(m.contacts||[]).slice();if(mir)con=con.concat(con.map(c=>({...c,s:c.s==='R'?'L':'R',t0:c.t0+T0/2,t1:c.t1+T0/2,...(c.ball&&{ball:[c.ball[0]+m.stride/2,c.ball[1]]}),...(c.at&&{at:[c.at[0]+m.stride/2,c.at[1]]})})));
 const side={};for(const s of'LR'){const ch={};for(const c of SC)ch[c]=[];const base=m.base||{};for(const c of['hipAbd','hipRot','shAbd','shRot','pro'])ch[c].push([0,base[c]||0]);
  for(const l of['leg','arm'])for(const k of K[s][l])for(const c in k)if(c!=='t'){if(ch[c].length===1&&c in base&&ch[c][0][0]===0&&k.t===0||(!(c in base)&&/Abd|Rot|pro/.test(c)&&ch[c].length===1&&ch[c][0][0]===0&&k.t===0))ch[c]=[];ch[c].push([k.t,k[c]])}
  const q0={hipAbd:ch.hipAbd[0][1],hipRot:ch.hipRot[0][1],shAbd:ch.shAbd[0][1],shRot:ch.shRot[0][1]};
  for(const c of con.filter(c=>c.s===s)){const n=Math.max(6,Math.round((c.t1-c.t0)*(m.kind==='run'?90:16))),ph=c.phi&&curve(c.phi.map((v,i,a)=>[i/(a.length-1),v]));for(let i=0;i<=n;i++){const u=i/n,t=c.t0+(c.t1-c.t0)*u,r=c.hand?armIK(P(t),s,q0,c.at):legIK(P(t),s,q0,c.ball,ph(u),c.slope||0);for(const k in r)ch[k].push([t,r[k]])}}
  side[s]={};for(const c of SC)side[s][c]=curve(W(ch[c].length?ch[c]:[[0,0]]))}
 const F=[];for(let i=0;i<=N;i++){const t=i/N*T0,p=P(t);for(const s of'LR'){p[s]={};for(const c of SC)p[s][c]=side[s][c](t)}F.push(p)}
 return t=>{t=m.loop?((t%T0)+T0)%T0:clamp(t,0,T0);const f=t/T0*N,i=Math.min(N-1,Math.floor(f)),u=f-i,a=F[i],b=F[i+1],mx=(x,y,l)=>{const o={};for(const c of l)o[c]=x[c]+(y[c]-x[c])*u;return o},p=mx(a,b,CH);p.L=mx(a.L,b.L,SC);p.R=mx(a.R,b.R,SC);return p}}
// ある時刻に、筋肉グループ g(側 s)がどれだけ働くか 0〜1
export function acts(m){const T0=m.dur,l=[];for(const[g,s,a,b,k]of m.act){const S=s==='B'?['L','R']:[s];for(const x of S)l.push([g,x,a,b,k]);if(m.mirror&&s!=='B')l.push([g,S[0]==='R'?'L':'R',a+T0/2,b+T0/2,k])}const e=m.kind==='run'?.022:.18;
 return t=>{const r={};for(const[g,s,a,b,k]of l){let v=0;for(const d of m.loop?[-T0,0,T0]:[0]){const x=t+d;v=Math.max(v,clamp((x-a)/e+.5)*clamp((b-x)/e+.5))}const key=g+s;r[key]=Math.max(r[key]||0,v*k)}return r}}
