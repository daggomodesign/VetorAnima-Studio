// Controle «Giro 360°» sobre o palco para rigs de giro 2.5D (ex.: modelo Faísca 360°).
import { useMemo, useRef, useState } from 'react';
import { useApp } from '../core/store';
import { objOf, shotOf } from '../core/ops';
import { previewShot, turnRootOf, TURN_VIEWS } from '../engine/scene';
import { setKey } from '../engine/anim';
import type { InterpT, Project } from '../core/types';
import { Ic } from './Icons';
import { t } from '../i18n';

const norm = (v: number) => ((Math.round(v) % 360) + 360) % 360;
const SPIN = 48; // quadros do giro completo inserido pelo menu

export default function TurnBar() {
  const s = useApp(); const sh = s.shot(); const fps = s.project!.fps;
  const rigs = useMemo(() => sh.objects.filter((o) => o.d.turn), [sh.objects]);
  const [open, setOpen] = useState(() => { try { return localStorage.getItem('va-turnbar') !== '0'; } catch { return true; } });
  const drag = useRef(false);
  if (!rigs.length || s.zen) return null;
  const id = turnRootOf(sh, s.sel[0]) ?? rigs[0].id, rig = objOf(sh, id)!;
  const rp = previewShot(sh, s.frame, fps).byId.get(id)?.p ?? rig.p;
  const cur = Number(rp.turn) || 0, ex = Math.round(Number(rp.expr) || 0), names: string[] = rig.d.turn?.ex ?? [];
  const keyed = !!sh.tracks[id]?.turn?.k.some((k) => k.f === s.frame);
  const animated = !!sh.tracks[id]?.turn?.k.length;
  const toggle = (v: boolean) => { setOpen(v); try { localStorage.setItem('va-turnbar', v ? '1' : '0'); } catch { /* sem armazenamento */ } };
  /** Com chaves na trilha ou Auto ligado grava no quadro atual; senão muda o valor fixo. */
  const writer = (prop: 'turn' | 'expr', v: number, force = false) => (p: Project) => {
    const shot = shotOf(p, sh.id), o = objOf(shot, id); if (!o) return;
    const f = s.frame, hold = prop === 'expr';
    if (force || shot.tracks[id]?.[prop]?.k.length || s.settings.autoKey) {
      const track = ((shot.tracks[id] ??= {})[prop] ??= { k: [] });
      if (!track.k.length && f > 0) setKey(track, 0, Number(o.p[prop]) || 0, hold ? 'hold' : (s.settings.interp as InterpT));
      setKey(track, f, v, hold ? 'hold' : track.k.some((k) => k.f === f) ? undefined : (s.settings.interp as InterpT));
    } else o.p[prop] = v;
  };
  // caminho mais curto a partir do ângulo atual (evita voltas inteiras ao gravar chaves)
  const unwrap = (deg: number) => cur + ((((deg - cur) % 360) + 540) % 360 - 180);
  const finish = () => { if (drag.current) { drag.current = false; s.end(t('Giro 360°')); } };
  const turnTo = (deg: number) => {
    const v = unwrap(deg);
    if (drag.current) s.live(writer('turn', v)); else s.mutate(t('Giro 360°'), writer('turn', v));
  };
  const record = () => s.mutate(t('Chave de giro') + ' · ' + (s.frame + 1), (p) => { writer('turn', cur, true)(p); writer('expr', ex, true)(p); });
  const menu = (e: React.MouseEvent) => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect(), f = s.frame;
    s.set({ menu: { x: r.left - 160, y: r.top - 120, items: [
      { label: t('Inserir giro completo (2 s) a partir de Q{n}', { n: f + 1 }), run: () => s.mutate(t('Giro completo'), (p) => {
        const shot = shotOf(p, sh.id), o = objOf(shot, id); if (!o) return;
        const track = ((shot.tracks[id] ??= {}).turn ??= { k: [] }), end = Math.min(shot.dur - 1, f + SPIN);
        if (end <= f) return;
        track.k = track.k.filter((k) => k.f <= f || k.f > end).map((k) => (k.f > end ? { ...k, v: Number(k.v) + 360 } : k));
        if (!track.k.length && f > 0) setKey(track, 0, cur, 'easeInOut');
        setKey(track, f, cur, 'easeInOut'); setKey(track, end, cur + 360, 'easeInOut');
      }) },
      { label: t('Apagar animação de giro e expressões'), danger: true, run: () => s.mutate(t('Apagar giro'), (p) => {
        const shot = shotOf(p, sh.id), o = objOf(shot, id); if (!o) return; o.p.turn = norm(cur); o.p.expr = ex;
        if (shot.tracks[id]) { delete shot.tracks[id].turn; delete shot.tracks[id].expr; }
      }) },
    ] } });
  };
  if (!open) return <button className="turnPill" aria-label={t('Mostrar controle de giro 360°')} title={t('Giro 360°')} onClick={() => toggle(true)}><Ic n="turn" s={16} /> {norm(cur)}°</button>;
  const view = TURN_VIEWS.find(([a]) => a === norm(cur));
  return (
    <div className="turnBar" role="group" aria-label={t('Giro 360°') + ' · ' + rig.name}>
      <div className="turnRow">
        <span className="turnIcon" title={t('Giro 2.5D: vistas desenhadas com paralaxe, não 3D verdadeiro')}><Ic n="turn" s={17} /></span>
        <input type="range" min={0} max={360} step={1} value={norm(cur)} aria-label={t('Ângulo de giro (0° a 360°)')} aria-valuetext={`${norm(cur)}°`}
          onPointerDown={() => { if (!drag.current) { drag.current = true; s.set({ playing: false }); s.begin(); } }}
          onChange={(e) => turnTo(+e.target.value)} onPointerUp={finish} onPointerCancel={finish} onTouchEnd={finish} onMouseUp={finish} onKeyUp={finish} onBlur={finish} />
        <output className="turnVal" aria-live="off">{norm(cur)}°</output>
        <button className={'ib sm' + (keyed ? ' on' : '')} style={{ ['--fam' as any]: 'var(--c-cam)' }} aria-label={t('Gravar giro e expressão no quadro {n}', { n: s.frame + 1 })} title={animated ? t('Chave no quadro atual') : t('Gravar chave para animar o giro')} onClick={record}><Ic n={keyed ? 'key' : 'keyadd'} s={18} /></button>
        <button className="ib sm" aria-label={t('Mais ações de giro')} onClick={menu}><Ic n="more" s={18} /></button>
        <button className="ib sm" aria-label={t('Recolher controle de giro')} onClick={() => toggle(false)}><Ic n="chevD" s={18} /></button>
      </div>
      <div className="turnRow">
        <select className="inp" aria-label={t('Vista')} value={view ? String(view[0]) : ''} onChange={(e) => { if (e.target.value !== '') { s.set({ playing: false }); turnTo(+e.target.value); } }}>
          {!view && <option value="">{t('Vista personalizada')} · {norm(cur)}°</option>}
          {TURN_VIEWS.map(([a, n]) => <option key={a} value={a}>{t(n)} · {a}°</option>)}
        </select>
        {names.length > 0 && <select className="inp" aria-label={t('Expressão')} value={ex} onChange={(e) => { s.set({ playing: false }); s.mutate(t('Expressão'), writer('expr', +e.target.value)); }}>
          {names.map((n, i) => <option key={i} value={i}>{t(n)}</option>)}
        </select>}
      </div>
    </div>
  );
}
