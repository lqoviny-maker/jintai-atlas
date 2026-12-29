// 用語にルビを振る。漢字の並び全体を用語だけで区切れるときに振り、区切れないときは振らない(誤読を避ける)
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const reEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
export function makeRuby({all,prose}){
 const P=new Set(prose),mixed=Object.keys(all).filter(t=>/[^一-龥々]/.test(t)).sort((a,b)=>b.length-a.length),re=new RegExp(`(${[...mixed.map(reEsc),'[一-龥々]+'].join('|')})`),memo=new Map();
 const cut=(s,name)=>{const n=s.length,best=[[]];for(let i=1;i<=n;i++)for(let j=0;j<i;j++){const t=s.slice(j,i);if(best[j]&&Object.hasOwn(all,t)&&(name||P.has(t))&&(!best[i]||best[j].length+1<best[i].length))best[i]=[...best[j],[t,all[t]]]}return best[n]||[[s]]};
 const parts=(s,name)=>String(s??'').split(re).filter(Boolean).flatMap(t=>/[一-龥々]/.test(t)?mixed.includes(t)?name||P.has(t)?[[t,all[t]]]:[[t]]:cut(t,name):[[t]]);
 const html=(s,name)=>{const k=(name?1:0)+s;let v=memo.get(k);if(v===undefined){v=parts(s,name).map(([t,r])=>r?`<ruby>${esc(t)}<rt>${esc(r)}</rt></ruby>`:esc(t)).join('');memo.set(k,v)}return v};
 return{parts,name:s=>html(s??'',true),text:s=>html(s??'',false),yomi:s=>parts(s,true).map(p=>p[1]||p[0]).join('')}}
