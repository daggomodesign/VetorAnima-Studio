import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {TEMPLATES} from '../src/content/projects';
import {guia} from '../src/content/ponto/guia';
import {evalShot,flatShots,totalFrames} from '../src/engine/scene';
import {frameSVG} from '../src/engine/render';
import {parseProject} from '../src/io/native';
import {dataURLToBytes} from '../src/io/assets';
import {wavInfo} from '../src/io/audio';

const template=TEMPLATES.find(t=>t.id==='ponto')!;
const {project:a}=template.build();
const {project:b}=template.build();
assert.notEqual(a.id,b.id);assert.notEqual(a.audio!.asset,b.audio!.asset);
const source=b.scenes[0].shots[0];
const before=frameSVG(b,32,{quality:'full'});
a.scenes[0].shots[0].objects.forEach(o=>{o.p.fill='#123456';o.name='alterado'});
a.scenes[0].shots[0].tracks.camera.zoom.k[0].v=3;
assert.equal(frameSVG(b,32,{quality:'full'}),before);
const file=process.argv[2]||'public/Ponto-de-fuga.vanim';
const {doc,issues}=await parseProject(readFileSync(file));assert.deepEqual(issues,[]);
const p=doc.project,fl=flatShots(p);
assert.equal(p.meta.template,'ponto');assert.equal(p.width,1280);assert.equal(p.height,720);
assert.equal(p.fps,24);assert.equal(totalFrames(p),3168);assert.equal(fl.length,25);assert.equal(p.scenes.length,3);
assert.notEqual(source.id,fl[0].shot.id);
const {doc:study}=await parseProject(readFileSync('docs/atelier/Estudo.vanim'));
const take=study.project.scenes[0].shots[0];let preserved=0;
for(const [id,props] of Object.entries(take.tracks)){
  const name=take.objects.find(o=>o.id===id)!.name;
  const dst=fl[4].shot,part=dst.objects.find(o=>o.name===name)!;
  for(const [key,tr] of Object.entries(props)){
    assert.deepEqual(dst.tracks[part.id][key],tr,'Take original: '+name+'.'+key);
    preserved+=tr.k.length;
  }
}
const ids=new Set<string>();let objects=0,tracks=0,keys=0,paths=0,frames=0,markers=0;
const rows=[];
for(const {shot,start,idx} of fl){
  const local=new Set(shot.objects.map(o=>o.id));
  assert.equal(local.size,shot.objects.length);
  const [q,name]=guia[idx];assert.ok(shot.markers.some(m=>m.f===q-1));
  assert.ok(shot.objects.some(o=>o.name===name),name);
  assert.ok(shot.markers.every(m=>m.f>=0&&m.f<shot.dur));
  markers+=shot.markers.length;
  for(const o of shot.objects){
    assert(!ids.has(o.id));ids.add(o.id);objects++;
    if(o.type==='path')paths++;
    if(o.parent)assert(local.has(o.parent));
    assert.notEqual(o.type,'image');
  }
  let count=0;
  for(const [id,map] of Object.entries(shot.tracks)){
    assert(id==='camera'||local.has(id));
    for(const tr of Object.values(map)){
      tracks++;count+=tr.k.length;
      assert(tr.k.every((k,i)=>Number.isInteger(k.f)&&k.f>=0&&k.f<shot.dur&&(!i||k.f>tr.k[i-1].f)));
    }
  }
  keys+=count;
  const group=evalShot(shot,q-1,p.fps);
  assert.equal(group.byId.size,local.size);
  for(let f=0;f<shot.dur;f++){
    const svg=frameSVG(p,start+f,{quality:'full',transitions:true,ids:false});
    assert(!/NaN|Infinity|undefined/.test(svg),shot.name+': '+f);
    assert(svg.includes('<path')||svg.includes('<ellipse'));
    frames++;
  }
  rows.push({name:shot.name,seconds:start/p.fps,frames:shot.dur,objects:shot.objects.length,keys:count});
}
const wav=wavInfo(dataURLToBytes(doc.assets[p.audio!.asset].data));assert.equal(wav?.seconds,132);
const result={shots:fl.length,scenes:p.scenes.length,frames,fps:p.fps,objects,paths,tracks,keys,markers,preserved,wav};
console.log(result);
writeFileSync('validation/curta.json',JSON.stringify({...result,rows},null,2));