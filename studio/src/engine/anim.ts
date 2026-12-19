// Motor de animação: interpolação, ciclos, expressões.
import type { InterpT, Key, Track } from '../core/types';
import { isColor, lerpColor } from './color';
import { clamp, lerp } from '../core/util';

export const EASE_PRESETS: Record<string, [number, number, number, number]> = {
  easeIn: [0.42, 0, 1, 1], easeOut: [0, 0, 0.58, 1], easeInOut: [0.42, 0, 0.58, 1], bezier: [0.25, 0.1, 0.25, 1],
};
const bz = (t: number, p1: number, p2: number) => 3 * (1 - t) * (1 - t) * t * p1 + 3 * (1 - t) * t * t * p2 + t * t * t;
export function cubicY(c: number[], x: number) {
  let lo = 0, hi = 1, t = x;
  for (let i = 0; i < 26; i++) { if (bz(t, c[0], c[2]) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
  return bz(t, c[1], c[3]);
}
export function springY(t: number, cycles = 2.5, damping = 0.35) {
  if (t >= 1) return 1;
  const z = clamp(damping, 0.02, 0.98), w = 2 * Math.PI * cycles, wd = w * Math.sqrt(1 - z * z);
  return 1 - Math.exp(-z * w * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
}
export function easeT(k: Key, t: number): number {
  switch (k.i) {
    case 'hold': return 0;
    case 'linear': return t;
    case 'spring': return springY(t, k.sp?.[0], k.sp?.[1]);
    default: return cubicY(k.c ?? EASE_PRESETS[k.i] ?? EASE_PRESETS.bezier, t);
  }
}
export function mix(a: any, b: any, t: number): any {
  if (typeof a === 'number' && typeof b === 'number') return lerp(a, b, t);
  if (isColor(a) && isColor(b)) return lerpColor(a, b, clamp(t, 0, 1));
  if (a && b && a.n && b.n && a.n.length === b.n.length) {
    return {
      closed: a.closed,
      n: a.n.map((p: any, i: number) => {
        const q = b.n[i];
        return { x: lerp(p.x, q.x, t), y: lerp(p.y, q.y, t), ix: lerp(p.ix, q.ix, t), iy: lerp(p.iy, q.iy, t), ox: lerp(p.ox, q.ox, t), oy: lerp(p.oy, q.oy, t), t: p.t };
      }),
    };
  }
  return t < 1 ? a : b;
}
/** frame efetivo após aplicar ciclo */
export function cycleFrame(tr: Track, f: number): number {
  const ks = tr.k;
  if (!tr.cycle || tr.cycle === 'none' || ks.length < 2) return f;
  const s = ks[0].f, span = ks[ks.length - 1].f - s;
  if (span <= 0 || f <= s) return f;
  if (tr.cycle === 'loop') return s + ((f - s) % span);
  const m = (f - s) % (span * 2);
  return m <= span ? s + m : s + span * 2 - m;
}
export function evalTrack(tr: Track, f: number): any {
  const ks = tr.k;
  if (!ks.length) return undefined;
  f = cycleFrame(tr, f);
  if (f <= ks[0].f) return ks[0].v;
  const last = ks[ks.length - 1];
  if (f >= last.f) return last.v;
  let lo = 0, hi = ks.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ks[m].f <= f) lo = m; else hi = m; }
  const a = ks[lo], b = ks[hi];
  const t = (f - a.f) / (b.f - a.f);
  return mix(a.v, b.v, easeT(a, t));
}
export function sortKeys(tr: Track) { tr.k.sort((a, b) => a.f - b.f); }
export function setKey(tr: Track, f: number, v: any, i?: InterpT) {
  const ex = tr.k.find((k) => k.f === f);
  if (ex) { ex.v = v; if (i) ex.i = i; }
  else { tr.k.push({ f, v, i: i ?? 'easeInOut' }); sortKeys(tr); }
}
export function removeKey(tr: Track, f: number) { tr.k = tr.k.filter((k) => k.f !== f); }

// ---------- Expressões (analisador seguro, sem eval) ----------
type Fn = (v: Record<string, number>) => number;
const cache = new Map<string, Fn | null>();
function hash(n: number) { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }
function noise(x: number) { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1; }
const FUNCS: Record<string, (...a: number[]) => number> = {
  sin: Math.sin, cos: Math.cos, tan: Math.tan, abs: Math.abs, min: Math.min, max: Math.max, floor: Math.floor, ceil: Math.ceil,
  round: Math.round, sqrt: Math.sqrt, pow: Math.pow, sign: Math.sign, noise, exp: Math.exp, log: Math.log,
  clamp: (x, a, b) => clamp(x, a, b), mix: (a, b, t) => a + (b - a) * t, saw: (x) => x - Math.floor(x),
  pulse: (x, w = 0.5) => (x - Math.floor(x) < w ? 1 : 0), wiggle: (fq, amp) => noise(fq * 3.7) * amp,
};
export function compileExpr(src: string): Fn | null {
  if (cache.has(src)) return cache.get(src)!;
  let pos = 0;
  const s = src.replace(/\s+/g, '');
  const peek = () => s[pos];
  try {
    const parseExpr = (): Fn => {
      let l = parseTerm();
      while (peek() === '+' || peek() === '-') { const op = s[pos++], r = parseTerm(), a = l; l = op === '+' ? (v) => a(v) + r(v) : (v) => a(v) - r(v); }
      return l;
    };
    const parseTerm = (): Fn => {
      let l = parseUnary();
      while (peek() === '*' || peek() === '/' || peek() === '%') {
        const op = s[pos++], r = parseUnary(), a = l;
        l = op === '*' ? (v) => a(v) * r(v) : op === '/' ? (v) => (r(v) === 0 ? NaN : a(v) / r(v)) : (v) => (r(v) === 0 ? NaN : a(v) % r(v));
      }
      return l;
    };
    const parseUnary = (): Fn => {
      if (peek() === '-') { pos++; const a = parseUnary(); return (v) => -a(v); }
      if (peek() === '+') { pos++; return parseUnary(); }
      const base = parseAtom();
      if (peek() === '^') { pos++; const e = parseUnary(); return (v) => Math.pow(base(v), e(v)); }
      return base;
    };
    const parseAtom = (): Fn => {
      const c = peek();
      if (c === '(') { pos++; const e = parseExpr(); if (s[pos++] !== ')') throw new Error('")"'); return e; }
      const m = /^(\d+\.?\d*|\.\d+)/.exec(s.slice(pos));
      if (m) { pos += m[0].length; const n = parseFloat(m[0]); return () => n; }
      const id = /^[a-zA-Z_][a-zA-Z0-9_]*/.exec(s.slice(pos));
      if (!id) throw new Error('token');
      pos += id[0].length;
      const name = id[0];
      if (peek() === '(') {
        pos++;
        const args: Fn[] = [];
        if (peek() !== ')') { do { args.push(parseExpr()); } while (s[pos] === ',' && ++pos); }
        if (s[pos++] !== ')') throw new Error('")"');
        const fn = FUNCS[name];
        if (!fn) throw new Error('fn ' + name);
        return (v) => fn(...args.map((a) => a(v)));
      }
      if (name === 'pi') return () => Math.PI;
      return (v) => v[name] ?? 0;
    };
    const f = parseExpr();
    if (pos !== s.length) throw new Error('fim');
    cache.set(src, f);
    return f;
  } catch {
    cache.set(src, null);
    return null;
  }
}
export function evalExpr(src: string, vars: Record<string, number>): number {
  const f = compileExpr(src);
  if (!f) return vars.v;
  const r = f(vars);
  return Number.isFinite(r) ? r : vars.v;
}
export const exprValid = (src: string) => !src || compileExpr(src) !== null;

/** Converte um ciclo (loop/vai-e-vem) em chaves explícitas até o fim do plano, preservando a animação.
 *  Depois disso cada quadro pode ser personalizado sem alterar as outras repetições. */
export function bakeCycle(tr: Track, dur: number): boolean {
  const ks = tr.k;
  if (!tr.cycle || tr.cycle === 'none' || ks.length < 2) return false;
  const s = ks[0].f, e = ks[ks.length - 1].f, span = e - s;
  if (span <= 0) { tr.cycle = 'none'; return false; }
  const swap: Record<string, InterpT> = { easeIn: 'easeOut', easeOut: 'easeIn' };
  const out = new Map<number, Key>();
  const put = (f: number, k: Key) => { if (f >= 0 && f <= dur - 1) out.set(f, k); };
  const copy = (k: Key, f: number, v = k.v, i = k.i, c = k.c): Key => ({ f, v: JSON.parse(JSON.stringify(v)), i, ...(c ? { c: [...c] as Key['c'] } : {}), ...(k.sp ? { sp: [...k.sp] as Key['sp'] } : {}) });
  for (const k of ks) put(k.f, copy(k, k.f));
  for (let rep = 1; s + rep * span <= dur - 1 + span && rep < 10000; rep++) {
    const off = s + rep * span;
    if (tr.cycle === 'loop') {
      for (const k of ks.slice(0, -1)) put(k.f - s + off, copy(k, k.f - s + off));
    } else {
      const back = rep % 2 === 1;
      if (!back) { for (const k of ks.slice(0, -1)) put(k.f - s + off, copy(k, k.f - s + off)); continue; }
      // trecho invertido: a chave em e−(g−s) recebe a interpolação do segmento original que termina em g
      for (let j = ks.length - 1; j >= 1; j--) {
        const g = ks[j], prev = ks[j - 1], f = off + (e - g.f);
        const c = prev.c ? [1 - prev.c[2], 1 - prev.c[3], 1 - prev.c[0], 1 - prev.c[1]] as Key['c'] : undefined;
        put(f, copy(g, f, g.v, swap[prev.i] ?? prev.i, c));
      }
    }
  }
  const last = Math.max(...out.keys());
  if (last < dur - 1) { const v = evalTrack(tr, dur - 1); out.set(dur - 1, { f: dur - 1, v, i: 'linear' }); }
  tr.k = [...out.values()].sort((a, b) => a.f - b.f); tr.cycle = 'none';
  return true;
}
