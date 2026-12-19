import { useRef } from 'react';
import { useApp } from '../core/store';
import { Btn, ColorField, Field, Hint, Num, Section, Seg } from './widgets';
import { IBtn } from './widgets';
import { t } from '../i18n';
import { alignObjs, booleanObjs, flipObjs, groupObjs, mirrorCopy, objOf, setPath, setProp, shotOf, toggleKey, toPath, ungroup, pathOf, topLevel, type Box } from '../core/ops';
import { previewShot } from '../engine/scene';
import { worldAABB } from '../engine/bounds';
import { BLENDS, FONTS } from '../engine/render';
import { joinPaths, reversePath, setNodeType, simplifyPath, splitPathAt, splitSeg, removeNode, transformPath, inv, mul, ap } from '../engine/geom';
import { fileToDataURL, addAssetFromDataURL } from '../io/assets';
import type { Obj } from '../core/types';
import { clone } from '../core/util';

/** edição de propriedades com agrupamento de gestos (um único passo de histórico por arrasto) */
function useEdit() {
  const S = useApp(); const g = useRef(false);
  const apply = (fn: (sh: any) => void) => { if (!g.current) { S.begin(); g.current = true; } S.live((p) => fn(shotOf(p, S.shotId))); };
  const commit = (label = 'Propriedade') => { if (g.current) { g.current = false; S.end(label); } };
  return { apply, commit };
}

export function ContextBar() {
  const S = useApp(); const shot = shotOf(S.project!, S.shotId); const ev = previewShot(shot, S.frame, S.project!.fps); const E = useEdit();
  const r = S.sel.length ? ev.byId.get(S.sel[0]) : null; const key = (p: string) => !!shot.tracks[S.sel[0]]?.[p]?.k.some((k) => k.f === S.frame);
  const drawTool = ['rect', 'ellipse', 'polygon', 'star', 'line', 'pen', 'brush', 'ink', 'text'].includes(S.tool);
  const to = S.toolOpts;
  const setAll = (prop: string, v: any) => E.apply((sh) => { for (const id of S.sel) setProp(sh, id, prop, v, S.frame, S.settings.autoKey); });
  if (S.tool === 'node') return <NodeBar />;
  if (!r && !drawTool) return <div className="bar" style={{ minHeight: 'calc(var(--ctl) * .8)' }}><span className="lbl" style={{ padding: '0 8px' }}>{t('Toque num objeto para o selecionar · dois dedos: zoom e rotação da vista')}</span></div>;
  const colored = r && typeof r.p.fill === 'string';
  return (
    <div className="bar toolContext" style={{ overflowX: 'auto', flexWrap: 'nowrap', minHeight: 'calc(var(--ctl) * .85)' }}>
      {drawTool ? <>
        <span className="lbl">{t('Preench.')}</span><ColorField value={to.fillOn ? to.fill : 'none'} allowNone onChange={(c) => S.set({ toolOpts: { ...to, fill: c === 'none' ? to.fill : c, fillOn: c !== 'none' } })} />
        <span className="lbl">{t('Contorno')}</span><ColorField value={to.stroke} onChange={(c) => S.set({ toolOpts: { ...to, stroke: c } })} />
        <div style={{ width: 90 }}><Num label={t('Esp.')} value={S.tool === 'brush' || S.tool === 'ink' ? to.brush : to.strokeWidth} step={0.5} min={0} max={80} anim={false} onChange={(v) => S.set({ toolOpts: S.tool === 'brush' || S.tool === 'ink' ? { ...to, brush: v } : { ...to, strokeWidth: v } })} /></div>
        {S.tool === 'polygon' && <div style={{ width: 90 }}><Num label={t('Lados')} value={to.sides} dec={0} min={3} max={20} anim={false} onChange={(v) => S.set({ toolOpts: { ...to, sides: Math.round(v) } })} /></div>}
        {S.tool === 'star' && <div style={{ width: 90 }}><Num label={t('Pontas')} value={to.points} dec={0} min={3} max={20} anim={false} onChange={(v) => S.set({ toolOpts: { ...to, points: Math.round(v) } })} /></div>}
      </> : r && <>
        <span className="lbl" style={{ maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 700 }}>{r.o.name}{S.sel.length > 1 ? ` +${S.sel.length - 1}` : ''}</span>
        {colored && <><ColorField value={r.p.fill} onChange={(c) => setAll('fill', c)} onCommit={() => E.commit('Cor')} /><ColorField value={r.p.stroke ?? '#000000'} onChange={(c) => setAll('stroke', c)} onCommit={() => E.commit('Cor')} /></>}
        {colored && <div style={{ width: 84 }}><Num label={t('Esp.')} value={r.p.strokeWidth ?? 0} step={0.5} min={0} max={80} anim={false} onChange={(v) => setAll('strokeWidth', v)} onCommit={() => E.commit()} /></div>}
        <div style={{ width: 94 }}><Num label={t('Opac.')} value={r.p.opacity} step={0.02} min={0} max={1} keyed={key('opacity')} onKey={() => S.mutate('Keyframe', (p) => { for (const id of S.sel) toggleKey(shotOf(p, S.shotId), id, 'opacity', S.frame, ev.byId.get(id)!.p.opacity); })} onChange={(v) => setAll('opacity', v)} onCommit={() => E.commit()} /></div>
        <IBtn icon="flipH" label={t('Espelhar horizontalmente')} sm onClick={() => S.mutate('Espelhar', (p) => flipObjs(shotOf(p, S.shotId), S.sel, 'h', S.frame, S.settings.autoKey))} />
        <IBtn icon="dup" label={t('Duplicar (Ctrl+D)')} sm onClick={() => dispatchEvent(new CustomEvent('va-cmd', { detail: 'dup' }))} />
        <IBtn icon="trash" label={t('Apagar (Del)')} sm onClick={() => dispatchEvent(new CustomEvent('va-cmd', { detail: 'del' }))} />
      </>}
    </div>
  );
}

export function NodeBar() {
  const S = useApp(); const shot = shotOf(S.project!, S.shotId); const ev = previewShot(shot, S.frame, S.project!.fps);
  const id = S.sel[0], o = id ? objOf(shot, id) : null, pd = id ? pathOf(ev, id) : null;
  const act = (label: string, fn: (pd: any) => { pd: any; sel?: number[] } | null) => {
    if (!o) return;
    let src = pd;
    if (!src) { if (!['rect', 'ellipse', 'polygon', 'star'].includes(o.type)) return; S.mutate('Converter em caminho', (p) => toPath(shotOf(p, S.shotId), id)); return; }
    const res = fn(src); if (!res) return; S.mutate(label, (p) => setPath(shotOf(p, S.shotId), id, res.pd, S.frame)); if (res.sel) S.set({ nodeSel: res.sel });
  };
  const ns = S.nodeSel;
  const needNode = () => { if (!ns.length) { S.toast(t('Toque num nó para o selecionar.')); return false; } return true; };
  if (!o) return <div className="bar" style={{ minHeight: 'calc(var(--ctl) * .85)' }}><span className="lbl" style={{ padding: '0 8px' }}>{t('Ferramenta de nós: selecione um caminho. Duplo toque num segmento adiciona um nó.')}</span></div>;
  if (!pd) return <div className="bar"><Btn sm icon="curve" onClick={() => act('Converter', () => null)}>{t('Converter em caminho para editar nós')}</Btn></div>;
  return (
    <div className="bar" style={{ overflowX: 'auto', flexWrap: 'nowrap', minHeight: 'calc(var(--ctl) * .85)' }}>
      <span className="lbl">{t('Nó')}:</span>
      {([['c', 'Canto', 'select'], ['s', 'Suave', 'curve'], ['y', 'Simétrico', 'mirror']] as const).map(([ty, l, ic]) => <IBtn key={ty} icon={ic} label={t('Tipo de nó: ') + t(l)} sm on={ns.length > 0 && ns.every((i) => pd.n[i]?.t === ty)} onClick={() => needNode() && act('Tipo de nó', (p) => { let q = p; for (const i of ns) q = setNodeType(q, i, ty); return { pd: q }; })} />)}
      <IBtn icon="add_node" label={t('Adicionar nó após o selecionado')} sm onClick={() => needNode() && act('Adicionar nó', (p) => { const i = ns[0], seg = p.closed || i < p.n.length - 1 ? i : i - 1; return { pd: splitSeg(p, seg, 0.5), sel: [seg + 1] }; })} />
      <IBtn icon="del_node" label={t('Remover nós selecionados')} sm onClick={() => needNode() && act('Remover nó', (p) => { let q = p; [...ns].sort((a, b) => b - a).forEach((i) => (q = removeNode(q, i))); return { pd: q, sel: [] }; })} />
      <IBtn icon="close_path" label={pd.closed ? t('Abrir caminho') : t('Fechar caminho')} sm on={pd.closed} onClick={() => act('Abrir/fechar', (p) => ({ pd: { ...p, closed: !p.closed } }))} />
      <IBtn icon="split" label={t('Dividir caminho no nó')} sm onClick={() => needNode() && act('Dividir caminho', (p) => { const parts = splitPathAt(p, ns[0]); if (parts.length === 1) return { pd: parts[0], sel: [] }; S.mutate('Dividir caminho', (pr) => { const sh = shotOf(pr, S.shotId); const o2 = objOf(sh, id)!; const copy: Obj = { ...clone(o2), id: 'sp' + Date.now().toString(36), name: o2.name + ' (parte 2)' }; o2.d.path = parts[0]; copy.d.path = parts[1]; delete sh.tracks[id]?.shape; sh.objects.splice(sh.objects.indexOf(o2) + 1, 0, copy); }); return null; })} />
      <IBtn icon="join" label={t('Unir dois caminhos abertos (selecione 2)')} sm onClick={() => { const [a, b] = S.sel; if (S.sel.length !== 2) return S.toast(t('Selecione exatamente 2 caminhos abertos (use Seleção).')); const ra = ev.byId.get(a), rb = ev.byId.get(b), pa = pathOf(ev, a), pb = pathOf(ev, b); if (!ra || !rb || !pa || !pb || pa.closed || pb.closed) return S.toast(t('Ambos têm de ser caminhos abertos.'), 'err'); const pbA = transformPath(pb, mul(inv(ra.m), rb.m)); S.mutate('Unir caminhos', (p) => { const sh = shotOf(p, S.shotId); setPath(sh, a, joinPaths(pa, pbA), S.frame); sh.objects = sh.objects.filter((x) => x.id !== b); delete sh.tracks[b]; }); S.set({ sel: [a] }); }} />
      <IBtn icon="simplify" label={t('Simplificar caminho')} sm onClick={() => act('Simplificar', (p) => { const q = simplifyPath(p, 2); S.toast(t('Nós: {a} → {b}', { a: p.n.length, b: q.n.length })); return { pd: q, sel: [] }; })} />
      <IBtn icon="up" label={t('Inverter direção')} sm onClick={() => act('Inverter', (p) => ({ pd: reversePath(p), sel: [] }))} />
      <span className="lbl">{pd.n.length} {t('nós')}</span>
    </div>
  );
}

export default function PropsPanel() {
  const S = useApp(); const E = useEdit(); const project = S.project!; const shot = shotOf(project, S.shotId); const ev = previewShot(shot, S.frame, project.fps);
  const ids = S.sel.filter((i) => ev.byId.has(i)); const r = ids.length ? ev.byId.get(ids[0])! : null;
  const keyed = (p: string, id = ids[0]) => !!shot.tracks[id]?.[p]?.k.some((k) => k.f === S.frame);
  const setAll = (prop: string, v: any) => E.apply((sh) => { for (const id of ids) setProp(sh, id, prop, v, S.frame, S.settings.autoKey); });
  const setBase = (fn: (o: Obj) => void) => E.apply((sh) => { for (const id of ids) fn(objOf(sh, id)!); });
  const N = (prop: string, label: string, o: { step?: number; min?: number; max?: number; dec?: number; unit?: string } = {}) => r && typeof r.p[prop] === 'number' ? (
    <Num key={prop} label={label} value={r.p[prop]} step={o.step ?? 1} min={o.min} max={o.max} dec={o.dec} unit={o.unit} keyed={keyed(prop)} onKey={() => S.mutate('Keyframe', (p) => { for (const id of ids) toggleKey(shotOf(p, S.shotId), id, prop, S.frame, ev.byId.get(id)!.p[prop]); })} onChange={(v) => setAll(prop, v)} onCommit={() => E.commit()} />
  ) : null;
  const C = (prop: string, label: string, allowNone = false) => r && typeof r.p[prop] === 'string' ? (
    <div className="row" key={prop}><span className="lbl" style={{ width: 74 }}>{label}</span><ColorField value={r.p[prop]} allowNone={allowNone} onChange={(c) => setAll(prop, c)} onCommit={() => E.commit('Cor')} />
      <button className="ib sm" style={{ width: 24, height: 24 }} aria-label={t('Alternar keyframe')} onClick={() => S.mutate('Keyframe', (p) => { for (const id of ids) toggleKey(shotOf(p, S.shotId), id, prop, S.frame, ev.byId.get(id)!.p[prop]); })}><span style={{ width: 9, height: 9, background: keyed(prop) ? 'var(--c-cam)' : 'var(--mute)', transform: 'rotate(45deg)', display: 'block' }} /></button></div>
  ) : null;
  const camKey = (p: string) => !!shot.tracks.camera?.[p]?.k.some((k) => k.f === S.frame);
  const CamNum = (prop: 'x' | 'y' | 'zoom' | 'rotation', label: string, step = 1) => <Num label={label} value={ev.cam[prop]} step={step} keyed={camKey(prop)} onKey={() => S.mutate('Keyframe da câmara', (p) => toggleKey(shotOf(p, S.shotId), 'camera', prop, S.frame, ev.cam[prop]))} onChange={(v) => E.apply((sh) => setProp(sh, 'camera', prop, v, S.frame, S.settings.autoKey))} onCommit={() => E.commit('Câmara')} />;
  const boxes = () => { const b: Record<string, Box> = {}; for (const id of topLevel(shot, ids)) { const rr = ev.byId.get(id); const bb = rr && worldAABB(rr); if (bb) b[id] = bb; } return b; };
  const align = (how: string) => { const b = boxes(); if (!Object.keys(b).length) return; S.mutate('Alinhar', (p) => alignObjs(shotOf(p, S.shotId), ev, b, how, S.frame, S.settings.autoKey, { x0: 0, y0: 0, x1: project.width, y1: project.height })); };
  const o = r?.o; const d = o?.d ?? {};
  const importImage = async () => { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.onchange = async () => { const f = inp.files?.[0]; if (!f) return; const a = addAssetFromDataURL(f.name, 'image', f.type, await fileToDataURL(f)); S.mutate('Importar imagem', (p) => { p.assets[a.meta.id] = a.meta; if (o && ids.length) { const x = objOf(shotOf(p, S.shotId), o.id)!; if (x.type === 'image') x.d.asset = a.meta.id; else x.d.paint = { ...(x.d.paint || {}), k: 'image', asset: a.meta.id, scale: 24 }; } }); S.toast(t('Imagem importada: ') + f.name, 'ok'); }; inp.click(); };
  const imgAssets = Object.values(project.assets).filter((a) => a.kind === 'image');
  return (
    <div style={{ overflowY: 'auto', flex: 1, minHeight: 0 }}>
      {r && o ? <>
        <Section title={t('Objeto')} open icon="props">
          <Field label={t('Nome')}><input className="inp" value={o.name} onChange={(e) => setBase((x) => { x.name = e.target.value; })} onBlur={() => E.commit('Renomear')} /></Field>
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <span className="chip">{o.type}</span>{o.role && <span className="chip">{t('papel')}: {o.role}</span>}
            <IBtn icon={o.visible ? 'eye' : 'eyeoff'} label={t('Visível')} sm onClick={() => S.mutate('Visibilidade', (p) => { for (const id of ids) { const x = objOf(shotOf(p, S.shotId), id)!; x.visible = !x.visible; } })} />
            <IBtn icon={o.locked ? 'lock' : 'unlock'} label={t('Bloqueado')} sm onClick={() => S.mutate('Bloquear', (p) => { for (const id of ids) { const x = objOf(shotOf(p, S.shotId), id)!; x.locked = !x.locked; } })} />
            <IBtn icon="solo" label={t('Isolar')} sm on={!!o.solo} onClick={() => S.mutate('Isolar', (p) => { for (const id of ids) { const x = objOf(shotOf(p, S.shotId), id)!; x.solo = !x.solo; } })} />
          </div>
        </Section>
        <Section title={t('Transformação')} open icon="select">
          {N('x', 'X', { step: 1 })}{N('y', 'Y', { step: 1 })}{N('rotation', t('Rotação'), { step: 1, unit: '°' })}{N('scaleX', t('Escala X'), { step: 0.02 })}{N('scaleY', t('Escala Y'), { step: 0.02 })}{N('skewX', t('Inclinação'), { step: 0.5, unit: '°' })}{N('opacity', t('Opacidade'), { step: 0.02, min: 0, max: 1 })}
          <div className="row"><IBtn icon="flipH" label={t('Espelhar H')} sm onClick={() => S.mutate('Espelhar', (p) => flipObjs(shotOf(p, S.shotId), ids, 'h', S.frame, S.settings.autoKey))} /><IBtn icon="flipV" label={t('Espelhar V')} sm onClick={() => S.mutate('Espelhar', (p) => flipObjs(shotOf(p, S.shotId), ids, 'v', S.frame, S.settings.autoKey))} /><IBtn icon="mirror" label={t('Simetria: duplicar espelhado')} sm onClick={() => { const b = Object.values(boxes()); if (!b.length) return; const cx = (Math.min(...b.map((x) => x.x0)) + Math.max(...b.map((x) => x.x1))) / 2; let n: string[] = []; S.mutate('Simetria', (p) => { n = mirrorCopy(shotOf(p, S.shotId), ids, cx); }); S.set({ sel: n }); }} />
            <Btn sm onClick={() => S.mutate('Repor pivô', (p) => { for (const id of ids) { const x = objOf(shotOf(p, S.shotId), id)!; x.p.px = 0; x.p.py = 0; } })}>{t('Pivô → origem')}</Btn></div>
        </Section>
        {['rect', 'ellipse', 'polygon', 'star', 'path', 'text', 'image', 'face', 'bone'].includes(o.type) && <Section title={t('Forma')} open icon="rect">
          {o.type === 'rect' && <>{N('w', t('Largura'), { min: 1 })}{N('h', t('Altura'), { min: 1 })}{N('r', t('Cantos'), { min: 0 })}</>}
          {o.type === 'ellipse' && <>{N('rx', t('Raio X'), { min: 1 })}{N('ry', t('Raio Y'), { min: 1 })}</>}
          {(o.type === 'polygon' || o.type === 'star') && <>{N('radius', t('Raio'), { min: 1 })}{o.type === 'polygon' ? N('sides', t('Lados'), { min: 3, max: 24, dec: 0 }) : <>{N('points', t('Pontas'), { min: 3, max: 24, dec: 0 })}{N('inner', t('Interior'), { step: 0.02, min: 0.1, max: 0.95 })}</>}</>}
          {o.type === 'image' && <>{N('w', t('Largura'), { min: 1 })}{N('h', t('Altura'), { min: 1 })}<Btn sm icon="import" onClick={importImage}>{t('Trocar imagem…')}</Btn></>}
          {o.type === 'bone' && <Num label={t('Comprimento')} anim={false} value={d.len ?? 50} onChange={(v) => setBase((x) => { x.d.len = Math.max(2, v); })} onCommit={() => E.commit()} />}
          {['rect', 'ellipse', 'polygon', 'star'].includes(o.type) && <Btn sm icon="curve" onClick={() => S.mutate('Converter em caminho', (p) => { for (const id of ids) toPath(shotOf(p, S.shotId), id); })}>{t('Converter em caminho editável')}</Btn>}
          {o.type === 'path' && <><Btn sm icon="morph" onClick={() => S.mutate('Keyframe de forma', (p) => toggleKey(shotOf(p, S.shotId), o.id, 'shape', S.frame, clone(r.p.shape ?? o.d.path), 'linear'))}>{keyed('shape') ? t('Remover chave de forma') : t('Adicionar chave de forma (morph)')}</Btn><Hint>{t('Deformação por curvas: crie chaves de forma em quadros diferentes — os nós são interpolados (mesmo nº de nós).')}</Hint></>}
        </Section>}
        {o.type === 'text' && <Section title={t('Texto')} open icon="text">
          <textarea className="inp" rows={2} value={d.text?.text ?? ''} onChange={(e) => setBase((x) => { x.d.text.text = e.target.value; })} onBlur={() => E.commit('Texto')} aria-label={t('Conteúdo do texto')} />
          <Field label={t('Fonte')}><select className="inp" value={d.text?.font} onChange={(e) => { setBase((x) => { x.d.text.font = e.target.value; }); E.commit('Fonte'); }}>{Object.keys(FONTS).map((f) => <option key={f} value={f}>{f}</option>)}</select></Field>
          {N('fontSize', t('Tamanho'), { min: 4 })}{N('tracking', t('Espaçamento'), { step: 0.5 })}{N('reveal', t('Revelar (0–1)'), { step: 0.02, min: 0, max: 1 })}
          <div className="row"><Seg value={d.text?.anchor ?? 'middle'} opts={[['start', t('Esq.')], ['middle', t('Centro')], ['end', t('Dir.')]]} onChange={(v) => { setBase((x) => { x.d.text.anchor = v; }); E.commit('Alinhamento'); }} /><label className="row lbl"><input type="checkbox" checked={!!d.text?.bold} onChange={(e) => { setBase((x) => { x.d.text.bold = e.target.checked; }); E.commit('Negrito'); }} />{t('Negrito')}</label></div>
          <Field label={t('Em caminho')}><select className="inp" value={d.text?.onPath ?? ''} onChange={(e) => { setBase((x) => { x.d.text.onPath = e.target.value; }); E.commit('Texto em caminho'); }}><option value="">{t('— nenhum —')}</option>{shot.objects.filter((x) => x.type === 'path').map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        </Section>}
        {o.type === 'face' && <Section title={t('Rosto (controladores faciais)')} open icon="face">
          {N('eyeOpen', t('Olhos abertos'), { step: 0.05, min: 0, max: 1.2 })}{N('lookX', t('Olhar X'), { step: 0.1, min: -1, max: 1 })}{N('lookY', t('Olhar Y'), { step: 0.1, min: -1, max: 1 })}{N('brow', t('Sobrancelhas'), { step: 0.1, min: -1, max: 1 })}{N('smile', t('Sorriso'), { step: 0.1, min: -1, max: 1 })}{N('viseme', t('Boca (0–6)'), { step: 1, min: 0, max: 6, dec: 0 })}{N('fs', t('Tamanho'), { step: 0.05, min: 0.3 })}
          <Field label={t('Cor do traço')}><ColorField value={d.ink ?? '#2b1b17'} onChange={(c) => setBase((x) => { x.d.ink = c; })} onCommit={() => E.commit('Cor')} /></Field>
        </Section>}
        {['rect', 'ellipse', 'polygon', 'star', 'path', 'text'].includes(o.type) && <Section title={t('Preenchimento e contorno')} open icon="props">
          <Seg value={d.paint?.k ?? 'solid'} opts={[['none', t('Nenhum')], ['solid', t('Cor')], ['linear', t('Linear')], ['radial', t('Radial')], ['pattern', t('Padrão')], ['image', t('Textura')]]} onChange={(k) => { setBase((x) => { x.d.paint = { ...(x.d.paint || {}), k }; if (k === 'pattern' && !x.d.paint.pat) x.d.paint.pat = 'dots'; if (k === 'pattern') x.d.paint.scale ||= 20; }); E.commit('Preenchimento'); }} />
          {d.paint?.k !== 'none' && C('fill', t('Cor 1'))}
          {['linear', 'radial', 'pattern'].includes(d.paint?.k) && C('fill2', t('Cor 2'))}
          {['linear', 'radial'].includes(d.paint?.k) && <Field label={t('Cor central')}><ColorField value={d.paint.mid ?? 'none'} allowNone onChange={(c) => setBase((x) => { if (c === 'none') delete x.d.paint.mid; else x.d.paint.mid = c; })} onCommit={() => E.commit('Cor central')} /></Field>}
          {d.paint?.k === 'linear' && <Num label={t('Ângulo')} anim={false} value={d.paint.angle ?? 90} step={1} unit="°" onChange={(v) => setBase((x) => { x.d.paint.angle = v; })} onCommit={() => E.commit()} />}
          {d.paint?.k === 'pattern' && <><Field label={t('Padrão')}><Seg value={d.paint.pat ?? 'dots'} opts={[['dots', '•••'], ['stripes', '|||'], ['grid', '▦'], ['checker', '▚']]} onChange={(v) => { setBase((x) => { x.d.paint.pat = v; }); E.commit('Padrão'); }} /></Field><Num label={t('Escala')} anim={false} value={d.paint.scale ?? 20} onChange={(v) => setBase((x) => { x.d.paint.scale = Math.max(4, v); })} onCommit={() => E.commit()} /><Num label={t('Rotação')} anim={false} value={d.paint.angle ?? 0} onChange={(v) => setBase((x) => { x.d.paint.angle = v; })} onCommit={() => E.commit()} /></>}
          {d.paint?.k === 'image' && <><select className="inp" value={d.paint.asset ?? ''} onChange={(e) => { setBase((x) => { x.d.paint.asset = e.target.value; }); E.commit('Textura'); }}><option value="">{t('— escolha uma imagem —')}</option>{imgAssets.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select><Btn sm icon="import" onClick={importImage}>{t('Importar imagem como textura…')}</Btn></>}
          <hr style={{ borderColor: 'var(--line)' }} />
          {C('stroke', t('Contorno'))}{N('strokeWidth', t('Espessura'), { step: 0.5, min: 0 })}
          <Field label={t('Pontas')}><Seg value={d.stroke?.cap ?? 'round'} opts={[['butt', t('Reta')], ['round', t('Redonda')], ['square', t('Quadr.')]]} onChange={(v) => { setBase((x) => { x.d.stroke.cap = v; }); E.commit('Pontas'); }} /></Field>
          <Field label={t('Junções')}><Seg value={d.stroke?.join ?? 'round'} opts={[['miter', t('Bico')], ['round', t('Redonda')], ['bevel', t('Chanfro')]]} onChange={(v) => { setBase((x) => { x.d.stroke.join = v; }); E.commit('Junções'); }} /></Field>
          <Field label={t('Tracejado')}><Seg value={d.stroke?.dash ?? ''} opts={[['', t('Sólido')], ['dash', t('Traços')], ['dot', t('Pontos')]]} onChange={(v) => { setBase((x) => { x.d.stroke.dash = v; }); E.commit('Tracejado'); }} /></Field>
          <Num label={t('2.º contorno')} anim={false} value={d.stroke?.w2 ?? 0} step={0.5} min={0} onChange={(v) => setBase((x) => { x.d.stroke.w2 = v; })} onCommit={() => E.commit()} />
          {(d.stroke?.w2 ?? 0) > 0 && <Field label={t('Cor 2.º')}><ColorField value={d.stroke.c2} onChange={(c) => setBase((x) => { x.d.stroke.c2 = c; })} onCommit={() => E.commit('Cor')} /></Field>}
          {o.type === 'path' && <><Num label={t('Início (larg.)')} anim={false} value={d.stroke?.vs ?? 1} step={0.05} min={0.02} max={2} onChange={(v) => setBase((x) => { x.d.stroke.vs = v; })} onCommit={() => E.commit()} /><Num label={t('Fim (larg.)')} anim={false} value={d.stroke?.ve ?? 1} step={0.05} min={0.02} max={2} onChange={(v) => setBase((x) => { x.d.stroke.ve = v; })} onCommit={() => E.commit()} /><Hint>{t('Largura variável: valores ≠ 1 criam um contorno que afunila do início ao fim.')}</Hint></>}
        </Section>}
        {!['bone', 'ctrl'].includes(o.type) && <Section title={t('Efeitos e camada')} icon="onion">
          <Field label={t('Mistura')}><select className="inp" value={o.blend} onChange={(e) => { setBase((x) => { x.blend = e.target.value; }); E.commit('Modo de mistura'); }}>{BLENDS.map((b) => <option key={b} value={b}>{b}</option>)}</select></Field>
          {N('blur', t('Desfoque'), { step: 0.5, min: 0, max: 60 })}{N('shadow', t('Sombra'), { step: 0.05, min: 0, max: 1 })}
          {(r.p.shadow ?? 0) > 0 && <>{N('shadowX', t('Sombra X'))}{N('shadowY', t('Sombra Y'))}{N('shadowBlur', t('Sombra desf.'), { min: 0 })}<Field label={t('Cor sombra')}><ColorField value={d.fx?.shadowColor ?? '#000000'} onChange={(c) => setBase((x) => { (x.d.fx ??= {}).shadowColor = c; })} onCommit={() => E.commit('Cor')} /></Field></>}
          {N('glow', t('Brilho'), { step: 0.05, min: 0, max: 1 })}
          {(r.p.glow ?? 0) > 0 && <Field label={t('Cor brilho')}><ColorField value={d.fx?.glowColor ?? '#ffd24a'} onChange={(c) => setBase((x) => { (x.d.fx ??= {}).glowColor = c; })} onCommit={() => E.commit('Cor')} /></Field>}
          {N('distort', t('Distorção'), { step: 1, min: 0, max: 80 })}
          <Hint>{t('Efeitos pesados são ignorados no modo leve e na pré-visualização reduzida; a exportação usa sempre qualidade total.')}</Hint>
        </Section>}
        <Section title={t('Movimento procedural')} icon="route">
          <Field label={t('Seguir caminho')}><select className="inp" value={d.follow ?? ''} onChange={(e) => { setBase((x) => { if (e.target.value) { x.d.follow = e.target.value; x.p.pathPos ??= 0; } else delete x.d.follow; }); E.commit('Trajetória'); }}><option value="">{t('— nenhum —')}</option>{shot.objects.filter((x) => x.type === 'path' && x.id !== o.id).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          {d.follow && <>{N('pathPos', t('Posição (0–1)'), { step: 0.01, min: 0, max: 1 })}<label className="row lbl"><input type="checkbox" checked={!!d.orient} onChange={(e) => { setBase((x) => { x.d.orient = e.target.checked; }); E.commit('Orientação'); }} />{t('Orientar pela trajetória')}</label></>}
          <Hint>{t('Ciclos e expressões: toque no nome de uma faixa na timeline detalhada.')}</Hint>
        </Section>
        {ids.length >= 1 && <Section title={t('Operações')} icon="union">
          {ids.length >= 2 && <><div className="lbl">{t('Booleanas (não destrutivas: fontes ficam ocultas)')}</div><div className="row">{([['union', 'union', 'União'], ['difference', 'diff', 'Diferença'], ['intersection', 'inter', 'Interseção'], ['xor', 'xor', 'Exclusão']] as const).map(([op, ic, l]) => <IBtn key={op} icon={ic} label={t(l)} onClick={() => { let n: string | null = null; S.mutate(t(l), (p) => { n = booleanObjs(shotOf(p, S.shotId), project.fps, S.frame, ids, op); }); if (n) S.set({ sel: [n] }); else S.toast(t('Operação sem resultado (use formas que se sobreponham).'), 'err'); }} />)}</div></>}
          <div className="lbl">{t('Alinhar')}{ids.length === 1 ? ' (' + t('ao palco') + ')' : ''}</div>
          <div className="row" style={{ flexWrap: 'wrap', gap: 2 }}>{['alignL:left', 'alignC:cx', 'alignR:right', 'alignT:top', 'alignM:cy', 'alignB:bottom', 'distH:distH', 'distV:distV'].map((s) => { const [ic, how] = s.split(':'); return <IBtn key={how} icon={ic} sm label={how} onClick={() => align(how)} disabled={how.startsWith('dist') && ids.length < 3} />; })}</div>
          <div className="row"><IBtn icon="group" label={t('Agrupar (Ctrl+G)')} onClick={() => { let g: string | null = null; S.mutate('Agrupar', (p) => { g = groupObjs(shotOf(p, S.shotId), ids); }); if (g) S.set({ sel: [g] }); }} /><IBtn icon="ungroup" label={t('Desagrupar')} onClick={() => { let k: string[] = []; S.mutate('Desagrupar', (p) => { k = ids.flatMap((i) => ungroup(shotOf(p, S.shotId), i)); }); S.set({ sel: k }); }} /></div>
        </Section>}
      </> : (
        <Section title={t('Câmara do plano')} open icon="camera">
          {CamNum('x', 'X')}{CamNum('y', 'Y')}{CamNum('zoom', t('Zoom'), 0.02)}{CamNum('rotation', t('Rotação'), 0.5)}
          <Hint>{t('A câmara anima-se independentemente dos objetos. Use a ferramenta Câmara para a mover no palco e ◆ para criar keyframes.')}</Hint>
        </Section>
      )}
      <Section title={t('Plano atual')} icon="film" open={!r}>
        <Field label={t('Nome')}><input className="inp" value={shot.name} onChange={(e) => E.apply((sh) => { sh.name = e.target.value; })} onBlur={() => E.commit('Renomear plano')} /></Field>
        <Num label={t('Duração')} anim={false} dec={0} unit="q" value={shot.dur} min={1} max={20000} onChange={(v) => E.apply((sh) => { sh.dur = Math.max(1, Math.round(v)); })} onCommit={() => E.commit('Duração do plano')} />
        <div className="row"><span className="lbl" style={{ width: 74 }}>{t('Fundo')}</span><ColorField value={shot.bg} onChange={(c) => E.apply((sh) => { sh.bg = c; })} onCommit={() => E.commit('Cor de fundo')} /></div>
        <Field label={t('Transição')}><select className="inp" value={shot.trIn.type} onChange={(e) => S.mutate('Transição', (p) => { shotOf(p, S.shotId).trIn.type = e.target.value as any; })}>{[['cut', 'Corte'], ['fade', 'Fusão'], ['dip', 'Fusão por preto'], ['wipe', 'Cortina'], ['slide', 'Deslize'], ['iris', 'Íris']].map(([v, l]) => <option key={v} value={v}>{t(l)}</option>)}</select></Field>
        {shot.trIn.type !== 'cut' && <Num label={t('Duração')} anim={false} dec={0} unit="q" value={shot.trIn.dur} min={2} max={120} onChange={(v) => E.apply((sh) => { sh.trIn.dur = Math.round(v); })} onCommit={() => E.commit('Transição')} />}
      </Section>
    </div>
  );
}
void ap;
