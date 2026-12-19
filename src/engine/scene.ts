// Avaliação de uma cena (plano) num dado quadro: animação → propriedades → matrizes → IK.
import type { Cam, Evald, IKC, Obj, ObjType, Project, R, Scene, Shot, Track } from '../core/types';
import { evalTrack, evalExpr } from './anim';
import { I, ap, apv, flatten, inv, localMat, mul, pathD, pointAtFrac, shapeToPath } from './geom';
import { clamp, deg, uid } from '../core/util';

export function defaultP(type: ObjType): Record<string, any> {
  const base: Record<string, any> = { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, px: 0, py: 0, opacity: 1 };
  const fx = { blur: 0, shadow: 0, shadowX: 6, shadowY: 6, shadowBlur: 6, glow: 0, distort: 0 };
  const paint = { fill: '#4f8cff', fill2: '#1b3a8a', stroke: '#1a1a1a', strokeWidth: 0 };
  switch (type) {
    case 'rect': return { ...base, ...fx, ...paint, w: 120, h: 80, r: 0 };
    case 'ellipse': return { ...base, ...fx, ...paint, rx: 60, ry: 40 };
    case 'polygon': return { ...base, ...fx, ...paint, radius: 60, sides: 5 };
    case 'star': return { ...base, ...fx, ...paint, radius: 60, inner: 0.45, points: 5 };
    case 'path': return { ...base, ...fx, ...paint, strokeWidth: 3 };
    case 'text': return { ...base, ...fx, ...paint, fill: '#222222', fontSize: 48, tracking: 0, reveal: 1 };
    case 'image': return { ...base, ...fx, w: 200, h: 150 };
    case 'face': return { ...base, ...fx, eyeOpen: 1, lookX: 0, lookY: 0, brow: 0, viseme: 0, smile: 0.3, fs: 1 };
    case 'group': return { ...base, ...fx };
    default: return { ...base };
  }
}
export function defaultD(type: ObjType): Record<string, any> {
  const d: Record<string, any> = {};
  if (['rect', 'ellipse', 'polygon', 'star', 'path', 'text'].includes(type)) {
    d.paint = { k: 'solid' };
    d.stroke = { cap: 'round', join: 'round', dash: '', o: 1, w2: 0, c2: '#000000', vs: 1, ve: 1 };
    d.fx = { shadowColor: '#000000', glowColor: '#ffd24a' };
  }
  if (type === 'text') d.text = { text: 'Texto', font: 'sans', bold: false, anchor: 'middle', onPath: '' };
  if (type === 'path') d.path = { n: [], closed: false };
  if (type === 'bone') d.len = 60;
  if (type === 'face') d.ink = '#2b1b17';
  return d;
}
export function newObj(type: ObjType, name?: string, p?: Record<string, any>, d?: Record<string, any>, parent: string | null = null): Obj {
  return {
    id: uid(), name: name ?? type, type, parent, visible: true, locked: false, blend: 'normal',
    p: { ...defaultP(type), ...p }, d: { ...defaultD(type), ...d },
  };
}
export function newShot(name = 'Plano 1', dur = 120, W = 1280, H = 720): Shot {
  return {
    id: uid('s'), name, dur, bg: '#ffffff', objects: [], tracks: {}, ik: [], markers: [],
    trIn: { type: 'cut', dur: 12 }, cam: { x: W / 2, y: H / 2, zoom: 1, rotation: 0 }, guides: [],
  };
}

export function evalProps(base: any, tracks: Record<string, Track> | undefined, f: number, fps: number) {
  if (!tracks) return base;
  let out: any = null;
  for (const k in tracks) {
    const tr = tracks[k];
    let v = evalTrack(tr, f);
    if (v === undefined && !tr.expr) continue;
    if (!out) out = { ...base };
    if (v === undefined) v = base[k];
    if (tr.expr && typeof v === 'number') {
      v = evalExpr(tr.expr, { v, t: f / fps, f, fps });
      if (Number.isFinite(tr.exprOffset)) v += tr.exprOffset!;
    }
    out[k] = v;
  }
  return out || base;
}

export function evalShot(shot: Shot, f: number, fps: number): Evald {
  const byId = new Map<string, R>();
  const roots: R[] = [];
  for (const o of shot.objects) byId.set(o.id, { o, p: evalProps(o.p, shot.tracks[o.id], f, fps), m: I, lm: I, kids: [] });
  for (const o of shot.objects) {
    const r = byId.get(o.id)!;
    const par = o.parent ? byId.get(o.parent) : null;
    if (par) par.kids.push(r); else roots.push(r);
  }
  // seguir trajetória
  for (const r of byId.values()) {
    const fo = r.o.d.follow && byId.get(r.o.d.follow);
    if (fo && fo.o.type === 'path') {
      const pd = fo.p.shape ?? fo.o.d.path;
      const poly = flatten(pd, 6);
      const pt = pointAtFrac(poly, r.p.pathPos ?? 0);
      const lm = localMat(fo.p);
      const [x, y] = ap(lm, pt.x, pt.y);
      r.p = { ...r.p, x: x + (r.o.d.followDX || 0), y: y + (r.o.d.followDY || 0) };
      if (r.o.d.orient) r.p.rotation = deg(Math.atan2(lm[1] * Math.cos(pt.a * Math.PI / 180) + lm[3] * Math.sin(pt.a * Math.PI / 180), lm[0] * Math.cos(pt.a * Math.PI / 180) + lm[2] * Math.sin(pt.a * Math.PI / 180))) + (r.o.d.orientOffset || 0);
    }
  }
  // giro 2.5D: grupos com d.turn controlam vistas, paralaxe e ordem de desenho dos descendentes
  for (const r of byId.values()) if (r.o.d.turn) applyTurn(r);
  const place = (r: R, pm: typeof I) => {
    r.lm = localMat(r.p); r.m = mul(pm, r.lm);
    for (const k of r.kids) place(k, r.m);
  };
  for (const r of roots) place(r, I);
  if (shot.ik?.length) {
    let any = false;
    for (const c of shot.ik) if (c.on && solveIK(c, byId)) any = true;
    if (any) for (const r of roots) place(r, I);
  }
  const cam = evalProps(shot.cam, shot.tracks.camera, f, fps) as Cam;
  return { byId, roots, cam };
}

const sc = (m: typeof I) => Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
export function solveIK(c: IKC, byId: Map<string, R>): boolean {
  const U = byId.get(c.upper), L = byId.get(c.lower), Tg = byId.get(c.target);
  if (!U || !L || !Tg) return false;
  const pm = U.o.parent ? byId.get(U.o.parent)?.m ?? I : I;
  const P = ap(pm, U.p.x, U.p.y);
  const Tp = [Tg.m[4], Tg.m[5]];
  const a = Math.hypot(L.p.x, L.p.y) * sc(U.m), b = (L.o.d.len ?? 50) * sc(L.m);
  if (a < 1e-6 || b < 1e-6) return false;
  const dx = Tp[0] - P[0], dy = Tp[1] - P[1];
  const dist = Math.hypot(dx, dy);
  const dd = clamp(dist, Math.abs(a - b) + 1e-3, a + b - 1e-3);
  const A = Math.acos(clamp((a * a + dd * dd - b * b) / (2 * a * dd), -1, 1));
  const alpha = Math.atan2(dy, dx) + c.bend * A;
  const E = [P[0] + a * Math.cos(alpha), P[1] + a * Math.sin(alpha)];
  const beta = Math.atan2(Tp[1] - E[1], Tp[0] - E[0]);
  const rotFor = (parentM: typeof I, ang: number) => {
    const v = apv(inv(parentM), Math.cos(ang), Math.sin(ang));
    return deg(Math.atan2(v[1], v[0])) - 90;
  };
  U.p = { ...U.p, rotation: rotFor(pm, alpha) };
  const um = mul(pm, localMat(U.p));
  L.p = { ...L.p, rotation: rotFor(um, beta) };
  return true;
}

// ---------- utilitários de projeto ----------
export interface FlatShot { scene: Scene; shot: Shot; start: number; end: number; idx: number }
export function flatShots(p: Project): FlatShot[] {
  const out: FlatShot[] = [];
  let t = 0;
  for (const scene of p.scenes) for (const shot of scene.shots) { out.push({ scene, shot, start: t, end: t + shot.dur, idx: out.length }); t += shot.dur; }
  return out;
}
export const totalFrames = (p: Project) => p.scenes.reduce((a, s) => a + s.shots.reduce((b, sh) => b + sh.dur, 0), 0);
export function locate(p: Project, g: number): { fs: FlatShot; f: number } | null {
  const fl = flatShots(p);
  if (!fl.length) return null;
  g = clamp(Math.floor(g), 0, Math.max(0, fl[fl.length - 1].end - 1));
  const fs = fl.find((x) => g >= x.start && g < x.end) ?? fl[fl.length - 1];
  return { fs, f: g - fs.start };
}
export function descendants(shot: Shot, id: string): Obj[] {
  const out: Obj[] = [];
  const walk = (pid: string) => { for (const o of shot.objects) if (o.parent === pid) { out.push(o); walk(o.id); } };
  walk(id);
  return out;
}
export function isAncestor(shot: Shot, anc: string, id: string): boolean {
  let cur = shot.objects.find((o) => o.id === id);
  while (cur?.parent) { if (cur.parent === anc) return true; cur = shot.objects.find((o) => o.id === cur!.parent); }
  return false;
}
/** copia profunda de objetos com novos ids, preservando hierarquia, trilhas e IK */
export function cloneObjects(objs: Obj[], tracks: Record<string, any>, ik: IKC[] = []) {
  const map = new Map<string, string>();
  for (const o of objs) map.set(o.id, uid());
  const no = objs.map((o) => {
    const c: Obj = JSON.parse(JSON.stringify(o));
    c.id = map.get(o.id)!;
    c.parent = o.parent && map.has(o.parent) ? map.get(o.parent)! : null;
    for (const k of ['follow']) if (c.d[k] && map.has(c.d[k])) c.d[k] = map.get(c.d[k]);
    if (c.d.text?.onPath && map.has(c.d.text.onPath)) c.d.text.onPath = map.get(c.d.text.onPath);
    return c;
  });
  const nt: Record<string, any> = {};
  for (const o of objs) if (tracks[o.id]) nt[map.get(o.id)!] = JSON.parse(JSON.stringify(tracks[o.id]));
  const nik = ik.filter((c) => map.has(c.upper) && map.has(c.lower) && map.has(c.target))
    .map((c) => ({ ...c, id: uid('ik'), upper: map.get(c.upper)!, lower: map.get(c.lower)!, target: map.get(c.target)! }));
  return { objects: no, tracks: nt, ik: nik, map };
}
export { shapeToPath, pathD };

// Only for immutable UI snapshots, never for mutable drafts or export jobs.
const preview = new WeakMap<Shot,{frame:number;fps:number;value:Evald}>();
export function previewShot(shot:Shot, frame:number, fps:number){
  const hit=preview.get(shot);
  if(hit && hit.frame===frame && hit.fps===fps)return hit.value;
  const value=evalShot(shot,frame,fps);preview.set(shot,{frame,fps,value});return value;
}

// ───────────── Giro 2.5D (rig de vistas para personagens) ─────────────
// Não é 3D verdadeiro: cada parte é um desenho 2D colocado num cilindro imaginário.
// O grupo raiz tem d.turn e as propriedades animáveis p.turn (graus) e p.expr (expressão).
// Cada parte pode ter d.tw (TurnSpec). Partes sem d.tw não se movem e ficam na profundidade 0.
export interface TurnSpec {
  /** azimute da posição em graus (0 = virado para a câmara) */ az?: number;
  /** azimute para onde a superfície aponta (escorço e visibilidade); padrão = az */ fa?: number;
  /** raio do cilindro: deslocamento horizontal = r·sen(az−giro) */ r?: number;
  /** escala mínima do escorço: scaleX × (cx + (1−cx)·|cos|) */ cx?: number;
  /** alongamento de perfil: scaleX × (1 + sx·|sen|) */ sx?: number;
  /** espelhar conforme o lado: scaleX × clamp(flip·sen(az−giro), −1, 1) */ flip?: number;
  /** visível só de frente ou só de costas, com transição suave */ show?: 'front' | 'back';
  /** largura da transição em graus (padrão 14) */ fade?: number;
  /** desvio de profundidade */ z?: number;
  /** inclinação extra conforme o lado: rotation + rot·sen(az−giro) */ rot?: number;
  /** expressões (valores inteiros de p.expr) em que a parte aparece */ ex?: number[];
}
export const TURN_VIEWS: [number, string][] = [[0, 'Frente'], [45, '¾ olhando à esquerda'], [90, 'Perfil olhando à esquerda'], [135, '¾ de costas'], [180, 'Costas'], [225, '¾ de costas (outro lado)'], [270, 'Perfil olhando à direita'], [315, '¾ olhando à direita']];
const RAD = Math.PI / 180;
const smooth = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export function turnSides(spec: TurnSpec, turn: number) {
  const az = spec.az ?? 0, fa = spec.fa ?? az, d = (az - turn) * RAD, e = (fa - turn) * RAD;
  return { s: Math.sin(d), c: Math.cos(d), sf: Math.sin(e), cf: Math.cos(e) };
}
function applyTurn(root: R) {
  const th = Number(root.p.turn) || 0, ex = Math.round(Number(root.p.expr) || 0);
  const depth = new Map<R, number>();
  const walk = (r: R) => {
    let moved = false;
    for (const k of r.kids) {
      const tw = k.o.d.tw as TurnSpec | undefined;
      if (tw && !k.o.d.turn) {
        const { s, c, sf, cf } = turnSides(tw, th), p = { ...k.p };
        if (tw.az !== undefined && tw.r) p.x = (Number(p.x) || 0) + tw.r * s;
        if (tw.rot) p.rotation = (Number(p.rotation) || 0) + tw.rot * s;
        let sx = 1;
        if (tw.cx !== undefined) sx *= tw.cx + (1 - tw.cx) * Math.abs(cf);
        if (tw.sx) sx *= 1 + tw.sx * Math.abs(sf);
        if (tw.flip) sx *= clamp(tw.flip * s, -1, 1);
        if (sx !== 1) p.scaleX = (p.scaleX ?? 1) * (Math.abs(sx) < 0.02 ? (sx < 0 ? -0.02 : 0.02) : sx);
        let op = 1; const fade = Math.sin((tw.fade ?? 14) * RAD);
        if (tw.show === 'front') op *= smooth(-fade, fade, cf); else if (tw.show === 'back') op *= smooth(-fade, fade, -cf);
        if (tw.ex && !tw.ex.includes(ex)) op = 0;
        if (op < 1) p.opacity = (p.opacity ?? 1) * op;
        (k as any).raw = k.p; k.p = p; depth.set(k, (tw.az !== undefined ? (tw.r || 0) * c : 0) + (tw.z || 0)); moved = true;
      }
      if (!k.o.d.turn) walk(k);
    }
    if (moved) r.kids.sort((a, b) => (depth.get(a) ?? 0) - (depth.get(b) ?? 0));
  };
  walk(root);
}
/** Raiz de giro que contém o objeto (ou o próprio objeto). */
export function turnRootOf(shot: Shot, id: string | undefined | null): string | null {
  let o = id ? shot.objects.find((x) => x.id === id) : undefined; let guard = 0;
  while (o && guard++ < 200) { if (o.d.turn) return o.id; o = o.parent ? shot.objects.find((x) => x.id === o!.parent) : undefined; }
  return null;
}
