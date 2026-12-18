import { useEffect, useState } from 'react';
import { useApp } from '../core/store';
import { Btn, Modal } from './widgets';
import { t } from '../i18n';
import { runTests, type TestResult } from '../diag/selftests';
import { errorLog } from '../diag/log';
import { storageKind, storageReport } from '../io/db';
import { smilSupport, videoMimes, webpSupported } from '../io/export';
import { evalShot, flatShots } from '../engine/scene';
import { frameSVG } from '../engine/render';
import { bytesFmt, download } from '../core/util';

const FEATURES: [string, () => boolean][] = [
  ['IndexedDB', () => typeof indexedDB !== 'undefined'], ['OPFS (navigator.storage.getDirectory)', () => !!(navigator.storage && (navigator.storage as any).getDirectory)], ['Cache Storage', () => typeof caches !== 'undefined'],
  ['Service Worker', () => 'serviceWorker' in navigator], ['Web Audio', () => typeof AudioContext !== 'undefined' || typeof (window as any).webkitAudioContext !== 'undefined'], ['MediaRecorder', () => typeof MediaRecorder !== 'undefined'],
  ['canvas.captureStream', () => !!HTMLCanvasElement.prototype.captureStream], ['WebCodecs VideoEncoder', () => typeof (window as any).VideoEncoder !== 'undefined'], ['OffscreenCanvas', () => typeof OffscreenCanvas !== 'undefined'],
  ['Web Workers', () => typeof Worker !== 'undefined'], ['CompressionStream (gzip)', () => typeof CompressionStream !== 'undefined'], ['WebP (canvas)', webpSupported], ['SMIL (SVG animado)', smilSupport],
  ['Pointer Events', () => 'PointerEvent' in window], ['Pressão de caneta (suporte a PointerEvent.pressure)', () => 'PointerEvent' in window], ['Toque múltiplo', () => navigator.maxTouchPoints > 1], ['Vibração', () => 'vibrate' in navigator], ['File System Access API', () => 'showSaveFilePicker' in window],
  ['Armazenamento persistente', () => !!(navigator.storage && navigator.storage.persist)],
];

export function Diagnostics({ onClose }: { onClose: () => void }) {
  const S = useApp(); const [tests, setTests] = useState<TestResult[] | null>(null); const [running, setRunning] = useState(false); const [store, setStore] = useState<any>(null); const [est, setEst] = useState<any>(null); const [kind, setKind] = useState(''); const [perf, setPerf] = useState<any>(null);
  useEffect(() => { storageReport().then(setStore); storageKind().then(setKind); navigator.storage?.estimate?.().then(setEst); }, []);
  const feats = FEATURES.map(([n, f]) => [n, (() => { try { return f(); } catch { return false; } })()] as [string, boolean]);
  const codecs = videoMimes();
  const run = async () => { setRunning(true); setTests([]); const acc: TestResult[] = []; await runTests(undefined, (r) => { acc.push(r); setTests([...acc]); }); setRunning(false); };
  const bench = () => {
    const p = S.project; if (!p) return S.toast(t('Abra um projeto para medir.'), 'err');
    const fl = flatShots(p), sh = S.project!.scenes.flatMap((s) => s.shots).find((x) => x.id === S.shotId)!; void fl;
    const N = 24, t0 = performance.now(); for (let i = 0; i < N; i++) evalShot(sh, Math.floor((i * sh.dur) / N), p.fps); const te = (performance.now() - t0) / N;
    const g0 = flatShots(p).find((x) => x.shot.id === sh.id)!.start; const t1 = performance.now(); let len = 0; for (let i = 0; i < N; i++) len += frameSVG(p, g0 + Math.floor((i * sh.dur) / N), { quality: S.settings.quality }).length; const tr = (performance.now() - t1) / N;
    setPerf({ shot: sh.name, objects: sh.objects.length, evalMs: te.toFixed(2), renderMs: tr.toFixed(2), kb: (len / N / 1024).toFixed(0), fps: Math.min(p.fps, 1000 / (te + tr)).toFixed(0), mode: S.settings.quality });
  };
  const report = () => {
    const nav: any = navigator;
    const r = { app: 'VetorAnima', generated: new Date().toISOString(), browser: navigator.userAgent.replace(/\([^)]*\)/g, '(…)'), cores: nav.hardwareConcurrency, deviceMemoryGB: nav.deviceMemory, touchPoints: nav.maxTouchPoints, online: navigator.onLine, screen: `${screen.width}x${screen.height}@${devicePixelRatio}`, storageBackend: kind, storageEstimate: est, storageUsage: store, features: Object.fromEntries(feats), videoCodecs: codecs, tests: tests ?? 'não executados', performance: perf ?? 'não medido', errors: errorLog.map((e) => ({ t: new Date(e.ts).toISOString(), m: e.msg })), note: 'Não contém conteúdo de projetos nem dados pessoais.' };
    download(new Blob([JSON.stringify(r, null, 2)], { type: 'application/json' }), 'vetoranima-diagnostico.json'); S.toast(t('Relatório técnico exportado.'), 'ok');
  };
  const bad = tests?.filter((x) => !x.ok).length ?? 0;
  return (
    <Modal title={t('Diagnóstico e manutenção')} onClose={onClose} wide footer={<><Btn onClick={report} icon="export">{t('Exportar relatório técnico')}</Btn><Btn pri onClick={onClose}>{t('Fechar')}</Btn></>}>
      <div className="grid gap-4">
        <div><b>{t('Compatibilidade de APIs')}</b><div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(250px,1fr))', gap: 3, marginTop: 4 }}>{feats.map(([n, ok]) => <div key={n} className="row"><span style={{ color: ok ? 'var(--ok)' : 'var(--danger)', width: 14 }}>{ok ? '✓' : '✕'}</span>{t(n)}</div>)}</div></div>
        <div><b>{t('Codecs de gravação de vídeo (MediaRecorder)')}</b>{!codecs.length ? <div className="lbl">{t('MediaRecorder indisponível → a exportação de vídeo usa o pacote PNG + WAV + FFmpeg.')}</div> : codecs.map((c) => <div key={c.mime} className="row lbl"><span style={{ color: c.ok ? 'var(--ok)' : 'var(--danger)', width: 14 }}>{c.ok ? '✓' : '✕'}</span>{c.mime}</div>)}</div>
        <div><b>{t('Armazenamento')}</b><div className="lbl">{t('Motor')}: {kind === 'indexeddb' ? 'IndexedDB (persistente)' : kind} {est && `· ${bytesFmt(est.usage ?? 0)} / ${bytesFmt(est.quota ?? 0)}`}</div>
          {store && Object.entries(store).map(([k, v]: any) => <div key={k} className="lbl">{k}: {v.n} · {bytesFmt(v.bytes)}</div>)}
          <Btn sm onClick={async () => { const ok = await navigator.storage?.persist?.(); S.toast(ok ? t('Armazenamento persistente concedido.') : t('O navegador não concedeu armazenamento persistente.'), ok ? 'ok' : 'info'); }}>{t('Pedir armazenamento persistente')}</Btn></div>
        <div><b>{t('Desempenho')}</b> <Btn sm onClick={bench}>{t('Medir plano atual')}</Btn>{perf && <div className="lbl">{perf.shot}: {perf.objects} {t('objetos')} · {t('avaliação')} {perf.evalMs} ms · {t('renderização SVG')} {perf.renderMs} ms ({perf.kb} KB/quadro, {t('modo')} {perf.mode}) → ≈ {perf.fps} fps {t('máx. teórico de pré-visualização')}</div>}
          <div className="lbl">{t('Última renderização no editor')}: {S.perf.render} ms</div></div>
        <div><b>{t('Testes automáticos do motor')}</b> <Btn sm onClick={run} disabled={running}>{running ? t('A executar…') : t('Executar testes')}</Btn>
          {tests && <div className="lbl" style={{ color: bad ? 'var(--danger)' : 'var(--ok)' }}>{tests.length - bad}/{tests.length} {t('passaram')}</div>}
          {tests?.map((r) => <div key={r.name} className="lbl" style={{ color: r.ok ? undefined : 'var(--danger)' }}>{r.skipped ? '–' : r.ok ? '✓' : '✕'} {r.name} <span style={{ opacity: 0.7 }}>({r.ms.toFixed(0)} ms) {r.msg}</span></div>)}</div>
        <div><b>{t('Erros registados nesta sessão')}</b>{errorLog.length ? errorLog.slice(-10).map((e, i) => <div key={i} className="lbl" style={{ color: 'var(--danger)' }}>{new Date(e.ts).toLocaleTimeString()} {e.msg}</div>) : <div className="lbl">{t('Nenhum.')}</div>}</div>
      </div>
    </Modal>
  );
}
