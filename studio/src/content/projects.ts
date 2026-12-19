import {mkPath} from '../engine/geom';
import {featured,compose} from './collection';
// Criação de projetos e modelos (templates) — cada modelo é um projeto real e editável.
import type { Asset, Project, Shot } from '../core/types';
import { FORMAT, FORMAT_VERSION } from '../core/types';
import { newObj, newShot } from '../engine/scene';
import { CHAR_STYLES, applyMotion, applyPose, buildCharacter, FACE_POSES, MOTIONS } from '../rig/characters';
import { uid } from '../core/util';
import { buildTokyoChase } from './tokyo';
import { synthSoundtrack } from './soundtrack';
import { addAssetFromDataURL, bytesToDataURL } from '../io/assets';

export function blankProject(name: string, w = 1280, h = 720, fps = 24, category = 'Pessoal', withShot = true): Project {
  const sh = newShot('Plano 1', fps * 5, w, h);
  return {
    format: FORMAT, version: FORMAT_VERSION, id: uid('p'), name, category, created: Date.now(), modified: Date.now(), fps, width: w, height: h, bg: '#ffffff',
    scenes: [{ id: uid('sc'), name: 'Cena 1', shots: withShot ? [sh] : [] }], audio: null, assets: {},
    palette: ['#000000', '#ffffff', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de'],
    meta: { author: '', license: 'Todos os direitos reservados ao autor (uso comercial permitido)', notes: '' },
  };
}
export const PRESETS = [
  { id: 'hd', name: '16:9 · 720p (1280×720)', w: 1280, h: 720 }, { id: 'sd', name: '16:9 · 480p (854×480)', w: 854, h: 480 },
  { id: 'vert', name: '9:16 · Vertical (720×1280)', w: 720, h: 1280 }, { id: 'sq', name: '1:1 · Quadrado (720×720)', w: 720, h: 720 },
];
const one = (p: Project, s: Shot) => { p.scenes[0].shots = [s]; return p; };
export interface TemplateDef { id: string; name: string; desc: string; category: string; build: () => { project: Project; assets?: Asset[] } }

export const TEMPLATES: TemplateDef[] = [
  { id: 'blank', name: 'Projeto em branco', desc: '16:9, 24 fps, um plano vazio.', category: 'Básico', build: () => ({ project: { ...blankProject('Novo projeto'), meta: { author: '', license: '', notes: '', template: 'blank' } } }) },
  { id: 'vertical', name: 'Vertical 9:16 (redes sociais)', desc: '720×1280, 30 fps, com título animado.', category: 'Redes sociais', build: () => {
    const p = blankProject('Vídeo vertical', 720, 1280, 30, 'Redes sociais'), s = p.scenes[0].shots[0]; s.bg = '#1a1033'; s.dur = 150;
    const bg = newObj('rect', 'Fundo', { w: 720, h: 1280, x: 360, y: 640, fill: '#7c4dff', fill2: '#1a1033' }, { paint: { k: 'linear', angle: 90 } });
    const t = newObj('text', 'Título', { x: 360, y: 560, fontSize: 76, fill: '#ffffff', reveal: 0 }, { text: { text: 'O SEU TÍTULO', font: 'display', bold: true, anchor: 'middle', onPath: '' } });
    s.objects.push(bg, t); s.tracks[t.id] = { reveal: { k: [{ f: 10, v: 0, i: 'linear' }, { f: 60, v: 1, i: 'linear' }] }, y: { k: [{ f: 10, v: 600, i: 'easeOut' }, { f: 60, v: 560, i: 'easeOut' }] } };
    return { project: p };
  } },
  { id: 'walker', name: 'Personagem a caminhar (rig)', desc: 'Personagem com esqueleto, IK desligado e ciclo de caminhada em loop.', category: 'Personagens', build: () => {
    const p = blankProject('Ciclo de caminhada', 1280, 720, 24, 'Personagens'), s = p.scenes[0].shots[0]; s.bg = '#dff3ff'; s.dur = 96;
    s.objects.push(newObj('rect', 'Chão', { w: 1500, h: 140, x: 640, y: 690, fill: '#8aa66b' }));
    const b = buildCharacter({ ...CHAR_STYLES[2], scale: 1.3 }); b.objects[0].p.x = 640; b.objects[0].p.y = 640;
    s.objects.push(...b.objects); s.ik.push(...b.ik); applyMotion(s, b.rootId, MOTIONS[0], 0, 'loop');
    p.meta.template = 'walker'; return { project: p };
  } },
  { id: 'ball', name: 'Bola saltitante (squash & stretch)', desc: 'Exercício clássico com keyframes, easing e mola.', category: 'Princípios', build: () => {
    const p = blankProject('Bola saltitante', 1280, 720, 24, 'Princípios'), s = p.scenes[0].shots[0]; s.dur = 72; s.bg = '#f4efe6';
    const ground = newObj('rect', 'Chão', { w: 1500, h: 100, x: 640, y: 640, fill: '#c9b99a' });
    const sh = newObj('ellipse', 'Sombra', { x: 640, y: 592, rx: 60, ry: 10, fill: '#000000', opacity: 0.25, blur: 3 });
    const ball = newObj('ellipse', 'Bola', { x: 640, y: 200, rx: 50, ry: 50, fill: '#ff5a36', fill2: '#a02510', stroke: '#2b1b17', strokeWidth: 3, py: 50 }, { paint: { k: 'radial' } });
    s.objects.push(ground, sh, ball);
    const K = (a: [number, any, string?][]) => ({ k: a.map(([f, v, i]) => ({ f, v, i: (i ?? 'easeInOut') as any })) });
    s.tracks[ball.id] = { y: K([[0, 200, 'easeIn'], [18, 590, 'easeOut'], [36, 200, 'easeIn'], [54, 590, 'easeOut'], [72, 200]]), scaleX: K([[0, 0.9], [16, 1], [18, 1.35, 'spring'], [22, 1], [36, 0.9], [52, 1], [54, 1.35, 'spring'], [58, 1], [72, .9]]), scaleY: K([[0, 1.1], [16, 1.05], [18, 0.65, 'spring'], [22, 1], [36, 1.1], [52, 1.05], [54, 0.65, 'spring'], [58, 1], [72, 1.1]]) };
    s.tracks[sh.id] = { scaleX: K([[0, 0.5, 'easeIn'], [18, 1.2, 'easeOut'], [36, 0.5, 'easeIn'], [54, 1.2, 'easeOut'], [72, 0.5]]), opacity: K([[0, 0.1], [18, 0.3], [36, 0.1], [54, 0.3], [72, 0.1]]) };
    s.markers.push({ f: 18, name: 'impacto 1' }, { f: 54, name: 'impacto 2' }); p.meta.template = 'ball'; return { project: p };
  } },
  { id: 'explainer', name: 'Animação explicativa', desc: 'Título com máquina de escrever, ícones com mola e setas.', category: 'Explicativos', build: () => {
    const p = blankProject('Explicativo', 1280, 720, 24, 'Explicativos'), s = p.scenes[0].shots[0]; s.dur = 168; s.bg = '#f7f9fc';
    const t = newObj('text', 'Título', { x: 640, y: 120, fontSize: 64, fill: '#1b2350', reveal: 0 }, { text: { text: 'Como funciona', font: 'sans', bold: true, anchor: 'middle', onPath: '' } }); s.objects.push(t);
    s.tracks[t.id] = { reveal: { k: [{ f: 0, v: 0, i: 'linear' }, { f: 30, v: 1, i: 'linear' }] } };
    const cols = ['#ff2e93', '#00a0e9', '#34c759'];
    cols.forEach((c, i) => {
      const x = 260 + i * 380, g = newObj('group', `Passo ${i + 1}`, { x, y: 380 }), o = newObj('ellipse', 'Ícone', { rx: 90, ry: 90, fill: c, stroke: '#1b2350', strokeWidth: 4, shadow: 0.35, shadowY: 10, shadowBlur: 16 }, {}, g.id);
      const n = newObj('text', 'Número', { fontSize: 90, fill: '#ffffff', y: 30 }, { text: { text: String(i + 1), font: 'display', bold: true, anchor: 'middle', onPath: '' } }, g.id);
      const l = newObj('text', 'Legenda', { fontSize: 32, fill: '#1b2350', y: 160 }, { text: { text: ['Desenhar', 'Animar', 'Exportar'][i], font: 'sans', bold: true, anchor: 'middle', onPath: '' } }, g.id);
      s.objects.push(g, o, n, l);
      const st = 40 + i * 30;
      s.tracks[g.id] = { scaleX: { k: [{ f: st, v: 0, i: 'spring' }, { f: st + 18, v: 1, i: 'linear' }] }, scaleY: { k: [{ f: st, v: 0, i: 'spring' }, { f: st + 18, v: 1, i: 'linear' }] } };
    });
    for(const [i,x] of [450,830].entries()){
      const arrow=newObj('path','Seta',{x,y:380,fill:'#454c76',strokeWidth:0},{path:mkPath([[-53,-6],[16,-6],[16,-22],[53,0],[16,22],[16,6],[-53,6]],true)});
      s.objects.push(arrow);const f=56+i*30;s.tracks[arrow.id]={scaleX:{k:[{f,v:0,i:'easeOut'},{f:f+12,v:1,i:'linear'}]}};
    }
    p.meta.template = 'explainer'; return { project: p };
  } },
  { id: 'lipsync', name: 'Lip sync (personagem a falar)', desc: 'Close-up com rosto controlável. Importe áudio e use «Lip sync automática».', category: 'Personagens', build: () => {
    const p = blankProject('Lip sync', 1280, 720, 24, 'Personagens'), s = p.scenes[0].shots[0]; s.bg = '#ffe9d6'; s.dur = 120;
    const b = buildCharacter({ ...CHAR_STYLES[0], scale: 2.2 }); b.objects[0].p.x = 640; b.objects[0].p.y = 900; s.objects.push(...b.objects); s.ik.push(...b.ik);
    const face = b.objects.find((o) => o.role === 'face')!; applyPose(s, face.id, FACE_POSES['Feliz'], 0); applyMotion(s, b.rootId, MOTIONS[2], 0, 'loop');
    const talk=s.tracks[face.id]??={};
    talk.viseme={k:[0,1,3,2,0,4,1,0,0,2,3,1,0,4,2,0,0,1,2,4,0,1,3,0].map((v,i)=>({f:i*5,v,i:'hold'}))};
    talk.eyeOpen={cycle:'loop',k:[0,32,34,37,60].map(f=>({f,v:f===34?0:1,i:'easeInOut'}))};
    s.cam.y = 330; s.cam.zoom=1.65; p.meta.template = 'lipsync'; return { project: p };
  } },
  { id: 'city', name: 'Cidade com parallax', desc: 'Cenário urbano em camadas com personagem a correr (plano do episódio de Tóquio).', category: 'Cenários', build: () => {
    const { shots } = buildTokyoChase(); const p = blankProject('Cidade parallax', 1280, 720, 24, 'Cenários', false); one(p, shots[2]); p.meta.template = 'city'; return { project: p };
  } },
  { id: 'tokyo', name: 'Episódio: Perseguição em Tóquio (~2 min)', desc: '12 planos, 2 personagens com rig e IK, câmaras animadas, transições e banda sonora sintetizada.', category: 'Episódios', build: () => {
    const { project } = buildTokyoChase();
    const wav = synthSoundtrack(120, 16000), a = addAssetFromDataURL('Trilha “Chase 140” (sintetizada, CC0)', 'audio', 'audio/wav', bytesToDataURL(wav, 'audio/wav'), 'CC0 — gerada proceduralmente pelo Vetorano');
    project.assets[a.meta.id] = a.meta; project.audio = { asset: a.meta.id, name: a.meta.name, offset: 0, volume: 0.8, mute: false };
    return { project, assets: [a] };
  } },
  ...featured.map(([id,name,category],i)=>({id,name,category,desc:['Flutuação e balanço com ciclos independentes.','Olhos, cabeça e cauda com ritmos próprios.','Propulsão pulsante e oscilação em órbita.','Ondas, gaivotas e balanço do casco.'][i],build:()=>{
    const project=blankProject(name,1280,720,24,category);project.meta.template=id;project.meta.license='CC0';compose(project.scenes[0].shots[0],i);return {project};
  }})),
];
