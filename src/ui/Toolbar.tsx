import { useApp, type Mode, type ToolId } from '../core/store';
import { IBtn } from './widgets';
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

export default function Toolbar() {
  const S = useApp(); const groups=MODE_GROUPS[S.mode]; const fav = S.settings.favTools.filter(id=>groups.some(i=>GROUPS[i].includes(id)) && !groups.some(i=>(GROUPS[i].includes(S.tool)?S.tool:lastVariant[i]??GROUPS[i][0])===id));
  const set = (id: ToolId) => { S.set({tool:id,precision:false}); };
  return (
    <div className="bar bottom" style={{ overflowX: 'auto', flexWrap: 'nowrap', borderTop: '1px solid var(--line)', borderBottom: 0 }} role="toolbar" aria-label={t('Ferramentas')}>
      {fav.map((id) => <IBtn key={'f' + id} icon={TOOLS[id].icon} label={t(TOOLS[id].label)} fam={TOOLS[id].fam} on={S.tool === id} onClick={() => set(id)} dot />)}
      <div style={{ width: 1, height: 24, background: 'var(--line)', flex: 'none' }} />
      {MODE_GROUPS[S.mode].map((gi) => {
        const g = GROUPS[gi]; const cur = g.includes(S.tool) ? S.tool : lastVariant[gi] ?? g[0];
        const open = (p: { x: number; y: number }) => S.set({ menu: { x: p.x, y: p.y, items: [...g.map((id) => ({ label: t(TOOLS[id].label), run: () => { lastVariant[gi] = id; set(id); } })), ...g.map((id) => ({ label: (fav.includes(id) ? '★ ' : '☆ ') + t('Favorito: ') + t(TOOLS[id].label), run: () => S.setSettings({ favTools: fav.includes(id) ? fav.filter((x) => x !== id) : [...fav, id] }) }))] } });
        return <IBtn key={gi} icon={TOOLS[cur].icon} label={t(TOOLS[cur].label) + (g.length > 1 ? ' — ' + t('pressão longa: variantes') : '')} fam={TOOLS[cur].fam} on={g.includes(S.tool)} onClick={e => { if(g.length>1&&cur===S.tool)return open({x:e.clientX,y:e.clientY});lastVariant[gi] = cur; set(cur); }} onLong={open} dot={g.length > 1} />;
      })}
    </div>
  );
}
