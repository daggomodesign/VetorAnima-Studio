import { strict as assert } from 'node:assert';
import {writeFileSync,mkdirSync} from 'node:fs';
import {TEMPLATES} from '../src/content/projects';
import {frameSVG} from '../src/engine/render';
import {flatShots} from '../src/engine/scene';
import {serializeProject,parseProject} from '../src/io/native';
import {BUILTIN_LIBRARY} from '../src/content/library';
const report=[];
for(const tp of TEMPLATES){
 const {project,assets=[]}=tp.build();const {bytes}=await serializeProject(project,Object.fromEntries(assets.map(a=>[a.meta.id,a])));
 const {doc,issues}=await parseProject(bytes);assert.deepEqual(issues,[]);assert.equal(doc.project.id,project.id);
 let count=0;
 for(const {shot,start} of flatShots(doc.project)){
  for(const props of Object.values(shot.tracks))for(const track of Object.values(props))assert(track.k.every((k,i)=>i===0||k.f>track.k[i-1].f),tp.name+': '+shot.name);
  const samples=new Set([0,1,shot.dur-1,Math.floor(shot.dur/2),...Array.from({length:shot.trIn.dur+1},(_,j)=>j)]);
  for(let j=0;j<shot.dur;j+=8)samples.add(j);
  for(const f of samples){const svg=frameSVG(doc.project,start+f,{quality:'full',transitions:true});assert(!/NaN|Infinity|undefined/.test(svg),tp.name+' '+f);count++}
 }
 report.push({id:tp.id,shots:flatShots(project).length,sampledFrames:count,vanimBytes:bytes.length});console.log(tp.id,count);
}
mkdirSync('validation',{recursive:true});writeFileSync('validation/models.json',JSON.stringify({library:BUILTIN_LIBRARY.length,report},null,2));console.log('Biblioteca',BUILTIN_LIBRARY.length);
