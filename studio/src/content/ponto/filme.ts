import type {Project} from '../../core/types';
import {uid} from '../../core/util';
import {flatShots,totalFrames} from '../../engine/scene';
import {ato1} from './abertura';
import {ato2} from './fuga';
import {ato3} from './final';
import {guia} from './guia';
import {blue,cream,ice,ink,lilac,mint,pink,red,shade,white,yellow} from './plano';
import {musica} from './som';

export function montarFilme(project:Project){
  project.meta={
    template:'ponto',author:'Vetorano Animator',license:'CC0-1.0',
    notes:'Ponto de fuga. Lia ensina um ponto a ficar parado. Pingo tem outros planos. ' +
      'Use Estudar para saltar aos exemplos. Bocas em Hold, pupilas independentes e piv\u00f4s nas juntas. ' +
      'Trilha original: Dois pontos. Esta \u00e9 uma c\u00f3pia edit\u00e1vel.',
  };
  project.palette=[ink,white,cream,ice,blue,mint,shade,yellow,pink,red,lilac];
  project.scenes=[
    {id:uid('sc'),name:'I. O ponto',shots:ato1()},
    {id:uid('sc'),name:'II. A fuga',shots:ato2()},
    {id:uid('sc'),name:'III. Outro fim',shots:ato3()},
  ];
  for(const {shot,idx} of flatShots(project)){
    const [frame,part]=guia[idx];
    shot.markers.push({f:frame-1,name:'Estudo: '+part});
    shot.markers.sort((a,b)=>a.f-b.f);
  }
  const audio=musica(totalFrames(project)/project.fps);
  project.assets[audio.meta.id]={...audio.meta};
  project.audio={asset:audio.meta.id,name:audio.meta.name,offset:0,volume:.9,mute:false};
  return {project,assets:[audio]};
}