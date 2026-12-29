import {NodeIO} from '@gltf-transform/core'; import {ALL_EXTENSIONS} from '@gltf-transform/extensions'; import draco from 'draco3dgltf'; import fs from 'fs';
import {MeshoptDecoder} from 'meshoptimizer';
if(!process.env.SRC)throw Error('SRC に元データのフォルダーを指定してください(README の「再ビルド」)');
export const DL=process.env.SRC.replace(/\/?$/,'/'); // 元データを clone したフォルダー
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'draco3d.decoder':await draco.createDecoderModule(),'meshopt.decoder':MeshoptDecoder});
export async function glb(f){const d=await io.read(DL+f),out=[];for(const n of d.getRoot().listNodes()){const m=n.getMesh();if(!m)continue;const M=n.getWorldMatrix();let pos=[],idx=[],col=[],base=0;for(const p of m.listPrimitives()){const P=p.getAttribute('POSITION'),C=p.getAttribute('COLOR_0'),I=p.getIndices(),v=[0,0,0],c=[1,1,1,1];for(let i=0;i<P.getCount();i++){P.getElement(i,v);pos.push(M[0]*v[0]+M[4]*v[1]+M[8]*v[2]+M[12],M[1]*v[0]+M[5]*v[1]+M[9]*v[2]+M[13],M[2]*v[0]+M[6]*v[1]+M[10]*v[2]+M[14]);if(C){C.getElement(i,c);col.push(c[0],c[1],c[2])}}
for(let i=0;i<I.getCount();i++)idx.push(I.getScalar(i)+base);base+=P.getCount()}
out.push({name:(n.getExtras().name||n.getName()).replace(/^exp_/,''),x:n.getExtras(),pos:new Float32Array(pos),idx:new Uint32Array(idx),col:col.length?new Float32Array(col):null})}return out}
export function atlas(){const a=JSON.parse(fs.readFileSync(DL+'human-atlas/public/models/atlas.json')),bufs={};return a.parts.map(p=>({...p,get(){const b=bufs[p.chunk]??=fs.readFileSync(DL+`human-atlas/public/models/body-${p.chunk}.bin`);const s=(o,n)=>b.buffer.slice(b.byteOffset+o,b.byteOffset+o+n);const big=(p.vertexCount>65535);
return{name:p.name,pos:new Float32Array(s(p.positions,p.vertexCount*12)),idx:Uint32Array.from(p.idx32||big||p.indexType==='u32'?new Uint32Array(s(p.indices,p.indexCount*4)):guess(s,p))}}}))}
function guess(s,p){const a=new Uint32Array(s(p.indices,p.indexCount*4));return a.every(i=>i<p.vertexCount)?a:new Uint16Array(s(p.indices,p.indexCount*2))}
export function bb(p){const l=[1e9,1e9,1e9],h=[-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){l[i%3]=Math.min(l[i%3],p[i]);h[i%3]=Math.max(h[i%3],p[i])}return[l,h].map(a=>a.map(x=>+x.toFixed(4)))}
