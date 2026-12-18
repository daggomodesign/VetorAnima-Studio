// Importação de SVG: preserva grupos, caminhos, cores, transformações e nomes.
import type { Mat, Obj, ObjType, PathData, PNode } from '../core/types';
import { I, mul, T, decompose, recenterPath, node, mkPath } from '../engine/geom';
import { newObj } from '../engine/scene';
import { normColor } from '../engine/color';
import { uid } from '../core/util';

export interface SvgImport { objects: Obj[]; warnings: string[]; width: number; height: number; assets: { id: string; name: string; mime: string; data: string }[]; count: number }

export function parseTransform(s: string | null): Mat {
  let m: Mat = I;
  if (!s) return m;
  const re = /(matrix|translate|scale|rotate|skewX|skewY)\s*\(([^)]*)\)/g;
  let r: RegExpExecArray | null;
  while ((r = re.exec(s))) {
    const a = r[2].split(/[\s,]+/).filter(Boolean).map(Number);
    let t: Mat = I;
    switch (r[1]) {
      case 'matrix': t = a.slice(0, 6) as Mat; break;
      case 'translate': t = T(a[0] || 0, a[1] || 0); break;
      case 'scale': t = [a[0], 0, 0, a[1] ?? a[0], 0, 0]; break;
      case 'rotate': {
        const rr = ((a[0] || 0) * Math.PI) / 180, c = Math.cos(rr), sn = Math.sin(rr);
        t = [c, sn, -sn, c, 0, 0];
        if (a.length >= 3) t = mul(mul(T(a[1], a[2]), t), T(-a[1], -a[2]));
        break;
      }
      case 'skewX': t = [1, 0, Math.tan(((a[0] || 0) * Math.PI) / 180), 1, 0, 0]; break;
      case 'skewY': t = [1, Math.tan(((a[0] || 0) * Math.PI) / 180), 0, 1, 0, 0]; break;
    }
    m = mul(m, t);
  }
  return m;
}

function arcToBez(x1: number, y1: number, rx: number, ry: number, phi: number, fa: number, fs: number, x2: number, y2: number): number[][] {
  if (!rx || !ry) return [[x1, y1, x2, y2, x2, y2]];
  rx = Math.abs(rx); ry = Math.abs(ry);
  const cp = Math.cos((phi * Math.PI) / 180), sp = Math.sin((phi * Math.PI) / 180);
  const dx = (x1 - x2) / 2, dy = (y1 - y2) / 2;
  const x1p = cp * dx + sp * dy, y1p = -sp * dx + cp * dy;
  const lam = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
  if (lam > 1) { rx *= Math.sqrt(lam); ry *= Math.sqrt(lam); }
  const sign = fa === fs ? -1 : 1;
  const num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p;
  const co = sign * Math.sqrt(Math.max(0, num / (rx * rx * y1p * y1p + ry * ry * x1p * x1p)));
  const cxp = (co * rx * y1p) / ry, cyp = (-co * ry * x1p) / rx;
  const cx = cp * cxp - sp * cyp + (x1 + x2) / 2, cy = sp * cxp + cp * cyp + (y1 + y2) / 2;
  const ang = (ux: number, uy: number, vx: number, vy: number) => {
    const a = Math.atan2(uy, ux), b = Math.atan2(vy, vx);
    return b - a;
  };
  let th1 = ang(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry);
  let dth = ang((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry);
  if (!fs && dth > 0) dth -= 2 * Math.PI; else if (fs && dth < 0) dth += 2 * Math.PI;
  const segs = Math.max(1, Math.ceil(Math.abs(dth) / (Math.PI / 2) - 1e-6)), d = dth / segs, out: number[][] = [];
  const k = (4 / 3) * Math.tan(d / 4);
  for (let i = 0; i < segs; i++) {
    const a1 = th1 + i * d, a2 = a1 + d;
    const e1 = [Math.cos(a1), Math.sin(a1)], e2 = [Math.cos(a2), Math.sin(a2)];
    const pt = (ex: number, ey: number) => [cp * rx * ex - sp * ry * ey + cx, sp * rx * ex + cp * ry * ey + cy];
    const c1 = pt(e1[0] - k * e1[1], e1[1] + k * e1[0]), c2 = pt(e2[0] + k * e2[1], e2[1] - k * e2[0]), en = pt(e2[0], e2[1]);
    out.push([c1[0], c1[1], c2[0], c2[1], en[0], en[1]]);
  }
  return out;
}

/** analisa o atributo d → lista de sub-caminhos */
export function parsePathD(d: string): PathData[] {
  const toks = d.match(/[a-zA-Z]|-?\d*\.?\d+(?:e[-+]?\d+)?/g) || [];
  const res: PathData[] = [];
  let cur: PNode[] = [], closed = false;
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, lcx = 0, lcy = 0, lastC = '';
  const num = () => parseFloat(toks[i++]);
  const flush = () => { if (cur.length) res.push({ n: cur, closed }); cur = []; closed = false; };
  const addC = (c1x: number, c1y: number, c2x: number, c2y: number, ex: number, ey: number) => {
    const p = cur[cur.length - 1];
    p.ox = c1x - p.x; p.oy = c1y - p.y;
    cur.push({ x: ex, y: ey, ix: c2x - ex, iy: c2y - ey, ox: 0, oy: 0, t: 'c' });
    lcx = c2x; lcy = c2y;
  };
  while (i < toks.length) {
    if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
    else if (cmd === 'M') cmd = 'L'; else if (cmd === 'm') cmd = 'l';
    const rel = cmd === cmd.toLowerCase(), C = cmd.toUpperCase();
    const ox = rel ? x : 0, oy = rel ? y : 0;
    switch (C) {
      case 'M': { flush(); x = num() + ox; y = num() + oy; sx = x; sy = y; cur = [node(x, y)]; break; }
      case 'L': { x = num() + ox; y = num() + oy; if (!cur.length) cur = [node(sx, sy)]; cur.push(node(x, y)); break; }
      case 'H': { x = num() + ox; cur.push(node(x, y)); break; }
      case 'V': { y = num() + oy; cur.push(node(x, y)); break; }
      case 'C': { const a = num() + ox, b = num() + oy, c = num() + ox, dd = num() + oy, e = num() + ox, f = num() + oy; addC(a, b, c, dd, e, f); x = e; y = f; break; }
      case 'S': {
        const c2x = num() + ox, c2y = num() + oy, e = num() + ox, f = num() + oy;
        const c1x = 'CS'.includes(lastC) ? 2 * x - lcx : x, c1y = 'CS'.includes(lastC) ? 2 * y - lcy : y;
        addC(c1x, c1y, c2x, c2y, e, f); x = e; y = f; break;
      }
      case 'Q': { const qx = num() + ox, qy = num() + oy, e = num() + ox, f = num() + oy; addC(x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), e + (2 / 3) * (qx - e), f + (2 / 3) * (qy - f), e, f); lcx = qx; lcy = qy; x = e; y = f; break; }
      case 'T': {
        const e = num() + ox, f = num() + oy;
        const qx = 'QT'.includes(lastC) ? 2 * x - lcx : x, qy = 'QT'.includes(lastC) ? 2 * y - lcy : y;
        addC(x + (2 / 3) * (qx - x), y + (2 / 3) * (qy - y), e + (2 / 3) * (qx - e), f + (2 / 3) * (qy - f), e, f); lcx = qx; lcy = qy; x = e; y = f; break;
      }
      case 'A': {
        const rx = num(), ry = num(), phi = num(), fa = num(), fs = num(), e = num() + ox, f = num() + oy;
        for (const s of arcToBez(x, y, rx, ry, phi, fa, fs, e, f)) addC(s[0], s[1], s[2], s[3], s[4], s[5]);
        x = e; y = f; break;
      }
      case 'Z': {
        closed = true;
        if (cur.length > 1) {
          const f = cur[0], l = cur[cur.length - 1];
          if (Math.hypot(f.x - l.x, f.y - l.y) < 1e-6) { f.ix = l.ix; f.iy = l.iy; cur.pop(); }
        }
        flush(); x = sx; y = sy; cur = []; break;
      }
      default: i++;
    }
    lastC = C;
    if (C !== 'Z' && C !== 'M' && !cur.length) cur = [];
  }
  flush();
  return res.filter((p) => p.n.length > 1);
}

type Style = Record<string, string>;
function parseStyleDecl(s: string): Style {
  const o: Style = {};
  s.split(';').forEach((kv) => { const i = kv.indexOf(':'); if (i > 0) o[kv.slice(0, i).trim()] = kv.slice(i + 1).trim(); });
  return o;
}

export function importSVG(text: string, fileName = 'SVG'): SvgImport {
  const warnings: string[] = [];
  const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = doc.documentElement;
  if (!root || root.nodeName.toLowerCase() !== 'svg' || doc.querySelector('parsererror')) throw new Error('SVG inválido: ' + (doc.querySelector('parsererror')?.textContent?.slice(0, 120) || 'raiz <svg> não encontrada'));
  const vb = (root.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
  const wAttr = parseFloat(root.getAttribute('width') || '') || (vb[2] ?? 0), hAttr = parseFloat(root.getAttribute('height') || '') || (vb[3] ?? 0);
  const width = vb.length === 4 && vb[2] ? vb[2] : wAttr || 512, height = vb.length === 4 && vb[3] ? vb[3] : hAttr || 512;
  const base: Mat = vb.length === 4 ? T(-vb[0], -vb[1]) : I;
  const objects: Obj[] = [], assets: SvgImport['assets'] = [];
  const byId = new Map<string, Element>();
  doc.querySelectorAll('[id]').forEach((e) => byId.set(e.getAttribute('id')!, e));
  // CSS simples
  const rules: { sel: string; st: Style }[] = [];
  doc.querySelectorAll('style').forEach((st) => {
    const re = /([^{}]+)\{([^}]*)\}/g; let m: RegExpExecArray | null;
    while ((m = re.exec(st.textContent || ''))) m[1].split(',').forEach((sel) => rules.push({ sel: sel.trim(), st: parseStyleDecl(m![2]) }));
  });
  const styleOf = (el: Element): Style => {
    const s: Style = {};
    for (const r of rules) { try { if (el.matches(r.sel)) Object.assign(s, r.st); } catch { /* seletor não suportado */ } }
    for (const a of ['fill', 'stroke', 'stroke-width', 'opacity', 'fill-opacity', 'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'font-size', 'font-family', 'font-weight', 'text-anchor', 'fill-rule'])
      if (el.hasAttribute(a)) s[a] = el.getAttribute(a)!;
    const st = el.getAttribute('style'); if (st) Object.assign(s, parseStyleDecl(st));
    return s;
  };
  const gradient = (ref: string, p: any, d: any) => {
    const id = /url\(#([^)]+)\)/.exec(ref)?.[1];
    let g = id ? byId.get(id) : null;
    if (!g) return false;
    let stopsEl = g;
    const href = g.getAttribute('xlink:href') || g.getAttribute('href');
    if (!g.querySelector('stop') && href?.startsWith('#')) stopsEl = byId.get(href.slice(1)) || g;
    const stops = [...stopsEl.querySelectorAll('stop')].map((s) => {
      const st = parseStyleDecl(s.getAttribute('style') || '');
      return normColor(st['stop-color'] || s.getAttribute('stop-color') || '#000');
    });
    if (!stops.length) return false;
    p.fill = stops[0]; p.fill2 = stops[stops.length - 1];
    const radial = g.nodeName.toLowerCase() === 'radialgradient';
    d.paint = { k: radial ? 'radial' : 'linear', angle: 0 };
    if (!radial) {
      const n = (a: string, def: number) => parseFloat(g!.getAttribute(a) || '') || def;
      const x1 = n('x1', 0), y1 = n('y1', 0), x2 = n('x2', 1), y2 = n('y2', 0);
      d.paint.angle = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
    }
    if (stops.length > 2) d.paint.mid = stops[Math.floor(stops.length / 2)];
    return true;
  };
  const applyStyle = (o: Obj, s: Style) => {
    const p = o.p, d = o.d;
    const fill = s.fill ?? '#000000';
    if (fill.startsWith('url(')) { if (!gradient(fill, p, d)) { p.fill = '#888888'; warnings.push(`Preenchimento "${fill}" não resolvido em «${o.name}» (usada cor neutra).`); } }
    else if (normColor(fill) === 'none') { d.paint = { k: 'none' }; }
    else p.fill = normColor(fill);
    const stroke = s.stroke ?? 'none';
    if (stroke.startsWith('url(')) { p.stroke = '#444444'; p.strokeWidth = parseFloat(s['stroke-width'] || '1'); warnings.push(`Contorno com gradiente em «${o.name}» convertido para cor sólida.`); }
    else if (normColor(stroke) !== 'none') { p.stroke = normColor(stroke); p.strokeWidth = parseFloat(s['stroke-width'] || '1') || 1; }
    else p.strokeWidth = 0;
    if (d.stroke) {
      if (s['stroke-linecap']) d.stroke.cap = s['stroke-linecap']; if (s['stroke-linejoin'] && s['stroke-linejoin'] !== 'miter-clip') d.stroke.join = s['stroke-linejoin'];
      if (s['stroke-dasharray'] && s['stroke-dasharray'] !== 'none') d.stroke.dash = s['stroke-dasharray'].replace(/,/g, ' ');
    }
    p.opacity = (parseFloat(s.opacity ?? '1') || 1) * (stroke === 'none' || stroke === undefined ? parseFloat(s['fill-opacity'] ?? '1') : 1);
  };
  const setLocal = (o: Obj, m: Mat) => { const dc = decompose(m); Object.assign(o.p, { x: dc.x, y: dc.y, rotation: dc.rotation, scaleX: dc.scaleX, scaleY: dc.scaleY, skewX: dc.skewX }); };
  const add = (type: ObjType, name: string, parent: string | null): Obj => { const o = newObj(type, name, {}, {}, parent); objects.push(o); return o; };
  const pathObj = (pds: PathData[], m: Mat, name: string, parent: string | null, s: Style) => {
    const o = add('path', name, parent);
    const first = pds[0];
    const { path, cx, cy } = recenterPath(first);
    o.d.path = path;
    if (pds.length > 1) o.d.sub = pds.slice(1).map((q) => ({ ...q, n: q.n.map((k) => ({ ...k, x: k.x - cx, y: k.y - cy })) }));
    if (s['fill-rule'] === 'nonzero' || !o.d.sub) delete o.d.evenodd; else o.d.evenodd = true;
    applyStyle(o, s);
    setLocal(o, mul(m, T(cx, cy)));
    return o;
  };
  let count = 0;
  const walk = (el: Element, parent: string | null, inh: Style, depth = 0) => {
    if (depth > 60) { warnings.push('Aninhamento excessivo ignorado.'); return; }
    const tag = el.nodeName.toLowerCase().replace(/^svg:/, '');
    if (['defs', 'style', 'title', 'desc', 'metadata', 'lineargradient', 'radialgradient', 'clippath', 'mask', 'filter', 'symbol', 'pattern', 'marker', 'script'].includes(tag)) return;
    if (el.getAttribute('display') === 'none' || el.getAttribute('visibility') === 'hidden') return;
    const m = parseTransform(el.getAttribute('transform'));
    const s: Style = { ...inh, ...styleOf(el) };
    const name = el.getAttribute('id') || el.getAttribute('inkscape:label') || tag;
    const n = (a: string, d = 0) => parseFloat(el.getAttribute(a) || '') || d;
    count++;
    let o: Obj | null = null;
    switch (tag) {
      case 'svg': case 'g': case 'a': {
        o = add('group', name, parent); setLocal(o, m);
        if (s.opacity) o.p.opacity = parseFloat(s.opacity); delete s.opacity;
        for (const c of Array.from(el.children)) walk(c, o.id, s, depth + 1);
        return;
      }
      case 'use': {
        const href = el.getAttribute('xlink:href') || el.getAttribute('href');
        const ref = href?.startsWith('#') ? byId.get(href.slice(1)) : null;
        if (!ref) { warnings.push('<use> com referência externa/inexistente ignorado.'); return; }
        o = add('group', name, parent); setLocal(o, mul(m, T(n('x'), n('y'))));
        const rt = ref.nodeName.toLowerCase();
        if (rt === 'symbol') for (const c of Array.from(ref.children)) walk(c, o.id, s, depth + 1); else walk(ref, o.id, s, depth + 1);
        return;
      }
      case 'path': {
        const pds = parsePathD(el.getAttribute('d') || '');
        if (!pds.length) return;
        pathObj(pds, m, name, parent, s); return;
      }
      case 'rect': {
        const w = n('width'), h = n('height'); if (!w || !h) return;
        o = add('rect', name, parent);
        Object.assign(o.p, { w, h, r: Math.max(n('rx'), n('ry')) });
        applyStyle(o, s); setLocal(o, mul(m, T(n('x') + w / 2, n('y') + h / 2))); return;
      }
      case 'circle': case 'ellipse': {
        const rx = tag === 'circle' ? n('r') : n('rx'), ry = tag === 'circle' ? n('r') : n('ry');
        if (!rx || !ry) return;
        o = add('ellipse', name, parent); Object.assign(o.p, { rx, ry });
        applyStyle(o, s); setLocal(o, mul(m, T(n('cx'), n('cy')))); return;
      }
      case 'line': {
        const pd = mkPath([[n('x1'), n('y1')], [n('x2'), n('y2')]]);
        const o2 = pathObj([pd], m, name, parent, { ...s, fill: 'none', stroke: s.stroke ?? '#000000' }); void o2; return;
      }
      case 'polyline': case 'polygon': {
        const nums = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
        const pts: [number, number][] = [];
        for (let k = 0; k + 1 < nums.length; k += 2) pts.push([nums[k], nums[k + 1]]);
        if (pts.length < 2) return;
        pathObj([mkPath(pts, tag === 'polygon')], m, name, parent, s); return;
      }
      case 'text': {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim(); if (!txt) return;
        o = add('text', name, parent);
        o.d.text = { text: txt, font: /serif/.test(s['font-family'] || '') && !/sans/.test(s['font-family'] || '') ? 'serif' : /mono/.test(s['font-family'] || '') ? 'mono' : 'sans', bold: /bold|[6-9]00/.test(s['font-weight'] || ''), anchor: s['text-anchor'] || 'start', onPath: '' };
        o.p.fontSize = parseFloat(s['font-size'] || '16') || 16;
        applyStyle(o, s); setLocal(o, mul(m, T(n('x'), n('y')))); warnings.push('Texto importado como texto editável (fontes podem diferir).'); return;
      }
      case 'image': {
        const href = el.getAttribute('xlink:href') || el.getAttribute('href') || '';
        if (!href.startsWith('data:')) { warnings.push('Imagem externa ignorada (apenas imagens incorporadas são suportadas offline).'); return; }
        const aid = uid('a'), mime = /^data:([^;,]+)/.exec(href)?.[1] || 'image/png';
        assets.push({ id: aid, name, mime, data: href });
        o = add('image', name, parent); o.d.asset = aid;
        Object.assign(o.p, { w: n('width', 100), h: n('height', 100) });
        setLocal(o, mul(m, T(n('x') + n('width', 100) / 2, n('y') + n('height', 100) / 2))); return;
      }
      default:
        warnings.push(`Elemento <${tag}> não suportado e ignorado.`);
    }
  };
  // contentor raiz
  const container = add('group', fileName.replace(/\.svg$/i, ''), null);
  const rs = styleOf(root);
  for (const c of Array.from(root.children)) walk(c, container.id, rs);
  setLocal(container, base);
  const uniq = [...new Set(warnings)];
  return { objects, warnings: uniq, width, height, assets, count };
}
