// Geometria: matrizes, caminhos Bézier, operações de nós.
import type { Mat, PNode, PathData } from '../core/types';
import { clamp, rad } from '../core/util';

export const I: Mat = [1, 0, 0, 1, 0, 0];
export const mul = (m: Mat, n: Mat): Mat => [
  m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5],
];
export const det = (m: Mat) => m[0] * m[3] - m[1] * m[2];
export function inv(m: Mat): Mat {
  const d = det(m) || 1e-12;
  return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d];
}
export const ap = (m: Mat, x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
export const apv = (m: Mat, x: number, y: number): [number, number] => [m[0] * x + m[2] * y, m[1] * x + m[3] * y];
export const T = (x: number, y: number): Mat => [1, 0, 0, 1, x, y];
export const Rm = (deg: number): Mat => { const r = rad(deg), c = Math.cos(r), s = Math.sin(r); return [c, s, -s, c, 0, 0]; };
export const Sm = (x: number, y: number): Mat => [x, 0, 0, y, 0, 0];
export const mstr = (m: Mat) => `matrix(${m.map((v) => +v.toFixed(4)).join(' ')})`;

/** matriz local: T(x,y)·R·K·S·T(-px,-py) */
export function localMat(p: any): Mat {
  const r = rad(p.rotation || 0), c = Math.cos(r), s = Math.sin(r);
  const sx = p.scaleX ?? 1, sy = p.scaleY ?? 1, k = p.skewX ? Math.tan(rad(p.skewX)) : 0;
  const a = c * sx, b = s * sx, cc = (c * k - s) * sy, d = (s * k + c) * sy;
  const px = p.px || 0, py = p.py || 0;
  return [a, b, cc, d, (p.x || 0) - (a * px + cc * py), (p.y || 0) - (b * px + d * py)];
}
export function decompose(m: Mat) {
  const [a, b, c, d, e, f] = m;
  let sx = Math.hypot(a, b) || 1e-9;
  const ux = a / sx, uy = b / sx;
  const sy = c * -uy + d * ux; // dot(col2, perp(u))
  const k = (c * ux + d * uy) / (sy || 1e-9);
  return { x: e, y: f, rotation: (Math.atan2(b, a) * 180) / Math.PI, scaleX: sx, scaleY: sy, skewX: (Math.atan(k) * 180) / Math.PI };
}

// ---------- caminhos ----------
export const node = (x: number, y: number, t: PNode['t'] = 'c'): PNode => ({ x, y, ix: 0, iy: 0, ox: 0, oy: 0, t });
export const mkPath = (pts: [number, number][], closed = false): PathData => ({ n: pts.map(([x, y]) => node(x, y)), closed });
const isLine = (a: PNode, b: PNode) => !a.ox && !a.oy && !b.ix && !b.iy;
const bz = (t: number, p0: number, p1: number, p2: number, p3: number) => {
  const u = 1 - t;
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3;
};
export function segPoint(a: PNode, b: PNode, t: number): [number, number] {
  return [bz(t, a.x, a.x + a.ox, b.x + b.ix, b.x), bz(t, a.y, a.y + a.oy, b.y + b.iy, b.y)];
}
export function flatten(pd: PathData, step = 8): [number, number][] {
  const n = pd.n, out: [number, number][] = [];
  if (!n.length) return out;
  out.push([n[0].x, n[0].y]);
  const cnt = pd.closed ? n.length : n.length - 1;
  for (let i = 0; i < cnt; i++) {
    const a = n[i], b = n[(i + 1) % n.length];
    if (isLine(a, b)) out.push([b.x, b.y]);
    else {
      const len = Math.hypot(a.ox, a.oy) + Math.hypot(b.x + b.ix - a.x - a.ox, b.y + b.iy - a.y - a.oy) + Math.hypot(b.ix, b.iy);
      const m = clamp(Math.ceil(len / step), 4, 60);
      for (let k = 1; k <= m; k++) out.push(segPoint(a, b, k / m));
    }
  }
  return out;
}
export const f2 = (v: number) => +v.toFixed(2);
export function pathD(pd: PathData): string {
  const n = pd.n;
  if (!n.length) return '';
  let d = `M${f2(n[0].x)} ${f2(n[0].y)}`;
  const cnt = pd.closed ? n.length : n.length - 1;
  for (let i = 0; i < cnt; i++) {
    const a = n[i], b = n[(i + 1) % n.length];
    if (isLine(a, b)) d += `L${f2(b.x)} ${f2(b.y)}`;
    else d += `C${f2(a.x + a.ox)} ${f2(a.y + a.oy)} ${f2(b.x + b.ix)} ${f2(b.y + b.iy)} ${f2(b.x)} ${f2(b.y)}`;
  }
  return d + (pd.closed ? 'Z' : '');
}
export function bboxOf(pts: [number, number][]) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0, x1, y1 };
}
export function polyLen(pts: [number, number][]) {
  let l = 0;
  for (let i = 1; i < pts.length; i++) l += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  return l;
}
/** ponto e ângulo (graus) a uma fração [0..1] do comprimento da polilinha */
export function pointAtFrac(pts: [number, number][], frac: number) {
  if (pts.length < 2) return { x: pts[0]?.[0] ?? 0, y: pts[0]?.[1] ?? 0, a: 0 };
  const L = polyLen(pts);
  let target = clamp(frac, 0, 1) * L, acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1], l = Math.hypot(dx, dy);
    if (acc + l >= target || i === pts.length - 1) {
      const t = l ? (target - acc) / l : 0;
      return { x: pts[i - 1][0] + dx * t, y: pts[i - 1][1] + dy * t, a: (Math.atan2(dy, dx) * 180) / Math.PI };
    }
    acc += l;
  }
  return { x: 0, y: 0, a: 0 };
}
export function transformPath(pd: PathData, m: Mat): PathData {
  return {
    closed: pd.closed,
    n: pd.n.map((q) => {
      const [x, y] = ap(m, q.x, q.y), [ix, iy] = apv(m, q.ix, q.iy), [ox, oy] = apv(m, q.ox, q.oy);
      return { x, y, ix, iy, ox, oy, t: q.t };
    }),
  };
}
export function pathBBox(pd: PathData) { return bboxOf(flatten(pd, 4)); }
export function recenterPath(pd: PathData): { path: PathData; cx: number; cy: number } {
  const b = pathBBox(pd), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return { path: { ...pd, n: pd.n.map((q) => ({ ...q, x: q.x - cx, y: q.y - cy })) }, cx, cy };
}

// ---------- formas básicas ----------
const K = 0.5522847498;
export function rectPath(w: number, h: number, r = 0): PathData {
  const hw = w / 2, hh = h / 2;
  r = clamp(r, 0, Math.min(hw, hh));
  if (r <= 0.01) return mkPath([[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]], true);
  const hl = r * K;
  const mk = (x: number, y: number, ix: number, iy: number, ox: number, oy: number): PNode => ({ x, y, ix, iy, ox, oy, t: 'c' });
  return {
    closed: true,
    n: [
      mk(-hw + r, -hh, -hl, 0, 0, 0), mk(hw - r, -hh, 0, 0, hl, 0), mk(hw, -hh + r, 0, -hl, 0, 0), mk(hw, hh - r, 0, 0, 0, hl),
      mk(hw - r, hh, hl, 0, 0, 0), mk(-hw + r, hh, 0, 0, -hl, 0), mk(-hw, hh - r, 0, hl, 0, 0), mk(-hw, -hh + r, 0, 0, 0, -hl),
    ],
  };
}
export function ellipsePath(rx: number, ry: number): PathData {
  const kx = rx * K, ky = ry * K;
  return {
    closed: true,
    n: [
      { x: 0, y: -ry, ix: -kx, iy: 0, ox: kx, oy: 0, t: 's' },
      { x: rx, y: 0, ix: 0, iy: -ky, ox: 0, oy: ky, t: 's' },
      { x: 0, y: ry, ix: kx, iy: 0, ox: -kx, oy: 0, t: 's' },
      { x: -rx, y: 0, ix: 0, iy: ky, ox: 0, oy: -ky, t: 's' },
    ],
  };
}
export function polygonPts(sides: number, r: number): [number, number][] {
  const n = Math.max(3, Math.round(sides)), pts: [number, number][] = [];
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i * 2 * Math.PI) / n; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return pts;
}
export function starPts(points: number, r1: number, ratio: number): [number, number][] {
  const n = Math.max(3, Math.round(points)), pts: [number, number][] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n, r = i % 2 ? r1 * ratio : r1;
    pts.push([Math.cos(a) * r, Math.sin(a) * r]);
  }
  return pts;
}
/** Converte a geometria de uma forma paramétrica em caminho editável. */
export function shapeToPath(type: string, p: any): PathData {
  switch (type) {
    case 'rect': return rectPath(p.w, p.h, p.r || 0);
    case 'ellipse': return ellipsePath(p.rx, p.ry);
    case 'polygon': return mkPath(polygonPts(p.sides ?? 5, p.radius), true);
    case 'star': return mkPath(starPts(p.points ?? 5, p.radius, p.inner ?? 0.45), true);
    default: return { n: [], closed: false };
  }
}

// ---------- edição de nós ----------
export function splitSeg(pd: PathData, seg: number, t: number): PathData {
  const n = pd.n.map((q) => ({ ...q }));
  const a = n[seg], bi = (seg + 1) % n.length, b = n[bi];
  const p0 = [a.x, a.y], p1 = [a.x + a.ox, a.y + a.oy], p2 = [b.x + b.ix, b.y + b.iy], p3 = [b.x, b.y];
  const L = (u: number[], v: number[]) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t];
  const q0 = L(p0, p1), q1 = L(p1, p2), q2 = L(p2, p3), r0 = L(q0, q1), r1 = L(q1, q2);
  const straight = isLine(a, b);
  const s = straight ? L(p0, p3) : L(r0, r1);
  a.ox = straight ? 0 : q0[0] - p0[0]; a.oy = straight ? 0 : q0[1] - p0[1];
  b.ix = straight ? 0 : q2[0] - p3[0]; b.iy = straight ? 0 : q2[1] - p3[1];
  const mid: PNode = straight ? node(s[0], s[1], 'c') : { x: s[0], y: s[1], ix: r0[0] - s[0], iy: r0[1] - s[1], ox: r1[0] - s[0], oy: r1[1] - s[1], t: 's' };
  n.splice(seg + 1, 0, mid);
  return { n, closed: pd.closed };
}
export function closestOnPath(pd: PathData, x: number, y: number) {
  let best = { seg: -1, t: 0, d: Infinity, x: 0, y: 0 };
  const cnt = pd.closed ? pd.n.length : pd.n.length - 1;
  for (let i = 0; i < cnt; i++) {
    const a = pd.n[i], b = pd.n[(i + 1) % pd.n.length];
    if (isLine(a, b)) {
      const dx = b.x - a.x, dy = b.y - a.y, L2 = dx * dx + dy * dy || 1e-9;
      const t = clamp(((x - a.x) * dx + (y - a.y) * dy) / L2, 0, 1), px = a.x + dx * t, py = a.y + dy * t, d = Math.hypot(px - x, py - y);
      if (d < best.d) best = { seg: i, t, d, x: px, y: py };
      continue;
    }
    const S = 32;
    for (let k = 0; k <= S; k++) {
      const t = k / S, [px, py] = segPoint(a, b, t), d = Math.hypot(px - x, py - y);
      if (d < best.d) best = { seg: i, t, d, x: px, y: py };
    }
  }
  if (best.seg >= 0) {
    const a = pd.n[best.seg], b = pd.n[(best.seg + 1) % pd.n.length];
    if (!isLine(a, b)) {
      let lo = Math.max(0, best.t - 1 / 32), hi = Math.min(1, best.t + 1 / 32);
      for (let it = 0; it < 12; it++) {
        const m1 = lo + (hi - lo) / 3, m2 = hi - (hi - lo) / 3;
        const d1 = Math.hypot(...(segPoint(a, b, m1).map((v, i) => v - [x, y][i]) as [number, number]));
        const d2 = Math.hypot(...(segPoint(a, b, m2).map((v, i) => v - [x, y][i]) as [number, number]));
        if (d1 < d2) hi = m2; else lo = m1;
      }
      const t = (lo + hi) / 2, [px, py] = segPoint(a, b, t);
      best = { seg: best.seg, t, d: Math.hypot(px - x, py - y), x: px, y: py };
    }
  }
  return best;
}
export function removeNode(pd: PathData, i: number): PathData {
  if (pd.n.length <= 2) return pd;
  return { closed: pd.closed, n: pd.n.filter((_, k) => k !== i) };
}
export function autoHandle(pd: PathData, i: number): PNode {
  const n = pd.n, q = { ...n[i] };
  const prev = n[i - 1] ?? (pd.closed ? n[n.length - 1] : null), next = n[i + 1] ?? (pd.closed ? n[0] : null);
  const p = prev ?? q, nx = next ?? q;
  const tx = (nx.x - p.x) / 6, ty = (nx.y - p.y) / 6;
  q.ox = prev && next ? tx : next ? (nx.x - q.x) / 3 : 0; q.oy = prev && next ? ty : next ? (nx.y - q.y) / 3 : 0;
  q.ix = prev && next ? -tx : prev ? (p.x - q.x) / 3 : 0; q.iy = prev && next ? -ty : prev ? (p.y - q.y) / 3 : 0;
  return q;
}
export function setNodeType(pd: PathData, i: number, t: PNode['t']): PathData {
  const n = pd.n.map((q) => ({ ...q }));
  let q = n[i];
  if (t !== 'c' && !q.ix && !q.iy && !q.ox && !q.oy) q = autoHandle({ ...pd, n }, i);
  q.t = t;
  if (t === 's' || t === 'y') {
    const lo = Math.hypot(q.ox, q.oy) || Math.hypot(q.ix, q.iy), li = Math.hypot(q.ix, q.iy) || lo;
    const ang = Math.atan2(q.oy, q.ox);
    if (t === 'y') { const l = (lo + li) / 2; q.ox = Math.cos(ang) * l; q.oy = Math.sin(ang) * l; q.ix = -q.ox; q.iy = -q.oy; }
    else { q.ix = -Math.cos(ang) * li; q.iy = -Math.sin(ang) * li; }
  }
  n[i] = q;
  return { closed: pd.closed, n };
}
/** move uma alça respeitando o tipo do nó */
export function moveHandle(pd: PathData, i: number, which: 'i' | 'o', hx: number, hy: number): PathData {
  const n = pd.n.map((q) => ({ ...q })), q = n[i];
  if (which === 'o') { q.ox = hx; q.oy = hy; } else { q.ix = hx; q.iy = hy; }
  const oth = which === 'o' ? 'i' : 'o';
  if (q.t !== 'c') {
    const mine = Math.hypot(hx, hy) || 1e-9;
    const cur = oth === 'i' ? Math.hypot(q.ix, q.iy) : Math.hypot(q.ox, q.oy);
    const len = q.t === 'y' ? mine : cur || mine;
    if (oth === 'i') { q.ix = (-hx / mine) * len; q.iy = (-hy / mine) * len; } else { q.ox = (-hx / mine) * len; q.oy = (-hy / mine) * len; }
  }
  return { closed: pd.closed, n };
}
export function reversePath(pd: PathData): PathData {
  return { closed: pd.closed, n: pd.n.map((q) => ({ ...q, ix: q.ox, iy: q.oy, ox: q.ix, oy: q.iy })).reverse() };
}
export function splitPathAt(pd: PathData, i: number): PathData[] {
  const n = pd.n.map((q) => ({ ...q }));
  if (pd.closed) {
    const rot = [...n.slice(i), ...n.slice(0, i)];
    const first = rot[0], last = { ...first, ox: 0, oy: 0 };
    rot[0] = { ...first, ix: 0, iy: 0 };
    return [{ closed: false, n: [...rot, { ...last, ix: n[i].ix, iy: n[i].iy, x: first.x, y: first.y }] }];
  }
  if (i <= 0 || i >= n.length - 1) return [pd];
  const a = n.slice(0, i + 1), b = n.slice(i).map((q) => ({ ...q }));
  a[a.length - 1] = { ...a[a.length - 1], ox: 0, oy: 0 };
  b[0] = { ...b[0], ix: 0, iy: 0 };
  return [{ closed: false, n: a }, { closed: false, n: b }];
}
/** Une dois caminhos abertos (b já no espaço de a). */
export function joinPaths(a: PathData, b: PathData): PathData {
  if (a.closed || b.closed || !a.n.length || !b.n.length) return a;
  const ends = (p: PathData) => [p.n[0], p.n[p.n.length - 1]];
  const [as, ae] = ends(a), [bs, be] = ends(b);
  const d = (p: PNode, q: PNode) => Math.hypot(p.x - q.x, p.y - q.y);
  const opts = [
    { d: d(ae, bs), ra: false, rb: false }, { d: d(ae, be), ra: false, rb: true },
    { d: d(as, bs), ra: true, rb: false }, { d: d(as, be), ra: true, rb: true },
  ].sort((x, y) => x.d - y.d)[0];
  const A = opts.ra ? reversePath(a) : a, B = opts.rb ? reversePath(b) : b;
  const n = A.n.map((q) => ({ ...q }));
  const bn = B.n.map((q) => ({ ...q }));
  if (opts.d < 0.75) { n[n.length - 1].ox = bn[0].ox; n[n.length - 1].oy = bn[0].oy; bn.shift(); }
  return { closed: false, n: [...n, ...bn] };
}
export function rdp(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [s, e] = stack.pop()!;
    const [x1, y1] = pts[s], [x2, y2] = pts[e], dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1e-9;
    let md = 0, mi = -1;
    for (let i = s + 1; i < e; i++) {
      const d = Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > eps && mi > 0) { keep[mi] = 1; stack.push([s, mi], [mi, e]); }
  }
  return pts.filter((_, i) => keep[i]);
}
export function rdpClosed(pts: [number, number][], eps: number): [number, number][] {
  if (pts.length < 4) return pts;
  let fi = 0, fd = -1;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[0][0], pts[i][1] - pts[0][1]); if (d > fd) { fd = d; fi = i; } }
  const a = rdp(pts.slice(0, fi + 1), eps), b = rdp([...pts.slice(fi), pts[0]], eps);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}
/** Ajusta uma polilinha a nós Bézier suaves (Catmull-Rom) com deteção de cantos. */
export function fitPoints(pts: [number, number][], closed: boolean, eps = 1.5): PathData {
  let p = pts;
  if (closed && p.length > 1 && Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]) < 0.01) p = p.slice(0, -1);
  p = closed ? rdpClosed(p, eps) : rdp(p, eps);
  const pd: PathData = { closed, n: p.map(([x, y]) => node(x, y, 's')) };
  const N = pd.n.length;
  for (let i = 0; i < N; i++) {
    const prev = pd.n[i - 1] ?? (closed ? pd.n[N - 1] : null), next = pd.n[i + 1] ?? (closed ? pd.n[0] : null);
    const q = pd.n[i];
    if (prev && next) {
      const a1 = Math.atan2(q.y - prev.y, q.x - prev.x), a2 = Math.atan2(next.y - q.y, next.x - q.x);
      let da = Math.abs(a2 - a1); if (da > Math.PI) da = 2 * Math.PI - da;
      if (da > 1.05) { q.t = 'c'; continue; }
    }
    pd.n[i] = { ...autoHandle(pd, i), t: 's' };
  }
  // alças de nós adjacentes a cantos: aponta para o vizinho
  return pd;
}
export function simplifyPath(pd: PathData, eps = 1.5): PathData {
  if (pd.n.length < 3) return pd;
  return fitPoints(flatten(pd, 3), pd.closed, eps);
}
/** polígono de contorno com largura variável (afunilamento) */
export function varWidthPolygon(pts: [number, number][], w: number, vs: number, ve: number): string {
  if (pts.length < 2) return '';
  const L = polyLen(pts) || 1, left: string[] = [], right: string[] = [];
  let acc = 0;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    if (i > 0) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    const hw = (w / 2) * (vs + (ve - vs) * (acc / L));
    left.push(`${f2(pts[i][0] - dy * hw)},${f2(pts[i][1] + dx * hw)}`);
    right.push(`${f2(pts[i][0] + dy * hw)},${f2(pts[i][1] - dx * hw)}`);
  }
  return left.concat(right.reverse()).join(' ');
}
export function pointInPoly(pt: [number, number], poly: [number, number][]) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
export function polyArea(pts: [number, number][]) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1]; }
  return a / 2;
}
