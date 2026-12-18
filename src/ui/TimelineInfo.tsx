// Aba «Construção»: explica como o objeto/plano foi montado e o que está aplicado — sem precisar abrir painéis um a um.
import type { ReactNode } from 'react';
import { useApp } from '../core/store';
import { Section } from './widgets';
import { Ic } from './Icons';
import { t } from '../i18n';
import { objOf, shotOf } from '../core/ops';
import { descendants } from '../engine/scene';
import { INTERP_META, TYPE_ICON, TYPE_NAME, ancestorsOf, fmtVal, orderedProps, propLabel } from './tlModel';
import type { Obj, Shot } from '../core/types';

const Fact = ({ k, children }: { k: string; children: ReactNode }) => (
  <div className="row" style={{ alignItems: 'flex-start', gap: 8, fontSize: 12 }}><span className="lbl" style={{ width: 92, flex: 'none' }}>{k}</span><span style={{ flex: 1, minWidth: 0, wordBreak: 'break-word' }}>{children}</span></div>
);
const Swatch = ({ c }: { c: string }) => <span style={{ display: 'inline-block', width: 14, height: 14, borderRadius: 3, background: c, border: '1px solid var(--line)', verticalAlign: '-3px', marginRight: 5 }} />;
const lines = (shot: Shot, id: string) => orderedProps(shot.tracks[id]).map((p) => ({ p, tr: shot.tracks[id][p] }));

export default function TimelineInfo() {
  const project = useApp((s) => s.project)!, shotId = useApp((s) => s.shotId), sel = useApp((s) => s.sel);
  const shot = shotOf(project, shotId), o = sel.length ? objOf(shot, sel[0]) : undefined;
  return (
    <div style={{ flex: 1, minHeight: 0, overflow: 'auto', touchAction: 'pan-y' }}>
      {o ? <ObjectInfo o={o} shot={shot} extra={sel.length - 1} /> : <ShotInfo shot={shot} />}
      <History />
      <Legend />
    </div>
  );
}

function ObjectInfo({ o, shot, extra }: { o: Obj; shot: Shot; extra: number }) {
  const S = useApp.getState(); const shotId = shot.id;
  const anc = ancestorsOf(shot, o.id).reverse().map((id) => objOf(shot, id)!).filter(Boolean);
  const kids = shot.objects.filter((x) => x.parent === o.id), desc = descendants(shot, o.id);
  const tracks = lines(shot, o.id);
  const descAnim = desc.filter((d) => Object.keys(shot.tracks[d.id] || {}).length), descKeys = descAnim.reduce((n, d) => n + Object.values(shot.tracks[d.id]).reduce((m, tr) => m + tr.k.length, 0), 0);
  const ik = shot.ik.filter((c) => c.upper === o.id || c.lower === o.id || c.target === o.id);
  const fx = (['blur', 'shadow', 'glow', 'distort'] as const).filter((k) => typeof o.p[k] === 'number' && o.p[k] > 0);
  const move = (dir: 1 | -1) => S.mutate('Reordenar camada', (p) => { const sh = shotOf(p, shotId); const i2 = sh.objects.findIndex((x) => x.id === o.id); const sib = sh.objects.map((x, ix) => ({ x, ix })).filter((q) => q.x.parent === o.parent); const pos = sib.findIndex((q) => q.ix === i2); const tgt = sib[pos + dir]; if (tgt) [sh.objects[i2], sh.objects[tgt.ix]] = [sh.objects[tgt.ix], sh.objects[i2]]; });
  const edit = (label: string, fn: (ob: Obj) => void) => S.mutate(label, (p) => { const ob = objOf(shotOf(p, shotId), o.id); if (ob) fn(ob); });
  const goKey = (prop: string) => { const tr = shot.tracks[o.id][prop]; S.set({ keySel: [{ id: o.id, prop, f: tr.k[0].f }], tlTab: 'layers', tlFilter: 'sel' }); S.setFrame(tr.k[0].f); };
  const parent = o.parent ? objOf(shot, o.parent) : null;
  return (
    <>
      <div style={{ padding: '8px 10px', borderBottom: '1px solid var(--line)', background: 'var(--panel2)' }}>
        <div className="row" style={{ gap: 8 }}>
          <Ic n={TYPE_ICON[o.type]} s={22} />
          <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontWeight: 700, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{o.name}</div><div className="lbl">{t(TYPE_NAME[o.type] ?? o.type)}{o.role ? ` · ${t('papel')}: ${o.role}` : ''}{extra > 0 ? ` · +${extra} ${t('selecionados')}` : ''}</div></div>
        </div>
        <div className="row" style={{ marginTop: 6, flexWrap: 'wrap', gap: 4 }}>
          <button className="btn sm" onClick={() => move(1)} title={t('Mover para cima na pilha de desenho')}><Ic n="up" s={14} />{t('Subir')}</button>
          <button className="btn sm" onClick={() => move(-1)}><Ic n="down" s={14} />{t('Descer')}</button>
          <button className={`btn sm ${o.visible ? '' : 'pri'}`} onClick={() => edit('Visibilidade', (ob) => { ob.visible = !ob.visible; })}><Ic n={o.visible ? 'eye' : 'eyeoff'} s={14} />{o.visible ? t('Visível') : t('Oculto')}</button>
          <button className={`btn sm ${o.locked ? 'pri' : ''}`} onClick={() => edit('Bloquear', (ob) => { ob.locked = !ob.locked; })}><Ic n={o.locked ? 'lock' : 'unlock'} s={14} />{o.locked ? t('Bloqueado') : t('Livre')}</button>
          {parent && <button className="btn sm" onClick={() => S.select([parent.id])}><Ic n="up" s={14} />{t('Pai')}</button>}
        </div>
      </div>

      <Section title={t('Hierarquia')} icon="layers" open>
        <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>
          {anc.map((a) => <button key={a.id} className="chip" onClick={() => S.select([a.id])}><Ic n={TYPE_ICON[a.type]} s={12} />&nbsp;{a.name}</button>)}
          <span className="chip on">{o.name}</span>
        </div>
        <Fact k={t('Filhos')}>{kids.length ? `${kids.length} ${t('diretos')} · ${desc.length} ${t('no total')}` : t('nenhum')}</Fact>
        {desc.length > 0 && <Fact k={t('Animação nos filhos')}>{descAnim.length ? t('{n} camadas animadas · {m} chaves', { n: descAnim.length, m: descKeys }) : t('nenhuma')}</Fact>}
        {kids.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>{kids.slice(0, 24).map((k) => <button key={k.id} className="chip" onClick={() => S.select([k.id])}>{k.name}</button>)}{kids.length > 24 && <span className="lbl">+{kids.length - 24}</span>}</div>}
      </Section>

      <Section title={`${t('Animação aplicada')} (${tracks.length})`} icon="key" open>
        {!tracks.length && <div className="lbl">{t('Esta camada é estática: nenhuma propriedade tem chaves. Use «Criar chave de pose» ou ative «Auto» e mova-a noutro quadro.')}</div>}
        {tracks.map(({ p, tr }) => {
          const used = [...new Set(tr.k.map((k) => k.i))];
          return (
            <button key={p} className="btn" style={{ height: 'auto', minHeight: 44, padding: '5px 8px', display: 'block', textAlign: 'left', whiteSpace: 'normal' }} onClick={() => goKey(p)}>
              <div className="row" style={{ gap: 6 }}><b style={{ flex: 1, fontSize: 12.5 }}>{propLabel(p)}</b>
                {tr.cycle && tr.cycle !== 'none' && <span className="chip" style={{ height: 20, borderColor: 'var(--c-rig)' }}><Ic n="loop" s={11} />&nbsp;{tr.cycle === 'loop' ? t('ciclo') : t('vai-e-vem')}</span>}
                {tr.expr && <span className="chip" style={{ height: 20, borderColor: 'var(--c-cam)' }}>ƒ</span>}
              </div>
              <div className="lbl" style={{ marginTop: 2 }}>{t('{n} chaves · quadros {a}–{b}', { n: tr.k.length, a: tr.k[0].f + 1, b: tr.k[tr.k.length - 1].f + 1 })} · {fmtVal(tr.k[0].v)} → {fmtVal(tr.k[tr.k.length - 1].v)}</div>
              <div className="row" style={{ flexWrap: 'wrap', gap: 4, marginTop: 3 }}>{used.map((i) => <span key={i} className="chip" style={{ height: 20, borderColor: INTERP_META[i].color, borderWidth: 2 }}>{t(INTERP_META[i].label)}</span>)}</div>
              {tr.expr && <div style={{ fontFamily: 'ui-monospace,monospace', fontSize: 11, marginTop: 3, color: 'var(--c-cam)' }}>{tr.expr}</div>}
            </button>
          );
        })}
      </Section>

      <Section title={t('Aspeto e dados')} icon="props" open>
        {typeof o.p.fill === 'string' && <Fact k={t('Preenchimento')}><Swatch c={o.p.fill} />{o.p.fill}{shot.tracks[o.id]?.fill ? ` (${t('animado')})` : ''}</Fact>}
        {typeof o.p.stroke === 'string' && <Fact k={t('Contorno')}><Swatch c={o.p.stroke} />{o.p.stroke}{typeof o.p.strokeWidth === 'number' ? ` · ${fmtVal(o.p.strokeWidth)} px` : ''}</Fact>}
        <Fact k={t('Posição')}>x {fmtVal(o.p.x ?? 0)} · y {fmtVal(o.p.y ?? 0)} · {t('rot.')} {fmtVal(o.p.rotation ?? 0)}°</Fact>
        {typeof o.p.opacity === 'number' && o.p.opacity < 1 && <Fact k={t('Opacidade')}>{Math.round(o.p.opacity * 100)}%</Fact>}
        {o.blend && o.blend !== 'normal' && <Fact k={t('Mistura')}>{o.blend}</Fact>}
        {fx.length > 0 && <Fact k={t('Efeitos')}>{fx.map((k) => `${propLabel(k)} ${fmtVal(o.p[k])}`).join(' · ')}</Fact>}
        {o.d.character && <Fact k={t('Personagem')}>{t('gerado com rig completo')}{o.d.style?.name ? ` · ${o.d.style.name}` : ''}</Fact>}
        {o.type === 'bone' && <Fact k={t('Osso')}>{t('comprimento')} {fmtVal(o.d.len ?? 0)}</Fact>}
        {o.d.follow && <Fact k={t('Trajetória')}>{t('segue')} «{objOf(shot, o.d.follow)?.name ?? '?'}»</Fact>}
        {o.d.text?.onPath && <Fact k={t('Texto')}>{t('sobre a trajetória')} «{objOf(shot, o.d.text.onPath)?.name ?? '?'}»</Fact>}
        {o.d.pathData && <Fact k={t('Caminho')}>{o.d.pathData.n?.length ?? 0} {t('nós')}</Fact>}
      </Section>

      {ik.length > 0 && <Section title={`${t('Rig · restrições IK')} (${ik.length})`} icon="ik" open>
        {ik.map((c) => <div key={c.id} className="row" style={{ gap: 6, fontSize: 12 }}>
          <span style={{ flex: 1 }}><b>{c.name}</b><br /><span className="lbl">{objOf(shot, c.upper)?.name} → {objOf(shot, c.lower)?.name} ⟶ {objOf(shot, c.target)?.name} · {o.id === c.target ? t('é o alvo') : o.id === c.upper ? t('osso superior') : t('osso inferior')}</span></span>
          <button className={`btn sm ${c.on ? 'pri' : ''}`} onClick={() => S.mutate('IK', (p) => { const k = shotOf(p, shotId).ik.find((x) => x.id === c.id); if (k) k.on = !k.on; })}>{c.on ? t('Ligado') : t('Desligado')}</button>
        </div>)}
      </Section>}
    </>
  );
}

function ShotInfo({ shot }: { shot: Shot }) {
  const S = useApp.getState(); const project = useApp((s) => s.project)!;
  const by: Record<string, number> = {}; for (const o of shot.objects) by[o.type] = (by[o.type] ?? 0) + 1;
  let tracks = 0, keys = 0, cyc = 0, expr = 0, animObjs = 0;
  for (const [id, tm] of Object.entries(shot.tracks)) { const ps = Object.values(tm); if (!ps.length) continue; if (id !== 'camera') animObjs++; for (const tr of ps) { tracks++; keys += tr.k.length; if (tr.cycle && tr.cycle !== 'none') cyc++; if (tr.expr) expr++; } }
  const cam = shot.tracks.camera && Object.keys(shot.tracks.camera).length;
  return (
    <>
      <Section title={`${t('Plano')} · ${shot.name}`} icon="film" open>
        <Fact k={t('Duração')}>{shot.dur} {t('quadros')} · {(shot.dur / project.fps).toFixed(2)} s · {project.fps} fps · {project.width}×{project.height}</Fact>
        <Fact k={t('Camadas')}>{shot.objects.length} — {Object.entries(by).map(([k, n]) => `${n} ${t(TYPE_NAME[k] ?? k).toLowerCase()}`).join(', ') || t('vazio')}</Fact>
        <Fact k={t('Animação')}>{animObjs} {t('camadas animadas')} · {tracks} {t('propriedades')} · {keys} {t('chaves')}{cyc ? ` · ${cyc} ${t('com ciclo')}` : ''}{expr ? ` · ${expr} ${t('com expressão')}` : ''}</Fact>
        <Fact k={t('Câmara')}>{cam ? t('animada ({n} propriedades)', { n: cam }) : t('fixa')}</Fact>
        <Fact k={t('Rig')}>{shot.ik.length ? `${shot.ik.length} ${t('restrições IK')} (${shot.ik.filter((c) => c.on).length} ${t('ligadas')})` : t('sem IK')}{by.bone ? ` · ${by.bone} ${t('ossos')}` : ''}{by.ctrl ? ` · ${by.ctrl} ${t('controladores')}` : ''}</Fact>
        <Fact k={t('Transição de entrada')}>{shot.trIn.type === 'cut' ? t('corte seco') : `${shot.trIn.type} · ${shot.trIn.dur} ${t('quadros')}`}</Fact>
        <Fact k={t('Áudio')}>{project.audio ? `${project.audio.name}${project.audio.mute ? ' (' + t('mudo') + ')' : ''}` : t('sem áudio')}</Fact>
        {shot.markers.length > 0 && <div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>{shot.markers.map((m) => <button key={m.f} className="chip" style={{ borderColor: 'var(--warn)' }} onClick={() => S.setFrame(m.f)}><Ic n="flag" s={12} />&nbsp;{m.name} · q{m.f + 1}</button>)}</div>}
        <div className="lbl" style={{ lineHeight: 1.4 }}>{t('Selecione uma camada (no palco ou na lista) para ver aqui a hierarquia, as chaves e o que foi aplicado a ela.')}</div>
      </Section>
    </>
  );
}

function History() {
  const labels = useApp((s) => s.labels), redoN = useApp((s) => s.redo.length), project = useApp((s) => s.project)!; const S = useApp.getState();
  const items = [...labels].reverse().slice(0, 60);
  return (
    <Section title={`${t('Histórico de ações')} (${labels.length})`} icon="hist" open={false}>
      <div className="lbl" style={{ lineHeight: 1.4 }}>{t('Tudo o que foi feito nesta sessão, da mais recente para a mais antiga. Toque numa ação para voltar a esse ponto (dá para refazer).')}</div>
      <div className="row" style={{ gap: 4, flexWrap: 'wrap' }}>
        <button className="btn sm" onClick={() => S.openDialog('recover', { id: project.id })}><Ic n="folder" s={14} />{t('Versões guardadas…')}</button>
        {redoN > 0 && <button className="btn sm" onClick={() => { for (let i = 0; i < redoN; i++) useApp.getState().doRedo(); }}>{t('Refazer tudo ({n})', { n: redoN })}</button>}
      </div>
      <div style={{ display: 'grid', gap: 2 }}>
        <div className="row" style={{ fontSize: 12, padding: '5px 6px', background: 'color-mix(in srgb,var(--accent) 14%,transparent)', borderRadius: 4 }}><Ic n="check" s={13} /><b>{t('Estado atual')}</b></div>
        {items.map((l, i) => (
          <button key={i} className="row" style={{ fontSize: 12, padding: '0 6px', minHeight: 34, border: 0, borderBottom: '1px solid var(--line)', background: 'transparent', textAlign: 'left' }} onClick={() => { for (let k = 0; k <= i; k++) useApp.getState().doUndo(); S.toast(t('Voltou antes de «{a}».', { a: t(l) })); }} title={t('Desfaz esta ação e as mais recentes')}>
            <span className="lbl" style={{ width: 26, flex: 'none' }}>{labels.length - i}</span><span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{t(l)}</span><Ic n="undo" s={13} />
          </button>
        ))}
        {!items.length && <div className="lbl">{t('Ainda não há ações nesta sessão.')}</div>}
      </div>
    </Section>
  );
}

function Legend() {
  return (
    <Section title={t('Legenda da timeline')} icon="help" open={false}>
      <div style={{ display: 'grid', gap: 5, fontSize: 12 }}>
        <div className="row"><svg width="22" height="16"><path d="M11 2l7 6-7 6-7-6z" fill="var(--ink)" stroke="var(--panel)" /></svg>{t('Linha de camada: há chaves nesse quadro (soma de todas as propriedades).')}</div>
        <div className="row"><svg width="22" height="16"><path d="M11 2l7 6-7 6-7-6z" fill="var(--panel)" stroke="var(--ink)" strokeWidth="1.5" /></svg>{t('Losango vazado: a chave é de uma camada filha (a camada está recolhida).')}</div>
        {(Object.keys(INTERP_META) as (keyof typeof INTERP_META)[]).map((i) => <div key={i} className="row"><svg width="22" height="16">{i === 'hold' ? <path d="M4 3h14v10H4z" fill={INTERP_META[i].color} /> : <path d="M11 2l7 6-7 6-7-6z" fill={INTERP_META[i].color} />}</svg><b style={{ width: 74 }}>{t(INTERP_META[i].label)}</b><span className="lbl">{t(INTERP_META[i].hint)}</span></div>)}
        <div className="row"><svg width="22" height="16"><path d="M11 2l7 6-7 6-7-6z" fill="var(--accent)" stroke="#fff" strokeWidth="2" /></svg>{t('Chave selecionada (toque e arraste para mover).')}</div>
        <div className="row"><svg width="22" height="16"><line x1="1" x2="21" y1="8" y2="8" stroke="var(--c-rig)" strokeWidth="3" strokeDasharray="5 3" /></svg>{t('Tracejado colorido depois da última chave: a propriedade repete (ciclo).')}</div>
        <div className="row"><svg width="22" height="16"><line x1="1" x2="21" y1="8" y2="8" stroke="var(--mute)" strokeWidth="2" strokeDasharray="2 5" /></svg>{t('Pontilhado cinza: camada estática (sem animação).')}</div>
        <div className="row"><b style={{ width: 22, textAlign: 'center', color: 'var(--c-cam)' }}>ƒ</b>{t('A propriedade tem uma expressão matemática.')}</div>
      </div>
    </Section>
  );
}
