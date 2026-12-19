// Sistema de áudio: descodificação, reprodução sincronizada, WAV, picos de onda, lip sync automática.
import type { Key } from '../core/types';
import { dataURLToBytes } from './assets';

let ctx: AudioContext | null = null;
export function getCtx(): AudioContext | null {
  try {
    if (!ctx) { const C = (window as any).AudioContext || (window as any).webkitAudioContext; if (!C) return null; ctx = new C(); }
    return ctx;
  } catch { return null; }
}
const bufCache = new Map<string, AudioBuffer>();
export async function decodeAsset(id: string, dataURL: string): Promise<AudioBuffer> {
  const hit = bufCache.get(id); if (hit) return hit;
  const c = getCtx(); if (!c) throw new Error('Web Audio API indisponível neste navegador.');
  const bytes = dataURLToBytes(dataURL);
  const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
  const buf = await c.decodeAudioData(ab);
  // Keep a long decoded film from accumulating once per template copy.
  if(bufCache.size>=2)bufCache.delete(bufCache.keys().next().value!);
  bufCache.set(id, buf); return buf;
}
export class Player {
  private src: AudioBufferSourceNode | null = null;
  private gain: GainNode | null = null;
  /** posSec = posição da linha temporal (s) em que o áudio começa; fromSec = posição atual de reprodução */
  start(buf: AudioBuffer, audioStartSec: number, fromSec: number, volume: number, dest?: AudioNode, rate=1) {
    this.stop();
    const c = getCtx(); if (!c) return;
    if (c.state === 'suspended') c.resume().catch(() => {});
    const s = c.createBufferSource(); s.buffer = buf; s.playbackRate.value=rate;
    const g = c.createGain(); g.gain.value = volume;
    s.connect(g); g.connect(dest ?? c.destination);
    const rel = fromSec - audioStartSec;
    if (rel >= buf.duration) return;
    if (rel >= 0) s.start(0, rel); else s.start(c.currentTime + -rel/rate, 0);
    this.src = s; this.gain = g;
  }
  setVolume(v: number) { if (this.gain) this.gain.gain.value = v; }
  stop() { try { this.src?.stop(); } catch { /* já parado */ } this.src?.disconnect(); this.gain?.disconnect(); this.src = null; this.gain = null; }
}
export function peaks(buf: AudioBuffer, n: number): number[] {
  const d = buf.getChannelData(0), step = Math.max(1, Math.floor(d.length / n)), out: number[] = [];
  for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step; j < Math.min(d.length, (i + 1) * step); j += Math.max(1, step >> 5)) m = Math.max(m, Math.abs(d[j])); out.push(m); }
  return out;
}
export function encodeWav(chs: Float32Array[], sr: number): Uint8Array {
  const nch = chs.length, n = chs[0]?.length ?? 0, out = new DataView(new ArrayBuffer(44 + n * nch * 2));
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) out.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); out.setUint32(4, 36 + n * nch * 2, true); w(8, 'WAVE'); w(12, 'fmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true);
  out.setUint16(22, nch, true); out.setUint32(24, sr, true); out.setUint32(28, sr * nch * 2, true); out.setUint16(32, nch * 2, true); out.setUint16(34, 16, true);
  w(36, 'data'); out.setUint32(40, n * nch * 2, true);
  let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < nch; c++) { const v = Math.max(-1, Math.min(1, chs[c][i])); out.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
  return new Uint8Array(out.buffer);
}
/** mistura o intervalo [startSec, startSec+durSec) da linha temporal para PCM (áudio colocado em audioStartSec) */
export function mixRange(buf: { sampleRate: number; numberOfChannels: number; getChannelData(c: number): Float32Array }, audioStartSec: number, volume: number, startSec: number, durSec: number): { chs: Float32Array[]; sr: number } {
  const sr = buf.sampleRate, n = Math.max(0, Math.ceil(durSec * sr)), nch = Math.min(2, buf.numberOfChannels);
  const chs: Float32Array[] = [];
  for (let c = 0; c < nch; c++) {
    const src = buf.getChannelData(c), o = new Float32Array(n), off = Math.round((startSec - audioStartSec) * sr);
    for (let i = 0; i < n; i++) { const j = off + i; if (j >= 0 && j < src.length) o[i] = src[j] * volume; }
    chs.push(o);
  }
  return { chs, sr };
}
export function wavInfo(bytes: Uint8Array) {
  const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const tag = (o: number) => String.fromCharCode(dv.getUint8(o), dv.getUint8(o + 1), dv.getUint8(o + 2), dv.getUint8(o + 3));
  if (bytes.length < 44 || tag(0) !== 'RIFF' || tag(8) !== 'WAVE' || tag(12) !== 'fmt ') return null;
  const ch = dv.getUint16(22, true), sr = dv.getUint32(24, true), bits = dv.getUint16(34, true), data = dv.getUint32(40, true);
  if (dv.getUint32(4, true) + 8 !== bytes.length || tag(36) !== 'data') return null;
  return { channels: ch, sampleRate: sr, bits, seconds: data / (sr * ch * (bits / 8)) };
}

/** Lip sync automática por envolvente de energia (RMS) + cruzamentos por zero (proxy de brilho espetral). */
export function lipSync(buf: { sampleRate: number; getChannelData(c: number): Float32Array }, fps: number, audioStartFrame: number, frames: number): Key[] {
  const d = buf.getChannelData(0), spf = buf.sampleRate / fps, N = Math.min(frames, Math.floor(d.length / spf));
  const rms: number[] = [], zcr: number[] = [];
  for (let k = 0; k < N; k++) {
    let s = 0, z = 0, prev = 0; const a = Math.floor(k * spf), b = Math.min(d.length, Math.floor((k + 1) * spf));
    for (let i = a; i < b; i++) { s += d[i] * d[i]; if (i > a && (d[i] >= 0) !== (prev >= 0)) z++; prev = d[i]; }
    rms.push(Math.sqrt(s / Math.max(1, b - a))); zcr.push(z / Math.max(1, b - a));
  }
  const sorted = [...rms].sort((x, y) => x - y), p95 = sorted[Math.floor(sorted.length * 0.95)] || 1e-6;
  const voiced = zcr.filter((_, i) => rms[i] / p95 > 0.12).sort((x, y) => x - y), medZ = voiced[Math.floor(voiced.length / 2)] || 0.1;
  const vis: number[] = [];
  for (let k = 0; k < N; k++) {
    const lv = rms[k] / p95, z = zcr[k] / medZ;
    if (lv < 0.12) vis.push(-1);
    else if (lv > 0.65) vis.push(z < 1 ? 1 : 2);
    else if (lv > 0.35) vis.push(z > 1.3 ? 3 : z < 0.8 ? 4 : 2);
    else vis.push(z > 1.2 ? 3 : 5);
  }
  for (let k = 1; k < N - 1; k++) if (vis[k - 1] === vis[k + 1] && vis[k] !== vis[k - 1]) vis[k] = vis[k - 1];
  // silêncios: curtos → boca fechada (M), longos → repouso
  for (let k = 0; k < N;) {
    if (vis[k] !== -1) { k++; continue; }
    let e = k; while (e < N && vis[e] === -1) e++;
    for (let j = k; j < e; j++) vis[j] = e - k < 4 ? 6 : j - k < 2 ? 6 : 0;
    k = e;
  }
  const keys: Key[] = []; let last = -2;
  for (let k = 0; k < N; k++) if (vis[k] !== last) { keys.push({ f: audioStartFrame + k, v: vis[k], i: 'hold' }); last = vis[k]; }
  return keys;
}
