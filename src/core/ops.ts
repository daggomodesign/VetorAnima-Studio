// Operações de edição sobre o projeto (funcionam sobre drafts do immer). Nenhuma depende da interface.
import type { Evald, IKC, InterpT, LibItem, Obj, ObjType, PathData, Project, Shot, Track } from './types';
import { setKey, sortKeys } from '../engine/anim';
import { cloneObjects, descendants, evalShot, newObj, shapeToPath } from '../engine/scene';
import { I, apv, ap, decompose, inv, localMat, mul, recenterPath, transformPath, flatten } from '../engine/geom';
import { booleanOp, type BoolOp } from '../engine/boolean';
import { clone, uid } from './util';

export const NON_ANIM = new Set(['px', 'py']);
export const shotOf = (p: Project, id: string): Shot => {
  for (const sc of p.scenes) for (const s of sc.shots) if (s.id === id) return s;
  return p.scenes[0].shots[0];
};
export const objOf = (s: Shot, id: string) => s.objects.find((o) => o.id === id);

/** Ao remover a expressão, incorpora o deslocamento aos valores ordinários. */
export function clearTrackExpression(shot: Shot, id: string, prop: string) {
  const tr = shot.tracks[id]?.[prop];
  if (!tr) return;
  const off = Number.isFinite(tr.exprOffset) ? tr.exprOffset! : 0;
  const base: any = id === 'camera' ? shot.cam : objOf(shot, id)?.p;
  if (base && typeof base[prop] === 'number') base[prop] += off;
  for (const key of tr.k) if (typeof key.v === 'number') key.v += off;
  delete tr.expr;
  delete tr.exprOffset;
}

export function setProp(shot: Shot, id: string, prop: string, value: any, frame: number, autoKey = false, interp: InterpT = 'easeInOut') {
  const camera = id === 'camera';
  const base: any = camera ? shot.cam : objOf(shot, id)?.p;
  if (!base) return;
  const tr = shot.tracks[id]?.[prop];
  if (!NON_ANIM.has(prop) && (tr || autoKey)) {
    const t = ((shot.tracks[id] ??= {})[prop] ??= { k: [] });
    if (!t.k.length && !tr) { /* primeira chave: fixa também o valor base */ }
    setKey(t, frame, value, interp);
  } else base[prop] = value;
}
export function toggleKey(shot: Shot, id: string, prop: string, frame: number, current: any, interp: InterpT = 'easeInOut') {
  const t = (shot.tracks[id] ??= {});
  const tr = t[prop];
  if (tr?.k.some((k) => k.f === frame)) { tr.k = tr.k.filter((k) => k.f !== frame); if (!tr.k.length && !tr.expr) delete t[prop]; }
  else setKey((t[prop] ??= { k: [] }), frame, current, interp);
}
export function addObj(shot: Shot, o: Obj) {
  if (o.parent) {
    const last = descendants(shot, o.parent).pop() ?? objOf(shot, o.parent);
    const idx = last ? shot.objects.indexOf(last) + 1 : shot.objects.length;
    shot.objects.splice(idx, 0, o);
  } else shot.objects.push(o);
  return o;
}
export function deleteObjs(shot: Shot, ids: string[]) {
  const kill = new Set<string>();
  for (const id of ids) { kill.add(id); descendants(shot, id).forEach((o) => kill.add(o.id)); }
  shot.objects = shot.objects.filter((o) => !kill.has(o.id));
  for (const id of kill) delete shot.tracks[id];
  shot.ik = shot.ik.filter((c) => !kill.has(c.upper) && !kill.has(c.lower) && !kill.has(c.target));
  for (const o of shot.objects) { if (o.d.follow && kill.has(o.d.follow)) delete o.d.follow; if (o.d.text?.onPath && kill.has(o.d.text.onPath)) o.d.text.onPath = ''; }
}
export function topLevel(shot: Shot, ids: string[]) {
  const set = new Set(ids);
  return ids.filter((id) => { let o = objOf(shot, id); while (o?.parent) { if (set.has(o.parent)) return false; o = objOf(shot, o.parent); } return true; });
}
export function duplicateObjs(shot: Shot, ids: string[], offset = 24): string[] {
  const out: string[] = [];
  for (const id of topLevel(shot, ids)) {
    const src = objOf(shot, id)!;
    const all = [src, ...descendants(shot, id)];
    const c = cloneObjects(all, shot.tracks, shot.ik);
    const root = c.objects[0]; root.parent = src.parent; root.name = src.name + ' cópia';
    // Expressões transformam o valor de entrada: o offset deve vir depois delas.
    // Apenas a raiz é deslocada; descendentes mantêm coordenadas locais.
    const rt = c.tracks[root.id];
    for (const k of ['x', 'y']) {
      const tr = rt?.[k];
      if (tr?.expr) {
        if (offset) tr.exprOffset = (Number.isFinite(tr.exprOffset) ? tr.exprOffset! : 0) + offset;
      } else {
        if (typeof root.p[k] === 'number') root.p[k] += offset;
        for (const kk of tr?.k ?? []) if (typeof kk.v === 'number') kk.v += offset;
      }
    }
    const at = shot.objects.indexOf(all[all.length - 1]) + 1;
    shot.objects.splice(at, 0, ...c.objects);
    Object.assign(shot.tracks, c.tracks); shot.ik.push(...c.ik);
    out.push(root.id);
  }
  return out;
}
export function groupObjs(shot: Shot, ids: string[], name = 'Grupo'): string | null {
  const tl = topLevel(shot, ids);
  if (!tl.length) return null;
  const first = objOf(shot, tl[0])!;
  const g = newObj('group', name, {}, {}, first.parent);
  const idx = Math.max(...tl.map((id) => shot.objects.findIndex((o) => o.id === id)));
  shot.objects.splice(idx + 1, 0, g);
  // first.parent changes as soon as the first sibling joins the group.
  for (const id of tl) { const o = objOf(shot, id)!; if (o.parent === g.parent) o.parent = g.id; }
  return g.id;
}
export function ungroup(shot: Shot, id: string): string[] {
  const g = objOf(shot, id);
  if (!g || (g.type !== 'group' && g.type !== 'bone')) return [];
  const gm = localMat(g.p), kids = shot.objects.filter((o) => o.parent === id);
  for (const k of kids) {
    const dc = decompose(mul(gm, localMat(k.p)));
    Object.assign(k.p, { x: dc.x, y: dc.y, rotation: dc.rotation, scaleX: dc.scaleX, scaleY: dc.scaleY, skewX: dc.skewX, px: 0, py: 0 });
    k.parent = g.parent;
  }
  shot.objects = shot.objects.filter((o) => o.id !== id); delete shot.tracks[id];
  return kids.map((k) => k.id);
}
export function reorder(shot: Shot, id: string, dir: 1 | -1 | 'top' | 'bottom') {
  const o = objOf(shot, id)!;
  const sib = shot.objects.filter((x) => x.parent === o.parent);
  const i = sib.indexOf(o);
  let j = dir === 'top' ? sib.length - 1 : dir === 'bottom' ? 0 : i + dir;
  if (j < 0 || j >= sib.length || j === i) return;
  const target = sib[j];
  const a = shot.objects.indexOf(o), b = shot.objects.indexOf(target);
  shot.objects.splice(a, 1);
  const nb = shot.objects.indexOf(target);
  shot.objects.splice(dir === -1 || dir === 'bottom' ? nb : nb + 1, 0, o);
  void b;
}
/** muda o pai preservando a posição visual (usa o quadro atual) */
export function reparent(shot: Shot, fps: number, frame: number, id: string, newParent: string | null) {
  const ev = evalShot(shot, frame, fps), r = ev.byId.get(id), o = objOf(shot, id);
  if (!r || !o || o.parent === newParent) return;
  if (newParent === id || descendants(shot, id).some((d) => d.id === newParent)) return;
  const pm = newParent ? ev.byId.get(newParent)?.m ?? I : I;
  const dc = decompose(mul(inv(pm), r.m));
  const pv = [r.p.px || 0, r.p.py || 0];
  void pv;
  Object.assign(o.p, { x: dc.x, y: dc.y, rotation: dc.rotation, scaleX: dc.scaleX, scaleY: dc.scaleY, skewX: dc.skewX, px: 0, py: 0 });
  // r.m inclui -pivot, por isso px,py passam a 0 e x,y a posição da origem
  o.parent = newParent;
  // move para depois do novo pai
  shot.objects = shot.objects.filter((x) => x.id !== id);
  const anchor = newParent ? descendants(shot, newParent).pop() ?? objOf(shot, newParent) : null;
  shot.objects.splice(anchor ? shot.objects.indexOf(anchor) + 1 : shot.objects.length, 0, o);
  for (const k of ['x', 'y', 'rotation', 'scaleX', 'scaleY']) delete shot.tracks[id]?.[k];
}
export function toPath(shot: Shot, id: string) {
  const o = objOf(shot, id);
  if (!o || o.type === 'path' || !['rect', 'ellipse', 'polygon', 'star'].includes(o.type)) return;
  o.d.path = shapeToPath(o.type, o.p); o.type = 'path';
  for (const k of ['w', 'h', 'r', 'rx', 'ry', 'radius', 'sides', 'inner', 'points']) delete o.p[k];
  if (!(o.p.strokeWidth > 0)) o.p.strokeWidth = 0;
}
export function setPath(shot: Shot, id: string, pd: PathData, frame: number) {
  const o = objOf(shot, id)!;
  if (shot.tracks[id]?.shape) setKey(shot.tracks[id].shape, frame, clone(pd), 'linear'); else o.d.path = pd;
}
export function pathOf(ev: Evald, id: string): PathData | null {
  const r = ev.byId.get(id); if (!r || r.o.type !== 'path') return null;
  return r.p.shape ?? r.o.d.path;
}
export function booleanObjs(shot: Shot, fps: number, frame: number, ids: string[], op: BoolOp): string | null {
  const ev = evalShot(shot, frame, fps);
  const items = ids.map((i) => ev.byId.get(i)).filter((r): r is NonNullable<typeof r> => !!r && ['rect', 'ellipse', 'polygon', 'star', 'path'].includes(r.o.type));
  if (items.length < 2) return null;
  const order = items.sort((a, b) => shot.objects.indexOf(a.o) - shot.objects.indexOf(b.o));
  const paths = order.map((r) => transformPath(r.o.type === 'path' ? r.p.shape ?? r.o.d.path : shapeToPath(r.o.type, r.p), r.m));
  const res = booleanOp(op, paths);
  if (!res.length) return null;
  const base = order[0].o, no = newObj('path', `${op === 'union' ? 'União' : op === 'difference' ? 'Diferença' : op === 'intersection' ? 'Interseção' : 'Exclusão'}`, { ...base.p, x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, px: 0, py: 0 }, { ...clone(base.d) }, base.parent ? null : null);
  const { path, cx, cy } = recenterPath(res[0]);
  no.d.path = path; no.p.x = cx; no.p.y = cy;
  if (res.length > 1) { no.d.sub = res.slice(1).map((q) => ({ ...q, n: q.n.map((k) => ({ ...k, x: k.x - cx, y: k.y - cy })) })); no.d.evenodd = true; } else { delete no.d.sub; delete no.d.evenodd; }
  if (!(no.p.strokeWidth > 0)) no.p.strokeWidth = 0;
  no.p.fill = typeof base.p.fill === 'string' ? base.p.fill : '#4f8cff';
  for (const r of order) { r.o.visible = false; const t = objOf(shot, r.o.id)!; t.visible = false; t.name += ' (fonte)'; }
  shot.objects.push(no);
  return no.id;
}
export function flipObjs(shot: Shot, ids: string[], axis: 'h' | 'v', frame: number, auto: boolean) {
  for (const id of ids) { const o = objOf(shot, id); if (!o) continue; const k = axis === 'h' ? 'scaleX' : 'scaleY'; setProp(shot, id, k, -(o.p[k] ?? 1), frame, auto); }
}
export function mirrorCopy(shot: Shot, ids: string[], cx: number): string[] {
  const dup = duplicateObjs(shot, ids, 0);
  for (const id of dup) { const o = objOf(shot, id)!; if (o.parent) continue; o.p.x = 2 * cx - o.p.x; o.p.scaleX = -o.p.scaleX; o.p.rotation = -o.p.rotation; o.name = o.name.replace(' cópia', ' (espelho)'); }
  return dup;
}
/** alinhamento/distribuição com caixas AABB em coordenadas de cena */
export type Box = { x0: number; y0: number; x1: number; y1: number };
export function alignObjs(shot: Shot, ev: Evald, boxes: Record<string, Box>, how: string, frame: number, auto: boolean, stage?: Box) {
  const ids = Object.keys(boxes);
  const all = ids.map((i) => boxes[i]);
  const ref: Box = stage && ids.length === 1 ? stage : { x0: Math.min(...all.map((b) => b.x0)), y0: Math.min(...all.map((b) => b.y0)), x1: Math.max(...all.map((b) => b.x1)), y1: Math.max(...all.map((b) => b.y1)) };
  const move = (id: string, dx: number, dy: number) => {
    const r = ev.byId.get(id)!, pm = r.o.parent ? ev.byId.get(r.o.parent)!.m : I, d = apv(inv(pm), dx, dy);
    setProp(shot, id, 'x', r.p.x + d[0], frame, auto); setProp(shot, id, 'y', r.p.y + d[1], frame, auto);
  };
  if (how.startsWith('dist')) {
    const h = how === 'distH', key = h ? ['x0', 'x1'] as const : ['y0', 'y1'] as const;
    const sorted = [...ids].sort((a, b) => boxes[a][key[0]] - boxes[b][key[0]]);
    if (sorted.length < 3) return;
    const total = boxes[sorted[sorted.length - 1]][key[1]] - boxes[sorted[0]][key[0]], sizes = sorted.reduce((s, i) => s + (boxes[i][key[1]] - boxes[i][key[0]]), 0);
    const gap = (total - sizes) / (sorted.length - 1); let pos = boxes[sorted[0]][key[1]] + gap;
    for (const id of sorted.slice(1, -1)) { const b = boxes[id], w = b[key[1]] - b[key[0]]; move(id, h ? pos - b.x0 : 0, h ? 0 : pos - b.y0); pos += w + gap; }
    return;
  }
  for (const id of ids) {
    const b = boxes[id];
    const dx = how === 'left' ? ref.x0 - b.x0 : how === 'right' ? ref.x1 - b.x1 : how === 'cx' ? (ref.x0 + ref.x1) / 2 - (b.x0 + b.x1) / 2 : 0;
    const dy = how === 'top' ? ref.y0 - b.y0 : how === 'bottom' ? ref.y1 - b.y1 : how === 'cy' ? (ref.y0 + ref.y1) / 2 - (b.y0 + b.y1) / 2 : 0;
    if (dx || dy) move(id, dx, dy);
  }
}
export function setPivot(shot: Shot, ev: Evald, id: string, sx: number, sy: number) {
  const r = ev.byId.get(id), o = objOf(shot, id); if (!r || !o) return;
  const q = ap(inv(r.m), sx, sy);
  const pv = [o.p.px || 0, o.p.py || 0], L = localMat({ ...o.p, x: 0, y: 0, px: 0, py: 0 });
  const d = apv(L, q[0] - pv[0], q[1] - pv[1]);
  o.p.x = r.p.x + d[0]; o.p.y = r.p.y + d[1]; o.p.px = q[0]; o.p.py = q[1];
}
export function instantiate(shot: Shot, item: LibItem, at: [number, number], parent: string | null, frame0 = 0) {
  const c = cloneObjects(item.objects, item.tracks, item.ik);
  const roots = c.objects.filter((o) => !o.parent);
  for (const o of roots) { o.parent = parent; o.p.x += at[0]; o.p.y += at[1]; if (c.tracks[o.id]) for (const k of ['x', 'y']) (c.tracks[o.id][k] as Track | undefined)?.k.forEach((kk: any) => (kk.v += at[k === 'x' ? 0 : 1])); }
  if (parent) { const last = descendants(shot, parent).pop() ?? objOf(shot, parent); shot.objects.splice(last ? shot.objects.indexOf(last) + 1 : shot.objects.length, 0, ...c.objects); } else shot.objects.push(...c.objects);
  Object.assign(shot.tracks, c.tracks); shot.ik.push(...c.ik);
  void frame0;
  return roots.map((o) => o.id);
}
// ---------- chaves ----------
export type KeySel = { id: string; prop: string; f: number };
export function moveKeys(shot: Shot, sel: KeySel[], df: number): KeySel[] {
  const out: KeySel[] = [];
  const by = new Map<string, KeySel[]>();
  for (const s of sel) { const k = s.id + '|' + s.prop; (by.get(k) ?? by.set(k, []).get(k)!).push(s); }
  for (const list of by.values()) {
    const tr = shot.tracks[list[0].id]?.[list[0].prop]; if (!tr) continue;
    const fs = new Set(list.map((x) => x.f));
    const moving = tr.k.filter((k) => fs.has(k.f)), rest = tr.k.filter((k) => !fs.has(k.f));
    const nf = new Set(moving.map((k) => Math.max(0, k.f + df)));
    tr.k = rest.filter((k) => !nf.has(k.f));
    for (const k of moving) { k.f = Math.max(0, k.f + df); tr.k.push(k); out.push({ id: list[0].id, prop: list[0].prop, f: k.f }); }
    sortKeys(tr);
  }
  return out;
}
export function deleteKeys(shot: Shot, sel: KeySel[]) {
  for (const s of sel) { const t = shot.tracks[s.id]; const tr = t?.[s.prop]; if (!tr) continue; tr.k = tr.k.filter((k) => k.f !== s.f); if (!tr.k.length && !tr.expr) delete t[s.prop]; }
}
export function setInterpKeys(shot: Shot, sel: KeySel[], i: InterpT) {
  for (const s of sel) { const k = shot.tracks[s.id]?.[s.prop]?.k.find((x) => x.f === s.f); if (k) { k.i = i; if (i !== 'bezier') delete k.c; } }
}
export interface ClipKey { id: string; prop: string; df: number; v: any; i: InterpT; c?: any; sp?: any }
export function copyKeys(shot: Shot, sel: KeySel[]): ClipKey[] {
  if (!sel.length) return [];
  const f0 = Math.min(...sel.map((s) => s.f)), out: ClipKey[] = [];
  for (const s of sel) { const k = shot.tracks[s.id]?.[s.prop]?.k.find((x) => x.f === s.f); if (k) out.push({ id: s.id, prop: s.prop, df: k.f - f0, v: clone(k.v), i: k.i, c: k.c, sp: k.sp }); }
  return out;
}
export function pasteKeys(shot: Shot, clip: ClipKey[], f: number, targetId?: string | null): KeySel[] {
  const out: KeySel[] = [];
  const ids = new Set(clip.map((c) => c.id));
  const single = ids.size === 1 && targetId && objOf(shot, targetId) ? targetId : null;
  for (const c of clip) {
    const id = single ?? c.id; if (id !== 'camera' && !objOf(shot, id)) continue;
    const tr = ((shot.tracks[id] ??= {})[c.prop] ??= { k: [] });
    setKey(tr, f + c.df, clone(c.v), c.i); const k = tr.k.find((x) => x.f === f + c.df)!; if (c.c) k.c = c.c; if (c.sp) k.sp = c.sp;
    out.push({ id, prop: c.prop, f: f + c.df });
  }
  return out;
}
export function stretchKeys(shot: Shot, sel: KeySel[], factor: number, anchor: number): KeySel[] {
  const out: KeySel[] = [];
  const by = new Map<string, KeySel[]>();
  for (const s of sel) { const k = s.id + '|' + s.prop; (by.get(k) ?? by.set(k, []).get(k)!).push(s); }
  for (const list of by.values()) {
    const tr = shot.tracks[list[0].id]?.[list[0].prop]; if (!tr) continue;
    const fs = new Set(list.map((x) => x.f));
    for (const k of tr.k) if (fs.has(k.f)) { k.f = Math.max(0, Math.round(anchor + (k.f - anchor) * factor)); out.push({ id: list[0].id, prop: list[0].prop, f: k.f }); }
    const seen = new Set<number>(); tr.k = tr.k.filter((k) => (seen.has(k.f) ? false : (seen.add(k.f), true))); sortKeys(tr);
  }
  return out;
}
export function bakeKeys(shot: Shot, id: string, ev: (f: number) => Evald, f0: number, f1: number, props: string[]) {
  for (const prop of props) {
    const tr: Track = { k: [] };
    for (let f = f0; f <= f1; f++) { const r = ev(f).byId.get(id); if (r) tr.k.push({ f, v: r.p[prop], i: 'linear' }); }
    (shot.tracks[id] ??= {})[prop] = tr;
  }
}
export const TRANSFORM_PROPS = ['x', 'y', 'rotation', 'scaleX', 'scaleY', 'opacity'];
export function keyPose(shot: Shot, ev: Evald, ids: string[], f: number, props = TRANSFORM_PROPS) {
  for (const id of ids) { const r = ev.byId.get(id); if (!r) continue; for (const p of props) if (typeof r.p[p] === 'number') setKey(((shot.tracks[id] ??= {})[p] ??= { k: [] }), f, r.p[p]); }
}
export function addIK(shot: Shot, upper: string, lower: string, target: string, name = 'IK'): IKC {
  const c: IKC = { id: uid('ik'), name, on: true, upper, lower, target, bend: 1 };
  shot.ik.push(c); return c;
}
export function newTypeObj(type: ObjType, name: string, p: any, d: any, parent: string | null) { return newObj(type, name, p, d, parent); }
export function pathBounds(pd: PathData) { const pts = flatten(pd, 4); return pts; }
