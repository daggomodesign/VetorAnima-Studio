// Dois pontos: original cue sheet for the 24 fps cut. WAV is generated locally,
// only on first use, so the HTML needs neither a media host nor an audio codec.
import type { Asset } from '../../core/types';
import { uid } from '../../core/util';
import { encodeWav } from '../../io/audio';
import { bytesToDataURL } from '../../io/assets';

const sr=16000;
const chords=[
  [48,55,60,64,69,74], [45,52,57,60,64,71], [41,48,57,60,64,67], [43,50,55,59,62,69],
  [50,57,60,65,69,72], [43,50,59,62,65,69], [40,47,55,59,62,67], [45,52,56,61,64,67],
];
const bars=[0,2,0,1,4,5, 0,6,4,5, 2,3,1,7,4,3, 0,6,2,5,
  1,7,4,7, 1,5,0,2, 4,5,1,7, 4,7,1,1, 1,1,1,1,
  4,6,2,0,5, 0,2,0,1,4, 2,5,0,6,2,3, 0,1,2,3,4,5, 0,2,5,0];
// Sixteen slots per bar; a zero is a rest. Lead and bass alternate entrances.
const tunes=[
  [76,0,0,79,0,0,81,0,0,0,79,0,74,0,72,0],
  [69,0,0,0,72,0,0,0,76,0,77,0,76,0,0,0],
  [0,0,0,0,0,0,72,0,69,0,0,67,0,0,64,0],
  [67,0,0,0,0,0,0,0,0,0,71,0,0,0,74,0],
  [69,0,72,0,76,0,0,74,0,0,72,0,71,0,0,0],
  [0,0,68,0,69,0,72,0,71,0,69,0,64,0,0,67],
  [72,0,0,0,0,0,67,0,0,0,0,0,64,0,0,0],
  [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
  [74,0,0,0,0,0,0,0,77,0,0,0,76,0,0,0],
  [79,0,0,0,0,0,81,0,0,0,84,0,83,0,0,0],
  [84,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
];

export function score(seconds:number){
  const n=sr*seconds,out=new Float32Array(n),wave=Float32Array.from({length:4096},(_,i)=>Math.sin(i*Math.PI/2048));
  const sine=(phase:number)=>wave[Math.trunc(phase)&4095];
  let seed=104;
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)/2147483648);
  type Timbre='wood'|'bass'|'bell'|'strings'|'paper'|'pop';
  function sound(t:number,f:number,d:number,vol:number,kind:Timbre,sweep=0){
    const start=Math.floor(t*sr),count=Math.min(Math.floor(d*sr),n-start);
    const dt=4096/sr,half=kind==='strings',slope=sweep*dt/count;
    const attack=sr*(half?.12:kind==='pop'?.005:.002);
    const decay=Math.exp((half?-1.4:kind==='bell'?-5:-6)/count);
    let step=f*dt,p=0,amplitude=vol,prev=0;
    for(let j=0;j<count;j++){
      let v=sine(p);
      if(kind==='paper'){
        const z=noise();v=(z-prev)*.52+v*.22;prev=z;
      }else if(kind==='wood')v+=amplitude/vol*(.45*sine(p*2.01)+.19*sine(p*3.98));
      else if(kind==='bass')v+=.34*sine(p*2)+.17*sine(p*3);
      else if(kind==='bell')v+=.38*sine(p*2.005)+.21*sine(p*3.014)+.09*sine(p*4.23);
      else if(kind==='strings')v=(v+sine(1.003*p)+.54*sine(2*p))*.48;
      else v+=.23*sine(p*2);
      out[start+j]+=v*amplitude*Math.min(1,j/attack,(count-j)/(half?sr*.33:100));
      p+=step;step+=slope;amplitude*=decay;
    }
  }
  const hz=(note:number)=>440*Math.pow(2,(note-69)/12);
  for(const [i,c] of bars.entries()){
    const t=i*2,h=chords[c],chase=i>=21&&i<33,quiet=i>=34&&i<46,sky=i>=53&&i<62;
    if(i>=35&&i<=39)continue;
    const melody=chase?[4,5,4,7,4,5,2,5][i%8]:quiet?[8,7,6,7][i%4]:
      i===65?10:i===64?7:i<2?i:sky?[9,1,6,3][i%4]:[0,7,2,3,6,7,2,7][i%8];
    for(const [j,note] of tunes[melody].entries()){
      if(!note)continue;
      const when=t+j*.125+(j%2?.029:0);
      sound(when,hz(note-(chase?12:0)),quiet||sky||i===65?1.4:.67,quiet?.051:.087,quiet||sky||i===65?'bell':'wood');
      if(i===0||sky||i===65)sound(when+.013,hz(note-12),1.05,.044,'bell');
    }
    if(quiet||sky||i===65)for(const note of h.slice(1,5))sound(t,hz(note),2.18,quiet?.027:.036,'strings');
    if(quiet)continue;
    for(const j of chase?[0,2,4,6]:i===65?[0]:[0,4,7]){
      sound(t+j*.25,hz(h[j===4?1:0]-12),chase?.54:.92,j===7?.066:.127,'bass',-5);
    }
    if(i===65)continue;
    for(const j of chase?[1,3,5,7]:[2,6]){
      const u=t+j*.25+(chase?.025:.009);
      for(const a of [2,3,4])sound(u+(a-2)*.009,hz(h[a]),.33,chase?.049:.042,'wood');
      sound(u,220,.187,.048,'paper');
    }
    for(let j=0;j<8;j++){
      const u=t+j*.25+(j%2?.024:0);
      if(chase||sky||i%2===0)sound(u,8330-j*90,.09,j%2?.018:.029,'paper');
      if(!(j%4))sound(u,98,.22,.083,'pop',-79);
    }
  }

  // Foley is timed against cuts rather than the musical grid.
  const plink=(at:number,key:number)=>{
    sound(at,hz(key),.37,.185,'pop',220);sound(at+.055,hz(key+7),.42,.072,'bell');
  };
  const tap=(at:number)=>{sound(at,157,.31,.16,'pop',-126);sound(at,748,.12,.07,'paper')};
  for(const at of [10,40,90]){
    sound(at,920,.47,.066,'pop',-790);tap(at+.5);plink(at+.79,74);
  }
  for(const [at,key] of [[.4,72],[.83,76],[4.44,73],[5.56,69],[7.41,72],[15.75,74],[16.64,79],[19.28,79],[20.47,86],[22.93,79],[24.54,76],[25.33,83],[28.1,76],[32.89,64],[36.12,72],[37.29,76],[38.33,79],[39.12,84],[47.44,72],[59.45,77],[66.24,87],[68.45,76],[77.46,79],[80.6,67],[80.92,71],[81.24,74],[81.54,79],[86.3,72],[96.3,79],[97.72,74],[103.16,84],[108.94,78],[111.45,76],[113.54,81],[116.18,84],[118.72,76],[120.87,72],[123.33,72],[125.58,79],[126.04,84],[128.83,67],[129.46,74],[130.53,84]])plink(at,key);
  for(const at of [31.97,44.34,45.21,46.42,47.42,47.5,56.63,57.3,58.28,62.96,64.07,65.52,66.67,93.31,103.09,115.44,120.87])tap(at);
  for(const at of [12.9,14.1,43.2,45.86,48.9,51.08,52.47,56.87,59.54,61.68,65.32,96.12,104.42,106.03,107.06,119.13,127.39,129.91]){
    sound(at,390,.42,.041,'paper',290);sound(at+.04,414,.28,.052,'pop',-133);
  }
  for(let j=0;j<27;j++)sound(43+j*.247,94+j%2*27,.13,.044,'wood');
  sound(46.23,319,.63,.12,'pop',714);sound(59.46,386,.71,.124,'pop',829);
  sound(65.5,117,.64,.34,'pop',-89);sound(65.52,978,.87,.122,'bell');sound(65.57,1458,.79,.076,'bell');
  sound(70.83,hz(60),2.98,.11,'bell');sound(73.4,hz(57),3.01,.063,'bell');
  sound(77.47,676,1.72,.048,'bell');sound(78.35,hz(55),2.73,.078,'strings');
  for(const [j,m] of [60,64,67,69,72,76,79,81,84].entries())sound(111.59+j*.217,hz(m),1.21,.095,'bell');
  for(let j=0;j<3;j++)sound(130.76+j*.092,hz([72,76,79][j]),1.19,.103,'bell');
  const echo=2933;let peak=0;
  for(let i=0;i<n;i++){
    if(i>echo)out[i]+=.135*out[i-echo];
    if(i>3901)out[i]+=.072*out[i-3901];
    out[i]*=Math.min(1,i/150,(n-i)/(sr*.37));peak=Math.max(peak,Math.abs(out[i]));
  }
  const gain=.88/Math.max(.3,peak);
  for(let i=0;i<n;i++)out[i]*=gain;
  return encodeWav([out],sr);
}

let cache:{seconds:number;data:string;size:number}|undefined;
export function musica(seconds:number):Asset{
  if(cache?.seconds!==seconds){
    const bytes=score(seconds);cache={seconds,data:bytesToDataURL(bytes,'audio/wav'),size:bytes.length};
  }
  const id=uid('a');
  return {meta:{id,name:'Dois pontos.wav',mime:'audio/wav',kind:'audio',size:cache.size,license:'CC0-1.0'},data:cache.data};
}