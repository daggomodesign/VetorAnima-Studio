// Caixas delimitadoras calculadas a partir da geometria (sem DOM).
import type { R } from '../core/types';
import { ap, flatten, pathBBox } from './geom';
export interface Box { x0: number; y0: number; x1: number; y1: number }
const un = (a: Box | null, b: Box | null): Box | null => (!a ? b : !b ? a : { x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) });
/** caixa na geometria local do objeto (antes da matriz local) */
export function localBox(r: R): Box | null {
  const { o, p } = r;
  let b: Box | null = null;
  switch (o.type) {
    case 'rect': case 'image': b = { x0: -p.w / 2, y0: -p.h / 2, x1: p.w / 2, y1: p.h / 2 }; break;
    case 'ellipse': b = { x0: -p.rx, y0: -p.ry, x1: p.rx, y1: p.ry }; break;
    case 'polygon': case 'star': b = { x0: -p.radius, y0: -p.radius, x1: p.radius, y1: p.radius }; break;
    case 'path': { const pd = p.shape ?? o.d.path; if (pd.n.length) { const q = pathBBox(pd); b = { x0: q.x, y0: q.y, x1: q.x1, y1: q.y1 }; for (const s of o.d.sub || []) { const t = pathBBox(s); b = un(b, { x0: t.x, y0: t.y, x1: t.x1, y1: t.y1 }); } } break; }
    case 'text': { const n = String(o.d.text?.text ?? '').split('\n'), w = Math.max(...n.map((l) => l.length)) * p.fontSize * 0.55, a = o.d.text?.anchor; b = { x0: a === 'start' ? 0 : a === 'end' ? -w : -w / 2, y0: -p.fontSize * 0.85, x1: a === 'start' ? w : a === 'end' ? 0 : w / 2, y1: p.fontSize * (0.25 + 1.15 * (n.length - 1)) }; break; }
    case 'face': b = { x0: -34, y0: -34, x1: 34, y1: 32 }; break;
    case 'ctrl': b = { x0: -9, y0: -9, x1: 9, y1: 9 }; break;
    case 'bone': b = null; break;
  }
  for (const k of r.kids) { const kb = localBox(k); if (kb) { const c = corners(kb).map(([x, y]) => ap(k.lm, x, y)); b = un(b, { x0: Math.min(...c.map((q) => q[0])), y0: Math.min(...c.map((q) => q[1])), x1: Math.max(...c.map((q) => q[0])), y1: Math.max(...c.map((q) => q[1])) }); } }
  return b;
}
export const corners = (b: Box): [number, number][] => [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]];
export function worldCorners(r: R): [number, number][] | null { const b = localBox(r); return b ? corners(b).map(([x, y]) => ap(r.m, x, y)) : null; }
export function worldAABB(r: R): Box | null {
  const c = worldCorners(r); if (!c) return null;
  return { x0: Math.min(...c.map((q) => q[0])), y0: Math.min(...c.map((q) => q[1])), x1: Math.max(...c.map((q) => q[0])), y1: Math.max(...c.map((q) => q[1])) };
}
export const unionBox = un;
void flatten;
