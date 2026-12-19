// Personagens 2D com rig: gerador de personagens, bibliotecas de movimento, poses faciais.
import type { IKC, Key, LibItem, Obj, ObjType, Shot, Track, TrackMap } from '../core/types';
import { hex2rgb, rgb2hex } from '../engine/color';
import { newObj, descendants } from '../engine/scene';
import { fitPoints, mkPath, polygonPts, starPts } from '../engine/geom';
import { uid } from '../core/util';

export interface CharStyle { name: string; skin: string; hair: string; top: string; bottom: string; shoes: string; accent: string; hairStyle: 'short' | 'long' | 'bun' | 'spiky' | 'cap'; scale?: number }
export const shade = (c: string, f: number) => { const [r, g, b] = hex2rgb(c); return rgb2hex(r * f, g * f, b * f); };
const INK = '#2b1b17';

export const CHAR_STYLES: CharStyle[] = [
  { name: 'Naura (estafeta)', skin: '#f5c9a0', hair: '#2a1d3a', top: '#ed4828', bottom: '#2b3a67', shoes: '#f5f5ff', accent: '#ffcc54', hairStyle: 'long' },
  { name: 'Joel (corredor)', skin: '#e0a878', hair: '#302344', top: '#168e88', bottom: '#22252e', shoes: '#ff7829', accent: '#ffe14d', hairStyle: 'spiky' },
  { name: 'Yuki (estudante)', skin: '#ffe0c7', hair: '#5b3a7a', top: '#ef824f', bottom: '#34408a', shoes: '#1a1033', accent: '#d96a8c', hairStyle: 'bun' },
  { name: 'Kenji (executivo)', skin: '#c68642', hair: '#111111', top: '#3d3d4a', bottom: '#2a2a33', shoes: '#111111', accent: '#ff7829', hairStyle: 'short' },
  { name: 'Hana (ciclista)', skin: '#8d5524', hair: '#3d2b1f', top: '#ffe14d', bottom: '#1b2350', shoes: '#ff7a00', accent: '#39ff88', hairStyle: 'cap' },
  {name:'Lia (fotógrafa)',skin:'#a96342',hair:'#281e36',top:'#26968e',bottom:'#302a4e',shoes:'#f9cb56',accent:'#f9cb56',hairStyle:'bun'},
  {name:'Davi (skatista)',skin:'#e3a271',hair:'#37223a',top:'#6854c6',bottom:'#26384d',shoes:'#fff7da',accent:'#ff7939',hairStyle:'cap'},
];

export interface Built { objects: Obj[]; tracks: TrackMap; ik: IKC[]; rootId: string }
export function buildCharacter(st: CharStyle): Built {
  const courier=st.name.startsWith('Naura'),urban=courier||st.name.startsWith('Joel');
  const objs: Obj[] = [];
  const add = (type: ObjType, name: string, p: any, d: any, parent: Obj | null, role?: string, stroke = true) => {
    const o = newObj(type, name, { ...(!urban && stroke && type !== 'bone' && type !== 'group' && type !== 'ctrl' && type !== 'face' ? { stroke: INK, strokeWidth: 1.25 } : {}), ...p }, d, parent?.id ?? null);
    if (role) o.role = role;
    objs.push(o); return o;
  };
  const root = add('group', st.name, { scaleX: st.scale ?? 1, scaleY: st.scale ?? 1 }, { character: true, style: st }, null, 'root');
  const hips = add('bone', 'Ancas', { y: -135 }, { len: 16 }, root, 'hips');
  const limb = (side: 'L' | 'R') => {
    const k = side === 'L' ? 1 : 0.8, sx = side === 'L' ? 5 : -5;
    const th = add('bone', `Coxa ${side}`, { x: sx, y: 0 }, { len: 66 }, hips, 'thigh' + side);
    add('rect', `Coxa ${side} (forma)`, { w: 22, h: 72, r: 10, py: -30, fill: shade(st.bottom, k) }, {}, th);
    const sh = add('bone', `Canela ${side}`, { x: 0, y: 66 }, { len: 62 }, th, 'shin' + side);
    add('rect', `Canela ${side} (forma)`, { w: 18, h: 68, r: 8, py: -28, fill: shade(urban?st.bottom:st.skin, k) }, {}, sh);
    const ft = add('bone', `Pé ${side}`, { x: 0, y: 62 }, { len: 24 }, sh, 'foot' + side);
    add('rect', `Sapato ${side}`, { w: 40, h: 15, r: 7, px: -10, py: 1, fill: shade(st.shoes, k) }, {}, ft);
    if(urban){
      add('rect','Sola',{x:10,y:5,w:41,h:5,r:2,fill:'#fff4d7'},{},ft);
      add('rect','Faixa',{x:8,y:-2,w:5,h:10,rotation:32,fill:st.accent},{},ft);
    }
  };
  limb('R'); limb('L');
  add('rect', 'Pélvis', { w: 46, h: 30, r: 12, fill: st.bottom }, {}, hips);
  const torso = add('bone', 'Tronco', { rotation: 3 }, { len: 80 }, hips, 'torso');
  const arm = (side: 'L' | 'R') => {
    const k = side === 'L' ? 1 : 0.8;
    const ua = add('bone', `Braço ${side}`, { x: 2, y: -68, rotation: side === 'L' ? 8 : -4 }, { len: 48 }, torso, 'arm' + side);
    add('rect', `Braço ${side} (forma)`, { w: 16, h: 54, r: 8, py: -22, fill: shade(st.top, k) }, {}, ua);
    const fa = add('bone', `Antebraço ${side}`, { x: 0, y: 48, rotation: -14 }, { len: 46 }, ua, 'fore' + side);
    add('rect', `Antebraço ${side} (forma)`, { w: 13, h: 50, r: 6, py: -22, fill: shade(st.skin, k) }, {}, fa);
    const hd = add('bone', `Mão ${side}`, { x: 0, y: 46 }, { len: 14 }, fa, 'hand' + side);
    add('ellipse', `Mão ${side} (forma)`, { rx: 8.5, ry: 10, py: -4, fill: shade(st.skin, k) }, {}, hd);
  };
  arm('R');
  if(urban){
    add('rect',courier?'Bolsa de entregas':'Mochila',{x:-33,y:-45,w:40,h:59,r:12,fill:st.bottom},{},torso);
    add('rect','Aba',{x:-35,y:-60,w:39,h:20,r:7,fill:st.accent},{},torso);
    add('ellipse','Fecho',{x:-44,y:-50,rx:4,ry:4,fill:'#fff4d9'},{},torso);
  }
  add('rect', 'Tronco (forma)', { w: 50, h: 84, r: 22, py: 38, fill: st.top }, {}, torso);
  add('rect', 'Cinto', { w: 50, h: 9, r: 3, y: -6, fill: st.accent, strokeWidth: 0 }, {}, torso);
  const head = add('bone', 'Cabeça', { y: -84 }, { len: 70 }, torso, 'head');
  add('rect', 'Pescoço', { w: 15, h: 18, r: 5, y: -4, fill: shade(st.skin, 0.92) }, {}, head);
  if(urban){
    add('rect','Zíper',{x:15,y:-40,w:3,h:64,fill:'#fff1d6'},{},torso);
    add('rect','Gola',{y:-78,w:55,h:18,r:9,fill:st.accent},{},torso);
    add('ellipse','Cabelo',{x:-6,y:-38,rx:43,ry:46,fill:st.hair},{},head);
    if(courier){
      add('path','Rabo de cavalo',{fill:st.hair},{path:fitPoints([[-30,-61],[-62,-68],[-76,-29],[-94,-21],[-61,-14],[-31,-42]],true,0)},head);
      add('rect','Fita',{x:-44,y:-51,w:9,h:25,r:4,rotation:23,fill:st.accent},{},head);
    }else for(const [x,y,r] of [[-29,-65,19],[-9,-75,18],[13,-75,14],[30,-70,13]])add('ellipse','Cacho',{x,y,rx:r,ry:r,fill:st.hair},{},head);
  }else if (st.hairStyle === 'long') add('rect', 'Cabelo (trás)', { w: 74, h: 104, r: 34, x: -8, y: -26, fill: st.hair }, {}, head);
  if (st.hairStyle === 'bun') { add('ellipse', 'Cabelo (trás)', { rx: 41, ry: 43, x: -4, y: -38, fill: st.hair }, {}, head); add('ellipse', 'Carrapito', { rx: 16, ry: 16, x: -16, y: -80, fill: st.hair }, {}, head); }
  if (!urban && st.hairStyle === 'spiky') add('star', 'Cabelo (trás)', { radius: 56, inner: 0.7, points: 8, x: -4, y: -40, fill: st.hair }, {}, head);
  if (st.hairStyle === 'short') add('ellipse', 'Cabelo (trás)', { rx: 40, ry: 42, x: -4, y: -38, fill: st.hair }, {}, head);
  add('ellipse', 'Cabeça (forma)', { rx: 36, ry: 40, y: -34, fill: st.skin }, {}, head);
  if(urban){
    add('ellipse','Orelha',{x:-32,y:-28,rx:9,ry:11,fill:st.skin},{},head);
    add('ellipse','Fone',{x:-34,y:-28,rx:6,ry:7,fill:st.accent},{},head);
    for(const x of [-12,30])add('ellipse','Bochecha',{x,y:-22,rx:6,ry:3,fill:'#f38669'},{},head);
  }
  const face = add('face', 'Rosto', { x: urban?7:12, y: -34, fs: urban?.95:1.05 }, { ink: INK }, head, 'face');
  const fr = (pts: [number, number][]) => ({ path: fitPoints(pts, true, 0) });
  if (st.hairStyle === 'cap') {
    const cap = add('path', 'Boné', { fill: st.accent }, fr([[-40, -46], [-38, -70], [-12, -86], [22, -84], [40, -62], [42, -48], [10, -56], [-20, -52]]), head);
    cap.d.path = fr([[-40, -46], [-38, -70], [-12, -86], [22, -84], [40, -62], [42, -48], [10, -56], [-20, -52]]).path;
    add('rect', 'Pala', { w: 30, h: 8, r: 3, x: 50, y: -50, fill: shade(st.accent, 0.8) }, {}, head);
  } else {
    const fringe = add('path', 'Franja', { fill: st.hair }, {}, head);
    fringe.d.path = fr([[-38, -38], [-34, -64], [-10, -78], [22, -76], [38, -54], [30, -56], [10, -62], [-12, -58], [-26, -46]]).path;
  }
  if(st.name.startsWith('Lia')){
    add('rect','Câmara',{x:14,y:-44,w:49,h:32,r:7,fill:st.bottom},{},torso);
    add('ellipse','Lente',{x:20,y:-44,rx:12,ry:12,fill:'#92dfdd',stroke:'#ffffff',strokeWidth:3},{},torso);
  }
  if(st.name.startsWith('Davi')) add('star','Emblema',{x:10,y:-50,radius:13,inner:.54,points:5,fill:st.accent,strokeWidth:0},{},torso);
  arm('L');
  // controladores IK (alvos)
  const ctrl = (name: string, x: number, y: number, role: string) => add('ctrl', name, { x, y }, {}, root, role, false);
  const cfl = ctrl('Ctrl pé L', 5, -7, 'ctrlFootL'), cfr = ctrl('Ctrl pé R', -5, -7, 'ctrlFootR');
  const chl = ctrl('Ctrl mão L', 6, -111, 'ctrlHandL'), chr = ctrl('Ctrl mão R', -2, -111, 'ctrlHandR');
  const by = (r: string) => objs.find((o) => o.role === r)!;
  const ik: IKC[] = [
    { id: uid('ik'), name: 'IK perna L', on: false, upper: by('thighL').id, lower: by('shinL').id, target: cfl.id, bend: -1 },
    { id: uid('ik'), name: 'IK perna R', on: false, upper: by('thighR').id, lower: by('shinR').id, target: cfr.id, bend: -1 },
    { id: uid('ik'), name: 'IK braço L', on: false, upper: by('armL').id, lower: by('foreL').id, target: chl.id, bend: 1 },
    { id: uid('ik'), name: 'IK braço R', on: false, upper: by('armR').id, lower: by('foreR').id, target: chr.id, bend: 1 },
  ];
  void face; void polygonPts; void starPts; void mkPath;
  return { objects: objs, tracks: {}, ik, rootId: root.id };
}

// ---------- movimento ----------
type KF = [number, number, string?];
export interface MotionPreset { id: string; name: string; dur: number; loop: boolean; tracks: Record<string, Record<string, Track>>; license: string; builtin?: boolean }
const mk = (rules: Record<string, Record<string, KF[]>>, rel: string[] = []): MotionPreset['tracks'] => {
  const out: MotionPreset['tracks'] = {};
  for (const role in rules) {
    out[role] = {};
    for (const prop in rules[role]) {
      const k: Key[] = rules[role][prop].map(([f, v, i]) => ({ f, v, i: (i as any) ?? 'easeInOut' }));
      out[role][prop] = { k, ...(rel.includes(role + '.' + prop) ? { rel: true } : {}) };
    }
  }
  return out;
};
const cyc = (a: KF[], dur: number): KF[] => { const s = [...a].sort((x, y) => x[0] - y[0]); if (s[s.length - 1][0] < dur) s.push([dur, s[0][1], s[0][2]]); if (s[0][0] > 0) s.unshift([0, s[s.length - 1][1]]); return s; };

const walkThigh: KF[] = [[0, -30], [12, 30], [24, -30]];
const walkShinL: KF[] = [[0, 6], [12, 8], [18, 50], [24, 6]];
const walkArm: KF[] = [[0, 30], [12, -30], [24, 30]];
const walkFore: KF[] = [[0, -20], [12, -40], [24, -20]];
const runThigh: KF[] = [[0, -58], [8, 58], [16, -58]];
const runShin: KF[] = [[0, 20], [4, 8], [8, 14], [12, 105], [16, 20]];
const runArm: KF[] = [[0, 62], [8, -62], [16, 62]];
const runFore: KF[] = [[0, -85], [8, -100], [16, -85]];

export const MOTIONS: MotionPreset[] = [
  {
    id: 'walk', name: 'Caminhada', dur: 24, loop: true, license: 'Original — CC0', builtin: true,
    tracks: mk({
      hips: { y: cyc([[0, -137], [6, -132], [12, -137], [18, -132]], 24) }, torso: { rotation: [[0, 4], [12, 6], [24, 4]] },
      head: { rotation: [[0, -2], [12, -4], [24, -2]] },
      thighL: { rotation: walkThigh }, thighR: { rotation: [[0, 30], [12, -30], [24, 30]] },
      shinL: { rotation: walkShinL }, shinR: { rotation: [[0, 8], [6, 50], [12, 6], [24, 8]] },
      footL: { rotation: [[0, 0], [12, -10], [18, 18], [24, 0]] }, footR: { rotation: [[0, -10], [6, 18], [12, 0], [24, -10]] },
      armL: { rotation: walkArm }, armR: { rotation: [[0, -30], [12, 30], [24, -30]] },
      foreL: { rotation: walkFore }, foreR: { rotation: [[0, -40], [12, -20], [24, -40]] },
    }),
  },
  {
    id: 'run', name: 'Corrida', dur: 16, loop: true, license: 'Original — CC0', builtin: true,
    tracks: mk({
      hips: { y: [[0, -140], [4, -126], [8, -140], [12, -126], [16, -140]] }, torso: { rotation: [[0, 14], [8, 16], [16, 14]] }, head: { rotation: [[0, -8], [8, -10], [16, -8]] },
      thighL: { rotation: runThigh }, thighR: { rotation: [[0, 58], [8, -58], [16, 58]] },
      shinL: { rotation: runShin }, shinR: { rotation: [[0, 14], [4, 105], [8, 20], [12, 8], [16, 14]] },
      footL: { rotation: [[0, 10], [8, -20], [16, 10]] }, footR: { rotation: [[0, -20], [8, 10], [16, -20]] },
      armL: { rotation: runArm }, armR: { rotation: [[0, -62], [8, 62], [16, -62]] },
      foreL: { rotation: runFore }, foreR: { rotation: [[0, -100], [8, -85], [16, -100]] },
    }),
  },
  {
    id: 'idle', name: 'Respiração (repouso)', dur: 48, loop: true, license: 'Original — CC0', builtin: true,
    tracks: mk({ torso: { scaleY: [[0, 1], [24, 1.03], [48, 1]] }, head: { rotation: [[0, -1.5], [24, 1.5], [48, -1.5]] }, hips: { y: [[0, -135], [24, -133.5], [48, -135]] }, armL: { rotation: [[0, 8], [24, 12], [48, 8]] }, armR: { rotation: [[0, -4], [24, -8], [48, -4]] } }),
  },
  {
    id: 'jump', name: 'Salto', dur: 32, loop: false, license: 'Original — CC0', builtin: true,
    tracks: mk({
      root: { y: [[0, 0], [6, 0, 'easeOut'], [15, -120, 'linear'], [20, -120, 'easeIn'], [28, 0], [32, 0]] },
      hips: { y: [[0, -135], [6, -116, 'easeOut'], [9, -138], [26, -138, 'easeIn'], [29, -118], [32, -135]] },
      torso: { rotation: [[0, 3], [6, 18], [10, 2], [26, 2], [29, 14], [32, 3]] },
      thighL: { rotation: [[0, 0], [6, -50], [12, -75], [22, -60], [29, -45], [32, 0]] }, thighR: { rotation: [[0, 0], [6, -40], [12, 10], [22, 25], [29, -35], [32, 0]] },
      shinL: { rotation: [[0, 4], [6, 70], [12, 95], [22, 70], [29, 60], [32, 4]] }, shinR: { rotation: [[0, 4], [6, 65], [12, 30], [22, 60], [29, 55], [32, 4]] },
      armL: { rotation: [[0, 8], [6, 50], [12, -140], [22, -120], [29, 30], [32, 8]] }, armR: { rotation: [[0, -4], [6, 40], [12, -130], [22, -100], [29, 20], [32, -4]] },
    }, ['root.y']),
  },
  {
    id: 'wave', name: 'Acenar', dur: 24, loop: true, license: 'Original — CC0', builtin: true,
    tracks: mk({ armL: { rotation: [[0, -150], [24, -150]] }, foreL: { rotation: [[0, -35], [6, -75], [12, -35], [18, -75], [24, -35]] }, head: { rotation: [[0, 3], [12, -3], [24, 3]] } }),
  },
  {id:'nod',name:'Concordar e piscar',dur:36,loop:false,license:'Original — CC0',builtin:true,tracks:mk({head:{rotation:[[0,0],[5,-5],[11,17],[18,-3],[24,9],[36,0]]},face:{eyeOpen:[[0,1],[7,1],[10,0],[13,1],[36,1]]}},['head.rotation'])},
  {id:'float',name:'Flutuar',dur:60,loop:true,license:'Original — CC0',builtin:true,tracks:mk({root:{y:[[0,0],[30,-32],[60,0]]},head:{rotation:[[0,0],[17,-5],[43,4],[60,0]]},armL:{rotation:[[0,24],[35,44],[60,24]]},armR:{rotation:[[0,-21],[34,-40],[60,-21]]}},['root.y','head.rotation'])},
];

export function applyMotion(shot: Shot, rootId: string, mp: MotionPreset, start: number, repeat: 'loop' | number) {
  const kids = descendants(shot, rootId); const root = shot.objects.find((o) => o.id === rootId)!;
  const all = [root, ...kids];
  const n = repeat === 'loop' ? 1 : Math.max(1, repeat);
  for (const role in mp.tracks) {
    const o = all.find((x) => x.role === role); if (!o) continue;
    for (const prop in mp.tracks[role]) {
      const src = mp.tracks[role][prop], base = typeof o.p[prop] === 'number' ? o.p[prop] : 0;
      const tr: Track = { k: [], cycle: repeat === 'loop' && mp.loop ? 'loop' : 'none' };
      for (let c = 0; c < n; c++) for (const k of src.k) {
        const f = start + c * mp.dur + k.f;
        if (c > 0 && k.f === 0 && tr.k.some((x) => x.f === f)) continue;
        tr.k.push({ ...k, f, v: src.rel ? base + k.v : k.v });
      }
      const t = (shot.tracks[o.id] ??= {});
      const ex = t[prop];
      if (ex && ex.k.length) { // substitui o intervalo ocupado pela nova animação, preservando o resto
        const lo = start, hi = start + n * mp.dur;
        tr.k = [...ex.k.filter((x) => x.f < lo || x.f > hi), ...tr.k].sort((a, b) => a.f - b.f);
        if (ex.cycle === 'loop' && repeat !== 'loop') tr.cycle = 'none';
      }
      t[prop] = tr;
    }
  }
}
/** captura as trilhas do personagem (por papel) num preset reutilizável */
export function captureMotion(shot: Shot, rootId: string, name: string, f0: number, f1: number): MotionPreset | null {
  const all = [shot.objects.find((o) => o.id === rootId)!, ...descendants(shot, rootId)];
  const tracks: MotionPreset['tracks'] = {};
  for (const o of all) {
    if (!o.role || !shot.tracks[o.id]) continue;
    for (const [prop, tr] of Object.entries(shot.tracks[o.id])) {
      const ks = tr.k.filter((k) => k.f >= f0 && k.f <= f1).map((k) => ({ ...JSON.parse(JSON.stringify(k)), f: k.f - f0 }));
      if (!ks.length) continue;
      (tracks[o.role] ??= {})[prop] = { k: ks, cycle: tr.cycle };
    }
  }
  if (!Object.keys(tracks).length) return null;
  return { id: uid('m'), name, dur: f1 - f0, loop: false, tracks, license: 'Criado pelo utilizador' };
}
export const motionToLib = (m: MotionPreset): LibItem => ({ id: m.id, kind: 'motion', name: m.name, objects: [], tracks: {}, ik: [], ext: [0, 0, 1, 1], license: m.license, data: m });

// ---------- expressões faciais ----------
export const FACE_POSES: Record<string, Record<string, number>> = {
  'Neutro': { eyeOpen: 1, brow: 0, smile: 0.3, viseme: 0, lookX: 0, lookY: 0 },
  'Feliz': { eyeOpen: 0.85, brow: -0.25, smile: 1, viseme: 0 },
  'Triste': { eyeOpen: 0.75, brow: -1, smile: -1, viseme: 0, lookY: 0.6 },
  'Zangado': { eyeOpen: 0.8, brow: 1, smile: -0.7, viseme: 0 },
  'Surpreso': { eyeOpen: 1.15, brow: -0.7, smile: 0, viseme: 4 },
  'Piscar': { eyeOpen: 0, brow: 0, smile: 0.3, viseme: 0 },
  'Concentrado': { eyeOpen: 0.7, brow: 0.5, smile: -0.1, viseme: 6, lookX: 1 },
  'Grito': { eyeOpen: 0.9, brow: 0.8, smile: 0, viseme: 1 },
};
export const VISEMES = ['Repouso', 'A', 'E', 'I', 'O', 'U', 'M/B/P'];
export function applyPose(shot: Shot, faceId: string, pose: Record<string, number>, f: number, hold = false) {
  const t = (shot.tracks[faceId] ??= {});
  for (const [prop, v] of Object.entries(pose)) {
    const tr = (t[prop] ??= { k: [] });
    const ex = tr.k.find((k) => k.f === f);
    if (ex) { ex.v = v; } else { tr.k.push({ f, v, i: hold || prop === 'viseme' ? 'hold' : 'easeInOut' }); tr.k.sort((a, b) => a.f - b.f); }
  }
}
