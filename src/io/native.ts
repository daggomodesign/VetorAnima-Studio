// Formato nativo .vanim — JSON versionado, comprimido com gzip (CompressionStream) quando disponível.
// Estrutura: { format, version, app, project, assets:{id:{meta,data}}, library?:LibItem[] }
import { FORMAT, FORMAT_VERSION, type Asset, type LibItem, type Project } from '../core/types';
import { defaultP, defaultD } from '../engine/scene';

export interface NativeDoc { format: string; version: number; app: string; exported: number; project: Project; assets: Record<string, Asset>; library?: LibItem[] }

async function pipe(data: Uint8Array, stream: any): Promise<Uint8Array> {
  const w = stream.writable.getWriter(); w.write(data); w.close();
  return new Uint8Array(await new Response(stream.readable).arrayBuffer());
}
export const canCompress = () => typeof CompressionStream !== 'undefined' && typeof DecompressionStream !== 'undefined';

export async function serializeProject(project: Project, assets: Record<string, Asset>, library?: LibItem[]): Promise<{ bytes: Uint8Array; compressed: boolean }> {
  // O offset pós-expressão não existe em versões antigas. Só os projetos que
  // o utilizam exigem o formato 2, para impedir abertura silenciosa incorreta.
  let needsV2 = false;
  JSON.stringify({ project, library }, (key, value) => {
    if (key === 'exprOffset' && typeof value === 'number' && value !== 0) needsV2 = true;
    return value;
  });
  const doc: NativeDoc = { format: FORMAT, version: needsV2 ? FORMAT_VERSION : 1, app: 'VetorAnima', exported: Date.now(), project, assets, library };
  const raw = new TextEncoder().encode(JSON.stringify(doc));
  if (canCompress()) return { bytes: await pipe(raw, new CompressionStream('gzip')), compressed: true };
  return { bytes: raw, compressed: false };
}
export async function parseProject(buf: ArrayBuffer | Uint8Array): Promise<{ doc: NativeDoc; issues: string[]; compressed: boolean }> {
  let bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  const gz = bytes[0] === 0x1f && bytes[1] === 0x8b;
  if (gz) {
    if (!canCompress()) throw new Error('Este navegador não suporta DecompressionStream; não é possível abrir ficheiros comprimidos.');
    bytes = await pipe(bytes, new DecompressionStream('gzip'));
  }
  let doc: NativeDoc;
  try { doc = JSON.parse(new TextDecoder().decode(bytes)); } catch (e: any) { throw new Error('Ficheiro corrompido ou formato desconhecido: ' + e.message); }
  if (doc.format !== FORMAT) throw new Error('Não é um projeto VetorAnima (formato "' + doc.format + '").');
  if (doc.version > FORMAT_VERSION) throw new Error(`Projeto criado por uma versão mais recente do formato (v${doc.version}). Atualize a aplicação.`);
  const issues = validateProject(doc.project);
  return { doc, issues, compressed: gz };
}
/** Valida e repara; devolve a lista de problemas encontrados (nada é descartado em silêncio). */
export function validateProject(p: Project): string[] {
  const issues: string[] = [];
  p.format = FORMAT; p.version = FORMAT_VERSION;
  p.scenes ??= []; p.assets ??= {}; p.palette ??= []; p.meta ??= { author: '', license: '', notes: '' };
  p.fps = p.fps || 24; p.width = p.width || 1280; p.height = p.height || 720;
  for (const sc of p.scenes) for (const sh of sc.shots) {
    sh.objects ??= []; sh.tracks ??= {}; sh.ik ??= []; sh.markers ??= []; sh.guides ??= [];
    sh.trIn ??= { type: 'cut', dur: 12 };
    sh.cam ??= { x: p.width / 2, y: p.height / 2, zoom: 1, rotation: 0 };
    const ids = new Set(sh.objects.map((o) => o.id));
    for (const o of sh.objects) {
      o.p = { ...defaultP(o.type), ...o.p }; o.d = { ...defaultD(o.type), ...o.d };
      if (o.parent && !ids.has(o.parent)) { issues.push(`«${o.name}» (${sh.name}): pai inexistente — movido para a raiz.`); o.parent = null; }
    }
    for (const id of Object.keys(sh.tracks)) if (id !== 'camera' && !ids.has(id)) { issues.push(`${sh.name}: trilha órfã removida (${id}).`); delete sh.tracks[id]; }
    sh.ik = sh.ik.filter((c) => ids.has(c.upper) && ids.has(c.lower) && ids.has(c.target) || (issues.push(`${sh.name}: restrição IK inválida removida.`), false));
  }
  return issues;
}
