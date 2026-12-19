import type {LibItem,Obj,TrackMap} from '../core/types';
import {parsePathD} from '../io/svgimport';
import {newObj} from '../engine/scene';

export const foxParts=[
  ['Patas distantes','#cf3d15','M38 17Q19 64-40 51l-43 12q-15 0-9-11l58-29zM81 19q22 28 58 22l29 6q15 4 8 13l-53 2q-46 1-76-23z'],
  ['Meias','#35233f','M-60 39l-32 13q-6 11 9 11l29-9zM145 42l23 5q15 4 8 13l-36 2z'],
  ['Cauda','url(#fur)','M20 27C-26 30-72 35-109-4q-30-30-78-29C-117-109-61-16-1-6z'],
  ['Ponta','#fff6db','M-187-33q41-46 102-17l-29 3 21 11-25 3 18 15-29-2q-21-13-58-13'],
  ['Corpo','url(#fur)','M-14-3C11-40 52-9 96-28L116 8Q102 56 37 47L5 41l-59 41q-16 5-12-9l43-51q-5-11 9-25'],
  ['Pata traseira','#35233f','M-46 49l11 20-19 13q-16 5-12-9z'],
  ['Peito','#fff6dc','M13 23q70 24 72-37l34 6q5 72-106 31'],
  ['Perna','#f56b1c','M70 11q28 4 68-9l45 1q14 4 4 15l-45 7q-80 31-72-14'],
  ['Pata dianteira','#35233f','M151 2l32 1q14 4 4 15l-39 6z'],
  ['Fita superior','#6039cd','M89-21C38-58 17-26-20-70l14 26-18 5c35 35 70 1 98 33z'],
  ['Fita inferior','#45249f','M83-14Q52-45 2-26l19 4-9 13q36-8 64 6'],
  ['Lenço','#7044ef','M73-40l47 21-14 22Q74 3 65-26z'],
  ['Orelha distante','#df4615','M108-56l34-43 1 59z'],
  ['Ponta da orelha','#35233f','M124-75l18-24 1 33z'],
  ['Cabeça','url(#fur)','M68-34l-18-10 17-4-14-6 19-5-5-52q19 4 47 43 26 0 38 27l37 7Q159 6 104-6z'],
  ['Orelha','#35233f','M67-111q11 1 27 19l-25 12z'],
  ['Interior','#ffbe72','M73-95l28 28-23 4z'],
  ['Focinho','#fff7df','M65-39q27-12 61 10l25-12 38 7Q139 25 65-39'],
  ['Nariz','#35233f','M176-35q18-5 15 3l-7 7q-9 0-8-10'],
  ['Sorriso','none','M144-27q6 8 16 2'],
] as const;
export function fox():LibItem{
  const objects:Obj[]=[],tracks:TrackMap={};
  const root=newObj('group','Faísca, a raposa',{rotation:-10});objects.push(root);
  const pivot=(name:string,x:number,y:number,angle:number,dur:number)=>{
    const group=newObj('group',name,{x,y,px:x,py:y},{},root.id);objects.push(group);
    tracks[group.id]={rotation:{cycle:'loop',k:[0,angle,0,-angle,0].map((v,i)=>({v,f:i*dur/4,i:'easeInOut'}))}};
    return group;
  };
  let parent=root;
  foxParts.forEach(([name,fill,d],i)=>{
    if(i===2)parent=pivot('Cauda',4,6,10,32);
    if(i===4||i===11)parent=root;
    if(i===9)parent=pivot('Fitas',76,-22,-10,16);
    if(i===12)parent=pivot('Cabeça',98,-20,4,48);
    const gradient=fill.startsWith('url');
    for(const path of parsePathD(d))objects.push(newObj('path',name,{
      fill:gradient?'#ff9c2b':fill,fill2:'#f24818',strokeWidth:fill==='none'?3:0,stroke:'#35233f'
    },{path,paint:gradient?{k:'linear',angle:80}:{k:'solid'}},parent.id));
  });
  const eye=newObj('ellipse','Olho',{x:131,y:-46,rx:5,ry:7,fill:'#35233f'},{},parent.id);
  const shine=newObj('ellipse','Reflexo',{x:132,y:-49,rx:1.6,ry:1.6,fill:'#ffffff'},{},parent.id);
  objects.push(eye,shine);
  tracks[eye.id]={scaleY:{cycle:'loop',k:[0,65,68,71,96].map(f=>({v:f===68?.08:1,f,i:'easeInOut'}))}};
  tracks[shine.id]={opacity:JSON.parse(JSON.stringify(tracks[eye.id].scaleY))};
  return {id:'atelier-fox',name:root.name,kind:'character',objects,tracks,ik:[],ext:[-200,-140,200,120],license:'Vetorano · CC0'};
}
