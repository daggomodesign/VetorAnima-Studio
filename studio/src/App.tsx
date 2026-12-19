import { APP_TITLE } from './version';
import {KeyEdit} from './ui/Timeline';
import { useEffect } from 'react';
import { useApp, initPersistence } from './core/store';
import Manager from './ui/Manager';
import Studio from './ui/Studio';
import { Dialogs } from './ui/Wizards';
import { ContextMenu, Toasts } from './ui/widgets';
import { setLang } from './i18n';
import { installErrorLog } from './diag/log';

// Preserve the chosen hue, limiting luminance for contrasting labels and controls.
function accent(hex:string,bright:boolean){
  const rgb=(/^#[0-9a-f]{6}$/i.test(hex)?hex:'#2f6fed').slice(1).match(/../g)!.map(x=>parseInt(x,16));
  for(let i=0;i<=100;i++){
    const c=rgb.map(x=>Math.round(x+(bright?255-x:-x)*i/100));
    const l=c.reduce((v,x,j)=>v+[.2126,.7152,.0722][j]*(x<=10?x/3294.6:((x/255+.055)/1.055)**2.4),0);
    if(bright?l>=.46:l<=.18)return `rgb(${c.join(',')})`;
  }
  return hex;
}
let booted = false;
export default function App() {
  const projectName = useApp(s=>s.project?.name);
  useEffect(()=>{document.title=projectName?`${projectName} | ${APP_TITLE}`:APP_TITLE},[projectName]);
  const keyEdit=useApp(s=>String(s.dialog)==='keyEdit');
  const screen = useApp((s) => s.screen), st = useApp((s) => s.settings);
  if (!booted) { booted = true; setLang(useApp.getState().settings.lang); }
  useEffect(() => {
    initPersistence(); installErrorLog();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').then((reg) => {
        const send = () => { const urls = performance.getEntriesByType('resource').map((r) => r.name).filter((u) => u.startsWith(location.origin)); (reg.active ?? reg.waiting ?? reg.installing)?.postMessage({ type: 'precache', urls: [...urls, location.href] }); };
        navigator.serviceWorker.ready.then(send);
      }).catch(() => { /* sem service worker: continua a funcionar, só sem cache offline do navegador */ });
    }
  }, []);
  useEffect(() => {
    const r = document.documentElement;
    r.dataset.theme = st.theme; r.dataset.density = st.density; r.style.setProperty('--ctl', st.ctl + 'px'); r.style.setProperty('--icon', st.iconSize + 'px'); r.style.setProperty('--accent', accent(st.accent,st.theme!=='light'));
    r.style.setProperty('--fill',accent(st.accent,false));
    document.querySelector('meta[name=theme-color]')?.setAttribute('content',getComputedStyle(r).getPropertyValue('--panel').trim());
    setLang(st.lang); r.lang = st.lang;
  }, [st]);
  return (
    <>
      {screen === 'manager' ? <Manager key={st.lang} /> : <Studio key={st.lang} />}
      {keyEdit?<KeyEdit/>:<Dialogs />}<ContextMenu /><Toasts />
    </>
  );
}
