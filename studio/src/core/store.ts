import { create } from 'zustand';
import { produce, setAutoFreeze } from 'immer';
import type { Project, Shot } from './types';
import { setLang } from '../i18n';
import { addVersion, clearRecovery, saveProject, saveRecovery } from '../io/db';
import { assetURL, loadProjectAssets, persistAssets } from '../io/assets';
import { frameSVG } from '../engine/render';
import type { KeySel, ClipKey } from './ops';
import { shotOf } from './ops';

setAutoFreeze(false);

export type ToolId = 'select' | 'marquee' | 'lasso' | 'rect' | 'ellipse' | 'polygon' | 'star' | 'line' | 'pen' | 'brush' | 'ink' | 'node' | 'text' | 'eyedrop' | 'bone' | 'ctrl' | 'pivot' | 'camera' | 'hand';
export type Mode = 'draw' | 'rig' | 'anim' | 'curves' | 'compose' | 'chars';
export type Quality = 'full' | 'balanced' | 'light';
export interface Settings {
  lang: string; theme: 'light' | 'dark' | 'navy' | 'amoled'; density: 'compact' | 'normal' | 'comfy'; ctl: number; iconSize: number; accent: string;
  quality: Quality; learn: boolean; favTools: ToolId[]; autoKey: boolean; interp: string; versionsMax: number; autosave: number; stickyTool: boolean;
  gestures: boolean; previewScale: number; touchLens: boolean;
}
const DEF: Settings = { lang: 'pt', theme: 'light', density: 'normal', ctl: 40, iconSize: 20, accent: '#6444df', quality: 'full', learn: true, favTools: ['select', 'pen', 'rect', 'node'], autoKey: false, interp: 'easeInOut', versionsMax: 12, autosave: 1500, stickyTool: false, gestures: true, previewScale: 1, touchLens: true };
const loadSettings = (): Settings => { try { return { ...DEF, ...JSON.parse(localStorage.getItem('va-settings') || '{}') }; } catch { return DEF; } };

export interface ToolOpts { fill: string; stroke: string; strokeWidth: number; sides: number; points: number; brush: number; fillOn: boolean }
export interface Onion { on: boolean; before: number; after: number; opB: number; opA: number; cB: string; cA: string; step: number }
export interface Snap { grid: boolean; size: number; show: boolean; guides: boolean; smart: boolean; rulers: boolean }
export interface Toast { id: number; msg: string; kind: 'info' | 'ok' | 'err' }
export type Panel = 'layers' | 'props' | 'lib' | 'rig' | 'chars' | 'proj' | 'audio';

export interface S {
  parts: boolean; candidates: string[] | null; precision: boolean;
  screen: 'manager' | 'studio'; project: Project | null; shotId: string;
  sel: string[]; focus: string | null; tool: ToolId; toolOpts: ToolOpts; mode: Mode; prevMode: Mode;
  frame: number; playing: boolean; loopMode: 'once' | 'loop' | 'pingpong'; speed: number; range: [number, number] | null; playScope: 'shot' | 'all';
  viewMode: 'edit' | 'camera'; view: { x: number; y: number; zoom: number; rot: number }; onion: Onion; snap: Snap;
  undo: Project[]; redo: Project[]; labels: string[]; dirty: boolean; lastSaved: number; saving: boolean;
  settings: Settings; panel: Panel; panelOpen: boolean; bottom: 'closed' | 'compact' | 'detail'; tlTab: 'layers' | 'curves' | 'info'; tlFilter: 'sel' | 'anim' | 'all'; zen: boolean;
  keySel: KeySel[]; clip: ClipKey[]; nodeSel: number[]; showRig: boolean; toasts: Toast[]; showSettings: boolean; dialog: string | null; dialogArg: any; tutorial: number; menu: { x: number; y: number; items: { label: string; run: () => void; danger?: boolean }[] } | null;
  penActive: boolean; perf: { render: number };
}
interface A {
  set: (p: Partial<S>) => void; toast: (msg: string, kind?: Toast['kind']) => void;
  mutate: (label: string, fn: (p: Project) => void) => void; begin: () => void; live: (fn: (p: Project) => void) => void; end: (label: string) => void;
  cancel: () => void; rebase: () => void; doUndo: () => void; doRedo: () => void; openProject: (p: Project) => Promise<void>; closeProject: () => Promise<void>;
  select: (ids: string[], add?: boolean) => void; setSettings: (p: Partial<Settings>) => void; saveNow: (label?: string) => Promise<void>; shot: () => Shot;
  setShot: (id: string) => void; setMode: (m: Mode) => void; backMode: () => void; setFrame: (f: number) => void; openDialog: (d: string | null, arg?: any) => void;
}
let base: Project | null = null;
let undoBase: Project | null = null;
let saveQueue=Promise.resolve();
// Selections and edit handles belong to the old shot, even during a cut.
export function shotCursor(shotId:string,frame=0):Partial<S>{
  return {shotId,frame,sel:[],focus:null,keySel:[],nodeSel:[],precision:false,candidates:null,range:null};
}
export function reviewEpisode(){
  const s=useApp.getState(),first=s.project?.scenes.flatMap(sc=>sc.shots)[0];
  if(!first)return;
  if(s.penActive)return s.toast('Termine o caminho primeiro.');
  s.set({...shotCursor(first.id),tool:'select',playScope:'all',playing:true,dialog:null,menu:null,panelOpen:false,bottom:'compact'});
}
export const useApp = create<S & A>()((set, get) => ({
  parts: typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches, candidates:null, precision:false,
  screen: 'manager', project: null, shotId: '', sel: [], focus: null, tool: 'select',
  toolOpts: { fill: '#4f8cff', stroke: '#1a1a1a', strokeWidth: 3, sides: 5, points: 5, brush: 6, fillOn: true }, mode: 'draw', prevMode: 'draw',
  frame: 0, playing: false, loopMode: 'loop', speed: 1, range: null, playScope: 'shot', viewMode: 'edit', view: { x: 640, y: 360, zoom: 0.5, rot: 0 },
  onion: { on: false, before: 2, after: 1, opB: 0.35, opA: 0.25, cB: '#ff3b30', cA: '#34c759', step: 1 }, snap: { grid: false, size: 20, show: false, guides: true, smart: true, rulers: false },
  undo: [], redo: [], labels: [], dirty: false, lastSaved: 0, saving: false, settings: loadSettings(), panel: 'layers', panelOpen: false, bottom: 'compact', tlTab: 'layers', tlFilter: 'anim', zen: false,
  keySel: [], clip: [], nodeSel: [], showRig: true, toasts: [], showSettings: false, dialog: null, dialogArg: null, tutorial: -1, menu: null, penActive: false, perf: { render: 0 },

  set: (p) => set(p as any),
  toast: (msg, kind = 'info') => { const id = Date.now() + Math.random(); set((s) => ({ toasts: [...s.toasts.slice(-3), { id, msg, kind }] })); setTimeout(() => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })), kind === 'err' ? 7000 : 2800); },
  shot: () => { const s = get(); return shotOf(s.project!, s.shotId); },
  mutate: (label, fn) => {
    const s = get(); if (!s.project) return;
    const next = produce(s.project, (d) => { fn(d); });
    set({ project: next, undo: [...s.undo.slice(-79), s.project], redo: [], labels: [...s.labels.slice(-79), label], dirty: true });
  },
  begin: () => { base = get().project; undoBase = base; },
  rebase: () => { if (base) base = get().project; },
  live: (fn) => { if (!base) { base = get().project; undoBase = base; } if (base) set({ project: produce(base, (d) => { fn(d); }), dirty: true }); },
  end: (label) => {
    const s = get(); if (!base || !undoBase) { base = null; undoBase = null; return; }
    if (s.project !== undoBase) set({ undo: [...s.undo.slice(-79), undoBase], redo: [], labels: [...s.labels.slice(-79), label] });
    base = null; undoBase = null;
  },
  cancel: () => { if (undoBase) { set({ project: undoBase }); } base = null; undoBase = null; },
  doUndo: () => { const s = get(); if (!s.undo.length || !s.project) return; const p = s.undo[s.undo.length - 1]; set({ project: p, undo: s.undo.slice(0, -1), redo: [...s.redo, s.project], labels: s.labels.slice(0, -1), dirty: true, shotId: ensureShot(p, s.shotId) }); },
  doRedo: () => { const s = get(); if (!s.redo.length || !s.project) return; const p = s.redo[s.redo.length - 1]; set({ project: p, redo: s.redo.slice(0, -1), undo: [...s.undo, s.project], dirty: true, shotId: ensureShot(p, s.shotId) }); },
  openProject: async (p) => {
    await loadProjectAssets(p);
    const first = p.scenes.flatMap((s) => s.shots)[0];
    setLang(get().settings.lang);
    base=undoBase=null;
    set({ project: p, screen: 'studio', mode:'draw',prevMode:'draw',panel:'layers',panelOpen:false,tlTab:'layers', ...shotCursor(first?.id??''), playScope:p.meta?.template==='ponto'?'all':'shot', penActive:false, playing: false, undo: [], redo: [], labels: [], dirty: false, tool: 'select', viewMode: 'edit', view: { x: p.width / 2, y: p.height / 2, zoom: 0.5, rot: 0 }, lastSaved: Date.now(), bottom: 'compact' });
  },
  closeProject: async () => {
    const id=get().project?.id;
    if(get().saving)await saveQueue;
    if(get().project?.id!==id)return;
    if(get().dirty)await get().saveNow();
    if(get().dirty||get().project?.id!==id)return;
    set({ screen: 'manager', project: null, playing: false, undo: [], redo: [], sel: [] });
  },
  select: (ids, add) => set((s) => ({ sel: add ? [...new Set([...s.sel, ...ids])] : ids, nodeSel: [] })),
  setSettings: (p) => { const n = { ...get().settings, ...p }; try { localStorage.setItem('va-settings', JSON.stringify(n)); } catch { /* sem armazenamento */ } if (p.lang) setLang(p.lang); set({ settings: n }); },
  saveNow: async (label) => {
    const p = get().project; if (!p) return;
    set({ saving: true });
    // A large film can still be encoding its thumbnail when the next edit
    // arrives. Serialize writes and only mark the saved snapshot as clean.
    const job=saveQueue.then(async()=>{
      const bytes = await persistAssets(p);
      const thumb = await makeThumb(p);
      await saveProject(p, thumb, bytes);
      if (label) await addVersion(p, label, false); else if (Date.now() - lastVersion > 600000) { await addVersion(p, 'Automático', true, get().settings.versionsMax); lastVersion = Date.now(); }
      if(get().project===p)await clearRecovery(p.id);
      if(get().project===p)set({ dirty:false,lastSaved:Date.now() });
      if (label) get().toast('Projeto guardado — ponto de restauro «' + label + '» criado.', 'ok');
    }).catch((e:Error)=>get().toast('Erro ao guardar: '+e.message,'err'));
    saveQueue=job;await job;
    if(job===saveQueue)set({saving:false});
  },
  setShot: (id) => set({ ...shotCursor(id),playing:false }),
  setMode: (mode) => {
    const s=get();
    if(s.penActive) return s.toast('Termine o caminho primeiro.');
    const panels:Record<Mode,Panel>={draw:'layers',rig:'rig',anim:'props',curves:'props',compose:'lib',chars:'chars'};
    const curves=mode==='curves';
    set({mode,prevMode:mode===s.mode?s.prevMode:s.mode,panel:panels[mode],panelOpen:!curves,
      bottom:curves?'detail':'compact',tlTab:curves?'curves':'layers',precision:false,
      candidates:null,menu:null,keySel:[],nodeSel:[],tool:'select',showRig:mode==='rig'||s.showRig});
  },
  backMode: () => get().setMode(get().prevMode),
  setFrame: (f) => { const s = get(), sh = s.project ? shotOf(s.project, s.shotId) : null; if (sh) set({ frame: Math.max(0, Math.min(sh.dur - 1, Math.round(f))) }); },
  openDialog: (d, arg) => set({ dialog: d, dialogArg: arg ?? null }),
}));
let lastVersion = 0;
const ensureShot = (p: Project, id: string) => (p.scenes.some((s) => s.shots.some((x) => x.id === id)) ? id : p.scenes.flatMap((s) => s.shots)[0]?.id ?? '');

export async function makeThumb(p: Project, assets=assetURL): Promise<string | undefined> {
  try {
    if (typeof document === 'undefined') return undefined;
    const scale=768/Math.max(p.width,p.height);
    const w=Math.max(1,Math.round(p.width*scale)),h=Math.max(1,Math.round(p.height*scale));
    const first=p.scenes.flatMap(sc=>sc.shots).find(sh=>sh.objects.length);
    let frame=0;
    for(const sh of p.scenes.flatMap(sc=>sc.shots)){if(sh===first){frame+=Math.min(Math.floor(sh.dur/2),Math.round(p.fps*1.5));break}frame+=sh.dur}
    const svg = frameSVG(p, first?frame:0, { quality: 'full', assets, transitions: false, outW: w, outH: h });
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml' }));
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('thumb')); img.src = url; }).finally(()=>URL.revokeObjectURL(url));
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; cv.getContext('2d')!.drawImage(img, 0, 0, w, h);
    return cv.toDataURL('image/webp', .94);
  } catch { return undefined; }
}

// auto-guardar (recuperação) após alterações
let timer: any = null;
let inited = false;
export function initPersistence() {
  if (inited) return; inited = true;
  useApp.subscribe((s, prev) => {
    if (s.screen !== 'studio' || !s.project || s.project === prev.project) return;
    clearTimeout(timer);
    timer = setTimeout(() => { const p = useApp.getState().project; if (p && useApp.getState().dirty) saveRecovery(p).catch(() => {}); }, s.settings.autosave);
  });
  window.addEventListener('beforeunload', () => { const p = useApp.getState().project; if (p && useApp.getState().dirty) saveRecovery(p).catch(() => {}); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { const st = useApp.getState(); if (st.project && st.dirty) saveRecovery(st.project).catch(() => {}); } });
}
