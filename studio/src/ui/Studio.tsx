import {PartList, Precision} from './Precision';
import { useEffect, useRef, useState } from 'react';
import { reviewEpisode, shotCursor, useApp, type Mode, type Panel, type ToolId } from '../core/store';
import Canvas from './Canvas';
import Timeline, { Transport } from './Timeline';
import Toolbar, { TOOLS } from './Toolbar';
import PropsPanel, { ContextBar } from './Props';
import { LayersPanel, ProjPanel, RigPanel, CharsPanel } from './Panels';
import LibraryPanel from './Library';
import TurnBar from './TurnBar';
import { IBtn } from './widgets';
import { t } from '../i18n';
import { Ic } from './Icons';
import { flatShots, locate, totalFrames, evalShot } from '../engine/scene';
import { assetURL } from '../io/assets';
import { decodeAsset, Player } from '../io/audio';
import { copyKeys, deleteObjs, deleteKeys, duplicateObjs, groupObjs, keyPose, pasteKeys, shotOf, topLevel } from '../core/ops';
import { TOOLS as _T } from './Toolbar';
void _T;

const MODES: [Mode, string, string][] = [['draw', 'Desenho', 'pen'], ['rig', 'Rigging', 'rig'], ['anim', 'Animação', 'key'], ['curves', 'Curvas', 'curve'], ['compose', 'Composição', 'layers'], ['chars', 'Personagens', 'chars']];
const SHORT: Partial<Record<Mode, string>> = { compose: 'Compor', chars: 'Elenco', rig: 'Rig' };
const PANELS: [Panel, string, string][] = [['layers', 'Camadas', 'layers'], ['props', 'Propriedades', 'props'], ['lib', 'Biblioteca', 'lib'], ['rig', 'Rigging', 'rig'], ['chars', 'Personagens', 'chars'], ['proj', 'Projeto', 'folder']];

function useWide() { const [w, setW] = useState(innerWidth >= 900); useEffect(() => { const f = () => setW(innerWidth >= 900); addEventListener('resize', f); return () => removeEventListener('resize', f); }, []); return w; }

function usePlayback() {
  const playing = useApp((s) => s.playing);
  const playSpeed=useApp(s=>s.speed), scope=useApp(s=>s.playScope), repeat=useApp(s=>s.loopMode), range=useApp(s=>s.range); const player = useRef(new Player());
  useEffect(() => {
    if (!playing) { player.current.stop(); return; }
    const S0 = useApp.getState(); const project = S0.project!; const fps = project.fps, speed = S0.speed, sc = S0.playScope === 'all', fl = flatShots(project);
    const cur = fl.find((x) => x.shot.id === S0.shotId)!, total = totalFrames(project);
    const lo = sc ? 0 : S0.range?.[0] ?? 0, hi = sc ? total - 1 : S0.range?.[1] ?? cur.shot.dur - 1, len = hi - lo + 1;
    let pos0 = sc ? cur.start + S0.frame : S0.frame; if (pos0 < lo || pos0 > hi) pos0 = lo;
    let t0 = performance.now(), raf = 0, lastApplied = -1, alive = true;
    const aud = project.audio; let buf: AudioBuffer | null = null;
    const startAudio = (pos: number) => { if (buf && aud && !aud.mute && S0.loopMode !== 'pingpong') player.current.start(buf, aud.offset / fps, (sc ? pos : cur.start + pos) / fps, aud.volume,undefined,speed); };
    if (aud && !aud.mute) { const d = assetURL(aud.asset); if (d) decodeAsset(aud.asset, d).then((b) => { buf = b; if (alive) startAudio(pos0 + ((performance.now() - t0) / 1000) * speed * fps); }).catch((e) => useApp.getState().toast('Áudio: ' + e.message, 'err')); }

    const tick = (now: number) => {
      const el = ((now - t0) / 1000) * speed * fps; let pos = pos0 + Math.max(0,el);
      if (S0.loopMode === 'pingpong') { const span=Math.max(1,hi-lo),m=Math.floor(pos-lo)%(2*span);pos=len===1?lo:lo+Math.min(m,2*span-m); }
      else if (pos >= hi + 1) { if (S0.loopMode === 'once') { const end=sc?locate(project,hi):null; useApp.setState({ playing:false,frame:end?.f??hi,shotId:end?.fs.shot.id??cur.shot.id });return; } pos = lo + ((pos - lo) % len); pos0 = pos; t0 = now; startAudio(pos); }
      const f = Math.floor(pos);
      if (f !== lastApplied) {
        lastApplied = f;
        const st = useApp.getState();
        const loc = sc ? locate(project,f) : null;
        if(loc && loc.fs.shot.id !== st.shotId) useApp.setState(shotCursor(loc.fs.shot.id,loc.f));
        else useApp.setState({frame:loc?.f??f});
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { alive = false; cancelAnimationFrame(raf); player.current.stop(); };
  }, [playing,playSpeed,scope,repeat,range]);
}

function useKeys() {
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement; if (el.matches?.('input,textarea,select') && e.key !== 'Escape') return;
      const S = useApp.getState(); if (S.screen !== 'studio' || !S.project || S.dialog) return; const k = e.key.toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
      if(S.candidates){if(k==='escape') S.set({candidates:null}); return;}
      const shot = shotOf(S.project, S.shotId);
      if (ctrl && k === 'z') { e.preventDefault(); e.shiftKey ? S.doRedo() : S.doUndo(); return; }
      if (ctrl && k === 'y') { e.preventDefault(); S.doRedo(); return; }
      if (ctrl && k === 's') { e.preventDefault(); S.saveNow(t('Ponto manual')); return; }
      if (ctrl && k === 'd') { e.preventDefault(); dispatchEvent(new CustomEvent('va-cmd', { detail: 'dup' })); return; }
      if (ctrl && k === 'g') { e.preventDefault(); let g: string | null = null; S.mutate('Agrupar', (p) => { g = groupObjs(shotOf(p, S.shotId), S.sel); }); if (g) S.set({ sel: [g] }); return; }
      if (ctrl && k === 'c') { if (S.keySel.length) { e.preventDefault(); S.set({ clip: copyKeys(shot, S.keySel) }); S.toast(t('Keyframes copiados')); } return; }
      if (ctrl && k === 'v') { if (S.clip.length) { e.preventDefault(); let out: any[] = []; S.mutate('Colar keyframes', (p) => { out = pasteKeys(shotOf(p, S.shotId), S.clip, S.frame, S.sel[0]); }); S.set({ keySel: out }); } return; }
      if (ctrl) return;
      if (e.code === 'Space') { e.preventDefault(); S.set({ playing: !S.playing }); return; }
      if (k === 'arrowright') { S.setFrame(S.frame + 1); return; } if (k === 'arrowleft') { S.setFrame(S.frame - 1); return; }
      if (k === 'home') { S.setFrame(0); return; } if (k === 'end') { S.setFrame(shot.dur - 1); return; }
      if (k === 'delete' || k === 'backspace') { dispatchEvent(new CustomEvent('va-cmd', { detail: 'del' })); return; }
      if (k === 'escape') { if (S.penActive) dispatchEvent(new CustomEvent('va-pen', { detail: 'cancel' })); else S.set({ sel: [], nodeSel: [], keySel: [], menu: null }); return; }
      if (k === 'enter' && S.penActive) { dispatchEvent(new CustomEvent('va-pen', { detail: 'finish' })); return; }
      if (k === 'k') { if (S.sel.length) S.mutate('Keyframe de pose', (p) => keyPose(shotOf(p, S.shotId), evalShot(shot, S.frame, S.project!.fps), S.sel, S.frame)); return; }
      const tool = (Object.entries(TOOLS) as [ToolId, any][]).find(([, v]) => v.key === k); if (tool) S.set({ tool: tool[0] });
    };
    const cmd = (e: Event) => {
      const S = useApp.getState(); if (!S.project) return; const d = (e as CustomEvent).detail;
      if (d === 'dup' && S.sel.length) { let n: string[] = []; S.mutate('Duplicar', (p) => { n = duplicateObjs(shotOf(p, S.shotId), S.sel); }); S.set({ sel: n }); }
      if (d === 'del') {
        if (S.tlTab !== 'curves' && S.bottom === 'detail' && S.keySel.length) { S.mutate('Apagar keyframes', (p) => deleteKeys(shotOf(p, S.shotId), S.keySel)); S.set({ keySel: [] }); }
        else if (S.tool === 'node' && S.nodeSel.length && S.sel.length === 1) { /* nós: usar a barra de nós */ S.toast(t('Use o botão «Remover nós» na barra.')); }
        else if (S.sel.length) { const ids = topLevel(shotOf(S.project, S.shotId), S.sel); S.mutate('Apagar', (p) => deleteObjs(shotOf(p, S.shotId), ids)); S.set({ sel: [] }); }
      }
    };
    addEventListener('keydown', f); addEventListener('va-cmd', cmd);
    return () => { removeEventListener('keydown', f); removeEventListener('va-cmd', cmd); };
  }, []);
}

const TUTORIAL: [string, (s: any, shot: any) => boolean][] = [
  ['Escolha a ferramenta Retângulo (barra inferior) e arraste no palco para desenhar uma forma.', (_s, sh) => sh.objects.some((o: any) => o.type === 'rect')],
  ['Com a ferramenta Seleção (V), toque na forma para a selecionar. Use as alças para a escalar ou rodar.', (s) => s.tool === 'select' && s.sel.length > 0],
  ['Ative «Auto-key» na timeline, avance para o quadro 25 (→ ou toque na barra) e mova a forma: criou animação!', (s, sh) => s.sel.some((id: string) => Object.values(sh.tracks[id] || {}).some((tr: any) => tr.k.length >= 2))],
  ['Prima Reproduzir ou Espaço para reproduzir a animação.', (s) => s.playing],
  ['Abra o painel Personagens e insira um personagem com rig; depois aplique-lhe uma caminhada.', (_s, sh) => sh.objects.some((o: any) => o.d.character)],
  ['Abra o menu ⋯ → Exportar para ver os formatos disponíveis neste dispositivo.', (s) => s.dialog === 'export'],
];
function Tutorial() {
  const S = useApp(); const i = S.tutorial; const shot = shotOf(S.project!, S.shotId); const played = useRef(false); if (S.playing) played.current = true;
  useEffect(() => { if (i >= 0 && i < TUTORIAL.length && (TUTORIAL[i][1](S, shot) || (i === 3 && played.current))) { const id = setTimeout(() => S.set({ tutorial: i + 1 }), 500); return () => clearTimeout(id); } });
  if (i < 0 || !S.settings.learn) return null;
  const done = i >= TUTORIAL.length;
  return (
    <div style={{ position: 'fixed', top: 'calc(var(--ctl) + 10px)', left: 8, right: 8, margin: '0 auto', maxWidth: 430, zIndex: 40, background: '#1d2330', color: '#fff', borderRadius: 8, padding: '8px 12px', boxShadow: '0 6px 24px rgba(0,0,0,.4)', borderLeft: '4px solid var(--c-cam)' }} role="status">
      <div className="row"><b style={{ flex: 1 }}>{done ? t('Tutorial concluído!') : `${t('Tutorial')} ${i + 1}/${TUTORIAL.length}`}</b><button className="btn sm" style={{ color: '#000' }} onClick={() => S.set({ tutorial: -1 })}>{done ? t('Fechar') : t('Sair')}</button>{!done && <button className="btn sm" style={{ color: '#000' }} onClick={() => S.set({ tutorial: i + 1 })}>{t('Saltar')}</button>}</div>
      <div style={{ marginTop: 4, lineHeight: 1.4 }}>{done ? t('Consulte o Manual para as restantes funcionalidades: rig, IK, câmaras, áudio, exportação.') : t(TUTORIAL[i][0])}</div>
    </div>
  );
}

function usePinchGuard() {
  // Impede o zoom da página inteira por pinça/gesto fora do palco (o palco trata a sua própria pinça).
  useEffect(() => {
    const o: AddEventListenerOptions = { passive: false };
    const move = (e: TouchEvent) => { if (e.touches.length > 1 && !(e.target as Element | null)?.closest?.('.stageCanvas')) e.preventDefault(); };
    const gesture = (e: Event) => e.preventDefault();
    document.addEventListener('touchmove', move, o); document.addEventListener('gesturestart', gesture, o); document.addEventListener('gesturechange', gesture, o);
    return () => { document.removeEventListener('touchmove', move, o); document.removeEventListener('gesturestart', gesture, o); document.removeEventListener('gesturechange', gesture, o); };
  }, []);
}
function useStoredFlag(key: string, initial = true): [boolean, (v: boolean) => void] {
  const [v, setV] = useState(() => { try { const s = localStorage.getItem(key); return s === null ? initial : s === '1'; } catch { return initial; } });
  return [v, (n: boolean) => { setV(n); try { localStorage.setItem(key, n ? '1' : '0'); } catch { /* sem armazenamento */ } }];
}

export default function Studio() {
  const S = useApp(); const wide = useWide(); const project = S.project!; usePlayback(); useKeys(); usePinchGuard();
  const studying=project.meta?.template==='ponto';
  const [vtOpen, setVt] = useStoredFlag('va-vtools',!studying);
  const fl = flatShots(project); const cur = fl.find((x) => x.shot.id === S.shotId) ?? fl[0];
  const goMode = (m: Mode) => S.setMode(m);
  const menu = (p: { x: number; y: number }) => S.set({ playing:false, menu: { x: p.x, y: p.y + 30, items: [
    { label: t('Exportar…'), run: () => S.openDialog('export') }, { label: t('Importar SVG / projeto…'), run: () => S.openDialog('import') }, { label: t('Biblioteca…'), run: () => S.openDialog('library') },
    { label: t('Guardar + ponto de restauro'), run: () => S.saveNow(t('Ponto manual')) }, { label: t('Versões e recuperação…'), run: () => S.openDialog('recover', { id: project.id }) },
    { label: t('Tutorial interativo'), run: () => S.set({ tutorial: 0 }) }, { label: t('Manual…'), run: () => S.openDialog('docs') }, { label: t('Diagnóstico…'), run: () => S.openDialog('diag') }, { label: t('Preferências…'), run: () => S.openDialog('settings') },
    { label: t('Rever animação: reproduzir episódio completo'), run: reviewEpisode },
    ...(studying?[{label:t('Estudar o curta'),run:()=>{if(S.penActive)return S.toast(t('Termine o caminho primeiro.'));S.set({playing:false,dialog:'study'})}}]:[]),
  ] } });
  const panelBody = S.panel === 'layers' ? <LayersPanel /> : S.panel === 'props' ? <PropsPanel /> : S.panel === 'lib' ? <LibraryPanel /> : S.panel === 'rig' ? <RigPanel /> : S.panel === 'chars' ? <CharsPanel /> : <ProjPanel />;
  const tabs = (
    <div className={'panelTabs'+(wide&&!S.panelOpen?' rail':'')}>
      {PANELS.map(([id,l,ic])=><button key={id} className="ib" aria-label={t(l)} title={t(l)} aria-pressed={S.panel===id&&S.panelOpen} onClick={()=>S.set({panel:id,...(!wide?{bottom:'compact' as const}:{}),panelOpen:S.panel!==id||!S.panelOpen,precision:false})}><Ic n={ic} s={19}/></button>)}
      {S.panelOpen&&<IBtn icon={wide?'chevR':'chevD'} label={t('Fechar painel')} onClick={()=>S.set({panelOpen:false})}/>}

    </div>
  );
  const viewBtns = (<>
      <IBtn icon="camera" label={S.viewMode === 'camera' ? t('Voltar à vista de edição') : t('Vista da câmara')} on={S.viewMode === 'camera'} fam="cam" onClick={() => S.set({ viewMode: S.viewMode === 'camera' ? 'edit' : 'camera' })} sm />
      <IBtn icon="grid" label={t('Grelha/snap (pressão longa: guias, réguas)')} on={S.snap.grid || S.snap.show} onClick={() => S.set({ snap: { ...S.snap, grid: !S.snap.grid, show: !S.snap.grid } })} onLong={(p) => S.set({ menu: { x: p.x, y: p.y, items: [{ label: (S.snap.rulers ? '✓ ' : '') + t('Réguas'), run: () => S.set({ snap: { ...S.snap, rulers: !S.snap.rulers } }) }, { label: (S.snap.smart ? '✓ ' : '') + t('Guias inteligentes'), run: () => S.set({ snap: { ...S.snap, smart: !S.snap.smart } }) }, { label: (S.snap.show ? '✓ ' : '') + t('Mostrar grelha'), run: () => S.set({ snap: { ...S.snap, show: !S.snap.show } }) }, { label: t('Tamanho da grelha: {n}px', { n: S.snap.size }), run: () => { const n = parseInt(prompt(t('Tamanho da grelha (px)'), String(S.snap.size)) || ''); if (n > 2) S.set({ snap: { ...S.snap, size: n } }); } }, { label: t('Apagar guias do plano'), danger: true, run: () => S.mutate('Apagar guias', (p) => { shotOf(p, S.shotId).guides = []; }) }] } })} sm />
      <IBtn icon="zoomfit" label={t('Ajustar vista ao palco')} onClick={() => { const el = document.querySelector('[aria-label="Área de desenho"]') as SVGElement | null; const w = el?.clientWidth || 600, h = el?.clientHeight || 400; S.set({ view: { x: project.width / 2, y: project.height / 2, rot: 0, zoom: Math.min(w / project.width, h / project.height) * 0.92 } }); }} sm />
      <IBtn icon={S.settings.quality === 'light' ? 'warn' : 'settings'} on={S.settings.quality === 'light'} label={t('Modo leve (pré-visualização)')} fam="rig" onClick={() => S.setSettings({ quality: S.settings.quality === 'light' ? 'full' : 'light' })} sm />
      <IBtn icon="zen" label={t('Canvas sem distrações')} onClick={() => S.set({ zen: true })} sm />
  </>);
  const modeRow = !wide && (
    <div className="modes" role="tablist" aria-label={t('Modos')}>
      {MODES.map(([m, l, ic]) => <button key={m} title={t(l)} aria-label={t(l)} role="tab" aria-selected={S.mode === m} className={`modeb ${S.mode === m ? 'on' : ''}`} onClick={() => goMode(m)}><Ic n={ic} s={18} /><span>{t(SHORT[m] ?? l)}</span></button>)}
    </div>
  );
  const top = !S.zen && (
    <>
    <div className="bar projectTools" style={{ overflowX: 'auto', flexWrap: 'nowrap' }}>
      <IBtn icon="home" label={t('Gestor de projetos')} onClick={() => S.closeProject()} />
      <button className="btn sm" title={project.name} style={{ display:'block',whiteSpace:'nowrap', border: 0, background: 'transparent', maxWidth: wide ? 220 : undefined, flex: wide ? undefined : 1, minWidth: 0, textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', fontWeight: 700 }} onClick={() => { const n = prompt(t('Nome do projeto'), project.name); if (n) S.mutate('Renomear projeto', (p) => { p.name = n; }); }}>{project.name}{S.dirty ? ' •' : ''}</button>
      <select className="inp" style={{ width: wide ? 200 : 'clamp(78px, 45vw - 66px, 108px)', flex: 'none' }} value={S.shotId} onChange={(e) => S.setShot(e.target.value)} aria-label={t('Plano')} disabled={S.penActive}>{fl.map((x) => <option key={x.shot.id} value={x.shot.id}>{studying?x.shot.name:x.scene.name.split('—')[0]+'· '+x.shot.name}</option>)}</select>
      {wide && <span className="flex-1" />}
      {wide && (<div className="row" style={{ gap: 0 }}>{MODES.map(([m, l, ic]) => <IBtn key={m} icon={ic} label={t(l)} on={S.mode === m} fam="select" onClick={() => goMode(m)} sm={!wide} />)}</div>)}
      {wide && S.prevMode !== S.mode && <IBtn icon="left" label={t('Voltar ao modo anterior: ') + t(MODES.find((x) => x[0] === S.prevMode)![1])} sm onClick={() => S.backMode()} />}
      <IBtn icon="undo" label={t('Desfazer (Ctrl+Z)')} onClick={() => S.doUndo()} disabled={!S.undo.length} sm />
      <IBtn icon="redo" label={t('Refazer (Ctrl+Shift+Z)')} onClick={() => S.doRedo()} disabled={!S.redo.length} sm />
      {wide && viewBtns}
      <IBtn icon="save" label={t('Guardar (Ctrl+S)')} on={S.dirty} onClick={() => S.saveNow(t('Ponto manual'))} sm dot={S.saving} />
      <IBtn icon="menu" label={t('Menu')} onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); menu({ x: r.left, y: r.bottom }); }} />
    </div>

    {modeRow}
    </>
  );
  const bottomBar = (!wide && S.panelOpen) || S.bottom === 'closed' ? (
    <div className="bar transportOnly" style={{ borderTop: '1px solid var(--line)' }}><IBtn icon="chevU" label={t('Mostrar timeline')} onClick={() => S.set({ bottom: S.mode==='curves'&&!S.panelOpen?'detail':'compact', panelOpen:false })} sm /><Transport /></div>
  ) : <Timeline />;
  const fitOnce = useRef(false);
  useEffect(() => { if (!fitOnce.current) { fitOnce.current = true; setTimeout(() => { const el = document.querySelector('[aria-label="Área de desenho"]') as SVGElement | null; if (el) S.set({ view: { x: project.width / 2, y: project.height / 2, rot: 0, zoom: Math.min((el.clientWidth || 800) / project.width, (el.clientHeight || 500) / project.height) * 0.92 } }); }, 60); } /* eslint-disable-next-line */ }, []);
  void cur;
  return (
    <div className="app studio">
      {top}
      <div style={{ display: 'flex', flex: 1, minHeight: 0 }}>
        <div className="editColumn" style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0, position: 'relative' }}>
          <div className="stageArea"><Canvas />
          {S.zen && <div style={{ position: 'absolute', top: 8, right: 8, display: 'flex', gap: 4, background: 'var(--panel)', borderRadius: 6, padding: 2, opacity: 0.9 }}><IBtn icon="play" label={t('Reproduzir')} on={S.playing} onClick={() => S.set({ playing: !S.playing })} sm /><IBtn icon="collapse" label={t('Sair do modo sem distrações')} onClick={() => S.set({ zen: false })} sm /></div>}
          {!wide && !S.zen && !(S.playing&&S.playScope==='all') && (vtOpen ? <div className="vtools" role="toolbar" aria-label={t('Vista')}>
            {viewBtns}
            {S.prevMode !== S.mode && <IBtn icon="left" label={t('Voltar ao modo anterior: ') + t(MODES.find((x) => x[0] === S.prevMode)![1])} sm onClick={() => S.backMode()} />}
            <IBtn icon="chevR" className="vtClose" label={t('Recolher ferramentas de vista')} onClick={() => setVt(false)} sm />
          </div> : <button className="vtoolsTab" aria-label={t('Mostrar ferramentas de vista')} title={t('Ferramentas de vista')} aria-expanded={false} onClick={() => setVt(true)}><Ic n="chevL" s={15} /><Ic n="zoomfit" s={16} /></button>)}
          <TurnBar />
          </div>
          {!S.zen && <>{!S.precision && (S.tool!=='select'||(S.mode==='draw'&&!!S.sel.length))&&<ContextBar />}
            {/* Ferramenta Pivô com um objeto: joystick de pivô sempre disponível, mesmo com painel aberto */}
            {S.tool==='pivot'&&S.sel.length===1&&S.viewMode==='edit'&&!S.penActive&&<section className="compactVA pivotPad" aria-label={t('Joystick do pivô')}><Precision key={'pv'+S.sel[0]} pivotOnly/></section>}
            {!wide && S.panelOpen && <div className="panel mobilePanel" style={{ height:S.panel==='lib'?'clamp(241px,36dvh,320px)':'clamp(110px,25dvh,240px)' , borderLeft: 0, borderTop: '1px solid var(--line)' }}>{panelBody}</div>}
            {bottomBar}
            <Toolbar />
            {!wide && tabs}</>}
        </div>
        {wide && !S.zen && <div className="panel" style={{ width:S.panelOpen?310:44, flex:'none',overflow:'auto' }}>{tabs}{S.panelOpen&&panelBody}</div>}
      </div>
      <PartList /><Tutorial />
      {S.settings.learn && S.perf.render > 0 && S.settings.quality !== 'light' && S.perf.render > 60 && !S.playing && <div className="toast" style={{ position: 'fixed', left: 8, top: 60, zIndex: 30, fontSize: 12 }}>{t('Renderização lenta ({n} ms). Experimente o modo leve.', { n: S.perf.render })}</div>}
    </div>
  );
}
