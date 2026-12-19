// Exportadores: sequência PNG (ZIP + manifesto + WAV + scripts FFmpeg), vídeo (MediaRecorder), WebP animado, SVG animado, nativo.
import type { Project, Shot } from '../core/types';
import { esc, sleep, timecode } from '../core/util';
import { frameSVG, camMat, contentSVG, svgWrap } from '../engine/render';
import { evalShot, flatShots, totalFrames } from '../engine/scene';
import { assetURL, assetsOf } from './assets';
import { ZipWriter } from './zip';
import { decodeAsset, encodeWav, mixRange, wavInfo, Player, getCtx } from './audio';
import { serializeProject } from './native';

export type Scope = 'shot' | 'scene' | 'all';
export interface ExportCfg { height: 480 | 720; fps: number; quality: 'low' | 'med' | 'high'; audio: boolean; transitions: boolean; g0: number; g1: number; label: string }
export type Progress = (done: number, total: number, msg: string) => void;
export class Cancelled extends Error { constructor() { super('Exportação cancelada'); } }

export function scopeRange(p: Project, scope: Scope, shotId: string): { g0: number; g1: number; label: string } {
  const fl = flatShots(p), cur = fl.find((x) => x.shot.id === shotId) ?? fl[0];
  if (scope === 'all') return { g0: 0, g1: totalFrames(p), label: p.name };
  if (scope === 'scene') { const sh = fl.filter((x) => x.scene === cur.scene); return { g0: sh[0].start, g1: sh[sh.length - 1].end, label: cur.scene.name }; }
  return { g0: cur.start, g1: cur.end, label: cur.shot.name };
}
export function outSize(p: Project, height: number) {
  const h = height, w = Math.round(((height * p.width) / p.height) / 2) * 2;
  return { w, h };
}
export const safeName = (s: string) => s.replace(/[^\w\-.]+/g, '_').replace(/^_+|_+$/g, '') || 'projeto';

async function svgToCanvas(svg: string, cv: HTMLCanvasElement, w: number, h: number) {
  const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const img = new Image();
    await new Promise<void>((res, rej) => { img.onload = () => res(); img.onerror = () => rej(new Error('O navegador não conseguiu rasterizar o quadro SVG.')); img.src = url; });
    const ctx = cv.getContext('2d')!; ctx.clearRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
  } finally { URL.revokeObjectURL(url); }
}
function mkCanvas(w: number, h: number) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
const toBlob = (cv: HTMLCanvasElement, type: string, q?: number) => new Promise<Blob>((res, rej) => cv.toBlob((b) => (b ? res(b) : rej(new Error('toBlob falhou para ' + type))), type, q));
const srcFrame = (cfg: ExportCfg, p: Project, k: number) => cfg.g0 + Math.min(cfg.g1 - cfg.g0 - 1, Math.floor((k * p.fps) / cfg.fps));
export const nOut = (cfg: ExportCfg, p: Project) => Math.max(1, Math.round(((cfg.g1 - cfg.g0) / p.fps) * cfg.fps));
const renderOpts = (cfg: ExportCfg) => ({ quality: 'full' as const, assets: assetURL, transitions: cfg.transitions });

async function audioWav(p: Project, cfg: ExportCfg): Promise<{ bytes: Uint8Array; info: ReturnType<typeof wavInfo> } | null> {
  if (!cfg.audio || !p.audio || p.audio.mute) return null;
  const a = assetURL(p.audio.asset);
  if (!a) throw new Error('O ficheiro de áudio do projeto não está disponível.');
  const buf = await decodeAsset(p.audio.asset, a);
  const { chs, sr } = mixRange(buf, p.audio.offset / p.fps, p.audio.volume, cfg.g0 / p.fps, (cfg.g1 - cfg.g0) / p.fps);
  const bytes = encodeWav(chs, sr);
  return { bytes, info: wavInfo(bytes) };
}

export function manifest(p: Project, cfg: ExportCfg, w: number, h: number, n: number, audio: any) {
  return {
    format: 'VetorAnima-ImageSequence', version: 1, created: new Date().toISOString(), project: p.name, scope: cfg.label,
    fps: cfg.fps, width: w, height: h, frameCount: n, durationSeconds: +(n / cfg.fps).toFixed(4), timecodeEnd: timecode(n, cfg.fps),
    frames: { directory: 'frames', pattern: 'frame_%06d.png', first: 1, last: n, order: 'ascending', pixelFormat: 'RGBA8 (fundo opaco)' },
    audio: audio ? { file: 'audio.wav', sampleRate: audio.sampleRate, channels: audio.channels, bits: audio.bits, startsAtFrame: 1, seconds: +audio.seconds.toFixed(4), note: 'Já recortado e alinhado ao primeiro quadro.' } : null,
    sourceProject: { fps: p.fps, width: p.width, height: p.height, range: [cfg.g0, cfg.g1] },
  };
}
export function ffmpegCommand(m: any, crf = 20) {
  const a = m.audio ? ' -i audio.wav -c:a aac -b:a 160k -shortest' : '';
  return `ffmpeg -y -framerate ${m.fps} -i frames/frame_%06d.png${a} -c:v libx264 -pix_fmt yuv420p -crf ${crf} -movflags +faststart saida.mp4`;
}
const readme = (m: any, cmd: string) => `PACOTE DE EXPORTAÇÃO — ${m.project} (${m.scope})
==========================================================
Conteúdo
  frames/frame_000001.png … frame_${String(m.frameCount).padStart(6, '0')}.png   (${m.width}×${m.height}, ${m.fps} fps, ${m.frameCount} quadros)
  ${m.audio ? 'audio.wav  (alinhado ao primeiro quadro)\n  ' : ''}manifest.json   metadados completos (fps, resolução, ordem, duração, sincronização)
  converter.sh / converter.bat   conversão automática para MP4 (requer FFmpeg instalado)

Converter para MP4 (1 passo)
  Linux/macOS:  sh converter.sh
  Windows:      duplo clique em converter.bat
  Manual:       ${cmd}

Alternativas: HandBrake não aceita sequências; use FFmpeg, DaVinci Resolve (Importar → sequência de imagens), Kdenlive ou Shotcut.
`;

export async function exportPNGZip(p: Project, cfg: ExportCfg, prog: Progress, sig?: AbortSignal): Promise<{ blob: Blob; name: string; details: string[] }> {
  const { w, h } = outSize(p, cfg.height), n = nOut(cfg, p);
  const cv = mkCanvas(w, h), zip = new ZipWriter();
  for (let k = 0; k < n; k++) {
    if (sig?.aborted) throw new Cancelled();
    const svg = frameSVG(p, srcFrame(cfg, p, k), { ...renderOpts(cfg), outW: w, outH: h });
    await svgToCanvas(svg, cv, w, h);
    const b = await toBlob(cv, 'image/png');
    zip.add(`frames/frame_${String(k + 1).padStart(6, '0')}.png`, new Uint8Array(await b.arrayBuffer()));
    prog(k + 1, n, `Quadro ${k + 1}/${n}`);
    if (k % 6 === 0) await sleep(0);
  }
  const a = await audioWav(p, cfg);
  if (a) zip.add('audio.wav', a.bytes);
  const m = manifest(p, cfg, w, h, n, a?.info);
  const cmd = ffmpegCommand(m);
  zip.add('manifest.json', JSON.stringify(m, null, 2));
  zip.add('converter.sh', `#!/bin/sh\ncd "$(dirname "$0")"\n${cmd}\necho "Criado: saida.mp4"\n`);
  zip.add('converter.bat', `@echo off\r\ncd /d "%~dp0"\r\n${cmd}\r\necho Criado: saida.mp4\r\npause\r\n`);
  zip.add('LEIA-ME.txt', readme(m, cmd));
  return { blob: zip.finish(), name: `${safeName(p.name)}_${safeName(cfg.label)}_${h}p_png.zip`, details: [`${n} quadros PNG ${w}×${h} @ ${cfg.fps} fps`, a ? `audio.wav (${a.info?.seconds.toFixed(2)} s)` : 'sem áudio', 'manifest.json + converter.sh/.bat + LEIA-ME.txt'] };
}

// ---------- vídeo (MediaRecorder em tempo real) ----------
export function videoMimes() {
  const cands: [string, string][] = [
    ['mp4', 'video/mp4;codecs=avc1.42E01E,mp4a.40.2'], ['mp4', 'video/mp4;codecs=avc1.42E01E'], ['mp4', 'video/mp4;codecs=avc1'], ['mp4', 'video/mp4'],
    ['webm', 'video/webm;codecs=vp9,opus'], ['webm', 'video/webm;codecs=vp8,opus'], ['webm', 'video/webm;codecs=vp9'], ['webm', 'video/webm'],
  ];
  if (typeof MediaRecorder === 'undefined') return [] as { kind: string; mime: string; ok: boolean }[];
  return cands.map(([kind, mime]) => ({ kind, mime, ok: MediaRecorder.isTypeSupported(mime) }));
}
export const pickMime = (kind: 'mp4' | 'webm', audio: boolean) => {
  const l = videoMimes().filter((m) => m.kind === kind && m.ok);
  return (audio ? l.find((m) => /mp4a|opus/.test(m.mime)) : l.find((m) => !/mp4a|opus/.test(m.mime))) ?? l[0] ?? null;
};
export async function exportVideo(p: Project, cfg: ExportCfg, kind: 'mp4' | 'webm', prog: Progress, sig?: AbortSignal) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) throw new Error('MediaRecorder/captureStream indisponível.');
  const wantAudio = cfg.audio && !!p.audio && !p.audio.mute;
  const mt = pickMime(kind, wantAudio);
  if (!mt) throw new Error(kind === 'mp4' ? 'Este navegador não consegue gravar MP4 (H.264).' : 'Este navegador não consegue gravar WebM.');
  const { w, h } = outSize(p, cfg.height), n = nOut(cfg, p);
  const cv = mkCanvas(w, h);
  const stream = cv.captureStream(cfg.fps);
  const player = new Player();
  let dest: MediaStreamAudioDestinationNode | null = null;
  let audioBuf: AudioBuffer | null = null;
  if (wantAudio) {
    const c = getCtx();
    const a = assetURL(p.audio!.asset);
    if (c && a) { audioBuf = await decodeAsset(p.audio!.asset, a); dest = c.createMediaStreamDestination(); dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t)); }
  }
  const px = w * h, vbps = Math.round(px * cfg.fps * { low: 0.06, med: 0.1, high: 0.18 }[cfg.quality]);
  const rec = new MediaRecorder(stream, { mimeType: mt.mime, videoBitsPerSecond: vbps });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => { if (e.data.size) chunks.push(e.data); };
  const stopped = new Promise<void>((res) => { rec.onstop = () => res(); });
  const errP = new Promise<never>((_, rej) => { rec.onerror = (e: any) => rej(new Error('Erro do MediaRecorder: ' + (e.error?.message || 'desconhecido'))); });
  // primeiro quadro antes de iniciar
  await svgToCanvas(frameSVG(p, srcFrame(cfg, p, 0), { ...renderOpts(cfg), outW: w, outH: h }), cv, w, h);
  rec.start(500);
  const t0 = performance.now();
  if (audioBuf && dest) player.start(audioBuf, p.audio!.offset / p.fps - cfg.g0 / p.fps, 0, p.audio!.volume, dest);
  let last = -1, skipped = 0, drawn = 0;
  try {
    while (true) {
      if (sig?.aborted) throw new Cancelled();
      const k = Math.floor(((performance.now() - t0) / 1000) * cfg.fps);
      if (k >= n) break;
      if (k !== last) {
        if (k > last + 1 && last >= 0) skipped += k - last - 1;
        last = k;
        await svgToCanvas(frameSVG(p, srcFrame(cfg, p, k), { ...renderOpts(cfg), outW: w, outH: h }), cv, w, h);
        drawn++;
        prog(k + 1, n, `Gravação em tempo real: ${k + 1}/${n}`);
      }
      await sleep(4);
    }
    await sleep(1000 / cfg.fps + 80);
    player.stop();
    if (rec.state !== 'inactive') rec.stop();
    await Promise.race([stopped, errP]);
  } catch (e) { player.stop(); if (rec.state !== 'inactive') rec.stop(); throw e; }
  finally { stream.getTracks().forEach((t) => t.stop()); }
  const blob = new Blob(chunks, { type: mt.mime.split(';')[0] });
  const details = [`${kind.toUpperCase()} ${w}×${h} @ ${cfg.fps} fps (${mt.mime})`, `${drawn} quadros desenhados, ${skipped} omitidos por lentidão`, dest ? 'áudio incluído' : 'sem áudio'];
  if (skipped > 0) details.push(`AVISO: o dispositivo não renderizou em tempo real; ${skipped} quadros foram omitidos. Use a Sequência PNG para uma saída exata ou reduza a resolução/FPS.`);
  details.push('O gravador do navegador também pode omitir quadros já desenhados. Para garantir cada quadro, escolha Sequência PNG.');
  return { blob, name: `${safeName(p.name)}_${safeName(cfg.label)}_${h}p.${kind}`, details, skipped };
}

// ---------- WebP animado ----------
function riffChunks(b: Uint8Array) {
  const dv = new DataView(b.buffer, b.byteOffset, b.byteLength), tag = (o: number) => String.fromCharCode(b[o], b[o + 1], b[o + 2], b[o + 3]);
  if (b.length < 20 || tag(0) !== 'RIFF' || tag(8) !== 'WEBP') throw new Error('Quadro WebP inválido.');
  const out: { tag: string; raw: Uint8Array }[] = [];
  let o = 12;
  while (o + 8 <= b.length) { const sz = dv.getUint32(o + 4, true), tot = 8 + sz + (sz & 1); out.push({ tag: tag(o), raw: b.subarray(o, Math.min(b.length, o + tot)) }); o += tot; }
  return out;
}
export function muxAnimatedWebP(frames: Uint8Array[], w: number, h: number, frameMs: number): Uint8Array {
  const u32 = (v: number) => [v & 255, (v >> 8) & 255, (v >> 16) & 255, (v >>> 24) & 255];
  const u24 = (v: number) => [v & 255, (v >> 8) & 255, (v >> 16) & 255];
  const chunk = (tag: string, data: number[] | Uint8Array) => { const d = data instanceof Uint8Array ? data : Uint8Array.from(data); const pad = d.length & 1; const o = new Uint8Array(8 + d.length + pad); for (let i = 0; i < 4; i++) o[i] = tag.charCodeAt(i); o.set(u32(d.length), 4); o.set(d, 8); return o; };
  let alpha = false;
  const anmf = frames.map((f) => {
    const cs = riffChunks(f).filter((c) => ['ALPH', 'VP8 ', 'VP8L'].includes(c.tag));
    if (!cs.length) throw new Error('Quadro WebP sem dados de imagem.');
    if (cs.some((c) => c.tag !== 'VP8 ')) alpha = true;
    const len = cs.reduce((a, c) => a + c.raw.length, 0), pay = new Uint8Array(16 + len);
    pay.set([...u24(0), ...u24(0), ...u24(w - 1), ...u24(h - 1), ...u24(frameMs), 2], 0);
    let o = 16; for (const c of cs) { pay.set(c.raw, o); o += c.raw.length; }
    return chunk('ANMF', pay);
  });
  const parts = [chunk('VP8X', [(alpha ? 0x10 : 0) | 0x02, 0, 0, 0, ...u24(w - 1), ...u24(h - 1)]), chunk('ANIM', [255, 255, 255, 255, 0, 0]), ...anmf];
  const total = 4 + parts.reduce((a, c) => a + c.length, 0), out = new Uint8Array(8 + total);
  out.set([82, 73, 70, 70, ...u32(total), 87, 69, 66, 80], 0);
  let o = 12; for (const c of parts) { out.set(c, o); o += c.length; }
  return out;
}
export function webpSupported(): boolean {
  try { return typeof document !== 'undefined' && document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp'); } catch { return false; }
}
export async function exportWebP(p: Project, cfg: ExportCfg, prog: Progress, sig?: AbortSignal) {
  if (!webpSupported()) throw new Error('Este navegador não codifica WebP (canvas.toBlob image/webp).');
  const { w, h } = outSize(p, cfg.height), n = nOut(cfg, p), cv = mkCanvas(w, h), q = { low: 0.55, med: 0.75, high: 0.9 }[cfg.quality];
  const fr: Uint8Array[] = [];
  for (let k = 0; k < n; k++) {
    if (sig?.aborted) throw new Cancelled();
    await svgToCanvas(frameSVG(p, srcFrame(cfg, p, k), { ...renderOpts(cfg), outW: w, outH: h }), cv, w, h);
    fr.push(new Uint8Array(await (await toBlob(cv, 'image/webp', q)).arrayBuffer()));
    prog(k + 1, n, `Quadro ${k + 1}/${n}`);
    if (k % 6 === 0) await sleep(0);
  }
  const bytes = muxAnimatedWebP(fr, w, h, Math.max(1, Math.round(1000 / cfg.fps)));
  return { blob: new Blob([bytes as BlobPart], { type: 'image/webp' }), name: `${safeName(p.name)}_${safeName(cfg.label)}_${h}p.webp`, details: [`WebP animado ${w}×${h}, ${n} quadros, ${Math.round(1000 / cfg.fps)} ms/quadro (sem áudio — o formato não o suporta)`] };
}

// ---------- SVG animado ----------
const ANIMATED = new Set(['x', 'y', 'rotation', 'scaleX', 'scaleY', 'skewX', 'opacity', 'fill', 'stroke']);
export function smilSupport() {
  try {
    if (typeof document === 'undefined') return false;
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'animate') as any;
    return typeof (window as any).SVGAnimationElement !== 'undefined' && typeof e.beginElement === 'function';
  } catch { return false; }
}
export interface SvgReport { unsupported: string[]; animatedProps: number; frames: number; bytes: number }
export function buildAnimatedSVG(p: Project, shot: Shot, step = 1): { svg: string; report: SvgReport } {
  const W = p.width, H = p.height, fps = p.fps, N = shot.dur;
  const fr: number[] = []; for (let f = 0; f < N; f += step) fr.push(f);
  if (fr[fr.length - 1] !== N - 1) fr.push(N - 1);
  const evs = fr.map((f) => evalShot(shot, f, fps));
  const kt = fr.map((f) => (N > 1 ? (f / (N - 1)).toFixed(5) : '0')).join(';'), dur = (N / fps).toFixed(3) + 's';
  const attrs = `dur="${dur}" repeatCount="indefinite" keyTimes="${kt}" calcMode="linear"`;
  const smil = new Map<string, any>();
  let count = 0;
  const varies = (arr: any[]) => arr.some((v) => JSON.stringify(v) !== JSON.stringify(arr[0]));
  for (const o of shot.objects) {
    const rs = evs.map((e) => e.byId.get(o.id)!.p), d: any = {};
    const tr = (type: string, vals: string[]) => `<animateTransform attributeName="transform" type="${type}" values="${vals.join(';')}" ${attrs}/>`;
    if (varies(rs.map((p2) => [p2.x, p2.y]))) { d.pos = tr('translate', rs.map((p2) => `${+p2.x.toFixed(2)} ${+p2.y.toFixed(2)}`)); count++; }
    if (varies(rs.map((p2) => p2.rotation))) { d.rot = tr('rotate', rs.map((p2) => `${+p2.rotation.toFixed(2)}`)); count++; }
    if (varies(rs.map((p2) => p2.skewX))) { d.skew = tr('skewX', rs.map((p2) => `${+(p2.skewX || 0).toFixed(2)}`)); count++; }
    if (varies(rs.map((p2) => [p2.scaleX, p2.scaleY]))) { d.sc = tr('scale', rs.map((p2) => `${+p2.scaleX.toFixed(3)} ${+p2.scaleY.toFixed(3)}`)); count++; }
    if (varies(rs.map((p2) => p2.opacity))) { d.op = `<animate attributeName="opacity" values="${rs.map((p2) => +p2.opacity.toFixed(3)).join(';')}" ${attrs}/>`; count++; }
    if (o.d.paint?.k === 'solid' && varies(rs.map((p2) => p2.fill))) { d.fill = `<animate attributeName="fill" values="${rs.map((p2) => p2.fill).join(';')}" ${attrs}/>`; count++; }
    if (o.type !== 'text' && varies(rs.map((p2) => p2.stroke)) && rs[0].strokeWidth > 0) { d.stroke = `<animate attributeName="stroke" values="${rs.map((p2) => p2.stroke).join(';')}" ${attrs}/>`; count++; }
    if (Object.keys(d).length) smil.set(o.id, d);
  }
  const unsupported: string[] = [];
  for (const o of shot.objects) for (const [prop, t] of Object.entries(shot.tracks[o.id] || {})) {
    if (!ANIMATED.has(prop) && t.k.length > 1) unsupported.push(`${o.name}.${prop}`);
    if (o.d.paint && o.d.paint.k !== 'solid' && (prop === 'fill' || prop === 'fill2') && t.k.length > 1) unsupported.push(`${o.name}.${prop} (gradiente/padrão)`);
  }
  const cams = evs.map((e) => e.cam), camAnim = (type: string, vals: string[]) => `<animateTransform attributeName="transform" type="${type}" values="${vals.join(';')}" ${attrs}/>`;
  const c0 = cams[0];
  const camG = [
    ['rotate', cams.map((c) => `${+(-c.rotation).toFixed(2)}`), `rotate(${-c0.rotation})`],
    ['scale', cams.map((c) => `${+c.zoom.toFixed(4)}`), `scale(${c0.zoom})`],
    ['translate', cams.map((c) => `${+(-c.x).toFixed(2)} ${+(-c.y).toFixed(2)}`), `translate(${-c0.x} ${-c0.y})`],
  ] as [string, string[], string][];
  const content = contentSVG(evs[0], { W, H, quality: 'full', nest: true, smil, assets: assetURL, ids: true });
  let cam = content;
  for (let i = camG.length - 1; i >= 0; i--) { const [t, vals, st] = camG[i]; cam = `<g transform="${st}">${varies(vals) ? camAnim(t, vals) : ''}${cam}</g>`; if (varies(vals)) count++; }
  for (const c of cams) void c;
  const body = `<title>${esc(p.name)} — ${esc(shot.name)}</title><clipPath id="stage"><rect width="${W}" height="${H}"/></clipPath><rect width="${W}" height="${H}" fill="${shot.bg}"/><g clip-path="url(#stage)"><g transform="translate(${W / 2} ${H / 2})">${cam}</g></g>`;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n` + svgWrap(W, H, body);
  return { svg, report: { unsupported: [...new Set(unsupported)], animatedProps: count, frames: fr.length, bytes: svg.length } };
}
/** Alternativa: SVG estático + dados de animação (matrizes amostradas por quadro) + leitor HTML autónomo */
export function buildSvgPlusData(p: Project, shot: Shot) {
  const W = p.width, H = p.height, N = shot.dur;
  const ev0 = evalShot(shot, 0, p.fps);
  const sampled: Record<string, any> = {}, camS: string[] = [];
  const evs = Array.from({ length: N }, (_, f) => evalShot(shot, f, p.fps));
  for (const o of shot.objects) sampled[o.id] = { m: evs.map((e) => e.byId.get(o.id)!.lm.map((v) => +v.toFixed(4))), o: evs.map((e) => +e.byId.get(o.id)!.p.opacity.toFixed(3)) };
  for (const e of evs) camS.push(camMat(e.cam, W, H));
  const svg = `<?xml version="1.0" encoding="UTF-8"?>\n` + svgWrap(W, H, `<rect width="${W}" height="${H}" fill="${shot.bg}"/><g id="camera" transform="${camS[0]}">${contentSVG(ev0, { W, H, quality: 'full', assets: assetURL, ids: true })}</g>`);
  const json = { format: 'VetorAnima-SvgAnimationData', fps: p.fps, frames: N, width: W, height: H, camera: camS, objects: sampled, tracks: shot.tracks, names: Object.fromEntries(shot.objects.map((o) => [o.id, o.name])) };
  const html = `<!doctype html><meta charset="utf-8"><title>${esc(p.name)}</title><body style="margin:0;background:#222"><div id="s" style="max-width:100vw"></div><script>
Promise.all([fetch('scene.svg').then(r=>r.text()),fetch('animation.json').then(r=>r.json())]).then(([s,d])=>{
document.getElementById('s').innerHTML=s;const svg=document.querySelector('svg');svg.style.width='100%';svg.style.height='auto';
const els={};for(const id in d.objects)els[id]=svg.querySelector('[data-id="'+id+'"]');const cam=svg.getElementById('camera');let t0=performance.now();
(function tick(){const f=Math.floor((performance.now()-t0)/1000*d.fps)%d.frames;cam.setAttribute('transform',d.camera[f]);
for(const id in els){const e=els[id];if(!e)continue;e.setAttribute('transform','matrix('+d.objects[id].m[f].join(' ')+')');e.setAttribute('opacity',d.objects[id].o[f]);}
requestAnimationFrame(tick);})();});
<\/script>`;
  return { svg, json: JSON.stringify(json), html };
}
export async function exportSvgAnimated(p: Project, shot: Shot, method: 'smil' | 'data', step: number) {
  if (method === 'smil') {
    const { svg, report } = buildAnimatedSVG(p, shot, step);
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');
    if (doc.querySelector('parsererror')) throw new Error('O SVG gerado não é XML válido: ' + doc.querySelector('parsererror')!.textContent!.slice(0, 160));
    const details = [`SVG animado (SMIL) — ${report.animatedProps} animações, ${report.frames} amostras, ${(report.bytes / 1024).toFixed(0)} KB`, 'XML validado com DOMParser'];
    if (report.unsupported.length) details.push('Propriedades NÃO animadas neste método (ficam estáticas no quadro 1): ' + report.unsupported.slice(0, 12).join(', '));
    return { blob: new Blob([svg], { type: 'image/svg+xml' }), name: `${safeName(p.name)}_${safeName(shot.name)}.svg`, details };
  }
  const r = buildSvgPlusData(p, shot), zip = new ZipWriter();
  zip.add('scene.svg', r.svg); zip.add('animation.json', r.json); zip.add('player.html', r.html);
  zip.add('LEIA-ME.txt', 'scene.svg = quadro 1 (estático, com data-id por objeto). animation.json = matrizes locais amostradas por quadro. player.html = leitor autónomo (servir por HTTP local: python3 -m http.server).\n');
  return { blob: zip.finish(), name: `${safeName(p.name)}_${safeName(shot.name)}_svg-dados.zip`, details: ['SVG estático + animation.json + player.html'] };
}
export async function exportNative(p: Project) {
  const { bytes, compressed } = await serializeProject(p, assetsOf(p));
  return { blob: new Blob([bytes as BlobPart], { type: 'application/octet-stream' }), name: `${safeName(p.name)}.vanim`, details: [compressed ? 'Formato nativo .vanim (gzip + JSON versionado)' : 'Formato nativo .vanim (JSON sem compressão — CompressionStream indisponível)', `${(bytes.length / 1024).toFixed(0)} KB`] };
}

// ---------- verificação do ficheiro produzido ----------
export async function verifyBlob(kind: string, blob: Blob): Promise<{ ok: boolean; msg: string }> {
  try {
    const head = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    const ascii = (a: number, b: number) => String.fromCharCode(...head.slice(a, b));
    if (kind === 'zip') {
      const tail = new Uint8Array(await blob.slice(Math.max(0, blob.size - 22)).arrayBuffer());
      return head[0] === 0x50 && head[1] === 0x4b && tail[0] === 0x50 && tail[1] === 0x4b && tail[2] === 5 && tail[3] === 6 ? { ok: true, msg: 'ZIP: assinaturas local e fim de diretório presentes.' } : { ok: false, msg: 'ZIP: estrutura inválida.' };
    }
    if (kind === 'webp') {
      if (ascii(0, 4) !== 'RIFF' || ascii(8, 12) !== 'WEBP') return { ok: false, msg: 'WebP: cabeçalho RIFF inválido.' };
      const sz = new DataView(head.buffer).getUint32(4, true);
      if (sz + 8 !== blob.size) return { ok: false, msg: 'WebP: tamanho RIFF inconsistente.' };
      try { await createImageBitmap(blob); return { ok: true, msg: 'WebP: estrutura RIFF consistente e descodificado pelo navegador.' }; } catch { return { ok: false, msg: 'WebP: o navegador não conseguiu descodificar o ficheiro.' }; }
    }
    if (kind === 'svg') { const t = await blob.text(); const d = new DOMParser().parseFromString(t, 'image/svg+xml'); return d.querySelector('parsererror') ? { ok: false, msg: 'SVG: XML inválido.' } : { ok: true, msg: 'SVG: XML bem formado.' }; }
    if (kind === 'webm' || kind === 'mp4') {
      const isOk = kind === 'webm' ? head[0] === 0x1a && head[1] === 0x45 && head[2] === 0xdf && head[3] === 0xa3 : ascii(4, 8) === 'ftyp';
      if (!isOk) return { ok: false, msg: `${kind.toUpperCase()}: assinatura de contentor inválida.` };
      const url = URL.createObjectURL(blob);
      try {
        const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true;
        const dur = await new Promise<number>((res, rej) => { v.onloadedmetadata = () => res(v.duration); v.onerror = () => rej(new Error('erro')); v.src = url; setTimeout(() => rej(new Error('tempo esgotado')), 8000); });
        return { ok: true, msg: `${kind.toUpperCase()}: contentor válido; o navegador leu ${Number.isFinite(dur) ? dur.toFixed(2) + ' s' : 'duração (stream sem índice)'} de vídeo ${v.videoWidth}×${v.videoHeight}.` };
      } catch (e: any) { return { ok: false, msg: `${kind.toUpperCase()}: o navegador não conseguiu abrir o vídeo (${e.message}).` }; } finally { URL.revokeObjectURL(url); }
    }
    if (kind === 'vanim') return { ok: head[0] === 0x1f && head[1] === 0x8b ? true : head[0] === 0x7b, msg: 'Formato nativo: assinatura reconhecida.' };
    return { ok: blob.size > 0, msg: 'Ficheiro não vazio.' };
  } catch (e: any) { return { ok: false, msg: 'Falha na verificação: ' + e.message }; }
}
