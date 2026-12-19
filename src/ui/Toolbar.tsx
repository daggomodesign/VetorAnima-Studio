import { useApp, type Mode, type ToolId } from '../core/store';
import { useEffect, useRef, useState } from 'react';
import { IBtn } from './widgets';
import { Ic } from './Icons';
import { t } from '../i18n';

export const TOOLS: Record<ToolId, { icon: string; label: string; fam: string; key?: string }> = {
  select: { icon: 'select', label: 'Seleção (V)', fam: 'select', key: 'v' }, marquee: { icon: 'marquee', label: 'Seleção por caixa', fam: 'select' }, lasso: { icon: 'lasso', label: 'Laço', fam: 'select' },
  rect: { icon: 'rect', label: 'Retângulo (R)', fam: 'shape', key: 'r' }, ellipse: { icon: 'ellipse', label: 'Elipse (E)', fam: 'shape', key: 'e' }, polygon: { icon: 'polygon', label: 'Polígono', fam: 'shape' }, star: { icon: 'star', label: 'Estrela', fam: 'shape' }, line: { icon: 'line', label: 'Linha (L)', fam: 'shape', key: 'l' },
  pen: { icon: 'pen', label: 'Caneta Bézier (P)', fam: 'draw', key: 'p' }, brush: { icon: 'brush', label: 'Pincel vetorial (B)', fam: 'draw', key: 'b' }, ink: { icon: 'ink', label: 'Tinta (pressão/afunilamento)', fam: 'draw' },
  node: { icon: 'node', label: 'Edição de nós (N)', fam: 'draw', key: 'n' }, text: { icon: 'text', label: 'Texto (T)', fam: 'text', key: 't' }, eyedrop: { icon: 'eyedrop', label: 'Conta-gotas (I)', fam: 'util', key: 'i' },
  bone: { icon: 'bone', label: 'Osso', fam: 'rig' }, ctrl: { icon: 'ctrl', label: 'Controlador', fam: 'rig' }, pivot: { icon: 'pivot', label: 'Pivô', fam: 'rig' },
  camera: { icon: 'camera', label: 'Câmara (C)', fam: 'cam', key: 'c' }, hand: { icon: 'hand', label: 'Mão / mover vista (H)', fam: 'util', key: 'h' },
};
const GROUPS: ToolId[][] = [['select', 'marquee', 'lasso'], ['rect', 'ellipse', 'polygon', 'star', 'line'], ['pen', 'brush', 'ink'], ['node'], ['text'], ['eyedrop'], ['bone', 'ctrl', 'pivot'], ['camera'], ['hand']];
const MODE_GROUPS: Record<Mode, number[]> = { draw: [0, 1, 2, 3, 4, 5, 8], rig: [0, 6, 3, 8], anim: [0, 6, 7, 8], curves: [0, 8], compose: [0, 1, 4, 7, 8], chars: [0, 6, 3, 8] };
const lastVariant: Record<number, ToolId> = {};

type Fly = { gi: number; left: number; bottom: number };
/** Variantes da ferramenta: faixa compacta de ícones junto à barra, fácil de fechar e sem cobrir o desenho. */
function ToolFlyout({ fly, cur, fav, close, pick, toggleFav }: { fly: Fly; cur: ToolId; fav: ToolId[]; close: () => void; pick: (id: ToolId) => void; toggleFav: (id: ToolId) => void }) {
  const ref = useRef<HTMLDivElement>(null); const g = GROUPS[fly.gi];
  useEffect(() => {
    const out = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    const t0 = setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
    addEventListener('keydown', key, true); addEventListener('resize', close);
    (ref.current?.querySelector('[aria-checked=true]') as HTMLElement | null)?.focus({ preventScroll: true });
    return () => { clearTimeout(t0); document.removeEventListener('pointerdown', out, true); removeEventListener('keydown', key, true); removeEventListener('resize', close); };
  }, [close]);
  const w = g.length * 40 + 86, left = Math.max(6, Math.min(innerWidth - w - 6, fly.left - 20));
  return (
    <div ref={ref} className="toolFly" role="menu" aria-label={t('Variantes da ferramenta')} style={{ left, bottom: fly.bottom }}>
      {g.map((id) => <button key={id} role="menuitemradio" aria-checked={id === cur} className={'ib' + (id === cur ? ' on' : '')} style={{ ['--fam' as any]: `var(--c-${TOOLS[id].fam})` }} aria-label={t(TOOLS[id].label)} title={t(TOOLS[id].label)} onClick={() => pick(id)}><Ic n={TOOLS[id].icon} s={19} />{fav.includes(id) && <i className="favDot" aria-hidden="true">★</i>}</button>)}
      <span className="flySep" />
      <button className="ib" role="menuitemcheckbox" aria-checked={fav.includes(cur)} aria-label={(fav.includes(cur) ? t('Remover dos favoritos: ') : t('Adicionar aos favoritos: ')) + t(TOOLS[cur].label)} title={t('Favorito')} onClick={() => toggleFav(cur)}><span style={{ fontSize: 17, lineHeight: 1 }}>{fav.includes(cur) ? '★' : '☆'}</span></button>
      <button className="ib" aria-label={t('Fechar variantes')} title={t('Fechar')} onClick={close}><Ic n="close" s={16} /></button>
    </div>
  );
}

export default function Toolbar() {
  const S = useApp(); const groups=MODE_GROUPS[S.mode]; const fav = S.settings.favTools.filter(id=>groups.some(i=>GROUPS[i].includes(id)) && !groups.some(i=>(GROUPS[i].includes(S.tool)?S.tool:lastVariant[i]??GROUPS[i][0])===id));
  const [fly, setFly] = useState<Fly | null>(null);
  const set = (id: ToolId) => { S.set({tool:id,precision:false}); };
  const closeFly = useRef(() => setFly(null)).current;
  useEffect(() => { setFly(null); }, [S.mode]);
  return (
    <div className="bar bottom" style={{ overflowX: 'auto', flexWrap: 'nowrap', borderTop: '1px solid var(--line)', borderBottom: 0 }} role="toolbar" aria-label={t('Ferramentas')} onScroll={() => fly && setFly(null)}>
      {fav.map((id) => <IBtn key={'f' + id} icon={TOOLS[id].icon} label={t(TOOLS[id].label)} fam={TOOLS[id].fam} on={S.tool === id} onClick={() => set(id)} dot />)}
      <div style={{ width: 1, height: 24, background: 'var(--line)', flex: 'none' }} />
      {MODE_GROUPS[S.mode].map((gi) => {
        const g = GROUPS[gi]; const cur = g.includes(S.tool) ? S.tool : lastVariant[gi] ?? g[0];
        const open = () => { const b = document.querySelector(`[data-tool-group="${gi}"] .ib`)?.getBoundingClientRect(); if (!b) return; setFly((v) => v?.gi === gi ? null : { gi, left: b.left, bottom: Math.max(6, innerHeight - b.top + 6) }); };
        return <span key={gi} data-tool-group={gi} style={{ display: 'contents' }}><IBtn icon={TOOLS[cur].icon} label={t(TOOLS[cur].label) + (g.length > 1 ? ' — ' + t('pressão longa: variantes') : '')} fam={TOOLS[cur].fam} on={g.includes(S.tool)} className={g.length > 1 ? 'hasVariants' : undefined} onClick={() => { if(g.length>1&&cur===S.tool)return open();lastVariant[gi] = cur; set(cur); setFly(null); }} onLong={open} dot={g.length > 1} /></span>;
      })}
      {fly && <ToolFlyout fly={fly} cur={GROUPS[fly.gi].includes(S.tool) ? S.tool : lastVariant[fly.gi] ?? GROUPS[fly.gi][0]} fav={S.settings.favTools} close={closeFly}
        pick={(id) => { lastVariant[fly.gi] = id; set(id); setFly(null); }}
        toggleFav={(id) => { const all = S.settings.favTools; S.setSettings({ favTools: all.includes(id) ? all.filter((x) => x !== id) : [...all, id] }); }} />}
    </div>
  );
}
