import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../core/store';
import { BUILTIN_LIBRARY, CATEGORIES, thumbSVG } from '../content/library';
import { delLib, listLib, putLib } from '../io/db';
import { Btn, Empty } from './widgets';
import { t } from '../i18n';
import { instantiate, objOf, setProp, shotOf, topLevel } from '../core/ops';
import { applyMotion } from '../rig/characters';
import { applyPose } from '../rig/characters';
import { applyBodyPose, charRootOf } from './Panels';
import { descendants, evalShot } from '../engine/scene';
import { worldAABB } from '../engine/bounds';
import type { LibItem, Obj } from '../core/types';
import { clone, uid } from '../core/util';
import { importSVG } from '../io/svgimport';
import { addAssetFromDataURL, fileToDataURL } from '../io/assets';
import { Ic } from './Icons';

export default function LibraryPanel() {
  const S = useApp(); const [cat, setCat] = useState('all'); const [q, setQ] = useState(''); const [user, setUser] = useState<LibItem[]>([]); const [sel, setSel] = useState<LibItem | null>(null);
  const reload = () => listLib().then(setUser).catch(() => setUser([]));
  useEffect(() => { reload(); }, []);
  const items = useMemo(() => {
    const kinds = CATEGORIES.find((c) => c.id === cat)!.kinds, uq = q.toLowerCase();
    return [...BUILTIN_LIBRARY, ...user.filter((u) => u.kind !== 'motion')].filter((it) => (!kinds.length || kinds.includes(it.kind)) && (!uq || (it.name + ' ' + (it.tags ?? []).join(' ')).toLowerCase().includes(uq)));
  }, [cat, q, user]);
  const has = !!S.project;
  const insert = (it: LibItem) => {
    if (!S.project) return S.toast(t('Abra um projeto para inserir itens.'), 'err');
    const shot = shotOf(S.project, S.shotId), root = charRootOf(shot, S.sel[0]);
    if (it.kind === 'pose') { if (!root) return S.toast(t('Selecione um personagem.'), 'err'); S.mutate('Aplicar pose', (p) => applyBodyPose(shotOf(p, S.shotId), objOf(shotOf(p, S.shotId), root.id)!, it.data, S.frame)); return S.toast(t('Pose aplicada no quadro {f}.', { f: S.frame + 1 }), 'ok'); }
    if (it.kind === 'expression') { const face = root ? [root, ...descendants(shot, root.id)].find((x) => x.type === 'face') : S.sel.map((i) => objOf(shot, i)).find((x) => x?.type === 'face'); if (!face) return S.toast(t('Selecione um personagem ou rosto.'), 'err'); S.mutate('Aplicar expressão', (p) => applyPose(shotOf(p, S.shotId), face.id, it.data, S.frame)); return S.toast(t('Expressão aplicada.'), 'ok'); }
    if (it.kind === 'motion') { if (!root) return S.toast(t('Selecione um personagem.'), 'err'); S.mutate('Aplicar movimento', (p) => applyMotion(shotOf(p, S.shotId), root.id, it.data, S.frame, 'loop')); return S.toast(t('Movimento aplicado em ciclo.'), 'ok'); }
    if (it.kind === 'effect-preset') { if (!S.sel.length) return S.toast(t('Selecione objetos.'), 'err'); S.mutate('Aplicar efeito', (p) => { const sh = shotOf(p, S.shotId); for (const id of S.sel) for (const [k, v] of Object.entries(it.data.p)) setProp(sh, id, k, v, S.frame, S.settings.autoKey); }); return S.toast(t('Efeito aplicado.'), 'ok'); }
    const at: [number, number] = [S.view.x, S.view.y + (it.objects.some(o=>o.d.character) ? 140 : 0)]; let ids: string[] = [];
    S.mutate('Inserir ' + it.name, (p) => { ids = instantiate(shotOf(p, S.shotId), it, at, S.focus && objOf(shotOf(p, S.shotId), S.focus) ? S.focus : null); });
    S.set({ sel: ids }); S.toast(t('«{n}» inserido — todos os elementos são editáveis.', { n: it.name }), 'ok');
  };
  const saveSel = async () => {
    if (!S.project || !S.sel.length) return S.toast(t('Selecione objetos para guardar.'), 'err');
    const shot = shotOf(S.project, S.shotId), ev = evalShot(shot, S.frame, S.project.fps), roots = topLevel(shot, S.sel);
    const name = prompt(t('Nome do item'), objOf(shot, roots[0])?.name ?? 'Item'); if (!name) return;
    const all: Obj[] = roots.flatMap((id) => [objOf(shot, id)!, ...descendants(shot, id)]);
    const objs = clone(all); let g: Obj | null = null;
    if (roots.length > 1) { g = { id: uid(), name, type: 'group', parent: null, visible: true, locked: false, blend: 'normal', p: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, px: 0, py: 0, opacity: 1, blur: 0, shadow: 0, shadowX: 6, shadowY: 6, shadowBlur: 6, glow: 0, distort: 0 }, d: {} }; for (const o of objs) if (roots.includes(o.id)) o.parent = g.id; }
    else { objs[0].parent = null; }
    let b: any = null; for (const id of roots) { const r = ev.byId.get(id), bb = r && worldAABB(r); if (bb) b = b ? { x0: Math.min(b.x0, bb.x0), y0: Math.min(b.y0, bb.y0), x1: Math.max(b.x1, bb.x1), y1: Math.max(b.y1, bb.y1) } : bb; }
    const r0 = ev.byId.get(roots[0])!; const ox = roots.length === 1 ? r0.p.x : 0, oy = roots.length === 1 ? r0.p.y : 0; if (roots.length === 1) { objs[0].p.x = 0; objs[0].p.y = 0; }
    const it: LibItem = { id: uid('u'), kind: objs.some((o) => o.d.character) ? 'character' : 'object', name, objects: g ? [g, ...objs] : objs, tracks: clone(Object.fromEntries(all.filter((o) => shot.tracks[o.id]).map((o) => [o.id, shot.tracks[o.id]]))), ik: clone(shot.ik.filter((c) => all.some((o) => o.id === c.upper))), ext: b ? [b.x0 - ox, b.y0 - oy, b.x1 - ox, b.y1 - oy] : [-50, -50, 50, 50], license: 'Criado pelo utilizador', tags: ['meu'] };
    await putLib(it); await reload(); S.toast(t('Guardado na biblioteca (disponível em todos os projetos).'), 'ok');
  };
  const importFile = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.svg,image/*'; i.onchange = async () => {
      const f = i.files?.[0]; if (!f || !S.project) return;
      try {
        if (f.name.toLowerCase().endsWith('.svg') || f.type === 'image/svg+xml') { S.openDialog('import-svg', { text: await f.text(), name: f.name }); return; }
        const data = await fileToDataURL(f), a = addAssetFromDataURL(f.name, 'image', f.type, data); const im = await new Promise<HTMLImageElement>((res, rej) => { const x = new Image(); x.onload = () => res(x); x.onerror = () => rej(new Error('imagem inválida')); x.src = data; });
        const s = Math.min(1, 500 / Math.max(im.width, im.height)); const o: Obj = { id: uid(), name: f.name, type: 'image', parent: null, visible: true, locked: false, blend: 'normal', p: { x: S.view.x, y: S.view.y, rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, px: 0, py: 0, opacity: 1, w: im.width * s, h: im.height * s, blur: 0, shadow: 0, shadowX: 6, shadowY: 6, shadowBlur: 6, glow: 0, distort: 0 }, d: { asset: a.meta.id } };
        S.mutate('Importar imagem', (p) => { p.assets[a.meta.id] = a.meta; shotOf(p, S.shotId).objects.push(o); }); S.set({ sel: [o.id] }); S.toast(t('Imagem importada (referência/cenário).'), 'ok');
      } catch (e: any) { S.toast(t('Falha ao importar: ') + e.message, 'err'); }
    }; i.click();
  };
  void importSVG;
  return (
    <div className="flex flex-col libraryPane" style={{ flex: 1, minHeight: 0 }}>
      <div className="row" style={{ padding: 6 }}><Ic n="search" s={16} /><input className="inp" placeholder={t('Pesquisar na biblioteca…')} value={q} onChange={(e) => {setQ(e.target.value);setSel(null)}} aria-label={t('Pesquisar')} /></div>
      <div className="row" style={{ padding: '0 6px 6px', overflowX: 'auto', flexWrap: 'nowrap' }}>{CATEGORIES.map((c) => <button key={c.id} className={`chip ${cat === c.id ? 'on' : ''}`} onClick={() => {setCat(c.id);setSel(null)}}>{t(c.pt)}</button>)}</div>
      <div className="libraryGrid" style={{ overflowY: 'auto', flex: 1, padding: 6, display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(88px,1fr))', gap: 6, alignContent: 'start' }}>
        {items.map((it) => (
          <button key={it.id} onClick={() => setSel(sel===it?null:it)} onDoubleClick={() => insert(it)} style={{ border: `1px solid ${sel?.id === it.id ? 'var(--accent)' : 'var(--line)'}`, background: 'var(--panel3)', borderRadius: 4, padding: 4, textAlign: 'center', outline: sel?.id === it.id ? '2px solid var(--accent)' : undefined }}>
            <div className="checker" style={{ width: '100%', aspectRatio: '1', display: 'grid', placeItems: 'center', borderRadius: 3, overflow: 'hidden', color: 'var(--mute)' }} dangerouslySetInnerHTML={{ __html: thumbSVG(it, 80) }} />
            <div style={{ fontSize: 11, lineHeight: 1.2, marginTop: 3, height: 26, overflow: 'hidden' }}>{it.name}</div>
          </button>
        ))}
        {!items.length && <Empty>{t('Nenhum item encontrado.')}</Empty>}
      </div>
      <div style={{ borderTop: '1px solid var(--line)', padding: 6, display: 'grid', gap: 5 }}>
        {sel ? <div className="row"><div style={{ flex: 1, minWidth: 0 }}><b>{sel.name}</b><div className="lbl">{t('Licença')}: {sel.license}</div></div>
          <Btn sm onClick={()=>setSel(null)}>{t('Fechar')}</Btn>
          <Btn pri sm onClick={() => insert(sel)} disabled={!has}>{['pose', 'expression', 'motion', 'effect-preset'].includes(sel.kind) ? t('Aplicar') : t('Inserir')}</Btn>
          {sel.id.startsWith('u') && sel.id.length > 6 && !BUILTIN_LIBRARY.some((b) => b.id === sel.id) && <Btn sm dan onClick={async () => { await delLib(sel.id); setSel(null); reload(); }}>{t('Apagar')}</Btn>}</div> : !has && <small>{t('Toque para ver detalhes.')}</small>}
        {has && <div className="row libActions"><Btn sm icon="import" title={t('Importar SVG/imagem…')} onClick={importFile}>{t('Importar')}</Btn><Btn sm icon="save" onClick={saveSel}>{t('Guardar seleção')}</Btn></div>}
      </div>
    </div>
  );
}
