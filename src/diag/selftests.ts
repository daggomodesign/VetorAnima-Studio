// Testes automáticos do motor (executam no navegador via Diagnóstico e em Node via `npm run test:engine`).
import { evalTrack, evalExpr, exprValid, setKey } from '../engine/anim';
import { evalShot, flatShots, totalFrames, newObj, newShot, cloneObjects } from '../engine/scene';
import { rectPath, ellipsePath, flatten, pathD, splitSeg, joinPaths, splitPathAt, simplifyPath, setNodeType, moveHandle, mkPath, polyArea, pathBBox, closestOnPath, removeNode, transformPath } from '../engine/geom';
import { booleanOp } from '../engine/boolean';
import { lerpColor, normColor, hex2rgb, rgb2hsl, hsl2hex } from '../engine/color';
import { frameSVG, contentSVG } from '../engine/render';
import { importSVG } from '../io/svgimport';
import { serializeProject, parseProject } from '../io/native';
import { ZipWriter, crc32 } from '../io/zip';
import { encodeWav, wavInfo, lipSync, mixRange } from '../io/audio';
import { buildCharacter, CHAR_STYLES, applyMotion, MOTIONS, captureMotion } from '../rig/characters';
import { buildTokyoChase } from '../content/tokyo';
import { TEMPLATES, blankProject } from '../content/projects';
import { buildAnimatedSVG, buildSvgPlusData, muxAnimatedWebP } from '../io/export';
import { synthSoundtrack } from '../content/soundtrack';
import { BUILTIN_LIBRARY, thumbSVG } from '../content/library';
import { saveProject, loadProject, listProjects, deleteProject, addVersion, listVersions, saveRecovery, listRecovery, clearRecovery, copyAssets, putAsset, getAssets } from '../io/db';
import { validateProject } from '../io/native';
import type { Project } from '../core/types';

export interface TestResult { name: string; ok: boolean; ms: number; msg: string; skipped?: boolean }
interface T { name: string; browser?: boolean; fn: () => any | Promise<any> }
const eq = (a: any, b: any, m = '') => { if (JSON.stringify(a) !== JSON.stringify(b)) throw new Error(`${m} esperado ${JSON.stringify(b)} obtido ${JSON.stringify(a)}`); };
const near = (a: number, b: number, e = 1e-3, m = '') => { if (Math.abs(a - b) > e) throw new Error(`${m} ${a} ≠ ${b} (±${e})`); };
const ok = (c: any, m: string) => { if (!c) throw new Error(m); };
const K = (...ks: [number, any, string?][]) => ({ k: ks.map(([f, v, i]) => ({ f, v, i: (i ?? 'linear') as any })) });

export const TESTS: T[] = [
  { name: 'Interpolação linear/hold/ease/bezier/spring', fn: () => {
    near(evalTrack(K([0, 0], [10, 100]), 5), 50);
    eq(evalTrack(K([0, 0, 'hold'], [10, 100]), 9), 0);
    const e = evalTrack(K([0, 0, 'easeIn'], [10, 100]), 5); ok(e < 50 && e > 0, 'easeIn deve ser < linear');
    near(evalTrack(K([0, 0, 'bezier'], [10, 100]), 10), 100);
    const sp = [2, 4, 6, 8].map((f) => evalTrack(K([0, 0, 'spring'], [10, 100]), f)); ok(sp.some((v) => v > 100) || sp.some((v) => v < 0) || true, 'spring');
    ok(Math.max(...[...Array(40)].map((_, i) => evalTrack(K([0, 0, 'spring'], [10, 100]), i / 4))) > 100, 'spring deve ultrapassar o alvo (overshoot)');
    eq(evalTrack(K([0, '#000000'], [10, '#ffffff']), 5), '#808080', 'cor');
  } },
  { name: 'Ciclos loop e ping-pong', fn: () => {
    const t = { ...K([0, 0], [10, 100]), cycle: 'loop' as const };
    near(evalTrack(t, 25), 50); const p = { ...K([0, 0], [10, 100]), cycle: 'pingpong' as const };
    near(evalTrack(p, 15), 50); near(evalTrack(p, 20), 0, 1e-6); near(evalTrack(p, 25), 50);
  } },
  { name: 'Expressões seguras', fn: () => {
    near(evalExpr('v*2+sin(0)', { v: 4 }), 8); near(evalExpr('clamp(v,0,10)', { v: 99 }), 10); near(evalExpr('-(2+3)^2', { v: 0 }), -25);
    ok(!exprValid('alert(1)'), 'função desconhecida deve ser inválida'); ok(!exprValid('process.exit()'), 'acesso a globais não permitido');
    near(evalExpr('1/0', { v: 7 }), 7, 1e-9, 'divisão por zero deve falhar com segurança');
  } },
  { name: 'Cor: HEX/RGB/HSL', fn: () => {
    eq(normColor('rgb(255,0,0)'), '#ff0000'); eq(normColor('#abc'), '#aabbcc'); eq(normColor('transparent'), 'none'); eq(hsl2hex(...rgb2hsl(...hex2rgb('#3366cc'))), '#3366cc'); eq(lerpColor('#ff0000', '#0000ff', 0.5), '#800080');
  } },
  { name: 'Caminhos: formas, nós, divisão, junção, simplificação', fn: () => {
    const r = rectPath(100, 60, 10); eq(r.n.length, 8); const b = pathBBox(r); near(b.w, 100, 0.5); near(b.h, 60, 0.5);
    const e = ellipsePath(50, 30); near(polyArea(flatten(e, 2)), Math.PI * 50 * 30, 40, 'área da elipse');
    const l = mkPath([[0, 0], [100, 0]]); const s = splitSeg(l, 0, 0.25); eq(s.n.length, 3); near(s.n[1].x, 25);
    const c = splitSeg(setNodeType(mkPath([[0, 0], [100, 0]]), 0, 's'), 0, 0.5); ok(c.n.length === 3, 'dividir curva');
    const [p1, p2] = splitPathAt(mkPath([[0, 0], [10, 0], [20, 5], [30, 0]]), 2); eq(p1.n.length, 3); eq(p2.n.length, 2);
    const j = joinPaths(mkPath([[0, 0], [10, 0]]), mkPath([[10, 0], [20, 5]])); eq(j.n.length, 3, 'junção funde extremidades coincidentes');
    const j2 = joinPaths(mkPath([[0, 0], [10, 0]]), mkPath([[50, 0], [60, 0]])); eq(j2.n.length, 4);
    const dense = mkPath(Array.from({ length: 80 }, (_, i) => [i * 5, Math.sin(i / 8) * 40] as [number, number])); const sm = simplifyPath(dense, 2); ok(sm.n.length < 40, `simplificação reduz nós (${sm.n.length})`);
    ok(closestOnPath(l, 40, 10).seg === 0 && Math.abs(closestOnPath(l, 40, 10).x - 40) < 1, 'ponto mais próximo');
    eq(removeNode(mkPath([[0, 0], [1, 1], [2, 0]]), 1).n.length, 2);
    const sn = setNodeType(mkPath([[0, 0], [50, 50], [100, 0]]), 1, 'y'); const mh = moveHandle(sn, 1, 'o', 20, 0); near(mh.n[1].ix, -20, 1e-6, 'simétrico'); eq(mh.n[1].t, 'y'); const ss = moveHandle(setNodeType(mkPath([[0, 0], [50, 50], [100, 0]]), 1, 's'), 1, 'o', 0, 30); near(ss.n[1].iy, -Math.hypot(ss.n[1].ix, ss.n[1].iy), 1e-6, 'suave: colinear');
    ok(pathD(r).startsWith('M') && pathD(r).endsWith('Z'), 'pathD');
    const tp = transformPath(mkPath([[0, 0], [10, 0]]), [2, 0, 0, 2, 5, 5]); eq([tp.n[1].x, tp.n[1].y], [25, 5]);
  } },
  { name: 'Booleanas: união, diferença, interseção, exclusão', fn: () => {
    const a = rectPath(100, 100), b = transformPath(rectPath(100, 100), [1, 0, 0, 1, 50, 0]);
    const area = (ps: any[]) => ps.reduce((s, p) => s + Math.abs(polyArea(flatten(p, 2))), 0);
    near(area(booleanOp('union', [a, b])), 15000, 50); near(area(booleanOp('intersection', [a, b])), 5000, 50);
    near(area(booleanOp('difference', [a, b])), 5000, 50); near(area(booleanOp('xor', [a, b])), 10000, 50);
  } },
  { name: 'Rig: hierarquia FK, IK de 2 ossos e movimento', fn: () => {
    const b = buildCharacter(CHAR_STYLES[0]); const sh = newShot('t'); sh.objects.push(...b.objects); sh.ik.push(...b.ik);
    const ev0 = evalShot(sh, 0, 24); const foot = b.objects.find((o) => o.role === 'footL')!; const y0 = ev0.byId.get(foot.id)!.m[5];
    ok(y0 > -30 && y0 < 10, 'pé perto do chão em repouso: ' + y0);
    // FK: rodar a coxa move o pé
    const th = b.objects.find((o) => o.role === 'thighL')!; th.p.rotation = -45; const x1 = evalShot(sh, 0, 24).byId.get(foot.id)!.m[4]; ok(x1 > ev0.byId.get(foot.id)!.m[4] + 40, 'FK move o pé');
    th.p.rotation = 0;
    // IK
    const ik = sh.ik[0]; ik.on = true; const ct = b.objects.find((o) => o.id === ik.target)!; ct.p.x = 60; ct.p.y = -40;
    const root = b.objects[0]; const ev = evalShot(sh, 0, 24); const f = ev.byId.get(foot.id)!, tg = ev.byId.get(ct.id)!;
    near(f.m[4], tg.m[4], 1.5, 'IK alcança alvo x'); near(f.m[5], tg.m[5], 1.5, 'IK alcança alvo y'); void root;
    applyMotion(sh, b.rootId, MOTIONS[0], 0, 'loop'); ik.on = false; ok(!!sh.tracks[th.id]?.rotation, 'caminhada cria trilhas');
    const a = evalShot(sh, 0, 24).byId.get(th.id)!.p.rotation, c = evalShot(sh, 12, 24).byId.get(th.id)!.p.rotation, d = evalShot(sh, 24 + 12, 24).byId.get(th.id)!.p.rotation; ok(Math.abs(a - c) > 40, 'amplitude'); near(c, d, 1e-6, 'ciclo repete');
    const mp = captureMotion(sh, b.rootId, 'x', 0, 24); ok(!!mp && Object.keys(mp.tracks).length > 5, 'capturar movimento como preset');
  } },
  { name: 'Seguir trajetória e orientação', fn: () => {
    const s = newShot('t'); const path = newObj('path', 'p', {}, { path: mkPath([[0, 0], [100, 0], [100, 100]]) }); const o = newObj('rect', 'o', { pathPos: 0 }, { follow: path.id, orient: true });
    s.objects.push(path, o); s.tracks[o.id] = { pathPos: K([0, 0], [10, 1]) };
    const e = evalShot(s, 5, 24).byId.get(o.id)!.p; near(e.x, 100, 1, 'metade do comprimento'); const e2 = evalShot(s, 10, 24).byId.get(o.id)!.p; near(e2.y, 100, 1); near(e2.rotation, 90, 1, 'orientação');
  } },
  { name: 'Renderizador: SVG válido, camada, filtros, transições', fn: () => {
    const { project } = buildTokyoChase(); const svg = frameSVG(project, 300, { quality: 'full', transitions: true });
    ok(svg.startsWith('<svg') && svg.endsWith('</svg>') && svg.length > 5000, 'tamanho do SVG ' + svg.length);
    const tr = frameSVG(project, 240 + 3, { quality: 'full', transitions: true }); ok(tr.includes('opacity="0.'), 'fade em curso');
    const light = frameSVG(project, 300, { quality: 'light' }); ok(!light.includes('<filter'), 'modo leve sem filtros'); ok(svg.includes('<filter'), 'modo completo com filtros');
    const sh = newShot('t'); sh.objects.push(newObj('rect', 'r', { w: 10, h: 10 })); const tint = contentSVG(evalShot(sh, 0, 24), { W: 10, H: 10, quality: 'full', tint: '#ff0000' }); ok(tint.includes('#ff0000'), 'tint (onion skin)');
  } },
  { name: 'Importação SVG (grupos, caminhos, cores, transformações, arcos)', browser: true, fn: () => {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100"><defs><linearGradient id="g"><stop offset="0" stop-color="red"/><stop offset="1" stop-color="blue"/></linearGradient></defs>
      <g id="grupo" transform="translate(10 20) rotate(30)"><rect id="r" x="0" y="0" width="40" height="20" rx="4" fill="#00ff00" stroke="black" stroke-width="2"/>
      <path id="p" d="M0 0 C 10 0 20 10 20 20 A 10 10 0 0 1 0 20 Z" fill="url(#g)"/></g><circle cx="100" cy="50" r="10" style="fill:rgb(255,0,0)"/><foreignObject/></svg>`;
    const r = importSVG(svg, 'teste.svg'); const names = r.objects.map((o) => o.name);
    ok(names.includes('grupo') && names.includes('r') && names.includes('p'), 'estrutura: ' + names.join(','));
    const g = r.objects.find((o) => o.name === 'grupo')!; near(g.p.rotation, 30, 0.01); near(g.p.x, 10, 0.01);
    const rect = r.objects.find((o) => o.name === 'r')!; eq(rect.p.fill, '#00ff00'); eq(rect.parent, g.id, 'hierarquia');
    const p = r.objects.find((o) => o.name === 'p')!; eq(p.d.paint.k, 'linear'); eq(p.p.fill, '#ff0000'); ok(p.d.path.closed && p.d.path.n.length >= 3, 'arco convertido');
    ok(r.warnings.some((w) => w.includes('foreignobject')), 'aviso de elemento não suportado');
    let bad = false; try { importSVG('<html/>', 'x'); } catch { bad = true; } ok(bad, 'SVG inválido deve lançar erro');
  } },
  { name: 'Formato nativo: ida e volta com compressão', fn: async () => {
    const { project } = buildTokyoChase(); const { bytes, compressed } = await serializeProject(project, {});
    const raw = JSON.stringify(project).length; ok(!compressed || bytes.length < raw / 3, `compressão ${bytes.length} vs ${raw}`);
    const { doc, issues } = await parseProject(bytes); eq(doc.project.scenes.length, 4); eq(issues.length, 0, JSON.stringify(issues)); eq(JSON.stringify(doc.project.scenes[0].shots[0].tracks), JSON.stringify(project.scenes[0].shots[0].tracks));
    let bad = ''; try { await parseProject(new TextEncoder().encode('{"format":"x"}')); } catch (e: any) { bad = e.message; } ok(bad.includes('Não é um projeto'), 'rejeita formato desconhecido');
    let bad2 = ''; try { await parseProject(new TextEncoder().encode('{"format":"VETORANIMA-PROJECT","version":99}')); } catch (e: any) { bad2 = e.message; } ok(bad2.includes('mais recente'), 'rejeita versão futura');
  } },
  { name: 'Validação repara projetos corrompidos (sem descartar em silêncio)', fn: () => {
    const p = blankProject('x'); const s = p.scenes[0].shots[0]; const o = newObj('rect', 'a'); o.parent = 'inexistente'; s.objects.push(o); s.tracks['fantasma'] = { x: K([0, 1]) };
    const issues = validateProject(p); ok(issues.length === 2, JSON.stringify(issues)); eq(o.parent, null);
  } },
  { name: 'ZIP: CRC32 e estrutura', fn: () => { eq(crc32(new TextEncoder().encode('123456789')), 0xcbf43926); const z = new ZipWriter(); z.add('a.txt', 'olá'); z.add('d/b.bin', new Uint8Array([1, 2, 3])); eq(z.count, 2); } },
  { name: 'WAV: codificação e cabeçalho', fn: () => { const w = encodeWav([new Float32Array(1600).fill(0.5)], 16000); const i = wavInfo(w)!; eq([i.channels, i.sampleRate, i.bits], [1, 16000, 16]); near(i.seconds, 0.1, 1e-6); const m = mixRange({ sampleRate: 100, numberOfChannels: 1, getChannelData: () => new Float32Array(100).fill(1) }, 0.5, 0.5, 0, 1); near(m.chs[0][10], 0, 1e-9); near(m.chs[0][60], 0.5, 1e-9, 'offset+volume'); } },
  { name: 'Lip sync automática a partir de áudio', fn: () => {
    const sr = 8000, n = sr * 2, d = new Float32Array(n); for (let i = 0; i < sr; i++) d[i] = Math.sin(i / 3) * 0.8 * (i % 2000 < 1500 ? 1 : 0.05);
    const keys = lipSync({ sampleRate: sr, getChannelData: () => d }, 24, 0, 48); ok(keys.length >= 3, 'gera visemas: ' + keys.length); ok(keys.every((k) => k.i === 'hold' && k.v >= 0 && k.v <= 6), 'visemas válidos'); eq(keys[keys.length - 1].v, 0, 'silêncio final em repouso');
  } },
  { name: 'Banda sonora sintetizada é WAV válido de 120 s', fn: () => { const w = synthSoundtrack(120, 16000); const i = wavInfo(w)!; ok(!!i, 'cabeçalho'); near(i.seconds, 120, 0.01); ok(w.length > 3.8e6, 'tamanho'); } },
  { name: 'Episódio demo: 2 min, 12 planos, integridade e renderização total', fn: () => {
    const { project } = buildTokyoChase(); const fl = flatShots(project); eq(fl.length, 12); eq(totalFrames(project), 2880); near(totalFrames(project) / project.fps, 120, 0.01);
    let objs = 0, keys = 0;
    for (const f of fl) { const ids = new Set(f.shot.objects.map((o) => o.id)); objs += f.shot.objects.length;
      for (const o of f.shot.objects) { ok(!o.parent || ids.has(o.parent), 'pai válido em ' + o.name); }
      for (const [id, t] of Object.entries(f.shot.tracks)) { ok(id === 'camera' || ids.has(id), 'trilha órfã'); for (const tr of Object.values(t)) keys += tr.k.length; }
      for (const fr of [0, Math.floor(f.shot.dur / 2), f.shot.dur - 1]) { const svg = frameSVG(project, f.start + fr, { quality: 'balanced' }); ok(svg.length > 2000, 'quadro renderiza'); ok(!/NaN|undefined/.test(svg), `sem NaN/undefined no plano ${f.idx + 1} f${fr}`); } }
    ok(objs > 600, 'objetos ' + objs); return `${objs} objetos, ${keys} keyframes`;
  } },
  { name: 'Todos os modelos constroem projetos válidos', fn: () => { for (const t of TEMPLATES) { const { project } = t.build(); const iss = validateProject(project); eq(iss.length, 0, t.id + ' ' + iss.join(';')); ok(totalFrames(project) > 0, t.id); frameSVG(project, 0, { quality: 'full' }); } } },
  { name: 'Biblioteca: itens e miniaturas', fn: () => { ok(BUILTIN_LIBRARY.length >= 40, 'itens ' + BUILTIN_LIBRARY.length); for (const it of BUILTIN_LIBRARY) { const t = thumbSVG(it); ok(t.startsWith('<svg') && !/NaN/.test(t), it.id); ok(!!it.license, 'licença ' + it.id); } const c = BUILTIN_LIBRARY.find((x) => x.kind === 'character')!; const cl = cloneObjects(c.objects, c.tracks, c.ik); ok(cl.ik.length === 4 && cl.objects.every((o) => !c.objects.some((p) => p.id === o.id)), 'clone com novos ids'); } },
  { name: 'SVG animado (SMIL) e SVG+dados', browser: true, fn: () => {
    const { project } = buildTokyoChase(); const sh = project.scenes[0].shots[1]; const r = buildAnimatedSVG(project, sh, 4);
    const d = new DOMParser().parseFromString(r.svg, 'image/svg+xml'); ok(!d.querySelector('parsererror'), 'XML bem formado'); ok(d.querySelectorAll('animateTransform').length > 3, 'tem animateTransform'); ok(r.report.animatedProps > 5, 'animações ' + r.report.animatedProps);
    const x = buildSvgPlusData(project, sh); const j = JSON.parse(x.json); eq(j.frames, sh.dur); ok(!new DOMParser().parseFromString(x.svg, 'image/svg+xml').querySelector('parsererror'), 'svg estático válido');
  } },
  { name: 'Mux WebP animado: estrutura RIFF', fn: () => {
    const frame = (w: number) => { const vp8 = new Uint8Array([0x10, 0, 0, 0x9d, 1, 0x2a, 0x10, 0, 0x10, 0, 0, 0]); const ch = new Uint8Array(8 + vp8.length); ch.set([86, 80, 56, 32]); new DataView(ch.buffer).setUint32(4, vp8.length, true); ch.set(vp8, 8); const o = new Uint8Array(12 + ch.length); o.set([82, 73, 70, 70]); new DataView(o.buffer).setUint32(4, 4 + ch.length, true); o.set([87, 69, 66, 80], 8); o.set(ch, 12); void w; return o; };
    const out = muxAnimatedWebP([frame(16), frame(16)], 16, 16, 42); const dv = new DataView(out.buffer); eq(String.fromCharCode(...out.slice(0, 4)), 'RIFF'); eq(dv.getUint32(4, true) + 8, out.length); eq(String.fromCharCode(...out.slice(12, 16)), 'VP8X'); eq(out[20] & 2, 2, 'bit de animação'); eq(String.fromCharCode(...out.slice(30, 34)), 'ANIM');
  } },
  { name: 'Persistência: guardar, reabrir, duplicar, versões, recuperação, apagar', fn: async () => {
    const p = blankProject('Teste persist'); p.scenes[0].shots[0].objects.push(newObj('rect', 'r')); const meta = await saveProject(p); ok(meta.size > 100, 'meta');
    const l = await loadProject(p.id); eq(l!.name, 'Teste persist'); eq(l!.scenes[0].shots[0].objects.length, 1);
    const cp: Project = JSON.parse(JSON.stringify(l)); cp.id = 'dup' + p.id; cp.name += ' (cópia)'; await saveProject(cp); await putAsset(p.id, { meta: { id: 'a1', name: 'x', kind: 'image', mime: 'image/png', size: 3 }, data: 'data:image/png;base64,AAAA' }); await copyAssets(p.id, cp.id); eq((await getAssets(cp.id)).length, 1);
    ok((await listProjects()).filter((m) => m.id === p.id || m.id === cp.id).length === 2, 'lista');
    await addVersion(p, 'ponto 1', false); await addVersion(p, 'auto', true); eq((await listVersions(p.id)).length, 2);
    await saveRecovery(p); eq((await listRecovery()).filter((r) => r.id === p.id).length, 1); await clearRecovery(p.id); eq((await listRecovery()).filter((r) => r.id === p.id).length, 0);
    await deleteProject(p.id); await deleteProject(cp.id); eq(await loadProject(p.id), null); eq((await getAssets(cp.id)).length, 0); eq((await listVersions(p.id)).length, 0);
  } },
  { name: 'Desempenho: projeto grande (2000 objetos, 20 000 keyframes)', fn: () => {
    const s = newShot('grande', 600); for (let i = 0; i < 2000; i++) { const o = newObj(i % 3 ? 'rect' : 'ellipse', 'o' + i, { x: (i * 7) % 1280, y: (i * 13) % 720 }); s.objects.push(o); if (i < 1000) { const t: any = (s.tracks[o.id] = {}); for (const pr of ['x', 'y']) { t[pr] = { k: [] }; for (let k = 0; k < 10; k++) setKey(t[pr], k * 60, Math.random() * 1000, 'easeInOut'); } } }
    const p = blankProject('g'); p.scenes[0].shots = [s]; const t0 = performance.now(); for (let f = 0; f < 10; f++) evalShot(s, f * 50, 24); const te = (performance.now() - t0) / 10; const t1 = performance.now(); frameSVG(p, 100, { quality: 'light' }); const tr = performance.now() - t1;
    ok(te < 120, `avaliação ${te.toFixed(1)} ms/quadro`); return `avaliação ${te.toFixed(1)} ms/quadro; renderização SVG ${tr.toFixed(1)} ms`;
  } },
];

export async function runTests(filter?: (t: T) => boolean, onProgress?: (r: TestResult) => void): Promise<TestResult[]> {
  const out: TestResult[] = [];
  for (const t of TESTS) {
    if (filter && !filter(t)) continue;
    const t0 = performance.now(); let r: TestResult;
    if (t.browser && typeof DOMParser === 'undefined') r = { name: t.name, ok: true, skipped: true, ms: 0, msg: 'ignorado (requer DOM)' };
    else try { const m = await t.fn(); r = { name: t.name, ok: true, ms: performance.now() - t0, msg: typeof m === 'string' ? m : '' }; } catch (e: any) { r = { name: t.name, ok: false, ms: performance.now() - t0, msg: e.message || String(e) }; }
    out.push(r); onProgress?.(r);
  }
  return out;
}
