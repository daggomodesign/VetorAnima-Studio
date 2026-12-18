// Trilha sonora sintetizada proceduralmente (original, CC0): 120 s, ~140 BPM, estilo chiptune/synthwave.
import { encodeWav } from '../io/audio';

export function synthSoundtrack(seconds = 120, sr = 16000): Uint8Array {
  const N = Math.floor(seconds * sr), out = new Float32Array(N);
  const bpm = 140, beat = 60 / bpm;
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296) * 2 - 1;
  const add = (t0: number, dur: number, fn: (t: number) => number, gain: number) => {
    const a = Math.floor(t0 * sr), n = Math.floor(dur * sr);
    for (let i = 0; i < n && a + i < N; i++) out[a + i] += fn(i / sr) * gain;
  };
  const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);
  const prog = [57, 53, 55, 52]; // Am F G E (fundamentais)
  const scale = [0, 3, 5, 7, 10];
  const sec = (t: number) => (t < 20 ? 0 : t < 100 ? 1 : 2);
  for (let b = 0; b * beat < seconds; b++) {
    const t = b * beat, s = sec(t), bar = Math.floor(b / 4) % 4, root = prog[bar];
    if (s === 1 || t > 90 && t < 100) {
      add(t, 0.2, (x) => Math.sin(2 * Math.PI * (45 + 90 * Math.exp(-x * 30)) * x) * Math.exp(-x * 12), 0.9); // bombo
      if (b % 2 === 1) add(t, 0.14, (x) => rnd() * Math.exp(-x * 24) * 0.7 + Math.sin(2 * Math.PI * 190 * x) * Math.exp(-x * 30) * 0.3, 0.55); // caixa
    }
    for (let h = 0; h < 2; h++) if (s === 1) { let p = 0; add(t + h * beat / 2, 0.05, (x) => { const v = rnd(); const o = v - p; p = v; return o * Math.exp(-x * 80); }, 0.22); }
    // baixo em colcheias
    if (s >= 1) for (let h = 0; h < 2; h++) {
      const f = hz(root - 24 + (h && b % 4 === 3 ? 12 : 0));
      add(t + (h * beat) / 2, beat / 2, (x) => (((x * f) % 1) * 2 - 1) * Math.exp(-x * 7) * 0.6 + Math.sin(2 * Math.PI * f * x) * 0.4, 0.35);
    }
    // arpejo / melodia em semicolcheias
    if (s === 1 && t >= 36 || s === 2 && t < 108) for (let q = 0; q < 4; q++) {
      const idx = (b * 4 + q * 3 + bar) % 10, note = root + 12 + scale[idx % 5] + (idx >= 5 ? 12 : 0), f = hz(note);
      add(t + (q * beat) / 4, beat / 4, (x) => (Math.sin(2 * Math.PI * f * x) > 0 ? 1 : -1) * Math.exp(-x * 14), 0.1);
    }
    // pad
    if (s !== 1 && b % 4 === 0) for (const iv of [0, 3, 7]) { const f = hz(root + iv); add(t, beat * 4, (x) => Math.sin(2 * Math.PI * f * x) * Math.sin((Math.PI * x) / (beat * 4)) * 0.8, 0.12); }
    if (s === 0 && b % 2 === 0) add(t, 0.1, (x) => Math.sin(2 * Math.PI * 880 * x) * Math.exp(-x * 40), 0.06);
  }
  let peak = 0; for (let i = 0; i < N; i++) peak = Math.max(peak, Math.abs(out[i]));
  const g = peak ? 0.8 / peak : 1, fade = sr * 3;
  for (let i = 0; i < N; i++) { let v = out[i] * g; if (i > N - fade) v *= (N - i) / fade; if (i < 800) v *= i / 800; out[i] = v; }
  return encodeWav([out], sr);
}
