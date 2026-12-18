import { useEffect, useState } from 'react';
import { useApp } from '../core/store';
import { Btn, Empty, Field, Hint, IBtn, Num, Section, Seg } from './widgets';
import { Ic } from './Icons';
import { t } from '../i18n';
import { addIK, deleteObjs, duplicateObjs, groupObjs, instantiate, objOf, reorder, reparent, setProp, shotOf, ungroup } from '../core/ops';
import { descendants, flatShots, newShot } from '../engine/scene';
import { applyMotion, applyPose, buildCharacter, CHAR_STYLES, captureMotion, FACE_POSES, motionToLib, MOTIONS, VISEMES, type MotionPreset } from '../rig/characters';
import { lipSync, decodeAsset } from '../io/audio';
import { assetURL, addAssetFromDataURL, fileToDataURL } from '../io/assets';
import { putLib } from '../io/db';
import type { LibItem, Obj } from '../core/types';
import { clone, uid } from '../core/util';
import { setKey } from '../engine/anim';

const TYPE_ICON: Record<string, string> = { group: 'folder', rect: 'rect', ellipse: 'ellipse', polygon: 'polygon', star: 'star', path: 'pen', text: 'text', image: 'film', bone: 'bone', ctrl: 'ctrl', face: 'face' };

export function LayersPanel() {
  const S = useApp(); const shot = shotOf(S.project!, S.shotId); const [closed, setClosed] = useState<Set<string>>(new Set());
  const kids = (pid: string | null) => shot.objects.filter((o) => o.parent === pid).reverse();
  const row = (o: Obj, depth: number): React.ReactNode => {
    const ch = kids(o.id), sel = S.sel.includes(o.id), hidden = !S.showRig && (o.type === 'bone' || o.type === 'ctrl') && S.mode !== 'rig';
    if (hidden && !ch.length) return null;
    return (
      <div key={o.id}>
        <div className={`row ${sel ? 'row-sel' : ''}`} style={{ height: 'calc(var(--ctl) * .8)', paddingLeft: 4 + depth * 14, borderBottom: '1px solid color-mix(in srgb,var(--line) 50%,transparent)', opacity: o.visible ? 1 : 0.45, gap: 2 }}
          onClick={(e) => S.select([o.id], e.shiftKey || e.ctrlKey)} onDoubleClick={() => { const n = prompt(t('Nome da camada'), o.name); if (n) S.mutate('Renomear', (p) => { objOf(shotOf(p, S.shotId), o.id)!.name = n; }); }}>
          <span style={{ width: 18, flex: 'none' }} onClick={(e) => { e.stopPropagation(); if (ch.length) setClosed((c) => { const n = new Set(c); n.has(o.id) ? n.delete(o.id) : n.add(o.id); return n; }); }}>{ch.length > 0 && <Ic n={closed.has(o.id) ? 'chevR' : 'chevD'} s={14} />}</span>
          <Ic n={TYPE_ICON[o.type] ?? 'rect'} s={15} style={{ color: o.type === 'bone' || o.type === 'ctrl' ? 'var(--c-rig)' : 'var(--mute)', flex: 'none' }} />
          <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: sel ? 600 : 400 }}>{o.name}</span>
          {shot.tracks[o.id] && Object.keys(shot.tracks[o.id]).length > 0 && <Ic n="key" s={10} style={{ color: 'var(--c-cam)', fill: 'var(--c-cam)' }} />}
          <IBtn icon={o.solo ? 'solo' : 'solo'} on={!!o.solo} sm label={t('Isolar')} onClick={(e) => { e.stopPropagation(); S.mutate('Isolar', (p) => { const x = objOf(shotOf(p, S.shotId), o.id)!; x.solo = !x.solo; }); }} />
          <IBtn icon={o.locked ? 'lock' : 'unlock'} sm label={t('Bloquear')} onClick={(e) => { e.stopPropagation(); S.mutate('Bloquear', (p) => { const x = objOf(shotOf(p, S.shotId), o.id)!; x.locked = !x.locked; }); }} />
          <IBtn icon={o.visible ? 'eye' : 'eyeoff'} sm label={t('Visibilidade')} onClick={(e) => { e.stopPropagation(); S.mutate('Visibilidade', (p) => { const x = objOf(shotOf(p, S.shotId), o.id)!; x.visible = !x.visible; }); }} />
        </div>
        {!closed.has(o.id) && ch.map((c) => row(c, depth + 1))}
      </div>
    );
  };
  const one = S.sel[0];
  const act = (label: string, fn: (sh: any) => any) => { let out: any; S.mutate(label, (p) => { out = fn(shotOf(p, S.shotId)); }); return out; };
  return (
    <div className="flex flex-col" style={{ flex: 1, minHeight: 0 }}>
      <div className="row" style={{ padding: '0 4px', overflowX: 'auto', flexWrap: 'nowrap', borderBottom: '1px solid var(--line)' }}>
        <IBtn icon="group" sm label={t('Agrupar')} onClick={() => { const g = act('Agrupar', (sh) => groupObjs(sh, S.sel)); if (g) S.set({ sel: [g] }); }} disabled={!S.sel.length} />
        <IBtn icon="ungroup" sm label={t('Desagrupar')} onClick={() => { const k = act('Desagrupar', (sh) => S.sel.flatMap((i) => ungroup(sh, i))); S.set({ sel: k }); }} disabled={!S.sel.length} />
        <IBtn icon="plus" sm label={t('Nova pasta/grupo')} onClick={() => { const id = uid(); act('Nova pasta', (sh) => { sh.objects.push({ id, name: 'Pasta', type: 'group', parent: S.focus, visible: true, locked: false, blend: 'normal', p: { x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1, skewX: 0, px: 0, py: 0, opacity: 1, blur: 0, shadow: 0, shadowX: 6, shadowY: 6, shadowBlur: 6, glow: 0, distort: 0 }, d: {} }); }); S.set({ sel: [id] }); }} />
        <IBtn icon="dup" sm label={t('Duplicar')} onClick={() => { const n = act('Duplicar', (sh) => duplicateObjs(sh, S.sel)); S.set({ sel: n }); }} disabled={!S.sel.length} />
        <IBtn icon="up" sm label={t('Trazer para a frente')} onClick={() => one && act('Ordem', (sh) => reorder(sh, one, 1))} disabled={!one} />
        <IBtn icon="down" sm label={t('Enviar para trás')} onClick={() => one && act('Ordem', (sh) => reorder(sh, one, -1))} disabled={!one} />
        <IBtn icon="trash" sm label={t('Apagar')} onClick={() => { act('Apagar', (sh) => deleteObjs(sh, S.sel)); S.set({ sel: [] }); }} disabled={!S.sel.length} />
        {S.focus && <button className="btn sm" onClick={() => S.set({ focus: null })}>{t('Sair do grupo')}</button>}
      </div>
      <div style={{ overflowY: 'auto', flex: 1 }}>{kids(null).map((o) => row(o, 0))}{!shot.objects.length && <Empty>{t('Camada vazia. Desenhe uma forma, importe um SVG ou abra a Biblioteca.')}</Empty>}</div>
    </div>
  );
}

export function ProjPanel() {
  const S = useApp(); const project = S.project!; const fl = flatShots(project); const cur = fl.find((x) => x.shot.id === S.shotId)!;
  const ren = (cur0: string, cb: (n: string) => void) => { const n = prompt(t('Nome'), cur0); if (n) cb(n); };
  const aud = project.audio;
  const importAudio = () => { const i = document.createElement('input'); i.type = 'file'; i.accept = 'audio/*'; i.onchange = async () => { const f = i.files?.[0]; if (!f) return; try { const data = await fileToDataURL(f); const a = addAssetFromDataURL(f.name, 'audio', f.type || 'audio/mpeg', data); await decodeAsset(a.meta.id, data); S.mutate('Importar áudio', (p) => { p.assets[a.meta.id] = a.meta; p.audio = { asset: a.meta.id, name: f.name, offset: 0, volume: 1, mute: false }; }); S.toast(t('Áudio importado: ') + f.name, 'ok'); } catch (e: any) { S.toast(t('Não foi possível descodificar o áudio: ') + e.message, 'err'); } }; i.click(); };
  return (
    <div style={{ overflowY: 'auto', flex: 1 }}>
      <Section title={t('Cenas e planos')} open icon="scene">
        {project.scenes.map((sc) => (
          <div key={sc.id} style={{ border: '1px solid var(--line)', borderRadius: 4 }}>
            <div className="row" style={{ background: 'var(--panel2)', padding: '2px 6px' }}><Ic n="scene" s={14} /><b style={{ flex: 1 }} onDoubleClick={() => ren(sc.name, (n) => S.mutate('Renomear cena', (p) => { p.scenes.find((x) => x.id === sc.id)!.name = n; }))}>{sc.name}</b>
              <IBtn icon="plus" sm label={t('Novo plano nesta cena')} onClick={() => { const sh = newShot('Plano ' + (sc.shots.length + 1), project.fps * 5, project.width, project.height); S.mutate('Novo plano', (p) => { p.scenes.find((x) => x.id === sc.id)!.shots.push(sh); }); S.setShot(sh.id); }} />
              <IBtn icon="trash" sm label={t('Apagar cena')} disabled={project.scenes.length < 2} onClick={() => { if (confirm(t('Apagar a cena «{n}» e todos os seus planos?', { n: sc.name }))) { S.mutate('Apagar cena', (p) => { p.scenes = p.scenes.filter((x) => x.id !== sc.id); }); if (sc.shots.some((x) => x.id === S.shotId)) S.setShot(fl.find((x) => x.scene !== sc)!.shot.id); } }} /></div>
            {sc.shots.map((sh, i) => (
              <div key={sh.id} className={`row ${sh.id === S.shotId ? 'row-sel' : ''}`} style={{ padding: '3px 6px', gap: 3 }} onClick={() => S.setShot(sh.id)} onDoubleClick={() => ren(sh.name, (n) => S.mutate('Renomear plano', (p) => { shotOf(p, sh.id).name = n; }))}>
                <Ic n="film" s={14} /><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{sh.name}</span><span className="lbl">{(sh.dur / project.fps).toFixed(1)}s</span>
                <IBtn icon="up" sm label={t('Mover para cima')} disabled={i === 0} onClick={(e) => { e.stopPropagation(); S.mutate('Reordenar planos', (p) => { const a = p.scenes.find((x) => x.id === sc.id)!.shots; [a[i - 1], a[i]] = [a[i], a[i - 1]]; }); }} />
                <IBtn icon="down" sm label={t('Mover para baixo')} disabled={i === sc.shots.length - 1} onClick={(e) => { e.stopPropagation(); S.mutate('Reordenar planos', (p) => { const a = p.scenes.find((x) => x.id === sc.id)!.shots; [a[i + 1], a[i]] = [a[i], a[i + 1]]; }); }} />
                <IBtn icon="dup" sm label={t('Duplicar plano')} onClick={(e) => { e.stopPropagation(); const c = clone(sh); c.id = uid('s'); c.name += ' (cópia)'; const idmap = new Map<string, string>(); c.objects.forEach((o: Obj) => idmap.set(o.id, uid())); c.objects.forEach((o: Obj) => { o.id = idmap.get(o.id)!; if (o.parent) o.parent = idmap.get(o.parent) ?? null; }); const nt: any = {}; for (const [k, v] of Object.entries(sh.tracks)) nt[k === 'camera' ? k : idmap.get(k) ?? k] = clone(v); c.tracks = nt; c.ik = c.ik.map((q: any) => ({ ...q, id: uid('ik'), upper: idmap.get(q.upper), lower: idmap.get(q.lower), target: idmap.get(q.target) })); S.mutate('Duplicar plano', (p) => { p.scenes.find((x) => x.id === sc.id)!.shots.splice(i + 1, 0, c); }); }} />
                <IBtn icon="trash" sm label={t('Apagar plano')} disabled={fl.length < 2} onClick={(e) => { e.stopPropagation(); if (!confirm(t('Apagar o plano «{n}»?', { n: sh.name }))) return; const other = fl.find((x) => x.shot.id !== sh.id)!.shot.id; S.mutate('Apagar plano', (p) => { const sc2 = p.scenes.find((x) => x.id === sc.id)!; sc2.shots = sc2.shots.filter((x) => x.id !== sh.id); if (!sc2.shots.length && p.scenes.length > 1) p.scenes = p.scenes.filter((x) => x !== sc2); }); if (sh.id === S.shotId) S.setShot(other); }} />
              </div>
            ))}
          </div>
        ))}
        <Btn sm icon="plus" onClick={() => { const sh = newShot('Plano 1', project.fps * 5, project.width, project.height); S.mutate('Nova cena', (p) => { p.scenes.push({ id: uid('sc'), name: 'Cena ' + (p.scenes.length + 1), shots: [sh] }); }); S.setShot(sh.id); }}>{t('Nova cena')}</Btn>
        <div className="lbl">{t('Plano {a} de {b} · início global no quadro {c}', { a: cur.idx + 1, b: fl.length, c: cur.start })}</div>
      </Section>
      <Section title={t('Áudio (faixa única)')} open={!!aud} icon="audio">
        {!aud ? <><Btn icon="import" onClick={importAudio}>{t('Importar áudio…')}</Btn><Hint>{t('Aceita os formatos que o navegador descodifica (MP3, WAV, OGG, AAC…). O áudio fica guardado no projeto.')}</Hint></> : <>
          <div className="row"><Ic n="audio" s={16} /><span style={{ flex: 1, overflow: 'hidden', textOverflow: 'ellipsis' }}>{aud.name}</span><IBtn icon="trash" sm label={t('Remover áudio')} onClick={() => S.mutate('Remover áudio', (p) => { p.audio = null; })} /></div>
          <Num label={t('Posição (q)')} anim={false} dec={0} value={aud.offset} onChange={(v) => S.mutate('Posição do áudio', (p) => { p.audio!.offset = Math.round(v); })} />
          <Num label={t('Volume')} anim={false} value={aud.volume} step={0.05} min={0} max={2} onChange={(v) => S.mutate('Volume do áudio', (p) => { p.audio!.volume = v; })} />
          <label className="row lbl"><input type="checkbox" checked={aud.mute} onChange={(e) => S.mutate('Silenciar', (p) => { p.audio!.mute = e.target.checked; })} />{t('Silenciar')}</label>
          <Btn sm onClick={importAudio}>{t('Substituir…')}</Btn>
        </>}
      </Section>
      <Section title={t('Cores do projeto')} icon="props">
        <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>{project.palette.map((c) => <button key={c} title={t('Tocar para usar como preenchimento; pressão longa remove')} onClick={() => S.set({ toolOpts: { ...S.toolOpts, fill: c, fillOn: true } })} onContextMenu={(e) => { e.preventDefault(); S.mutate('Remover cor', (p) => { p.palette = p.palette.filter((x) => x !== c); }); }} style={{ width: 28, height: 28, background: c, border: '1px solid var(--line)', borderRadius: 3 }} />)}</div>
      </Section>
      <Section title={t('Informação do projeto')} icon="info">
        <Field label={t('Nome')}><input className="inp" value={project.name} onChange={(e) => S.mutate('Renomear projeto', (p) => { p.name = e.target.value; })} /></Field>
        <div className="lbl">{project.width}×{project.height} · {project.fps} fps · {fl.reduce((a, x) => a + x.shot.dur, 0)} {t('quadros')}</div>
        <Field label={t('Autor')}><input className="inp" value={project.meta.author} onChange={(e) => S.mutate('Metadados', (p) => { p.meta.author = e.target.value; })} /></Field>
        <Field label={t('Licença')}><input className="inp" value={project.meta.license} onChange={(e) => S.mutate('Metadados', (p) => { p.meta.license = e.target.value; })} /></Field>
        <Field label={t('Notas')}><textarea className="inp" rows={2} value={project.meta.notes} onChange={(e) => S.mutate('Metadados', (p) => { p.meta.notes = e.target.value; })} /></Field>
      </Section>
    </div>
  );
}

export function charRootOf(shot: any, id: string | undefined): Obj | null {
  let o = id ? objOf(shot, id) : null;
  while (o) { if (o.d.character) return o; o = o.parent ? objOf(shot, o.parent) : null; }
  return null;
}

export function RigPanel() {
  const S = useApp(); const project = S.project!; const shot = shotOf(project, S.shotId); const o = S.sel[0] ? objOf(shot, S.sel[0]) : null;
  const paths = shot.objects.filter((x) => x.type === 'path');
  return (
    <div style={{ overflowY: 'auto', flex: 1 }}>
      <Section title={t('Ferramentas de rig')} open icon="rig">
        <div className="row" style={{ flexWrap: 'wrap' }}>
          <Btn sm icon="bone" onClick={() => S.set({ tool: 'bone' })}>{t('Osso')}</Btn><Btn sm icon="ctrl" onClick={() => S.set({ tool: 'ctrl' })}>{t('Controlador')}</Btn><Btn sm icon="pivot" onClick={() => S.set({ tool: 'pivot' })}>{t('Pivô')}</Btn>
          <label className="row lbl"><input type="checkbox" checked={S.showRig} onChange={(e) => S.set({ showRig: e.target.checked })} />{t('Mostrar ossos')}</label>
        </div>
        <Hint>{t('Osso: arraste do pivô até à ponta. Arraste a ponta de um osso para o rodar (FK). Ligue formas a ossos escolhendo o «pai» abaixo.')}</Hint>
      </Section>
      {o && <Section title={t('Hierarquia pai/filho')} open icon="link">
        <Field label={t('Pai de «{n}»', { n: o.name })}><select className="inp" value={o.parent ?? ''} onChange={(e) => S.mutate('Definir pai', (p) => reparent(shotOf(p, S.shotId), project.fps, S.frame, o.id, e.target.value || null))}><option value="">{t('— raiz —')}</option>{shot.objects.filter((x) => x.id !== o.id && !descendants(shot, o.id).some((d) => d.id === x.id)).map((x) => <option key={x.id} value={x.id}>{x.type === 'bone' ? t('Osso')+' · ' : x.type === 'group' ? t('Grupo')+' · ' : ''}{x.name}</option>)}</select></Field>
        <div className="row"><Btn sm onClick={() => S.mutate('Pivô', (p) => { const x = objOf(shotOf(p, S.shotId), o.id)!; x.p.px = 0; x.p.py = 0; })}>{t('Repor pivô')}</Btn>{o.type === 'bone' && <Num label={t('Compr.')} anim={false} value={o.d.len ?? 50} onChange={(v) => S.mutate('Comprimento do osso', (p) => { objOf(shotOf(p, S.shotId), o.id)!.d.len = Math.max(2, v); })} />}</div>
      </Section>}
      <Section title={t('Cinemática inversa (IK de 2 ossos)')} open icon="ik">
        {shot.ik.map((c) => (
          <div key={c.id} className="row" style={{ gap: 3 }}>
            <input type="checkbox" checked={c.on} onChange={(e) => S.mutate('IK', (p) => { shotOf(p, S.shotId).ik.find((x) => x.id === c.id)!.on = e.target.checked; })} aria-label={t('Ativar IK')} />
            <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} onClick={() => S.set({ sel: [c.target] })}>{c.name}</span>
            <button className="btn sm" onClick={() => S.mutate('IK', (p) => { const x = shotOf(p, S.shotId).ik.find((q) => q.id === c.id)!; x.bend = (x.bend === 1 ? -1 : 1); })}>{t('Dobra')} {c.bend > 0 ? '↺' : '↻'}</button>
            <IBtn icon="trash" sm label={t('Apagar IK')} onClick={() => S.mutate('Apagar IK', (p) => { const sh = shotOf(p, S.shotId); sh.ik = sh.ik.filter((x) => x.id !== c.id); })} />
          </div>
        ))}
        {!shot.ik.length && <div className="lbl">{t('Sem restrições IK neste plano.')}</div>}
        <Btn sm icon="plus" onClick={() => { const [a, b] = S.sel.map((i) => objOf(shot, i)); const bone = [a, b].find((x) => x?.type === 'bone'), ctl = [a, b].find((x) => x?.type === 'ctrl'); const up = bone?.parent ? objOf(shot, bone.parent) : null; if (!bone || !ctl || !up || up.type !== 'bone') { S.toast(t('Selecione o osso INFERIOR (filho de outro osso) e um controlador.'), 'err'); return; } S.mutate('Criar IK', (p) => { addIK(shotOf(p, S.shotId), up.id, bone.id, ctl.id, `IK ${up.name} → ${bone.name}`); }); }}>{t('Criar IK da seleção')}</Btn>
        <Hint>{t('Com IK ativo, a rotação dos dois ossos é calculada para o pé/mão alcançar o controlador; anime o controlador.')}</Hint>
      </Section>
      {o && o.type === 'path' && <Section title={t('Deformação')} icon="morph"><Hint>{t('Sem malha: a deformação faz-se por «chaves de forma» (morph de curvas) nas Propriedades e por controladores.')}</Hint></Section>}
      <Section title={t('Trajetórias')} icon="route"><div className="lbl">{paths.length} {t('caminhos disponíveis; configure «Seguir caminho» nas Propriedades de um objeto.')}</div></Section>
    </div>
  );
}

function applyBodyPose(shot: any, root: Obj, data: Record<string, Record<string, number>>, frame: number) {
  const all = [root, ...descendants(shot, root.id)];
  for (const [role, props] of Object.entries(data)) { const o = all.find((x) => x.role === role); if (!o) continue; for (const [prop, v] of Object.entries(props)) setKey(((shot.tracks[o.id] ??= {})[prop] ??= { k: [] }), frame, v); }
}
export { applyBodyPose };

export function CharsPanel() {
  const S = useApp(); const project = S.project!; const shot = shotOf(project, S.shotId); const root = charRootOf(shot, S.sel[0]);
  const [userMotions, setUserMotions] = useState<MotionPreset[]>([]); const [mp, setMp] = useState('walk'); const [rep, setRep] = useState<'loop' | number>('loop');
  const face = root ? [root, ...descendants(shot, root.id)].find((x) => x.type === 'face') : null;
  useEffect(() => { import('../io/db').then((d) => d.listLib()).then((l) => setUserMotions(l.filter((x) => x.kind === 'motion').map((x) => x.data))); }, []);
  const motions = [...MOTIONS, ...userMotions];
  const at = (): [number, number] => [S.view.x, S.view.y + 140];
  const addChar = (i: number) => { const b = buildCharacter({ ...CHAR_STYLES[i], scale: 1.1 }); let ids: string[] = []; S.mutate('Inserir personagem', (p) => { ids = instantiate(shotOf(p, S.shotId), { id: 'x', kind: 'character', name: '', objects: b.objects, tracks: b.tracks, ik: b.ik, ext: [0, 0, 0, 0], license: '' }, at(), S.focus); }); S.set({ sel: ids }); };
  const lip = async () => {
    if (!face) return S.toast(t('Selecione um personagem com rosto.'), 'err'); const aud = project.audio; if (!aud) return S.toast(t('Importe áudio no painel Projeto primeiro.'), 'err');
    try {
      const buf = await decodeAsset(aud.asset, assetURL(aud.asset)!); const fl = flatShots(project), cur = fl.find((x) => x.shot.id === S.shotId)!, start = aud.offset - cur.start;
      const f0 = Math.max(0, -start), keys = lipSync({ sampleRate: buf.sampleRate, getChannelData: (c: number) => buf.getChannelData(c) }, project.fps, 0, Math.floor(buf.duration * project.fps)).map((k) => ({ ...k, f: k.f + start })).filter((k) => k.f >= 0 && k.f < shot.dur);
      void f0; if (!keys.length) return S.toast(t('O áudio não cobre este plano.'), 'err');
      S.mutate('Lip sync automática', (p) => { const sh = shotOf(p, S.shotId); const tr = ((sh.tracks[face.id] ??= {}).viseme ??= { k: [] }); const lo = keys[0].f, hi = keys[keys.length - 1].f; tr.k = [...tr.k.filter((k) => k.f < lo || k.f > hi), ...keys].sort((a, b) => a.f - b.f); });
      S.toast(t('Lip sync: {n} chaves de boca criadas. Corrija manualmente nos visemas abaixo ou na timeline.', { n: keys.length }), 'ok');
    } catch (e: any) { S.toast(t('Lip sync falhou: ') + e.message, 'err'); }
  };
  const saveChar = async () => { if (!root) return; const all = [root, ...descendants(shot, root.id)]; const it: LibItem = { id: uid('u'), kind: 'character', name: root.name, objects: clone(all).map((o: Obj) => (o.id === root.id ? { ...o, parent: null, p: { ...o.p, x: 0, y: 0 } } : o)), tracks: clone(Object.fromEntries(all.filter((o) => shot.tracks[o.id]).map((o) => [o.id, shot.tracks[o.id]]))), ik: clone(shot.ik.filter((c) => all.some((o) => o.id === c.upper))), ext: [-90, -330, 90, 10], license: 'Criado pelo utilizador', tags: ['personagem'] }; await putLib(it); S.toast(t('Personagem guardado na biblioteca (reutilizável entre projetos).'), 'ok'); };
  return (
    <div style={{ overflowY: 'auto', flex: 1 }}>
      <Section title={t('Criar personagem')} open icon="chars">
        <div className="row" style={{ flexWrap: 'wrap' }}>{CHAR_STYLES.map((s, i) => <Btn key={s.name} sm onClick={() => addChar(i)}>{s.name.split(' ')[0]}</Btn>)}</div>
        <Hint>{t('Modelos editáveis com esqueleto completo: cabeça, tronco, braços, antebraços, mãos, pernas, pés; ombros, cotovelos, pulsos, ancas, joelhos e tornozelos.')}</Hint>
      </Section>
      {!root ? <Empty>{t('Selecione um personagem (ou uma das suas partes) para ver ciclos, poses e lip sync.')}</Empty> : <>
        <Section title={`${t('Personagem')}: ${root.name}`} open icon="chars">
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <Btn sm onClick={() => S.mutate('Inverter', (p) => { const x = objOf(shotOf(p, S.shotId), root.id)!; x.p.scaleX = -x.p.scaleX; })}>{t('Inverter direção')}</Btn>
            <Btn sm onClick={saveChar}>{t('Guardar na biblioteca')}</Btn>
          </div>
          <div className="lbl">{t('IK rápido')}</div>
          <div className="row" style={{ flexWrap: 'wrap' }}>{shot.ik.filter((c) => descendants(shot, root.id).some((d) => d.id === c.upper)).map((c) => <button key={c.id} className={`chip ${c.on ? 'on' : ''}`} onClick={() => S.mutate('IK', (p) => { const x = shotOf(p, S.shotId).ik.find((q) => q.id === c.id)!; x.on = !x.on; })}>{c.name}</button>)}</div>
        </Section>
        <Section title={t('Ciclos e movimentos')} open icon="rig">
          <select className="inp" value={mp} onChange={(e) => setMp(e.target.value)}>{motions.map((m) => <option key={m.id} value={m.id}>{m.name}{m.builtin ? '' : ' ★'} ({m.dur}q)</option>)}</select>
          <Seg value={rep === 'loop' ? 'loop' : 'n'} opts={[['loop', t('Ciclo infinito')], ['n', t('Repetições')]]} onChange={(v) => setRep(v === 'loop' ? 'loop' : 2)} />
          {rep !== 'loop' && <Num label={t('Vezes')} anim={false} dec={0} value={rep} min={1} max={50} onChange={(v) => setRep(Math.max(1, Math.round(v)))} />}
          <Btn pri icon="play" onClick={() => { const m = motions.find((x) => x.id === mp)!; S.mutate('Aplicar movimento', (p) => applyMotion(shotOf(p, S.shotId), root.id, m, S.frame, rep)); S.toast(t('Movimento «{n}» aplicado a partir do quadro {f}.', { n: m.name, f: S.frame + 1 }), 'ok'); }}>{t('Aplicar no quadro atual')}</Btn>
          <Btn sm onClick={async () => { const n = prompt(t('Nome do preset de movimento'), t('Meu movimento')); if (!n) return; const lo = S.range?.[0] ?? 0, hi = S.range?.[1] ?? shot.dur - 1; const m = captureMotion(shot, root.id, n, lo, hi); if (!m) return S.toast(t('Este personagem ainda não tem keyframes para guardar.'), 'err'); await putLib(motionToLib(m)); setUserMotions((u) => [...u, m]); S.toast(t('Movimento guardado como preset (quadros {a}–{b}).', { a: lo + 1, b: hi + 1 }), 'ok'); }}>{t('Guardar animação atual como preset')}</Btn>
        </Section>
        {face && <Section title={t('Expressões e boca')} open icon="face">
          <div className="lbl">{t('Poses faciais (keyframe no quadro atual)')}</div>
          <div className="row" style={{ flexWrap: 'wrap' }}>{Object.keys(FACE_POSES).map((n) => <Btn key={n} sm onClick={() => S.mutate('Pose facial', (p) => applyPose(shotOf(p, S.shotId), face.id, FACE_POSES[n], S.frame))}>{t(n)}</Btn>)}</div>
          <div className="lbl">{t('Visemas (animação de boca manual)')}</div>
          <div className="row" style={{ flexWrap: 'wrap' }}>{VISEMES.map((n, i) => <Btn key={n} sm onClick={() => S.mutate('Visema', (p) => { const sh = shotOf(p, S.shotId); const tr = ((sh.tracks[face.id] ??= {}).viseme ??= { k: [] }); setKey(tr, S.frame, i, 'hold'); })}>{n}</Btn>)}</div>
          <Btn pri icon="audio" onClick={lip}>{t('Lip sync automática (do áudio)')}</Btn>
          <Hint>{t('Analisa a energia e o brilho do áudio importado e cria chaves de visema (hold). Corrija à mão com os botões acima ou arrastando as chaves na timeline.')}</Hint>
          <Btn sm onClick={() => S.mutate('Piscar', (p) => { const sh = shotOf(p, S.shotId); for (const [df, v] of [[0, 1], [2, 0], [4, 1]]) toggleKeyForce(sh, face.id, 'eyeOpen', S.frame + df, v); })}>{t('Piscar (3 chaves)')}</Btn>
        </Section>}
      </>}
    </div>
  );
}
function toggleKeyForce(sh: any, id: string, prop: string, f: number, v: number) { setKey(((sh.tracks[id] ??= {})[prop] ??= { k: [] }), f, v, 'linear'); }
void setProp;
