// Contact sheet input: native SVG frames, not a second rendering engine.
import { mkdirSync, writeFileSync } from 'node:fs';
import { flatShots } from '../../src/engine/scene';
import { frameSVG } from '../../src/engine/render';
import { blankProject } from '../../src/content/projects';
import type { Shot } from '../../src/core/types';

const p=blankProject('Dailies');
for(const name of process.argv.slice(2)){
  const mod=await import('../../src/content/ponto/'+name+'.ts');
  const fn=Object.keys(mod).find(k=>/^ato\d$/.test(k));
  const shots:Shot[]=mod[fn!]();p.scenes[0].shots=shots;
  mkdirSync('.work/'+name,{recursive:true});
  for(const {shot,start} of flatShots(p)){
    for(let i=0;i<6;i++){
      const frame=Math.min(shot.dur-1,Math.floor(shot.dur*[.09,.23,.41,.55,.72,.93][i]));
      writeFileSync(`.work/${name}/${shot.name.slice(0,2)}-${i}.svg`,frameSVG(p,start+frame,{quality:'full',transitions:true,ids:false}));
    }
    console.log(shot.name,start/24,shot.objects.length);
  }
}