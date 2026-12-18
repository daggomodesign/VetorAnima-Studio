import { useEffect, useMemo, useRef, useState } from 'react';
import { useApp } from '../core/store';
import { IBtn, Pop, Seg, Num } from './widgets';
import { Ic } from './Icons';
import { t } from '../i18n';
import { copyKeys, deleteKeys, moveKeys, objOf, pasteKeys, setInterpKeys, shotOf, stretchKeys, keyPose, type KeySel } from '../core/ops';
import { evalShot, flatShots } from '../engine/scene';
import { timecode } from '../core/util';
import { assetURL } from '../io/assets';
import { decodeAsset, peaks } from '../io/audio';
import { exprValid } from '../engine/anim';
import type { InterpT } from '../core/types';
import CurveEditor from './Curves';

export const PROP_LABEL: Record<string, string> = { x: 'Posição X', y: 'Posição Y', rotation: 'Rotação', scaleX: 'Escala X', scaleY: 'Escala Y', skewX: 'Inclinação', opacity: 'Opacidade', fill: 'Preenchimento', fill2: 'Preench. 2', stroke: 'Contorno', strokeWidth: 'Espessura', w: 'Largura', h: 'Altura', r: 'Raio', rx: 'Raio X', ry: 'Raio Y', radius: 'Raio', blur: 'Desfoque', shadow: 'Sombra', shadowX: 'Sombra X', shadowY: 'Sombra Y', shadowBlur: 'Sombra desf.', glow: 'Brilho', distort: 'Distorção', fontSize: 'Tam. texto', tracking: 'Espaçam.', reveal: 'Revelar', eyeOpen: 'Olhos', lookX: 'Olhar X', lookY: 'Olhar Y', brow: 'Sobrancelhas', viseme: 'Boca (visema)', smile: 'Sorriso', fs: 'Tam. rosto', shape: 'Forma (morph)', pathPos: 'Posição na trajetória', zoom: 'Zoom', sides: 'Lados', points: 'Pontas', inner: 'Interior' };
export const propLabel = (p: string) => t(PROP_LABEL[p] ?? p);
const INTERPS: [InterpT, string][] = [['linear', 'Linear'], ['easeIn', 'Ease in'], ['easeOut', 'Ease out'], ['easeInOut', 'Ease in/out'], ['bezier', 'Bézier'], ['hold', 'Hold'], ['spring', 'Mola']];

export function useSceneInfo() {
  const project = useApp((s) => s.project)!, shotId = useApp((s) => s.shotId);
  const shot = shotOf(project, shotId), fl = flatShots(project), cur = fl.find((x) => x.shot.id === shotId)!;
  return { project, shot, fl, cur };
}

export function Transport() {
  const S = useApp(); const { project, shot, cur } = useSceneInfo(); const [onionPop, setOnionPop] = useState<{ x: number; y: number } | null>(null);
  const a = S;
  const stepTo = (f: number) => a.setFrame(f);
  const markerAt = shot.markers.find((m) => m.f === S.frame);
  return (
    <div className="row" style={{ padding: '0 4px', minHeight: 'calc(var(--ctl) + 2px)', overflowX: 'auto', flexWrap: 'nowrap' }}>
      <IBtn icon="toStart" label={t('Início (Home)')} onClick={() => stepTo(S.range ? S.range[0] : 0)} sm />
      <IBtn icon="stepB" label={t('Quadro anterior (←)')} onClick={() => stepTo(S.frame - 1)} sm />
      <IBtn icon={S.playing ? 'pause' : 'play'} label={S.playing ? t('Pausar (Espaço)') : t('Reproduzir (Espaço)')} on={S.playing} fam="draw" onClick={() => a.set({ playing: !S.playing })} />
      <IBtn icon="stepF" label={t('Quadro seguinte (→)')} onClick={() => stepTo(S.frame + 1)} sm />
      <IBtn icon="toEnd" label={t('Fim (End)')} onClick={() => stepTo(S.range ? S.range[1] : shot.dur - 1)} sm />
      <IBtn icon={S.loopMode === 'pingpong' ? 'pingpong' : 'loop'} label={t('Modo de repetição: ') + ({ once: t('uma vez'), loop: t('loop'), pingpong: t('ping-pong') }[S.loopMode])} on={S.loopMode !== 'once'} onClick={() => a.set({ loopMode: S.loopMode === 'once' ? 'loop' : S.loopMode === 'loop' ? 'pingpong' : 'once' })} sm />
      <div className="row" style={{ gap: 2, flex: 'none', whiteSpace: 'nowrap' }}>
        <input className="inp" style={{ width: 52, textAlign: 'center' }} inputMode="numeric" value={S.frame + 1} onChange={(e) => { const v = parseInt(e.target.value); if (!isNaN(v)) stepTo(v - 1); }} aria-label={t('Quadro atual')} />
        <span className="lbl">/ {shot.dur}</span>
      </div>
      <span className="lbl" style={{ minWidth: 62, flex: 'none', whiteSpace: 'nowrap' }}>{timecode(S.frame, project.fps)}</span>
      <select className="inp" style={{ width: 64 }} value={S.speed} onChange={(e) => a.set({ speed: +e.target.value })} aria-label={t('Velocidade')}>{[0.25, 0.5, 1, 1.5, 2].map((v) => <option key={v} value={v}>{v}×</option>)}</select>
      <IBtn icon={S.playScope === 'all' ? 'film' : 'timeline'} label={S.playScope === 'all' ? t('Reprodução: episódio completo') : t('Reprodução: só este plano')} on={S.playScope === 'all'} onClick={() => a.set({ playScope: S.playScope === 'all' ? 'shot' : 'all' })} sm />
      <IBtn icon="key" label={t('Adicionar keyframes de pose à seleção (K)')} fam="cam" onClick={() => { if (!S.sel.length) { a.toast(t('Selecione um objeto.')); return; } a.mutate('Keyframe de pose', (p) => keyPose(shotOf(p, S.shotId), evalShot(shot, S.frame, project.fps), S.sel, S.frame)); }} sm />
      <IBtn icon="dot" label="" onClick={() => undefined} sm className="hidden" />
      <button className={`btn sm ${S.settings.autoKey ? 'pri' : ''}`} onClick={() => S.setSettings({ autoKey: !S.settings.autoKey })} title={t('Auto-key: cria keyframes ao editar')} style={S.settings.autoKey ? { background: 'var(--c-cam)', borderColor: 'var(--c-cam)' } : undefined}>{t('Auto-key')}</button>
      <IBtn icon="onion" label={t('Onion skin')} on={S.onion.on} onClick={(e) => { a.set({ onion: { ...S.onion, on: !S.onion.on } }); void e; }} onLong={(p) => setOnionPop(p)} sm />
      <IBtn icon="chevD" label={t('Configurar onion skin')} sm onClick={(e) => setOnionPop({ x: (e.currentTarget as HTMLElement).getBoundingClientRect().left, y: (e.currentTarget as HTMLElement).getBoundingClientRect().bottom })} />
      <IBtn icon="folder" label={markerAt ? t('Remover marcador') : t('Adicionar marcador')} on={!!markerAt} onClick={() => a.mutate('Marcador', (p) => { const sh = shotOf(p, S.shotId); if (markerAt) sh.markers = sh.markers.filter((m) => m.f !== S.frame); else sh.markers.push({ f: S.frame, name: 'M' + (sh.markers.length + 1) }); })} sm />
      <button className="btn sm" onClick={() => a.set({ range: S.range ? null : [S.frame, Math.min(shot.dur - 1, S.frame + project.fps * 2)] })} title={t('Intervalo de reprodução')}>{S.range ? t('Intervalo ✕') : t('Intervalo')}</button>
      <span className="lbl" style={{ whiteSpace: 'nowrap' }}>{cur.shot.name}</span>
      {onionPop && <Pop x={onionPop.x} y={onionPop.y} onClose={() => setOnionPop(null)} w={250}><div className="grid gap-2">
        <div className="lbl" style={{ fontWeight: 700 }}>{t('Onion skin')}</div>
        <Num label={t('Anteriores')} value={S.onion.before} onChange={(v) => a.set({ onion: { ...S.onion, before: Math.round(v) } })} min={0} max={8} anim={false} dec={0} />
        <Num label={t('Seguintes')} value={S.onion.after} onChange={(v) => a.set({ onion: { ...S.onion, after: Math.round(v) } })} min={0} max={8} anim={false} dec={0} />
        <Num label={t('Opac. ant.')} value={S.onion.opB} onChange={(v) => a.set({ onion: { ...S.onion, opB: v } })} step={0.05} min={0} max={1} anim={false} />
        <Num label={t('Opac. seg.')} value={S.onion.opA} onChange={(v) => a.set({ onion: { ...S.onion, opA: v } })} step={0.05} min={0} max={1} anim={false} />
        <Num label={t('Intervalo')} value={S.onion.step} onChange={(v) => a.set({ onion: { ...S.onion, step: Math.max(1, Math.round(v)) } })} min={1} max={12} anim={false} dec={0} />
        <div className="row"><span className="lbl" style={{ width: 74 }}>{t('Cores')}</span><input type="color" value={S.onion.cB} onChange={(e) => a.set({ onion: { ...S.onion, cB: e.target.value } })} /><input type="color" value={S.onion.cA} onChange={(e) => a.set({ onion: { ...S.onion, cA: e.target.value } })} /></div>
      </div></Pop>}
    </div>
  );
}

export default function Timeline() {
  const S = useApp(); const { project, shot } = useSceneInfo();
  const [pxf, setPxf] = useState(8); const [multi, setMulti] = useState(false);
  const [menu, setMenu] = useState<{ x: number; y: number; id: string; prop: string } | null>(null);
  const [pk, setPk] = useState<number[] | null>(null); const [pkDur, setPkDur] = useState(120);
  const drag = useRef<any>(null), box = useRef<HTMLDivElement>(null);
  const detail = S.bottom === 'detail', LW = 112;
  const a = S, aud = project.audio;
  useEffect(() => { setPk(null); if (!aud) return; const d = assetURL(aud.asset); if (!d) return; decodeAsset(aud.asset, d).then((b) => { setPk(peaks(b, 400)); setPkDur(b.duration); }).catch(() => setPk(null)); }, [aud?.asset]);
  const audBuf = aud && pk;
  const fl = flatShots(project), cur = fl.find((x) => x.shot.id === shot.id)!;
  const ids = useMemo(() => (S.tlTab === 'dope' ? shot.objects.filter((o) => shot.tracks[o.id] && Object.keys(shot.tracks[o.id]).length).map((o) => o.id) : S.sel.length ? S.sel : shot.objects.filter((o) => shot.tracks[o.id] && Object.keys(shot.tracks[o.id]).length).map((o) => o.id).slice(0, 30)), [S.sel, shot, S.tlTab]);
  const rows: { id: string; prop: string | null; label: string; depth: number }[] = [];
  const cameraTracks = shot.tracks.camera;
  if (cameraTracks && Object.keys(cameraTracks).length) { rows.push({ id: 'camera', prop: null, label: t('Câmara'), depth: 0 }); if (S.tlTab !== 'dope') for (const p of Object.keys(cameraTracks)) rows.push({ id: 'camera', prop: p, label: propLabel(p), depth: 1 }); }
  for (const id of ids) { const o = objOf(shot, id); if (!o) continue; rows.push({ id, prop: null, label: o.name, depth: 0 }); if (S.tlTab !== 'dope') for (const p of Object.keys(shot.tracks[id] || {})) rows.push({ id, prop: p, label: propLabel(p), depth: 1 }); }
  const keysOf = (r: typeof rows[0]) => r.prop ? (shot.tracks[r.id]?.[r.prop]?.k.map((k) => ({ f: k.f, prop: r.prop! })) ?? []) : Object.entries(shot.tracks[r.id] || {}).flatMap(([p, tr]) => tr.k.map((k) => ({ f: k.f, prop: p })));
  const isSel = (id: string, prop: string, f: number) => S.keySel.some((s) => s.id === id && s.prop === prop && s.f === f);
  const frameAt = (clientX: number) => { const r = box.current!.getBoundingClientRect(); return Math.max(0, Math.min(shot.dur - 1, Math.round((clientX - r.left + box.current!.scrollLeft - LW) / pxf))); };
  const scrub = (e: React.PointerEvent) => { drag.current = { type: 'scrub' }; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); a.setFrame(frameAt(e.clientX)); };
  const keyDown = (e: React.PointerEvent, r: typeof rows[0], k: { f: number; prop: string }) => {
    e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId);
    const was = isSel(r.id, k.prop, k.f); let sel = S.keySel;
    const group = r.prop ? [{ id: r.id, prop: k.prop, f: k.f }] : keysOf(r).filter((x) => x.f === k.f).map((x) => ({ id: r.id, prop: x.prop, f: x.f }));
    if (multi || e.shiftKey) sel = was ? sel.filter((s) => !(s.id === r.id && s.f === k.f && (!r.prop || s.prop === k.prop))) : [...sel, ...group]; else if (!was) sel = group;
    a.set({ keySel: sel }); a.setFrame(k.f); a.begin();
    drag.current = { type: 'keys', x0: e.clientX, sel: sel.map((s) => ({ ...s })), df: 0 };
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    if (d.type === 'scrub') a.setFrame(frameAt(e.clientX));
    else if (d.type === 'keys') { const df = Math.round((e.clientX - d.x0) / pxf); if (df !== d.df) { d.df = df; a.live((p) => { const ns = moveKeys(shotOf(p, S.shotId), d.sel, df); void ns; }); a.set({ keySel: d.sel.map((s: KeySel) => ({ ...s, f: Math.max(0, s.f + df) })) }); } }
    else if (d.type === 'audio') { const df = Math.round((e.clientX - d.x0) / pxf); a.live((p) => { if (p.audio) p.audio.offset = d.off0 + df; }); }
  };
  const up = () => { const d = drag.current; drag.current = null; if (d?.type === 'keys') a.end('Mover keyframes'); if (d?.type === 'audio') a.end('Posição do áudio'); };
  const doKeys = (fn: (sh: any, sel: KeySel[]) => KeySel[] | void, label: string) => { if (!S.keySel.length) { a.toast(t('Selecione keyframes (toque num losango).')); return; } let out: any; a.mutate(label, (p) => { out = fn(shotOf(p, S.shotId), S.keySel); }); if (out) a.set({ keySel: out }); };
  const total = shot.dur * pxf;
  const scrubber = (
    <div style={{ position: 'relative', height: 26, margin: '0 8px 4px', touchAction: 'none' }} onPointerDown={(e) => { const r = e.currentTarget.getBoundingClientRect(); const f = (ev: { clientX: number }) => a.setFrame(((ev.clientX - r.left) / r.width) * (shot.dur - 1)); f(e); (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); drag.current = { type: 'cscrub', f }; }} onPointerMove={(e) => drag.current?.type === 'cscrub' && drag.current.f(e)} onPointerUp={() => (drag.current = null)}>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 11, height: 4, background: 'var(--line)', borderRadius: 2 }} />
      {S.range && <div style={{ position: 'absolute', top: 9, height: 8, background: 'color-mix(in srgb,var(--accent) 35%,transparent)', left: `${(S.range[0] / (shot.dur - 1)) * 100}%`, width: `${((S.range[1] - S.range[0]) / (shot.dur - 1)) * 100}%` }} />}
      {shot.markers.map((m) => <div key={m.f} title={m.name} style={{ position: 'absolute', left: `${(m.f / (shot.dur - 1)) * 100}%`, top: 2, width: 2, height: 22, background: 'var(--warn)' }} />)}
      {S.sel.flatMap((id) => Object.entries(shot.tracks[id] || {}).flatMap(([p, tr]) => tr.k.map((k) => <div key={id + p + k.f} style={{ position: 'absolute', left: `${(k.f / Math.max(1, shot.dur - 1)) * 100}%`, top: 8, width: 8, height: 8, background: 'var(--c-cam)', transform: 'translateX(-4px) rotate(45deg)', pointerEvents: 'none' }} />)))}
      <div style={{ position: 'absolute', left: `${(S.frame / Math.max(1, shot.dur - 1)) * 100}%`, top: 2, width: 3, height: 22, background: 'var(--accent)', transform: 'translateX(-1px)', borderRadius: 2 }} />
    </div>
  );
  return (
    <div className="flex flex-col" style={{ background: 'var(--panel)', borderTop: '1px solid var(--line)', minHeight: 0, height: detail ? 'min(42dvh, 340px)' : undefined }}>
      <div className="row" style={{ borderBottom: detail ? '1px solid var(--line)' : undefined }}>
        <div style={{ flex: 1, minWidth: 0 }}><Transport /></div>
        <IBtn icon={detail ? 'collapse' : 'expand'} label={detail ? t('Timeline compacta') : t('Timeline detalhada')} onClick={() => a.set({ bottom: detail ? 'compact' : 'detail' })} sm />
        <IBtn icon="chevD" label={t('Ocultar timeline')} onClick={() => a.set({ bottom: 'closed' })} sm />
      </div>
      {!detail && scrubber}
      {detail && (
        <>
          <div className="row" style={{ padding: '2px 6px', overflowX: 'auto', flexWrap: 'nowrap' }}>
            <Seg value={S.tlTab} opts={[['tracks', t('Faixas')], ['dope', t('Dope Sheet')], ['curves', t('Curvas')]]} onChange={(v) => a.set({ tlTab: v })} />
            {S.tlTab !== 'curves' && <>
              <IBtn icon={multi ? 'check' : 'select'} on={multi} label={t('Seleção múltipla de keyframes')} onClick={() => setMulti(!multi)} sm />
              <IBtn icon="copy" label={t('Copiar keyframes')} sm onClick={() => { if (!S.keySel.length) return a.toast(t('Selecione keyframes.')); a.set({ clip: copyKeys(shot, S.keySel) }); a.toast(t('{n} keyframes copiados', { n: S.keySel.length })); }} />
              <IBtn icon="paste" label={t('Colar na posição atual')} sm onClick={() => { if (!S.clip.length) return a.toast(t('Nada para colar.')); let out: KeySel[] = []; a.mutate('Colar keyframes', (p) => { out = pasteKeys(shotOf(p, S.shotId), S.clip, S.frame, S.sel[0]); }); a.set({ keySel: out }); }} />
              <IBtn icon="dup" label={t('Duplicar keyframes (+10 quadros)')} sm onClick={() => doKeys((sh, sel) => pasteKeys(sh, copyKeys(sh, sel), Math.min(...sel.map((s) => s.f)) + 10), 'Duplicar keyframes')} />
              <IBtn icon="trash" label={t('Apagar keyframes')} sm onClick={() => doKeys((sh, sel) => { deleteKeys(sh, sel); return []; }, 'Apagar keyframes')} />
              <select className="inp" style={{ width: 96 }} value="" onChange={(e) => e.target.value && doKeys((sh, sel) => setInterpKeys(sh, sel, e.target.value as InterpT), 'Interpolação')} aria-label={t('Interpolação')}><option value="">{t('Interpolação…')}</option>{INTERPS.map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
              <IBtn icon="minus" label={t('Comprimir intervalo (×0,5)')} sm onClick={() => doKeys((sh, sel) => stretchKeys(sh, sel, 0.5, Math.min(...sel.map((s) => s.f))), 'Comprimir intervalo')} />
              <IBtn icon="plus" label={t('Esticar intervalo (×2)')} sm onClick={() => doKeys((sh, sel) => stretchKeys(sh, sel, 2, Math.min(...sel.map((s) => s.f))), 'Esticar intervalo')} />
              <span className="lbl">{t('Zoom')}</span><input type="range" min={3} max={30} value={pxf} onChange={(e) => setPxf(+e.target.value)} style={{ width: 70 }} />
            </>}
          </div>
          {S.tlTab === 'curves' ? <CurveEditor /> : (
            <div ref={box} style={{ overflow: 'auto', position: 'relative', flex: 1, minHeight: 60 }} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
              <div style={{ width: LW + total + 30, position: 'relative', minHeight: '100%' }}>
                <div style={{ position: 'sticky', top: 0, zIndex: 3, height: 22, background: 'var(--panel2)', borderBottom: '1px solid var(--line)', touchAction: 'none' }} onPointerDown={scrub}>
                  <svg width={LW + total} height={22} style={{ display: 'block' }}>
                    {Array.from({ length: Math.ceil(shot.dur / (project.fps / 2)) + 1 }, (_, i) => { const f = i * (project.fps / 2); return <g key={i}><line x1={LW + f * pxf} x2={LW + f * pxf} y1={i % 2 ? 14 : 8} y2={22} stroke="var(--mute)" />{(i % 2 === 0 || pxf > 14) && <text x={LW + f * pxf + 3} y={11} fontSize="9" fill="var(--mute)">{timecode(f, project.fps).slice(3)}</text>}</g>; })}
                    {S.range && <rect x={LW + S.range[0] * pxf} y={16} width={(S.range[1] - S.range[0]) * pxf} height={6} fill="var(--accent)" opacity=".5" />}
                    {shot.markers.map((m) => <g key={m.f} onPointerDown={(e) => { e.stopPropagation(); a.setFrame(m.f); }} onContextMenu={(e) => { e.preventDefault(); a.set({ menu: { x: e.clientX, y: e.clientY, items: [{ label: t('Renomear marcador'), run: () => { const n = prompt(t('Nome do marcador'), m.name); if (n) a.mutate('Marcador', (p) => { const mm = shotOf(p, S.shotId).markers.find((x) => x.f === m.f); if (mm) mm.name = n; }); } }, { label: t('Apagar marcador'), danger: true, run: () => a.mutate('Marcador', (p) => { const sh = shotOf(p, S.shotId); sh.markers = sh.markers.filter((x) => x.f !== m.f); }) }] } }); }}><path d={`M${LW + m.f * pxf} 0v22`} stroke="var(--warn)" /><path d={`M${LW + m.f * pxf} 0h24l-4 5 4 5h-24z`} fill="var(--warn)" /><text x={LW + m.f * pxf + 2} y={8} fontSize="8" fill="#000">{m.name}</text></g>)}
                  </svg>
                </div>
                {aud && audBuf && (
                  <div style={{ height: 34, position: 'relative', borderBottom: '1px solid var(--line)' }}>
                    <div style={{ position: 'sticky', left: 0, width: LW, height: 34, zIndex: 2, background: 'var(--panel)', borderRight: '1px solid var(--line)', display: 'flex', alignItems: 'center', gap: 4, padding: '0 6px' }}><Ic n="audio" s={14} /><span className="lbl" style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{aud.name}</span></div>
                    <svg width={LW + total} height={34} style={{ position: 'absolute', left: 0, top: 0, touchAction: 'none', cursor: 'ew-resize' }} onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId); a.begin(); drag.current = { type: 'audio', x0: e.clientX, off0: aud.offset }; }}>
                      <g transform={`translate(${LW + (aud.offset - cur.start) * pxf} 17)`}>
                        {pk!.map((v, i) => { const dur = (pk!.length), w = 1; void dur; return <line key={i} x1={i * w * (pkDur * project.fps * pxf / pk!.length)} x2={i * w * (pkDur * project.fps * pxf / pk!.length)} y1={-v * 15} y2={v * 15} stroke="var(--c-rig)" strokeWidth={1.2} />; })}
                      </g>
                    </svg>
                  </div>
                )}
                {rows.map((r, i) => {
                  const ks = keysOf(r), isHead = !r.prop, o = r.id === 'camera' ? null : objOf(shot, r.id), tr = r.prop ? shot.tracks[r.id]?.[r.prop] : null;
                  return (
                    <div key={i} style={{ height: 26, position: 'relative', borderBottom: '1px solid color-mix(in srgb,var(--line) 60%,transparent)', background: isHead ? 'var(--panel2)' : undefined }}>
                      <div style={{ position: 'sticky', left: 0, width: LW, height: 26, zIndex: 2, background: isHead ? 'var(--panel2)' : 'var(--panel)', borderRight: '1px solid var(--line)', display: 'flex', alignItems: 'center', paddingLeft: 6 + r.depth * 10, gap: 3, overflow: 'hidden' }} onClick={(e) => { if (r.prop) setMenu({ x: e.clientX, y: e.clientY, id: r.id, prop: r.prop }); else if (o) a.select([o.id]); }}>
                        <span style={{ fontWeight: isHead ? 700 : 400, fontSize: 11.5, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.label}</span>
                        {tr?.cycle && tr.cycle !== 'none' && <Ic n="loop" s={11} />}{tr?.expr && <span style={{ fontSize: 10, color: 'var(--c-cam)' }}>ƒ</span>}
                        {isHead && o && <span style={{ marginLeft: 'auto', display: 'flex' }}><button className="ib sm" style={{ width: 20, height: 20 }} aria-label={t('Subir faixa')} onClick={(e) => { e.stopPropagation(); a.mutate('Reordenar faixa', (p) => { const sh = shotOf(p, S.shotId); const i2 = sh.objects.findIndex((x) => x.id === o.id); const sib = sh.objects.map((x, ix) => ({ x, ix })).filter((q) => q.x.parent === o.parent); const pos = sib.findIndex((q) => q.ix === i2); if (pos < sib.length - 1) { const j = sib[pos + 1].ix; [sh.objects[i2], sh.objects[j]] = [sh.objects[j], sh.objects[i2]]; } }); }}><Ic n="up" s={11} /></button><button className="ib sm" style={{ width: 20, height: 20 }} aria-label={t('Descer faixa')} onClick={(e) => { e.stopPropagation(); a.mutate('Reordenar faixa', (p) => { const sh = shotOf(p, S.shotId); const i2 = sh.objects.findIndex((x) => x.id === o.id); const sib = sh.objects.map((x, ix) => ({ x, ix })).filter((q) => q.x.parent === o.parent); const pos = sib.findIndex((q) => q.ix === i2); if (pos > 0) { const j = sib[pos - 1].ix; [sh.objects[i2], sh.objects[j]] = [sh.objects[j], sh.objects[i2]]; } }); }}><Ic n="down" s={11} /></button></span>}
                      </div>
                      <svg width={LW + total} height={26} style={{ position: 'absolute', left: 0, top: 0 }} onPointerDown={(e) => { if ((e.target as Element).tagName !== 'path') { scrub(e); if (!multi && !e.shiftKey) a.set({ keySel: [] }); } }}>
                        {tr && tr.k.length > 1 && tr.k.slice(0, -1).map((k, j) => (k.i === 'hold' ? null : <rect key={j} x={LW + k.f * pxf} y={11} width={(tr.k[j + 1].f - k.f) * pxf} height={4} fill="var(--c-cam)" opacity=".18" />))}
                        {ks.map((k, j) => { const sel = r.prop ? isSel(r.id, k.prop, k.f) : S.keySel.some((s) => s.id === r.id && s.f === k.f); const cx = LW + k.f * pxf; return <path key={j} className="tl-key" d={`M${cx} 5l7 8-7 8-7-8z`} fill={sel ? 'var(--accent)' : r.prop ? 'var(--c-cam)' : 'var(--ink)'} stroke="#fff" strokeWidth="1" onPointerDown={(e) => keyDown(e, r, k)} />; })}
                      </svg>
                    </div>
                  );
                })}
                {!rows.length && <div className="lbl" style={{ padding: 16 }}>{t('Sem animação. Selecione um objeto e use ◆ nas propriedades, o botão de pose (chave) ou ative o Auto-key e mova o objeto noutro quadro.')}</div>}
                <div style={{ position: 'absolute', left: LW + S.frame * pxf, top: 0, bottom: 0, width: 2, background: 'var(--accent)', pointerEvents: 'none', zIndex: 4 }} />
              </div>
            </div>
          )}
        </>
      )}
      {menu && <TrackMenu {...menu} onClose={() => setMenu(null)} />}
    </div>
  );
}

function TrackMenu({ x, y, id, prop, onClose }: { x: number; y: number; id: string; prop: string; onClose: () => void }) {
  const S = useApp(); const shot = shotOf(S.project!, S.shotId); const tr = shot.tracks[id]?.[prop]; const [ex, setEx] = useState(tr?.expr ?? '');
  if (!tr) return null;
  return (
    <Pop x={x} y={y} onClose={onClose} w={270}>
      <div className="grid gap-2">
        <div style={{ fontWeight: 700 }}>{propLabel(prop)}</div>
        <div className="lbl">{t('Repetição (movimento procedural)')}</div>
        <Seg value={tr.cycle ?? 'none'} opts={[['none', t('Nenhuma')], ['loop', t('Ciclo')], ['pingpong', t('Vai-e-vem')]]} onChange={(v) => S.mutate('Ciclo de trilha', (p) => { shotOf(p, S.shotId).tracks[id][prop].cycle = v; })} />
        <div className="lbl">{t('Expressão (v = valor, t = segundos, f = quadro)')}</div>
        <input className="inp" value={ex} placeholder="v + sin(t*6)*10" onChange={(e) => setEx(e.target.value)} onBlur={() => { if (!exprValid(ex)) S.toast(t('Expressão inválida'), 'err'); else S.mutate('Expressão', (p) => { const T = shotOf(p, S.shotId).tracks[id][prop]; if (ex) T.expr = ex; else delete T.expr; }); }} />
        <div className="lbl">{t('Funções: sin cos abs min max clamp mix noise wiggle saw pulse sqrt pow floor round')}</div>
        <div className="row"><button className="btn sm dan" onClick={() => { S.mutate('Apagar trilha', (p) => { const t2 = shotOf(p, S.shotId).tracks[id]; delete t2[prop]; }); onClose(); }}>{t('Apagar trilha')}</button><button className="btn sm" onClick={onClose}>{t('Fechar')}</button></div>
      </div>
    </Pop>
  );
}
