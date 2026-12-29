// content/{stretches,goals}.txt → public/more.json。存在しないIDがあれば失敗する
import fs from 'node:fs';import{MOVES,GROUPS}from'../public/moves.js';
import{fileURLToPath}from'node:url';const root=fileURLToPath(new URL('../',import.meta.url)),D=JSON.parse(fs.readFileSync(root+'public/data.json'));
const read=(f,n)=>fs.readFileSync(root+'content/'+f+'.txt','utf8').split(/\r?\n/).filter(l=>l.trim()&&l[0]!=='#').map(l=>{const a=l.split('|');if(a.length!==n)throw Error(f+': 列数 '+a.length+' '+l.slice(0,30));return a}),sp=s=>s.split(' ').filter(Boolean);
const M=new Set(D.muscle.map(x=>x.id)),E=new Set(D.ex.map(x=>x.id)),bad=[];
const st=read('stretches',7).map(([id,n,k,w,h,t,m])=>({id,n,k,w,h,t,m:sp(m)})),S=new Set(st.map(x=>x.id)),V=new Set(MOVES.map(x=>x.id));
const go=read('goals',11).map(([id,n,k,w,d,a,b,e,s,v,c])=>({id,n,k,w,d,a:sp(a),b:sp(b),e:sp(e),s:sp(s),v:sp(v),c}));
const chk=(l,set,w)=>l.forEach(i=>set.has(i)||bad.push(w+': '+i));
for(const x of st)chk(x.m,M,x.id);for(const x of go){chk([...x.a,...x.b],M,x.id);chk(x.e,E,x.id);chk(x.s,S,x.id);chk(x.v,V,x.id)}
for(const k in GROUPS)chk(GROUPS[k],M,k);for(const m of MOVES)for(const p of m.phases){chk(p.ex||[],E,m.id);chk((p.use||[]).map(u=>u[0]),new Set(Object.keys(GROUPS)),m.id)}for(const m of MOVES)chk(m.act.map(a=>a[0]),new Set(Object.keys(GROUPS)),m.id);
if(bad.length){console.error(bad.join('\n'));process.exit(1)}
fs.writeFileSync(root+'public/more.json',JSON.stringify({st,go}));console.log('ストレッチ',st.length,'悩み・目的',go.length,'動き',MOVES.length);
