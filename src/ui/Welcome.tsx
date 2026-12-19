import {foxParts} from '../content/fox';
import {useMemo} from 'react';
import {featured} from '../content/collection';
import {blankProject, TEMPLATES} from '../content/projects';
import {abertura} from '../content/ponto/abertura';
import {frameSVG} from '../engine/render';
import {Ic} from './Icons';
import {t} from '../i18n';

export function Foxtrot(){return <svg className="foxtrot" viewBox="0 0 780 300" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
<defs>
 <linearGradient id="fadeSky"><stop stopColor="#efeefe" stopOpacity="0"/><stop offset=".72" stopColor="#d9d6ff"/><stop offset="1" stopColor="#ccc9fc"/></linearGradient>
 <linearGradient id="fur" x2=".2" y2="1"><stop stopColor="#ff9c2b"/><stop offset="1" stopColor="#f24818"/></linearGradient>
 <path id="fir" d="M-2 0v-20h-18l11-21h-7l11-20h-6L0-89l11 28H5l11 20H9l11 21H2V0z"/>
 <path id="cloud" d="M0 0q0-9 16-9 9-18 26-12 17-42 44-15 9 7 10 19 19-4 25 8 21-1 22 9z"/>
 <path id="spark" d="M0-13Q1-1 10 0 1 1 0 13-1 1-10 0-1-1 0-13"/>
</defs>
<path fill="url(#fadeSky)" d="M0 0h780v300H0z"/>
<circle cx="638" cy="127" r="80" fill="#fff5d4"/>
<g fill="#fff" opacity=".84"><use href="#cloud" transform="translate(647 126) scale(1.23)"/><use href="#cloud" transform="translate(107 109) scale(.88)"/><use href="#cloud" transform="translate(255 50) scale(.43)"/></g>
<path fill="#c7c2fb" d="M97 300Q277 232 397 250L570 159l47 27 96-70 67 36v148"/>
<path fill="#b4adf7" d="M260 300q102-56 210-44 92-93 161-52l149-39v135"/>
<path fill="#9388ea" d="M8 300q177-96 391-22 125 23 222-39l159-50v111"/>
<g fill="#9388ea">{[101,135,182,603,646,695,724,756].map((x,i)=><use key={x} href="#fir" transform={`translate(${x} ${x>500?245:280}) scale(${[.38,.75,.43,.67,1,.74,1.4,1.1][i]})`}/>)}</g>
<g fill="#6556c9"><path d="M517 300Q670 273 780 205v95M0 300q104-66 284 0"/><use href="#fir" transform="translate(704 265) scale(1.15)"/><use href="#fir" transform="translate(754 257) scale(1.86)"/><use href="#fir" transform="translate(82 292) scale(.57)"/></g>
<path d="M40 265Q121 270 218 222T413 147Q561 94 673 216" fill="none" stroke="#6848d9" strokeWidth="2.5" strokeDasharray="7 7"/>
<g fill="white" stroke="#6442d8" strokeWidth="2"><path d="M122 257l190-70m286-33 149 123" fill="none"/>{[[122,257],[312,187],[598,154],[747,277]].map(([x,y])=><circle key={x} cx={x} cy={y} r="4"/>)}<rect x="211" y="215" width="14" height="14" rx="1"/><rect x="666" y="209" width="14" height="14" rx="1"/></g>
<g fill="#7454e5"><use href="#spark" x="342" y="72"/><use href="#spark" x="558" y="208"/><use href="#spark" transform="translate(222 132) scale(.7)"/></g>
<g fill="#ffb629"><use href="#spark" x="610" y="68"/><use href="#spark" x="309" y="246"/></g>
<g transform="translate(395 159) rotate(-10) scale(.89)">
<path fill="#cf3d15" d={foxParts[0][2]}/>
<path fill="#35233f" d={foxParts[1][2]}/>
<path fill="url(#fur)" d={foxParts[2][2]}/>
<path fill="#fff6db" d={foxParts[3][2]}/>
<path fill="url(#fur)" d={foxParts[4][2]}/>
<path fill="#35233f" d={foxParts[5][2]}/>
<path fill="#fff6dc" d={foxParts[6][2]}/>
<path fill="#f56b1c" d={foxParts[7][2]}/>
<path fill="#35233f" d={foxParts[8][2]}/>
<path fill="#6039cd" d={foxParts[9][2]}/>
<path fill="#45249f" d={foxParts[10][2]}/>
<path fill="#7044ef" d={foxParts[11][2]}/>
<path fill="#df4615" d={foxParts[12][2]}/><path fill="#35233f" d={foxParts[13][2]}/>
<path fill="url(#fur)" d={foxParts[14][2]}/>
<path fill="#35233f" d={foxParts[15][2]}/><path fill="#ffbe72" d={foxParts[16][2]}/>
<path fill="#fff7df" d={foxParts[17][2]}/>
<path fill="#35233f" d={foxParts[18][2]}/><ellipse cx="131" cy="-46" rx="5" ry="7" fill="#35233f"/><circle cx="132" cy="-49" r="1.6" fill="white"/>
<path stroke="#35233f" strokeWidth="3" d={foxParts[19][2]} fill="none" strokeLinecap="round"/>
</g></svg>}

const covers=[['ponto','Ponto de fuga','Curtas',132],...featured] as const;
export function Highlights({open,all}:{open:(id:string)=>void;all:()=>void}){
 const images=useMemo(()=>covers.map(([id])=>{
  // No need to synthesise a soundtrack or load 25 shots for one cover.
  const project=id==='ponto'?blankProject('Ponto de fuga'):TEMPLATES.find(tp=>tp.id===id)!.build().project;
  if(id==='ponto')project.scenes[0].shots=[abertura()];
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(frameSVG(project,id==='ponto'?32:0,{quality:'light',ids:false}));
 }),[]);
 return <section className="highlights"><div className="headingRow"><h2>{t('Modelos em destaque')}</h2><button onClick={all}>{t('Ver todos')} <Ic n="right" s={17}/></button></div>
  <div className="coverGrid">{covers.map(([id,name,,duration],i)=><button className="cover" key={id} onClick={()=>open(id)}><div><img alt="" src={images[i]}/><small>{Math.floor(duration/60)}:{String(duration%60).padStart(2,'0')}</small></div><strong>{name}<Ic n="plus" s={18}/></strong></button>)}</div></section>
}
