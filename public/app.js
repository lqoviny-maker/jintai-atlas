import{makeRuby}from'./ruby.js';import{MOVES,GROUPS,GN}from'./moves.js';import{NB,bind,bake,acts,solve}from'./rig.js';
let RB,N=s=>esc(s),X=s=>esc(s); // N: 名称、X: 説明文
import*as T from'three';import{OrbitControls}from'./vendor/OrbitControls.js';import{GLTFLoader}from'./vendor/GLTFLoader.js';
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';'),slow=matchMedia('(prefers-reduced-motion:reduce)').matches;
const REG={head:'頭・顔',neck:'首',shoulder:'肩',chest:'胸',back:'背中・腰',abdomen:'お腹',arm:'上腕',forearm:'前腕',hand:'手',hip:'お尻・骨盤',thigh:'太もも',leg:'すね・ふくらはぎ',foot:'足'};
// 日常のことば → 正式名称で検索
const ALIAS={ふくらはぎ:['gastromed','gastrolat','soleus','achilles'],二の腕:['triclong','triclat','tricmed'],力こぶ:['bicepslong','bicepsshort','brachialis'],腹筋:['rectus','extob','intob','transab'],背筋:['lats','longiss','iliocost','spinalis','traplow'],胸筋:['pecup','pecmid','peclow','pecmin'],お尻:['glutmax','glutmed','glutmin','piriformis'],もも裏:['bflong','bfshort','semiten','semimem'],太もも:['rectfem','vastlat','vastmed','vastint','bflong','semiten','semimem','addmag','femur'],もも前:['rectfem','vastlat','vastmed','vastint'],内もも:['addlong','addbrev','addmag','gracilis','pectineus'],すね:['tibia','tibant','fibula'],肩こり:['trapup','levscap','rhomboid'],腰痛:['multifidus','ql','longiss','psoas','transab','lumbar'],猫背:['rhomboid','trapmid','traplow','deltrear'],くびれ:['extob','intob','transab'],土踏まず:['tibpost','abdhal','fdb','tarsal'],膝:['patella','femur','tibia','popliteus','vastmed'],ひざ:['patella','femur','tibia','popliteus','vastmed'],肘:['humerus','ulna','radius','anconeus'],足首:['talus','tibia','fibula','fiblong','tibant'],手首:['carpal','radius','fcr','ecrl'],インナーマッスル:['supraspin','infraspin','teresmin','subscap','multifidus','transab','psoas','iliacus','deepneck'],腸腰筋:['psoas','iliacus'],背骨:['cervical','thoracic','lumbar','sacrum','disc'],頭蓋骨:['frontal','parietal','temporal','occipital','sphenoid','mandible'],腸:['smallint','colon','duodenum','rectum'],肺:['lungR','lungL'],脳:['cerebrum','cerebellum','brainstem'],足:['tibant','gastromed','soleus','abdhal','fdb','calcaneus','metatarsal','phalfoot'],肩:['deltfront','deltmid','deltrear','trapup','supraspin','scapula'],首:['scm','scalene','deepneck','cervical']};
let lit=null,mv=null,qz=null; // lit: 光らせる筋肉、mv: 再生中の動き、qz: クイズ
let D,byId={},exId={},meshes=[],mode='sup',sel=null,focus=false,exSel=null,hidden=[],tab='muscle',reg='',ready=new Set();

// ───── 3D ─────
const cv=$('cv'),R=new T.WebGLRenderer({canvas:cv,antialias:false});R.setPixelRatio(Math.min(devicePixelRatio,2));
const S=new T.Scene(),cam=new T.PerspectiveCamera(28,1,.01,30),root=new T.Group();S.add(root);
S.add(cam);
const C=new OrbitControls(cam,cv);Object.assign(C,{enableDamping:!slow,dampingFactor:.12,zoomToCursor:true,minDistance:.05,maxDistance:14,rotateSpeed:.9,zoomSpeed:1.1});
// 描画は2層。「しっかり描く層」(骨・選んだ部位)と「透ける層」(筋肉など)を別々に描き、最後に重ねて輪郭線を引く
const hex=h=>{const n=parseInt(h.slice(1),16);return[n>>16&255,n>>8&255,n&255].map(v=>v/255)};
const VS=`in vec4 color,aI,aW;uniform mat4 uB[31];uniform float uM;out vec3 vN,vV;out float vA,vPale;uniform float uK;void main(){vec4 p=modelViewMatrix*vec4(position,1.);vN=normalMatrix*normal;if(uM>.5){mat4 b=uB[int(aI.x)]*aW.x+uB[int(aI.y)]*aW.y+uB[int(aI.z)]*aW.z+uB[int(aI.w)]*aW.w;p=viewMatrix*b*modelMatrix*vec4(position,1.);mat3 v=mat3(viewMatrix);vN=v*mat3(b)*transpose(v)*vN;}vV=-p.xyz;vPale=uK<.5?smoothstep(.34,.6,color.g/max(color.r,.004)):0.;vA=uK>1.5?color.g:1.;gl_Position=projectionMatrix*p;}`;
const FS=`precision highp float;in vec3 vN,vV;in float vA,vPale;layout(location=0) out vec4 oC;layout(location=1) out vec4 oI;uniform vec3 uC,uI;uniform float uK,uG,uS;
void main(){vec3 N=normalize(vN),V=normalize(vV);if(!gl_FrontFacing)N=-N;float nv=max(0.,dot(N,V)),l=dot(N,normalize(vec3(-.5,.62,.6)));
 vec3 c=mix(uC,vec3(.90,.80,.68),vPale*(1.-uS)*.85);
 // なめらかな陰影: 主光、空からの光、ふちの落ち込み、弱いつや
 float d=smoothstep(-.35,1.,l),sky=.5+.5*N.y;vec3 o=c*(mix(vec3(.30,.25,.30),vec3(1.10,1.05,1.),d)+vec3(.05,.07,.10)*sky);
 vec3 Hh=normalize(normalize(vec3(-.5,.62,.6))+V);float sp=pow(max(0.,dot(N,Hh)),26.);o+=vec3(1.,.93,.86)*sp*mix(.17,.07,step(.5,uK));
 o*=mix(.58,1.,smoothstep(0.,.65,nv));o*=mix(.55,1.,smoothstep(.1,.75,vA));
 float a=mix(1.,.07+.75*pow(1.-nv,2.2),smoothstep(0.,1.,uG));o=mix(o,mix(vec3(.16,.50,.86),vec3(.62,.93,1.),pow(1.-nv,1.6)),smoothstep(.3,1.,uG));
 oC=vec4(o,a);oI=vec4(uI.xy,uS,1.);}`;
const bones=Array.from({length:NB},()=>new T.Matrix4()),uB={value:bones},uM={value:0};
let mid=0;const newMat=()=>{const i=++mid;return new T.ShaderMaterial({glslVersion:T.GLSL3,vertexShader:VS,fragmentShader:FS,side:T.DoubleSide,blending:T.NoBlending,uniforms:{uC:{value:new T.Vector3()},uI:{value:new T.Vector3((i*.61803)%1*.9+.1,(i*.75488)%1*.9+.1,0)},uK:{value:0},uG:{value:0},uS:{value:0},uB,uM}})};
const mkRT=()=>{const t=new T.WebGLRenderTarget(4,4,{count:2,samples:4,depthTexture:new T.DepthTexture(4,4,T.UnsignedIntType)});for(const x of t.textures){x.minFilter=x.magFilter=T.LinearFilter;x.generateMipmaps=false}return t},A=mkRT(),G=mkRT();
const post=new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,uniforms:{a:{value:A.textures[0]},ai:{value:A.textures[1]},ad:{value:A.depthTexture},g:{value:G.textures[0]},gi:{value:G.textures[1]},gd:{value:G.depthTexture},px:{value:new T.Vector2()},nf:{value:new T.Vector2()},ctr:{value:new T.Vector2()},asp:{value:1},uG:{value:0}},
vertexShader:`out vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
fragmentShader:`precision highp float;in vec2 u;out vec4 o;uniform sampler2D a,ai,g,gi;uniform highp sampler2D ad,gd;uniform vec2 px,nf,ctr;uniform float asp,uG;
float lin(float d){return nf.x*nf.y/(nf.y-d*(nf.y-nf.x));}
// 隣の画素と「部位の番号」か奥行きが違うところに線を引く
vec2 edge(sampler2D t,highp sampler2D dt,vec2 r,float gap){vec4 c=texture(t,u);float z=lin(texture(dt,u).r),e=0.,s=0.,n0=0.,sp=0.;vec4 f=texture(t,u+vec2(r.x,0.));for(int i=0;i<8;i++){float k=float(i)*.785398;vec2 q=u+vec2(cos(k),sin(k))*r;vec4 n=texture(t,q);vec2 d=abs(n.xy-c.xy),h=abs(n.xy-f.xy);sp=max(sp,max(max(h.x,h.y),abs(n.a-f.a)));n0+=max(smoothstep(.02,.16,max(max(d.x,d.y),abs(n.a-c.a))),smoothstep(gap,gap*2.,abs(lin(texture(dt,q).r)-z)));s=max(s,abs(texture(t,u+vec2(cos(k),sin(k))*r*1.9).z-c.z));}e=smoothstep(1.9,3.2,n0)*(1.-step(7.,n0)*(1.-step(.05,sp)));return vec2(e,s);}
float crease(highp sampler2D dt,float z){float R=.016/z,o=0.;float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283;for(int i=0;i<12;i++){float k=float(i)*2.4+j,m=sqrt((float(i)+.5)/12.);vec2 w=vec2(cos(k),sin(k))*m*R*vec2(1./asp,1.)*1.9;float a=z-lin(texture(dt,u+w).r),b=z-lin(texture(dt,u-w).r);o+=clamp((a+b)*.5/.006,0.,1.)*(1.-smoothstep(.02,.06,max(a,b)));}return 1.-.6*clamp(o/12.*1.6,0.,1.);}
void main(){vec2 q=(u-ctr)*vec2(asp,1.);vec3 bg=mix(vec3(.13,.20,.27),vec3(.03,.05,.08),smoothstep(0.,.75,length(q)));
 float zc=lin(min(texture(ad,u).r,texture(gd,u).r)),gap,mm=px.y*zc*.6,ink=mix(1.,.42,smoothstep(.0009,.0028,mm));gap=max(.006,mm*9.);
 vec4 A=texture(a,u),Ai=texture(ai,u);vec2 e=edge(ai,ad,px,gap);vec3 c=mix(bg,A.rgb/max(Ai.a,.001)*(Ai.a>.01?crease(ad,lin(texture(ad,u).r)):1.),Ai.a);
 c=mix(c,c*vec3(.34,.24,.25),e.x*.62*ink*max(Ai.a,.35));c=mix(c,vec3(1.,.99,.9),smoothstep(.3,.8,e.y));
 vec4 B=texture(g,u),Bi=texture(gi,u);float front=step(texture(gd,u).r,texture(ad,u).r+1e-7);
 if(Bi.a>.001){vec3 b=B.rgb/Bi.a*mix(crease(gd,lin(texture(gd,u).r)),1.,uG);float al=clamp(B.a,0.,1.);c=mix(c,b,al*front);}
 float ge=edge(gi,gd,px,gap).x*mix(front,1.,step(.999,texture(gd,u).r));
 vec3 lc=mix(c*vec3(.34,.24,.25),vec3(.42,.82,1.),smoothstep(.45,.95,uG));c=mix(c,lc,ge*mix(.62*ink,.42,smoothstep(0.,.9,uG)));
 o=vec4(c,1.);}`});
cv.addEventListener('webglcontextrestored',()=>setTimeout(()=>{for(const t of[A,G]){t.dispose();t.depthTexture.dispose()}R.setClearColor(0,0);size();paint();if(mv)mv.drawn=-1;draw()}));
const PS=new T.Scene(),PC=new T.OrthographicCamera(-1,1,1,-1,0,1);{const m=new T.Mesh(new T.PlaneGeometry(2,2),post);m.frustumCulled=false;PS.add(m)}
const db=new T.Vector2();R.autoClear=true;R.setClearColor(0,0);
function render(){R.getDrawingBufferSize(db);if(A.width!==db.x||A.height!==db.y){A.setSize(db.x,db.y);G.setSize(db.x,db.y)}
 cam.layers.set(1);R.setRenderTarget(A);R.clear();R.render(S,cam);cam.layers.set(2);R.setRenderTarget(G);R.clear();R.render(S,cam);R.setRenderTarget(null);
 const u=post.uniforms,w=Math.max(1,.8*pr);u.px.value.set(w/db.x,w/db.y);u.nf.value.set(cam.near,cam.far);u.asp.value=W/H;u.ctr.value.set((W-pad.r)/2/W,1-(H-pad.b)*.42/H);R.render(PS,PC)}
const ORG={cerebrum:'#e3b3a6',cerebellum:'#cf8f86',brainstem:'#ecd0b4',eye:'#f7f3ec',ear:'#d9a98c',parotid:'#e0b27e',submand:'#e0b27e',tongue:'#d3706c',larynx:'#d8d9c8',thyroid:'#b8504c',trachea:'#cfe0db',bronchi:'#bcd4cf',lungR:'#e79c9a',lungL:'#e79c9a',heart:'#b92f2f',aorta:'#de4438',pulmart:'#5b7fc7',venacava:'#4668b3',thymus:'#e6c69a',esophagus:'#c9816d',stomach:'#e08f77',liver:'#8d3a2c',gallbladder:'#5f9a55',pancreas:'#ecc07d',spleen:'#7d3550',duodenum:'#e3a27f',smallint:'#eeb598',appendix:'#d97b62',colon:'#cf8a6c',rectum:'#b86a58',kidney:'#99402f',adrenal:'#e6b355',ureter:'#ead58c',bladder:'#e8c98f',prostate:'#c98877'};
// 隣り合う筋肉どうしは、少し違う赤にして境目を見やすくする
const REDS=['#b8453c','#a23a36','#c25a4a','#ad4442','#96332f','#bd5044','#c96a57'],tone={};
function tint(){const by={};for(const o of meshes)if((o.userData.l==='sup'||o.userData.l==='deep')&&o.userData.s!=='R')(by[o.userData.c]??=[]).push(new T.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).expandByScalar(-.002));
 const k=Object.keys(by),size=b=>b.reduce((t,x)=>t+x.getSize(v3()).length(),0);k.sort((x,y)=>size(by[y])-size(by[x]));for(const c of k){const n=REDS.map(()=>0);for(const d of k)if(d in tone&&by[c].some(x=>by[d].some(y=>x.intersectsBox(y))))n[tone[d]]++;let h=0;for(const ch of c)h=(h*31+ch.charCodeAt(0))%997;let best=0,bv=1e9;REDS.forEach((_,i)=>{const v=n[i]*10+(i+h)%7;if(v<bv){bv=v;best=i}});tone[c]=best}}
const COL={hi:'#f2c230',hi2:'#e8935a',o:'#ff7350',i:'#4aa8ff'};
const nat=o=>{const u=o.userData;return u.l==='organ'||u.l==='face'?ORG[u.c]||'#dd9999':u.l==='bone'?(u.c==='teeth'?'#fffdf4':/^(disc|costalcart|nasalcart)$/.test(u.c)?'#c3d3d2':'#e9dcc2'):/筋膜|靱帯|腱/.test(byId[u.c]?.g||'')?'#dcc0a0':REDS[tone[u.c]??0]};
let see=0,touched=false;const setSee=(v,user)=>{see=v;if(user)touched=true;$('see').value=Math.round(v*100);$('see').style.setProperty('--v',v*100+'%')};
let need=2;const draw=()=>{need=Math.max(need,2)};
// 遅い端末では、動かしている間だけ解像度を下げ、止まったら高精細で描き直す
const full=Math.min(devicePixelRatio,2);let pr=full,low=full,last=0,slowN=0,idle=0;const setPR=v=>{if(v!==pr){pr=v;R.setPixelRatio(v)}};C.addEventListener('change',draw);

const isPart=o=>o.userData.p&&(byId[o.userData.c]?.t!=='muscle'),match=(o,s)=>o.userData.c===s.id&&(!s.s||!o.userData.s||o.userData.s===s.s)&&(!s.p||o.userData.p===s.p);
function vis(o){const l=o.userData.l;return mode==='sup'?l!=='organ':mode==='deep'?l==='deep'||l==='bone':mode==='bone'?l==='bone':l==='organ'||l==='bone'||o.userData.c==='eye'}
function paint(){const it=sel&&byId[sel.id],pr=exSel&&new Set(lit?lit.a:D.muscle.filter(m=>m.e1.includes(exSel)).map(m=>m.id)),se=exSel&&new Set(lit?lit.b:D.muscle.filter(m=>m.e2.includes(exSel)).map(m=>m.id));if(mv){draw();return}
 const mus=l=>l==='sup'||l==='deep';
 for(const o of meshes){const u=o.userData,l=u.l;let v=vis(o)&&!hidden.includes(o),c=nat(o),g=mus(l)?see:0,hl=0;
  if(mode==='organ'&&l==='bone')g=1;
  if(exSel){v=l==='bone'||mus(l);if(pr.has(u.c)){c=COL.hi;g=0;hl=1}else if(se.has(u.c)){c=COL.hi2;g=0}else if(mus(l)){v=l==='sup';g=1}}
  else if(sel){const me=match(o,sel);if(me){c=COL.hi;v=true;g=0;hl=1}
   else if(focus){if(it.t==='muscle'){v=(l==='bone'||l==='sup')&&!hidden.includes(o);if(mus(l))g=1;const near=!u.s||!sel.s||u.s===sel.s;if(near&&it.bo.includes(u.c))c=COL.o;else if(near&&it.bi.includes(u.c))c=COL.i}
    else{v=l==='bone'||it.t==='organ'&&l==='organ';g=1}}}
  o.visible=v;u.solid=g<.85;const m=o.material.uniforms;m.uC.value.set(...hex(c));m.uK.value=mus(l)?0:l==='bone'?1:2;m.uG.value=g;m.uS.value=hl;o.layers.set(g>.001?2:1)}
 post.uniforms.uG.value=exSel||focus||mode==='organ'?1:see;$('seebox').hidden=!(mode==='sup'||mode==='deep')||!!exSel||focus;document.body.classList.toggle('nosee',$('seebox').hidden);
 $('undo').hidden=!hidden.length;document.querySelectorAll('#layers button').forEach(b=>b.setAttribute('aria-pressed',!exSel&&b.dataset.m===mode));draw()}

// 解説パネルに隠れない範囲の中央へモデルを置く
let W=1,H=1,pad={r:0,b:0};const MOB=matchMedia('(max-width:860px),(min-width:600px) and (max-height:500px) and (orientation:landscape)'),LAND=matchMedia('(min-width:600px) and (max-height:500px) and (orientation:landscape)'),wide=()=>!MOB.matches,land=()=>LAND.matches;
function size(){W=Math.max(1,$('stage').clientWidth);H=Math.max(1,$('stage').clientHeight);R.setSize(W,H,false);const sh=$('sheet').getBoundingClientRect();pad=wide()?{r:sh.width,b:52,t:20}:{r:0,b:Math.min(sheetH(),H*.6)+(mv?112:sec==='look'?(!exSel&&!focus&&(mode==='sup'||mode==='deep')?108:62):14),t:mv?(land()?56:84):14};{const m=Math.max(0,H-120),n=pad.b+pad.t;if(n>m){pad.b*=m/n;pad.t*=m/n}}if(wide()&&mv)Object.assign(pad,{b:128,t:84});cam.aspect=W/H;cam.setViewOffset(W,H,pad.r/2,(pad.b-pad.t)/2,W,H);cam.updateProjectionMatrix();draw()}
let fly=null;const box=new T.Box3(),v3=()=>new T.Vector3();
function go(b,dir,k=1.25){if(!b||b.isEmpty())return;const c=b.getCenter(v3()),s=b.getSize(v3()),d=(dir||cam.position.clone().sub(C.target)).clone().normalize(),t=Math.tan(cam.fov*Math.PI/360),h=Math.max(s.y,.05),w=Math.max(Math.abs(d.z)*s.x+Math.abs(d.x)*s.z,.05);
 const dist=Math.max(h*k/(2*t*(H-pad.b-pad.t)/H),w*k/(2*t*(W-pad.r)/H))+Math.min(s.x,s.z)/2;const p1=c.clone().addScaledVector(d,dist);
 if(slow){cam.position.copy(p1);C.target.copy(c);C.update();draw();return}
 // 体を突き抜けないよう、注視点からの角度と距離で補間
 const a=new T.Spherical().setFromVector3(cam.position.clone().sub(C.target)),z=new T.Spherical().setFromVector3(p1.clone().sub(c));let dt=z.theta-a.theta;dt=Math.atan2(Math.sin(dt),Math.cos(dt));fly={t:performance.now(),a,z,dt,c0:C.target.clone(),c1:c}}
const DIR={front:[0,.02,1],back:[0,.02,-1],side:[1,.02,0]};const dirv=n=>new T.Vector3(...DIR[n]);
const whole=()=>new T.Box3(new T.Vector3(-.36,0,-.1),new T.Vector3(.36,1.72,.1));
const picked=s=>meshes.filter(o=>match(o,s));
const boxOf=l=>{const b=new T.Box3();l.forEach(o=>b.union(box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)));return b};
// その部位が体の軸のどちら側にあるかで、見る向きを決める
const BACKB=['scapula','occipital','sacrum','cervical','thoracic','lumbar','disc','calcaneus'];
function facing(s){const X=byId[s.id],q=s.s==='L'?1:s.s==='R'?-1:0,F=z=>new T.Vector3(q*.35,.06,z).normalize();
 if(X.t==='bone')return['parietal','temporal','ribs','teeth'].includes(X.id)?new T.Vector3(q||.6,.1,.6).normalize():X.id==='talus'?new T.Vector3(q,.3,.6).normalize():F(BACKB.includes(X.id)?-1:1);
 if(/腸腰筋|大腿四頭筋|大胸筋|首の深層筋|呼吸筋/.test(X.g)&&X.id!=='suboccip')return F(1);if(/下腿三頭筋|ハムストリングス|膝裏|起立筋|背中の|腰の深層|外旋六筋|^腱$|筋膜$|肩甲骨の筋/.test(X.g)&&X.r!=='chest'||['glutmax','suboccip'].includes(X.id))return F(-1);
 if(/足裏/.test(X.g))return new T.Vector3(q*.3,-1,.35).normalize();
const c=boxOf(picked(s)).getCenter(v3()),a=v3();let n=0;for(const o of meshes){if(o.userData.l==='organ')continue;const p=o.userData.ctr;if(Math.abs(p.y-c.y)<.07&&Math.hypot(p.x-c.x,p.z-c.z)<.16){a.add(p);n++}}
 const t=byId[s.id].t;if(t==='organ'&&s.id!=='kidney')return dirv('front');if(!n)return dirv('front');a.divideScalar(n);const d=c.clone().sub(a);d.y=0;if(['back','hip'].includes(byId[s.id].r)&&Math.abs(d.z)<.02&&t!=='bone')d.z-=.03;if(s.id==='kidney')d.set(0,0,-1);if(d.length()<.008)return dirv('front');d.normalize();d.y=.05;return d}

const ray=new T.Raycaster();
// 選んだ筋肉が、見る向きからほとんど隠れているか(24点で確かめる)
function covered(s){const me=picked(s),d=facing(s).normalize(),others=meshes.filter(o=>o.visible&&!me.includes(o)&&o.userData.l==='sup');let see=0,n=0;const p=v3(),nn=v3();
 for(const o of me){const P=o.geometry.attributes.position,N=o.geometry.attributes.normal,st=Math.max(1,Math.floor(P.count/60));for(let i=0;i<P.count;i+=st){nn.fromBufferAttribute(N,i);if(nn.dot(d)<.3)continue;p.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);ray.set(p.addScaledVector(d,.0015),d);n++;if(!ray.intersectObjects(others,false).length)see++}}
 return n>0&&see/n<.3}
function hit(x,y,test){const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),cam);return ray.intersectObjects(meshes.filter(test),false)[0]}
const solid=o=>o.visible&&o.userData.solid;ray.layers.enableAll();
const down=new Map();let tap=null;
cv.addEventListener('pointerdown',e=>{down.set(e.pointerId,1);fly=null;tap=down.size===1?{x:e.clientX,y:e.clientY,t:e.timeStamp}:null});
addEventListener('pointerup',e=>{down.delete(e.pointerId);if(!tap||e.target!==cv)return;const p=tap;tap=null;if(Math.hypot(e.clientX-p.x,e.clientY-p.y)<9&&e.timeStamp-p.t<600)touch(e.clientX,e.clientY)});
addEventListener('pointercancel',e=>{down.delete(e.pointerId);tap=null});
function touch(x,y){if(mv)return touchMove(x,y);
 const h=hit(x,y,solid);if(!h){if(qz)return;if(sel&&!focus){sel=null;paint();home()}return}
 if(exSel){exSel=null;mode=h.object.userData.l==='bone'?'bone':'sup'}if(qz)return answer(h.object.userData);pick(h.object)}
function pick(o){pend=null;if(!sel)mark();const u=o.userData;sel={id:u.c,s:u.s||'',p:isPart(o)?u.p:'',tp:u.p};if(!touched&&byId[u.c].t==='muscle')setSee(.55);detail(false)}
let hv=0;cv.addEventListener('pointermove',e=>{if(mv||e.pointerType!=='mouse'||down.size||e.timeStamp-hv<70)return;hv=e.timeStamp;const h=hit(e.clientX,e.clientY,solid);cv.style.cursor=h?'pointer':'grab';cv.title=h&&!qz?title(h.object.userData):''});
const title=u=>(u.s?{L:'左 ',R:'右 '}[u.s]:'')+(u.p||byId[u.c]?.n||'');
cv.addEventListener('keydown',e=>{const k=e.key,s=new T.Spherical().setFromVector3(cam.position.clone().sub(C.target));if(k==='ArrowLeft')s.theta-=.2;else if(k==='ArrowRight')s.theta+=.2;else if(k==='ArrowUp')s.phi-=.15;else if(k==='ArrowDown')s.phi+=.15;else if(k==='+'||k===';'||k==='=')s.radius*=.8;else if(k==='-')s.radius*=1.25;else return;e.preventDefault();s.makeSafe();s.radius=Math.min(14,Math.max(.05,s.radius));cam.position.copy(C.target).add(v3().setFromSpherical(s));C.update();draw()});

function loop(now){requestAnimationFrame(loop);if(mv)stepMove(now);
 if(fly){let k=Math.min(1,(now-fly.t)/650);k=1-(1-k)**3;const s=new T.Spherical(fly.a.radius*(fly.z.radius/fly.a.radius)**k,fly.a.phi+(fly.z.phi-fly.a.phi)*k,fly.a.theta+fly.dt*k);C.target.lerpVectors(fly.c0,fly.c1,k);cam.position.copy(C.target).add(v3().setFromSpherical(s));if(k>=1)fly=null;draw()}
 C.update();if(need-->0){const dt=now-last;last=now;if(dt<400){slowN=dt>38?slowN+1:Math.max(0,slowN-1);if(slowN>4&&low>.75){low=Math.max(.75,low*.75);slowN=0}setPR(low)}if(pr!==full){clearTimeout(idle);idle=setTimeout(()=>{if(pr!==full){setPR(full);last=0;need=1}},220)}const d=cam.position.distanceTo(C.target);cam.near=Math.max(.002,d*.02);cam.far=d+6;cam.updateProjectionMatrix();render();label();ruler(d)}else need=0}
const wp=v3();function label(){const t=$('tag');if(!sel||mv||qz&&!qz.done){t.hidden=true;return}const l=picked(sel);if(!l.length){t.hidden=true;return}boxOf(l).getCenter(wp);wp.y+=0;const it=byId[sel.id];const lb=(sel.s?{L:'左 ',R:'右 '}[sel.s]:'')+N(sel.p||it.n);if(t._h!==lb)t.innerHTML=t._h=lb;wp.project(cam);t.hidden=wp.z>1;const w=t.offsetWidth,x=Math.min(W-pad.r-w-8,Math.max(70,(wp.x+1)/2*W-20)),y=Math.min(H-pad.b-40,Math.max(70,(1-wp.y)/2*H-44));t.style.transform=`translate(${x}px,${y}px)`}
function ruler(d){const px=H/(2*Math.tan(cam.fov*Math.PI/360)*d)/100,n=[.1,.2,.5,1,2,5,10,20,50].find(n=>n*px>46)||50;$('scale').firstElementChild.textContent=n<1?n*10+' mm':n+' cm';$('scale').lastElementChild.style.width=n*px+'px'}

// ───── 解説パネル ─────
const B=$('body'),hira=s=>s.toLowerCase().replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt()-96)).replace(/\s/g,'');
const row=x=>`<li><button data-id="${x.id}"><b>${N(x.n)}</b><span>${X(x.t==='organ'?x.d:x.a)}</span></button></li>`,exrow=x=>`<li><button data-ex="${x.id}"><b>${N(x.n)}</b><span>${N(D.muscle.filter(m=>m.e1.includes(x.id)).slice(0,5).map(m=>m.n).join('、'))}</span></button></li>`;
const foot=()=>`<details><summary>出典とライセンス</summary><p>3Dモデル: BodyParts3D © ライフサイエンス統合データベースセンター(DBCLS)、CC BY 4.0。Z-Anatomy(Gauthier Kervyn、Kousaku Okubo)、CC BY-SA 4.0。<br>両者を統合した Écorché(Charleeh)と、Live Anatomy Atlas(musi27)、Human Atlas(ashemag)の加工済みデータを利用。</p><p>このアプリでの変更: 部位の選択と日本語名の付与、位置合わせ、面数の削減、腹直筋を覆う腱膜の切り抜き、色と陰影の付け直し。加工後のモデルは CC BY-SA 4.0 で利用できます。</p><p>モデルは成人男性1体の標準像です。性別・年齢・個人による違いは含みません。</p></details><details><summary>さらに詳しく調べる</summary><a href="https://lifesciencedb.jp/bp3d/">BodyParts3D / Anatomography(DBCLS)</a><br><a href="https://openstax.org/details/books/anatomy-and-physiology-2e">OpenStax Anatomy and Physiology 2e(英語)</a><br><a href="https://www.msdmanuals.com/ja-jp/">MSDマニュアル</a><br><a href="https://teachmeanatomy.info/">TeachMeAnatomy(英語)</a></details><p class="warn">学習用の図鑑です。診断や治療の判断には使えません。痛みやしびれがあるとき、持病があるときは、運動の前に医師や理学療法士へ相談してください。</p>`;
function home(keep){if(!touched&&!sel&&!exSel&&see){setSee(0);paint()}const st=keep?B.scrollTop:0;if(!D)return;const q=hira($('q').value);let h='';
 if(q&&!wide())sec='find';
 if(q){const ali=Object.keys(ALIAS).filter(k=>hira(k)===q||q.length>1&&hira(k).startsWith(q)).flatMap(k=>ALIAS[k]),sc=x=>{const n=hira(x.n),k=hira(x.k||'');return n===q||k===q?0:n.startsWith(q)||k.startsWith(q)?1:ali.includes(x.id)?2:n.includes(q)||k.includes(q)||hira(x.g||'').includes(q)?3:q.length>2&&x.en?.some(e=>e.replace(/\s/g,'').includes(q))?4:hira(REG[x.r]||'').includes(q)?5:9};
  const all=[...D.muscle,...D.bone,...D.organ].map(x=>[sc(x),x]).filter(x=>x[0]<9).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),ex=D.ex.filter(x=>hira(x.n+x.k).includes(q));
  // 骨の番号など、部品名でも探せる
  const pl=[...meshes.filter(isPart).map(o=>o.userData),...(ready.has('organs')?[]:D.part)],parts=q.length>1?[...new Map(pl.filter(u=>hira(u.p).includes(q)||hira(RB.yomi(u.p)).includes(q)).map(u=>[u.c+u.p,u])).values()].slice(0,12):[];
  h=(ex.length?`<h3>トレーニング</h3><ul class="list">${ex.map(exrow).join('')}</ul>`:'')+(all.length?`<h3>部位</h3><ul class="list">${all.slice(0,60).map(row).join('')}</ul>`:'')+(parts.length?`<h3>細かい部分</h3><ul class="list">${parts.map(u=>`<li><button data-id="${u.c}" data-p="${esc(u.p)}" data-s="${u.s||''}"><b>${N(u.p)}</b><span>${N(byId[u.c].n)}</span></button></li>`).join('')}</ul>`:'');
  const gs=MO.go.filter(x=>hira(x.n+x.k+x.w).includes(q)),ss=MO.st.filter(x=>hira(x.n+x.k).includes(q)),vs=MOVES.filter(x=>hira(x.n+x.k).includes(q));
  h+=(vs.length?`<h3>動き</h3><ul class="list">${vs.map(mvrow).join('')}</ul>`:'')+(gs.length?`<h3>悩み・目的</h3><ul class="list">${gs.map(gorow).join('')}</ul>`:'')+(ss.length?`<h3>伸ばし方</h3><ul class="list">${ss.map(strow).join('')}</ul>`:'');
  if(!h)h=`<p>「${esc($('q').value)}」は見つかりませんでした。漢字、ひらがな、英語名、「二の腕」のような日常のことばでも探せます。</p>`}
 else if(sec==='find'&&!wide())h=`<h3>よく使うことば</h3><div class="chips">${WORDS.map(w=>`<button data-w="${w}">${X(w)}</button>`).join('')}</div>`;else if(sec==='run')h=runHome();else if(sec==='move')h=moveHome();else if(sec==='goal')h=goalHome();else if(sec==='quiz')h=quizHome();
 else{const L=tab==='ex'||tab==='st'?[]:D[tab],rs=Object.keys(REG).filter(r=>L.some(x=>x.r===r));if(reg&&!rs.includes(reg))reg='';
  h=`<p class="sub">筋肉や骨にさわると、名前と働きがわかります。</p><div class="tabs">${[['muscle','筋肉'],['bone','骨'],['organ','内臓'],['ex','鍛え方'],['st','伸ばし方']].map(([k,n])=>`<button data-tab="${k}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>`;
  h+=tab==='st'?`<ul class="list">${MO.st.map(strow).join('')}</ul>`:tab==='ex'?`<p class="sub">種目を選ぶと、使う筋肉が光ります。</p><ul class="list">${D.ex.map(exrow).join('')}</ul>`:`<div class="chips regs"><button data-reg="" aria-pressed="${!reg}">すべて</button>${rs.map(r=>`<button data-reg="${r}" aria-pressed="${reg===r}">${N(REG[r])}</button>`).join('')}</div>`+rs.filter(r=>!reg||r===reg).map(r=>`<h3>${N(REG[r])}</h3><ul class="list">${L.filter(x=>x.r===r).map(row).join('')}</ul>`).join('');h+=foot()}
 B.innerHTML=h+hand();B.scrollTop=st;secs()}
const link=l=>`<div class="chips">${l.filter(Boolean).map(x=>`<button data-id="${x.id}">${N(x.n)}</button>`).join('')}</div>`;
function detail(move=true){const x=byId[sel.id],t=x.t,ms=picked(sel),both=ms.length&&ms.some(o=>o.userData.s)&&sel.s;
 const sp=sel.tp&&t==='muscle'?` ・ さわった部分: ${sel.tp}`:'';
 let h=`<button class="back" data-home>← 戻る</button><h2>${N(sel.p||x.n)}</h2><p class="sub">${N([sel.p?x.n+'のひとつ':'',x.g,x.en.length===1?x.en[0].replace(/^right /,'').replace(' muscle',''):''].filter(Boolean).join(' ・ '))}${N(sp)}</p>
 <div class="act"><button data-a="focus" aria-pressed="${focus}">${t==='muscle'?'骨とのつながり':'これだけ見る'}</button><button data-a="zoom">拡大</button>${both?`<button data-a="flip">${sel.s==='L'?'右側':'左側'}へ</button>`:''}<button data-a="hide">はがす</button></div>`;
 if(t==='muscle'){const tis=x.v[0]==='—';h+=`<p class="lead">${X(x.a)}。</p><p>${X(x.d)}</p><dl><dt class="o">${N('起始')}</dt><dd>${N(x.o)}</dd><dt class="i">${N('停止')}</dt><dd>${N(x.i)}</dd><dt>${N('神経')}</dt><dd>${N(x.v)}</dd></dl>${tis?'':'<p class="sub" style="margin-top:8px">起始は動きの支えになる側、停止は引かれて動く側の付着部です。「骨とのつながり」の色は、付着する骨全体を示します。</p>'}
  <section class="train"><h3>${tis?'丈夫に保つには':'発達させるには'}</h3><p>${X(x.h)}</p>${x.e1.map(i=>exId[i]).filter(Boolean).map(e=>`<div class="ex"><button data-ex="${e.id}">${N(e.n)}</button><small>${esc(e.w)}</small><p>${X(e.h)}</p><p>コツ: ${X(e.t)}</p></div>`).join('')}${x.e2.length?`<div class="ex"><p>補助的に働く種目</p><div class="chips">${x.e2.filter(i=>exId[i]).map(i=>`<button style="text-decoration:none;font-size:14px;padding:0 14px" data-ex="${i}">${N(exId[i].n)}</button>`).join('')}</div></div>`:''}</section>`;
  const ss=MO.st.filter(s=>s.m.includes(x.id)),vs=MOVES.filter(m=>m.act.some(a=>GROUPS[a[0]].includes(x.id)));if(ss.length)h+=`<h3>伸ばすには</h3><ul class="list">${ss.map(strow).join('')}</ul>`;if(vs.length)h+=`<h3>この筋肉が働く動き</h3><ul class="list">${vs.map(mvrow).join('')}</ul>`;
  const g=D.muscle.filter(m=>m.g===x.g&&m!==x);if(g.length)h+=`<h3>同じ仲間(${N(x.g)})</h3>`+link(g);const bs=[...new Set([...x.bo,...x.bi])].map(i=>byId[i]).filter(Boolean);if(bs.length)h+=`<h3>つながる骨</h3>`+link(bs)}
 else{h+=`<p class="lead">${X(x.a)}</p>`;if(t==='organ')h+=`<p>${X(x.d)}</p>`;h+=`<h3>構造</h3><dl>${x.st.map(([a,b])=>`<dt>${N(a)}</dt><dd>${X(b)}</dd>`).join('')}</dl>`;
  if(t==='bone'){h+=`<h3>つながる相手</h3><p>${N(x.j)}</p><h3>知っておきたいこと</h3><p>${X(x.h)}</p>`;const m=D.muscle.filter(m=>m.bo.includes(x.id)||m.bi.includes(x.id));if(m.length)h+=`<h3>この骨につく筋肉</h3>`+link(m);
   if(!['teeth','disc','costalcart','nasalcart'].includes(x.id))h+=`<h3>骨の中のつくり</h3><p>外側は硬い緻密骨、内側はスポンジ状の海綿骨で、軽さと強さを両立しています。すき間の骨髄では血液が作られます。</p><p>骨は荷重がかかるほど強くなります。歩く、階段、スクワットなどの運動に、カルシウム、ビタミンD、たんぱく質を組み合わせます。</p>`}
  else h+=`<h3>大きさの目安</h3><p>${X(x.z)}</p><h3>健康に保つには</h3><p>${X(x.h)}</p>`}
 h+=`<p class="warn">学習用の一般的な説明です。形や付着部には個人差があります。</p>`;
 B.innerHTML=h;B.scrollTop=0;secs('look');if(!wide()&&snap===0)setSnap(1);paint();if(move)go(boxOf(picked(sel)).expandByScalar(focus?.05:.03),facing(sel));if(location.hash.slice(1)!==sel.id)history.replaceState(null,'','#'+sel.id)}
// 読み込みが終わっていない部位は、読み込めしだい開く
let pend=null,org=null;const wait=()=>{$('loadt').textContent='読み込み中です。終わりしだい表示します'},base2=()=>ready.has('bones')&&ready.has('muscles');
// 内臓は、必要になったときに一度だけ読み込む
function organs(){if(ready.has('organs')||org||!base2())return;got=0;total=D.size.organs;$('bar').style.width=0;$('loadt').textContent='内臓を読み込んでいます';$('load').hidden=false;
 org=load('organs').then(()=>{org=null;$('load').hidden=true},e=>{console.error(e);org=null;pend=null;$('loadt').textContent='内臓を読み込めませんでした。通信状況を確認して、もう一度選んでください'})}
function open(id,s,p){const x=byId[id];if(!x)return;stopMove();qz=null;exSel=null;const f=t=>t?meshes.filter(o=>o.userData.c===id&&(!p||o.userData.p===p)):[];const m=f(1);if(!m.length){if(!base2()){pend=[id,s,p];wait()}else if(x.t==='organ'&&!ready.has('organs')){pend=[id,s,p];organs()}return}pend=null;const sides=new Set(m.map(o=>o.userData.s).filter(Boolean));
 sel={id,s:s||(sides.has('L')?'L':sides.has('R')?'R':''),p:p||'',tp:''};if(id==='pelvicfloor'||['cerebrum','cerebellum','brainstem','teeth','ribs','costalcart'].includes(id))sel.s='';
 mode=x.t==='muscle'?(m.some(o=>o.userData.l==='sup')?'sup':'deep'):x.t==='bone'?'bone':'organ';focus=x.t==='muscle'?mode==='deep':false;if(x.t==='muscle'&&!focus){paint();focus=id==='soleus'||covered(sel)}if(id==='ear')mode='sup';if(!touched)setSee(x.t==='muscle'?.55:0);detail()}
function train(id){const e=exId[id];if(!e)return;stopMove();qz=null;lit=null;exSel=id;sel=null;focus=false;secs();const a=D.muscle.filter(m=>m.e1.includes(id)),b=D.muscle.filter(m=>m.e2.includes(id));
 B.innerHTML=`<button class="back" data-home>← 戻る</button><h2>${N(e.n)}</h2><p class="sub">${esc(e.w)}</p><p class="lead">${X(e.h)}</p><p>コツ: ${X(e.t)}</p><h3><span style="color:#ffd23f;-webkit-text-stroke:1px #8a6a00">●</span> 主に発達する筋肉</h3>${link(a)}${b.length?`<h3><span style="color:#f0a07a">●</span> 補助的に働く筋肉</h3>${link(b)}`:''}<h3>続け方の目安</h3><p>筋肉を大きくする目的なら、あと2〜3回で限界になる重さで8〜15回を2〜4セット、同じ部位は週2回ほど。慣れたら回数か負荷を少しずつ増やし、睡眠とたんぱく質で回復させます。呼吸や姿勢の運動は、回数より正しい形を優先します。</p><p class="warn">痛みが出たら中止してください。</p>`;B.scrollTop=0;paint();
 const l=meshes.filter(o=>a.some(m=>m.id===o.userData.c)),bx=boxOf(l),c=v3();l.forEach(o=>c.add(o.userData.ctr));c.divideScalar(l.length);go(bx.expandByScalar(.08),dirv(c.z<-.005?'back':'front'));history.replaceState(null,'','#ex-'+id)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(!(d.v||d.turn||'fold'in d)){pend=null;if(base2()&&!org)$('load').hidden=true}if(d.m==='organ'||d.tab==='organ')organs();
 if(d.mv||d.go||d.st||d.id||d.ex)mark();
 if(d.sec){go2(d.sec)}else if('back'in d)back();else if('fold'in d)setSnap(snap===2?1:2);else if(d.hand){setHand(d.hand==='L');B.querySelectorAll('[data-hand]').forEach(x=>x.setAttribute('aria-pressed',x===b))}else if(d.w){$('q').value=d.w;home();$('q').blur()}else if(d.turn){turn=d.turn==='all'?0:(turn+1)%3;const v=TURN[turn][0];if(mv)aimMove(d.turn==='all'?'def':v);else{const o=d.turn!=='all'&&sel&&cam.position.distanceTo(C.target)<2.2;go(o?boxOf(picked(sel)).expandByScalar(.05):whole(),dirv(v),o?1.25:1.13)}}
 else if(d.mv)play(d.mv,d.ph);else if(d.go)goal(d.go);else if(d.st)stretch(d.st);else if(d.qz)quizStart(d.qz);else if('ans'in d)answerPick(+d.ans);else if('next'in d)quizNext();else if(d.pl)player(d.pl,d);
 else if(d.m){mode=d.m;exSel=null;qz=null;focus=false;hidden=[];hist=[];const x=sel&&byId[sel.id].t;if(sel&&!(mode==='sup'&&x!=='organ'||mode==='deep'&&(x==='bone'||picked(sel).some(o=>o.userData.l==='deep'))||mode==='bone'&&x==='bone'||mode==='organ'&&x==='organ'))sel=null;if(sel)detail(false);else{if(mode==='bone')tab='bone';else if(mode==='organ')tab='organ';else tab='muscle';paint();home()}}
 else if(d.v){if(mv&&!/in|out/.test(d.v)){aimMove(d.v)}else if(d.v==='in'||d.v==='out'){const k=d.v==='in'?.7:1.43;cam.position.sub(C.target).multiplyScalar(k).add(C.target);C.update();draw()}else if(d.v==='all')go(whole(),dirv('front'),1.13);else{const o=cam.position.distanceTo(C.target)<2.2&&sel;go(o?boxOf(picked(sel)).expandByScalar(.05):whole(),dirv(d.v),o?1.25:1.13)}}
 else if(d.id)open(d.id,d.s,d.p);else if(d.ex)train(d.ex);else if(d.tab){tab=d.tab;home()}else if('reg'in d){reg=d.reg;home(true);if(!wide()){const l=reg?meshes.filter(o=>byId[o.userData.c]?.r===reg):[];if(l.length){const c=v3();l.forEach(o=>c.add(o.userData.ctr));go(boxOf(l).expandByScalar(.03),dirv(c.z/l.length<-.012?'back':'front'))}else go(whole(),dirv('front'),1.13)}}
 else if('home'in d){if(!qz&&b.classList.contains('back'))return back();if(qz&&mode!=='sup'){mode='sup';setSee(0)}trail=[];stopMove();qz=null;lit=null;sel=null;exSel=null;focus=false;paint();home();history.replaceState(null,'','#top')}
 else if(d.a==='focus'){focus=!focus;detail(focus)}else if(d.a==='zoom')go(boxOf(picked(sel)).expandByScalar(.01),null,1.1)
 else if(d.a==='flip'){sel.s=sel.s==='L'?'R':'L';detail()}
 else if(d.a==='hide'){const l=picked(sel);if(l.length)hidden.push(...l),hist.push(l.length);sel=null;focus=false;paint();home()}
 else if(b.id==='undo'){hidden.length-=Math.min(hidden.length,hist.pop()||1);paint()}});
// ───── 動きの再生 ─────
let sec='run',MO={st:[],go:[]},bound=false;const goId=i=>MO.go.find(x=>x.id===i),stId=i=>MO.st.find(x=>x.id===i),mvId=i=>MOVES.find(x=>x.id===i);
const SECS=[['run','走り'],['look','調べる'],['move','動き'],['goal','悩み'],['quiz','クイズ'],['find','探す']];
const ICO={run:'<circle cx="15" cy="4" r="2"/><path d="M6 10l4-3 4 2 1 4 4 1M13 10l-3 5-5 1M11 14l4 3-1 5"/>',look:'<circle cx="12" cy="4.5" r="2.5"/><path d="M5 10h14M12 10v6M12 15l-3 7M12 15l3 7"/>',move:'<path d="M5 4v7l8 4M5 11l-1 9M13 15l6-2"/><circle cx="5" cy="11" r="2"/><circle cx="13" cy="15" r="2"/>',goal:'<path d="M4 5h16v11h-8l-5 4v-4H4zM12 8v3M12 13.2v.1"/>',quiz:'<path d="M8 8a4 4 0 1 1 6 3.5c-1.5 1-2 1.5-2 3.5M12 19v.1"/>',find:'<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l6 6"/>'};
function secs(v){if(v)sec=v;document.body.dataset.sec=sec;$('secs').innerHTML=SECS.map(([k,n])=>`<button data-sec="${k}" aria-pressed="${sec===k}"><svg viewBox="0 0 24 24" aria-hidden="true">${ICO[k]}</svg>${n}</button>`).join('');dock()}
function go2(k){stopMove();qz=null;lit=null;exSel=null;sel=null;focus=false;const was=sec;sec=k;trail=[];$('q').value='';if(!wide()&&k!=='look'&&mode!=='sup'){mode='sup';hidden=[];hist=[]}if(k==='look'&&mode==='bone')tab='bone';paint();home();history.replaceState(null,'','#top');
 if(!wide()){if(k==='find'){setSnap(2);$('q').focus({preventScroll:true})}else if(was===k&&snap===1&&!B.scrollTop)setSnap(0);else setSnap(1);if(k!=='find')go(whole(),dirv('front'),1.13)}}
// ひとつ前の画面へ戻る
let trail=[];const mark=()=>{const e={h:mv||sel||exSel?location.hash.slice(1):'',sec,tab,q:$('q').value,s:B.scrollTop,t:mv?.t,sn:snap},z=trail.at(-1);if(!qz&&!(z&&['h','sec','tab','q'].every(k=>z[k]===e[k])))trail.push(e);if(!wide())setSnap(1)};
function back(){const p=qz?null:trail.pop();stopMove();qz=null;lit=null;sel=null;exSel=null;focus=false;if(p){sec=p.sec;tab=p.tab;$('q').value=p.q}
 if(p?.h){history.replaceState(null,'','#'+p.h);paint();route();if(mv&&p.t){mv.t=p.t;mv.on=false;mv.ph=-1}secs(p.sec)}else{paint();home();history.replaceState(null,'','#top');if(!wide())go(whole(),dirv('front'),1.13)}
 if(p){if(!wide())setSnap(p.sn);B.scrollTop=p.s}}
// 片手用: 戻ると次の操作を、いつも画面の一番下に置く
let dk='';function dock(){const on=!!(mv||sel||exSel||qz),b=on?`<button ${qz?'data-home':'data-back'} class="bk">${qz?'やめる':'戻る'}</button>`+(qz?qz.done?`<button class="pr" data-next>${qz.i+1<qz.l.length?'次の問題':'結果を見る'}</button>`:`<span>${qz.opt?'下から選んで答える':'体をさわって答える'}</span>`:mv?mv.pick?`<button class="pr" data-id="${mv.pick}">${esc(byId[mv.pick].n)}をくわしく</button>`:'<button data-pl="nx">次の場面へ</button>':land()?'<span></span>':`<button data-fold>${snap===2?'体を見る':'解説を広げる'}</button>`):'';if(b===dk)return;const had=!!dk;dk=b;$('dock').innerHTML=b;$('dock').hidden=!on;if(had!==on&&!wide())setSnap(snap)}
const setHand=l=>{document.body.classList.toggle('left',l);try{localStorage.setItem('jintai-hand',l?'L':'R')}catch{}};try{if(localStorage.getItem('jintai-hand')==='L')document.body.classList.add('left')}catch{}
const hand=()=>`<div class="hand"><span>持つ手</span><button data-hand="L" aria-pressed="${document.body.classList.contains('left')}">左手</button><button data-hand="R" aria-pressed="${!document.body.classList.contains('left')}">右手</button></div>`;
const WORDS=['もも裏','ふくらはぎ','お尻','股関節','もも前','すね','腹筋','二の腕','肩甲骨','背骨','スクワット','肉離れ'];
let turn=0;const TURN=[['front','前'],['side','横'],['back','後ろ']];
const mvrow=x=>`<li><button data-mv="${x.id}"><b>${X(x.n)}</b><span>${X(x.d)}</span></button></li>`,gorow=x=>`<li><button data-go="${x.id}"><b>${X(x.n)}</b></button></li>`,strow=x=>`<li><button data-st="${x.id}"><b>${X(x.n)}</b><span>${esc(x.w)}</span></button></li>`;
const runHome=()=>`<p class="lead">走りの中で、いつ、どの筋肉が働くか。</p><div class="cards">${['start','sprint'].map(mvId).map(x=>`<button data-mv="${x.id}"><b>${X(x.n)}</b><span>${X(x.d.split('。')[0])}。</span></button>`).join('')}</div>${['start','sprint'].map(mvId).map(x=>`<h3>${X(x.n)}の場面</h3><div class="chips">${x.phases.map((p,i)=>`<button data-mv="${x.id}" data-ph="${i}">${X(p.n)}</button>`).join('')}</div>`).join('')}<h3>走りの悩みから探す</h3><ul class="list">${MO.go.filter(x=>x.w==='走りの悩み').map(gorow).join('')}</ul><h3>走る前の準備</h3><ul class="list">${MO.st.filter(x=>x.w.startsWith('走る前')).map(strow).join('')}</ul>${foot()}`;
const moveHome=()=>`<p class="lead">関節を動かして、筋肉の働きを見る。</p><ul class="list">${MOVES.filter(x=>x.kind==='joint').map(mvrow).join('')}</ul><h3>走りの動き</h3><ul class="list">${MOVES.filter(x=>x.kind==='run').map(mvrow).join('')}</ul>`;
const goalHome=()=>`<p class="lead">悩みや目的から、関係する筋肉と運動を探す。</p>${[...new Set(MO.go.map(x=>x.w))].map(w=>`<h3>${esc(w)}</h3><ul class="list">${MO.go.filter(x=>x.w===w).map(gorow).join('')}</ul>`).join('')}<p class="warn">学習用の案内で、診断ではありません。強い痛み、しびれ、腫れがあるときは、運動の前に受診してください。</p>`;

const groupOf={};for(const g in GROUPS)for(const i of GROUPS[g])(groupOf[i]??=[]).push(g);groupOf.achilles=['GAS','SOL'];
const props=new T.Group();S.add(props);
function box3(w,h,d,c){const g=new T.BoxGeometry(w,h,d),n=g.attributes.position.count;g.setAttribute('color',new T.BufferAttribute(new Float32Array(n*4).fill(1),4));const m=new T.Mesh(g,newMat());m.material.uniforms.uM={value:0};m.material.uniforms.uK.value=1;m.material.uniforms.uC.value.set(...hex(c));m.layers.set(1);m.frustumCulled=false;return m}
function buildProps(m){props.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});props.clear();if(m.kind!=='run')return;const L=m.loop?2:1;
 const g=box3(1.22,.02,9,'#8f4436');g.position.y=-.012;props.add(g);
 for(const x of[-.61,.61]){const l=box3(.05,.022,9,'#ece6da');l.position.set(x,-.0115,0);props.add(l)}
 const mv2=new T.Group();mv2.name='roll';props.add(mv2);
 if(m.loop)for(let i=-4;i<=4;i++)for(const x of[-.5,.5]){const k=box3(.05,.0225,.28,'#c9b9a6');k.position.set(x,-.0113,i);mv2.add(k)}
 else{const l=box3(1.17,.023,.05,'#ece6da');l.position.set(0,-.011,.05);mv2.add(l);for(let i=1;i<=5;i++)for(const x of[-.5,.5]){const k=box3(.05,.0225,.28,'#c9b9a6');k.position.set(x,-.0113,i);mv2.add(k)}
  for(const[z,y,sd]of m.blocks){const b=box3(.13,.02,.17,'#c9ced2');b.position.set(sd*.108,y-.022,z-.022);b.rotation.x=52*Math.PI/180;mv2.add(b);const f=box3(.03,y,.05,'#8b9499');f.position.set(sd*.108,y/2-.015,z+.0);mv2.add(f)}const r=box3(.05,.03,.75,'#8b9499');r.position.set(0,.005,-.72);mv2.add(r);for(const[z,y,sd]of m.blocks){const b=box3(.13,.03,.05,'#8b9499');b.position.set(sd*.06,.01,z);mv2.add(b)}}}
function play(id,ph){const m=mvId(id);if(!m)return;if(!bound){bind(meshes,byId);bound=true}qz=null;lit=null;sel=null;exSel=null;focus=false;hidden=[];hist=[];if(m.kind==='run'&&sec!=='goal')sec='run';else if(sec!=='run'&&sec!=='goal')sec='move';
 const f=mv?.m===m?mv:{m,pose:bake(m),act:acts(m),xr:mv?mv.xr:true};mv=f;mv.t=0;mv.on=!slow;mv.rate=m.rate;mv.last=0;mv.ph=-1;mv.pick=null;uM.value=1;buildProps(m);
 for(const o of meshes)o.frustumCulled=false;document.body.classList.add('moving');$('player').hidden=false;$('cap').hidden=false;$('seebox').hidden=true;$('undo').hidden=true;$('tag').hidden=true;
 $('marks').innerHTML=m.phases.map((p,i)=>`<button data-pl="ph" data-i="${i}">${X(p.n)}</button>`).join('');$('rates').innerHTML=rates().map(([r,n])=>`<option value="${r}" ${r===mv.rate?'selected':''}>${n}</option>`).join('');$('xr').setAttribute('aria-pressed',mv.xr);
 panelMove();if(!wide())setSnap(1);size();aimMove('def');if(ph!=null&&ph!=='')player('ph',{i:ph});history.replaceState(null,'','#mv-'+id);draw()}
const rates=()=>mv.m.kind==='run'?[[mv.m.rate/2,'とてもゆっくり'],[mv.m.rate,'ゆっくり'],[mv.m.rate*2.5,'ややゆっくり'],[1,'実際の速さ']]:[[.5,'ゆっくり'],[1,'ふつう']];
function stopMove(){if(!mv)return;mv=null;uM.value=0;props.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});props.clear();for(const o of meshes)o.frustumCulled=true;document.body.classList.remove('moving');$('player').hidden=true;$('cap').hidden=true;size();paint();go(whole(),dirv('front'),1.13)}
function aimMove(v){const b=mv.m.box,z=mv.m.kind==='run'?[b[0],b[1]]:[-.35,.35],q=mv.m.kind==='run'?new T.Box3(new T.Vector3(-.2,-.02,z[0]),new T.Vector3(.2,b[2],z[1])):new T.Box3(new T.Vector3(b[0],Math.max(-.02,b[1]-.45),-.1),new T.Vector3(b[1]>.5?-b[0]:-b[0],b[2],.1));if(mv.m.kind!=='run'){q.min.y=b[1]<.6?(b[2]<1.3?b[1]:-.02):b[1]}
 go(v==='all'?new T.Box3(new T.Vector3(-.4,-.02,-.5),new T.Vector3(.4,1.75,.6)):q,v==='def'?new T.Vector3(...mv.m.view).normalize():v==='side'?new T.Vector3(-1,.02,0):dirv(v==='all'?'front':v),1.06)}
const phAt=t=>{const l=mv.m.phases;let i=l.findIndex(p=>t>=p.t0&&t<p.t1);return i<0?l.length-1:i};
const rgb={},RG=c=>rgb[c]??=hex(c),HOT=hex('#ffd02e'),WARM=hex('#e8743a');
function stepMove(now){const m=mv.m;if(mv.on&&!down.size){const dt=mv.last?Math.min(.1,(now-mv.last)/1000):0;mv.t+=dt*mv.rate;if(mv.t>=m.dur)mv.t=m.loop?mv.t%m.dur:0;need=Math.max(need,2)}mv.last=now;if(!mv.on&&mv.drawn===mv.t&&mv.dx===mv.xr)return;mv.drawn=mv.t;mv.dx=mv.xr;
 const p=mv.pose(mv.t),z=p.z;p.z=0;solve(p,bones);const roll=props.getObjectByName('roll');if(roll)roll.position.z=m.loop?-(((z%1)+1)%1):-z;
 const a=mv.act(mv.t);for(const o of meshes){const u=o.userData,l=u.l;if(l==='organ'){o.visible=false;continue}const U=o.material.uniforms;U.uS.value=0;if(l==='bone'||l==='face'){o.visible=l==='bone'||!mv.xr;U.uK.value=l==='bone'?1:2;U.uC.value.set(...RG(nat(o)));U.uG.value=0;o.layers.set(1);continue}
  let k=0;for(const g of groupOf[u.c]||[])k=Math.max(k,u.s?a[g+u.s]||0:Math.max(a[g+'L']||0,a[g+'R']||0));const on=k>.12,g=on?0:mv.xr?.86:0;o.visible=on||l==='sup';U.uK.value=0;U.uG.value=g;o.layers.set(g?2:1);
  const b=RG(nat(o)),h=k<.55?WARM:HOT,q=Math.min(1,k*1.6),mix=k<.55?WARM:WARM.map((w,i)=>w+(HOT[i]-w)*Math.min(1,(k-.55)/.35));U.uC.value.set(b[0]+(mix[0]-b[0])*q,b[1]+(mix[1]-b[1])*q,b[2]+(mix[2]-b[2])*q);if(mv.pick===u.c){U.uS.value=1}}
 post.uniforms.uG.value=mv.xr?.86:0;$('bar2').value=mv.t/m.dur*1000;$('bar2').style.setProperty('--v',mv.t/m.dur*100+'%');
 const i=phAt(mv.t);if(i!==mv.ph){mv.ph=i;const q=m.phases[i];if(!mv.pick)caption();$('marks').querySelectorAll('button').forEach((b,j)=>{b.setAttribute('aria-pressed',j===i)});const c=$('marks').children[i],M=$('marks');M.scrollLeft=c.offsetLeft-(M.clientWidth-c.offsetWidth)/2;B.querySelectorAll('.phase').forEach((b,j)=>b.classList.toggle('now',j===i))}
 $('pp').setAttribute('aria-label',mv.on?'止める':'再生');$('pp').textContent=mv.on?'❚❚':'▶'}
function caption(){dock();const q=mv.m.phases[mv.ph]??mv.m.phases[phAt(mv.t)];$('cap').innerHTML=mv.pick?`<b>${N(byId[mv.pick].n)}</b><button data-id="${mv.pick}">くわしく見る</button>`:`<b>${X(q.n)}</b><span>${X(q.cue)}</span>`}
function player(k,d){if(!mv)return;if(k==='pp'){mv.on=!mv.on;mv.pick=null;caption();mv.drawn=-1}else if(k==='xr'){mv.xr=!mv.xr;$('xr').setAttribute('aria-pressed',mv.xr)}else if(k==='nx')return player('ph',{i:(phAt(mv.t)+(mv.on||mv.moved?1:0))%mv.m.phases.length});else if(k==='ph'){mv.moved=true;const p=mv.m.phases[+d.i];mv.on=false;mv.pick=null;mv.t=p.at;mv.ph=-1;stepMove(performance.now());B.querySelectorAll('.phase')[+d.i]?.scrollIntoView({block:'start',behavior:slow?'auto':'smooth'})}draw()}
$('bar2').addEventListener('input',e=>{if(!mv)return;mv.on=false;mv.pick=null;mv.t=Math.min(.9999,e.target.value/1000)*mv.m.dur;mv.ph=-1;draw()});$('rates').addEventListener('change',e=>{if(mv)mv.rate=+e.target.value});
function panelMove(){const m=mv.m;B.innerHTML=`<button class="back" data-home>← 戻る</button><h2>${X(m.n)}</h2><p>${X(m.d)}</p><p class="key"><i style="background:#ffd02e"></i>強く働く <i style="background:#e8743a"></i>中くらいに働く</p>${m.phases.map((p,i)=>`<section class="phase"><h3><button data-pl="ph" data-i="${i}">${m.phases.length>2?i+1+'. ':''}${X(p.n)}</button></h3><p class="lead">${X(p.cue)}</p>${p.body?`<h4>体の使い方</h4><ul class="dots">${p.body.map(t=>`<li>${X(t)}</li>`).join('')}</ul>`:''}<h4>使う筋肉</h4><dl class="use">${p.use.map(([g,h,t])=>`<dt><button data-id="${GROUPS[g][0]}">${N(GN[g])}</button></dt><dd><em>${h}</em>${X(t)}</dd>`).join('')}</dl>${p.bad?`<h4>気をつけること</h4><p>${X(p.bad)}</p>`:''}${p.ex?`<h4>鍛える種目</h4><div class="chips">${p.ex.filter(i=>exId[i]).map(i=>`<button data-ex="${i}">${N(exId[i].n)}</button>`).join('')}</div>`:''}</section>`).join('')}${m.kind==='run'?`<p class="warn">筋肉が働く時期は、走動作の筋電図研究や動作解析で知られる一般的な傾向を単純にしたものです。強さは目安で、測定値ではありません。姿勢や角度は体格や走力で変わります。</p><details><summary>参考にした研究</summary><a href="https://pure.ul.ie/en/publications/muscle-activity-in-sprinting-a-review/">Muscle activity in sprinting: a review(Howardほか)</a><br><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3057086/">走速度と筋活動(2011年)</a><br><a href="https://link.springer.com/article/10.1007/s40279-019-01138-1">短距離スタートのバイオメカニクス(Sports Medicine、2019年)</a></details>`:`<p class="warn">力を入れて行ったときに主に働く筋肉を示しています。</p>`}`;B.scrollTop=0;secs()}
// 動いている体のどこにさわったか: 今の姿勢の頂点を計算して調べる
const tb=new T.Box3(),tu=new T.Box3();
function touchMove(x,y){const r=cv.getBoundingClientRect();ray.setFromCamera(new T.Vector2((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2),cam);const ry=ray.ray,a=v3(),b=v3(),c=v3(),h=v3(),M=new T.Matrix4(),q=v3();let best=1e9,hit=null;
 for(const o of meshes){if(!o.visible||!o.geometry.attributes.aW)continue;const g=o.geometry;/* 頂点を計算する前に、各部分で動かした箱の合計で外れを除く */tb.copy(g.boundingBox).applyMatrix4(o.matrixWorld);tu.makeEmpty();for(const k of g.userData.bones)tu.union(box.copy(tb).applyMatrix4(bones[k]));if(!ry.intersectsBox(tu))continue;const P=g.attributes.position,I=g.index.array,A=g.attributes.aI.array,Wt=g.attributes.aW.array,n=P.count,w=new Float32Array(n*3);let x0=1e9,y0=1e9,z0=1e9,x1=-1e9,y1=-1e9,z1=-1e9;for(let i=0;i<n;i++){a.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);b.set(0,0,0);for(let k=0;k<4;k++){const wt=Wt[i*4+k];if(wt)b.addScaledVector(c.copy(a).applyMatrix4(bones[A[i*4+k]]),wt/255)}w[i*3]=b.x;w[i*3+1]=b.y;w[i*3+2]=b.z;x0=Math.min(x0,b.x);y0=Math.min(y0,b.y);z0=Math.min(z0,b.z);x1=Math.max(x1,b.x);y1=Math.max(y1,b.y);z1=Math.max(z1,b.z)}
  if(!ry.intersectsBox(new T.Box3(new T.Vector3(x0,y0,z0),new T.Vector3(x1,y1,z1))))continue;for(let i=0;i<I.length;i+=3){if(!ry.intersectTriangle(a.fromArray(w,I[i]*3),b.fromArray(w,I[i+1]*3),c.fromArray(w,I[i+2]*3),false,h))continue;const d=h.distanceTo(ry.origin)-(o.material.uniforms.uG.value<.5&&o.userData.l!=='bone'?.06:0);if(d<best){best=d;hit=o}}}
 mv.pick=hit?hit.userData.c:null;if(hit)mv.on=false;mv.drawn=-1;caption();draw()}

// ───── 悩み・目的、伸ばし方 ─────
function light2(id,a,b,html,hash){stopMove();qz=null;sel=null;focus=false;exSel='*'+id;lit={a,b};B.innerHTML=html;B.scrollTop=0;if(!wide()&&snap===0)setSnap(1);paint();secs();const l=meshes.filter(o=>a.includes(o.userData.c)),c=v3();l.forEach(o=>c.add(o.userData.ctr));c.divideScalar(l.length||1);if(l.length)go(boxOf(l).expandByScalar(.08),dirv(c.z<-.005?'back':'front'));history.replaceState(null,'','#'+hash)}
const uniq=l=>link(l.map(i=>byId[i]));
function goal(id){const x=goId(id);if(!x)return;sec=x.w==='走りの悩み'&&sec==='run'?'run':'goal';light2(id,x.a,x.b,`<button class="back" data-home>← 戻る</button><h2 class="mid">${X(x.n)}</h2><p>${X(x.d)}</p>${x.c?`<p class="care"><b>受診の目安</b>${X(x.c)}</p>`:''}<h3><i class="k1"></i>主に関係する筋肉</h3>${uniq(x.a)}<h3><i class="k2"></i>支える筋肉</h3>${uniq(x.b)}<section class="train"><h3>鍛える</h3>${x.e.map(i=>exId[i]).filter(Boolean).map(e=>`<div class="ex"><button data-ex="${e.id}">${N(e.n)}</button><small>${esc(e.w)}</small><p>${X(e.h)}</p><p>コツ: ${X(e.t)}</p></div>`).join('')}</section><h3>伸ばす</h3><ul class="list">${x.s.map(stId).filter(Boolean).map(strow).join('')}</ul><h3>動きで見る</h3><ul class="list">${x.v.map(mvId).filter(Boolean).map(mvrow).join('')}</ul><p class="warn">学習用の一般的な案内で、診断ではありません。痛みが出たら中止してください。</p>`,'goal-'+id)}
function stretch(id){const x=stId(id);if(!x)return;light2(id,x.m,[],`<button class="back" data-home>← 戻る</button><h2 class="mid">${X(x.n)}</h2><p class="sub">${esc(x.w)}</p><p class="lead">${X(x.h)}</p><p>${X(x.t)}</p><h3><i class="k1"></i>${x.w.startsWith('走る前')?'使う筋肉':'伸びる筋肉'}</h3>${uniq(x.m)}<p class="warn">息を止めず、気持ちよく伸びるところで止めます。全力で走る直前は、長く止まって伸ばすより、動かしながら伸ばすほうが向いています。</p>`,'st-'+id)}

// ───── クイズ ─────
const RUNSET=['glutmax','glutmed','bflong','semiten','rectfem','vastlat','vastmed','gastromed','gastrolat','soleus','tibant','psoas','iliacus','addlong','addmag','sartorius','tfl','rectus','extob','lats','deltfront','deltrear','longiss'];
const QZ={place:['筋肉の場所','名前を見て、体の中からさわって答える'],name:['名前あて','光った筋肉の名前を4つから選ぶ'],work:['はたらき','はたらきから筋肉を選ぶ'],bone:['骨の場所','名前を見て、骨にさわって答える'],run:['走る筋肉','走りで使う筋肉だけを出題'],again:['まちがえた問題','前にまちがえたものだけを復習']};
const base=i=>byId[i].n.split(' ')[0],store=v=>{try{if(v)localStorage.setItem('jintai-wrong',JSON.stringify(v));return JSON.parse(localStorage.getItem('jintai-wrong')||'[]')}catch{return qzMem=v||qzMem}};let qzMem=[];
const shuf=a=>{a=a.slice();for(let i=a.length;i>1;){const j=Math.random()*i--|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const quizHome=()=>{const w=store().length;return`<p class="lead">3Dの体で、名前と場所を覚える。</p><ul class="list">${Object.keys(QZ).filter(k=>k!=='again'||w).map(k=>`<li><button data-qz="${k}"><b>${N(QZ[k][0])}${k==='again'?`(${w}問)`:''}</b><span>${esc(QZ[k][1])}</span></button></li>`).join('')}</ul>`};
function quizPool(){const big=new Set(meshes.filter(o=>o.userData.l==='sup'&&o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).getSize(v3()).length()>.13).map(o=>o.userData.c)),ok=x=>!/筋膜|靱帯|腱/.test(x.g),one=l=>[...new Map(l.map(x=>[base(x.id),x])).values()];return{sup:one(D.muscle.filter(x=>big.has(x.id)&&ok(x)&&x.r!=='head')),all:one(D.muscle.filter(x=>ok(x)&&!['head','hand'].includes(x.r)&&x.a)),bone:D.bone.filter(x=>['clavicle','scapula','humerus','radius','ulna','sternum','ribs','hip','sacrum','femur','patella','tibia','fibula','calcaneus','metatarsal','mandible','cervical','lumbar','thoracic','carpal'].includes(x.id))}}
function quizStart(k){stopMove();if(!base2())return wait();const P=quizPool(),sup=new Set(P.sup.map(x=>x.id));let l;
 if(k==='again')l=shuf(store()).filter(q=>byId[q.id]);else if(k==='run')l=shuf(RUNSET).map((id,i)=>({id,k:sup.has(id)&&i%2?'place':i%3?'name':'work'}));else l=shuf(k==='bone'?P.bone:k==='place'?P.sup:P.all).map(x=>({id:x.id,k}));
 if(!l.length){sec='quiz';qz=null;home();return}
 qz={k,l:l.slice(0,10),i:0,ok:0,miss:[]};sec='quiz';lit=null;hidden=[];hist=[];quizShow()}
function quizShow(){const q=qz.l[qz.i],x=byId[q.id];qz.done=false;qz.pick=null;exSel=null;sel=null;focus=false;touched=false;setSee(0);const P=quizPool();
 if(q.k==='place'||q.k==='bone'){mode=q.k==='bone'?'bone':'sup';paint();if(!qz.seen){go(whole(),dirv('front'),1.13);qz.seen=1}qz.opt=null}
 else{const far=shuf(P.all.filter(y=>base(y.id)!==base(x.id)&&y.a!==x.a&&(q.k==='name'||y.g!==x.g))),near=q.k==='name'?far.filter(y=>y.r===x.r):[];qz.opt=shuf([x,...[...new Set([...near.slice(0,2),...far])].slice(0,3)]);
  if(q.k==='name'){const L=picked({id:x.id,s:'',p:''}),sd=L.some(o=>o.userData.s)?'L':'';sel={id:x.id,s:sd,p:'',tp:''};mode=L.some(o=>o.userData.l==='sup')?'sup':'deep';setSee(.55);focus=mode==='deep';paint();go(boxOf(picked(sel)).expandByScalar(.14),facing(sel))}else{mode='sup';paint();go(whole(),dirv('front'),1.13)}}
 quizPanel()}
function quizPanel(){const q=qz.l[qz.i],x=byId[q.id],nm=N(base(x.id)),tx=q.k==='place'||q.k==='bone'?`<h2 class="mid">${nm}は、どこ?</h2><p>3Dの体を回して、さわって答えてください。</p>`:q.k==='name'?`<h2 class="mid">光っている筋肉の名前は?</h2>`:`<h2 class="mid">「${X(x.a)}」筋肉は?</h2>`;
 B.innerHTML=`<p class="sub">${esc(QZ[qz.k][0])} ${qz.i+1} / ${qz.l.length}</p>${tx}${qz.opt?`<div class="opts">${qz.opt.map((o,i)=>`<button data-ans="${i}" ${qz.done?'disabled':''} class="${qz.done?o===x?'yes':i===qz.pick?'no':'':''}">${N(base(o.id))}</button>`).join('')}</div>`:''}<div id="res" role="status">${qz.done?`<p class="lead ${qz.good?'yes':'no'}">${qz.good?'正解':'ざんねん'}${!qz.good&&qz.said?`。${qz.opt?'選んだのは':'さわったのは'}${N(qz.said)}`:''}</p><p><b>${N(x.n)}</b> ${X(x.a)}</p><div class="act"><button class="go" data-next>${qz.i+1<qz.l.length?'次の問題':'結果を見る'}</button></div>`:''}</div><button class="back" data-home>やめる</button>`;B.scrollTop=0;secs();if(qz.done&&!wide()){const r=$('res');B.scrollTop=Math.max(0,r.offsetTop+r.offsetHeight-B.offsetTop-B.clientHeight+8)}}
function grade(good,said){const q=qz.l[qz.i],x=byId[q.id];if(qz.done)return;qz.done=true;qz.good=good;qz.said=said;if(good)qz.ok++;else qz.miss.push(q);let w=store().filter(y=>!(y.id===q.id&&y.k===q.k));if(!good)w.push(q);store(w);const l=meshes.filter(o=>o.userData.c===x.id),sd=l.some(o=>o.userData.s);sel={id:x.id,s:sd?(qz.side||'L'):'',p:'',tp:''};mode=x.t==='bone'?'bone':l.some(o=>o.userData.l==='sup')?'sup':'deep';focus=mode==='deep';if(!good&&x.t!=='bone')setSee(.4);paint();if(!good||qz.opt)go(boxOf(picked(sel)).expandByScalar(.12),facing(sel));quizPanel();draw()}
function answer(u){if(qz.done||qz.opt)return;qz.side=u.s;const y=byId[u.c];grade(base(u.c)===base(qz.l[qz.i].id),y.n)}
function answerPick(i){if(qz.done)return;qz.pick=i;grade(qz.opt[i].id===qz.l[qz.i].id,base(qz.opt[i].id))}
function quizNext(){if(!qz)return;if(++qz.i<qz.l.length)return quizShow();const z=qz;qz=null;sel=null;focus=false;setSee(0);mode='sup';paint();go(whole(),dirv('front'),1.13);B.innerHTML=`<h2>${z.l.length}問中 ${z.ok}問正解</h2>${z.miss.length?`<h3>もう一度見ておくもの</h3>${link([...new Map(z.miss.map(q=>[q.id,byId[q.id]])).values()])}`:'<p>全問正解です。</p>'}<div class="act"><button data-qz="${z.k}">もう一度</button><button data-home>クイズを選ぶ</button></div>`;B.scrollTop=0;secs()}

let hist=[];$('see').addEventListener('input',e=>{setSee(e.target.value/100,true);paint()});
$('q').addEventListener('input',()=>{trail=[];stopMove();qz=null;if(sel||exSel){sel=null;exSel=null;focus=false;paint()}if(!wide()&&snap<1)setSnap(1);home()});
$('q').addEventListener('keydown',e=>{if(e.key==='Enter'){B.querySelector('.list button')?.click();e.target.blur()}});

// スマートフォン: パネルの高さは3段階
let snap=1;const hs=i=>i===2?innerHeight*.9:i?Math.max(innerHeight*.47,300):$('grip').offsetHeight+$('secs').offsetHeight+$('dock').offsetHeight;function sheetH(){return land()?0:hs(snap)}
function setSnap(i){snap=i;document.body.classList.toggle('tall',i===2&&!wide()&&!land());$('stage').parentNode.style.setProperty('--h',hs(i)+'px');size();dock()}
{const sh=$('sheet'),near=(h,dir)=>{const c=[0,1,2].map(hs);if(dir)return Math.max(0,Math.min(2,snap+dir));return c.reduce((a,v,i)=>Math.abs(v-h)<Math.abs(c[a]-h)?i:a,0)};
 let g=null;const st=(x,y,ok)=>{g={x,y,h:hs(snap),ok,on:false,t:performance.now()}},mvp=(x,y)=>{if(!g)return false;const dy=y-g.y;if(!g.on){if(Math.abs(dy)<8&&Math.abs(x-g.x)<8)return false;if(Math.abs(x-g.x)>Math.abs(dy)||!g.ok(dy)){g=null;return false}g.on=true;sh.style.transition='none'}sh.parentNode.style.setProperty('--h',Math.max(hs(0),Math.min(hs(2),g.h-dy))+'px');return true},en=y=>{if(!g)return;const q=g;g=null;sh.style.transition='';if(!q.on)return;const dy=y-q.y,v=dy/(performance.now()-q.t);setSnap(near(q.h-dy,Math.abs(v)>.45&&Math.abs(dy)<innerHeight*.3?(v>0?-1:1):0))};
 const G=$('grip');let moved=false;G.addEventListener('pointerdown',e=>{moved=false;G.setPointerCapture(e.pointerId);st(e.clientX,e.clientY,()=>true)});G.addEventListener('pointermove',e=>{if(mvp(e.clientX,e.clientY))moved=true});G.addEventListener('pointerup',e=>en(e.clientY));G.addEventListener('pointercancel',e=>en(e.clientY));G.addEventListener('click',()=>{if(!moved)setSnap(snap===1?2:1);moved=false});
 // 中身が一番上にあるとき、下へ引くとパネルが下がる
 B.addEventListener('touchstart',e=>{g=null;if(!wide()&&e.touches.length===1&&B.scrollTop<=0)st(e.touches[0].clientX,e.touches[0].clientY,dy=>dy>0)},{passive:true});B.addEventListener('touchmove',e=>{if(mvp(e.touches[0].clientX,e.touches[0].clientY)&&e.cancelable)e.preventDefault()},{passive:false});B.addEventListener('touchend',e=>en(e.changedTouches[0].clientY));B.addEventListener('touchcancel',()=>{if(g){g=null;setSnap(snap)}})}
addEventListener('resize',()=>{if(wide()){document.body.classList.remove('tall');if(sec==='find'){sec='look';home()}size()}else if(document.activeElement!==$('q'))setSnap(snap)});LAND.addEventListener('change',()=>{dk='';dock();setSnap(snap);if(mv)aimMove('def')});
// 片手ズーム: ＋−をなぞると、なめらかに拡大・縮小する
{const z=$('zoom'),by=k=>{fly=null;const d=cam.position.clone().sub(C.target),l=Math.min(14,Math.max(.05,d.length()*k));cam.position.copy(C.target).add(d.setLength(l));C.update();draw()};let y=null,far=0,no=false;
 z.addEventListener('pointerdown',e=>{y=e.clientY;far=0;no=false;z.setPointerCapture(e.pointerId)});z.addEventListener('pointermove',e=>{if(y===null)return;const d=e.clientY-y;far+=Math.abs(d);if(far<6)return;no=true;y=e.clientY;by(Math.exp(d*.011))});
 const up=e=>{if(y===null)return;y=null;if(no||e.type==='pointercancel')return;const r=z.getBoundingClientRect();by(e.clientY<r.top+r.height/2?.7:1.43);no=true};z.addEventListener('pointerup',up);z.addEventListener('pointercancel',up);z.addEventListener('click',e=>{if(e.detail||no)e.stopPropagation();no=false},true)}
new ResizeObserver(size).observe($('stage'));

// ───── 読み込み─────
// 面が粗い部位は、読み込み時に法線に沿ってふくらませながら4分割し、輪郭の角ばりをなくす
const ROUND=+(new URLSearchParams(location.search).get('round')??110);if(new URLSearchParams(location.search).has('dev'))window.__e=[];
function round(g){if(!(ROUND>0)||!g.index)return g;const P=g.attributes.position,N=g.attributes.normal,K=g.attributes.color,I=g.index.array,n=P.count;let e=0;for(let i=0;i<I.length;i+=3)e+=Math.hypot(P.getX(I[i])-P.getX(I[i+1]),P.getY(I[i])-P.getY(I[i+1]),P.getZ(I[i])-P.getZ(I[i+1]));e/=I.length/3;window.__e?.push([e,I.length/3]);if(e<ROUND||I.length>24000)return g;
 const p=[],q=[],k=[],ix=[],cut=new Map();for(let i=0;i<n;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));const a=[N.getX(i),N.getY(i),N.getZ(i)],l=Math.hypot(...a)||1;q.push(a[0]/l,a[1]/l,a[2]/l);k.push(K?K.getX(i):1,K?K.getY(i):1,K?K.getZ(i):1,1)}
 const mid=(a,b)=>{const key=a<b?a*n+b:b*n+a;let m=cut.get(key);if(m!==undefined)return m;m=p.length/3;cut.set(key,m);const M=[0,1,2].map(j=>(p[a*3+j]+p[b*3+j])/2),pr=v=>{const d=[0,1,2].reduce((t,j)=>t+(M[j]-p[v*3+j])*q[v*3+j],0);return[0,1,2].map(j=>M[j]-d*q[v*3+j])},A=pr(a),Bb=pr(b),dot=q[a*3]*q[b*3]+q[a*3+1]*q[b*3+1]+q[a*3+2]*q[b*3+2],w=dot>.5?.6:0;for(let j=0;j<3;j++)p.push(M[j]*(1-w)+(A[j]+Bb[j])/2*w);const s=[0,1,2].map(j=>q[a*3+j]+q[b*3+j]),l=Math.hypot(...s)||1;q.push(s[0]/l,s[1]/l,s[2]/l);for(let j=0;j<4;j++)k.push((k[a*4+j]+k[b*4+j])/2);return m};
 for(let i=0;i<I.length;i+=3){const a=I[i],b=I[i+1],c=I[i+2],x=mid(a,b),y=mid(b,c),z=mid(c,a);ix.push(a,x,z,x,b,y,z,y,c,x,y,z)}
 const r=new T.BufferGeometry();r.setAttribute('position',new T.BufferAttribute(new Float32Array(p),3));r.setAttribute('normal',new T.BufferAttribute(new Float32Array(q),3));r.setAttribute('color',new T.BufferAttribute(new Float32Array(k),4));r.setIndex(ix);g.dispose();return r}
const loader=new GLTFLoader();let got=0,total=1;
async function load(f){const r=await fetch(f+'.glb');if(!r.ok)throw Error(f+' '+r.status);const rd=r.body.getReader(),ch=[];for(;;){const{done,value}=await rd.read();if(done)break;ch.push(value);got+=value.length;$('bar').style.width=Math.min(100,got/total*100)+'%'}
 const g=await loader.parseAsync(await new Blob(ch).arrayBuffer(),'');root.add(g.scene);g.scene.updateMatrixWorld(true);const add=[];g.scene.traverse(o=>{if(!o.isMesh)return;o.geometry=round(o.geometry);o.geometry.computeBoundingBox();o.material=newMat();o.userData.ctr=o.geometry.boundingBox.getCenter(v3()).applyMatrix4(o.matrixWorld);meshes.push(o);add.push(o)});if(bound)bind(add,byId);if(mv){for(const o of add)o.frustumCulled=false;mv.drawn=-1}ready.add(f);if(f==='muscles')tint();paint();if(pend)open(...pend)}
function route(){const h=location.hash.slice(1);if(!h||h==='top'){if(mv||sel||exSel||qz){trail=[];stopMove();qz=null;lit=null;sel=null;exSel=null;focus=false;paint();home()}}else if(h.startsWith('ex-'))train(h.slice(3));else if(h.startsWith('mv-'))play(h.slice(3));else if(h.startsWith('goal-'))goal(h.slice(5));else if(h.startsWith('st-'))stretch(h.slice(3));else if(byId[h]&&sel?.id!==h)open(h)}
async function start(st){setSnap(1);try{[D,RB,MO]=await Promise.all(['data.json','ruby.json','more.json'].map(async f=>(await fetch(f)).json()));RB=makeRuby(RB);N=RB.name;X=RB.text;for(const t of['muscle','bone','organ'])for(const x of D[t])byId[x.id]=Object.assign(x,{t});D.ex.forEach(e=>exId[e.id]=e);total=D.size.bones+D.size.muscles;if(st.q)$('q').value=st.q;home();
 go(whole(),dirv('front'),1.13);cam.position.copy(fly?fly.c1.clone().add(v3().setFromSpherical(fly.z)):cam.position);C.target.set(0,.86,0);fly=null;requestAnimationFrame(loop);
 await Promise.all(['bones','muscles'].map(load));if(!org)$('load').hidden=true;if(mode==='organ'||tab==='organ')organs();if(!mv&&!qz&&!sel){const y=B.scrollTop,e=exSel;if(location.hash.length>1)route();if(e)B.scrollTop=y}}
 catch(e){console.error(e);$('loadt').textContent='読み込めませんでした。通信状況を確認して、ページを開き直してください。'}}
addEventListener('hashchange',route);
const hot=window.claude?.hot;hot?.snapshot?.(()=>({q:$('q').value}));hot?.ready?hot.ready(d=>start(d||{})):start(hot?.data??{});
if(/[?&]dev/.test(location.search))window.dev={play,goal,stretch,quizStart,go2,seek:t=>{mv.on=false;mv.t=t;draw()},mv:()=>mv,qz:()=>qz,pickAt:touch,open,train,C,R,meshes,byId:()=>byId,back,snap:()=>snap,cam,st:()=>({trail:trail.length,sec,mode,sel,focus,exSel,n:meshes.length,hidden:hidden.length})};
