import { useRef, useState } from 'react';
import { useApp } from '../core/store';
import { objOf, shotOf, moveKeys } from '../core/ops';
import { evalTrack, EASE_PRESETS } from '../engine/anim';
import { Num } from './widgets';
import { t } from '../i18n';
import { propLabel } from './Timeline';
import type { InterpT } from '../core/types';

const COLORS = ['#e5484d', '#30a46c', '#3e63dd', '#f5a524', '#a855f7', '#0ea5a5', '#d6336c', '#7c8aa5', '#9b6b2f', '#16a34a'];
const PAD = 22;

export default function CurveEditor() {
  const S = useApp(); const shot = shotOf(S.project!, S.shotId);
  const target = S.sel.find((id) => shot.tracks[id] && Object.keys(shot.tracks[id]).length) ?? (shot.tracks.camera && Object.keys(shot.tracks.camera).length ? 'camera' : null);
  const [hidden, setHidden] = useState<Set<string>>(new Set()); const [norm, setNorm] = useState(true);
  const ref = useRef<SVGSVGElement>(null); const drag = useRef<any>(null);
  const [size] = useState({ w: 640, h: 190 });
  if (!target) return <div className="lbl" style={{ padding: 16 }}>{t('Selecione um objeto animado (ou anime a câmara) para editar as suas curvas.')}</div>;
  const tracks = Object.entries(shot.tracks[target]).filter(([, tr]) => tr.k.length && typeof tr.k[0].v === 'number');
  const vis = tracks.filter(([p]) => !hidden.has(p));
  const colorOf = (p: string) => COLORS[tracks.findIndex(([q]) => q === p) % COLORS.length];
  const range = (p: string) => {
    const pool = norm ? [p] : vis.map(([q]) => q);
    let mn = Infinity, mx = -Infinity;
    for (const q of pool) { const tr = shot.tracks[target][q]; for (let f = 0; f < shot.dur; f += Math.max(1, Math.floor(shot.dur / 60))) { const v = evalTrack(tr, f); if (typeof v === 'number') { mn = Math.min(mn, v); mx = Math.max(mx, v); } } for (const k of tr.k) { mn = Math.min(mn, k.v); mx = Math.max(mx, k.v); } }
    if (!isFinite(mn)) { mn = 0; mx = 1; } if (mx - mn < 1e-6) { mn -= 1; mx += 1; }
    const pad = (mx - mn) * 0.12; return [mn - pad, mx + pad];
  };
  const W = size.w, H = size.h, X = (f: number) => PAD + (f / Math.max(1, shot.dur - 1)) * (W - 2 * PAD), Yf = (p: string) => { const [a, b] = range(p); return (v: number) => H - PAD - ((v - a) / (b - a)) * (H - 2 * PAD); }, Yi = (p: string) => { const [a, b] = range(p); return (y: number) => a + ((H - PAD - y) / (H - 2 * PAD)) * (b - a); };
  const pt = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
  const fOf = (x: number) => Math.round(((x - PAD) / (W - 2 * PAD)) * Math.max(1, shot.dur - 1));
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return; const p = pt(e);
    if (d.type === 'key') { const nf = Math.max(0, Math.min(shot.dur - 1, fOf(p.x))), nv = Yi(d.prop)(p.y); S.live((pr) => { const sh = shotOf(pr, S.shotId); const tr = sh.tracks[target][d.prop]; const k = tr.k.find((x) => x.f === d.cur); if (!k) return; k.v = nv; if (nf !== d.cur && !tr.k.some((x) => x.f === nf)) { k.f = nf; tr.k.sort((a, b) => a.f - b.f); d.cur = nf; } }); S.set({ keySel: [{ id: target, prop: d.prop, f: d.cur }] }); }
    else if (d.type === 'h') {
      const tr = shot.tracks[target][d.prop], k0 = tr.k.find((x) => x.f === d.kf)!, k1 = tr.k[tr.k.indexOf(k0) + 1]; if (!k1) return;
      const nx = Math.max(0, Math.min(1, (fOf(p.x) - k0.f) / (k1.f - k0.f))), sx = (p.x - X(k0.f)) / (X(k1.f) - X(k0.f)), ny = (Yi(d.prop)(p.y) - k0.v) / (k1.v - k0.v || 1);
      void nx;
      S.live((pr) => { const k = shotOf(pr, S.shotId).tracks[target][d.prop].k.find((x) => x.f === d.kf)!; const c = [...(k.c ?? EASE_PRESETS[k.i] ?? EASE_PRESETS.bezier)] as [number, number, number, number]; const xx = Math.max(0, Math.min(1, sx)); if (d.which === 1) { c[0] = xx; c[1] = ny; } else { c[2] = xx; c[3] = ny; } k.c = c; k.i = 'bezier'; });
    }
  };
  const end = () => { const d = drag.current; drag.current = null; if (d) S.end('Editar curva'); };
  const selKey = S.keySel.find((s) => s.id === target);
  const selTr = selKey && shot.tracks[target][selKey.prop], selK = selTr?.k.find((k) => k.f === selKey!.f);
  const els: React.ReactNode[] = [];
  vis.forEach(([p, tr]) => {
    const Y = Yf(p), col = colorOf(p); let d = '';
    const step = Math.max(1, Math.floor(shot.dur / 240));
    for (let f = 0; f < shot.dur; f += step) { const v = evalTrack(tr, f); if (typeof v === 'number') d += (d ? 'L' : 'M') + `${X(f).toFixed(1)} ${Y(v).toFixed(1)}`; }
    els.push(<path key={'c' + p} d={d} fill="none" stroke={col} strokeWidth={2} pointerEvents="none" />);
    tr.k.forEach((k, i) => {
      const on = selKey?.prop === p && selKey.f === k.f, x = X(k.f), y = Y(k.v);
      els.push(<circle key={`${p}${k.f}`} cx={x} cy={y} r={on ? 7 : 5.5} fill={on ? '#fff' : col} stroke={col} strokeWidth={2} style={{ cursor: 'move', touchAction: 'none' }} onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId); S.begin(); S.set({ keySel: [{ id: target, prop: p, f: k.f }] }); S.setFrame(k.f); drag.current = { type: 'key', prop: p, cur: k.f }; }} />);
      const nk = tr.k[i + 1];
      if (on && nk && k.i !== 'hold' && k.i !== 'linear' && k.i !== 'spring') {
        const c = k.c ?? EASE_PRESETS[k.i] ?? EASE_PRESETS.bezier;
        for (const w of [1, 2] as const) { const hx = X(k.f) + (w === 1 ? c[0] : c[2]) * (X(nk.f) - X(k.f)), hy = Y(k.v + (w === 1 ? c[1] : c[3]) * (nk.v - k.v)), ax = w === 1 ? x : X(nk.f), ay = w === 1 ? y : Y(nk.v);
          els.push(<g key={`h${p}${k.f}${w}`}><line x1={ax} y1={ay} x2={hx} y2={hy} stroke={col} strokeDasharray="3 3" /><rect x={hx - 5} y={hy - 5} width={10} height={10} fill={col} style={{ cursor: 'pointer', touchAction: 'none' }} onPointerDown={(e) => { e.stopPropagation(); (e.currentTarget as Element).setPointerCapture(e.pointerId); S.begin(); drag.current = { type: 'h', prop: p, kf: k.f, which: w }; }} /></g>); }
      }
    });
  });
  return (
    <div className="flex flex-col" style={{ flex: 1, minHeight: 0 }}>
      <div className="row" style={{ padding: '2px 6px', overflowX: 'auto', flexWrap: 'nowrap' }}>
        {tracks.map(([p]) => <button key={p} className="chip" onClick={() => setHidden((h) => { const n = new Set(h); n.has(p) ? n.delete(p) : n.add(p); return n; })} style={{ borderColor: colorOf(p), opacity: hidden.has(p) ? 0.4 : 1, borderWidth: 2 }}>{propLabel(p)}</button>)}
        <button className={`chip ${norm ? 'on' : ''}`} onClick={() => setNorm(!norm)}>{t('Normalizar')}</button>
        {selK && selKey && <>
          <Num label={t('Quadro')} value={selK.f} dec={0} anim={false} onChange={(v) => { S.mutate('Mover keyframe', (pr) => { moveKeys(shotOf(pr, S.shotId), [selKey], Math.round(v) - selK.f); }); S.set({ keySel: [{ ...selKey, f: Math.round(v) }] }); }} />
          <Num label={t('Valor')} value={selK.v} anim={false} onChange={(v) => S.mutate('Valor do keyframe', (pr) => { const k = shotOf(pr, S.shotId).tracks[target][selKey.prop].k.find((x) => x.f === selKey.f); if (k) k.v = v; })} />
          <select className="inp" style={{ width: 100 }} value={selK.i} onChange={(e) => S.mutate('Interpolação', (pr) => { const k = shotOf(pr, S.shotId).tracks[target][selKey.prop].k.find((x) => x.f === selKey.f)!; k.i = e.target.value as InterpT; if (k.i !== 'bezier') delete k.c; })}>{[['linear', 'Linear'], ['easeIn', 'Ease in'], ['easeOut', 'Ease out'], ['easeInOut', 'Ease in/out'], ['bezier', 'Bézier'], ['hold', 'Hold'], ['spring', 'Mola']].map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select>
          {selK.i === 'spring' && <><Num label={t('Ciclos')} value={selK.sp?.[0] ?? 2.5} step={0.1} anim={false} onChange={(v) => S.mutate('Mola', (pr) => { const k = shotOf(pr, S.shotId).tracks[target][selKey.prop].k.find((x) => x.f === selKey.f)!; k.sp = [v, k.sp?.[1] ?? 0.35]; })} /><Num label={t('Amort.')} value={selK.sp?.[1] ?? 0.35} step={0.05} min={0.05} max={0.95} anim={false} onChange={(v) => S.mutate('Mola', (pr) => { const k = shotOf(pr, S.shotId).tracks[target][selKey.prop].k.find((x) => x.f === selKey.f)!; k.sp = [k.sp?.[0] ?? 2.5, v]; })} /></>}
        </>}
      </div>
      <svg ref={ref} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" style={{ width: '100%', flex: 1, minHeight: 110, background: 'var(--panel3)', touchAction: 'none' }} onPointerMove={onMove} onPointerUp={end} onPointerCancel={end}
        onPointerDown={(e) => { const p = pt(e); S.setFrame(fOf(p.x)); }}>
        {Array.from({ length: 11 }, (_, i) => <line key={i} x1={PAD} x2={W - PAD} y1={PAD + (i * (H - 2 * PAD)) / 10} y2={PAD + (i * (H - 2 * PAD)) / 10} stroke="var(--line)" strokeWidth=".5" />)}
        {els}
        <line x1={X(S.frame)} x2={X(S.frame)} y1={0} y2={H} stroke="var(--accent)" strokeWidth="2" pointerEvents="none" />
      </svg>
      <div className="lbl" style={{ padding: '2px 8px' }}>{objOf(shot, target)?.name ?? t('Câmara')} — {t('arraste os pontos (quadro/valor) e as alças quadradas (tangentes de entrada/saída).')}</div>
    </div>
  );
}
