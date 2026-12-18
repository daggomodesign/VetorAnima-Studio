import { useCallback, useEffect, useMemo, useState } from 'react';
import { useApp } from '../core/store';
import { listProjects, loadProject, deleteProject, saveProject, copyAssets, getAssets, updateMeta, listRecovery, storageKind, type ProjMeta } from '../io/db';
import { TEMPLATES } from '../content/projects';
import { Btn, IBtn } from './widgets';
import { Ic } from './Icons';
import { t, LANGS } from '../i18n';
import { bytesFmt, download, uid } from '../core/util';
import { serializeProject } from '../io/native';
import { safeName } from '../io/export';
import LibraryPanel from './Library';
import { registerAsset, assetsOf } from '../io/assets';
import { APP_FULL } from '../core/util';
import type { Project } from '../core/types';

export async function createFromTemplate(id: string, name?: string): Promise<Project> {
  const tp = TEMPLATES.find((x) => x.id === id)!; const { project, assets } = tp.build();
  if (name) project.name = name; project.category = tp.category;
  for (const a of assets ?? []) registerAsset(a);
  return project;
}
export async function persistNew(p: Project) {
  const { persistAssets } = await import('../io/assets'); const b = await persistAssets(p); await saveProject(p, undefined, b);
}

export default function Manager() {
  const S = useApp(); const [list, setList] = useState<ProjMeta[]>([]); const [tab, setTab] = useState<'projects' | 'templates' | 'library'>('projects'); const [q, setQ] = useState('');
  const [cat, setCat] = useState('Todos'); const [rec, setRec] = useState(0); const [busy, setBusy] = useState(''); const [kind, setKind] = useState(''); const [online, setOnline] = useState(navigator.onLine);
  const reload = useCallback(async () => { setList(await listProjects()); const r = await listRecovery(); const m = await listProjects(); setRec(r.filter((x) => { const mm = m.find((y) => y.id === x.id); return !mm || x.ts > mm.modified; }).length); }, []);
  useEffect(() => { reload(); storageKind().then(setKind); const f = () => setOnline(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f); }; }, [reload]);
  useEffect(() => { if (S.dialog === null) reload(); }, [S.dialog, reload]);
  const cats = useMemo(() => ['Todos', ...new Set(list.map((p) => p.category))], [list]);
  const shown = list.filter((p) => (cat === 'Todos' || p.category === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase())));
  const open = async (id: string) => { setBusy(t('A abrir…')); try { const p = await loadProject(id); if (!p) throw new Error(t('Projeto não encontrado.')); await S.openProject(p); } catch (e: any) { S.toast(t('Erro ao abrir: ') + e.message, 'err'); } setBusy(''); };
  const dup = async (m: ProjMeta) => { const p = await loadProject(m.id); if (!p) return; const c: Project = JSON.parse(JSON.stringify(p)); c.id = uid('p'); c.name = m.name + ' (cópia)'; c.created = Date.now(); await saveProject(c); await copyAssets(m.id, c.id); S.toast(t('Projeto duplicado.'), 'ok'); reload(); };
  const exp = async (m: ProjMeta) => { const p = await loadProject(m.id); if (!p) return; const as: any = {}; for (const a of await getAssets(m.id)) as[a.meta.id] = a; const { bytes } = await serializeProject(p, as); download(new Blob([bytes as BlobPart]), safeName(p.name) + '.vanim'); S.toast(t('Exportado: ') + safeName(p.name) + '.vanim', 'ok'); };
  const createT = async (id: string) => { setBusy(t('A criar projeto…')); try { await new Promise((r) => setTimeout(r, 30)); const p = await createFromTemplate(id); await persistNew(p); await S.openProject(p); } catch (e: any) { S.toast(t('Erro: ') + e.message, 'err'); } setBusy(''); void assetsOf; };
  const total = list.reduce((a, p) => a + p.size, 0);
  return (
    <div className="app manager">
      <div className="bar brand">
        <svg width="34" height="34" viewBox="0 0 128 128"><rect width="128" height="128" rx="24" fill="#1c2230" /><path d="M26 92C40 40 72 30 102 36" fill="none" stroke="#00e5ff" strokeWidth="9" strokeLinecap="round" /><circle cx="26" cy="92" r="10" fill="#fff" /><circle cx="102" cy="36" r="10" fill="#ff2e93" /></svg>
        <b style={{ fontSize: 19 }}>{APP_FULL}</b><span className="flex-1" />
        <span className="connection" title={online ? t('Com ligação — não é necessária') : t('Sem ligação — tudo funciona offline')}><i style={{background:online?'#19ac79':'var(--mute)'}}/>{online ? 'Online' : 'Offline'}</span>
        <IBtn icon="help" label={t('Manual e tutorial')} onClick={() => S.openDialog('docs')} />
        <IBtn icon="bug" label={t('Diagnóstico')} onClick={() => S.openDialog('diag')} />
        <IBtn icon="settings" label={t('Preferências')} onClick={() => S.openDialog('settings')} />
      </div>
      <div className="bar navigation">
        <nav>{([['projects', 'Projetos', 'folder'], ['templates', 'Modelos', 'template'], ['library', 'Biblioteca', 'lib']] as const).map(([id, l, ic]) => <button key={id} aria-current={tab===id} onClick={() => setTab(id)}><Ic n={ic} s={19} />{t(l)}</button>)}</nav>
        <span className="flex-1" />

        <Btn icon="import" onClick={() => S.openDialog('import')}>{t('Importar')}</Btn>
        {rec > 0 && <Btn icon="warn" onClick={() => S.openDialog('recover')}>{t('Recuperar')} ({rec})</Btn>}
        <Btn icon="hist" onClick={() => S.openDialog('recover')}>{t('Versões')}</Btn>
        <Btn pri icon="plus" onClick={() => S.openDialog('new')}>{t('Novo projeto')}</Btn>
      </div>
      <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
        {tab === 'projects' && <div className="projects">
          <div className="filters">
            <label><Ic n="search" s={20}/><input type="search" placeholder={t('Pesquisar projetos…')} value={q} onChange={e=>setQ(e.target.value)} aria-label={t('Pesquisar')}/></label>
            <select aria-label={t('Categoria')} value={cat} onChange={e=>setCat(e.target.value)}>{cats.map(c=><option key={c} value={c}>{c==='Todos'?t('Todos'):c}</option>)}</select>
            <span className="flex-1"/><small>{list.length} {t('projetos')} · {bytesFmt(total)}</small>
          </div>
          {!shown.length && <section className="emptyProjects">
            <svg width="82" height="72" viewBox="0 0 82 72" aria-hidden="true" stroke="currentColor" strokeWidth="3" strokeLinejoin="round"><path fill="currentColor" fillOpacity=".13" d="M6 56V16q0-6 6-6h19l9 9h29q6 0 6 6v31q0 6-6 6H12q-6 0-6-6Z"/><path fill="currentColor" d="M36 32v17l14-8.5Z"/></svg>
            <h1>{list.length?t('Nenhum projeto corresponde à pesquisa.'):t('Ainda não há projetos')}</h1>
            {list.length?<Btn onClick={()=>{setCat('Todos');setQ('')}}>{t('Limpar filtros')}</Btn>:<>
            <p>{t('Crie um novo projeto ou comece com um modelo.')}</p>
            <div className="row"><Btn pri icon="plus" onClick={()=>S.openDialog('new')}>{t('Novo projeto')}</Btn><Btn icon="template" onClick={()=>setTab('templates')}>{t('Ver modelos')}</Btn></div></>}
          </section>}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 12 }}>
            {shown.map((m) => (
              <div key={m.id} style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 6, overflow: 'hidden' }}>
                <button onClick={() => open(m.id)} style={{ display: 'block', width: '100%', padding: 0, border: 0, background: '#1c2230', aspectRatio: '16/9', position: 'relative' }} aria-label={t('Abrir ') + m.name}>
                  {m.thumb ? <img src={m.thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'contain' }} /> : <Ic n="film" s={40} style={{ color: '#667085' }} />}
                  <span style={{ position: 'absolute', right: 6, bottom: 6, background: 'rgba(0,0,0,.6)', color: '#fff', padding: '1px 6px', borderRadius: 3, fontSize: 11 }}>{(m.dur / m.fps).toFixed(1)}s · {m.w}×{m.h}</span>
                </button>
                <div style={{ padding: '6px 8px' }}>
                  <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.name}</div>
                  <div className="lbl">{new Date(m.modified).toLocaleString()} · {bytesFmt(m.size)} · {m.category}</div>
                  <div className="row" style={{ marginTop: 4, gap: 0 }}>
                    <IBtn icon="folder" sm label={t('Abrir')} onClick={() => open(m.id)} /><IBtn icon="dup" sm label={t('Duplicar')} onClick={() => dup(m)} />
                    <IBtn icon="text" sm label={t('Renomear')} onClick={async () => { const n = prompt(t('Novo nome'), m.name); if (!n) return; const p = await loadProject(m.id); if (p) { p.name = n; await saveProject(p); reload(); } }} />
                    <IBtn icon="layers" sm label={t('Organizar (categoria)')} onClick={() => { const n = prompt(t('Categoria (existentes: {c})', { c: cats.filter((c) => c !== 'Todos').join(', ') }), m.category); if (n) updateMeta(m.id, { category: n }).then(async () => { const p = await loadProject(m.id); if (p) { p.category = n; await saveProject(p); } reload(); }); }} />
                    <IBtn icon="export" sm label={t('Exportar (.vanim)')} onClick={() => exp(m)} /><IBtn icon="save" sm label={t('Versões e recuperação')} onClick={() => S.openDialog('recover', { id: m.id })} />
                    <span className="flex-1" /><IBtn icon="trash" sm label={t('Eliminar')} onClick={async () => { if (confirm(t('Eliminar «{n}» definitivamente (incluindo versões)?', { n: m.name }))) { await deleteProject(m.id); reload(); } }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>}
        {tab === 'templates' && <div style={{ padding: 12, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(260px,1fr))', gap: 12 }}>
          {TEMPLATES.map((tp) => (
            <div key={tp.id} style={{ background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 6, padding: 12, display: 'grid', gap: 6, borderTop: tp.id === 'tokyo' ? '3px solid var(--c-cam)' : undefined }}>
              <div className="row"><Ic n="template" s={20} /><b style={{ flex: 1 }}>{tp.name}</b></div><div className="lbl">{tp.category}</div>
              <div style={{ lineHeight: 1.4 }}>{tp.desc}</div>
              <Btn pri onClick={() => createT(tp.id)} icon="plus">{t('Criar projeto editável')}</Btn>
            </div>
          ))}
        </div>}
        {tab === 'library' && <div style={{ height: '100%', display: 'flex', flexDirection: 'column' }}><LibraryPanel /></div>}
      </div>
      {busy && <div className="modal-bg" style={{ alignItems: 'center' }}><div className="modal" style={{ padding: 24, width: 280, textAlign: 'center', borderRadius: 8 }}>{busy}</div></div>}
      <footer className="bar bottom">
        <select aria-label={t('Idioma')} value={S.settings.lang} onChange={e=>S.setSettings({lang:e.target.value})}>{Object.entries(LANGS).map(([k,v])=><option key={k} value={k}>{v.name}</option>)}</select>
        <span className="storage"><Ic n="save" s={16}/>{kind==='memory'?t('MEMÓRIA (sem persistência!)'):t('Offline-first · dados guardados neste dispositivo')}</span>
        {document.querySelector('meta[name=downloads]') && location.protocol!=='file:' && <><span className="flex-1"/><a download href="./VetorAnima-Studio.zip"><Ic n="import" s={16}/>ZIP completo</a><a download href="./VetorAnima-Studio-offline.html"><Ic n="import" s={16}/>HTML offline</a></>}
      </footer>
    </div>
  );
}
