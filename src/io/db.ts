// Persistência: IndexedDB (projetos, ativos, versões, recuperação, biblioteca do utilizador) com alternativa em memória.
import type { Asset, LibItem, Project } from '../core/types';
import { totalFrames } from '../engine/scene';

export interface ProjMeta { id: string; name: string; category: string; folder: string; created: number; modified: number; size: number; thumbVersion?:number; thumb?: string; w: number; h: number; fps: number; dur: number; template?: string }

const STORES = ['projects', 'meta', 'assets', 'versions', 'recovery', 'library'] as const;
type Store = (typeof STORES)[number];

interface KV {
  get(s: Store, k: string): Promise<any>;
  put(s: Store, k: string, v: any): Promise<void>;
  del(s: Store, k: string): Promise<void>;
  all(s: Store, prefix?: string): Promise<[string, any][]>;
  kind: 'indexeddb' | 'memory';
}
const mem = new Map<string, Map<string, any>>();
const memKV: KV = {
  kind: 'memory',
  async get(s, k) { return mem.get(s)?.get(k); },
  async put(s, k, v) { if (!mem.has(s)) mem.set(s, new Map()); mem.get(s)!.set(k, structuredClone(v)); },
  async del(s, k) { mem.get(s)?.delete(k); },
  async all(s, prefix = '') { return [...(mem.get(s)?.entries() ?? [])].filter(([k]) => k.startsWith(prefix)).map(([k, v]) => [k, structuredClone(v)] as [string, any]); },
};
let kvp: Promise<KV> | null = null;
export function getKV(): Promise<KV> {
  if (kvp) return kvp;
  kvp = new Promise<KV>((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(memKV);
      const req = indexedDB.open('vetoranima', 1);
      req.onupgradeneeded = () => { for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s); };
      req.onerror = () => resolve(memKV);
      req.onblocked = () => resolve(memKV);
      req.onsuccess = () => {
        const db = req.result;
        const run = <T,>(s: Store, mode: IDBTransactionMode, f: (st: IDBObjectStore) => IDBRequest<T>) =>
          new Promise<T>((res, rej) => { const tx = db.transaction(s, mode); const r = f(tx.objectStore(s)); tx.oncomplete = () => res(r.result); tx.onerror = () => rej(tx.error); tx.onabort = () => rej(tx.error); });
        resolve({
          kind: 'indexeddb',
          get: (s, k) => run(s, 'readonly', (st) => st.get(k)),
          put: (s, k, v) => run(s, 'readwrite', (st) => st.put(v, k)).then(() => undefined),
          del: (s, k) => run(s, 'readwrite', (st) => st.delete(k)).then(() => undefined),
          all: async (s, prefix = '') => {
            const range = prefix ? IDBKeyRange.bound(prefix, prefix + '\uffff') : undefined;
            const keys = await run(s, 'readonly', (st) => st.getAllKeys(range));
            const vals = await run(s, 'readonly', (st) => st.getAll(range));
            return keys.map((k, i) => [String(k), vals[i]] as [string, any]);
          },
        });
      };
    } catch { resolve(memKV); }
  });
  return kvp;
}
export async function storageKind() { return (await getKV()).kind; }

const sizeOf = (o: any) => { try { return JSON.stringify(o).length; } catch { return 0; } };

export async function saveProject(p: Project, thumb?: string, assetBytes = 0): Promise<ProjMeta> {
  const kv = await getKV();
  const old: ProjMeta | undefined = await kv.get('meta', p.id);
  p.modified = Date.now();
  const meta: ProjMeta = {
    id: p.id, name: p.name, category: p.category, folder: old?.folder ?? '', created: p.created, modified: p.modified,
    size: sizeOf(p) + assetBytes, thumb: thumb ?? old?.thumb, thumbVersion:thumb?2:old?.thumbVersion, w: p.width, h: p.height, fps: p.fps, dur: totalFrames(p), template: p.meta.template,
  };
  await kv.put('projects', p.id, p);
  await kv.put('meta', p.id, meta);
  return meta;
}
export async function updateMeta(id: string, patch: Partial<ProjMeta>) {
  const kv = await getKV(); const m = await kv.get('meta', id);
  if (m) await kv.put('meta', id, { ...m, ...patch });
}
export async function listProjects(): Promise<ProjMeta[]> {
  const kv = await getKV();
  return (await kv.all('meta')).map(([, v]) => v as ProjMeta).sort((a, b) => b.modified - a.modified);
}
export async function loadProject(id: string): Promise<Project | null> { return ((await (await getKV()).get('projects', id)) as Project) ?? null; }
export async function deleteProject(id: string) {
  const kv = await getKV();
  await kv.del('projects', id); await kv.del('meta', id); await kv.del('recovery', id);
  for (const s of ['assets', 'versions'] as Store[]) for (const [k] of await kv.all(s, id + '|')) await kv.del(s, k);
}
// recuperação (autosave frequente)
export async function saveRecovery(p: Project) { await (await getKV()).put('recovery', p.id, { ts: Date.now(), project: p }); }
export async function listRecovery(): Promise<{ id: string; ts: number; project: Project }[]> {
  return (await (await getKV()).all('recovery')).map(([id, v]) => ({ id, ts: v.ts, project: v.project }));
}
export async function clearRecovery(id: string) { await (await getKV()).del('recovery', id); }
// versões / pontos de restauro
export interface VersionRec { key: string; ts: number; label: string; auto: boolean; size: number; project: Project }
export async function addVersion(p: Project, label: string, auto: boolean, keepAuto = 12) {
  const kv = await getKV(); const ts = Date.now();
  await kv.put('versions', `${p.id}|${String(ts).padStart(15, '0')}${Math.random().toString(36).slice(2, 6)}`, { ts, label, auto, size: sizeOf(p), project: p });
  const all = (await kv.all('versions', p.id + '|')).filter(([, v]) => v.auto).sort((a, b) => a[1].ts - b[1].ts);
  for (const [k] of all.slice(0, Math.max(0, all.length - keepAuto))) await kv.del('versions', k);
}
export async function listVersions(pid: string): Promise<VersionRec[]> {
  return (await (await getKV()).all('versions', pid + '|')).map(([key, v]) => ({ key, ...v } as VersionRec)).sort((a, b) => b.ts - a.ts);
}
export async function deleteVersion(key: string) { await (await getKV()).del('versions', key); }
// ativos
export async function putAsset(pid: string, a: Asset) { await (await getKV()).put('assets', `${pid}|${a.meta.id}`, a); }
export async function getAssets(pid: string): Promise<Asset[]> { return (await (await getKV()).all('assets', pid + '|')).map(([, v]) => v as Asset); }
export async function copyAssets(from: string, to: string) { for (const a of await getAssets(from)) await putAsset(to, a); }
// biblioteca do utilizador
export async function putLib(it: LibItem) { await (await getKV()).put('library', it.id, it); }
export async function listLib(): Promise<LibItem[]> { return (await (await getKV()).all('library')).map(([, v]) => v as LibItem); }
export async function delLib(id: string) { await (await getKV()).del('library', id); }

export async function storageReport() {
  const kv = await getKV();
  const r: Record<string, { n: number; bytes: number }> = {};
  for (const s of STORES) {
    const all = await kv.all(s);
    r[s] = { n: all.length, bytes: all.reduce((a, [, v]) => a + (s === 'assets' ? (v.meta?.size ?? 0) * 1.37 : sizeOf(v)), 0) };
  }
  return r;
}
