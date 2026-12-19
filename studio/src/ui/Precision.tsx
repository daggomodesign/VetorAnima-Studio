import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../core/store';
import { objOf,shotOf,topLevel,clearTrackExpression } from '../core/ops';
import type { Project, Shot, InterpT } from '../core/types';
export const PIVOT_HINT='Arraste o joystick para mover o pivô. A posição é compensada em todos os quadros.';
import { previewShot } from '../engine/scene';
import { setKey,cycleFrame,bakeCycle,evalExpr } from '../engine/anim';
import { inv, apv, I,localMat } from '../engine/geom';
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
const modes=['Mover','Girar','Escala','Opacidade','Pivô'];
const fields=[['x','y'],['rotation'],['scaleX','scaleY'],['opacity'],['px','py']];
const labels:Record<string,string>={px:'X',py:'Y',x:'X',y:'Y',rotation:'°',scaleX:'X %',scaleY:'Y %',opacity:'%'};
const ratio=(k:string)=>labels[k].includes('%')?100:1;
function Value({value,name,onChange}:{value:number,name:string,onChange:(v:number)=>void}){
  const [draft,set]=useState<string|null>(null);
  return <label>{labels[name]}<input type="text" inputMode="decimal" aria-label={name} value={draft??+(value*ratio(name)).toFixed(2)} onFocus={e=>{useApp.getState().set({playing:false});e.target.select()}} onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur();if(e.key==='Escape'){set(null);e.stopPropagation()}}} onBlur={()=>{if(draft?.trim()){const n=Number(draft.replace(',','.'));if(Number.isFinite(n)&&Math.abs(n)<1e7)onChange(n/ratio(name))}set(null)}}/></label>
}
/** valores sem o efeito do giro 2.5D (para gravar chaves sem duplicar a paralaxe) */
const rawP=(r:{p:any})=>(r as any).raw??r.p;
export function Precision({pivotOnly=false}:{pivotOnly?:boolean}={}){
  const s=useApp(),sh=s.shot(),f=s.frame;
  const ev=useMemo(()=>previewShot(sh,f,s.project!.fps),[sh,f,s.project!.fps]);
  const [mode0,change]=useState(pivotOnly?4:0),[fine,setFine]=useState(false);const mode=pivotOnly?4:mode0;
  const drag=useRef<null|{pointer:number,move:(x:number,y:number)=>void}>(null);
  const finish=(cancel=false)=>{if(!drag.current)return; drag.current=null;if(cancel)s.cancel();else s.end(t('Transformar no quadro'))};
  const [axis,setAxis]=useState('');
  const planar=mode===0||mode===4;
  useEffect(()=>{
    const stop=()=>finish();
    window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
    return ()=>{stop();window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop)};
  },[mode,fine,sh.id,s.dialog]);
  const targets=topLevel(sh,s.sel).flatMap(x=>ev.byId.get(x)??[]);
  const r=targets[0];if(!r)return null;
  const keys=fields[mode],tr=sh.tracks[r.o.id]||{},p=rawP(r);
  const parentOf=(o:typeof r.o)=>(o.parent&&ev.byId.get(o.parent)?.m)||I;
  // O pivô é uma propriedade do rig (como na ferramenta Pivô): vale para toda a animação.
  // A posição é compensada em todas as chaves, por isso ciclos e expressões de posição não bloqueiam.
  const block=mode===4?(targets.length!==1?'Selecione apenas um objeto para editar o pivô':locked(sh,r.o.id)?'Objeto bloqueado':''):targets.map(({o})=>{
    const id=o.id,tracks=sh.tracks[id]||{};
    return locked(sh,id)?'Objeto bloqueado':keys.some(k=>tracks[k]?.expr)?'Propriedade com expressão':keys.some(k=>tracks[k]&&cycleFrame(tracks[k],f)!==f)?'Ciclo: edite a chave de origem':mode===1&&sh.ik.some(i=>i.on&&(i.upper===id||i.lower===id))?'Rotação controlada por IK':'';
  }).find(Boolean);
  const unblock=()=>{
    if(block==='Ciclo: edite a chave de origem')s.mutate(t('Converter ciclo em chaves'),pr=>{const shot=shotOf(pr,sh.id);for(const {o} of targets)for(const k of keys){const tk=shot.tracks[o.id]?.[k];if(tk)bakeCycle(tk,shot.dur)}});
    else if(block==='Propriedade com expressão')s.mutate(t('Remover expressão'),pr=>{const shot=shotOf(pr,sh.id);for(const {o} of targets)for(const k of keys)if(shot.tracks[o.id]?.[k]?.expr)clearTrackExpression(shot,o.id,k)});
  };
  const fps=s.project!.fps;
  const movePivot=(shot:Shot,id:string,dpx:number,dpy:number)=>{
    const o=objOf(shot,id);if(!o)return;
    const [dx,dy]=apv(localMat(p),dpx,dpy);
    o.p.px=(o.p.px||0)+dpx;o.p.py=(o.p.py||0)+dpy;o.p.x=(o.p.x||0)+dx;o.p.y=(o.p.y||0)+dy;
    const tracks=shot.tracks[id];if(!tracks)return;
    for(const [key,delta] of [['x',dx],['y',dy],['px',dpx],['py',dpy]] as const){
      const track=tracks[key];if(!track||!delta)continue;
      for(const k of track.k)if(typeof k.v==='number')k.v+=delta;
      if(track.expr){const a=evalExpr(track.expr,{v:0,t:0,f:0,fps}),b=evalExpr(track.expr,{v:1,t:0,f:0,fps});if(!(Math.abs(b-a-1)<1e-6))track.exprOffset=(track.exprOffset||0)+delta;}
    }
  };
  const write=(values:Record<string,number>)=>(pr:Project)=>{
    const shot=shotOf(pr,sh.id);
    if(mode===4){movePivot(shot,r.o.id,(values.px??p.px)-(p.px||0),(values.py??p.py)-(p.py||0));return;}
    const delta=apv(parentOf(r.o),(values.x??p.x)-p.x,(values.y??p.y)-p.y);
    for(const target of targets){
      const tracks=shot.tracks[target.o.id]??={};
      const [dx,dy]=apv(inv(parentOf(target.o)),...delta);
      for(const [key,value] of Object.entries(values)){
        const base=rawP(target)[key];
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
    if(block||drag.current||e.button!==0)return;
    const x=e.clientX,y=e.clientY,fac=fine?.15:1,angle=-s.view.rot*Math.PI/180;
    const parent=inv(mode===4?r.m:parentOf(r.o));
    e.currentTarget.setPointerCapture(e.pointerId);s.begin();
    drag.current={pointer:e.pointerId,move:(cx,cy)=>{
      const dx=planar&&axis==='Y'?0:(cx-x)*fac,dy=planar&&axis==='X'?0:(cy-y)*fac;
      const [u,v]=apv(parent,(dx*Math.cos(angle)-dy*Math.sin(angle))/s.view.zoom,(dy*Math.cos(angle)+dx*Math.sin(angle))/s.view.zoom);
      const factor=Math.exp(dx/140);
      const vals:Record<string,number> = mode===4?{px:p.px+u,py:p.py+v}:mode===0?{x:p.x+u,y:p.y+v}:mode===1?{rotation:p.rotation+dx}:mode===2?{scaleX:p.scaleX*factor,scaleY:p.scaleY*factor}:{opacity:p.opacity+dx/170};
      s.live(write(vals));
    }};
  };
  return <div className="precision">
    <div className="pmodes">{modes.map((m,i)=>pivotOnly&&i!==4?null:<button key={m} aria-pressed={mode===i} onClick={()=>change(i)}>{t(m)}</button>)}{pivotOnly&&<span className="pivotHint">{t(PIVOT_HINT)}</span>}<button aria-pressed={fine} onClick={()=>setFine(!fine)}>{t('Fino')}</button></div>
    {block?<div className="row" style={{padding:'6px 10px',flexWrap:'wrap'}}><span style={{flex:1}}>{t(block)}</span>{block==='Ciclo: edite a chave de origem'&&<button className="btn sm" onClick={unblock}>{t('Converter ciclo em chaves')}</button>}{block==='Propriedade com expressão'&&<button className="btn sm dan" onClick={unblock}>{t('Remover expressão')}</button>}</div>:<div className="pvalues">
      {planar&&['X','Y'].map(a=><button key={a} className="nudge" aria-pressed={axis===a} aria-label={a==='X'?'Restringir ao eixo horizontal':'Restringir ao eixo vertical'} title={a==='X'?'Só horizontal':'Só vertical'} onPointerUp={e=>{
        if(e.pointerType!=='touch'||!e.isPrimary)return;
        const r=e.currentTarget.getBoundingClientRect();
        if(e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)setAxis(v=>v===a?'':a);
      }} onClick={e=>{if(!e.detail||(e.nativeEvent as PointerEvent).pointerType!=='touch'&&!(e.nativeEvent as any).sourceCapabilities?.firesTouchEvents)setAxis(v=>v===a?'':a)}}>{a==='X'?'↔':'↕'}</button>)}
      <div className="numbers">{targets.length===1&&keys.map(k=><Value key={k} value={p[k]} name={k} onChange={v=>commit(mode===0?{x:p.x,y:p.y,[k]:v}:{[k]:v})}/>)}</div>
      <button className="pad" onPointerDown={start} onPointerMove={e=>{if(drag.current?.pointer===e.pointerId)drag.current.move(e.clientX,e.clientY)}} onPointerUp={e=>{if(drag.current?.pointer===e.pointerId)finish()}} onLostPointerCapture={e=>{if(drag.current?.pointer===e.pointerId)finish()}} onPointerCancel={e=>{if(drag.current?.pointer===e.pointerId)finish(true)}}><Ic n={mode===0?'hand':'pingpong'} s={16}/> {planar&&axis?'Só '+axis:t('Arraste')}</button>
      {mode!==4&&<button className="ib" aria-label={t('Gravar chave no quadro')} title={t('Gravar chave no quadro')} onClick={()=>commit(Object.fromEntries(keys.map(k=>[k,p[k]])))}><Ic n={keys.every(k=>tr[k]?.k.some(x=>x.f===f))?'key':'keyadd'} s={22}/></button>}
    </div>}
  </div>
}
