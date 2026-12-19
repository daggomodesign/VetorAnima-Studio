import type { Obj } from '../../core/types';
import { ink, white, type Part, type Plano, type Route } from './plano';

type Mood = 'riso' | 'fala' | 'sorri' | 'ops' | 'brava' | 'seca' | 'triste' | 'feliz' | 'sono';
// Mouth index, brow angle, lid opening, eyebrow height, open mouth width.
const expressions:Record<Mood,number[]>={
  riso:[1,2,1,-2,1.08],fala:[1,-6,.98,0,.8],sorri:[0,5,.96,0,1],ops:[2,-10,1.05,-8,1],
  brava:[4,34,.76,6,1],seca:[3,13,.72,5,1],triste:[3,-24,.91,2,1],feliz:[1,0,0,-2,1.14],sono:[0,-12,0,4,1],
};
// Local frame, acting, head tilt, gaze, arm gesture, vertical gaze.
type Cue=[number,Mood,number,number,number,number?];
export function lia(s:Plano,x:number,y:number,k:number,cues:Cue[],blinks:number[]=[],mirror=false){
  const part=s.part('Lia',x,y,k),{root,get}=part;
  if(mirror)root.p.scaleX=-k;
  const head=get('Cabe\u00e7a'),hair=get('Coque e la\u00e7o'),browL=get('Sobrancelha E'),browR=get('Sobrancelha D');
  const body=get('Tronco'),arm=get('Ombro D'),elbow=get('Cotovelo D'),other=get('Ombro E');
  const eyes=get('Olhos'),mouth=get('Bocas'),l=get('Pupila E'),r=get('Pupila D');
  const variants=['Sorriso','Riso','Espanto','S\u00e9ria','Careta'].map(get);
  const lids=s.group('P\u00e1lpebras',0,0,1,head);
  s.line('Fechado E',[[425,283],[469,263,32,-1],[510,277]],11,ink,lids);
  s.line('Fechado D',[[554,275],[589,257,25,0],[624,268]],10,ink,lids);
  let last:number[]=[];
  const pose=(o:Obj,prop:string,values:[number,number][],anticipate=6)=>{
    let prev=values[0][1];
    for(const [f,v] of values){
      if(f&&prev===v)continue;
      if(f)s.key(o,prop,Math.max(f-anticipate,s.sh.tracks[o.id]?.[prop]?.k.at(-1)?.f??0),prev);
      s.key(o,prop,f,v);prev=v;
    }
  };
  const value=(o:Obj,p:string,read:(c:Cue,i:number)=>number,span?:number)=>pose(o,p,cues.map((v,i)=>[v[0],read(v,i)]),span);
  value(head,'rotation',v=>v[2],9);
  value(head,'y',v=>v[1]==='ops'?369:v[1]==='brava'?387:380,7);
  value(hair,'rotation',v=>v[2]*-.8,13);
  value(body,'rotation',v=>v[2]*.31,10);
  value(arm,'rotation',v=>v[4],10);
  value(elbow,'rotation',(v,i)=>v[4]>30?34:v[4]<-12?-16:i%2?-27:9,7);
  value(get('M\u00e3o D'),'rotation',v=>v[4]>.5?11:-12,5);
  value(other,'rotation',v=>-v[4]*.46,12);
  value(get('Cotovelo E'),'rotation',v=>v[1]==='brava'?-37:v[1]==='feliz'?18:0,10);
  value(browL,'rotation',v=>expressions[v[1]][1]);
  value(browR,'rotation',v=>-expressions[v[1]][1]*.86);
  for(const b of [browL,browR])value(b,'y',v=>b.p.y+expressions[v[1]][3]);
  value(l,'x',v=>472+v[3],3);value(r,'x',v=>589+v[3]*.89,3);
  value(l,'y',v=>271+(v[5]||0),3);value(r,'y',v=>261+(v[5]||0)*.89,3);
  value(eyes,'x',v=>530+v[3]*.19,4);
  value(mouth,'x',v=>538+v[3]*.52,6);
  value(mouth,'scaleX',v=>expressions[v[1]][4],3);
  value(mouth,'scaleY',v=>v[1]==='fala'?.78:1,3);
  value(eyes,'scaleY',v=>expressions[v[1]][2]||.04,4);
  for (const [f,m] of cues){
    const [index,,open]=expressions[m];
    variants.forEach((o,i)=>{const on=Number(i===index);if(last[i]!==on)s.key(o,'opacity',f,on,'hold');last[i]=on});
    s.key(lids,'opacity',f,open?0:1,'hold');s.key(eyes,'opacity',f,open?1:0,'hold');
  }
  for (const f of blinks){
    const open=expressions[cues.filter(v=>v[0]<=f).at(-1)![1]][2];
    if(!open)continue;
    s.t(eyes,'scaleY',[[f-2,open],[f,.03],[f+2,.04],[f+4,open]]);
    s.t(eyes,'opacity',[[f,0],[f+3,1]],'hold');s.t(lids,'opacity',[[f,1],[f+3,0]],'hold');
  }
  // Offset breathing from the quicker changes in the eyebrows and hands.
  s.loop(body,'scaleY',71,[1,1.037,1]);s.loop(get('Franja e estrela'),'rotation',69,[0,1.4,0]);
  return {...part,head,body,arm,elbow,eyes,mouth};
}

type DotMood='alegre'|'olha'|'triste'|'dorme'|'assobio'|'neutro';
export function pingo(s:Plano,x:number,y:number,k:number,cues:[number,DotMood,number?,number?][]=[[0,'alegre']],blinks:number[]=[],parent?:Obj){
  const a=s.part('Pingo',x,y,k,parent),{get,root}=a;
  const mask=get('Carinha'),eyes=[get('Olho de Pingo E'),get('Olho de Pingo D')],smile=get('Risinho');
  const whistle=s.oval('Boquinha',927,331,7,8,ink,mask);
  const brows=[s.line('Sobrancelha',[[893,292],[907,284]],5,ink,mask),s.line('Sobrancelha',[[945,285],[959,292]],5,ink,mask)];
  const closed=[903,951].map(cx=>s.line('Soneca',[[cx-10,310],[cx,315,7,0],[cx+10,310]],5,ink,mask));
  for(const [f,m,dx=0,dy=0] of cues){
    const sad=m==='triste',sleep=m==='dorme';
    if(f){
      const last=cues.filter(t=>t[0]<f).at(-1)!;
      s.move(mask,[[Math.max(last[0],f-5),927+(last[2]||0),315+(last[3]||0)]]);
    }
    s.move(mask,[[f,927+dx,315+dy]]);
    s.key(mask,'opacity',f,m==='neutro'?0:1,'hold');
    s.key(smile,'scaleY',f,sad?-1:m==='olha'?.4:1,'hold');
    s.key(smile,'opacity',f,m==='assobio'?0:1,'hold');
    s.key(whistle,'opacity',f,m==='assobio'?1:0,'hold');
    eyes.forEach(o=>s.key(o,'scaleY',f,sleep?0:1));
    closed.forEach(o=>s.key(o,'opacity',f,sleep?1:0,'hold'));
    brows.forEach(o=>s.key(o,'opacity',f,sad?1:0,'hold'));
  }
  for(const f of blinks)for(const o of eyes)s.t(o,'scaleY',[[f-2,1],[f,.12],[f+2,.12],[f+4,1]]);
  return {...a,mask,root};
}

export function bounce(s:Plano,dot:Part,path:Route,landings:number[],stretch=1){
  const o=dot.root,k=o.p.scaleX;
  s.move(o,path);s.scale(o,[[0,k]]);
  for(const f of landings){
    s.scale(o,[[f-8,k],[f-3,.83*k,1.2*k],[f,(1+.36*stretch)*k,(1-.34*stretch)*k],[f+4,.89*k,1.11*k],[f+9,k]]);
    const [,x,y]=path.find(p=>p[0]===f)!;
    const impact=s.group('Contato',x,y+52*k);impact.p.scaleY=.22;
    s.ring(0,0,97*k,f,'#ff7978',impact,9);
  }
}

export function run(s:Plano,a:Part){
  const {get}=a;
  for(const [part,sign] of [['Perna E',1],['Perna D',-1],['Ombro D',1],['Ombro E',-1]] as const){
    const o=get(part),off=part==='Ombro D'?33:part==='Ombro E'?-8:0;
    delete s.sh.tracks[o.id];
    s.loop(o,'rotation',18,[-46*sign+off,3+off,46*sign+off,-3+off,-46*sign+off]);
  }
  const hair=get('Coque e la\u00e7o');delete s.sh.tracks[hair.id];s.loop(hair,'rotation',9,[14,-21,14]);
  const hand=get('Cotovelo D');delete s.sh.tracks[hand.id];s.loop(hand,'rotation',18,[-22,12,-22]);
}

export function sweat(s:Plano,part:Part,f:number){
  const drop=s.path('Suor',[[644,195],[668,243,-1,17],[648,265,-16,1],[627,245,-1,-13]],'#64ccff',6,part.get('Cabe\u00e7a'));
  s.pop(drop,f,f+37);s.t(drop,'y',[[f,207],[f+28,259],[f+36,303]]);
  s.oval('Luz',-9,10,4,9,white,drop);
}