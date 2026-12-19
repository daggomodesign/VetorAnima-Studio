// Modelo da Timeline: transforma o plano (objetos + trilhas) numa lista plana de linhas — árvore de camadas estilo Harmony.
import type { InterpT, Obj, ObjType, Shot, Track } from '../core/types';
import type { KeySel } from '../core/ops';
import { t } from '../i18n';

export const ROW = 36; // altura de linha (alvo de toque confortável)
export const HEAD = 30; // altura da régua

export type Filter = 'sel' | 'anim' | 'all';

/** Cada tipo de interpolação tem cor e forma próprias: dá para ler o «como» sem abrir nada. */
export const INTERP_META: Record<InterpT, { label: string; color: string; hint: string }> = {
  linear: { label: 'Linear', color: '#64748b', hint: 'velocidade constante' },
  easeIn: { label: 'Ease in', color: '#d6336c', hint: 'começa devagar' },
  easeOut: { label: 'Ease out', color: '#e8590c', hint: 'termina devagar' },
  easeInOut: { label: 'Ease in/out', color: '#c2255c', hint: 'suave nas duas pontas' },
  bezier: { label: 'Bézier', color: '#7048e8', hint: 'curva personalizada' },
  hold: { label: 'Hold', color: '#f59f00', hint: 'mantém o valor (degrau)' },
  spring: { label: 'Mola', color: '#0ca678', hint: 'oscila e assenta' },
};
export const INTERP_LIST = Object.keys(INTERP_META) as InterpT[];

export const TYPE_ICON: Record<ObjType | 'camera', string> = {
  group: 'folder', path: 'pen', rect: 'rect', ellipse: 'ellipse', polygon: 'polygon', star: 'star', text: 'text', image: 'img', bone: 'bone', ctrl: 'ctrl', face: 'face', camera: 'camera',
};
export const TYPE_NAME: Record<string, string> = {
  group: 'Grupo', path: 'Caminho', rect: 'Retângulo', ellipse: 'Elipse', polygon: 'Polígono', star: 'Estrela', text: 'Texto', image: 'Imagem', bone: 'Osso', ctrl: 'Controlador', face: 'Rosto', camera: 'Câmara',
};

const PROP_ORDER = ['x', 'y', 'rotation', 'scaleX', 'scaleY', 'skewX', 'pathPos', 'opacity', 'fill', 'fill2', 'stroke', 'strokeWidth', 'w', 'h', 'r', 'rx', 'ry', 'radius', 'sides', 'points', 'inner', 'shape', 'reveal', 'blur', 'shadow', 'shadowX', 'shadowY', 'shadowBlur', 'glow', 'distort', 'fontSize', 'tracking', 'eyeOpen', 'lookX', 'lookY', 'brow', 'viseme', 'smile', 'fs', 'zoom'];
const ord = (p: string) => { const i = PROP_ORDER.indexOf(p); return i < 0 ? 999 : i; };
export const orderedProps = (tm: Record<string, Track> | undefined) => (tm ? Object.keys(tm).sort((a, b) => ord(a) - ord(b) || a.localeCompare(b)) : []);

export type Row =
  | { kind: 'audio'; key: string }
  | { kind: 'obj'; key: string; id: string; o: Obj | null; depth: number; open: boolean; expandable: boolean; nKeys: number; nProps: number; nKids: number }
  | { kind: 'prop'; key: string; id: string; prop: string; depth: number; tr: Track };

export interface Built { rows: Row[]; kids: Map<string, Obj[]>; expandable: string[]; total: number; animated: number }

export function buildRows(shot: Shot, o: { filter: Filter; open: Set<string>; sel: string[]; audio: boolean }): Built {
  const ids = new Set(shot.objects.map((x) => x.id));
  const kids = new Map<string, Obj[]>(); const roots: Obj[] = [];
  for (const ob of shot.objects) { if (ob.parent && ids.has(ob.parent)) { const l = kids.get(ob.parent); if (l) l.push(ob); else kids.set(ob.parent, [ob]); } else roots.push(ob); }
  // topo da pilha primeiro (como no Harmony): inverte a ordem de desenho
  roots.reverse(); for (const l of kids.values()) l.reverse();
  const own = (id: string) => { const t = shot.tracks[id]; return !!t && Object.keys(t).length > 0; };
  const anim = new Map<string, boolean>();
  const animSub = (id: string): boolean => { const m = anim.get(id); if (m !== undefined) return m; anim.set(id, false); let r = own(id); if (!r) for (const c of kids.get(id) ?? []) if (animSub(c.id)) { r = true; break; } anim.set(id, r); return r; };
  let vis: (id: string) => boolean;
  if (o.filter === 'all') vis = () => true;
  else if (o.filter === 'anim') vis = animSub;
  else {
    const set = new Set<string>(); const byId = new Map(shot.objects.map((x) => [x.id, x]));
    const down = (id: string) => { set.add(id); for (const c of kids.get(id) ?? []) down(c.id); };
    for (const id of o.sel) { let p = byId.get(id); if (!p) continue; down(id); while (p?.parent) { set.add(p.parent); p = byId.get(p.parent); } }
    vis = (id) => set.has(id);
  }
  const rows: Row[] = []; const expandable: string[] = [];
  if (o.audio) rows.push({ kind: 'audio', key: 'audio' });
  const count = (id: string) => { const t = shot.tracks[id]; let n = 0; if (t) for (const p in t) n += t[p].k.length; return n; };
  const emit = (id: string, ob: Obj | null, depth: number, children: Obj[]) => {
    const props = orderedProps(shot.tracks[id]), exp = props.length > 0 || children.length > 0, open = exp && o.open.has(id);
    if (exp) expandable.push(id);
    rows.push({ kind: 'obj', key: id, id, o: ob, depth, open, expandable: exp, nKeys: count(id), nProps: props.length, nKids: children.length });
    if (open) {
      for (const p of props) rows.push({ kind: 'prop', key: id + '|' + p, id, prop: p, depth: depth + 1, tr: shot.tracks[id][p] });
      for (const c of children) emit(c.id, c, depth + 1, (kids.get(c.id) ?? []).filter((x) => vis(x.id)));
    }
  };
  if (shot.tracks.camera && Object.keys(shot.tracks.camera).length) emit('camera', null, 0, []);
  for (const r of roots) if (vis(r.id)) emit(r.id, r, 0, (kids.get(r.id) ?? []).filter((x) => vis(x.id)));
  let animated = 0; for (const ob of shot.objects) if (own(ob.id)) animated++;
  return { rows, kids, expandable, total: shot.objects.length, animated };
}

export interface Cell { f: number; sels: KeySel[]; kind: 'prop' | 'own' | 'desc'; i?: InterpT }

/** Chaves de uma linha. Linha de objeto fechada agrega também as chaves dos descendentes («desc»). */
export function rowCells(shot: Shot, row: Row, kids: Map<string, Obj[]>): Cell[] {
  if (row.kind === 'prop') return row.tr.k.map((k) => ({ f: k.f, sels: [{ id: row.id, prop: row.prop, f: k.f }], kind: 'prop' as const, i: k.i }));
  if (row.kind !== 'obj') return [];
  const m = new Map<number, Cell>();
  const add = (id: string, kind: 'own' | 'desc') => {
    const t = shot.tracks[id]; if (!t) return;
    for (const p in t) for (const k of t[p].k) { let c = m.get(k.f); if (!c) m.set(k.f, (c = { f: k.f, sels: [], kind })); else if (kind === 'own') c.kind = 'own'; c.sels.push({ id, prop: p, f: k.f }); }
  };
  add(row.id, 'own');
  if (!row.open) { const walk = (id: string) => { for (const c of kids.get(id) ?? []) { add(c.id, 'desc'); walk(c.id); } }; walk(row.id); }
  return [...m.values()].sort((a, b) => a.f - b.f);
}

export const keyId = (s: KeySel) => s.id + '|' + s.prop + '|' + s.f;
export const ancestorsOf = (shot: Shot, id: string): string[] => { const out: string[] = []; const by = new Map(shot.objects.map((x) => [x.id, x])); let o = by.get(id); while (o?.parent) { out.push(o.parent); o = by.get(o.parent); } return out; };
export const fmtVal = (v: any): string => (typeof v === 'number' ? String(Math.round(v * 100) / 100) : typeof v === 'string' ? v : v && v.n ? `forma (${v.n.length} nós)` : '—');

export const PROP_LABEL: Record<string, string> = { x: 'Posição X', y: 'Posição Y', rotation: 'Rotação', scaleX: 'Escala X', scaleY: 'Escala Y', skewX: 'Inclinação', opacity: 'Opacidade', fill: 'Preenchimento', fill2: 'Preench. 2', stroke: 'Contorno', strokeWidth: 'Espessura', w: 'Largura', h: 'Altura', r: 'Raio', rx: 'Raio X', ry: 'Raio Y', radius: 'Raio', blur: 'Desfoque', shadow: 'Sombra', shadowX: 'Sombra X', shadowY: 'Sombra Y', shadowBlur: 'Sombra desf.', glow: 'Brilho', distort: 'Distorção', fontSize: 'Tam. texto', tracking: 'Espaçam.', reveal: 'Revelar', eyeOpen: 'Olhos', lookX: 'Olhar X', lookY: 'Olhar Y', brow: 'Sobrancelhas', viseme: 'Boca (visema)', smile: 'Sorriso', fs: 'Tam. rosto', shape: 'Forma (morph)', pathPos: 'Posição na trajetória', zoom: 'Zoom', sides: 'Lados', points: 'Pontas', inner: 'Interior', turn: 'Giro 360°', expr: 'Expressão', px: 'Pivô X', py: 'Pivô Y' };
export const propLabel = (p: string) => t(PROP_LABEL[p] ?? p);
