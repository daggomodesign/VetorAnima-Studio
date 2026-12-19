import {useState} from 'react';
import {guia} from '../content/ponto/guia';
import {reviewEpisode,shotCursor,useApp} from '../core/store';
import {timecode} from '../core/util';
import {flatShots,previewShot} from '../engine/scene';
import {worldAABB} from '../engine/bounds';
import {frameSVG} from '../engine/render';
import {assetURL} from '../io/assets';
import {t} from '../i18n';
import {Btn,IBtn,Modal} from './widgets';

export default function StudyGuide(){
  const s=useApp(),p=s.project!,shots=flatShots(p);
  const [index,change]=useState(()=>Math.max(0,shots.findIndex(q=>q.shot.id===s.shotId)));
  const {shot,start}=shots[index];
  // Read the user's cut. Moving a shot must not point to a different lesson.
  const marker=shot.markers.find(m=>m.name.startsWith('Estudo: '));
  const lesson=guia[parseInt(shot.name,10)-1]??guia.find(v=>marker?.name==='Estudo: '+v[1]);
  const frame=Math.max(0,Math.min(shot.dur-1,marker?.f??((lesson?.[0]??1)-1)));
  const part=lesson&&shot.objects.find(o=>o.name===lesson[1]);
  const preview=frameSVG(p,start+frame,{quality:s.settings.quality,assets:assetURL,ids:false,transitions:false});
  const open=()=>{
    s.set({...shotCursor(shot.id,frame),sel:part?[part.id]:[],dialog:null,playing:false,playScope:'shot',
      tool:'select',mode:'draw',viewMode:'edit',panel:'layers',panelOpen:false,bottom:'compact',tlTab:'layers'});
    requestAnimationFrame(()=>{
      const el=document.querySelector('.stageCanvas');
      if(!el||useApp.getState().shotId!==shot.id)return;
      const {clientWidth:w,clientHeight:h}=el;
      const fit=Math.min(w/p.width,h/p.height)*.92;
      const obj=part&&previewShot(shot,frame,p.fps).byId.get(part.id);
      const b=obj&&worldAABB(obj);
      const close=b?Math.min(fit*4.5,w*.38/Math.max(1,b.x1-b.x0),h*.48/Math.max(1,b.y1-b.y0)):0;
      s.set({view:b&&close>fit*1.4?{x:(b.x0+b.x1)/2,y:(b.y0+b.y1)/2,rot:0,zoom:close}
        :{x:p.width/2,y:p.height/2,rot:0,zoom:fit}});
    });
  };
  return <Modal title={t('Estudar o curta')} onClose={()=>s.openDialog(null)} footer={<>
    <Btn icon="play" onClick={reviewEpisode}>{t('Ver tudo')}</Btn>
    <Btn pri icon="key" onClick={open}>{t('Abrir quadro')} {frame+1}</Btn>
  </>}>
    <div className="studyGuide">
      <div className="row">
        <IBtn label={t('Plano anterior')} icon="left" disabled={!index} onClick={()=>change(index-1)}/>
        <select className="inp flex-1 min-w-0" aria-label={t('Plano para estudar')} value={index} onChange={e=>change(+e.target.value)}>
          {shots.map(({shot,start},i)=><option key={shot.id} value={i}>{timecode(start,p.fps).slice(0,-3)} · {shot.name}</option>)}
        </select>
        <IBtn label={t('Plano seguinte')} icon="right" disabled={index===shots.length-1} onClick={()=>change(index+1)}/>
      </div>
      <img alt={shot.name} src={'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(preview)}/>
      <b>{part?.name??shot.name} · {t('Quadro')} {frame+1}</b>
      <p>{lesson?.[2]??t('Este plano foi alterado. Abra o quadro para explorar as camadas.')}</p>
      <p className="lbl">{t('Você edita uma cópia. Abra a capa em Projetos para recomeçar com o original.')}</p>
    </div>
  </Modal>;
}