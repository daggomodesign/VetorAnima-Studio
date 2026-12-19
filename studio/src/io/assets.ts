// Cache de ativos (áudio/imagem) em memória + persistência em IndexedDB; evita duplicações por id.
import type { Asset, AssetMeta, Project } from '../core/types';
import { getAssets, putAsset } from './db';
import { uid } from '../core/util';

const cache = new Map<string, Asset>();
const persisted = new Set<string>();
export const assetURL = (id: string) => cache.get(id)?.data;
export const getAsset = (id: string) => cache.get(id);
export function registerAsset(a: Asset, alreadyPersisted = false, pid?: string) { cache.set(a.meta.id, a); if (alreadyPersisted && pid) persisted.add(pid + '|' + a.meta.id); }
export function addAssetFromDataURL(name: string, kind: 'audio' | 'image', mime: string, data: string, license = 'Fornecido pelo utilizador'): Asset {
  const meta: AssetMeta = { id: uid('a'), name, kind, mime, size: Math.round((data.length * 3) / 4), license };
  const a = { meta, data }; cache.set(meta.id, a); return a;
}
export async function loadProjectAssets(p: Project) {
  for (const a of await getAssets(p.id)) registerAsset(a, true, p.id);
}
export async function persistAssets(p: Project) {
  let bytes = 0;
  for (const id of Object.keys(p.assets)) {
    const a = cache.get(id);
    if (!a) continue;
    bytes += a.meta.size;
    if (!persisted.has(p.id + '|' + id)) { await putAsset(p.id, a); persisted.add(p.id + '|' + id); }
  }
  return bytes;
}
export function assetsOf(p: Project): Record<string, Asset> {
  const o: Record<string, Asset> = {};
  for (const id of Object.keys(p.assets)) { const a = cache.get(id); if (a) o[id] = a; }
  return o;
}
export function usedAssetIds(p: Project): Set<string> {
  const s = new Set<string>();
  if (p.audio) s.add(p.audio.asset);
  for (const sc of p.scenes) for (const sh of sc.shots) for (const o of sh.objects) { if (o.d.asset) s.add(o.d.asset); if (o.d.paint?.asset) s.add(o.d.paint.asset); }
  return s;
}
export function dataURLToBytes(url: string): Uint8Array {
  const b64 = url.slice(url.indexOf(',') + 1), bin = atob(b64), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
export function bytesToDataURL(bytes: Uint8Array, mime: string): string {
  const native=bytes as Uint8Array & {toBase64?:()=>string};
  if(native.toBase64)return `data:${mime};base64,${native.toBase64()}`;
  let s = ''; const CH = 0x8000;
  for (let i = 0; i < bytes.length; i += CH) s += String.fromCharCode(...bytes.subarray(i, i + CH));
  return `data:${mime};base64,${btoa(s)}`;
}
export function fileToDataURL(f: Blob): Promise<string> {
  return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = () => rej(r.error); r.readAsDataURL(f); });
}
