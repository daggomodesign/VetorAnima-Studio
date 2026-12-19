// Empacota as matrizes realmente exportadas no editor; nao recria geometria.
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {parseProject} from '../../src/io/native';
import {descendants} from '../../src/engine/scene';
import type {Obj,TrackMap} from '../../src/core/types';

const data:Record<string,{objects:Obj[];tracks:TrackMap}>={};
for(const f of ['Estudo','Letreiro','Tracos']){
  const {doc,issues}=await parseProject(readFileSync('docs/atelier/'+f+'.vanim'));
  assert.deepEqual(issues,[]);
  const sh=doc.project.scenes[0].shots[0];
  for(const o of sh.objects.filter(o=>!o.parent)){
    const objects=[o,...descendants(sh,o.id)],tracks:TrackMap={};
    for(const obj of objects)if(sh.tracks[obj.id])tracks[obj.id]=sh.tracks[obj.id];
    assert.ok(!data[o.name]);data[o.name]={objects,tracks};
  }
}
assert.equal(data.Lia.objects.length,98);
assert.equal(data.Pingo.objects.length,11);
console.log(Object.keys(data));
mkdirSync('src/content/ponto',{recursive:true});
writeFileSync('src/content/ponto/pranchas.json',JSON.stringify(data,(_,v)=>typeof v==='number'?Math.round(v*1000)/1000:v));