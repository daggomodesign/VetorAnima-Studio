import { turnFoxItem } from './turnfox';
import {fox} from './fox';
import {collection,streetKit} from './collection';
// Biblioteca global offline (assets originais, licença CC0) + miniaturas.
import type { LibItem, Obj, ObjType, Shot } from '../core/types';
import { newObj, newShot, evalShot } from '../engine/scene';
import { contentSVG } from '../engine/render';
import { CHAR_STYLES, buildCharacter, FACE_POSES, MOTIONS, motionToLib } from '../rig/characters';
import { fitPoints, mkPath } from '../engine/geom';

const LIC = 'Original Vetorano — CC0 (domínio público)';
export class B {
  objs: Obj[] = [];
  a(type: ObjType, name: string, p: any = {}, d: any = {}, parent: Obj | null = null, role?: string) {
    const o = newObj(type, name, { strokeWidth: 0, ...p }, d, parent?.id ?? null);
    if (role) o.role = role; this.objs.push(o); return o;
  }
}
const item = (id: string, kind: string, name: string, ext: [number, number, number, number], f: (b: B) => void, tags: string[] = []): LibItem => {
  const b = new B(); f(b);
  return { id, kind, name, objects: b.objs, tracks: {}, ik: [], ext, license: LIC, tags };
};
const poly = (pts: [number, number][]) => fitPoints(pts, true, 0);

const props: LibItem[] = [
  item('p-building', 'object', 'Edifício com janelas', [-110, -380, 110, 10], (b) => {
    const g = b.a('group', 'Edifício');
    b.a('rect', 'Corpo', { w: 200, h: 360, y: -180, fill: '#3b4a6b' }, {}, g);
    b.a('rect', 'Janelas', { w: 170, h: 320, y: -190, fill: '#ffd978', fill2: '#3b4a6b' }, { paint: { k: 'pattern', pat: 'checker', scale: 22 } }, g);
    b.a('rect', 'Telhado', { w: 210, h: 14, y: -366, fill: '#252f47' }, {}, g);
    b.a('rect', 'Antena', { w: 4, h: 40, y: -392, fill: '#252f47' }, {}, g);
  }, ['cidade', 'tóquio', 'edifício']),
  item('p-tower', 'scenery', 'Torre de Tóquio (silhueta)', [-80, -400, 80, 10], (b) => {
    const g = b.a('group', 'Torre');
    const t = b.a('path', 'Estrutura', { fill: '#e8512f', fill2: '#ffffff' }, { paint: { k: 'linear', angle: 90 } }, g);
    t.d.path = poly([[-70, 0], [-14, -230], [-5, -330], [-3, -400], [3, -400], [5, -330], [14, -230], [70, 0], [40, 0], [0, -150], [-40, 0]]);
    b.a('rect', 'Plataforma', { w: 64, h: 12, y: -230, fill: '#fff' }, {}, g);
  }, ['tóquio', 'ponto de referência']),
  item('p-torii', 'object', 'Portão Torii', [-110, -230, 110, 10], (b) => {
    const g = b.a('group', 'Torii'), c = '#d8392b';
    b.a('rect', 'Pilar E', { w: 22, h: 220, x: -70, y: -110, fill: c }, {}, g);
    b.a('rect', 'Pilar D', { w: 22, h: 220, x: 70, y: -110, fill: c }, {}, g);
    b.a('rect', 'Nuki', { w: 170, h: 14, y: -170, fill: c }, {}, g);
    const k = b.a('path', 'Kasagi', { fill: '#1b1b1f' }, {}, g);
    k.d.path = poly([[-112, -214], [-90, -228], [90, -228], [112, -214], [100, -200], [-100, -200]]);
    b.a('rect', 'Gakuzuka', { w: 20, h: 28, y: -192, fill: '#1b1b1f' }, {}, g);
  }, ['templo', 'japão']),
  item('p-sakura', 'object', 'Cerejeira em flor', [-120, -260, 120, 10], (b) => {
    const g = b.a('group', 'Cerejeira');
    const t = b.a('path', 'Tronco', { fill: '#5a3a2a' }, {}, g);
    t.d.path = poly([[-14, 0], [-8, -90], [-26, -150], [-12, -160], [0, -110], [14, -160], [28, -150], [8, -90], [16, 0]]);
    for (const [x, y, r] of [[-60, -170, 60], [0, -215, 66], [64, -168, 58], [-10, -150, 55]]) b.a('ellipse', 'Copa', { x, y, rx: r, ry: r * 0.8, fill: '#ffb7d0', opacity: 0.95 }, {}, g);
  }, ['natureza', 'primavera']),
  item('p-lamp', 'object', 'Candeeiro de rua', [-50, -250, 50, 10], (b) => {
    const g = b.a('group', 'Candeeiro');
    b.a('rect', 'Poste', { w: 10, h: 230, y: -115, fill: '#2b2f3a' }, {}, g);
    b.a('rect', 'Braço', { w: 50, h: 8, x: 20, y: -228, fill: '#2b2f3a' }, {}, g);
    b.a('ellipse', 'Luz', { rx: 16, ry: 9, x: 40, y: -218, fill: '#fff3b0', glow: 0.8 }, {}, g);
  }, ['rua']),
  item('p-vending', 'object', 'Máquina de venda', [-40, -130, 40, 10], (b) => {
    const g = b.a('group', 'Máquina');
    b.a('rect', 'Corpo', { w: 70, h: 120, y: -60, r: 6, fill: '#e8512f' }, {}, g);
    b.a('rect', 'Visor', { w: 52, h: 60, y: -78, fill: '#00e5ff', fill2: '#ff2e93' }, { paint: { k: 'pattern', pat: 'stripes', scale: 12 } }, g);
    b.a('rect', 'Ranhura', { w: 40, h: 12, y: -22, r: 3, fill: '#222' }, {}, g);
  }, ['rua', 'japão']),
  item('p-lantern', 'object', 'Lanterna (chōchin)', [-30, -60, 30, 50], (b) => {
    const g = b.a('group', 'Lanterna');
    b.a('rect', 'Tampa', { w: 26, h: 8, y: -42, fill: '#1b1b1f' }, {}, g);
    b.a('ellipse', 'Corpo', { rx: 24, ry: 36, fill: '#e8312f', glow: 0.7 }, {}, g);
    b.a('rect', 'Base', { w: 26, h: 8, y: 42, fill: '#1b1b1f' }, {}, g);
    for (const y of [-16, 0, 16]) { const l = b.a('path', 'Nervura', { stroke: '#8a1a18', strokeWidth: 1.5, fill: 'none' }, {}, g); l.d.path = mkPath([[-22, y], [22, y]]); }
  }, ['japão', 'decoração']),
  item('p-neon', 'object', 'Letreiro néon', [-90, -50, 90, 50], (b) => {
    const g = b.a('group', 'Letreiro');
    b.a('rect', 'Painel', { w: 170, h: 80, r: 8, fill: '#1a1033', stroke: '#ff2e93', strokeWidth: 4, glow: 0.7 }, {}, g);
    b.a('text', 'Texto', { fontSize: 44, fill: '#00e5ff', glow: 0.9, y: 14 }, { text: { text: 'RAMEN', font: 'display', bold: true, anchor: 'middle', onPath: '' } }, g);
  }, ['néon', 'letreiro']),
  item('p-cloud', 'object', 'Nuvem', [-110, -50, 110, 40], (b) => {
    const g = b.a('group', 'Nuvem');
    for (const [x, y, rx, ry] of [[-50, 8, 50, 26], [0, -8, 56, 34], [52, 6, 50, 26], [0, 14, 90, 20]]) b.a('ellipse', 'Puff', { x, y, rx, ry, fill: '#ffffff', opacity: 0.92 }, {}, g);
  }, ['céu']),
  item('p-moon', 'object', 'Lua cheia', [-70, -70, 70, 70], (b) => {
    const g = b.a('group', 'Lua');
    b.a('ellipse', 'Disco', { rx: 52, ry: 52, fill: '#fff6d6', fill2: '#e6d9a8', glow: 0.9 }, { paint: { k: 'radial' } }, g);
    for (const [x, y, r] of [[-14, -10, 10], [16, 14, 8], [10, -22, 6]]) b.a('ellipse', 'Cratera', { x, y, rx: r, ry: r, fill: '#e6d9a8', opacity: 0.7 }, {}, g);
  }, ['céu', 'noite']),
  item('p-sun', 'object', 'Sol nascente', [-90, -90, 90, 90], (b) => {
    b.a('ellipse', 'Sol', { rx: 70, ry: 70, fill: '#fff1b8', fill2: '#ff7a3d', glow: 1 }, { paint: { k: 'radial' } });
  }, ['céu', 'dia']),
  item('p-car', 'object', 'Carro', [-120, -90, 120, 20], (b) => {
    const g = b.a('group', 'Carro');
    const body = b.a('path', 'Carroçaria', { fill: '#f5c518', stroke: '#2b1b17', strokeWidth: 3 }, {}, g);
    body.d.path = poly([[-115, -8], [-115, -38], [-80, -44], [-50, -78], [40, -78], [76, -44], [115, -36], [115, -8]]);
    b.a('path', 'Janela', { fill: '#bfe8ff' }, { path: poly([[-44, -46], [-34, -70], [-2, -70], [-2, -46]]) }, g);
    b.a('path', 'Janela 2', { fill: '#bfe8ff' }, { path: poly([[8, -46], [8, -70], [36, -70], [58, -46]]) }, g);
    for (const x of [-68, 68]) b.a('ellipse', 'Roda', { x, y: -6, rx: 20, ry: 20, fill: '#222', stroke: '#888', strokeWidth: 5 }, {}, g);
  }, ['veículo', 'rua']),
  item('p-bench', 'object', 'Banco de jardim', [-60, -60, 60, 10], (b) => {
    const g = b.a('group', 'Banco');
    b.a('rect', 'Assento', { w: 110, h: 10, y: -30, fill: '#7b5b3a' }, {}, g);
    b.a('rect', 'Costas', { w: 110, h: 24, y: -56, fill: '#7b5b3a' }, {}, g);
    for (const x of [-46, 46]) b.a('rect', 'Perna', { w: 8, h: 30, x, y: -14, fill: '#333' }, {}, g);
  }, ['parque']),
  item('p-crosswalk', 'object', 'Passadeira', [-200, -40, 200, 40], (b) => {
    b.a('rect', 'Riscas', { w: 400, h: 70, fill: '#ffffff', fill2: '#4a4f5c' }, { paint: { k: 'pattern', pat: 'stripes', scale: 40 } });
  }, ['rua']),
  item('p-train', 'object', 'Comboio (carruagem)', [-300, -130, 300, 20], (b) => {
    const g = b.a('group', 'Carruagem');
    b.a('rect', 'Corpo', { w: 580, h: 130, y: -70, r: 24, fill: '#e8e8f0', stroke: '#2b1b17', strokeWidth: 3 }, {}, g);
    b.a('rect', 'Faixa', { w: 580, h: 16, y: -60, fill: '#00a0e9' }, {}, g);
    b.a('rect', 'Janelas', { w: 520, h: 40, y: -96, fill: '#bfe8ff', fill2: '#4a5a7a' }, { paint: { k: 'pattern', pat: 'stripes', scale: 80 } }, g);
  }, ['veículo', 'japão']),
  item('p-speed', 'effect', 'Linhas de velocidade', [-160, -80, 160, 80], (b) => {
    const g = b.a('group', 'Velocidade');
    for (let i = 0; i < 9; i++) { const l = b.a('path', 'Linha', { stroke: '#ffffff', strokeWidth: 3, fill: 'none', opacity: 0.8 }, {}, g); l.d.path = mkPath([[-150 + (i % 3) * 30, -70 + i * 17], [150 - (i % 4) * 25, -70 + i * 17]]); }
  }, ['efeito', 'ação']),
];

const BODY_POSES: Record<string, Record<string, Record<string, number>>> = {
  'De pé': { armL: { rotation: 8 }, armR: { rotation: -4 }, foreL: { rotation: -14 }, foreR: { rotation: -14 }, thighL: { rotation: 0 }, thighR: { rotation: 0 }, shinL: { rotation: 0 }, shinR: { rotation: 0 }, torso: { rotation: 3 } },
  'Braços para cima': { armL: { rotation: -165 }, armR: { rotation: -160 }, foreL: { rotation: -10 }, foreR: { rotation: -10 }, torso: { rotation: -4 } },
  'Afastar-se (alerta)': { thighL: { rotation: -22 }, thighR: { rotation: 18 }, shinL: { rotation: 6 }, shinR: { rotation: 30 }, armL: { rotation: -40 }, foreL: { rotation: -70 }, armR: { rotation: -50 }, foreR: { rotation: -80 }, torso: { rotation: 10 } },
  'Agachado': { thighL: { rotation: -75 }, thighR: { rotation: -70 }, shinL: { rotation: 120 }, shinR: { rotation: 115 }, hips: { y: -85 }, torso: { rotation: 25 }, armL: { rotation: -30 }, foreL: { rotation: -60 } },
  'Pensativo': { armL: { rotation: -70 }, foreL: { rotation: -130 }, head: { rotation: 8 }, torso: { rotation: 2 } },
};
const poses = Object.entries(BODY_POSES).map(([n, d]): LibItem => ({ id: 'pose-' + n, kind: 'pose', name: 'Pose: ' + n, objects: [], tracks: {}, ik: [], ext: [0, 0, 1, 1], license: LIC, data: d }));
const faces = Object.entries(FACE_POSES).map(([n, d]): LibItem => ({ id: 'face-' + n, kind: 'expression', name: 'Expressão: ' + n, objects: [], tracks: {}, ik: [], ext: [-30, -40, 30, 40], license: LIC, data: d }));
const chars = CHAR_STYLES.map((s, i): LibItem => { const b = buildCharacter(s); return { id: 'char-' + i, kind: 'character', name: s.name, objects: b.objects, tracks: b.tracks, ik: b.ik, ext: [-90, -330, 90, 10], license: LIC, tags: ['personagem', 'rig', 'editável'] }; });
const parts: LibItem[] = [
  item('part-hand-open', 'part', 'Mão aberta', [-30, -40, 30, 40], (b) => { const g = b.a('group', 'Mão aberta'); b.a('ellipse', 'Palma', { rx: 20, ry: 22, fill: '#f5c9a0', stroke: '#2b1b17', strokeWidth: 2.5 }, {}, g); for (let i = 0; i < 4; i++) b.a('rect', 'Dedo', { w: 8, h: 24, r: 4, x: -15 + i * 10, y: -26, rotation: -12 + i * 8, fill: '#f5c9a0', stroke: '#2b1b17', strokeWidth: 2 }, {}, g); b.a('rect', 'Polegar', { w: 9, h: 22, r: 4, x: 22, y: -2, rotation: 55, fill: '#f5c9a0', stroke: '#2b1b17', strokeWidth: 2 }, {}, g); }, ['mão']),
  item('part-hand-fist', 'part', 'Punho', [-30, -30, 30, 30], (b) => { const g = b.a('group', 'Punho'); b.a('rect', 'Punho', { w: 38, h: 34, r: 14, fill: '#f5c9a0', stroke: '#2b1b17', strokeWidth: 2.5 }, {}, g); for (let i = 0; i < 3; i++) b.a('path', 'Dobra', { stroke: '#2b1b17', strokeWidth: 1.5, fill: 'none' }, { path: mkPath([[-10 + i * 10, -6], [-10 + i * 10, 8]]) }, g); }, ['mão']),
  item('part-head-round', 'part', 'Cabeça redonda', [-45, -45, 45, 45], (b) => { const g = b.a('group', 'Cabeça'); b.a('ellipse', 'Crânio', { rx: 40, ry: 42, fill: '#f5c9a0', stroke: '#2b1b17', strokeWidth: 2.5 }, {}, g); b.a('face', 'Rosto', { x: 6 }, { ink: '#2b1b17' }, g, 'face'); }, ['cabeça', 'rosto']),
  item('part-head-square', 'part', 'Cabeça quadrada', [-45, -45, 45, 45], (b) => { const g = b.a('group', 'Cabeça'); b.a('rect', 'Crânio', { w: 80, h: 82, r: 22, fill: '#e0a878', stroke: '#2b1b17', strokeWidth: 2.5 }, {}, g); b.a('face', 'Rosto', {}, { ink: '#2b1b17' }, g, 'face'); }, ['cabeça', 'rosto']),
  item('part-robot', 'part', 'Cabeça de robô', [-45, -45, 45, 45], (b) => { const g = b.a('group', 'Robô'); b.a('rect', 'Crânio', { w: 80, h: 70, r: 12, fill: '#a5b4ff', stroke: '#2b1b17', strokeWidth: 3 }, {}, g); b.a('face', 'Rosto', {}, { ink: '#0b1026' }, g, 'face'); b.a('rect', 'Antena', { w: 4, h: 18, y: -44, fill: '#2b1b17' }, {}, g); b.a('ellipse', 'Luz', { rx: 6, ry: 6, y: -54, fill: '#ff2e93', glow: 0.8 }, {}, g); }, ['cabeça']),
];
const tex = (id: string, name: string, p: any, paint: any): LibItem => item(id, 'texture', name, [-100, -100, 100, 100], (b) => b.a('rect', name, { w: 200, h: 200, ...p }, { paint }), ['textura', 'preenchimento']);
const textures = [
  tex('t-dots', 'Pontos', { fill: '#ff2e93', fill2: '#fff0f6' }, { k: 'pattern', pat: 'dots', scale: 20 }),
  tex('t-stripes', 'Riscas', { fill: '#00a0e9', fill2: '#ffffff' }, { k: 'pattern', pat: 'stripes', scale: 24 }),
  tex('t-grid', 'Grelha', { fill: '#34408a', fill2: '#e8ecff' }, { k: 'pattern', pat: 'grid', scale: 28 }),
  tex('t-check', 'Xadrez', { fill: '#222222', fill2: '#f2f2f2' }, { k: 'pattern', pat: 'checker', scale: 32 }),
  tex('t-sunset', 'Gradiente pôr do sol', { fill: '#ff7a59', fill2: '#3a2a6b' }, { k: 'linear', angle: 90 }),
  tex('t-radial', 'Gradiente radial néon', { fill: '#fff1b8', fill2: '#ff2e93' }, { k: 'radial' }),
];
const FX: Record<string, any> = {
  'Brilho néon': { p: { glow: 0.9 } }, 'Sombra suave': { p: { shadow: 0.5, shadowX: 6, shadowY: 10, shadowBlur: 14 } },
  'Desfoque de profundidade': { p: { blur: 4 } }, 'Distorção ondulada': { p: { distort: 14 } }, 'Sem efeitos': { p: { glow: 0, shadow: 0, blur: 0, distort: 0 } },
};
const fxs = Object.entries(FX).map(([n, d]): LibItem => ({ id: 'fx-' + n, kind: 'effect-preset', name: n, objects: [], tracks: {}, ik: [], ext: [0, 0, 1, 1], license: LIC, data: d }));

export const BUILTIN_LIBRARY: LibItem[] = [...chars, fox(), turnFoxItem(), ...collection, ...streetKit, ...props, ...parts, ...faces, ...poses, ...MOTIONS.map(motionToLib), ...textures, ...fxs];
export const CATEGORIES: { id: string; pt: string; kinds: string[] }[] = [
  { id: 'all', pt: 'Tudo', kinds: [] }, { id: 'character', pt: 'Personagens', kinds: ['character'] }, { id: 'part', pt: 'Partes corporais, mãos e rostos', kinds: ['part'] },
  { id: 'pose', pt: 'Poses', kinds: ['pose'] }, { id: 'expression', pt: 'Expressões', kinds: ['expression'] }, { id: 'motion', pt: 'Movimentos', kinds: ['motion'] },
  { id: 'object', pt: 'Objetos e decoração', kinds: ['object'] }, { id: 'scenery', pt: 'Cenários', kinds: ['scenery'] }, { id: 'texture', pt: 'Texturas', kinds: ['texture'] },
  { id: 'effect', pt: 'Efeitos', kinds: ['effect', 'effect-preset'] },
];

const thumbCache = new Map<string, string>();
export function thumbSVG(it: LibItem, size = 96): string {
  const key = it.id + size;
  const hit = thumbCache.get(key); if (hit) return hit;
  let body = '', vb = '0 0 100 100';
  const ink = '#6b7280';
  if (it.kind === 'motion') body = `<g fill="none" stroke="#0e9f8e" stroke-width="5" stroke-linecap="round"><circle cx="50" cy="22" r="10"/><path d="M50 32V62M50 40L32 54M50 40L68 52M50 62L34 86M50 62L70 82"/></g>`;
  else if (it.kind === 'pose') body = `<g fill="none" stroke="#7c4dff" stroke-width="5" stroke-linecap="round"><circle cx="50" cy="22" r="10"/><path d="M50 32V62M50 40L28 30M50 40L72 30M50 62L38 88M50 62L62 88"/></g>`;
  else if (it.kind === 'effect-preset') body = `<circle cx="50" cy="50" r="22" fill="#ffd24a" opacity=".35"/><circle cx="50" cy="50" r="12" fill="#ff9500"/>`;
  else if (it.kind === 'expression') {
    const s: Shot = newShot('t'); const f = newObj('face', 'f', { ...it.data }); s.objects.push(f);
    body = `<g transform="translate(50 50) scale(1.5)"><circle r="34" fill="#f5c9a0" stroke="#2b1b17" stroke-width="2"/>${contentSVG(evalShot(s, 0, 24), { W: 1, H: 1, quality: 'light', ids: false })}</g>`;
  } else {
    const [x0, y0, x1, y1] = it.ext, w = x1 - x0, h = y1 - y0, m = Math.max(w, h) * 0.06;
    vb = `${x0 - m - (Math.max(w, h) - w) / 2} ${y0 - m - (Math.max(w, h) - h) / 2} ${Math.max(w, h) + 2 * m} ${Math.max(w, h) + 2 * m}`;
    const s = newShot('t'); s.objects = it.objects; s.tracks = it.tracks;
    body = contentSVG(evalShot(s, 0, 24), { W: 100, H: 100, quality: 'light', ids: false });
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb}" width="${size}" height="${size}" color="${ink}">${body}</svg>`;
  thumbCache.set(key, svg);
  return svg;
}
