// Renderizador: cena avaliada → SVG. Separa a representação interna da apresentação.
import type { Evald, Project, R, Shot } from '../core/types';
import { esc, clamp, rad } from '../core/util';
import { evalShot, flatShots, locate } from './scene';
import { flatten, f2, mstr, pathD, polygonPts, starPts, varWidthPolygon } from './geom';

export interface SmilData { pos?: string; rot?: string; skew?: string; sc?: string; op?: string; fill?: string; stroke?: string }
export interface RenderOpts {
  W: number; H: number; quality: 'full' | 'balanced' | 'light';
  tint?: string; assets?: (id: string) => string | undefined; pre?: string;
  nest?: boolean; smil?: Map<string, SmilData>; solo?: boolean; ids?: boolean;
}
export const FONTS: Record<string, string> = {
  sans: "'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif", serif: "Georgia,'Times New Roman',serif",
  mono: "ui-monospace,Menlo,Consolas,monospace", display: "Impact,'Arial Black','Segoe UI',sans-serif", hand: "'Segoe Print','Comic Sans MS',cursive",
};
export const BLENDS = ['normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten', 'color-dodge', 'soft-light', 'difference'];

const VIS: Record<number, [number, number]> = { 1: [9, 10], 2: [11, 6], 3: [12, 3.2], 4: [6.5, 8], 5: [4.5, 5] };
export function faceSVG(p: any, ink: string): string {
  const eo = clamp(p.eyeOpen ?? 1, 0, 1.2), lx = (p.lookX || 0) * 3.5, ly = (p.lookY || 0) * 3, brow = clamp(p.brow || 0, -1, 1);
  let g = '';
  for (const s of [-1, 1]) {
    const ex = s * 15, ey = -4;
    if (eo < 0.12) g += `<path d="M${ex - 8} ${ey}Q${ex} ${ey + 3} ${ex + 8} ${ey}" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>`;
    else {
      g += `<ellipse cx="${ex}" cy="${ey}" rx="8.5" ry="${f2(9.5 * Math.min(eo, 1))}" fill="#fff" stroke="${ink}" stroke-width="1.6"/>`;
      g += `<ellipse cx="${f2(ex + lx)}" cy="${f2(ey + ly)}" rx="4.2" ry="${f2(4.8 * Math.min(1, eo + 0.25))}" fill="${ink}"/><circle cx="${f2(ex + lx + 1.3)}" cy="${f2(ey + ly - 1.5)}" r="1.2" fill="#fff"/>`;
    }
    const by = -21, xo = ex + s * 9, xi = ex - s * 9;
    g += `<path d="M${xo} ${f2(by - 3 * brow)}L${xi} ${f2(by + 6 * brow)}" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
  }
  const v = Math.round(p.viseme || 0), sm = clamp(p.smile ?? 0, -1, 1);
  if (VIS[v]) g += `<ellipse cx="0" cy="17" rx="${VIS[v][0]}" ry="${VIS[v][1]}" fill="#7a1f2b" stroke="${ink}" stroke-width="2.2"/>`;
  else if (v === 6) g += `<path d="M-9 17L9 17" stroke="${ink}" stroke-width="3" stroke-linecap="round"/>`;
  else g += `<path d="M-12 15Q0 ${f2(15 + sm * 14)} 12 15" fill="none" stroke="${ink}" stroke-width="2.8" stroke-linecap="round"/>`;
  return `<g transform="scale(${p.fs ?? 1})">${g}</g>`;
}

function patternDef(id: string, pt: any, c1: string, c2: string, o: RenderOpts): string {
  const s = pt.scale || 16;
  if (pt.k === 'image') {
    const href = pt.asset && o.assets?.(pt.asset);
    return href ? `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s * 8}" height="${s * 8}"><image xlink:href="${href}" width="${s * 8}" height="${s * 8}" preserveAspectRatio="xMidYMid slice"/></pattern>` : '';
  }
  let inner = '';
  switch (pt.pat) {
    case 'dots': inner = `<rect width="${s}" height="${s}" fill="${c2}"/><circle cx="${s / 2}" cy="${s / 2}" r="${s / 4}" fill="${c1}"/>`; break;
    case 'stripes': inner = `<rect width="${s}" height="${s}" fill="${c2}"/><rect width="${s / 2}" height="${s}" fill="${c1}"/>`; break;
    case 'grid': inner = `<rect width="${s}" height="${s}" fill="${c2}"/><path d="M0 0H${s}M0 0V${s}" stroke="${c1}" stroke-width="${Math.max(1, s / 8)}"/>`; break;
    default: inner = `<rect width="${s}" height="${s}" fill="${c2}"/><rect width="${s / 2}" height="${s / 2}" fill="${c1}"/><rect x="${s / 2}" y="${s / 2}" width="${s / 2}" height="${s / 2}" fill="${c1}"/>`;
  }
  return `<pattern id="${id}" patternUnits="userSpaceOnUse" width="${s}" height="${s}" patternTransform="rotate(${pt.angle || 0})">${inner}</pattern>`;
}

function fillRef(r: R, defs: string[], o: RenderOpts): string {
  const pt = r.o.d.paint || { k: 'solid' }, p = r.p;
  if (pt.k === 'none') return 'none';
  if (o.tint) return o.tint;
  const id = `${o.pre || ''}f${r.o.id}`;
  if (pt.k === 'linear') {
    const a = rad(pt.angle ?? 90), dx = Math.cos(a) / 2, dy = Math.sin(a) / 2;
    defs.push(`<linearGradient id="${id}" x1="${f2(0.5 - dx)}" y1="${f2(0.5 - dy)}" x2="${f2(0.5 + dx)}" y2="${f2(0.5 + dy)}"><stop offset="0" stop-color="${p.fill}"/>${pt.mid ? `<stop offset="0.5" stop-color="${pt.mid}"/>` : ''}<stop offset="1" stop-color="${p.fill2}"/></linearGradient>`);
    return `url(#${id})`;
  }
  if (pt.k === 'radial') {
    defs.push(`<radialGradient id="${id}" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="${p.fill}"/>${pt.mid ? `<stop offset="0.5" stop-color="${pt.mid}"/>` : ''}<stop offset="1" stop-color="${p.fill2}"/></radialGradient>`);
    return `url(#${id})`;
  }
  if (pt.k === 'pattern' || pt.k === 'image') {
    const d = patternDef(id, pt, p.fill, p.fill2, o);
    if (!d) return p.fill;
    defs.push(d);
    return `url(#${id})`;
  }
  return p.fill ?? 'none';
}
function strokeAttrs(r: R, o: RenderOpts, widthExtra = 0, color?: string): string {
  const p = r.p, st = r.o.d.stroke || {}, w = (p.strokeWidth || 0) + widthExtra;
  if (!(w > 0)) return 'stroke="none"';
  let dash = '';
  if (st.dash === 'dash') dash = `${w * 3} ${w * 2}`; else if (st.dash === 'dot') dash = `0.1 ${w * 2}`; else if (st.dash) dash = st.dash;
  return `stroke="${o.tint || color || p.stroke}" stroke-width="${f2(w)}" stroke-linecap="${st.dash === 'dot' ? 'round' : st.cap || 'round'}" stroke-linejoin="${st.join || 'round'}"${dash ? ` stroke-dasharray="${dash}"` : ''}${st.o != null && st.o < 1 ? ` stroke-opacity="${st.o}"` : ''}`;
}
function geom(r: R, attrs: string, inner = ''): string {
  const { o, p } = r;
  switch (o.type) {
    case 'rect': return `<rect x="${f2(-p.w / 2)}" y="${f2(-p.h / 2)}" width="${Math.max(0, f2(p.w))}" height="${Math.max(0, f2(p.h))}" rx="${f2(clamp(p.r || 0, 0, Math.min(p.w, p.h) / 2))}" ${attrs}>${inner}</rect>`;
    case 'ellipse': return `<ellipse rx="${Math.max(0, f2(p.rx))}" ry="${Math.max(0, f2(p.ry))}" ${attrs}>${inner}</ellipse>`;
    case 'polygon': return `<polygon points="${polygonPts(p.sides ?? 5, p.radius).map((q) => q.map(f2).join(',')).join(' ')}" ${attrs}>${inner}</polygon>`;
    case 'star': return `<polygon points="${starPts(p.points ?? 5, p.radius, p.inner ?? 0.45).map((q) => q.map(f2).join(',')).join(' ')}" ${attrs}>${inner}</polygon>`;
    case 'path': return `<path d="${pathD(p.shape ?? o.d.path)}${(o.d.sub || []).map(pathD).join('')}"${o.d.sub && o.d.evenodd ? ' fill-rule="evenodd"' : ''} ${attrs}>${inner}</path>`;
  }
  return '';
}

function filterDef(r: R, id: string, o: RenderOpts): string {
  if (o.quality === 'light') return '';
  const p = r.p, fx = r.o.d.fx || {};
  let s = '', cur = 'SourceGraphic';
  if (p.distort > 0 && o.quality === 'full') {
    s += `<feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="${cur}" in2="n" scale="${f2(p.distort)}" result="d"/>`;
    cur = 'd';
  }
  if (p.blur > 0) { s += `<feGaussianBlur in="${cur}" stdDeviation="${f2(p.blur)}" result="b"/>`; cur = 'b'; }
  if (p.shadow > 0) {
    s += `<feDropShadow in="${cur}" dx="${f2(p.shadowX)}" dy="${f2(p.shadowY)}" stdDeviation="${f2(p.shadowBlur / 2)}" flood-color="${fx.shadowColor || '#000'}" flood-opacity="${f2(clamp(p.shadow, 0, 1))}" result="s"/>`;
    cur = 's';
  }
  if (p.glow > 0) {
    s += `<feGaussianBlur in="${cur}" stdDeviation="${f2(4 + p.glow * 8)}" result="gb"/><feFlood flood-color="${fx.glowColor || '#ffd24a'}" flood-opacity="${f2(clamp(p.glow, 0, 1))}"/><feComposite in2="gb" operator="in" result="gc"/><feMerge><feMergeNode in="gc"/><feMergeNode in="${cur}"/></feMerge>`;
  }
  if (!s) return '';
  return `<filter id="${id}" x="-50%" y="-50%" width="200%" height="200%" color-interpolation-filters="sRGB">${s}</filter>`;
}

function textEl(r: R, ev: Evald, defs: string[], o: RenderOpts, fill: string, anim = ''): string {
  const t = r.o.d.text || {}, p = r.p;
  let txt = String(t.text ?? '');
  if (p.reveal < 1) txt = txt.slice(0, Math.ceil(txt.length * clamp(p.reveal, 0, 1)));
  const base = `font-family="${(FONTS[t.font] || FONTS.sans).replace(/"/g, "'")}" font-size="${f2(p.fontSize)}" font-weight="${t.bold ? 700 : 400}" letter-spacing="${f2(p.tracking || 0)}" text-anchor="${t.anchor || 'middle'}" fill="${fill}" ${strokeAttrs(r, o)} paint-order="stroke"`;
  const tp = t.onPath && ev.byId.get(t.onPath);
  if (tp && tp.o.type === 'path') {
    const id = `${o.pre || ''}tp${r.o.id}`;
    defs.push(`<path id="${id}" d="${pathD(tp.p.shape ?? tp.o.d.path)}"/>`);
    return `<text ${base}><textPath xlink:href="#${id}" startOffset="${t.anchor === 'start' ? '0%' : t.anchor === 'end' ? '100%' : '50%'}">${esc(txt)}</textPath>${anim}</text>`;
  }
  const lines = txt.split('\n');
  const body = lines.length === 1 ? esc(txt) : lines.map((l, i) => `<tspan x="0" dy="${i ? '1.15em' : 0}">${esc(l)}</tspan>`).join('');
  return `<text ${base}>${body}${anim}</text>`;
}

function shapeInner(r: R, ev: Evald, defs: string[], o: RenderOpts): string {
  const { o: ob, p } = r, sm = o.smil?.get(ob.id);
  const fill = fillRef(r, defs, o);
  const fillAnim = sm?.fill || '', strokeAnim = sm?.stroke || '';
  switch (ob.type) {
    case 'face': return faceSVG(p, o.tint || ob.d.ink || '#2b1b17');
    case 'image': {
      const href = ob.d.asset && o.assets?.(ob.d.asset);
      return href ? `<image xlink:href="${href}" x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" preserveAspectRatio="none"/>` : `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" fill="#ddd" stroke="#999"/>`;
    }
    case 'text': return textEl(r, ev, defs, o, fill, fillAnim);
    default: {
      let s = '';
      const st = ob.d.stroke || {};
      if (st.w2 > 0 && p.strokeWidth > 0) s += geom(r, `fill="none" ${strokeAttrs(r, o, st.w2 * 2, st.c2)}`);
      if (ob.type === 'path' && (st.vs !== 1 || st.ve !== 1) && p.strokeWidth > 0) {
        const pts = flatten(p.shape ?? ob.d.path, 3);
        s += `<polygon points="${varWidthPolygon(pts, p.strokeWidth, st.vs ?? 1, st.ve ?? 1)}" fill="${o.tint || p.stroke}">${strokeAnim ? strokeAnim.replace(/attributeName="stroke"/g, 'attributeName="fill"') : ''}</polygon>`;
        if (fill !== 'none') s += geom(r, `fill="${fill}" stroke="none"`, fillAnim);
        return s;
      }
      const inner = (fillAnim || '') + (strokeAnim || '');
      s += geom(r, `fill="${fill}" ${strokeAttrs(r, o)}`, inner);
      return s;
    }
  }
}

function hasSolo(ev: Evald) { for (const r of ev.byId.values()) if (r.o.solo) return true; return false; }
function soloKeep(ev: Evald): Set<string> {
  const keep = new Set<string>();
  const mark = (r: R) => { keep.add(r.o.id); r.kids.forEach(mark); };
  for (const r of ev.byId.values()) if (r.o.solo) {
    mark(r);
    let c: R | undefined = r;
    while (c && c.o.parent) { c = ev.byId.get(c.o.parent); if (c) keep.add(c.o.id); }
  }
  return keep;
}

export function contentSVG(ev: Evald, o: RenderOpts): string {
  const defs: string[] = [];
  const keep = o.solo && hasSolo(ev) ? soloKeep(ev) : null;
  const node = (r: R, parentHidden = false): string => {
    const ob = r.o, p = r.p;
    if (!ob.visible || parentHidden || (keep && !keep.has(ob.id))) return '';
    if (ob.type === 'ctrl') return '';
    if (p.opacity <= 0) return '';
    let attrs = o.ids === false ? '' : `data-id="${ob.id}" `;
    if (ob.blend && ob.blend !== 'normal') attrs += `style="mix-blend-mode:${ob.blend}" `;
    const fxId = `${o.pre || ''}x${ob.id}`;
    const fd = o.quality === 'light' ? '' : filterDef(r, fxId, o);
    if (fd) { defs.push(fd); attrs += `filter="url(#${fxId})" `; }
    const sm = o.smil?.get(ob.id);
    if (!sm && p.opacity < 1) attrs += `opacity="${f2(p.opacity)}" `;
    let inner = ob.type === 'group' || ob.type === 'bone' ? r.kids.map((k) => node(k)).join('') : shapeInner(r, ev, defs, o);
    if (ob.type !== 'group' && ob.type !== 'bone' && r.kids.length) inner += r.kids.map((k) => node(k)).join('');
    if (!o.nest) return `<g ${attrs}transform="${mstr(r.lm)}">${inner}</g>`;
    const pv = (p.px || 0), pw = (p.py || 0);
    return `<g ${attrs}${sm?.op ? `opacity="${f2(p.opacity)}"` : ''}>${sm?.op || ''}<g transform="translate(${f2(p.x)} ${f2(p.y)})">${sm?.pos || ''}<g transform="rotate(${f2(p.rotation)})">${sm?.rot || ''}<g transform="skewX(${f2(p.skewX || 0)})">${sm?.skew || ''}<g transform="scale(${f2(p.scaleX)} ${f2(p.scaleY)})">${sm?.sc || ''}<g transform="translate(${f2(-pv)} ${f2(-pw)})">${inner}</g></g></g></g></g></g>`;
  };
  const body = ev.roots.map((r) => node(r)).join('');
  return `<defs>${defs.join('')}</defs>${body}`;
}

export function camMat(cam: { x: number; y: number; zoom: number; rotation: number }, W: number, H: number) {
  return `translate(${W / 2} ${H / 2}) rotate(${f2(-cam.rotation)}) scale(${f2(cam.zoom)}) translate(${f2(-cam.x)} ${f2(-cam.y)})`;
}
export function shotLayer(project: Project, shot: Shot, f: number, o: RenderOpts, camera = true, ev?: Evald): string {
  ev = ev ?? evalShot(shot, f, project.fps);
  const content = contentSVG(ev, o);
  return camera ? `<rect width="${o.W}" height="${o.H}" fill="${o.tint ? 'none' : shot.bg}"/><g transform="${camMat(ev.cam, o.W, o.H)}">${content}</g>` : content;
}
const NS = 'xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"';
export function svgWrap(W: number, H: number, body: string, outW = W, outH = H) {
  return `<svg ${NS} viewBox="0 0 ${W} ${H}" width="${outW}" height="${outH}">${body}</svg>`;
}
/** Quadro completo do episódio (com câmara e transições). */
export function frameSVG(project: Project, g: number, o: Omit<RenderOpts, 'W' | 'H'> & { transitions?: boolean; outW?: number; outH?: number }, current?:Evald): string {
  const W = project.width, H = project.height;
  const loc = locate(project, g);
  if (!loc) return svgWrap(W, H, `<rect width="${W}" height="${H}" fill="#fff"/>`);
  const { fs, f } = loc;
  const oo: RenderOpts = { ...o, W, H };
  const B = shotLayer(project, fs.shot, f, { ...oo, pre: 'b_' }, true, current);
  const tr = fs.shot.trIn;
  const fl = flatShots(project);
  let out = `<g clip-path="url(#clipall)">${B}</g>`;
  if (o.transitions !== false && tr.type !== 'cut' && f < tr.dur && fs.idx > 0) {
    const prev = fl[fs.idx - 1].shot;
    const A = shotLayer(project, prev, prev.dur - 1, { ...oo, pre: 'a_' });
    const pr = (f + 1) / (tr.dur + 1);
    switch (tr.type) {
      case 'fade': out = `<g>${A}</g><g opacity="${f2(pr)}">${B}</g>`; break;
      case 'dip': out = pr < 0.5 ? `<g>${A}</g><rect width="${W}" height="${H}" fill="#000" opacity="${f2(pr * 2)}"/>` : `<g>${B}</g><rect width="${W}" height="${H}" fill="#000" opacity="${f2((1 - pr) * 2)}"/>`; break;
      case 'wipe': out = `<g>${A}</g><clipPath id="trc"><rect width="${f2(W * pr)}" height="${H}"/></clipPath><g clip-path="url(#trc)">${B}</g>`; break;
      case 'slide': out = `<g transform="translate(${f2(-W * pr * 0.35)} 0)">${A}</g><g transform="translate(${f2(W * (1 - pr))} 0)">${B}</g>`; break;
      case 'iris': out = `<g>${A}</g><clipPath id="trc"><circle cx="${W / 2}" cy="${H / 2}" r="${f2(pr * Math.hypot(W, H) / 2)}"/></clipPath><g clip-path="url(#trc)">${B}</g>`; break;
    }
  }
  return svgWrap(W, H, `<clipPath id="clipall"><rect width="${W}" height="${H}"/></clipPath>${out}`, o.outW ?? W, o.outH ?? H);
}
