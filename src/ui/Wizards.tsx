import { useEffect, useRef, useState } from 'react';
import { useApp } from '../core/store';
import { Btn, Field, Modal, Num, Seg, Hint } from './widgets';
import { t } from '../i18n';
import { PRESETS, TEMPLATES, blankProject } from '../content/projects';
import { createFromTemplate, persistNew } from './Manager';
import { bytesFmt, download, uid } from '../core/util';
import { Cancelled, exportNative, exportPNGZip, exportSvgAnimated, exportVideo, exportWebP, nOut, outSize, pickMime, safeName, scopeRange, smilSupport, verifyBlob, videoMimes, webpSupported, type ExportCfg, type Scope } from '../io/export';
import { flatShots, totalFrames } from '../engine/scene';
import { parseProject } from '../io/native';
import { importSVG } from '../io/svgimport';
import { addVersion, clearRecovery, deleteVersion, listProjects, listRecovery, listVersions, saveProject, storageReport, type VersionRec, loadProject } from '../io/db';
import { registerAsset, assetsOf } from '../io/assets';
import { shotOf } from '../core/ops';
import type { Project } from '../core/types';
import DocsModal from './Docs';
import StudyGuide from './StudyGuide';
import { Diagnostics } from './Diagnostics';
import { SettingsModal } from './Settings';
import LibraryPanel from './Library';

export function NewProjectWizard({ onClose }: { onClose: () => void }) {
  const S = useApp(); const [step, setStep] = useState(0); const [name, setName] = useState('Meu projeto'); const [preset, setPreset] = useState('hd'); const [fps, setFps] = useState(24); const [tpl, setTpl] = useState('blank'); const [cat, setCat] = useState('Pessoal'); const [busy, setBusy] = useState(false);
  const create = async () => {
    setBusy(true); await new Promise((r) => setTimeout(r, 20));
    try {
      let p: Project; const pr = PRESETS.find((x) => x.id === preset)!;
      if (tpl === 'blank') p = blankProject(name, pr.w, pr.h, fps, cat); else { p = await createFromTemplate(tpl, name); p.category = cat; }
      await persistNew(p); onClose(); await S.openProject(p);
    } catch (e: any) { S.toast(t('Erro: ') + e.message, 'err'); setBusy(false); }
  };
  return (
    <Modal title={t('Novo projeto')} onClose={onClose} footer={<>{step > 0 && <Btn onClick={() => setStep(step - 1)}>{t('Voltar')}</Btn>}{step < 1 ? <Btn pri onClick={() => setStep(1)}>{t('Seguinte')}</Btn> : <Btn pri onClick={create} disabled={busy || !name.trim()}>{busy ? t('A criar…') : t('Criar projeto')}</Btn>}</>}>
      <div className="lbl" style={{ marginBottom: 8 }}>{t('Passo')} {step + 1}/2</div>
      {step === 0 ? <div className="grid gap-3">
        <Field label={t('Nome')}><input className="inp" value={name} onChange={(e) => setName(e.target.value)} autoFocus /></Field>
        <Field label={t('Categoria')}><input className="inp" value={cat} onChange={(e) => setCat(e.target.value)} /></Field>
        <Field label={t('Formato')}><select className="inp" value={preset} onChange={(e) => setPreset(e.target.value)}>{PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
        <Field label="FPS"><Seg value={fps} opts={[[12, '12'], [24, '24'], [25, '25'], [30, '30']]} onChange={setFps} /></Field>
        <Hint>{t('A resolução e os FPS definem o palco; a exportação a 480p/720p é independente e escala a partir daqui.')}</Hint>
      </div> : <div className="grid gap-2">
        <div className="lbl">{t('Começar de:')}</div>
        {TEMPLATES.map((x) => <label key={x.id} className="row" style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 8, background: tpl === x.id ? 'color-mix(in srgb,var(--accent) 12%,transparent)' : undefined }}><input type="radio" checked={tpl === x.id} onChange={() => setTpl(x.id)} /><div><b>{x.name}</b><div className="lbl">{x.desc}</div></div></label>)}
        <div className="lbl">{t('O formato do modelo escolhido substitui o formato do passo anterior.')}</div>
      </div>}
    </Modal>
  );
}

// ---------- exportação ----------
type Fmt = 'mp4' | 'webm' | 'webp' | 'png' | 'svg' | 'svgdata' | 'native';
export function ExportWizard({ onClose }: { onClose: () => void }) {
  const S = useApp(); const p = S.project!; const [step, setStep] = useState(0);
  const [scope, setScope] = useState<Scope>('shot'); const [fmt, setFmt] = useState<Fmt>('png'); const [height, setHeight] = useState<480 | 720>(480); const [fps, setFps] = useState(Math.min(p.fps, 24)); const [quality, setQuality] = useState<'low' | 'med' | 'high'>('med'); const [audio, setAudio] = useState(!!p.audio); const [trans, setTrans] = useState(true); const [svgStep, setSvgStep] = useState(2);
  const [prog, setProg] = useState({ d: 0, n: 1, msg: '' }); const [res, setRes] = useState<any>(null); const [err, setErr] = useState(''); const abort = useRef<AbortController | null>(null);
  const mp4 = !!pickMime('mp4', false), webm = !!pickMime('webm', false), webp = webpSupported();
  const rng = scopeRange(p, scope, S.shotId); const cfg: ExportCfg = { height, fps, quality, audio, transitions: trans, ...rng };
  const n = nOut(cfg, p), sz = outSize(p, height), est = (n * sz.w * sz.h * 0.2) / 1e6;
  const formats: [Fmt, string, boolean, string][] = [
    ['mp4', 'MP4 (H.264) — gravação em tempo real', mp4, mp4 ? t('Suportado por este navegador.') : t('Indisponível neste navegador → use «Sequência PNG + WAV + manifesto» e o script FFmpeg incluído.')],
    ['webm', 'WebM (VP8/VP9) — gravação em tempo real', webm, webm ? t('Suportado.') : t('Indisponível.')],
    ['webp', 'WebP animado (sem áudio)', webp, webp ? t('Codificação por quadro + multiplexador próprio.') : t('Este navegador não codifica WebP.')],
    ['png', 'Sequência PNG + áudio WAV + manifesto + scripts MP4 (recomendado)', true, t('Exato quadro a quadro; inclui converter.sh/.bat para obter MP4 com FFmpeg.')],
    ['svg', 'SVG animado (SMIL) — plano atual', true, smilSupport() ? t('SMIL suportado neste navegador; outros visualizadores (Inkscape, Illustrator) podem não reproduzir.') : t('SMIL não detetado aqui — o ficheiro funciona em navegadores com SMIL.')],
    ['svgdata', 'SVG estático + dados de animação + leitor HTML — plano atual', true, t('Alternativa interoperável quando o SMIL não é fiável.')],
    ['native', 'Projeto nativo (.vanim) — preserva tudo, editável', true, t('Cópia completa do projeto; o original não é alterado.')],
  ];
  const run = async () => {
    setStep(2); setErr('');setProg({d:0,n,msg:''}); abort.current = new AbortController(); const sig = abort.current.signal;
    // Don't compete with the recorder by repainting the modal on every frame.
    let last=-Infinity;
    const pg = (d: number, nn: number, msg: string) => {
      const now=performance.now();
      if(d===nn||now-last>=125){last=now;setProg({d,n:nn,msg});}
    };
    try {
      let out: { blob: Blob; name: string; details: string[]; skipped?: number }, vk = 'zip';
      const shot = shotOf(p, S.shotId);
      switch (fmt) {
        case 'mp4': case 'webm': out = await exportVideo(p, cfg, fmt, pg, sig); vk = fmt; break;
        case 'webp': out = await exportWebP(p, cfg, pg, sig); vk = 'webp'; break;
        case 'png': out = await exportPNGZip(p, cfg, pg, sig); break;
        case 'svg': out = await exportSvgAnimated(p, shot, 'smil', svgStep); vk = 'svg'; break;
        case 'svgdata': out = await exportSvgAnimated(p, shot, 'data', 1); break;
        default: out = await exportNative(p); vk = 'vanim';
      }
      const v = await verifyBlob(vk, out.blob);
      setRes({ ...out, verify: v, size: out.blob.size, fmt }); setStep(3);
      if (v.ok) download(out.blob, out.name);
    } catch (e: any) { if (e instanceof Cancelled) { setErr(t('Exportação cancelada.')); } else setErr(e.message || String(e)); setStep(3); }
  };
  const mode = S.settings.quality;
  return (
    <Modal title={t('Exportar')} onClose={() => { abort.current?.abort(); onClose(); }} wide footer={step === 0 ? <Btn pri onClick={() => setStep(1)}>{t('Seguinte')}</Btn> : step === 1 ? <><Btn onClick={() => setStep(0)}>{t('Voltar')}</Btn><Btn pri onClick={run} icon="export">{t('Exportar agora')}</Btn></> : step === 2 ? <Btn dan onClick={() => abort.current?.abort()}>{t('Cancelar')}</Btn> : <>{res && <Btn onClick={() => download(res.blob, res.name)} icon="export">{t('Descarregar novamente')}</Btn>}<Btn pri onClick={onClose}>{t('Fechar')}</Btn></>}>
      <div className="lbl" style={{ marginBottom: 6 }}>{t('Passo')} {Math.min(step + 1, 3)}/3 — {[t('O quê e em que formato'), t('Definições'), t('A renderizar…'), t('Resultado')][step]}</div>
      {step === 0 && <div className="grid gap-3">
        <Field label={t('Âmbito')}><Seg value={scope} opts={[['shot', t('Plano atual')], ['scene', t('Cena atual')], ['all', t('Episódio completo')]]} onChange={setScope} /></Field>
        <div className="lbl">{rng.label}: {((rng.g1 - rng.g0) / p.fps).toFixed(1)} s · {rng.g1 - rng.g0} {t('quadros')} ({totalFrames(p)} {t('no projeto')})</div>
        <div className="grid gap-1">{formats.map(([f, l, ok, note]) => <label key={f} className="row" style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 8, opacity: ok ? 1 : 0.6, background: fmt === f ? 'color-mix(in srgb,var(--accent) 12%,transparent)' : undefined, alignItems: 'flex-start' }}><input type="radio" checked={fmt === f} disabled={!ok} onChange={() => setFmt(f)} style={{ marginTop: 3 }} /><div><b>{l}</b><div className="lbl">{note}</div></div></label>)}</div>
        <div className="lbl">{t('Sem exportação em lote: cada exportação produz um único ficheiro/pacote a partir do âmbito escolhido. O projeto original não é alterado.')}</div>
      </div>}
      {step === 1 && <div className="grid gap-3">
        {['mp4', 'webm', 'webp', 'png'].includes(fmt) && <>
          <Field label={t('Resolução')}><Seg value={height} opts={[[480, '480p'], [720, '720p']]} onChange={setHeight} /></Field>
          <Field label="FPS"><Seg value={fps} opts={[[12, '12'], [15, '15'], [24, '24'], [30, '30']]} onChange={setFps} /></Field>
          <Field label={t('Qualidade')}><Seg value={quality} opts={[['low', t('Baixa')], ['med', t('Média')], ['high', t('Alta')]]} onChange={setQuality} /></Field>
          {p.audio && !['webp'].includes(fmt) && <label className="row"><input type="checkbox" checked={audio} onChange={(e) => setAudio(e.target.checked)} />{t('Incluir áudio')}</label>}
          <label className="row"><input type="checkbox" checked={trans} onChange={(e) => setTrans(e.target.checked)} />{t('Incluir transições entre planos')}</label>
          <div className="lbl">{sz.w}×{sz.h} · {n} {t('quadros')} · {(n / fps).toFixed(1)} s{fmt === 'png' ? ` · ~${est.toFixed(0)} MB ${t('(estimativa)')}` : ''}{fmt === 'mp4' || fmt === 'webm' ? ` · ${t('gravação em tempo real: demora ≈')} ${(n / fps).toFixed(0)} s` : ''}</div>
          {fmt === 'png' && (n>1000||est>400) && <div className="lbl" style={{ color: 'var(--warn)' }}>{t('Pacote grande: considere exportar por plano/cena ou usar 480p para poupar memória.')}</div>}
          {(fmt === 'mp4' || fmt === 'webm') && <div className="lbl">{t('Mantenha este separador visível durante a gravação. Se o dispositivo for lento, serão omitidos quadros (será avisado); a sequência PNG é sempre exata.')}</div>}
          {mode !== 'full' && <div className="lbl">{t('A exportação usa sempre qualidade total, independentemente do modo leve de pré-visualização.')}</div>}
        </>}
        {fmt === 'svg' && <><Field label={t('Amostragem')}><Seg value={svgStep} opts={[[1, t('Todos os quadros')], [2, '1/2'], [4, '1/4']]} onChange={setSvgStep} /></Field><div className="lbl">{t('Anima transformações, opacidade e cores sólidas por SMIL. Propriedades não suportadas (forma, efeitos, rosto…) são listadas no fim; o ficheiro é validado como XML.')}</div></>}
        {fmt === 'svgdata' && <div className="lbl">{t('Gera scene.svg, animation.json e player.html (abrir via servidor local).')}</div>}
        {fmt === 'native' && <div className="lbl">{t('Inclui cenas, planos, camadas, rigging, keyframes, câmaras, áudio e ativos num único ficheiro comprimido.')}</div>}
      </div>}
      {step === 2 && <div className="grid gap-2"><div style={{ height: 14, background: 'var(--panel2)', borderRadius: 7, overflow: 'hidden' }}><div style={{ width: `${(prog.d / prog.n) * 100}%`, height: '100%', background: 'var(--accent)', transition: 'width .2s' }} /></div><div className="lbl">{prog.msg || t('A preparar…')} ({Math.round((prog.d / prog.n) * 100)}%)</div></div>}
      {step === 3 && (err ? <div className="grid gap-2"><div style={{ color: 'var(--danger)', fontWeight: 700 }}>✕ {err}</div>
        {(fmt === 'mp4' || fmt === 'webm' || fmt === 'webp') && <div className="lbl">{t('Alternativa funcional: volte atrás e escolha «Sequência PNG + WAV + manifesto + scripts». Inclui um comando FFmpeg pronto para gerar o MP4.')}</div>}<Btn onClick={() => { setErr(''); setStep(1); }}>{t('Voltar às definições')}</Btn></div>
        : res && <div className="grid gap-2">
          <div style={{ fontWeight: 700, color: res.verify.ok ? 'var(--ok)' : 'var(--danger)' }}>{res.verify.ok ? '✓' : '✕'} {res.name} — {bytesFmt(res.size)}</div>
          <div className="lbl">{res.verify.msg}</div>
          {res.details.map((d: string, i: number) => <div key={i} className="lbl">• {d}</div>)}
          {res.fmt === 'png' && <div className="docs"><h3>{t('Converter para MP4')}</h3><p>{t('Descompacte o ZIP e execute')} <code>converter.sh</code> / <code>converter.bat</code> ({t('requer FFmpeg')}). {t('Comando manual')}: <code>ffmpeg -framerate {fps} -i frames/frame_%06d.png -i audio.wav -c:v libx264 -pix_fmt yuv420p -c:a aac -shortest saida.mp4</code></p></div>}
          {!res.verify.ok && <div className="lbl" style={{ color: 'var(--danger)' }}>{t('O ficheiro não passou na verificação e NÃO foi descarregado automaticamente.')}</div>}
        </div>)}
    </Modal>
  );
}

// ---------- importação ----------
export function ImportWizard({ onClose, arg }: { onClose: () => void; arg?: any }) {
  const S = useApp(); const [step, setStep] = useState(arg?.text ? 1 : 0); const [info, setInfo] = useState<any>(arg?.text ? { kind: 'svg', text: arg.text, name: arg.name } : null); const [err, setErr] = useState(''); const [fit, setFit] = useState(true); const [busy, setBusy] = useState(false);
  useEffect(() => { if (arg?.text) analyze(arg.text, arg.name); /* eslint-disable-next-line */ }, []);
  const analyze = (text: string, name: string) => { try { const r = importSVG(text, name); setInfo({ kind: 'svg', name, text, r }); setStep(1); } catch (e: any) { setErr(e.message); setStep(0); } };
  const pick = () => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = '.svg,.vanim,.json,image/svg+xml'; i.onchange = async () => {
      const f = i.files?.[0]; if (!f) return; setErr('');
      try {
        const buf = await f.arrayBuffer(); const head = new Uint8Array(buf.slice(0, 2));
        if (f.name.toLowerCase().endsWith('.svg') || new TextDecoder().decode(buf.slice(0, 400)).includes('<svg')) analyze(new TextDecoder().decode(buf), f.name);
        else if (head[0] === 0x1f || head[0] === 0x7b) { const r = await parseProject(buf); setInfo({ kind: 'native', name: f.name, ...r }); setStep(1); } else throw new Error(t('Formato não reconhecido. Suportados: SVG e projetos .vanim. Para outros formatos (PSD, AI, PDF) exporte primeiro para SVG no programa de origem.'));
      } catch (e: any) { setErr(e.message); }
    }; i.click();
  };
  const finish = async (mode: 'insert' | 'new') => {
    setBusy(true);
    try {
      if(mode==='new' && S.dirty){
        await S.saveNow();
        if(useApp.getState().dirty)throw new Error(t('Guarde as alterações do projeto antes de abrir outro.'));
      }
      if (info.kind === 'svg') {
        const r = info.r; const W = S.project?.width ?? 1280, H = S.project?.height ?? 720; const s = fit ? Math.min(1, (W * 0.85) / r.width, (H * 0.85) / r.height) : 1;
        const c = r.objects[0]; c.p.scaleX = c.p.scaleY = s; c.p.x = (W - r.width * s) / 2 + c.p.x * s; c.p.y = (H - r.height * s) / 2 + c.p.y * s;
        for (const a of r.assets) registerAsset({ meta: { id: a.id, name: a.name, kind: 'image', mime: a.mime, size: Math.round(a.data.length * 0.75) }, data: a.data });
        if (mode === 'new' || !S.project) { const pr = blankProject(info.name.replace(/\.svg$/i, ''), Math.round(r.width), Math.round(r.height), 24, 'Importados'); pr.scenes[0].shots[0].objects = r.objects; r.assets.forEach((a: any) => (pr.assets[a.id] = { id: a.id, name: a.name, kind: 'image', mime: a.mime, size: 0 })); await persistNew(pr); onClose(); await S.openProject(pr); return; }
        S.mutate('Importar SVG', (p) => { const sh = shotOf(p, S.shotId); sh.objects.push(...r.objects); for (const a of r.assets) p.assets[a.id] = { id: a.id, name: a.name, kind: 'image', mime: a.mime, size: 0 }; });
        S.set({ sel: [c.id] }); S.toast(t('SVG importado com {n} elementos (grupos, caminhos e cores preservados).', { n: r.count }), 'ok'); onClose();
      } else {
        const { doc } = info; const p: Project = doc.project; p.id = uid('p'); p.name = p.name + (mode === 'new' ? '' : ''); for (const a of Object.values(doc.assets) as any[]) registerAsset(a);
        await persistNew(p); onClose(); await S.openProject(p); S.toast(t('Projeto importado.'), 'ok');
      }
    } catch (e: any) { setErr(e.message); setBusy(false); }
  };
  return (
    <Modal title={t('Importar')} onClose={onClose} footer={step === 1 ? <>{info?.kind === 'svg' ? <>{S.project && <Btn pri onClick={() => finish('insert')} disabled={busy}>{t('Inserir no plano atual')}</Btn>}<Btn pri={!S.project} onClick={() => finish('new')} disabled={busy}>{t('Criar novo projeto')}</Btn></> : <Btn pri onClick={() => finish('new')} disabled={busy}>{t('Abrir como novo projeto')}</Btn>}</> : undefined}>
      {step === 0 && <div className="grid gap-3"><Btn pri icon="import" onClick={pick}>{t('Escolher ficheiro…')}</Btn>
        {err && <div style={{ color: 'var(--danger)' }}>✕ {err}</div>}
        <div className="docs"><h3>{t('Formatos')}</h3><ul><li><b>SVG</b>: {t('preserva grupos, caminhos (incl. arcos e curvas), cores, gradientes simples, transformações, texto e imagens incorporadas.')}</li><li><b>.vanim</b>: {t('projeto nativo completo.')}</li><li>{t('Outros formatos: converta para SVG (p. ex. Inkscape: Ficheiro → Guardar como) — processo de conversão documentado no manual.')}</li></ul></div></div>}
      {step === 1 && info && <div className="grid gap-2">
        <b>{info.name}</b>
        {info.kind === 'svg' ? <><div className="lbl">{info.r.count} {t('elementos')} · {Math.round(info.r.width)}×{Math.round(info.r.height)} · {info.r.assets.length} {t('imagens')}</div><label className="row"><input type="checkbox" checked={fit} onChange={(e) => setFit(e.target.checked)} />{t('Ajustar ao palco (85%)')}</label>
          {info.r.warnings.length > 0 ? <div style={{ border: '1px solid var(--warn)', borderRadius: 4, padding: 8 }}><b style={{ color: 'var(--warn)' }}>{t('Avisos de importação')} ({info.r.warnings.length})</b>{info.r.warnings.map((w: string, i: number) => <div key={i} className="lbl">• {w}</div>)}</div> : <div className="lbl" style={{ color: 'var(--ok)' }}>✓ {t('Sem avisos: todos os elementos foram convertidos.')}</div>}</>
          : <><div className="lbl">{info.doc.project.name} · {info.doc.project.scenes.length} {t('cenas')} · v{info.doc.version} · {info.compressed ? t('comprimido') : t('sem compressão')}</div>
            {info.issues.length > 0 ? <div style={{ border: '1px solid var(--warn)', borderRadius: 4, padding: 8 }}><b style={{ color: 'var(--warn)' }}>{t('Problemas reparados')}</b>{info.issues.map((w: string, i: number) => <div key={i} className="lbl">• {w}</div>)}</div> : <div className="lbl" style={{ color: 'var(--ok)' }}>✓ {t('Ficheiro válido.')}</div>}</>}
        {err && <div style={{ color: 'var(--danger)' }}>✕ {err}</div>}
      </div>}
    </Modal>
  );
}

// ---------- recuperação / versões ----------
export function RecoveryWizard({ onClose, arg }: { onClose: () => void; arg?: any }) {
  const S = useApp(); const [recs, setRecs] = useState<any[]>([]); const [metas, setMetas] = useState<any[]>([]); const [pid, setPid] = useState<string>(arg?.id ?? S.project?.id ?? ''); const [vers, setVers] = useState<VersionRec[]>([]); const [rep, setRep] = useState<any>(null);
  const load = async () => { setRecs(await listRecovery()); setMetas(await listProjects()); setRep(await storageReport()); };
  useEffect(() => { load(); }, []);
  useEffect(() => { if (pid) listVersions(pid).then(setVers); }, [pid]);
  const openProject = async (p: Project) => { await persistNew(p); onClose(); await S.openProject(p); };
  const restoreVersion = async (v: VersionRec) => {
    if (!confirm(t('Restaurar a versão «{l}»? A versão atual é guardada primeiro como ponto de restauro.', { l: v.label }))) return;
    const cur = S.project && S.project.id === pid ? S.project : await loadProject(pid); if (cur) await addVersion(cur, 'Antes de restaurar', false);
    const p: Project = JSON.parse(JSON.stringify(v.project)); await saveProject(p); onClose(); await S.openProject(p); S.toast(t('Versão restaurada.'), 'ok');
  };
  return (
    <Modal title={t('Recuperação e versões')} onClose={onClose} wide>
      <div className="grid gap-4">
        <div><b>{t('1 · Sessões não guardadas (recuperação automática)')}</b>
          {!recs.length && <div className="lbl">{t('Nenhuma. O auto-guardado grava um instantâneo 1,5 s após cada alteração.')}</div>}
          {recs.map((r) => { const m = metas.find((x) => x.id === r.id); return <div key={r.id} className="row" style={{ border: '1px solid var(--line)', borderRadius: 4, padding: 6, margin: '4px 0' }}><div style={{ flex: 1 }}><b>{r.project.name}</b><div className="lbl">{t('Instantâneo de')} {new Date(r.ts).toLocaleString()} {m && r.ts <= m.modified ? '· ' + t('já guardado') : '· ' + t('mais recente que o guardado')}</div></div><Btn sm pri onClick={() => openProject(JSON.parse(JSON.stringify(r.project)))}>{t('Recuperar')}</Btn><Btn sm dan onClick={async () => { await clearRecovery(r.id); load(); }}>{t('Descartar')}</Btn></div>; })}</div>
        <div><b>{t('2 · Pontos de restauro')}</b>
          <div className="row" style={{ margin: '6px 0' }}><select className="inp" value={pid} onChange={(e) => setPid(e.target.value)}><option value="">{t('— escolha o projeto —')}</option>{metas.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select>
            {S.project && S.project.id === pid && <Btn sm icon="save" onClick={async () => { const l = prompt(t('Nome do ponto de restauro'), t('Ponto manual')); if (l) { await addVersion(S.project!, l, false); listVersions(pid).then(setVers); load(); } }}>{t('Criar agora')}</Btn>}</div>
          {vers.map((v) => <div key={v.key} className="row" style={{ borderBottom: '1px solid var(--line)', padding: 4 }}><div style={{ flex: 1 }}><b>{v.label}</b> {v.auto && <span className="chip">auto</span>}<div className="lbl">{new Date(v.ts).toLocaleString()} · {bytesFmt(v.size)}</div></div><Btn sm onClick={() => restoreVersion(v)}>{t('Restaurar')}</Btn><Btn sm dan onClick={async () => { await deleteVersion(v.key); listVersions(pid).then(setVers); load(); }}>{t('Apagar')}</Btn></div>)}
          {pid && !vers.length && <div className="lbl">{t('Sem versões para este projeto.')}</div>}</div>
        <div><b>{t('3 · Armazenamento (controlo do utilizador)')}</b>
          {rep && <table className="docs" style={{ width: '100%' }}><tbody>{Object.entries(rep).map(([k, v]: any) => <tr key={k}><td>{{ projects: t('Projetos'), meta: t('Índice'), assets: t('Ativos (áudio/imagem)'), versions: t('Versões'), recovery: t('Recuperação'), library: t('Biblioteca do utilizador') }[k as string] ?? k}</td><td>{v.n}</td><td>{bytesFmt(v.bytes)}</td></tr>)}</tbody></table>}
          <div className="row" style={{ marginTop: 6 }}><Btn sm dan onClick={async () => { if (!confirm(t('Apagar TODAS as versões automáticas de todos os projetos?'))) return; for (const m of metas) for (const v of await listVersions(m.id)) if (v.auto) await deleteVersion(v.key); load(); if (pid) listVersions(pid).then(setVers); }}>{t('Apagar versões automáticas')}</Btn></div></div>
      </div>
    </Modal>
  );
}

export function Dialogs() {
  const S = useApp(); const d = S.dialog; const close = () => S.openDialog(null);
  if (!d) return null;
  if (d === 'new') return <NewProjectWizard onClose={close} />;
  if (d === 'export' && S.project) return <ExportWizard onClose={close} />;
  if (d === 'import' || d === 'import-svg') return <ImportWizard onClose={close} arg={S.dialogArg} />;
  if (d === 'recover') return <RecoveryWizard onClose={close} arg={S.dialogArg} />;
  if (d === 'docs') return <DocsModal onClose={close} />;
  if (d === 'study' && S.project) return <StudyGuide />;
  if (d === 'diag') return <Diagnostics onClose={close} />;
  if (d === 'settings') return <SettingsModal onClose={close} />;
  if (d === 'library') return <Modal title={t('Biblioteca')} onClose={close} wide><div style={{ height: '62dvh', display: 'flex', flexDirection: 'column' }}><LibraryPanel /></div></Modal>;
  return null;
}
void [Num, flatShots, assetsOf, safeName, videoMimes];
