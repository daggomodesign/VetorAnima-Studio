export const APP_NAME = 'VetorAnima';
export const APP_FULL = 'VetorAnima Studio';
let ctr = 0;
export function uid(prefix = 'o'): string {
  ctr = (ctr + 1) % 1679616;
  return prefix + Date.now().toString(36).slice(-4) + ctr.toString(36) + Math.floor(Math.random() * 1296).toString(36);
}
export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const rad = (d: number) => (d * Math.PI) / 180;
export const deg = (r: number) => (r * 180) / Math.PI;
export const clone = <T,>(o: T): T => (o === undefined ? o : JSON.parse(JSON.stringify(o)));
export const fmt = (n: number, d = 2) => (Math.round(n * 10 ** d) / 10 ** d).toString();
export function bytesFmt(n: number) {
  if (n < 1024) return n + ' B';
  if (n < 1048576) return (n / 1024).toFixed(1) + ' KB';
  if (n < 1073741824) return (n / 1048576).toFixed(1) + ' MB';
  return (n / 1073741824).toFixed(2) + ' GB';
}
export function esc(s: string) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
export function download(blob: Blob, name: string) {
  const a = document.createElement('a');
  const url = URL.createObjectURL(blob);
  a.href = url; a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(url); a.remove(); }, 4000);
}
export const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
export function timecode(frame: number, fps: number) {
  const s = Math.floor(frame / fps);
  const ff = Math.floor(frame % fps);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}:${String(ff).padStart(2, '0')}`;
}
