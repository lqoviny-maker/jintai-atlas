// content/ruby.txt + 各部位の「かな」→ public/ruby.json。名称にルビの抜けがあれば一覧を出して失敗する
import fs from 'node:fs';import{GN}from'../public/moves.js';
import{fileURLToPath}from'node:url';const root=fileURLToPath(new URL('../',import.meta.url)),D=JSON.parse(fs.readFileSync(root+'public/data.json'));
const all={},prose={},seen={};const add=(t,k)=>{const star=k[0]==='*';k=k.replace('*','');if(seen[t]&&seen[t]!==k)console.warn('読みの重複:',t,seen[t],k);seen[t]=k;all[t]=k;if(!star)prose[t]=k};
for(const x of[...D.muscle,...D.bone,...D.organ]){const n=x.n.split(/[ ・()]+/).filter(Boolean),k=x.k.split(' ');if(n.length===k.length||n.length===1)n.forEach((t,i)=>/^[一-龥々]+$/.test(t)&&add(t,(t.length<2||n.length>1&&i&&/部$|頭$|^.$/.test(t)?'*':'')+k[i]))}
for(const l of fs.readFileSync(root+'content/ruby.txt','utf8').split(/\r?\n/)){if(!l.trim()||l[0]==='#')continue;const w=l.trim().split(/\s+/);if(w.length%2)throw Error('語と読みの数が合わない: '+l.slice(0,40));for(let i=0;i<w.length;i+=2){if(!/^\*?[ぁ-んー・]+$/.test(w[i+1]))throw Error('読みがおかしい: '+w[i]+' '+w[i+1]);add(w[i],w[i+1])}}
fs.writeFileSync(root+'public/ruby.json',JSON.stringify({all,prose:Object.keys(prose)}));
const {makeRuby}=await import('../public/ruby.js');const r=makeRuby({all,prose:Object.keys(prose)});
const S=new Set([...D.ex.map(x=>x.n),...Object.values(GN)]);for(const x of[...D.muscle,...D.bone,...D.organ]){for(const f of'ngoivj')if(x[f])S.add(x[f]);for(const[a]of x.st||[])S.add(a)}
for(const f of['muscles','bones','organs']){const b=fs.readFileSync(root+`public/${f}.glb`),n=b.readUInt32LE(12);for(const q of JSON.parse(b.subarray(20,20+n)).nodes)if(q.extras?.p)S.add(q.extras.p)}
const miss=new Set();for(const s of S)for(const p of r.parts(s,true))if(!p[1]&&/[一-龥]/.test(p[0]))miss.add(p[0]+' ← '+s);
console.log(Object.keys(all).length+'語、名称 '+S.size+'件を検査、ルビなし '+miss.size+'件');if(miss.size){console.log([...miss].join('\n'));process.exitCode=1}
