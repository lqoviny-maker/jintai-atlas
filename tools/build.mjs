// 元データ(3つのリポジトリ)+ content/*.txt → public/{bones,muscles,organs}.glb と data.json
// 使い方: SRC=<cloneしたフォルダー> node tools/build.mjs
import fs from 'fs';import*as T from 'three';import{MeshBVH}from'three-mesh-bvh';import {glb,atlas,bb} from './lib.mjs';import {MeshoptSimplifier as S} from 'meshoptimizer';await S.ready;
import{fileURLToPath}from'node:url';const root=fileURLToPath(new URL('../',import.meta.url)),read=f=>fs.readFileSync(root+'content/'+f+'.txt','utf8').split(/\r?\n/).filter(l=>l.trim()&&l[0]!='#').map(l=>l.split('|'));
const base=n=>n.toLowerCase().replace(/\.[lr]$/,'').replace(/ \(2\)$/,'').replace(/\b(left|right)\b ?/g,'').replace(/ +/g,' ').trim();
const sideOf=(n,x)=>x?.side?({left:'L',right:'R'}[x.side]||''):/\bleft\b|\.l$/i.test(n)?'L':/\bright\b|\.r$/i.test(n)?'R':'';
const LA='live-anatomy-atlas/public/models/body-rest/';
const E=await glb('ecorche/model/ecorche.glb'),H=atlas(),ZB=[...await glb(LA+'bones.deep.glb'),...await glb(LA+'bones.outer.glb')],ZO=[...await glb(LA+'organs.deep.glb'),...await glb(LA+'organs.outer.glb')];
// Z-Anatomy → 共通座標: 体幹の骨の中心を対応させ、高さごとの補正量を求める
const ctr=p=>{const[a,b]=bb(p);return a.map((x,i)=>(x+b[i])/2)};
const zb=new Map(ZB.map(x=>[x.name.toLowerCase(),x])),cor=[];
for(const e of E){if(!/rib$|sternum|manubrium|sacrum|mandible/i.test(e.name))continue;const s=sideOf(e.name,e.x);const z=zb.get(base(e.name)+(s?'.'+s.toLowerCase():''));if(!z)continue;const a=ctr(e.pos),b=ctr(z.pos);cor.push([b[1],a[1]-b[1],a[2]-b[2]])}
if(cor.length<12)throw Error('位置合わせ用の骨が不足 '+cor.length);
const shift=y=>{let w=0,d=0,f=0;for(const[k,p,q]of cor){const g=Math.exp(-(((y-k)/.05)**2));w+=g;d+=g*p;f+=g*q}if(w<1e-6){const n=cor.reduce((a,b)=>Math.abs(b[0]-y)<Math.abs(a[0]-y)?b:a);return[n[1],n[2]]}return[d/w,f/w]};
console.log('補正',[.85,1,1.1,1.2,1.3,1.4,1.5].map(y=>y+':'+shift(y).map(v=>(v*1000).toFixed(0))).join(' '));
const zfix=p=>{const o=p.slice();for(let i=0;i<p.length;i+=3){const[d,f]=shift(p[i+1]);o[i+1]+=d;o[i+2]+=f}return o};
const hfix=p=>{const o=p.slice();for(let i=2;i<p.length;i+=3)o[i]+=.0207;return o};
const src=new Map(),add=(k,v)=>(src.get(k)||src.set(k,[]).get(k)).push(v);
for(const e of E)add('e:'+base(e.name),{...e,s:sideOf(e.name,e.x)});
for(const h of H)add('h:'+base(h.name),{name:h.name,s:sideOf(h.name),get:()=>{const g=h.get();return{pos:hfix(g.pos),idx:g.idx}}});
for(const z of ZO)add('z:'+base(z.name),{name:z.name,s:sideOf(z.name),get:()=>({pos:zfix(z.pos),idx:z.idx})});
// 個々の骨などの日本語名
const N=['first','second','third','fourth','fifth','sixth','seventh','eighth','ninth','tenth','eleventh','twelfth'],FG={thumb:'親指','index finger':'人差し指','middle finger':'中指','ring finger':'薬指','little finger':'小指','big toe':'足の親指','second toe':'足の人差し指','third toe':'足の中指','fourth toe':'足の薬指','little toe':'足の小指'};
const num=b=>N.findIndex(x=>b.includes(x+' '))+1;
const P={atlas:'環椎(第1頸椎・C1)',axis:'軸椎(第2頸椎・C2)',scaphoid:'舟状骨',lunate:'月状骨',triquetral:'三角骨',pisiform:'豆状骨',trapezium:'大菱形骨',trapezoid:'小菱形骨',capitate:'有頭骨',hamate:'有鈎骨','navicular bone of foot':'舟状骨','cuboid bone':'立方骨','medial cuneiform bone':'内側楔状骨','intermediate cuneiform bone':'中間楔状骨','lateral cuneiform bone':'外側楔状骨','xiphoid process':'剣状突起','body of sternum':'胸骨体',sclera:'強膜(白目)',cornea:'角膜','lateral nasal cartilage':'外側鼻軟骨','major alar cartilage':'大鼻翼軟骨','septal nasal cartilage':'鼻中隔軟骨',
'superior lobe of lung':'上葉','middle lobe of lung':'中葉','inferior lobe of lung':'下葉','ascending colon':'上行結腸','transverse colon':'横行結腸','descending colon':'下行結腸','sigmoid colon':'S状結腸',caecum:'盲腸','wall of ventricle':'心室','wall of atrium':'心房',midbrain:'中脳',pons:'橋','medulla oblongata':'延髄','thyroid cartilage':'甲状軟骨(喉仏)','cricoid cartilage':'輪状軟骨','arytenoid cartilage':'披裂軟骨',epiglottis:'喉頭蓋','angular gyrus':'角回(頭頂葉)','cingulate gyrus':'帯状回','inferior frontal gyrus':'下前頭回(前頭葉)','inferior temporal gyrus':'下側頭回(側頭葉)',insula:'島','fusiform gyrus':'紡錘状回','parahippocampal gyrus':'海馬傍回','middle frontal gyrus':'中前頭回(前頭葉)','middle temporal gyrus':'中側頭回(側頭葉)','occipital lobe':'後頭葉','orbital gyrus':'眼窩回(前頭葉)','postcentral gyrus':'中心後回(体性感覚野)','precentral gyrus':'中心前回(運動野)','superior frontal gyrus':'上前頭回(前頭葉)','superior parietal lobule':'上頭頂小葉(頭頂葉)','anterior part of superior temporal gyrus':'上側頭回 前部','posterior part of superior temporal gyrus':'上側頭回 後部','supramarginal gyrus':'縁上回(頭頂葉)',
'jejunum':'空腸',ileum:'回腸','ileocecal junction':'回盲部',gallbladder:'胆嚢','cystic duct':'胆嚢管','common hepatic duct':'総肝管','submandibular gland':'顎下腺','sublingual gland':'舌下腺','superior vena cava':'上大静脈','inferior vena cava':'下大静脈','ascending aorta':'上行大動脈','arch of aorta':'大動脈弓','descending aorta':'胸大動脈','descending thoracic aorta':'胸大動脈','abdominal aorta':'腹大動脈','pulmonary trunk':'肺動脈幹'};
function part(b){if(b==='intervertebral disk')return'椎間板 T12/L1';if(P[b])return P[b];let n=num(b),m;
 if(/^intervertebral/.test(b)){const a=/axis/.test(b)?'C2':(/cerv/.test(b)?'C':/thor/.test(b)?'T':'L')+n;const nx={C7:'T1',T12:'L1',L5:'S1'}[a]||a[0]+(+a.slice(1)+1);return`椎間板 ${a}/${nx}`}
 if(m=b.match(/(cervical|thoracic|lumbar) vertebra/)){const[k,j]={cervical:['C','頸椎'],thoracic:['T','胸椎'],lumbar:['L','腰椎']}[m[1]];return`第${n}${j}(${k}${n})`}
 if(/ rib$/.test(b))return`第${n}肋骨`;if(/costal cart/.test(b))return`第${n}肋軟骨`;if(/metacarpal/.test(b))return`第${n}中手骨`;if(/metatarsal/.test(b))return`第${n}中足骨`;
 if(m=b.match(/^(proximal|middle|distal) phalanx of (.*)$/))return FG[m[2]]+'の'+{proximal:'基節骨',middle:'中節骨',distal:'末節骨'}[m[1]];
 if(/tooth/.test(b)){const u=/upper/.test(b)?'上の':'下の';return u+(/canine/.test(b)?'犬歯':/premolar/.test(b)?`第${/first/.test(b)?1:2}小臼歯`:/molar/.test(b)?`第${/first/.test(b)?1:2}大臼歯`:/central/.test(b)?'中切歯':'側切歯')}
 if(/jejunum/.test(b))return'空腸';if(/ileum/.test(b))return'回腸';return''}
const partM={'humeral head of flexor carpi ulnaris':'上腕頭','ulnar head of flexor carpi ulnaris':'尺側頭','iliocostalis lumborum':'腰腸肋筋','iliocostalis thoracis':'胸腸肋筋','iliocostalis cervicis':'頸腸肋筋','longissimus thoracis':'胸最長筋','longissimus cervicis':'頸最長筋','longissimus capitis':'頭最長筋','semispinalis thoracis':'胸半棘筋','semispinalis cervicis':'頸半棘筋','semispinalis capitis':'頭半棘筋','scalenus anterior':'前斜角筋','scalenus medius':'中斜角筋','scalenus posterior':'後斜角筋','rhomboid major':'大菱形筋','rhomboid minor':'小菱形筋','splenius capitis':'頭板状筋','splenius cervicis':'頸板状筋',digastric:'顎二腹筋',mylohyoid:'顎舌骨筋',geniohyoid:'オトガイ舌骨筋',stylohyoid:'茎突舌骨筋',omohyoid:'肩甲舌骨筋',sternohyoid:'胸骨舌骨筋',sternothyroid:'胸骨甲状筋',thyrohyoid:'甲状舌骨筋','abductor pollicis brevis':'短母指外転筋','opponens pollicis':'母指対立筋','flexor pollicis brevis':'短母指屈筋','longus capitis':'頭長筋','obturator internus':'内閉鎖筋','gemellus superior':'上双子筋','gemellus inferior':'下双子筋','adductor magnus':'大内転筋','adductor minimus':'小内転筋','coccygeus':'尾骨筋','pubococcygeus':'恥骨尾骨筋','iliococcygeus':'腸骨尾骨筋',puborectalis:'恥骨直腸筋','obliquus capitis superior':'上頭斜筋','obliquus capitis inferior':'下頭斜筋','rectus capitis posterior major':'大後頭直筋','rectus capitis posterior minor':'小後頭直筋'};
// 頂点を結合し、形の誤差を抑えて面を減らす
function mesh(g,err,ratio){const{pos,idx,col}=g,m=new Map(),re=new Uint32Array(pos.length/3),p=[],c=[];
 for(let i=0;i<re.length;i++){const k=[0,1,2].map(j=>Math.round(pos[i*3+j]*1e4)),s=k.join();let v=m.get(s);if(v===undefined){v=m.size;m.set(s,v);p.push(...k.map(x=>x/1e4));if(col)c.push(col[i*3],col[i*3+1],col[i*3+2])}re[i]=v}
 let ix=[];for(let i=0;i<idx.length;i+=3){const a=re[idx[i]],b=re[idx[i+1]],d=re[idx[i+2]];if(a!==b&&b!==d&&a!==d)ix.push(a,b,d)}
 ix=new Uint32Array(ix);let P=new Float32Array(p),C=col&&new Float32Array(c);const t=Math.max(240,Math.floor(ix.length*ratio/3)*3);
 if(t<ix.length)ix=C?S.simplifyWithAttributes(ix,P,3,C,3,[.3,.3,.3],null,t,err,['ErrorAbsolute'])[0]:S.simplify(ix,P,3,t,err,['ErrorAbsolute'])[0];
 const map=new Map(),q=[],cc=[];ix=ix.map(i=>{let v=map.get(i);if(v===undefined){v=map.size;map.set(i,v);q.push(P[i*3],P[i*3+1],P[i*3+2]);if(C)cc.push(C[i*3],C[i*3+1],C[i*3+2])}return v});
 const n=new Float32Array(q.length);for(let i=0;i<ix.length;i+=3){const[a,b,d]=[ix[i]*3,ix[i+1]*3,ix[i+2]*3],u=[0,1,2].map(j=>q[b+j]-q[a+j]),w=[0,1,2].map(j=>q[d+j]-q[a+j]),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];for(const o of[a,b,d])for(let j=0;j<3;j++)n[o+j]+=x[j]}
 return{pos:q,idx:ix,nor:n,col:C?cc:null}}
function shade(){
 // 内臓のくぼみの陰(環境遮蔽)を頂点色に焼き込む
 const pos=[],idx=[];for(const{g}of out.organs){const b=pos.length/3;for(const v of g.pos)pos.push(v);for(const i of g.idx)idx.push(i+b)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(pos),3));geo.setIndex(idx);const bvh=new MeshBVH(geo),ray=new T.Ray(),dirs=Array.from({length:40},(_,i)=>{const y=1-(i+.5)/20,t=i*2.399963,q=Math.sqrt(1-y*y);return new T.Vector3(q*Math.cos(t),y,q*Math.sin(t))}),nn=new T.Vector3();
 for(const{g}of out.organs){const n=g.pos.length/3;g.col=new Float32Array(n*3);for(let i=0;i<n;i++){nn.set(g.nor[i*3],g.nor[i*3+1],g.nor[i*3+2]).normalize();let o=0,w=0;for(const d of dirs){const k=d.dot(nn);if(k<.08)continue;w+=k;ray.origin.set(g.pos[i*3],g.pos[i*3+1],g.pos[i*3+2]).addScaledVector(nn,.0007);ray.direction.copy(d);const h=bvh.raycastFirst(ray,T.DoubleSide,0,.035);if(h)o+=k*(1-h.distance/.035)}const a=w>0?1-.85*o/w:1;g.col[i*3]=g.col[i*3+1]=g.col[i*3+2]=Math.max(.1,a)}}}
function writeGLB(file,list){const bufs=[];let off=0;const j={asset:{version:'2.0',generator:'jintai-atlas',copyright:'BodyParts3D (c) DBCLS CC BY 4.0; Z-Anatomy, Ecorche CC BY-SA 4.0'},extensionsUsed:['KHR_mesh_quantization'],extensionsRequired:['KHR_mesh_quantization'],scene:0,scenes:[{nodes:[0]}],nodes:[{name:'root',scale:[1e-4,1e-4,1e-4],children:[]}],meshes:[],accessors:[],bufferViews:[],buffers:[]};
 const view=(a,stride,target)=>{const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),pad=(4-b.length%4)%4;j.bufferViews.push({buffer:0,byteOffset:off,byteLength:b.length,...(stride&&{byteStride:stride}),target});bufs.push(b,Buffer.alloc(pad));off+=b.length+pad;return j.bufferViews.length-1};
 const acc=o=>j.accessors.push(o)-1;let tri=0;
 for(const{g,x}of list){const n=g.pos.length/3,p=new Int16Array(n*4),r=new Int8Array(n*4),lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];tri+=g.idx.length/3;
  for(let i=0;i<n;i++){const l=Math.hypot(g.nor[i*3],g.nor[i*3+1],g.nor[i*3+2])||1;for(let k=0;k<3;k++){const v=Math.round(g.pos[i*3+k]*1e4);p[i*4+k]=v;lo[k]=Math.min(lo[k],v);hi[k]=Math.max(hi[k],v);r[i*4+k]=Math.round(g.nor[i*3+k]/l*127)}}
  const at={POSITION:acc({bufferView:view(p,8,34962),componentType:5122,count:n,type:'VEC3',min:lo,max:hi}),NORMAL:acc({bufferView:view(r,4,34962),componentType:5120,normalized:true,count:n,type:'VEC3'})};
  if(g.col){const c=new Uint8Array(n*4).fill(255);for(let i=0;i<n;i++)for(let k=0;k<3;k++)c[i*4+k]=Math.round(g.col[i*3+k]*255);at.COLOR_0=acc({bufferView:view(c,4,34962),componentType:5121,normalized:true,count:n,type:'VEC4'})}
  const big=n>65535,ix=big?new Uint32Array(g.idx):new Uint16Array(g.idx);
  j.meshes.push({primitives:[{attributes:at,indices:acc({bufferView:view(ix,0,34963),componentType:big?5125:5123,count:ix.length,type:'SCALAR'})}]});j.nodes[0].children.push(j.nodes.push({mesh:j.meshes.length-1,name:x.c+'_'+(x.s||'M')+'_'+j.meshes.length,extras:x})-1)}
 j.buffers.push({byteLength:off});let js=Buffer.from(JSON.stringify(j));js=Buffer.concat([js,Buffer.alloc((4-js.length%4)%4,32)]);const h=Buffer.alloc(20);h.write('glTF');h.writeUInt32LE(2,4);h.writeUInt32LE(28+js.length+off,8);h.writeUInt32LE(js.length,12);h.write('JSON',16);const b=Buffer.alloc(8);b.writeUInt32LE(off,0);b.write('BIN\0',4);
 fs.writeFileSync(root+'public/'+file,Buffer.concat([h,js,b,...bufs]));console.log(file,list.length+'個',Math.round(tri)+'面',((28+js.length+off)/1e6).toFixed(2)+'MB')}
const out={bones:[],muscles:[],organs:[]},used=new Set(),miss=[];
function take(c,names,kind,pl){const F={muscle:['e:','h:'],bone:['e:','h:'],organ:['h:','e:']}[kind],nm=names.split(',').map(s=>s.trim());
 for(let n of nm){const b=base(n.replace(/^z:/,'')),keys=n.startsWith('z:')?['z:'+b]:F.map(f=>f+b),k=keys.find(k=>src.has(k));if(!k){miss.push(c+' ← '+n);continue}
  if(/^z:/.test(n)&&/lobe of/.test(n)){}
  for(const s of src.get(k)){if(/^lung/.test(c)&&s.s!==c[4])continue;if(used.has(s))continue;used.add(s);const g=s.get?s.get():s;
   const L=kind==='bone'?'bone':kind==='organ'?(c==='eye'||c==='ear'?'face':'organ'):s.x?.layer==='superficial muscles'?'sup':'deep';
   if(['external oblique','internal oblique','transversus abdominis'].includes(b)){ // 腹直筋を覆う腱膜の部分を外し、腹直筋を見て触れるようにする
    const w={};for(const r of src.get('e:rectus abdominis'))for(let i=0;i<r.pos.length;i+=3){const k=Math.round(r.pos[i+1]*50);w[k]=Math.max(w[k]||0,Math.abs(r.pos[i]))}
    const ks=Object.keys(w).map(Number),lo=Math.min(...ks),hi=Math.max(...ks),at=k=>w[Math.min(hi,Math.max(lo,k))]??0,sm=k=>(at(k-1)+at(k)*2+at(k+1))/4;
    // 境界線の内側か外側か。三角形を境界線で切り分け、切り口をなめらかにする
    const F=(x,y)=>{const k=y*50,i=Math.floor(k);if(k<lo-1||k>hi+1)return 1;return Math.abs(x)-(sm(i)+(sm(i+1)-sm(i))*(k-i))+.004};
    const p=[...g.pos],c=g.col?[...g.col]:null,ix=[],cut=new Map(),fv=i=>F(p[i*3],p[i*3+1]),mid=(a,b)=>{const k=a<b?a+'_'+b:b+'_'+a;if(cut.has(k))return cut.get(k);const t=fv(a)/(fv(a)-fv(b)),n=p.length/3;for(let j=0;j<3;j++){p.push(p[a*3+j]+(p[b*3+j]-p[a*3+j])*t);if(c)c.push(c[a*3+j]+(c[b*3+j]-c[a*3+j])*t)}cut.set(k,n);return n};
    for(let i=0;i<g.idx.length;i+=3){const t=[g.idx[i],g.idx[i+1],g.idx[i+2]],q=[];for(let j=0;j<3;j++){const a=t[j],b=t[(j+1)%3],A=fv(a)>0,Bb=fv(b)>0;if(A)q.push(a);if(A!==Bb)q.push(mid(a,b))}for(let j=2;j<q.length;j++)ix.push(q[0],q[j-1],q[j])}
    g.pos=new Float32Array(p);if(c)g.col=new Float32Array(c);g.idx=new Uint32Array(ix)}
   const G=mesh(g,kind==='organ'?.0002:.0001,kind==='organ'?.75:b.includes('intercostal')?.5:1);
   const sd=/^lung|heart|bronchi|aorta|venacava|pulmart|smallint/.test(c)?'':s.s;
   out[kind==='bone'?'bones':kind==='muscle'?'muscles':'organs'].push({g:G,x:{c,s:sd,l:L,p:(kind==='muscle'?partM[b]:part(b))||undefined}})}}}
const M=read('muscles'),B=read('bones'),O=read('organs'),X=read('exercises');
for(const r of M)take(r[0],r[1],'muscle');for(const r of B)take(r[0],r[1],'bone');for(const r of O)take(r[0],r[1],'organ');
// 色情報のない部位には、同じ種類の平均色を付ける
for(const l of[out.bones,out.muscles]){const avg=f=>{const t=[0,0,0];let n=0;for(const o of l)if(o.g.col&&f(o))for(let i=0;i<o.g.col.length;i++){t[i%3]+=o.g.col[i];n+=i%3==0}return t.map(v=>v/n)};const all=avg(()=>true);for(const o of l)if(!o.g.col){const same=l.some(q=>q.g.col&&q.x.c===o.x.c),c=same?avg(q=>q.x.c===o.x.c):all;console.log('平均色',o.x.c,c.map(v=>v.toFixed(2)).join());o.g.tmp=Array.from({length:o.g.pos.length},(_,i)=>c[i%3])}for(const o of l)if(o.g.tmp)o.g.col=o.g.tmp}
shade();
// 目と耳は筋肉の表示でも使うので、最初に読む bones.glb に入れる。organs.glb は必要になってから読む
const face=out.organs.filter(o=>o.x.l==='face'),inner=out.organs.filter(o=>o.x.l!=='face');writeGLB('bones.glb',[...out.bones,...face]);writeGLB('muscles.glb',out.muscles);writeGLB('organs.glb',inner);
console.log('見つからない:',miss);console.log('ecorche未使用:',[...src].filter(([k,v])=>k[0]=='e'&&v.some(s=>!used.has(s))).map(x=>x[0]));
const ids=new Set([...M,...B,...O].map(r=>r[0]));if(ids.size!==M.length+B.length+O.length)console.log('ID重複あり');
const bid=new Set(B.map(r=>r[0])),ex=new Set(X.map(r=>r[0]));const chk=(l,s,w)=>l.forEach(x=>s.has(x)||console.log('不明な参照',w,x));
const sp=s=>(s||'').split(' ').filter(Boolean),st=s=>s.split(';').map(x=>{const i=x.indexOf(':');return[x.slice(0,i),x.slice(i+1)]});
const en=s=>s.split(',').map(x=>x.replace(/^z:/,'')).filter((x,i,a)=>a.indexOf(x)===i);
const data={part:inner.filter(o=>o.x.p).map(({x})=>({c:x.c,p:x.p,s:x.s||''})),size:Object.fromEntries(['muscles','bones','organs'].map(f=>[f,fs.statSync(root+'public/'+f+'.glb').size])),ex:X.map(r=>({id:r[0],n:r[1],k:r[2],w:r[3],h:r[4],t:r[5]})),
muscle:M.map(r=>{const[a,b]=(r[12]||'').split('/').map(sp);chk([...a,...(b||[])],ex,r[0]);chk([...sp(r[13]),...sp(r[14])],bid,r[0]);return{id:r[0],en:en(r[1]),n:r[2],k:r[3],r:r[4],g:r[5],o:r[6],i:r[7],v:r[8],a:r[9],d:r[10],h:r[11],e1:a,e2:b||[],bo:sp(r[13]),bi:sp(r[14])}}),
bone:B.map(r=>({id:r[0],en:en(r[1]),n:r[2],k:r[3],r:r[4],a:r[5],st:st(r[6]),j:r[7],h:r[8]})),
organ:O.map(r=>({id:r[0],en:en(r[1]),n:r[2],k:r[3],r:r[4],g:r[5],a:r[6],d:r[7],st:st(r[8]),z:r[9],h:r[10]}))};
fs.writeFileSync(root+'public/data.json',JSON.stringify(data));console.log('data',M.length,B.length,O.length,X.length);
