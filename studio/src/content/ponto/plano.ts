import type { InterpT, Obj, ObjType, PathData, Shot, TrackMap } from '../../core/types';
import { cloneObjects, newObj, newShot } from '../../engine/scene';
import { flatten, mkPath, node, pointAtFrac, recenterPath } from '../../engine/geom';
import { setKey } from '../../engine/anim';
import pranchas from './pranchas.json';

// Source: the three native editor exports in docs/atelier, via scripts/atelier/compilar.ts.
const originais = pranchas as unknown as Record<string, {objects: Obj[]; tracks: TrackMap}>;
export const ink='#19182e', white='#ffffff', cream='#fff9e9', ice='#c6eaf7', blue='#74c7f9',
  mint='#63e2d6', shade='#289ba8', red='#ff545f', yellow='#ffcd45', pink='#ffaba0', lilac='#c4b5fa';
export type KeyList = [number, number, InterpT?][];
export type Route = [number, number, number, InterpT?, InterpT?][];
type Point = [number,number,number?,number?];
export type Part = {root:Obj; all:Obj[]; get:(name:string)=>Obj};

export class Plano {
  sh: Shot;
  constructor(name: string, seconds: number, bg=white, transition:Shot['trIn']['type']='cut',dur=9){
    this.sh=newShot(name,24*seconds,1280,720);
    this.sh.bg=bg;this.sh.trIn={type:transition,dur};
  }
  get end(){return this.sh.dur-1}
  note(f:number,name:string){this.sh.markers.push({f,name})}
  add(type:ObjType,name:string,p:Obj['p'],parent?:Obj,d?:Obj['d']){
    const o=newObj(type,name,p,d,parent?.id??null);
    this.sh.objects.push(o);return o;
  }
  // Always clone the source and remap ids, including for two takes of the same prop.
  part(name:string,x:number,y:number,k=1,parent?:Obj,keepKeys=false):Part{
    const src=originais[name];
    const {objects,tracks}=cloneObjects(src.objects,keepKeys?src.tracks:{});
    const root=objects[0];root.parent=parent?.id??null;
    Object.assign(root.p,{x,y,scaleX:k,scaleY:k});
    this.sh.objects.push(...objects);Object.assign(this.sh.tracks,tracks);
    return {root,all:objects,get:n=>objects.find(o=>o.name===n)!};
  }
  group(name:string,x=0,y=0,k=1,parent?:Obj){return this.add('group',name,{x,y,scaleX:k,scaleY:k},parent)}
  oval(name:string,x:number,y:number,rx:number,ry:number,fill:string,parent?:Obj,strokeWidth=0,stroke=ink){
    return this.add('ellipse',name,{x,y,rx,ry,fill,strokeWidth,stroke},parent,fill?{}:{paint:{k:'none'}});
  }
  rect(name:string,x:number,y:number,w:number,h:number,fill:string,parent?:Obj,strokeWidth=0,r=0,stroke=ink){
    return this.add('rect',name,{x,y,w,h,fill,r,strokeWidth,stroke},parent,fill?{}:{paint:{k:'none'}});
  }
  path(name:string,points:Point[],fill:string,width=7,parent?:Obj,stroke=ink){
    const pd:PathData={closed:!!fill,n:points.map(([x,y,dx=0,dy=0])=>({...node(x,y,dx||dy?'y':'c'),ix:-dx,iy:-dy,ox:dx,oy:dy}))};
    const {path,cx,cy}=recenterPath(pd);
    return this.add('path',name,{x:cx,y:cy,stroke,strokeWidth:width,fill:fill||'none'},parent,{path,paint:{k:fill?'solid':'none'}});
  }
  line(name:string,points:Point[],width=7,color=ink,parent?:Obj){return this.path(name,points,'',width,parent,color)}
  text(str:string,x:number,y:number,fontSize:number,fill=ink,parent?:Obj){
    return this.add('text',str.replace(/\n/g,' '),{x,y,fontSize,fill,tracking:-fontSize*.025},parent,
      {text:{text:str,font:'sans',bold:true,anchor:'middle',onPath:''}});
  }
  key(o:Obj|'camera',prop:string,f:number,v:unknown,i:InterpT='easeInOut'){
    const row=this.sh.tracks[o==='camera'?o:o.id]??={};
    setKey(row[prop]??={k:[]},Math.max(0,Math.min(this.end,Math.round(f))),v,i);
  }
  t(o:Obj|'camera',prop:string,keys:KeyList,interp:InterpT='easeInOut'){
    keys.forEach(([f,v,i])=>this.key(o,prop,f,v,i||interp));
  }
  spin(o:Obj,keys:KeyList){this.t(o,'rotation',keys)}
  move(o:Obj|'camera',ks:Route){for(const [f,x,y,ix,iy] of ks){this.key(o,'x',f,x,ix);this.key(o,'y',f,y,iy||ix)}}
  scale(o:Obj,ks:[number,number,number?][]){for(const [f,x,y=x] of ks){this.key(o,'scaleX',f,x);this.key(o,'scaleY',f,y)}}
  cam(ks:[number,number,number,number,number?][]){
    for (const [f,x,y,z,rot=0] of ks){this.move('camera',[[f,x,y]]);this.key('camera','zoom',f,z);this.key('camera','rotation',f,rot)}
  }
  loop(o:Obj,prop:string,span:number,vs:number[]){
    vs.forEach((v,i)=>this.key(o,prop,i*span/(vs.length-1),v));this.sh.tracks[o.id][prop].cycle='loop';
  }
  show(o:Obj,start=0,end?:number){
    if(start>0)this.key(o,'opacity',0,0,'hold');
    this.key(o,'opacity',start,1,'hold');
    if(end!==undefined&&end<=this.end)this.key(o,'opacity',end,0,'hold');
  }
  pop(o:Obj,start:number,end?:number,len=10){
    const x=o.p.scaleX,y=o.p.scaleY;
    this.show(o,start,end);
    this.scale(o,[[start,.09*x,.09*y],[start+len*.55,x*1.12,y*1.13],[start+len,x,y]]);
    if(end!==undefined&&end<=this.end)this.scale(o,[[end-5,x,y],[end-1,x*1.06,y*.42]]);
  }
  // Reveal with real shape keys. Equal topology permits interpolation and node editing.
  trace(o:Obj,start:number,end:number,tip?:Obj){
    const samples=flatten(o.d.path,8),n=Math.min(32,end-start);
    const points=Array.from({length:n+1},(_,j)=>{const {x,y}=pointAtFrac(samples,j/n);return [Math.round(x*10)/10,Math.round(y*10)/10] as [number,number]});
    this.show(o,start);
    for(let j=0;j<=n;j++){
      const f=start+(end-start)*j/n;
      const pd=mkPath(points.map((p,i)=>i<=j?p:points[j]));
      for(let i=1;i<j;i++){
        const dx=(points[i+1][0]-points[i-1][0])/6,dy=(points[i+1][1]-points[i-1][1])/6;
        Object.assign(pd.n[i],{ix:-dx,iy:-dy,ox:dx,oy:dy,t:'y'});
      }
      this.key(o,'shape',f,pd,'linear');
      if(tip)this.move(tip,[[f,o.p.x+points[j][0],o.p.y+points[j][1],'linear']]);
    }
  }
  shade(x:number,y:number,width:number,parent?:Obj){
    const o=this.oval('Sombra',x,y,width,Math.min(width*.13,24),'#554773',parent);o.p.opacity=.14;return o;
  }
  spark(x:number,y:number,k:number,c=yellow,parent?:Obj,offset=0){
    const sparkle=this.path('Brilho',[[0,-34],[9,-9],[29,0],[9,8],[0,34],[-8,9],[-29,0],[-8,-8]],c,3.5,parent);
    Object.assign(sparkle.p,{x,y,rotation:11});
    const heights=[k*.63,k*1.06,k*.78,k*.45];
    const start=offset%4,vs=heights.slice(start).concat(heights.slice(0,start),heights[start]);
    for(const a of ['scaleX','scaleY'])this.loop(sparkle,a,39+start*3,vs);
    return sparkle;
  }
  marks(x:number,y:number,f:number,size=1,angle=0,color=red,parent?:Obj){
    const o=this.part('Susto',x,y,size,parent);o.all.slice(1).forEach(l=>{l.p.stroke=color;l.p.strokeWidth=23});
    this.pop(o.root,f,f+22,6);this.spin(o.root,[[f,angle-14],[f+6,angle+9],[f+17,angle]]);return o.root;
  }
  ring(x:number,y:number,r:number,f:number,c=ink,parent?:Obj,dur=11){
    const o=this.oval('Eco',x,y,r,r,'',parent,7,c);
    this.show(o,f);this.t(o,'opacity',[[f,.9,'easeIn'],[f+dur,0]]);this.scale(o,[[f,.23],[f+dur,1.2]]);return o;
  }
}