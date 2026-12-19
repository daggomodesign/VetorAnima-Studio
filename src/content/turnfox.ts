// Faísca 360° — personagem com giro 2.5D (vistas por paralaxe num cilindro imaginário).
// Não é um modelo 3D: cada parte é um desenho 2D com regras simples de deslocamento,
// escorço, visibilidade e ordem de desenho calculadas a partir do ângulo de giro (p.turn).
import type { InterpT, LibItem, Obj, Project, TrackMap } from '../core/types';
import type { TurnSpec } from '../engine/scene';
import { newObj } from '../engine/scene';
import { parsePathD } from '../io/svgimport';

export const FOX_EXPRESSIONS = ['Neutra', 'Feliz', 'Alegre', 'Surpresa', 'Zangada', 'Sonolenta'];
const INK = '#35233f', CREAM = '#fff6db', INNER = '#ffbe72';
const FUR = { fill: '#ff9c2b', fill2: '#f24818' };
const key = (f: number, v: number, i: InterpT = 'easeInOut') => ({ f, v, i });

/** Constrói o rig. A raiz fica na origem (centro do chão sob o personagem). */
export function turnFox(): { objects: Obj[]; tracks: TrackMap; rootId: string } {
  const objects: Obj[] = [], tracks: TrackMap = {};
  const add = (o: Obj, tw?: TurnSpec) => { if (tw) o.d.tw = tw; objects.push(o); return o; };
  const group = (name: string, parent: string, p: Record<string, any> = {}, tw?: TurnSpec) => add(newObj('group', name, p, {}, parent), tw);
  const path = (name: string, d: string, fill: string, parent: string, p: Record<string, any> = {}, tw?: TurnSpec, stroke?: [string, number]) => {
    const gradient = fill === 'fur';
    for (const pd of parsePathD(d)) add(newObj('path', name, {
      ...(gradient ? FUR : { fill, fill2: fill }), stroke: stroke?.[0] ?? INK, strokeWidth: stroke?.[1] ?? 0, ...p,
    }, { path: pd, paint: fill === 'none' ? { k: 'none' } : gradient ? { k: 'linear', angle: 80 } : { k: 'solid' } }, parent), tw);
    return objects[objects.length - 1];
  };
  const oval = (name: string, x: number, y: number, rx: number, ry: number, fill: string, parent: string, tw?: TurnSpec, p: Record<string, any> = {}) =>
    add(newObj('ellipse', name, { x, y, rx, ry, ...(fill === 'fur' ? FUR : { fill, fill2: fill }), strokeWidth: 0, ...p }, fill === 'fur' ? { paint: { k: 'linear', angle: 80 } } : {}, parent), tw);

  const root = newObj('group', 'Faísca 360°', { turn: 0, expr: 0 }, { turn: { v: 1, ex: FOX_EXPRESSIONS } }, null); objects.push(root);
  const R = root.id;

  // cauda: atrás do corpo de frente, à frente de costas; espelha conforme o lado
  const tail = group('Cauda', R, { y: -36 }, { az: 140, r: 46, flip: 2.2 });
  path('Cauda (pelo)', 'M-8 6C24 30 104 18 124-44C134-82 116-116 90-112C104-80 96-40 44-22C24-14 6-10-8-6Z', 'fur', tail.id);
  path('Ponta da cauda', 'M90-112C116-116 134-82 124-44C120-66 110-88 96-96C92-102 90-108 90-112Z', CREAM, tail.id);
  tracks[tail.id] = { rotation: { cycle: 'loop', k: [key(0, 0), key(9, 9), key(18, 0), key(27, -9), key(36, 0)] } };

  // pernas traseiras (ancas) nas laterais
  for (const side of [-1, 1]) {
    const hip = group(side < 0 ? 'Anca D' : 'Anca E', R, { y: -34 }, { az: 78 * side, r: 48, cx: 0.7 });
    oval('Coxa', 0, 0, 30, 28, 'fur', hip.id);
    oval('Pata traseira', 0, 28, 18, 8, INK, hip.id);
  }
  const body = path('Corpo', 'M0-150C34-150 52-118 56-80C62-40 66-8 50 0L-50 0C-66-8-62-40-56-80C-52-118-34-150 0-150Z', 'fur', R);
  tracks[body.id] = { scaleY: { cycle: 'loop', k: [key(0, 1), key(24, 1.015), key(48, 1)] } };
  oval('Peito', 0, -96, 30, 42, CREAM, R, { az: 0, r: 36, cx: 0.4, z: 0.5 });
  for (const side of [-1, 1]) {
    const leg = group(side < 0 ? 'Pata dianteira D' : 'Pata dianteira E', R, {}, { az: 35 * side, r: 40, cx: 0.8, z: 1 });
    path('Perna', 'M-11-92C-11-98 11-98 11-92L12-14L-12-14Z', 'fur', leg.id);
    path('Meia', 'M-12-22L12-22L13-4C13 2-13 2-13-4Z', INK, leg.id);
  }
  // lenço da Faísca
  oval('Lenço', 0, -150, 40, 12, '#7044ef', R, { z: 40 });
  const knot = group('Laço do lenço', R, { y: -146 }, { az: 28, r: 44, cx: 0.55, z: 5 });
  path('Fita inferior', 'M-2 4C-6 16-10 28-16 40L-4 36L0 46C2 32 4 18 4 6Z', '#45249f', knot.id);
  path('Fita superior', 'M2 4C8 14 16 24 24 32L12 32L14 42C8 30 2 18-1 7Z', '#6039cd', knot.id);
  oval('Nó', 0, 0, 9, 8, '#6039cd', knot.id);

  // cabeça: sempre por cima do corpo; as partes internas são ordenadas pelo giro
  const head = group('Cabeça', R, { y: -168, px: 0, py: 50 }, { z: 100 });
  tracks[head.id] = { rotation: { cycle: 'loop', k: [key(0, 0), key(48, 2.5), key(96, 0)] } };
  const H = head.id;
  for (const side of [-1, 1]) {
    const ear = group(side < 0 ? 'Orelha D' : 'Orelha E', H, { y: -52, rotation: 4 * side }, { az: 60 * side, r: 46, cx: 0.5, rot: 9 });
    path('Orelha', 'M-24 10C-22-24-10-52 0-70C10-52 22-24 24 10Z', 'fur', ear.id);
    path('Interior da orelha', 'M-13 6C-12-16-6-36 0-48C6-36 12-16 13 6C4 2-4 2-13 6Z', INNER, ear.id, {}, { fa: 25 * side, show: 'front', fade: 30 });
    path('Ponta da orelha', 'M-9-46C-5-56-2-63 0-70C2-63 5-56 9-46C4-49-4-49-9-46Z', INK, ear.id);
  }
  path('Topete', 'M-14 4C-12-8-4-16 6-22C4-14 10-8 16-6C8-2 2 4-14 4Z', 'fur', H, { y: -62 }, { az: 0, r: 30, cx: 0.6, z: -0.5 });
  path('Cabeça (base)', 'M0-68C44-68 80-40 80 0C80 38 46 62 0 62C-46 62-80 38-80 0C-80-40-44-68 0-68Z', 'fur', H);
  for (const side of [-1, 1])
    path(side < 0 ? 'Bochecha D' : 'Bochecha E', 'M-22-18C-8-22 10-16 22-10L40-4L26 4L38 14L20 16C6 22-14 22-24 12Z', CREAM, H, { y: 22, scaleX: side }, { az: 78 * side, r: 64, fa: 0, cx: 0.6 });
  oval('Ponte do focinho', 0, 6, 24, 16, 'fur', H, { az: 0, r: 52, sx: 1.2, z: 1 });
  oval('Focinho', 0, 26, 34, 20, CREAM, H, { az: 0, r: 46, sx: 0.75, z: 2 });
  path('Nariz', 'M-11-6C-6-10 6-10 11-6C10 2 4 7 0 8C-4 7-10 2-11-6Z', INK, H, { y: 14 }, { az: 0, r: 96, z: 3 });
  for (const side of [-1, 1]) oval('Rubor', 0, 22, 10, 6, '#ff7a8a', H, { az: 50 * side, r: 66, cx: 0.3, show: 'front', fade: 20, ex: [1, 2] }, { opacity: 0.55 });
  // olhos com variantes de expressão (p.expr na raiz)
  for (const side of [-1, 1]) {
    const eye = group(side < 0 ? 'Olho D' : 'Olho E', H, { y: -6, scaleX: side }, { az: 32 * side, r: 64, cx: 0.2, show: 'front', fade: 16 });
    tracks[eye.id] = { scaleY: { cycle: 'loop', k: [key(0, 1), key(66, 1), key(69, 0.1), key(72, 1), key(96, 1)] } };
    oval('Olho aberto', 0, 0, 9, 13, INK, eye.id, { ex: [0, 1, 4] });
    oval('Reflexo', 3, -5, 3.2, 3.2, '#ffffff', eye.id, { ex: [0, 1, 4] });
    oval('Olho surpreso', 0, -1, 11, 16, INK, eye.id, { ex: [3] });
    oval('Reflexo grande', 4, -7, 4, 4, '#ffffff', eye.id, { ex: [3] });
    path('Olho feliz', 'M-11 3Q0-11 11 3', 'none', eye.id, { strokeWidth: 4.5 }, { ex: [2] });
    path('Olho sonolento', 'M-10 0Q0 10 10 0Z', INK, eye.id, {}, { ex: [5] });
    path('Pálpebra', 'M-11 0L11 0', 'none', eye.id, { strokeWidth: 3.5 }, { ex: [5] });
    path('Sobrancelha zangada', 'M-12-15L12-25', 'none', eye.id, { strokeWidth: 4 }, { ex: [4] });
    path('Sobrancelha surpresa', 'M-11-28Q0-35 11-28', 'none', eye.id, { strokeWidth: 3.5 }, { ex: [3] });
  }
  const mouth = group('Boca', H, { y: 40 }, { az: 0, r: 74, cx: 0.35, z: 2.5 });
  path('Boca neutra', 'M-10-2Q-5 4 0 0Q5 4 10-2', 'none', mouth.id, { strokeWidth: 3 }, { ex: [0] });
  path('Boca aberta', 'M-12-3Q0-1 12-3Q8 12 0 13Q-8 12-12-3Z', '#7a1f2b', mouth.id, { strokeWidth: 2.5 }, { ex: [1, 2] });
  oval('Boca em O', 0, 3, 5, 7, '#7a1f2b', mouth.id, { ex: [3] }, { strokeWidth: 2.5, stroke: INK });
  path('Boca zangada', 'M-10 4Q0-4 10 4', 'none', mouth.id, { strokeWidth: 3 }, { ex: [4] });
  path('Boca sonolenta', 'M-5 1Q0 3 5 1', 'none', mouth.id, { strokeWidth: 3 }, { ex: [5] });
  return { objects, tracks, rootId: R };
}

/** Item da biblioteca (para inserir o personagem com giro noutros projetos). */
export function turnFoxItem(): LibItem {
  const { objects, tracks } = turnFox();
  return { id: 'turn-fox', name: 'Faísca 360° (giro)', kind: 'character', objects, tracks, ik: [], ext: [-140, -350, 140, 30], license: 'Vetorano · CC0', tags: ['raposa', 'giro', '360', 'vistas'] };
}

/** Animação de demonstração: giro completo, expressões, olhar ao redor e meia-volta. */
export function buildTurnFoxShot(p: Project) {
  const s = p.scenes[0].shots[0]; s.name = 'Giro 360°'; s.dur = 240; s.bg = '#e9e4ff';
  s.objects.push(newObj('rect', 'Chão', { w: 1500, h: 170, x: 640, y: 720, fill: '#cfc4f2' }));
  s.objects.push(newObj('ellipse', 'Sombra', { x: 640, y: 642, rx: 118, ry: 17, fill: '#2b2340', opacity: 0.18 }));
  const { objects, tracks, rootId } = turnFox();
  const root = objects.find((o) => o.id === rootId)!; root.p.x = 640; root.p.y = 642; root.p.scaleX = root.p.scaleY = 1.12;
  s.objects.push(...objects); Object.assign(s.tracks, tracks);
  s.tracks[rootId] = {
    turn: { k: [key(0, 0), key(72, 360), key(84, 390), key(144, 390), key(170, 300), key(196, 450), key(216, 360), key(228, 540, 'easeIn'), key(239, 720, 'easeOut')] },
    expr: { k: [0, 84, 100, 116, 128, 136, 144].map((f, i) => key(f, [0, 1, 2, 3, 4, 5, 0][i], 'hold')) },
  };
  s.markers.push({ f: 0, name: 'Giro completo' }, { f: 84, name: 'Expressões' }, { f: 144, name: 'Olhar ao redor' }, { f: 216, name: 'Meia-volta' });
  s.cam = { x: 640, y: 400, zoom: 1.05, rotation: 0 };
  p.meta.notes = 'Selecione a Faísca e use a barra «Giro 360°» sobre o palco: o controle desliza de 0° a 360°, escolhe vistas e expressões e grava chaves no quadro atual. É um giro 2.5D por vistas e paralaxe, não 3D verdadeiro.';
  return rootId;
}
