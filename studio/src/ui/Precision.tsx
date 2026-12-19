import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../core/store';
import { objOf,shotOf,topLevel } from '../core/ops';
import type { Project, Shot, InterpT } from '../core/types';
import { previewShot } from '../engine/scene';
import { setKey,cycleFrame } from '../engine/anim';
import { inv, apv, I } from '../engine/geom';
import { ancestorsOf,TYPE_ICON } from './tlModel';
import { Ic } from './Icons';
import { t } from '../i18n';

function lineage(sh:Shot,id:string){return [...ancestorsOf(sh,id).reverse(),id].map(x=>objOf(sh,x)!)}
function locked(sh:Shot,id:string){return lineage(sh,id).some(o=>!o||o.locked||!o.visible)}
export function PartList(){
  const s=useApp(),sh=s.shot();
  if(!s.candidates) return null;
  const close=()=>s.set({candidates:null});
  const choose=(sel:string[],done=false)=>s.set({sel,nodeSel:[],keySel:[],focus:null,
    ...(done?{precision:!!sel.length,panelOpen:false,candidates:null,bottom:'compact' as const}:{})});
  const choices=[...new Set([...s.candidates,...s.sel])];
  return <div className="modal-bg" onPointerDown={e=>{if(e.target===e.currentTarget)close()}}><div className="modal partsList" role="dialog" aria-label={t('Escolher parte')} onClick={e=>e.stopPropagation()}>
    <div className="row"><b style={{flex:1}}>{t('Escolher parte')} · {s.candidates.length}</b><button className="ib" aria-label={t('Fechar')} onClick={close}><Ic n="close"/></button></div>
    <small>{t('Toque no nome para escolher uma parte ou marque várias.')}</small>
    <div style={{overflow:'auto'}}>{choices.map(id=>{
      const o=objOf(sh,id);if(!o)return null;const block=locked(sh,id),checked=s.sel.includes(id);
      return <div className="choiceRow" key={id} data-selected={checked}>
        <label><input type="checkbox" aria-label={o.name} disabled={block&&!checked} checked={checked} onChange={()=>choose(checked?s.sel.filter(x=>x!==id):[...s.sel,id])}/></label>
        <button className="partChoice" disabled={block} onClick={()=>choose([id],true)}>
          <Ic n={block?'lock':TYPE_ICON[o.type]||'layers'}/><span><b>{o.name}</b><small>{lineage(sh,id).map(x=>x.name).join(' › ')}</small></span></button>
      </div>
    })}</div>
    <div className="row choiceActions"><button className="btn" onClick={()=>choose([])}>{t('Limpar')}</button><b aria-live="polite">{s.sel.length} {t('objetos')}</b><button className="btn pri" onClick={()=>choose(s.sel,true)}>{t('Concluir')}</button></div>
  </div></div>
}
const modes=['Mover','Girar','Escala','Opacidade'];
const fields=[['x','y'],['rotation'],['scaleX','scaleY'],['opacity']];
const labels:Record<string,string>={x:'X',y:'Y',rotation:'°',scaleX:'X %',scaleY:'Y %',opacity:'%'};
const ratio=(k:string)=>labels[k].includes('%')?100:1;
function Value({value,name,onChange}:{value:number,name:string,onChange:(v:number)=>void}){
  const [draft,set]=useState<string|null>(null);
  return <label>{labels[name]}<input type="text" inputMode="decimal" aria-label={name} value={draft??+(value*ratio(name)).toFixed(2)} onFocus={e=>e.target.select()} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape'){set(null);e.stopPropagation()}}} onBlur={()=>{if(draft?.trim()){const n=Number(draft.replace(',','.'));if(Number.isFinite(n)&&Math.abs(n)<1e7)onChange(n/ratio(name))}set(null)}}/></label>
}
export function Precision(){
  const s=useApp(),sh=s.shot(),f=s.frame;
  const ev=useMemo(()=>previewShot(sh,f,s.project!.fps),[sh,f,s.project!.fps]);
  const [mode,change]=useState(0),[fine,setFine]=useState(false);
  const drag=useRef<null|{pointer:number,move:(x:number,y:number)=>void}>(null);
  const finish=(cancel=false)=>{if(!drag.current)return; drag.current=null;if(cancel)s.cancel();else s.end(t('Transformar no quadro'))};
  const hold=useRef<{pointer:number,timer:number}|null>(null);
  const release=(pointer?:number)=>{
    const h=hold.current;
    if(!h || (pointer!==undefined && h.pointer!==pointer))return;
    clearTimeout(h.timer);hold.current=null;s.end(t('Transformar no quadro'));
  };
  useEffect(()=>{
    const stop=()=>release();
    window.addEventListener('blur',stop); document.addEventListener('visibilitychange',stop);
    return ()=>{stop();finish();window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop)};
  },[f,mode,fine,sh.id,s.dialog]);
  const targets=topLevel(sh,s.sel).flatMap(x=>ev.byId.get(x)??[]);
  const r=targets[0];if(!r)return null;
  const keys=fields[mode],tr=sh.tracks[r.o.id]||{},p=r.p;
  const parentOf=(o:typeof r.o)=>(o.parent&&ev.byId.get(o.parent)?.m)||I;
  const block=targets.map(({o})=>{
    const id=o.id,tracks=sh.tracks[id]||{};
    return locked(sh,id)?'Objeto bloqueado':keys.some(k=>tracks[k]?.expr)?'Propriedade com expressão':keys.some(k=>tracks[k]&&cycleFrame(tracks[k],f)!==f)?'Ciclo: edite a chave de origem':mode===1&&sh.ik.some(i=>i.on&&(i.upper===id||i.lower===id))?'Rotação controlada por IK':'';
  }).find(Boolean);
  const write=(values:Record<string,number>)=>(pr:Project)=>{
    const shot=shotOf(pr,sh.id);
    const delta=apv(parentOf(r.o),(values.x??p.x)-p.x,(values.y??p.y)-p.y);
    for(const target of targets){
      const tracks=shot.tracks[target.o.id]??={};
      const [dx,dy]=apv(inv(parentOf(target.o)),...delta);
      for(const [key,value] of Object.entries(values)){
        const base=target.p[key];
        const v=target===r?value:base+(key==='x'?dx:key==='y'?dy:value-p[key]);
        if(!Number.isFinite(v))continue;
        const track=tracks[key]??={k:[]};
        const put=(frame:number,n:number)=>setKey(track,frame,n,track.k.some(x=>x.f===frame)?undefined:s.settings.interp as InterpT);
        if(!track.k.length&&f>0)put(0,base);
        put(f,key==='opacity'?Math.max(0,Math.min(1,v)):v);
      }
    }
  };
  const commit=(values:Record<string,number>)=>{if(!block)s.mutate(t('Chave')+' · '+(f+1),write(values))};
  const start=(e:React.PointerEvent)=>{
    if(block||hold.current||drag.current||e.button!==0)return;
    const x=e.clientX,y=e.clientY,fac=fine?.15:1,angle=-s.view.rot*Math.PI/180;
    const parent=inv((r.o.parent&&ev.byId.get(r.o.parent)?.m)||I);
    e.currentTarget.setPointerCapture(e.pointerId);s.begin();
    drag.current={pointer:e.pointerId,move:(cx,cy)=>{
      const dx=(cx-x)*fac,dy=(cy-y)*fac;
      const [u,v]=apv(parent,(dx*Math.cos(angle)-dy*Math.sin(angle))/s.view.zoom,(dy*Math.cos(angle)+dx*Math.sin(angle))/s.view.zoom);
      const factor=Math.exp(dx/140);
      const vals:Record<string,number> = mode===0?{x:p.x+u,y:p.y+v}:mode===1?{rotation:p.rotation+dx}:mode===2?{scaleX:p.scaleX*factor,scaleY:p.scaleY*factor}:{opacity:p.opacity+dx/170};
      s.live(write(vals));
    }};
  };
  const step=fine?0.1:1;
  const offset=(x:number,y:number):Record<string,number>=>{
    if(mode===1)return {rotation:p.rotation+x*step};
    const a=-s.view.rot*Math.PI/180;
    const [u,v]=apv(inv(parentOf(r.o)),step*(x*Math.cos(a)-y*Math.sin(a)),step*(y*Math.cos(a)+x*Math.sin(a)));
    return {x:p.x+u,y:p.y+v};
  };
  const press=(e:React.PointerEvent<HTMLButtonElement>,x:number,y:number)=>{
    if(block||drag.current||hold.current||e.button!==0||!e.isPrimary)return;
    e.currentTarget.setPointerCapture(e.pointerId);
    s.begin();
    const h=hold.current={pointer:e.pointerId,timer:0};
    let count=0;
    const tick=()=>{
      if(hold.current!==h)return;
      count++;
      s.live(write(offset(x*count,y*count)));
      h.timer=window.setTimeout(tick,count===1?320:65);
    };
    tick();
  };
  const arrows:[string,string,number,number][]=mode===0?[['left','Esquerda',-1,0],['up','Cima',0,-1],['down','Baixo',0,1],['right','Direita',1,0]]:mode===1?[['left','Girar à esquerda',-1,0],['right','Girar à direita',1,0]]:[];
  return <div className="precision">
    <div className="pmodes">{modes.map((m,i)=><button key={m} aria-pressed={mode===i} onClick={()=>change(i)}>{t(m)}</button>)}<button aria-pressed={fine} onClick={()=>setFine(!fine)}>{t('Fino')}</button></div>
    {block?<div style={{padding:10}}>{t(block)}</div>:<div className="pvalues">
      {arrows.map(([glyph,label,x,y])=><button key={label} className="nudge" title={t(label)} aria-label={t(label)} onPointerDown={e=>press(e,x,y)} onPointerUp={e=>release(e.pointerId)} onPointerCancel={e=>release(e.pointerId)}
        onLostPointerCapture={e=>release(e.pointerId)} onContextMenu={e=>e.preventDefault()}
        onClick={e=>{if(!e.detail&&!hold.current)commit(offset(x,y))}}><Ic n={glyph} s={22}/></button>)}
      <div className="numbers">{targets.length===1&&keys.map(k=><Value key={k+f} value={p[k]} name={k} onChange={v=>commit(mode===0?{x:p.x,y:p.y,[k]:v}:{[k]:v})}/>)}</div>
      <button className="pad" onPointerDown={start} onPointerMove={e=>{if(drag.current?.pointer===e.pointerId)drag.current.move(e.clientX,e.clientY)}} onPointerUp={e=>{if(drag.current?.pointer===e.pointerId)finish()}} onLostPointerCapture={e=>{if(drag.current?.pointer===e.pointerId)finish()}} onPointerCancel={e=>{if(drag.current?.pointer===e.pointerId)finish(true)}}><Ic n={mode===0?'hand':'pingpong'} s={16}/> {t('Arraste')}</button>
      <button className="ib" aria-label={t('Gravar chave no quadro')} title={t('Gravar chave no quadro')} onClick={()=>commit(Object.fromEntries(keys.map(k=>[k,p[k]])))}><Ic n={keys.every(k=>tr[k]?.k.some(x=>x.f===f))?'key':'keyadd'} s={22}/></button>
    </div>}
  </div>
}
