// Episódio demonstrativo: «Perseguição em Tóquio» (~2 min, 24 fps, 12 planos). Tudo gerado como objetos editáveis, rig e keyframes reais.
import type { Obj, ObjType, Project, Shot } from '../core/types';
import { FORMAT, FORMAT_VERSION } from '../core/types';
import { newObj, newShot } from '../engine/scene';
import { CHAR_STYLES, applyMotion, applyPose, buildCharacter, FACE_POSES, MOTIONS } from '../rig/characters';
import { fitPoints, mkPath } from '../engine/geom';
import { uid } from '../core/util';

type KF = [number, number, string?];
const MOODS: Record<string, any> = {
  dawn: { sky: ['#ff9f7a', '#5b4a9e'], bg: '#5b4a9e', far: '#8b72b0', mid: '#5a4688', near: '#33295a', ground: '#403a5e', side: '#5a5278', win: '#ffd978', stars: 0 },
  day: { sky: ['#7cc8ff', '#eaf7ff'], bg: '#eaf7ff', far: '#a9c3da', mid: '#8aa6c3', near: '#6c86a3', ground: '#6d7581', side: '#9aa3b0', win: '#bfe8ff', stars: 0 },
  dusk: { sky: ['#ff7a59', '#3a2a6b'], bg: '#3a2a6b', far: '#6a4586', mid: '#44306a', near: '#2a1f48', ground: '#2c2646', side: '#463e66', win: '#ffd978', stars: 0 },
  night: { sky: ['#0b1026', '#2a1b52'], bg: '#0b1026', far: '#1b2350', mid: '#151b44', near: '#0f1333', ground: '#171730', side: '#262a52', win: '#ffd978', stars: 1 },
};
const NEON = ['#ff2e93', '#00e5ff', '#ffe14d', '#7c4dff', '#39ff88'];
const SIGNS = ['RAMEN', 'BAR', '居酒屋', 'ゲーム', 'HOTEL', 'カラオケ', '24H'];
const rng = (seed: number) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

class SB {
  shot: Shot; mood: any; r: () => number;
  constructor(name: string, dur: number, mood: string, seed: number, public tr: Shot['trIn'] = { type: 'cut', dur: 12 }) {
    this.shot = newShot(name, dur, 1280, 720); this.mood = MOODS[mood]; this.shot.bg = this.mood.bg; this.shot.trIn = tr; this.r = rng(seed);
  }
  add(type: ObjType, name: string, p: any = {}, d: any = {}, parent: Obj | null = null, role?: string) {
    const o = newObj(type, name, { strokeWidth: 0, ...p }, d, parent?.id ?? null); if (role) o.role = role; this.shot.objects.push(o); return o;
  }
  key(o: Obj, prop: string, ks: KF[], cycle?: 'loop' | 'pingpong', expr?: string) {
    (this.shot.tracks[o.id] ??= {})[prop] = { k: ks.map(([f, v, i]) => ({ f, v, i: (i as any) ?? 'easeInOut' })), cycle, expr };
  }
  cam(c: Partial<Record<'x' | 'y' | 'zoom' | 'rotation', KF[]>>, shake = 0) {
    const t = (this.shot.tracks.camera ??= {});
    for (const [prop, ks] of Object.entries(c)) t[prop] = { k: ks!.map(([f, v, i]) => ({ f, v, i: (i as any) ?? 'easeInOut' })) };
    if (shake) t.y = { k: t.y?.k ?? [], expr: `v+sin(t*19)*${shake}` };
  }
  scroll(name: string, T: number, tile: (g: Obj, r: () => number) => void, parent: Obj | null = null, seed = 1) {
    const c = this.add('group', name, {}, {}, parent);
    this.key(c, 'x', [[0, 0, 'linear'], [T, -1280, 'linear']], 'loop');
    for (let i = 0; i < 2; i++) { const g = this.add('group', `${name} ${i + 1}`, { x: i * 1280 }, {}, c); tile(g, rng(seed)); }
    return c;
  }
  char(styleIdx: number, x: number, y: number, scale = 1.15, facing = 1) {
    const b = buildCharacter({ ...CHAR_STYLES[styleIdx], scale });
    const root = b.objects[0]; root.p.x = x; root.p.y = y; root.p.scaleX = scale * facing;
    this.shot.objects.push(...b.objects); this.shot.ik.push(...b.ik);
    const role = (r: string) => b.objects.find((o) => o.role === r)!;
    return { root, role, face: role('face'), ik: b.ik };
  }
  motion(c: { root: Obj }, id: string, start = 0, rep: 'loop' | number = 'loop') {
    const motion=MOTIONS.find(m=>m.id===id)!;
    // Later loops must not repeat the earlier action on the same track.
    const count=rep==='loop' && start>0 ? Math.ceil((this.shot.dur-start)/motion.dur) : rep;
    applyMotion(this.shot,c.root.id,motion,start,count);
    if(id==='idle' && start>0){
      const roles=['thighL','thighR','shinL','shinR','footL','footR','foreL','foreR','torso'];
      const children=new Set([c.root.id]);
      for(const o of this.shot.objects){
        if(!o.parent||!children.has(o.parent))continue;
        children.add(o.id);
        if(!roles.includes(o.role??''))continue;
        const tr=this.shot.tracks[o.id]?.rotation;
        if(tr){tr.cycle='none';tr.k=tr.k.filter(k=>k.f<start);tr.k.push({f:start+5,v:o.p.rotation,i:'easeInOut'});}
      }
    }
  }
  pose(c: { face: Obj }, name: string, f: number) { applyPose(this.shot, c.face.id, FACE_POSES[name], f); }
  text(txt: string, x: number, y: number, size: number, fill = '#ffffff', font = 'display', extra: any = {}) {
    return this.add('text', txt, { x, y, fontSize: size, fill, ...extra }, { text: { text: txt, font, bold: true, anchor: 'middle', onPath: '' } });
  }
  sky(withSun = true) {
    const m = this.mood;
    this.add('rect', 'Céu', { w: 1700, h: 800, x: 640, y: 300, fill: m.sky[0], fill2: m.sky[1] }, { paint: { k: 'linear', angle: 90 } });
    if (m.stars) this.add('rect', 'Estrelas', { w: 1700, h: 420, x: 640, y: 150, fill: '#ffffff', fill2: '#0b1026', opacity: 0.35 }, { paint: { k: 'pattern', pat: 'dots', scale: 46 } });
    if (withSun) return m.stars ? this.add('ellipse', 'Lua', { x: 980, y: 150, rx: 56, ry: 56, fill: '#fff6d6', fill2: '#e6d9a8', glow: 0.8 }, { paint: { k: 'radial' } }) : this.add('ellipse', 'Sol', { x: 900, y: 330, rx: 70, ry: 70, fill: '#fff1b8', fill2: '#ff7a3d', glow: 0.9 }, { paint: { k: 'radial' } });
  }
  far(T = 500) { return this.scroll('Horizonte distante', T, (g, r) => { let x = 0; while (x < 1280) { const w = 70 + r() * 70, h = 120 + r() * 170; this.add('rect', 'Prédio distante', { w, h, x: x + w / 2, y: 520 - h / 2, fill: this.mood.far }, {}, g); x += w + 6; } }, null, 11); }
  tower(x = 300, parent: Obj | null = null) {
    const t = this.add('path', 'Torre de Tóquio', { x, y: 520, fill: '#e8512f', fill2: '#ffffff', opacity: 0.9 }, { paint: { k: 'linear', angle: 90 } }, parent);
    t.d.path = fitPoints([[-60, 0], [-12, -200], [-4, -300], [-2, -360], [2, -360], [4, -300], [12, -200], [60, 0], [34, 0], [0, -130], [-34, 0]], true, 0); return t;
  }
  mid(T = 200, windows = true) { return this.scroll('Cidade (planos médios)', T, (g, r) => {
    let x = 10;
    while (x < 1240) {
      const w = 110 + r() * 80, h = 190 + r() * 190, m = this.mood;
      this.add('rect', 'Edifício', { w, h, x: x + w / 2, y: 560 - h / 2, fill: m.mid }, {}, g);
      if (windows) this.add('rect', 'Janelas', { w: w - 24, h: h - 30, x: x + w / 2, y: 560 - h / 2 - 4, fill: m.win, fill2: m.mid, opacity: m.stars ? 0.85 : 0.55 }, { paint: { k: 'pattern', pat: 'checker', scale: 20 } }, g);
      if (r() > 0.45) { const c = NEON[Math.floor(r() * NEON.length)]; this.add('text', 'Néon', { x: x + w - 12, y: 560 - h / 2, fontSize: 24, fill: c, glow: 0.85, rotation: -90 }, { text: { text: SIGNS[Math.floor(r() * SIGNS.length)], font: 'display', bold: true, anchor: 'middle', onPath: '' } }, g); }
      x += w + 8;
    }
  }, null, 23); }
  street(T = 40, extras = true) {
    const m = this.mood;
    const sc = this.scroll('Rua (primeiro plano)', T, (g, r) => {
      this.add('rect', 'Passeio', { w: 1280, h: 60, x: 640, y: 570, fill: m.side }, {}, g);
      this.add('rect', 'Estrada', { w: 1280, h: 130, x: 640, y: 665, fill: m.ground }, {}, g);
      this.add('rect', 'Marcação', { w: 1280, h: 8, x: 640, y: 672, fill: '#f2f2f2', fill2: m.ground }, { paint: { k: 'pattern', pat: 'stripes', scale: 80 } }, g);
      if (!extras) return;
      for (const x of [160, 800]) { this.add('rect', 'Poste', { w: 9, h: 210, x, y: 465, fill: '#222633' }, {}, g); this.add('ellipse', 'Luz', { x: x + 22, y: 366, rx: 15, ry: 8, fill: '#fff3b0', glow: 0.8 }, {}, g); }
      const sx = 480 + r() * 80; this.add('rect', 'Máquina de venda', { w: 62, h: 100, r: 6, x: sx, y: 520, fill: '#e8512f' }, {}, g); this.add('rect', 'Visor', { w: 44, h: 50, x: sx, y: 505, fill: '#00e5ff', fill2: '#ff2e93' }, { paint: { k: 'pattern', pat: 'stripes', scale: 11 } }, g);
      const tx = 1040; this.add('rect', 'Tronco', { w: 14, h: 90, x: tx, y: 525, fill: '#5a3a2a' }, {}, g); this.add('ellipse', 'Copa', { x: tx, y: 450, rx: 54, ry: 44, fill: '#ffb7d0' }, {}, g);
    }, null, 5);
    return sc;
  }
  fg(T = 22, blur = 3) { return this.scroll('Primeiro plano (desfocado)', T, (g) => { this.add('rect', 'Poste fg', { w: 34, h: 760, x: 300, y: 340, fill: '#0b0d1a', blur, opacity: 0.9 }, {}, g); this.add('rect', 'Poste fg', { w: 22, h: 760, x: 960, y: 340, fill: '#0b0d1a', blur, opacity: 0.85 }, {}, g); }, null, 2); }
  petals(n = 14) {
    for (let i = 0; i < n; i++) {
      const o = this.add('ellipse', 'Pétala', { x: 80 + this.r() * 1120, y: -20, rx: 6, ry: 3.5, fill: '#ffc0d9', rotation: this.r() * 180 });
      const T = 90 + Math.floor(this.r() * 90);
      this.key(o, 'y', [[Math.floor(this.r() * 40), -20, 'linear'], [Math.floor(this.r() * 40) + T, 760, 'linear']], 'loop');
      (this.shot.tracks[o.id].x ??= { k: [] }).expr = `v+sin(t*2.2+${i})*40`;
      this.key(o, 'rotation', [[0, 0, 'linear'], [60, 360, 'linear']], 'loop');
    }
  }
}

export function buildTokyoChase(): { project: Project; shots: Shot[] } {
  const shots: Shot[] = [];
  const run = (sb: SB, c: any, start = 0) => { sb.motion(c, 'run', start, 'loop'); };

  // 1 — Amanhecer
  { const s = new SB('1. Amanhecer sobre Tóquio', 240, 'dawn', 1);
    const sun = s.sky()!; s.key(sun, 'y', [[0, 470], [240, 300]]);
    for (const [x, y, sx] of [[220, 120, 1], [820, 80, 1.3], [1100, 170, 0.8]] as number[][]) { const c = s.add('group', 'Nuvem', { x, y, scaleX: sx, scaleY: sx, opacity: 0.8 }); for (const [dx, dy, rx, ry] of [[-50, 8, 50, 24], [0, -8, 56, 32], [52, 6, 50, 24]]) s.add('ellipse', 'Puff', { x: dx, y: dy, rx, ry, fill: '#ffe3d2' }, {}, c); s.key(c, 'x', [[0, x], [240, x - 60]]); }
    s.far(600); s.tower(300); s.mid(700); s.street(240, false);
    const t = s.text('TOKYO CHASE', 640, 330, 118, '#ffffff', 'display', { glow: 0.6, opacity: 0, shadow: 0.5, shadowX: 4, shadowY: 6, shadowBlur: 8 });
    s.key(t, 'opacity', [[40, 0], [90, 1]]); s.key(t, 'y', [[40, 350, 'easeOut'], [90, 330]]);
    const sub = s.text('東京追跡  ·  EPISÓDIO DEMONSTRATIVO', 640, 400, 30, '#ffe14d', 'sans', { reveal: 0 }); s.key(sub, 'reveal', [[100, 0, 'linear'], [170, 1]]);
    s.cam({ zoom: [[0, 1.4], [240, 1]], x: [[0, 560], [240, 640]], y: [[0, 420], [240, 360]] });
    shots.push(s.shot); }
  // 2 — Cruzamento
  { const s = new SB('2. Cruzamento de Shibuya', 240, 'day', 2, { type: 'fade', dur: 14 });
    s.sky(); s.far(900); s.tower(960); s.mid(1400); s.street(9999, true);
    const car = s.add('group', 'Carro', { x: -300, y: 660 }); const b = s.add('path', 'Carroçaria', { fill: '#f5c518', stroke: '#2b1b17', strokeWidth: 3 }, {}, car);
    b.d.path = fitPoints([[-115, -8], [-115, -38], [-80, -44], [-50, -78], [40, -78], [76, -44], [115, -36], [115, -8]], true, 0);
    for (const x of [-68, 68]) s.add('ellipse', 'Roda', { x, y: -6, rx: 20, ry: 20, fill: '#222', stroke: '#888', strokeWidth: 5 }, {}, car);
    s.key(car, 'x', [[20, -300, 'linear'], [230, 1600, 'linear']]);
    const mika = s.char(0, 420, 625), ren = s.char(1, 1060, 625, 1.15, -1);
    s.motion(mika, 'idle'); s.motion(ren, 'idle');
    s.pose(mika, 'Neutro', 0); s.pose(mika, 'Surpreso', 100); s.pose(mika, 'Concentrado', 170);
    s.pose(ren, 'Neutro', 0); s.pose(ren, 'Zangado', 110);
    s.key(mika.face, 'lookX', [[0, 1], [90, 1], [110, 1]]);
    s.cam({ x: [[0, 560], [90, 560], [130, 800], [190, 800], [235, 640]], zoom: [[0, 1], [90, 1], [130, 1.5], [190, 1.5], [235, 1.05]], y: [[0, 380], [130, 440], [190, 440], [235, 380]] });
    const bl = s.text('! ', 600, 330, 70, '#ff3b30', 'display', { opacity: 0 }); s.key(bl, 'opacity', [[100, 0], [104, 1], [150, 1], [156, 0]]); bl.d.text.text = '!';
    shots.push(s.shot); }
  // 3 — Começa a perseguição
  { const s = new SB('3. A perseguição começa', 240, 'day', 3, { type: 'wipe', dur: 14 });
    s.sky(); s.far(500); s.tower(700); s.mid(180); s.street(40, true);
    const ren = s.char(1, 300, 625), mika = s.char(0, 720, 625);
    run(s, mika); run(s, ren); s.pose(mika, 'Concentrado', 0); s.pose(ren, 'Grito', 0); s.pose(ren, 'Zangado', 80);
    s.key(ren.root, 'x', [[0, 120], [100, 290], [240, 330]]);
    s.fg(22); s.cam({ x: [[0, 640], [240, 660]], zoom: [[0, 1.0], [240, 1.08]] }, 2.5);
    shots.push(s.shot); }
  // 4 — Close-up
  { const s = new SB('4. Close-up de Mika', 240, 'day', 4);
    s.sky(); s.far(500); s.mid(160); s.street(36, true);
    const mika = s.char(0, 700, 625, 1.15); run(s, mika);
    s.pose(mika, 'Surpreso', 0); s.pose(mika, 'Concentrado', 60); s.pose(mika, 'Triste', 130); s.pose(mika, 'Zangado', 190);
    s.key(mika.face, 'lookX', [[0, -1], [100, -1], [140, 1]]);
    const lines = s.add('group', 'Linhas de velocidade', { x: 640, y: 360 }); for (let i = 0; i < 9; i++) { const l = s.add('path', 'Linha', { stroke: '#fff', strokeWidth: 4, fill: 'none', opacity: 0.8, x: 0, y: -240 + i * 60 }, {}, lines); l.d.path = mkPath([[-700, 0], [-300 + (i % 3) * 80, 0]]); s.key(l, 'x', [[0, 0, 'linear'], [10 + (i % 4) * 3, 500, 'linear']], 'loop'); }
    s.cam({ x: [[0, 712], [240, 716]], y: [[0, 340], [240, 346]], zoom: [[0, 2.4], [240, 3.0]], rotation: [[0, -4], [120, 3], [240, -3]] }, 3);
    shots.push(s.shot); }
  // 5 — Beco néon
  { const s = new SB('5. Beco de néon', 240, 'dusk', 5, { type: 'slide', dur: 14 });
    s.sky(); s.far(500); s.mid(150); s.street(34, true);
    const ren = s.char(1, 300, 625), mika = s.char(0, 760, 625); run(s, mika); run(s, ren); s.pose(ren, 'Zangado', 0); s.pose(mika, 'Concentrado', 0);
    s.key(ren.root, 'x', [[0, 300], [240, 560]]); s.fg(20, 4);
    for (let i = 0; i < 3; i++) { const n = s.add('rect', 'Néon', { x: 220 + i * 420, y: 250 + (i % 2) * 40, w: 110, h: 18, fill: NEON[i], glow: 1, r: 8 }); s.key(n, 'opacity', [[0, 1, 'hold'], [10 + i * 5, 0.2, 'hold'], [14 + i * 5, 1, 'hold'], [40, 1, 'hold']], 'loop'); }
    s.cam({ x: [[0, 640], [240, 700]], rotation: [[0, 0], [120, -2], [240, 0]] }, 2.5);
    shots.push(s.shot); }
  // 6 — Salto
  { const s = new SB('6. Salto sobre os obstáculos', 192, 'dusk', 6);
    s.sky(); s.far(500); s.mid(150); s.street(34, false);
    const ob = s.add('group', 'Obstáculo (máquinas)', { x: 1500, y: 625 });
    for (const [x, h] of [[0, 100], [64, 76]]) { s.add('rect', 'Máquina', { w: 62, h, r: 6, x, y: -h / 2, fill: '#e8512f' }, {}, ob); s.add('rect', 'Visor', { w: 44, h: h * 0.45, x, y: -h * 0.6, fill: '#00e5ff', fill2: '#ff2e93' }, { paint: { k: 'pattern', pat: 'stripes', scale: 11 } }, ob); }
    s.key(ob, 'x', [[0, 1500, 'linear'], [150, -250, 'linear']]);
    const ren = s.char(1, 300, 625), mika = s.char(0, 600, 625);
    s.motion(mika, 'run', 0, 6); s.motion(mika, 'jump', 62, 1); s.motion(mika, 'run', 96, 'loop');
    s.motion(ren, 'run', 0, 'loop');
    const rr = ren.root; s.key(rr, 'x', [[0, 300, 'linear'], [118, 500, 'linear'], [150, 580, 'easeOut'], [192, 700]]);
    s.key(rr, 'rotation', [[0, 0], [118, 0], [134, 80, 'easeOut'], [160, 80], [190, 0]]);
    s.pose(ren, 'Surpreso', 114); s.pose(ren, 'Zangado', 160);
    s.cam({ x: [[0, 640], [192, 640]], y: [[0, 380], [75, 330], [192, 380]], zoom: [[0, 1], [70, 1.12], [192, 1.0]] });
    shots.push(s.shot); }
  // 7 — Escadaria / torii
  { const s = new SB('7. Portões do templo', 240, 'night', 7, { type: 'iris', dur: 20 });
    s.sky(); s.far(600); s.mid(260, false);
    s.scroll('Portões Torii', 60, (g) => { for (const x of [240, 920]) { const c = '#d8392b'; s.add('rect', 'Pilar', { w: 22, h: 300, x: x - 80, y: 440, fill: c }, {}, g); s.add('rect', 'Pilar', { w: 22, h: 300, x: x + 80, y: 440, fill: c }, {}, g); s.add('rect', 'Nuki', { w: 200, h: 16, x, y: 360, fill: c }, {}, g); s.add('rect', 'Kasagi', { w: 250, h: 22, x, y: 292, r: 6, fill: '#1b1b1f' }, {}, g); s.add('ellipse', 'Lanterna', { x: x + 120, y: 400, rx: 16, ry: 24, fill: '#e8312f', glow: 0.9 }, {}, g); } });
    s.street(30, false);
    const ren = s.char(1, 420, 625), mika = s.char(0, 800, 625); run(s, mika); run(s, ren); s.pose(mika, 'Concentrado', 0); s.pose(ren, 'Concentrado', 0);
    s.petals(16); s.cam({ x: [[0, 640], [240, 680]], zoom: [[0, 1.0], [120, 1.15], [240, 1.0]] }, 2);
    shots.push(s.shot); }
  // 8 — Comboio
  { const s = new SB('8. Passagem de nível', 240, 'night', 8, { type: 'dip', dur: 16 });
    s.sky(); s.far(600); s.mid(280); s.street(9999, false);
    const mika = s.char(0, 500, 625), ren = s.char(1, 260, 625);
    s.motion(mika, 'run', 0, 'loop'); s.key(mika.root, 'x', [[0, 500, 'linear'], [60, 1500, 'linear']]);
    s.motion(ren, 'run', 0, 3); s.motion(ren, 'idle', 70, 'loop'); s.key(ren.root, 'x', [[0, 260, 'linear'], [55, 600, 'linear'], [70, 680]]);
    s.pose(ren, 'Zangado', 0); s.pose(ren, 'Surpreso', 70); s.pose(ren, 'Zangado', 190);
    const train = s.add('group', 'Comboio', { x: -3300, y: 590 });
    for (let i = 0; i < 5; i++) { const x = i * 640; s.add('rect', 'Carruagem', { w: 620, h: 190, r: 24, x, y: -95, fill: '#e8e8f0', stroke: '#2b1b17', strokeWidth: 3 }, {}, train); s.add('rect', 'Faixa', { w: 620, h: 18, x, y: -70, fill: '#00a0e9' }, {}, train); s.add('rect', 'Janelas', { w: 560, h: 56, x, y: -130, fill: '#ffe9a0', fill2: '#4a5a7a' }, { paint: { k: 'pattern', pat: 'stripes', scale: 90 } }, train); }
    s.key(train, 'x', [[70, -3300, 'linear'], [190, 4200, 'linear']]);
    for (const x of [200, 1080]) { const l = s.add('ellipse', 'Sinal', { x, y: 330, rx: 14, ry: 14, fill: '#ff3b30', glow: 1 }); s.key(l, 'opacity', [[0, 1, 'hold'], [8, 0.15, 'hold'], [16, 1, 'hold']], 'loop'); s.add('rect', 'Poste', { w: 8, h: 250, x, y: 460, fill: '#222' }); }
    s.cam({ x: [[0, 560], [60, 640], [240, 640]], zoom: [[0, 1], [190, 1], [240, 1.35]], y: [[0, 380], [240, 420]] }, 0);
    shots.push(s.shot); }
  // 9 — Telhados
  { const s = new SB('9. Telhados sob a lua', 240, 'night', 9, { type: 'fade', dur: 16 });
    s.sky(); s.far(700); s.tower(900); s.mid(400);
    s.add('rect', 'Telhado A', { w: 700, h: 400, x: 250, y: 830, fill: '#1c2146' }); s.add('rect', 'Telhado B', { w: 760, h: 400, x: 1130, y: 830, fill: '#1c2146' });
    for (const x of [90, 330]) s.add('rect', 'Chaminé', { w: 36, h: 60, x, y: 600, fill: '#2a2f5c' });
    const ren = s.char(1, 250, 625), mika = s.char(0, 560, 625); s.pose(mika, 'Concentrado', 0); s.pose(ren, 'Grito', 0);
    s.motion(mika, 'run', 0, 7); s.motion(mika, 'jump', 110, 1); s.motion(mika, 'run', 144, 'loop');
    s.motion(ren, 'run', 0, 10); s.motion(ren, 'jump', 150, 1); s.motion(ren, 'run', 184, 'loop');
    s.key(mika.root, 'x', [[0, 120, 'linear'], [110, 557, 'linear'], [140, 806, 'linear'], [240, 1150]]); s.key(ren.root, 'x', [[0, -125, 'linear'], [150, 550, 'linear'], [180, 806, 'linear'], [240, 998]]);
    s.cam({ x: [[0, 640], [120, 760], [240, 800]], y: [[0, 380], [120, 340], [240, 380]], rotation: [[0, 0], [120, -3], [240, 2]], zoom: [[0, 1], [130, 1.2], [240, 1.1]] }, 1.5);
    shots.push(s.shot); }
  // 10 — O alcance (IK)
  { const s = new SB('10. O alcance (IK no braço)', 240, 'night', 10);
    s.sky(); s.far(600); s.mid(200); s.street(34, true);
    const mika = s.char(0, 860, 625), ren = s.char(1, 500, 625); run(s, mika); run(s, ren); s.pose(mika, 'Surpreso', 0); s.key(mika.face, 'lookX', [[0, -1]]);
    s.pose(ren, 'Grito', 0);
    const ik = ren.ik[2]; ik.on = true;
    const hc = ren.role('ctrlHandL'); s.key(hc, 'x', [[0, 6], [70, 6], [130, 140, 'easeOut'], [240, 150]]); s.key(hc, 'y', [[0, -111], [70, -111], [130, -205, 'easeOut'], [240, -200]]);
    s.key(ren.root, 'x', [[0, 500], [240, 640]]); s.fg(24, 5);
    s.cam({ x: [[0, 700], [240, 760]], zoom: [[0, 1.1], [240, 1.5]], y: [[0, 380], [240, 400]] }, 2);
    shots.push(s.shot); }
  // 11 — Estação
  { const s = new SB('11. Estação de comboios', 288, 'night', 11, { type: 'wipe', dur: 14 });
    s.sky(); s.far(900); s.mid(500, false);
    s.add('rect', 'Plataforma', { w: 1500, h: 130, x: 640, y: 665, fill: '#3a3f5c' }); s.add('rect', 'Linha amarela', { w: 1500, h: 8, x: 640, y: 606, fill: '#ffe14d' });
    const tr = s.add('group', 'Comboio parado', { x: 760, y: 610 });
    s.add('rect', 'Carruagem', { w: 760, h: 300, r: 30, y: -150, fill: '#e8e8f0', stroke: '#2b1b17', strokeWidth: 3 }, {}, tr); s.add('rect', 'Faixa', { w: 760, h: 20, y: -80, fill: '#00a0e9' }, {}, tr);
    s.add('rect', 'Janela', { w: 140, h: 80, x: -250, y: -190, r: 10, fill: '#bfe8ff' }, {}, tr); s.add('rect', 'Janela', { w: 140, h: 80, x: 250, y: -190, r: 10, fill: '#bfe8ff' }, {}, tr);
    const dl = s.add('rect', 'Porta E', { w: 70, h: 190, x: -35, y: -105, fill: '#9fb3d9', stroke: '#2b1b17', strokeWidth: 2 }, {}, tr), dr = s.add('rect', 'Porta D', { w: 70, h: 190, x: 35, y: -105, fill: '#9fb3d9', stroke: '#2b1b17', strokeWidth: 2 }, {}, tr);
    s.key(dl, 'x', [[0, -95], [90, -95], [120, -35]]); s.key(dr, 'x', [[0, 95], [90, 95], [120, 35]]);
    s.key(tr, 'x', [[0, 760], [200, 760, 'easeIn'], [288, 2300]]);
    const mika = s.char(0, 100, 625), ren = s.char(1, -250, 625);
    s.motion(mika, 'run', 0, 4); s.key(mika.root, 'x', [[0, 100, 'linear'], [60, 640, 'linear'], [72, 740]]); s.key(mika.root, 'opacity', [[70, 1, 'hold'], [72, 0, 'hold']]); (s.shot.tracks[mika.root.id].opacity.k as any)[0].v = 1;
    s.motion(ren, 'run', 0, 6); s.motion(ren, 'idle', 96, 'loop'); s.key(ren.root, 'x', [[0, -250, 'linear'], [96, 560, 'linear'], [110, 600]]);
    s.pose(ren, 'Grito', 0); s.pose(ren, 'Triste', 130); s.pose(mika, 'Feliz', 0);
    s.cam({ x: [[0, 640], [288, 640]], zoom: [[0, 1], [100, 1], [288, 1.2]], y: [[0, 380], [288, 400]] });
    shots.push(s.shot); }
  // 12 — Epílogo
  { const s = new SB('12. Epílogo', 240, 'dawn', 12, { type: 'fade', dur: 24 });
    const sun = s.sky()!; s.key(sun, 'y', [[0, 420], [240, 300]]); s.far(900); s.tower(300); s.mid(900); s.street(9999, false);
    const ren = s.char(1, 520, 625); s.motion(ren, 'wave', 0, 'loop'); s.pose(ren, 'Feliz', 0);
    const tr = s.add('rect', 'Comboio ao longe', { w: 420, h: 50, x: 300, y: 520, r: 12, fill: '#e8e8f0' }); s.key(tr, 'x', [[0, 300, 'linear'], [240, 1500, 'linear']]);
    const t = s.text('FIM', 640, 280, 150, '#ffffff', 'display', { opacity: 0, glow: 0.5 }); s.key(t, 'opacity', [[50, 0], [100, 1]]);
    const c = s.text('Projeto demonstrativo editável — Vetorano', 640, 340, 28, '#fff', 'sans', { opacity: 0 }); s.key(c, 'opacity', [[90, 0], [140, 1]]);
    s.cam({ x: [[0, 640], [240, 640]], zoom: [[0, 1.2], [240, 1]] });
    shots.push(s.shot); }

  const scenes = [
    { id: uid('sc'), name: 'Cena 1 — Abertura', shots: shots.slice(0, 2) }, { id: uid('sc'), name: 'Cena 2 — As ruas', shots: shots.slice(2, 6) },
    { id: uid('sc'), name: 'Cena 3 — Noite', shots: shots.slice(6, 10) }, { id: uid('sc'), name: 'Cena 4 — Desfecho', shots: shots.slice(10) },
  ];
  const project: Project = {
    format: FORMAT, version: FORMAT_VERSION, id: uid('p'), name: 'Perseguição em Tóquio (episódio demo)', category: 'Episódios', created: Date.now(), modified: Date.now(),
    fps: 24, width: 1280, height: 720, bg: '#ffffff', scenes, audio: null, assets: {}, palette: ['#ff2e93', '#00e5ff', '#ffe14d', '#7c4dff', '#1a1033', '#ff7a00', '#39ff88', '#f5f5ff'],
    meta: { author: 'Vetorano', license: 'CC0 — conteúdo original gerado para demonstração', notes: 'Episódio de ~2 min com rig, IK, câmaras, transições e áudio sintetizado. Todos os elementos são objetos editáveis.', template: 'tokyo' },
  };
  return { project, shots };
}
