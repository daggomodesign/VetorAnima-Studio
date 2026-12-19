import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../core/store';
import { previewShot, evalShot, flatShots, newObj } from '../engine/scene';
import { contentSVG, frameSVG } from '../engine/render';
import { assetURL } from '../io/assets';
import { pathD,mstr, I, ap, apv, closestOnPath, flatten, fitPoints, inv, localMat, mkPath, moveHandle, mul, node, pointInPoly, recenterPath, rdp, setNodeType, splitSeg, decompose } from '../engine/geom';
import { localBox, corners, worldAABB, unionBox, type Box } from '../engine/bounds';
import { addObj, deleteObjs, objOf, pathOf, setPivot, setPath, setProp, shotOf, topLevel, toPath } from '../core/ops';
import type { Evald, Obj, PathData, R } from '../core/types';
import { t } from '../i18n';
import { clamp, deg } from '../core/util';

type Pt = { x: number; y: number };
const HS = 11; // tamanho de alças em px de ecrã

// Sample the transformed stage, never the lens itself. Screen units keep the
// reticle away from the finger even when the drawing is rotated or zoomed.
function TouchLens({ at, size, target }: { at: Pt; size: { w: number; h: number }; target: string }) {
  const r = Math.min(50, (size.h - 16) / 2, (size.w - 80) / 3);
  if (r < 25) return null;
  const edge = r + 8, gap = r + 64;
  const yLimit = size.h - edge - 52;
  const side = at.y - gap < edge && at.y + gap > yLimit;
  const far = size.w - edge - 52;
  const x = side ? (at.x < (edge + far) / 2 ? far : edge) : clamp(at.x, edge, far);
  const y = side ? clamp(at.y, edge, Math.max(edge, yLimit)) : at.y - gap < edge ? at.y + gap : at.y - gap;
  return <g data-touch-lens="" pointerEvents="none" aria-hidden="true" transform={`translate(${x} ${y})`}>
    <clipPath id={target + '-clip'}><circle r={r}/></clipPath>
    <circle r={r + 2} fill="var(--canvas)" stroke="var(--line)" strokeWidth="3"/>
    <g clipPath={`url(#${target}-clip)`}>
      <use href={'#' + target} transform={`scale(2.3) translate(${-at.x} ${-at.y})`}/>
    </g>
    <circle r={r} fill="none" stroke="var(--accent)" strokeWidth="2"/>
    {[4, 2].map(w => <path key={w} d="M-17 0h10 M7 0h10 M0 -17v10 M0 7v10" strokeWidth={w} stroke={w === 4 ? 'white' : '#322273'} strokeLinecap="round"/>)}
  </g>;
}

export default function Canvas() {
  const S = useApp();
  const { project, shotId, frame, view, tool, sel, snap, onion, settings, mode, nodeSel, showRig, playing } = S;
  const reviewing=playing && S.playScope==='all' && !S.precision && !S.penActive;
  const viewMode=reviewing?'camera':S.viewMode;
  const wrap = useRef<HTMLDivElement>(null), sceneG = useRef<SVGGElement>(null), onionG = useRef<SVGGElement>(null);
  const [size, setSize] = useState({ w: 800, h: 600 });
  const ptrs = useRef(new Map<number, Pt>());
  const G = useRef<any>(null);
  const penTouch = useRef<{previous:typeof project;dirty:boolean;pen:typeof G.current}|null>(null);
  const lastTap = useRef({ t: 0, x: 0, y: 0 });
  const stageId = useId();
  const [lens, setLens] = useState<Pt | null>(null);
  const lensPointer = useRef<number | null>(null);
  const hideLens = () => { lensPointer.current = null; setLens(null); };
  const follow = (e: React.PointerEvent) => {
    const b = wrap.current!.getBoundingClientRect();
    setLens({x: e.clientX - b.left, y: e.clientY - b.top});
  };
  const [fx, setFx] = useState<any>({}); // estado efémero de overlay: marquee, lasso, brush, guias inteligentes
  const space = useRef(false);
  const shot = project ? shotOf(project, shotId) : null;
  const fps = project?.fps ?? 24, W = project?.width ?? 1280, H = project?.height ?? 720;
  const ev: Evald | null = useMemo(() => (shot ? previewShot(shot, frame, fps) : null), [shot, frame, fps]);
  const k = 1 / view.zoom;

  useLayoutEffect(() => { const el = wrap.current!; const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); setSize({ w: el.clientWidth, h: el.clientHeight }); return () => ro.disconnect(); }, []);
  // Só acompanhar o redimensionamento se a vista estava ajustada ao palco.
  const previousSize=useRef(size);
  useLayoutEffect(()=>{
    const old=previousSize.current;
    previousSize.current=size;
    const fit=({w,h}:typeof size)=>Math.min(w/W,h/H)*.92;
    const a=useApp.getState(),v=a.view;
    if(size!==old && size.w && size.h && !v.rot && v.x===W/2 && v.y===H/2 && Math.abs(v.zoom-fit(old))<1e-6 && v.zoom!==fit(size))
      a.set({view:{...v,zoom:fit(size)}});
  },[size,W,H]);
  // transformações de vista
  // An episode uses the export framing, not the viewport left by the last edit.
  const vt = reviewing
    ? `translate(${size.w/2} ${size.h/2}) scale(${Math.min(size.w/W,size.h/H)*.98}) translate(${-W/2} ${-H/2})`
    : `translate(${size.w / 2} ${size.h / 2}) rotate(${view.rot}) scale(${view.zoom}) translate(${-view.x} ${-view.y})`;
  const toScene = useCallback((cx: number, cy: number): Pt => {
    const r = wrap.current!.getBoundingClientRect(), v = useApp.getState().view;
    const dx = cx - r.left - r.width / 2, dy = cy - r.top - r.height / 2, a = (-v.rot * Math.PI) / 180;
    return { x: (dx * Math.cos(a) - dy * Math.sin(a)) / v.zoom + v.x, y: (dx * Math.sin(a) + dy * Math.cos(a)) / v.zoom + v.y };
  }, []);

  // ---------- conteúdo SVG ----------
  const renderMs = useRef(0);
  // During pure transform animation, keep the SVG tree and patch only moving groups.
  const fast=useMemo(()=>playing && viewMode==='edit' && shot && Object.values(shot.tracks).every(row=>Object.keys(row).every(k=>['x','y','scaleX','scaleY','rotation','px','py','skewX'].includes(k))) ? {shot,nodes:new Map<string,Element>()}:null,[shot,playing,viewMode,settings.quality]);
  const content = useMemo(() => {
    if (!project || !shot || !ev) return '';
    if(fast)return null;
    const t0 = performance.now();
    const q = playing && settings.quality === 'light' ? 'light' : settings.quality;
    let s: string;
    if (viewMode === 'camera') {
      const fl = flatShots(project), cur = fl.find((x) => x.shot.id === shot.id)!;
      s = frameSVG(project, cur.start + frame, { quality: q, assets: assetURL, transitions: true },ev);
    } else s = contentSVG(ev, { W, H, quality: q, assets: assetURL, ids: true, solo: true });
    renderMs.current = performance.now() - t0;
    return s;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [project, shot, ev, viewMode, settings.quality, playing]);
  useLayoutEffect(() => {
    const layer=sceneG.current;if(!layer||!ev)return;
    if(!fast){layer.innerHTML=content??'';return;}
    if(!fast.nodes.size){
      layer.innerHTML=contentSVG(ev,{W,H,quality:settings.quality,assets:assetURL,ids:true,solo:true});
      layer.querySelectorAll('g[data-id]').forEach(el=>fast.nodes.set(el.getAttribute('data-id')!,el));
    }else fast.nodes.forEach((el,id)=>{
      const r=ev.byId.get(id);if(!r || (!fast.shot.tracks[id] && !r.o.d.follow && r.o.type!=='bone' && !fast.shot.ik.some(c=>c.on)))return;
      const next=mstr(r.lm);if(el.getAttribute('transform')!==next)el.setAttribute('transform',next);
    });
  }, [content,fast,ev,W,H,settings.quality]);
  useEffect(() => { if (!playing && Math.abs(S.perf.render - renderMs.current) > 2) S.set({ perf: { render: +renderMs.current.toFixed(1) } }); /* eslint-disable-next-line */ }, [content]);
  const onionStr = useMemo(() => {
    if (!onion.on || playing || !shot || viewMode !== 'edit') return '';
    let s = '';
    for (let i = onion.before; i >= 1; i--) { const f = frame - i * onion.step; if (f >= 0) s += `<g opacity="${onion.opB * (1 - (i - 1) / (onion.before + 1))}">${contentSVG(evalShot(shot, f, fps), { W, H, quality: 'light', tint: onion.cB, ids: false, pre: `ob${i}_` })}</g>`; }
    for (let i = 1; i <= onion.after; i++) { const f = frame + i * onion.step; if (f < shot.dur) s += `<g opacity="${onion.opA * (1 - (i - 1) / (onion.after + 1))}">${contentSVG(evalShot(shot, f, fps), { W, H, quality: 'light', tint: onion.cA, ids: false, pre: `oa${i}_` })}</g>`; }
    return s;
  }, [onion, frame, shot, playing, viewMode, fps, W, H]);
  useLayoutEffect(() => { if (onionG.current) onionG.current.innerHTML = onionStr; }, [onionStr]);

  // ---------- utilitários ----------
  const app = () => useApp.getState();
  const cur = () => { const a = app(); const sh = shotOf(a.project!, a.shotId); return { a, sh, ev: evalShot(sh, a.frame, a.project!.fps) }; };
  const parentM = (e: Evald, o: Obj) => (o.parent ? e.byId.get(o.parent)?.m ?? I : I);
  const autoKey = () => app().settings.autoKey;
  const pick = (el: Element | null, deep: boolean, e: Evald): string | null => {
    const g = el && (el as Element).closest?.('[data-id]'); let id = g?.getAttribute('data-id') ?? null;
    if (!id) return null;
    const f = app().focus;
    if (!deep) { let r = e.byId.get(id); while (r && r.o.parent !== f && r.o.parent && e.byId.get(r.o.parent)) r = e.byId.get(r.o.parent); id = r?.o.id ?? id; }
    const o = e.byId.get(id)?.o; if (!o || o.locked || !o.visible) return null;
    return id;
  };
  const inFocus = (r: R) => r.o.parent === app().focus || (app().mode === 'rig');
  const snapDelta = (d: Pt, selBox: Box | null, others: Box[]): { d: Pt; lines: { x?: number; y?: number }[] } => {
    const { snap: sn, view: v, project: pr, shotId: sid } = app(); const lines: { x?: number; y?: number }[] = [];
    if (!selBox) return { d, lines };
    const th = 7 / v.zoom; const b = { x0: selBox.x0 + d.x, x1: selBox.x1 + d.x, y0: selBox.y0 + d.y, y1: selBox.y1 + d.y };
    const xs = [b.x0, (b.x0 + b.x1) / 2, b.x1], ys = [b.y0, (b.y0 + b.y1) / 2, b.y1];
    const tx: number[] = [], ty: number[] = [];
    if (sn.smart) { tx.push(0, pr!.width / 2, pr!.width); ty.push(0, pr!.height / 2, pr!.height); for (const o of others) { tx.push(o.x0, (o.x0 + o.x1) / 2, o.x1); ty.push(o.y0, (o.y0 + o.y1) / 2, o.y1); } }
    if (sn.guides) for (const g of shotOf(pr!, sid).guides) (g.axis === 'v' ? tx : ty).push(g.pos);
    let bx = th, by = th, ax = 0, ay = 0;
    for (const x of xs) for (const t2 of tx) if (Math.abs(x - t2) < bx) { bx = Math.abs(x - t2); ax = t2 - x; lines[0] = { x: t2 }; }
    for (const y of ys) for (const t2 of ty) if (Math.abs(y - t2) < by) { by = Math.abs(y - t2); ay = t2 - y; lines[1] = { y: t2 }; }
    let nd = { x: d.x + (bx < th ? ax : 0), y: d.y + (by < th ? ay : 0) };
    if (sn.grid) { if (bx >= th) nd.x = Math.round((selBox.x0 + d.x) / sn.size) * sn.size - selBox.x0; if (by >= th) nd.y = Math.round((selBox.y0 + d.y) / sn.size) * sn.size - selBox.y0; }
    return { d: nd, lines: lines.filter(Boolean) };
  };
  const selBoxOf = (e: Evald, ids: string[]) => ids.reduce<Box | null>((b, id) => { const r = e.byId.get(id); return r ? unionBox(b, worldAABB(r)) : b; }, null);

  const finishPen = useCallback((closed: boolean, cancel = false) => {
    const g = G.current; if (!g || g.type !== 'pen') return;
    const a = app();
    if (cancel || g.nodes < 2) { a.cancel(); G.current = null; a.set({ penActive: false }); return; }
    a.live((p) => {
      const sh = shotOf(p, a.shotId), o = objOf(sh, g.id)!; const pd: PathData = o.d.path;
      pd.closed = closed;
      if (closed) { if (a.toolOpts.fillOn) o.d.paint = { k: 'solid' }; else o.d.paint = { k: 'none' }; }
      const { path, cx, cy } = recenterPath(pd); const d = apv(localMat({ ...o.p, px: 0, py: 0 }), cx, cy);
      o.d.path = path; o.p.x += d[0]; o.p.y += d[1];
    });
    a.end('Caneta (caminho)'); a.select([g.id]); G.current = null; a.set({ penActive: false, tool: a.settings.stickyTool ? 'pen' : 'node' });
  }, []);
  useEffect(() => {
    const f = (e: Event) => finishPen((e as CustomEvent).detail === 'close', (e as CustomEvent).detail === 'cancel');
    addEventListener('va-pen', f); return () => removeEventListener('va-pen', f);
  }, [finishPen]);
  useEffect(() => { if (tool !== 'pen' && G.current?.type === 'pen') finishPen(false); }, [tool, finishPen]);

  // ---------- criação de formas ----------
  const startCreate = (p: Pt) => {
    const a = app(), { sh, ev: e } = cur(); const to = a.toolOpts; const parent = a.focus && objOf(sh, a.focus) ? a.focus : null;
    const pm = parent ? e.byId.get(parent)!.m : I, lp = ap(inv(pm), p.x, p.y);
    const type = tool as 'rect' | 'ellipse' | 'polygon' | 'star' | 'line';
    const o = type === 'line' ? newObj('path', 'Linha', { x: lp[0], y: lp[1], fill: 'none', stroke: to.stroke, strokeWidth: Math.max(1, to.strokeWidth) }, { path: mkPath([[0, 0], [1, 0]]), paint: { k: 'none' } }, parent)
      : newObj(type, { rect: 'Retângulo', ellipse: 'Elipse', polygon: 'Polígono', star: 'Estrela' }[type], { x: lp[0], y: lp[1], fill: to.fill, stroke: to.stroke, strokeWidth: to.strokeWidth, sides: to.sides, points: to.points, w: 1, h: 1, rx: 1, ry: 1, radius: 1 }, to.fillOn ? {} : { paint: { k: 'none' } }, parent);
    a.begin(); a.live((pr) => { addObj(shotOf(pr, a.shotId), o); }); a.rebase();
    G.current = { type: 'create', id: o.id, p0: p, kind: type, pm };
  };
  const updateCreate = (p: Pt, shift: boolean) => {
    const g = G.current, a = app();
    let { x: dx, y: dy } = { x: p.x - g.p0.x, y: p.y - g.p0.y };
    if (a.snap.grid) { dx = Math.round((g.p0.x + dx) / a.snap.size) * a.snap.size - g.p0.x; dy = Math.round((g.p0.y + dy) / a.snap.size) * a.snap.size - g.p0.y; }
    a.live((pr) => {
      const o = objOf(shotOf(pr, a.shotId), g.id)!, ld = apv(inv(g.pm), dx, dy), s0 = ap(inv(g.pm), g.p0.x, g.p0.y);
      if (g.kind === 'rect') { let w = Math.abs(ld[0]) , h = Math.abs(ld[1]); if (shift) w = h = Math.max(w, h); o.p.w = Math.max(1, w); o.p.h = Math.max(1, h); o.p.x = s0[0] + (ld[0] < 0 ? -w : w) / 2; o.p.y = s0[1] + (ld[1] < 0 ? -h : h) / 2; }
      else if (g.kind === 'ellipse') { let w = Math.abs(ld[0]), h = Math.abs(ld[1]); if (shift) w = h = Math.max(w, h); o.p.rx = Math.max(1, w / 2); o.p.ry = Math.max(1, h / 2); o.p.x = s0[0] + (ld[0] < 0 ? -w : w) / 2; o.p.y = s0[1] + (ld[1] < 0 ? -h : h) / 2; }
      else if (g.kind === 'line') { o.d.path = mkPath([[0, 0], [ld[0], ld[1]]]); }
      else { o.p.radius = Math.max(2, Math.hypot(ld[0], ld[1])); o.p.rotation = 0; }
    });
  };
  const endCreate = () => {
    const g = G.current, a = app(); const o = objOf(a.shot(), g.id);
    const tiny = o && ((o.type === 'rect' && o.p.w < 3 && o.p.h < 3) || (o.type === 'ellipse' && o.p.rx < 2) || ((o.type === 'polygon' || o.type === 'star') && o.p.radius < 3) || (o.type === 'path' && flatten(o.d.path).length < 2));
    if (tiny && o) { // toque simples: cria forma com tamanho por omissão
      a.live((pr) => { const x = objOf(shotOf(pr, a.shotId), g.id)!; if (x.type === 'rect') { x.p.w = 120; x.p.h = 80; } else if (x.type === 'ellipse') { x.p.rx = 60; x.p.ry = 45; } else if (x.type === 'path') x.d.path = mkPath([[0, 0], [140, 0]]); else x.p.radius = 60; });
    }
    if (o?.type === 'path') a.live((pr) => { const x = objOf(shotOf(pr, a.shotId), g.id)!; const { path, cx, cy } = recenterPath(x.d.path); x.d.path = path; const d = apv(localMat({ ...x.p, px: 0, py: 0 }), cx, cy); x.p.x += d[0]; x.p.y += d[1]; });
    a.end('Criar ' + (o?.name ?? 'forma')); a.select([g.id]); G.current = null;
    if (!a.settings.stickyTool) a.set({ tool: 'select' });
  };

  // ---------- eventos ----------
  // A pinch starts with a regular pointerdown. Until the first finger lifts,
  // the pen anchor is provisional; roll back just that anchor, not the path.
  const restorePen = () => {
    const before=penTouch.current;
    if(!before)return;
    const a=app();penTouch.current=null;
    if(!before.pen)a.cancel();
    G.current=before.pen;
    a.set({project:before.previous,dirty:before.dirty,penActive:!!before.pen});
    if(before.pen)a.rebase();
    lastTap.current.t=0;setFx({});
  };
  const down = (e: React.PointerEvent) => {
    if (!project || !shot || !ev) return;
    if (reviewing) { S.set({playing:false}); return; }
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    app().set({ menu: null });
    const a = app();
    if (ptrs.current.size === 2) { // gesto de dois dedos: zoom/rotação/pan
      restorePen();setFx({});
      hideLens(); lastTap.current.t = 0;
      if (G.current && G.current.type !== 'pinch') { if (G.current.type === 'pen') { /* mantém sessão */ } else { a.cancel(); G.current = null; } }
      const [p1, p2] = [...ptrs.current.values()];
      const c = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      G.current = { ...(G.current?.type === 'pen' ? { pen: G.current } : {}), type: 'pinch', d0: Math.hypot(p2.x - p1.x, p2.y - p1.y), a0: Math.atan2(p2.y - p1.y, p2.x - p1.x), v0: { ...a.view }, s0: toScene(c.x, c.y) };
      return;
    }
    if (ptrs.current.size > 2) return;
    const p = toScene(e.clientX, e.clientY);
    const tg = e.target as Element, h = (tg as any).dataset?.h as string | undefined;
    if (e.button === 1 || space.current || a.tool === 'hand') { G.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v0: { ...a.view } }; return; }
    if (a.viewMode === 'camera') { G.current = { type: 'pan', sx: e.clientX, sy: e.clientY, v0: { ...a.view } }; return; }
    if ((tg as any).dataset?.ruler) { const axis = (tg as any).dataset.ruler as 'h' | 'v'; const gid = 'g' + Date.now(); a.begin(); a.live((pr) => { shotOf(pr, a.shotId).guides.push({ id: gid, axis, pos: axis === 'h' ? p.y : p.x }); }); G.current = { type: 'guide', gid, axis }; return; }
    if ((tg as any).dataset?.guide) { a.begin(); G.current = { type: 'guide', gid: (tg as any).dataset.guide, axis: (tg as any).dataset.axis }; return; }
    if (settings.touchLens && e.pointerType === 'touch' && ['pen','brush','ink','node','line','rect','ellipse','star','polygon','eyedrop'].includes(a.tool)) {
      lensPointer.current = e.pointerId; follow(e);
    }
    // A short segment of hair or an eyelid is not a double tap on the last node.
    const touch = e.pointerType === 'touch';
    const repeatRadius = a.tool === 'pen' ? (touch ? 7 : 4) : 24;
    const dbl = performance.now() - lastTap.current.t < 330 && Math.hypot(e.clientX - lastTap.current.x, e.clientY - lastTap.current.y) < repeatRadius;
    lastTap.current = { t: performance.now(), x: e.clientX, y: e.clientY };
    const t0 = a.tool;
    if (a.parts && t0 === 'select' && !a.zen && a.bottom === 'compact' && a.mode !== 'rig' && !e.shiftKey) {

      e.preventDefault(); G.current={type:'parts',x:e.clientX,y:e.clientY};
      return;
    }
    // alças de overlay
    if (h) {
      const [kind, arg] = h.split(':');
      if (kind === 'sc' || kind === 'rot') return startTransform(kind, arg, p);
      if (kind === 'msc' || kind === 'mrot') return startMulti(kind, p);
      if (kind === 'bone-tip' || kind === 'bone-joint' || kind === 'ctrl-h') return startRig(kind, arg, p);
      if (kind === 'node' || kind === 'hin' || kind === 'hout') return startNode(kind, +arg, p, e.shiftKey);
      if (kind === 'cam') return startCam(arg, p);
      if (kind === 'bone-sel') { a.select([arg], e.shiftKey); return; }
    }
    switch (t0) {
      case 'select': case 'marquee': case 'lasso': {
        const id = pick(tg, a.mode === 'rig', ev);
        if (id) {
          if (dbl) { const r = ev.byId.get(id)!; if (r.o.type === 'group' || r.o.type === 'bone') { const deepId = pick(tg, true, ev); a.set({ focus: id, sel: deepId ? [deepId] : [id] }); return; } if (r.o.type === 'path' || ['rect', 'ellipse', 'polygon', 'star'].includes(r.o.type)) { a.set({ tool: 'node', sel: [id] }); return; } if (r.o.type === 'text') { a.set({ sel: [id], panel: 'props', panelOpen: true }); return; } }
          if (!a.sel.includes(id) || (e.shiftKey && a.sel.includes(id))) { if (e.shiftKey && a.sel.includes(id)) { a.set({ sel: a.sel.filter((x) => x !== id) }); return; } a.select([id], e.shiftKey); }
          return startMove(p, id);
        }
        if (dbl && a.focus) { a.set({ focus: null }); return; }
        if (!e.shiftKey) a.set({ sel: [], nodeSel: [] });
        G.current = { type: t0 === 'lasso' ? 'lasso' : 'marquee', p0: p, pts: [[p.x, p.y]], add: e.shiftKey }; setFx({ marq: { x0: p.x, y0: p.y, x1: p.x, y1: p.y } });
        return;
      }
      case 'rect': case 'ellipse': case 'polygon': case 'star': case 'line': startCreate(p); return;
      case 'pen':
        if(touch)penTouch.current={previous:a.project,dirty:a.dirty,pen:G.current?.type==='pen'?{...G.current}:null};
        return penDown(p,dbl,touch);
      case 'brush': case 'ink': G.current = { type: 'brush', pts: [[p.x, p.y]], pr: [e.pressure || 0.5] }; setFx({ stroke: [[p.x, p.y]] }); return;
      case 'node': {
        const id = pick(tg, true, ev);
        if (id && !a.sel.includes(id)) { a.select([id]); return; }
        if (a.sel.length === 1) { // duplo toque num segmento adiciona nó
          const r = ev.byId.get(a.sel[0]); const pd = r && pathOf(ev, r.o.id);
          if (r && pd && dbl) { const lp = ap(inv(r.m), p.x, p.y), c = closestOnPath(pd, lp[0], lp[1]); if (c.seg >= 0 && c.d * view.zoom * Math.abs(r.m[0]) < 14) { const nd = splitSeg(pd, c.seg, c.t); a.mutate('Adicionar nó', (pr) => setPath(shotOf(pr, a.shotId), r.o.id, nd, a.frame)); a.set({ nodeSel: [c.seg + 1] }); return; } }
        }
        if (!id) a.set({ nodeSel: [] });
        if (!id && a.sel.length) { G.current = { type: 'marquee', p0: p, pts: [], add: false, nodesOnly: true }; setFx({ marq: { x0: p.x, y0: p.y, x1: p.x, y1: p.y } }); }
        return;
      }
      case 'text': {
        const par = a.focus; const pm = par ? ev.byId.get(par)!.m : I, lp = ap(inv(pm), p.x, p.y);
        const o = newObj('text', 'Texto', { x: lp[0], y: lp[1], fill: a.toolOpts.fill, fontSize: 56 }, {}, par);
        a.mutate('Criar texto', (pr) => addObj(shotOf(pr, a.shotId), o)); a.set({ sel: [o.id], tool: 'select', panel: 'props', panelOpen: true }); a.toast('Edite o conteúdo na secção «Texto» das propriedades.'); return;
      }
      case 'eyedrop': {
        const id = pick(tg, true, ev); if (!id) return; const r = ev.byId.get(id)!;
        const c = typeof r.p.fill === 'string' ? r.p.fill : null; if (!c) { a.toast('Este objeto não tem cor de preenchimento.'); return; }
        a.set({ toolOpts: { ...a.toolOpts, fill: c } });
        if (a.sel.length) a.mutate('Conta-gotas', (pr) => { const sh = shotOf(pr, a.shotId); for (const s of a.sel) setProp(sh, s, 'fill', c, a.frame, autoKey()); });
        a.toast('Cor ' + c + ' recolhida' + (a.sel.length ? ' e aplicada à seleção.' : '.'), 'ok'); return;
      }
      case 'pivot': { if (!a.sel.length) { a.toast('Selecione um objeto primeiro.'); return; } a.mutate('Definir pivô', (pr) => setPivot(shotOf(pr, a.shotId), ev, a.sel[0], p.x, p.y)); return; }
      case 'ctrl': { const par = a.focus; const pm = par ? ev.byId.get(par)!.m : I, lp = ap(inv(pm), p.x, p.y); const o = newObj('ctrl', 'Controlador', { x: lp[0], y: lp[1] }, {}, par); a.mutate('Criar controlador', (pr) => addObj(shotOf(pr, a.shotId), o)); a.set({ sel: [o.id], showRig: true }); return; }
      case 'bone': {
        const sid = a.sel[0] && ['bone', 'group'].includes(ev.byId.get(a.sel[0])?.o.type ?? '') ? a.sel[0] : a.focus;
        const pm = sid ? ev.byId.get(sid)!.m : I;
        const o = newObj('bone', 'Osso', {}, { len: 10 }, sid);
        const lp = ap(inv(pm), p.x, p.y); o.p.x = lp[0]; o.p.y = lp[1];
        a.begin(); a.live((pr) => { const sh = shotOf(pr, a.shotId); addObj(sh, o); sh.objects.find((x) => x.id === o.id)!.name = 'Osso ' + sh.objects.filter((x) => x.type === 'bone').length; }); a.rebase();
        G.current = { type: 'bone', id: o.id, p0: p, pm }; a.set({ showRig: true }); return;
      }
      case 'camera': {
        G.current = { type: 'camdrag', p0: p, c0: { ...ev.cam } }; return;
      }
    }
  };

  const penDown = (p: Pt, dbl: boolean, touch: boolean) => {
    setFx({});const a = app(), { sh, ev: e } = cur(); let g = G.current;
    if (g?.pen) g = g.pen;
    if (!g || g.type !== 'pen') {
      const to = a.toolOpts, par = a.focus && objOf(sh, a.focus) ? a.focus : null, pm = par ? e.byId.get(par)!.m : I, lp = ap(inv(pm), p.x, p.y);
      const o = newObj('path', 'Caminho', { x: lp[0], y: lp[1], fill: to.fill, stroke: to.stroke, strokeWidth: Math.max(1, to.strokeWidth) }, { path: { n: [node(0, 0)], closed: false }, paint: { k: 'none' } }, par);
      a.begin(); a.live((pr) => addObj(shotOf(pr, a.shotId), o)); a.rebase();
      G.current = { type: 'pen', id: o.id, pm, o0: lp, nodes: 1, drag: true, down: p };
      a.set({ penActive: true }); return;
    }
    const first = ap(mul(g.pm, localMat({ x: g.o0[0], y: g.o0[1], px: 0, py: 0 })), 0, 0);
    const close=g.nodes>=3 && Math.hypot(p.x-first[0],p.y-first[1])<(touch?10:6)*k;
    if(close||(dbl&&g.nodes>=2)){
      if(touch)g.finish=close;
      else finishPen(close);
      return;
    }
    const m = mul(g.pm, localMat({ x: g.o0[0], y: g.o0[1], px: 0, py: 0 })), q = ap(inv(m), p.x, p.y);
    a.live((pr) => { objOf(shotOf(pr, a.shotId), g.id)!.d.path.n.push(node(q[0], q[1])); }); a.rebase();
    g.nodes++; g.drag = true; g.down = p; g.m = m;
  };

  const startMove = (p: Pt, hitId: string) => {
    const a = app(), { sh, ev: e } = cur(); const ids = topLevel(sh, a.sel.includes(hitId) ? a.sel : [hitId]).filter((id) => !objOf(sh, id)?.locked);
    const items = ids.map((id) => { const r = e.byId.get(id)!; return { id, x: r.p.x, y: r.p.y, pi: inv(parentM(e, r.o)) }; });
    const all = new Set(ids); const others: Box[] = [];
    for (const r of e.byId.values()) if (!all.has(r.o.id) && r.o.visible && r.o.parent === a.focus && r.o.type !== 'bone' && r.o.type !== 'ctrl') { const b = worldAABB(r); if (b) others.push(b); }
    G.current = { type: 'move', p0: p, items, box: selBoxOf(e, ids), others, moved: false };
    a.begin();
  };
  const startTransform = (kind: string, arg: string, p: Pt) => {
    const a = app(), { sh, ev: e } = cur(); const id = a.sel[0]; const r = e.byId.get(id); if (!r || objOf(sh, id)?.locked) return;
    if (a.sel.length > 1) return startMulti(kind === 'sc' ? 'msc' : 'mrot', p);
    const lb = localBox(r); if (!lb) return;
    a.begin();
    const P = mul(r.m, inv(r.lm));
    G.current = { type: kind === 'rot' ? 'rotate' : 'scale', id, r0: r, lb, arg, P, p0: p, sx: r.p.scaleX, sy: r.p.scaleY, x: r.p.x, y: r.p.y, rot: r.p.rotation, piv: ap(r.m, r.p.px || 0, r.p.py || 0), det: Math.sign(r.m[0] * r.m[3] - r.m[1] * r.m[2]) || 1 };
  };
  const startMulti = (kind: string, p: Pt) => {
    const a = app(), { sh, ev: e } = cur(); const ids = topLevel(sh, a.sel).filter((id) => !objOf(sh, id)?.locked);
    const box = selBoxOf(e, ids); if (!box) return; a.begin();
    G.current = { type: kind, ids, box, c: { x: (box.x0 + box.x1) / 2, y: (box.y0 + box.y1) / 2 }, p0: p, e0: e };
  };
  const startRig = (kind: string, id: string, p: Pt) => {
    const a = app(), { sh, ev: e } = cur(); const r = e.byId.get(id); if (!r) return;
    a.select([id]); a.begin();
    if (kind === 'bone-tip') { const o = ap(r.m, 0, 0); G.current = { type: 'bonerot', id, o, a0: Math.atan2(p.y - o[1], p.x - o[0]), rot0: r.p.rotation, pm: parentM(e, r.o) }; }
    else G.current = { type: 'move', p0: p, items: [{ id, x: r.p.x, y: r.p.y, pi: inv(parentM(e, r.o)) }], box: null, others: [], moved: false };
    void sh;
  };
  const startNode = (kind: string, idx: number, p: Pt, shift: boolean) => {
    const a = app(), { ev: e } = cur(); const id = a.sel[0], r = e.byId.get(id), pd = r && pathOf(e, id); if (!r || !pd) return;
    if (kind === 'node') a.set({ nodeSel: shift ? (a.nodeSel.includes(idx) ? a.nodeSel.filter((i) => i !== idx) : [...a.nodeSel, idx]) : a.nodeSel.includes(idx) ? a.nodeSel : [idx] });
    a.begin(); const sel = kind === 'node' ? (useApp.getState().nodeSel.includes(idx) ? useApp.getState().nodeSel : [idx]) : [];
    G.current = { type: 'node', kind, idx, id, pd0: JSON.parse(JSON.stringify(pd)), inv: inv(r.m), p0: p, sel };
  };
  const startCam = (arg: string, p: Pt) => { const { ev: e } = cur(); G.current = { type: 'camdrag', arg, p0: p, c0: { ...e.cam } }; app().begin(); };

  const move = (e: React.PointerEvent) => {
    if (!ptrs.current.has(e.pointerId)) {
      if(G.current?.type==='pen'&&!G.current.drag&&e.pointerType!=='touch')setFx({hover:toScene(e.clientX,e.clientY)});
      return;
    }
    ptrs.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (lensPointer.current === e.pointerId) follow(e);
    const g = G.current; const a = app();
    if (!g || !project) return;
    if (g.type === 'pinch') {
      if (ptrs.current.size < 2) return;
      const [p1, p2] = [...ptrs.current.values()], c = { x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 };
      const d = Math.hypot(p2.x - p1.x, p2.y - p1.y), an = Math.atan2(p2.y - p1.y, p2.x - p1.x);
      const zoom = clamp(g.v0.zoom * (d / g.d0), 0.03, 40), rot = a.settings.gestures ? g.v0.rot + deg(an - g.a0) : g.v0.rot;
      const r = wrap.current!.getBoundingClientRect(), dx = c.x - r.left - r.width / 2, dy = c.y - r.top - r.height / 2, ar = (-rot * Math.PI) / 180;
      a.set({ view: { zoom, rot, x: g.s0.x - (dx * Math.cos(ar) - dy * Math.sin(ar)) / zoom, y: g.s0.y - (dx * Math.sin(ar) + dy * Math.cos(ar)) / zoom } }); return;
    }
    if (ptrs.current.size > 1) return;
    const p = toScene(e.clientX, e.clientY);
    switch (g.type) {
      case 'pan': { const v0 = g.v0, ar = (-v0.rot * Math.PI) / 180, dx = (e.clientX - g.sx) / v0.zoom, dy = (e.clientY - g.sy) / v0.zoom; a.set({ view: { ...v0, x: v0.x - (dx * Math.cos(ar) - dy * Math.sin(ar)), y: v0.y - (dx * Math.sin(ar) + dy * Math.cos(ar)) } }); break; }
      case 'guide': { a.live((pr) => { const gd = shotOf(pr, a.shotId).guides.find((x) => x.id === g.gid); if (gd) gd.pos = g.axis === 'h' ? p.y : p.x; }); break; }
      case 'move': {
        let d = { x: p.x - g.p0.x, y: p.y - g.p0.y }; if (!g.moved && Math.hypot(d.x, d.y) * view.zoom < 3) break; g.moved = true;
        if (e.shiftKey) { if (Math.abs(d.x) > Math.abs(d.y)) d.y = 0; else d.x = 0; }
        const sn = snapDelta(d, g.box, g.others); d = sn.d; setFx((f: any) => ({ ...f, lines: sn.lines }));
        a.live((pr) => { const sh = shotOf(pr, a.shotId); for (const it of g.items) { const ld = apv(it.pi, d.x, d.y); setProp(sh, it.id, 'x', it.x + ld[0], a.frame, autoKey()); setProp(sh, it.id, 'y', it.y + ld[1], a.frame, autoKey()); } }); break;
      }
      case 'rotate': {
        const an = Math.atan2(p.y - g.piv[1], p.x - g.piv[0]), an0 = Math.atan2(g.p0.y - g.piv[1], g.p0.x - g.piv[0]); let r = g.rot + deg(an - an0) * g.det;
        if (a.snap.grid || e.shiftKey) r = Math.round(r / 15) * 15;
        a.live((pr) => setProp(shotOf(pr, a.shotId), g.id, 'rotation', r, a.frame, autoKey())); break;
      }
      case 'scale': {
        const { lb, arg } = g, q = ap(inv(g.r0.m), p.x, p.y);
        const ax = arg.includes('w') ? lb.x1 : arg.includes('e') ? lb.x0 : (lb.x0 + lb.x1) / 2, ay = arg.includes('n') ? lb.y1 : arg.includes('s') ? lb.y0 : (lb.y0 + lb.y1) / 2;
        const cx = arg.includes('w') ? lb.x0 : arg.includes('e') ? lb.x1 : ax, cy = arg.includes('n') ? lb.y0 : arg.includes('s') ? lb.y1 : ay;
        let kx = cx !== ax ? (q[0] - ax) / (cx - ax) : 1, ky = cy !== ay ? (q[1] - ay) / (cy - ay) : 1;
        if (arg.length === 2 || e.shiftKey) { const u = (kx + ky) / 2; kx = ky = u; }
        if (Math.abs(kx) < 0.01) kx = 0.01 * Math.sign(kx || 1); if (Math.abs(ky) < 0.01) ky = 0.01 * Math.sign(ky || 1);
        const o = g.r0.p, nsx = g.sx * kx, nsy = g.sy * ky;
        const Lp = localMat({ ...o, x: 0, y: 0, px: 0, py: 0, scaleX: nsx, scaleY: nsy }), A = ap(inv(g.P), ...(ap(g.r0.m, ax, ay) as [number, number])), off = apv(Lp, ax - (o.px || 0), ay - (o.py || 0));
        a.live((pr) => { const sh = shotOf(pr, a.shotId); setProp(sh, g.id, 'scaleX', nsx, a.frame, autoKey()); setProp(sh, g.id, 'scaleY', nsy, a.frame, autoKey()); setProp(sh, g.id, 'x', A[0] - off[0], a.frame, autoKey()); setProp(sh, g.id, 'y', A[1] - off[1], a.frame, autoKey()); }); break;
      }
      case 'msc': case 'mrot': {
        const c = g.c; let D: any;
        if (g.type === 'msc') { const k2 = Math.max(0.02, Math.hypot(p.x - c.x, p.y - c.y) / (Math.hypot(g.p0.x - c.x, g.p0.y - c.y) || 1)); D = [k2, 0, 0, k2, c.x * (1 - k2), c.y * (1 - k2)]; }
        else { let da = Math.atan2(p.y - c.y, p.x - c.x) - Math.atan2(g.p0.y - c.y, g.p0.x - c.x); if (e.shiftKey) da = Math.round(da / (Math.PI / 12)) * (Math.PI / 12); const cs = Math.cos(da), sn = Math.sin(da); D = [cs, sn, -sn, cs, c.x - cs * c.x + sn * c.y, c.y - sn * c.x - cs * c.y]; }
        a.live((pr) => { const sh = shotOf(pr, a.shotId); for (const id of g.ids) applyWorld(sh, g.e0, id, D, a.frame, autoKey()); }); break;
      }
      case 'bonerot': {
        const an = Math.atan2(p.y - g.o[1], p.x - g.o[0]), det = Math.sign(g.pm[0] * g.pm[3] - g.pm[1] * g.pm[2]) || 1; let r = g.rot0 + deg(an - g.a0) * det;
        if (e.shiftKey) r = Math.round(r / 5) * 5;
        a.live((pr) => setProp(shotOf(pr, a.shotId), g.id, 'rotation', r, a.frame, autoKey())); break;
      }
      case 'bone': {
        const dx = p.x - g.p0.x, dy = p.y - g.p0.y, len = Math.hypot(dx, dy) / Math.sqrt(Math.abs(g.pm[0] * g.pm[3] - g.pm[1] * g.pm[2]) || 1); const v = apv(inv(g.pm), dx, dy);
        a.live((pr) => { const o = objOf(shotOf(pr, a.shotId), g.id)!; o.d.len = Math.max(4, len); o.p.rotation = deg(Math.atan2(v[1], v[0])) - 90; }); break;
      }
      case 'camdrag': {
        const c0 = g.c0; const aa = autoKey();
        if (!g.arg) { const dx = p.x - g.p0.x, dy = p.y - g.p0.y; if (!g.begun) { a.begin(); g.begun = true; } a.live((pr) => { const sh = shotOf(pr, a.shotId); setProp(sh, 'camera', 'x', c0.x - dx, a.frame, aa); setProp(sh, 'camera', 'y', c0.y - dy, a.frame, aa); }); }
        else if (g.arg === 'rot') { const an = Math.atan2(p.y - c0.y, p.x - c0.x), an0 = Math.atan2(g.p0.y - c0.y, g.p0.x - c0.x); a.live((pr) => setProp(shotOf(pr, a.shotId), 'camera', 'rotation', c0.rotation - deg(an - an0), a.frame, aa)); }
        else { const z = clamp(c0.zoom * (Math.hypot(g.p0.x - c0.x, g.p0.y - c0.y) / (Math.hypot(p.x - c0.x, p.y - c0.y) || 1)), 0.1, 20); a.live((pr) => setProp(shotOf(pr, a.shotId), 'camera', 'zoom', z, a.frame, aa)); }
        break;
      }
      case 'node': {
        const lp0 = ap(g.inv, g.p0.x, g.p0.y), lp = ap(g.inv, p.x, p.y), dx = lp[0] - lp0[0], dy = lp[1] - lp0[1]; let pd: PathData = JSON.parse(JSON.stringify(g.pd0));
        if (g.kind === 'node') pd.n.forEach((q, i) => { if (g.sel.includes(i)) { q.x += dx; q.y += dy; } });
        else { const q = g.pd0.n[g.idx]; pd = moveHandle(pd, g.idx, g.kind === 'hin' ? 'i' : 'o', (g.kind === 'hin' ? q.ix : q.ox) + dx, (g.kind === 'hin' ? q.iy : q.oy) + dy); if (e.altKey) pd.n[g.idx].t = 'c'; }
        a.live((pr) => setPath(shotOf(pr, a.shotId), g.id, pd, a.frame)); break;
      }
      case 'create': updateCreate(p, e.shiftKey); break;
      case 'marquee': setFx((f: any) => ({ ...f, marq: { x0: g.p0.x, y0: g.p0.y, x1: p.x, y1: p.y } })); break;
      case 'lasso': g.pts.push([p.x, p.y]); setFx((f: any) => ({ ...f, lasso: [...g.pts] })); break;
      case 'brush': g.pts.push([p.x, p.y]); g.pr.push(e.pressure || 0.5); setFx((f: any) => ({ ...f, stroke: [...g.pts] })); break;
      case 'pen': {
        if (!g.drag) break; const pp = g.m ?? mul(g.pm, localMat({ x: g.o0[0], y: g.o0[1], px: 0, py: 0 })); g.m = pp;
        const dl = apv(inv(pp), p.x - g.down.x, p.y - g.down.y); if (Math.hypot(p.x - g.down.x, p.y - g.down.y) * view.zoom < 4) break;
        lastTap.current.t = 0;
        a.live((pr) => { const n = objOf(shotOf(pr, a.shotId), g.id)!.d.path.n; const q = n[n.length - 1]; q.ox = dl[0]; q.oy = dl[1]; q.ix = -dl[0]; q.iy = -dl[1]; q.t = 'y'; }); break;
      }
    }
  };

  const up = (e: React.PointerEvent) => {
    if (lensPointer.current === e.pointerId) hideLens();
    if (!ptrs.current.has(e.pointerId)) return;
    ptrs.current.delete(e.pointerId);
    if(penTouch.current && e.type!=='pointerup'){restorePen();return;}
    penTouch.current=null;
    const g = G.current; const a = app();
    if (!g) return;
    if (g.type === 'parts') {
      G.current=null;
      if(e.type==='pointercancel' || Math.hypot(g.x-e.clientX,g.y-e.clientY)>12) return;
      const hits=new Set<string>();
      for(const radius of [0,6,13]) for(let i=0;i<(radius?8:1);i++) {
        const angle=i*Math.PI/4;
        for(const el of document.elementsFromPoint(g.x+radius*Math.cos(angle),g.y+radius*Math.sin(angle))) {
          if(!sceneG.current?.contains(el)) continue;
          const id=el.closest('[data-id]')?.getAttribute('data-id');
          if(id) hits.add(id);
        }
      }
      if(!hits.size) { a.set({sel:[],nodeSel:[],precision:false}); return; }
      for(const id of hits) {const parent=ev?.byId.get(id)?.o.parent;if(parent) hits.add(parent);}
      a.set({candidates:[...hits]}); return;
    }
    if (g.type === 'pinch') {
      if (ptrs.current.size < 2) {
        G.current=g.pen??null;
        if(g.pen)setFx({}); // Repaint the handles as soon as the pinch ends.
      }
      return;
    }
    const p = toScene(e.clientX, e.clientY);
    switch (g.type) {
      case 'pan': G.current = null; break;
      case 'guide': { const gd = shotOf(a.project!, a.shotId).guides.find((x) => x.id === g.gid); const off = gd && (g.axis === 'h' ? p.y < -2000 || p.y > H + 2000 : false); a.live((pr) => { const sh = shotOf(pr, a.shotId); const gg = sh.guides.find((x) => x.id === g.gid); const rw = wrap.current!.getBoundingClientRect(); if (gg && (off || (g.axis === 'h' && e.clientY < rw.top + 20) || (g.axis === 'v' && e.clientX < rw.left + 20))) sh.guides = sh.guides.filter((x) => x.id !== g.gid); }); a.end('Guia'); G.current = null; break; }
      case 'move': case 'rotate': case 'scale': case 'msc': case 'mrot': case 'bonerot': case 'node': a.end(g.type === 'move' ? 'Mover' : g.type === 'rotate' || g.type === 'mrot' || g.type === 'bonerot' ? 'Rodar' : g.type === 'node' ? 'Editar nós' : 'Escalar'); G.current = null; setFx((f: any) => ({ ...f, lines: [] })); break;
      case 'camdrag': if (g.begun || g.arg) a.end('Câmara'); G.current = null; break;
      case 'create': endCreate(); break;
      case 'bone': { const o = objOf(a.shot(), g.id); if (o && o.d.len < 8) a.cancel(); else { a.end('Criar osso'); a.select([g.id]); } G.current = null; break; }
      case 'marquee': case 'lasso': {
        const { ev: e2 } = cur(); setFx((f: any) => ({ ...f, marq: null, lasso: null }));
        const m = fx.marq; let hit: string[] = [];
        if (g.type === 'marquee' && m) {
          const bx = { x0: Math.min(m.x0, p.x), y0: Math.min(m.y0, p.y), x1: Math.max(m.x0, p.x), y1: Math.max(m.y0, p.y) };
          if (g.nodesOnly) { const r = e2.byId.get(a.sel[0]), pd = r && pathOf(e2, a.sel[0]); if (r && pd) a.set({ nodeSel: pd.n.map((q, i) => [i, ap(r.m, q.x, q.y)] as [number, number[]]).filter(([, w]) => w[0] >= bx.x0 && w[0] <= bx.x1 && w[1] >= bx.y0 && w[1] <= bx.y1).map(([i]) => i) }); G.current = null; break; }
          if (Math.abs(bx.x1 - bx.x0) * view.zoom > 4 || Math.abs(bx.y1 - bx.y0) * view.zoom > 4)
            for (const r of e2.byId.values()) { if (!r.o.visible || r.o.locked || r.o.type === 'ctrl' || !inFocus(r)) continue; const b = worldAABB(r); if (b && b.x1 >= bx.x0 && b.x0 <= bx.x1 && b.y1 >= bx.y0 && b.y0 <= bx.y1) hit.push(r.o.id); }
        } else if (g.type === 'lasso' && g.pts.length > 3) { for (const r of e2.byId.values()) { if (!r.o.visible || r.o.locked || r.o.type === 'ctrl' || !inFocus(r)) continue; const b = worldAABB(r); if (b && pointInPoly([(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2], g.pts)) hit.push(r.o.id); } }
        if (hit.length) a.select(hit, g.add); G.current = null; break;
      }
      case 'brush': {
        const pts = g.pts as [number, number][]; setFx((f: any) => ({ ...f, stroke: null })); G.current = null;
        if (pts.length < 2) break;
        const { sh, ev: e2 } = cur(); const par = a.focus && objOf(sh, a.focus) ? a.focus : null, pm = par ? e2.byId.get(par)!.m : I, ip = inv(pm);
        const lp = pts.map(([x, y]) => ap(ip, x, y)); const pd = fitPoints(rdp(lp as [number, number][], 1.2 * k), false, 1.5 * k);
        const ink = a.tool === 'ink', avg = g.pr.reduce((s: number, v: number) => s + v, 0) / g.pr.length, w = a.toolOpts.brush * (ink ? (e.pointerType === 'pen' ? 0.5 + avg * 1.2 : 1.3) : 1);
        const o = newObj('path', ink ? 'Tinta' : 'Pincel', { fill: 'none', stroke: a.toolOpts.stroke, strokeWidth: w }, { path: pd, paint: { k: 'none' } }, par);
        if (ink) o.d.stroke = { ...o.d.stroke, vs: 0.12, ve: 1 };
        const { path, cx, cy } = recenterPath(pd); o.d.path = path; o.p.x = cx; o.p.y = cy;
        a.mutate('Pincel', (pr) => addObj(shotOf(pr, a.shotId), o)); a.select([o.id]); break;
      }
      case 'pen':
        if(g.finish!==undefined)finishPen(g.finish);
        else {g.drag=false;a.rebase();}
        break;
    }
  };
  // roda do rato: zoom
  useEffect(() => {
    const el = wrap.current!;
    const f = (e: WheelEvent) => { e.preventDefault(); const a = app(), s0 = toScene(e.clientX, e.clientY); const z = clamp(a.view.zoom * Math.exp(-e.deltaY * 0.0015), 0.03, 40); const r = el.getBoundingClientRect(), dx = e.clientX - r.left - r.width / 2, dy = e.clientY - r.top - r.height / 2, ar = (-a.view.rot * Math.PI) / 180; a.set({ view: { ...a.view, zoom: z, x: s0.x - (dx * Math.cos(ar) - dy * Math.sin(ar)) / z, y: s0.y - (dx * Math.sin(ar) + dy * Math.cos(ar)) / z } }); };
    el.addEventListener('wheel', f, { passive: false });
    const kd = (e: KeyboardEvent) => { if (e.code === 'Space' && !(e.target as HTMLElement)?.matches?.('input,textarea,select,button')) { space.current = true; } };
    const ku = (e: KeyboardEvent) => { if (e.code === 'Space') space.current = false; };
    addEventListener('keydown', kd); addEventListener('keyup', ku);
    return () => { el.removeEventListener('wheel', f); removeEventListener('keydown', kd); removeEventListener('keyup', ku); };
  }, [toScene]);

  if (!project || !shot || !ev) return null;
  // ---------- overlays ----------
  const selR = sel.map((id) => ev.byId.get(id)).filter(Boolean) as R[];
  const hs = HS * k;
  const overlay: React.ReactNode[] = [];
  const poly = (pts: number[][]) => pts.map((q) => q.join(',')).join(' ');
  if (viewMode === 'edit' && tool !== 'node' && selR.length) {
    if (selR.length === 1 && localBox(selR[0]) && selR[0].o.type !== 'ctrl') {
      const r = selR[0], lb = localBox(r)!, cs = corners(lb).map(([x, y]) => ap(r.m, x, y)), mid = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const edges = [mid(cs[0], cs[1]), mid(cs[1], cs[2]), mid(cs[2], cs[3]), mid(cs[3], cs[0])], names = ['nw', 'ne', 'se', 'sw'], enames = ['n', 'e', 's', 'w'];
      const top = edges[0], up = [top[0] - (cs[3][0] - cs[0][0]) * 0, top[1]], nrm = [cs[0][1] - cs[3][1], cs[3][0] - cs[0][0]], nl = Math.hypot(nrm[0], nrm[1]) || 1, rp = [up[0] + (nrm[0] / nl) * 30 * k, up[1] + (nrm[1] / nl) * 30 * k];
      void nrm;
      overlay.push(<polygon key="sb" points={poly(cs)} fill="none" stroke="var(--accent)" strokeWidth={1.5 * k} pointerEvents="none" />);
      const locked = r.o.locked || (S.parts && tool==='select' && mode!=='rig' && !S.zen && S.bottom==='compact');
      if (!locked) {
        cs.forEach((c, i) => overlay.push(<rect key={'c' + i} data-h={`sc:${names[i]}`} x={c[0] - hs / 2} y={c[1] - hs / 2} width={hs} height={hs} fill="#fff" stroke="var(--accent)" strokeWidth={1.5 * k} style={{ cursor: 'nwse-resize' }} />));
        edges.forEach((c, i) => overlay.push(<rect key={'e' + i} data-h={`sc:${enames[i]}`} x={c[0] - hs / 3} y={c[1] - hs / 3} width={hs / 1.5} height={hs / 1.5} fill="var(--accent)" stroke="#fff" strokeWidth={k} />));
        overlay.push(<line key="rl" x1={top[0]} y1={top[1]} x2={rp[0]} y2={rp[1]} stroke="var(--accent)" strokeWidth={k} pointerEvents="none" />, <circle key="rh" data-h="rot:0" cx={rp[0]} cy={rp[1]} r={hs * 0.65} fill="#fff" stroke="var(--accent)" strokeWidth={1.5 * k} />);
      }
      const pv = ap(r.m, r.p.px || 0, r.p.py || 0); overlay.push(<g key="pv" pointerEvents="none" stroke="#e0342b" strokeWidth={1.5 * k}><circle cx={pv[0]} cy={pv[1]} r={4 * k} fill="none" /><path d={`M${pv[0] - 7 * k} ${pv[1]}H${pv[0] + 7 * k}M${pv[0]} ${pv[1] - 7 * k}V${pv[1] + 7 * k}`} /></g>);
    } else if (selR.length > 1) {
      const ids = topLevel(shot, sel), box = selBoxOf(ev, ids);
      if (box) { const c = { x: box.x1, y: box.y1 }; overlay.push(<rect key="mb" x={box.x0} y={box.y0} width={box.x1 - box.x0} height={box.y1 - box.y0} fill="none" stroke="var(--accent)" strokeDasharray={`${5 * k} ${3 * k}`} strokeWidth={1.5 * k} pointerEvents="none" />, <rect key="ms" data-h="msc:0" x={c.x - hs / 2} y={c.y - hs / 2} width={hs} height={hs} fill="#fff" stroke="var(--accent)" strokeWidth={1.5 * k} />, <circle key="mr" data-h="mrot:0" cx={(box.x0 + box.x1) / 2} cy={box.y0 - 30 * k} r={hs * 0.65} fill="#fff" stroke="var(--accent)" strokeWidth={1.5 * k} />);
        for (const r of selR) { const cs = worldAABB(r); if (cs) overlay.push(<rect key={'s' + r.o.id} x={cs.x0} y={cs.y0} width={cs.x1 - cs.x0} height={cs.y1 - cs.y0} fill="none" stroke="var(--accent)" strokeOpacity={0.5} strokeWidth={k} pointerEvents="none" />); } }
    }
  }
  // rig: ossos e controladores — desenhados POR BAIXO das alças de seleção e sem roubar toques:
  // só o osso selecionado, o pai e os filhos ficam completos/clicáveis; o resto vira um traço fino que não intercepta toques.
  if (viewMode === 'edit' && showRig && !playing) {
    const rigMode = mode === 'rig', selSet = new Set(sel), related = new Set<string>(), rigOv: React.ReactNode[] = [];
    for (const id of sel) { const r0 = ev.byId.get(id); if (!r0) continue; related.add(id); if (r0.o.parent) related.add(r0.o.parent); for (const kid of r0.kids) related.add(kid.o.id); }
    for (const r of ev.byId.values()) {
      if (!r.o.visible) continue;
      if (r.o.type === 'bone') {
        const len = r.o.d.len ?? 50, w = Math.min(10, len * 0.18), pts = [[0, 0], [-w, len * 0.18], [0, len], [w, len * 0.18]].map(([x, y]) => ap(r.m, x, y)), on = selSet.has(r.o.id), rel = related.has(r.o.id), full = rigMode || rel, tip = ap(r.m, 0, len), o0 = ap(r.m, 0, 0);
        if (!full) { rigOv.push(<line key={'b' + r.o.id} x1={o0[0]} y1={o0[1]} x2={tip[0]} y2={tip[1]} stroke="#0e9f8e" strokeWidth={1.4 * k} strokeOpacity={0.45} strokeLinecap="round" pointerEvents="none" />); continue; }
        rigOv.push(<g key={'b' + r.o.id}><polygon data-h={`bone-sel:${r.o.id}`} points={poly(pts)} fill={on ? 'rgba(14,159,142,.55)' : 'rgba(14,159,142,.16)'} stroke="#0e9f8e" strokeWidth={1.2 * k} />
          {(on || (rel && rigMode)) && <><circle data-h={`bone-joint:${r.o.id}`} cx={o0[0]} cy={o0[1]} r={5 * k * (on ? 1.3 : 1)} fill="#fff" stroke="#0e9f8e" strokeWidth={1.5 * k} /><circle data-h={`bone-tip:${r.o.id}`} cx={tip[0]} cy={tip[1]} r={(on ? 8 : 5) * k} fill={on ? '#0e9f8e' : '#fff'} stroke="#0e9f8e" strokeWidth={1.5 * k} /></>}</g>);
      } else if (r.o.type === 'ctrl') {
        const c = ap(r.m, 0, 0), on = selSet.has(r.o.id), live = rigMode || on || mode === 'anim', s = (live ? 9 : 6) * k;
        rigOv.push(<g key={'c' + r.o.id} data-h={live ? `ctrl-h:${r.o.id}` : undefined} pointerEvents={live ? undefined : 'none'} opacity={live ? 1 : 0.55} stroke="#d6336c" strokeWidth={1.8 * k} fill={on ? 'rgba(214,51,108,.35)' : 'rgba(255,255,255,.6)'}><circle cx={c[0]} cy={c[1]} r={s} />{live && <path d={`M${c[0] - s * 1.5} ${c[1]}H${c[0] + s * 1.5}M${c[0]} ${c[1] - s * 1.5}V${c[1] + s * 1.5}`} />}</g>);
      }
    }
    overlay.unshift(...rigOv);
  }
  // nós
  if (viewMode === 'edit' && tool === 'node' && sel.length === 1) {
    const r = ev.byId.get(sel[0]); const pd = r && pathOf(ev, sel[0]);
    if (r && pd) {
      overlay.push(<path key="np" d={pdToD(pd, r.m)} fill="none" stroke="var(--accent)" strokeWidth={1.2 * k} pointerEvents="none" />);
      pd.n.forEach((q, i) => {
        const P = ap(r.m, q.x, q.y), on = nodeSel.includes(i);
        if (on || nodeSel.length === 0) for (const [w, hx, hy] of [['hin', q.ix, q.iy], ['hout', q.ox, q.oy]] as [string, number, number][]) if (hx || hy) { const Hp = ap(r.m, q.x + hx, q.y + hy); overlay.push(<g key={w + i}><line x1={P[0]} y1={P[1]} x2={Hp[0]} y2={Hp[1]} stroke="var(--accent)" strokeWidth={k} pointerEvents="none" /><circle data-h={`${w}:${i}`} cx={Hp[0]} cy={Hp[1]} r={5.5 * k} fill="#fff" stroke="var(--accent)" strokeWidth={1.5 * k} /></g>); }
        const sz = 6 * k * (q.t === 'c' ? 1 : 1.15);
        overlay.push(q.t === 'c' ? <rect key={'n' + i} data-h={`node:${i}`} x={P[0] - sz} y={P[1] - sz} width={sz * 2} height={sz * 2} fill={on ? 'var(--accent)' : '#fff'} stroke="var(--accent)" strokeWidth={1.5 * k} /> : <circle key={'n' + i} data-h={`node:${i}`} cx={P[0]} cy={P[1]} r={sz} fill={on ? 'var(--accent)' : '#fff'} stroke="var(--accent)" strokeWidth={1.5 * k} />);
      });
    }
  }
  // câmara
  const cam = ev.cam, cw = W / cam.zoom, ch = H / cam.zoom, ccs = [[-cw / 2, -ch / 2], [cw / 2, -ch / 2], [cw / 2, ch / 2], [-cw / 2, ch / 2]].map(([x, y]) => ap([Math.cos((cam.rotation * Math.PI) / 180), Math.sin((cam.rotation * Math.PI) / 180), -Math.sin((cam.rotation * Math.PI) / 180), Math.cos((cam.rotation * Math.PI) / 180), cam.x, cam.y], x, y));
  const camTool = tool === 'camera';
  const camUp = ap([Math.cos((cam.rotation * Math.PI) / 180), Math.sin((cam.rotation * Math.PI) / 180), -Math.sin((cam.rotation * Math.PI) / 180), Math.cos((cam.rotation * Math.PI) / 180), cam.x, cam.y], 0, -ch / 2 - 34 * k);
  const guides = shot.guides;
  // limites da área visível (em unidades do palco), com margem: evita coordenadas gigantes, que causam artefatos de rasterização
  const vr = Math.hypot(size.w, size.h) / view.zoom + 40 * k, vx0 = Math.round(view.x - vr), vx1 = Math.round(view.x + vr), vy0 = Math.round(view.y - vr), vy1 = Math.round(view.y + vr);
  const gridId = 'gridp';
  // réguas
  const rul = snap.rulers && view.rot === 0 && viewMode === 'edit';
  const ticks = (axis: 'x' | 'y') => {
    const len = axis === 'x' ? size.w : size.h, c = axis === 'x' ? view.x : view.y, step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => s * view.zoom >= 38) ?? 2000, out: React.ReactNode[] = [];
    const a0 = c - len / 2 / view.zoom, a1 = c + len / 2 / view.zoom;
    for (let v = Math.ceil(a0 / step) * step; v <= a1; v += step) { const s = (v - c) * view.zoom + len / 2; out.push(axis === 'x' ? <g key={v}><line x1={s} y1={10} x2={s} y2={20} stroke="var(--mute)" /><text x={s + 3} y={11} fontSize="9" fill="var(--mute)">{v}</text></g> : <g key={v}><line x1={10} y1={s} x2={20} y2={s} stroke="var(--mute)" /><text x={2} y={s - 3} fontSize="9" fill="var(--mute)" transform={`rotate(-90 2 ${s - 3})`}>{v}</text></g>); }
    return out;
  };
  return (
    <div ref={wrap} className="stageCanvas relative flex-1 overflow-hidden" style={{ touchAction: 'none', background: 'var(--canvas)', cursor: tool === 'hand' ? 'grab' : tool === 'select' ? 'default' : 'crosshair', minHeight: 120 }}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onContextMenu={(e) => e.preventDefault()}
      onLostPointerCapture={up}>
      <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, display: 'block', overflow: 'hidden' }} role="img" aria-label={t('Área de desenho')}>
        <defs><pattern id={gridId} width={snap.size} height={snap.size} patternUnits="userSpaceOnUse"><path d={`M${snap.size} 0H0V${snap.size}`} fill="none" stroke="rgba(80,90,110,.35)" strokeWidth={k} /></pattern></defs>
        <g id={stageId} transform={vt}>
          {/* sombra simples, sem filtro CSS: filtros em áreas grandes falham na GPU de celulares ao ampliar */}
          <rect x={2 * k} y={3 * k} width={W} height={H} fill="rgba(0,0,0,.22)" pointerEvents="none" />
          <rect x={0} y={0} width={W} height={H} fill={viewMode === 'camera' ? '#000' : shot.bg} />
          <g ref={onionG} pointerEvents="none" />
          <g ref={sceneG} />
          {S.penActive&&G.current?.type==='pen'&&(()=>{
            const r=ev.byId.get(G.current.id);if(!r)return null;
            const pd:PathData=r.o.d.path,ns=pd.n;if(!ns.length)return null;
            const last=ns[ns.length-1],pt=(x:number,y:number)=>ap(r.m,x,y);
            const [x,y]=pt(last.x,last.y),[ox,oy]=pt(last.x+last.ox,last.y+last.oy);
            return <g pointerEvents="none" data-preview="pen">
              {[4,2].map(w=><path key={w} transform={mstr(r.m)} d={pathD(pd)} stroke={w===4?'white':'#5939ee'} strokeWidth={w} vectorEffect="non-scaling-stroke" fill="none"/>)}
              {fx.hover&&<path d={`M${x} ${y} C${ox} ${oy} ${fx.hover.x} ${fx.hover.y} ${fx.hover.x} ${fx.hover.y}`} stroke="#5941fa" strokeWidth={2*k} strokeDasharray={`${6*k} ${3*k}`} fill="none"/>}
              <line x1={x} y1={y} x2={ox} y2={oy} stroke="#6241de" strokeWidth={2*k}/>
              <circle cx={ox} cy={oy} r={4*k} fill="#6241de" stroke="white" strokeWidth={k}/>
              {ns.map((n,i)=>{const [cx,cy]=pt(n.x,n.y);return <circle key={i} cx={cx} cy={cy} r={(i?4:8)*k} stroke="#4823cd" fill={i?'white':'#ffce49'} strokeWidth={2*k}/>})}
            </g>
          })()}
          {viewMode === 'edit' && <path d={`M${vx0} ${vy0}H${vx1}V${vy1}H${vx0}Z M0 0V${H}H${W}V0Z`} fillRule="evenodd" fill="rgba(60,66,80,.28)" pointerEvents="none" />}
          {viewMode === 'edit' && snap.show && <rect x={0} y={0} width={W} height={H} fill={`url(#${gridId})`} pointerEvents="none" />}
          {viewMode === 'edit' && guides.map((g) => <g key={g.id}><line x1={g.axis === 'v' ? g.pos : vx0} x2={g.axis === 'v' ? g.pos : vx1} y1={g.axis === 'h' ? g.pos : vy0} y2={g.axis === 'h' ? g.pos : vy1} stroke="#18b6d6" strokeWidth={k} pointerEvents="none" /><line data-guide={g.id} data-axis={g.axis} x1={g.axis === 'v' ? g.pos : vx0} x2={g.axis === 'v' ? g.pos : vx1} y1={g.axis === 'h' ? g.pos : vy0} y2={g.axis === 'h' ? g.pos : vy1} stroke="transparent" strokeWidth={14 * k} style={{ cursor: g.axis === 'v' ? 'ew-resize' : 'ns-resize' }} /></g>)}
          {viewMode === 'edit' && (
            <g>
              <polygon points={poly(ccs)} fill="none" stroke="var(--c-cam)" strokeWidth={(camTool ? 2.5 : 1.3) * k} strokeDasharray={camTool ? undefined : `${6 * k} ${4 * k}`} pointerEvents="none" />
              {camTool && <><polygon data-h="cam:" points={poly(ccs)} fill="rgba(214,51,108,.06)" stroke="transparent" style={{ cursor: 'move' }} />
                {ccs.map((c, i) => <rect key={i} data-h="cam:zoom" x={c[0] - hs / 2} y={c[1] - hs / 2} width={hs} height={hs} fill="#fff" stroke="var(--c-cam)" strokeWidth={1.5 * k} />)}
                <circle data-h="cam:rot" cx={camUp[0]} cy={camUp[1]} r={hs * 0.65} fill="#fff" stroke="var(--c-cam)" strokeWidth={1.5 * k} /></>}
            </g>
          )}
          {overlay}
          {fx.lines?.map((l: any, i: number) => <line key={i} x1={l.x ?? vx0} x2={l.x ?? vx1} y1={l.y ?? vy0} y2={l.y ?? vy1} stroke="#e0342b" strokeWidth={k} strokeDasharray={`${4 * k} ${3 * k}`} pointerEvents="none" />)}
          {fx.marq && <rect x={Math.min(fx.marq.x0, fx.marq.x1)} y={Math.min(fx.marq.y0, fx.marq.y1)} width={Math.abs(fx.marq.x1 - fx.marq.x0)} height={Math.abs(fx.marq.y1 - fx.marq.y0)} fill="rgba(47,111,237,.12)" stroke="var(--accent)" strokeWidth={k} strokeDasharray={`${4 * k} ${3 * k}`} pointerEvents="none" />}
          {fx.lasso && <polyline points={poly(fx.lasso)} fill="rgba(47,111,237,.1)" stroke="var(--accent)" strokeWidth={k} pointerEvents="none" />}
          {fx.stroke && <polyline points={poly(fx.stroke)} fill="none" stroke={useApp.getState().toolOpts.stroke} strokeWidth={useApp.getState().toolOpts.brush} strokeLinecap="round" strokeLinejoin="round" pointerEvents="none" opacity={0.8} />}
        </g>
        {lens && settings.touchLens && viewMode === 'edit' && <TouchLens at={lens} size={size} target={stageId}/>}
      </svg>
      {rul && <svg width="100%" height="100%" style={{ position: 'absolute', inset: 0, overflow: 'hidden' }} pointerEvents="none"><rect width={size.w} height={20} fill="var(--panel)" opacity=".92" /><rect width={20} height={size.h} fill="var(--panel)" opacity=".92" />{ticks('x')}{ticks('y')}<rect data-ruler="h" width={size.w} height={20} fill="transparent" pointerEvents="all" style={{ cursor: 'ns-resize' }} /><rect data-ruler="v" width={20} height={size.h} fill="transparent" pointerEvents="all" style={{ cursor: 'ew-resize' }} /></svg>}
      {viewMode === 'camera' && !reviewing && <div className="lbl" style={{ position: 'absolute', left: 8, top: 6, background: 'var(--panel)', padding: '2px 8px', borderRadius: 4, opacity: 0.9, pointerEvents: 'none' }}>{t('Vista da câmara (pré-visualização)')}</div>}
      {S.penActive && (
        <div className="row" onPointerDown={e=>e.stopPropagation()} onPointerMove={e=>e.stopPropagation()} style={{ position: 'absolute', left: '50%', bottom: 12, transform: 'translateX(-50%)', background: 'var(--panel)', border: '1px solid var(--line)', borderRadius: 8, padding: 4, boxShadow: '0 4px 16px rgba(0,0,0,.25)' }}>
          <button className="btn pri" onClick={() => dispatchEvent(new CustomEvent('va-pen', { detail: 'finish' }))}>{t('Concluir')}</button>
          <button className="btn" onClick={() => dispatchEvent(new CustomEvent('va-pen', { detail: 'close' }))}>{t('Fechar caminho')}</button>
          <button className="btn dan" onClick={() => dispatchEvent(new CustomEvent('va-pen', { detail: 'cancel' }))}>{t('Cancelar')}</button>
        </div>
      )}
    </div>
  );
}

function pdToD(pd: PathData, m: number[]): string {
  const f = (x: number, y: number) => { const q = ap(m as any, x, y); return `${q[0].toFixed(1)} ${q[1].toFixed(1)}`; };
  const n = pd.n; if (!n.length) return '';
  let d = 'M' + f(n[0].x, n[0].y);
  const cnt = pd.closed ? n.length : n.length - 1;
  for (let i = 0; i < cnt; i++) { const a = n[i], b = n[(i + 1) % n.length]; d += `C${f(a.x + a.ox, a.y + a.oy)} ${f(b.x + b.ix, b.y + b.iy)} ${f(b.x, b.y)}`; }
  return d + (pd.closed ? 'Z' : '');
}
/** aplica uma transformação em coordenadas de cena a um objeto, mantendo o pivô */
function applyWorld(sh: any, ev: Evald, id: string, D: number[], frame: number, auto: boolean) {
  const r = ev.byId.get(id); if (!r) return;
  const P = mul(r.m, inv(r.lm)), Lp = mul(inv(P), mul(D as any, r.m)), dc = decompose(Lp), pos = ap(Lp, r.p.px || 0, r.p.py || 0);
  setProp(sh, id, 'x', pos[0], frame, auto); setProp(sh, id, 'y', pos[1], frame, auto); setProp(sh, id, 'rotation', dc.rotation, frame, auto);
  setProp(sh, id, 'scaleX', dc.scaleX, frame, auto); setProp(sh, id, 'scaleY', dc.scaleY, frame, auto);
}
void deleteObjs; void toPath; void setNodeType;
