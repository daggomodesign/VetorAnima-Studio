// Operações booleanas entre caminhos (união, diferença, interseção, exclusão) via polygon-clipping.
import polygonClipping from 'polygon-clipping';
import type { PathData } from '../core/types';
import { flatten, mkPath, rdpClosed } from './geom';

export type BoolOp = 'union' | 'difference' | 'intersection' | 'xor';

/** Todos os caminhos têm de estar no mesmo espaço de coordenadas. Devolve contornos (1.º = exterior; restantes = buracos/ilhas). */
export function booleanOp(op: BoolOp, paths: PathData[], tol = 0.25): PathData[] {
  const polys = paths.filter((p) => p.n.length > 2).map((p) => {
    const pts = flatten({ ...p, closed: true }, 3);
    return [pts as [number, number][]] as any;
  });
  if (polys.length < 2) return polys.length ? [paths[0]] : [];
  const res: any[] = (polygonClipping as any)[op](polys[0], ...polys.slice(1));
  const out: PathData[] = [];
  for (const poly of res) for (const ring of poly) {
    let pts: [number, number][] = ring.slice(0, -1);
    pts = rdpClosed(pts, tol);
    if (pts.length >= 3) out.push(mkPath(pts, true));
  }
  return out;
}
