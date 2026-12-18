import { useEffect } from 'react';
import { useApp, initPersistence } from './core/store';
import Manager from './ui/Manager';
import Studio from './ui/Studio';
import { Dialogs } from './ui/Wizards';
import { ContextMenu, Toasts } from './ui/widgets';
import { setLang } from './i18n';
import { installErrorLog } from './diag/log';

let booted = false;
export default function App() {
  useEffect(()=>{document.title='VetorAnima Studio — Editor de animação vetorial 2D'},[]);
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
    r.dataset.theme = st.theme; r.dataset.density = st.density; r.style.setProperty('--ctl', st.ctl + 'px'); r.style.setProperty('--icon', st.iconSize + 'px'); r.style.setProperty('--accent', st.accent);
    setLang(st.lang); r.lang = st.lang;
  }, [st]);
  return (
    <>
      {screen === 'manager' ? <Manager key={st.lang} /> : <Studio key={st.lang} />}
      <Dialogs /><ContextMenu /><Toasts />
    </>
  );
}
