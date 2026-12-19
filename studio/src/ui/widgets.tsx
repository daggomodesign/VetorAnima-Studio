import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Ic } from './Icons';
import { t } from '../i18n';
import { PALETTES, hex2rgb, hsl2hex, normColor, rgb2hex, rgb2hsl } from '../engine/color';
import { useApp } from '../core/store';

export function IBtn({ icon, label, on, onClick, fam, sm, dot, disabled, onLong, className, title }: { icon: string; label?: string; on?: boolean; onClick?: (e: React.MouseEvent) => void; fam?: string; sm?: boolean; dot?: boolean; disabled?: boolean; onLong?: (e: { x: number; y: number }) => void; className?: string; title?: string }) {
  const timer = useRef<any>(null), fired = useRef(false), sz = useApp((s) => s.settings.iconSize);
  const anchor=useRef({x:0,y:0,id:-1});
  const stop=()=>{clearTimeout(timer.current);anchor.current.id=-1};
  useEffect(()=>{window.addEventListener('blur',stop);return ()=>{stop();window.removeEventListener('blur',stop)}},[]);
  const start=(e:React.PointerEvent)=>{
    fired.current=false;stop();if(!onLong||!e.isPrimary||e.button!==0)return;
    const x=e.clientX,y=e.clientY;anchor.current={x,y,id:e.pointerId};
    timer.current=setTimeout(()=>{fired.current=true;onLong({x,y});navigator.vibrate?.(10)},390);
  };
  return (
    <button className={`ib ${sm ? 'sm' : ''} ${on ? 'on' : ''} ${className ?? ''}`} style={fam ? ({ '--fam': `var(--c-${fam})` } as any) : undefined} title={title ?? label} aria-label={label} aria-pressed={on} disabled={disabled}
      aria-haspopup={onLong?'menu':undefined} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onPointerMove={e=>{const a=anchor.current;if(a.id===e.pointerId&&Math.hypot(e.clientX-a.x,e.clientY-a.y)>12)stop()}}
      onContextMenu={e=>{if(onLong){e.preventDefault();if((e.nativeEvent as PointerEvent).pointerType==='touch'||fired.current)return;stop();onLong({x:e.clientX,y:e.clientY})}}}
      onClick={(e) => { if (fired.current) { fired.current = false; return; } onClick?.(e); }}>
      <Ic n={icon} s={sz} />{dot && <span className="dot" />}
    </button>
  );
}
export const Btn = ({ children, onClick, pri, dan, sm, disabled, icon, title, className }: { children?: ReactNode; onClick?: () => void; pri?: boolean; dan?: boolean; sm?: boolean; disabled?: boolean; icon?: string; title?: string; className?: string }) => (
  <button className={`btn ${pri ? 'pri' : ''} ${dan ? 'dan' : ''} ${sm ? 'sm' : ''} ${className ?? ''}`} onClick={onClick} disabled={disabled} title={title}>{icon && <Ic n={icon} s={16} />}{children}</button>
);
export const Seg = <T extends string | number>({ value, opts, onChange }: { value: T; opts: [T, string][]; onChange: (v: T) => void }) => (
  <div className="seg">{opts.map(([v, l]) => <button key={String(v)} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>
);
export const Section = ({ title, children, open = false, icon, right }: { title: string; children: ReactNode; open?: boolean; icon?: string; right?: ReactNode }) => (
  <details className="sect" open={open}><summary>{icon && <Ic n={icon} s={16} />}<span className="flex-1">{title}</span>{right}<Ic n="chevD" s={14} /></summary><div className="body">{children}</div></details>
);
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (<label className="row"><span className="lbl" style={{ width: 74, flex: 'none' }}>{label}</span>{children}</label>);

/** campo numérico com arrasto no rótulo e botão de keyframe */
export function Num({ label, value, onChange, step = 1, min, max, unit, keyed, onKey, anim, dec = 2, onCommit }: { label: string; value: number; onChange: (v: number) => void; step?: number; min?: number; max?: number; unit?: string; keyed?: boolean; onKey?: () => void; anim?: boolean; dec?: number; onCommit?: () => void }) {
  const drag = useRef<{ x: number; v: number } | null>(null);
  const [txt, setTxt] = useState<string | null>(null);
  const clampv = (v: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, v));
  const shown = txt ?? String(+(+value).toFixed(dec));
  return (
    <div className="row" style={{ gap: 3 }}>
      <span className="lbl" style={{ width: 62, flex: 'none', touchAction: 'none', cursor: 'ew-resize', userSelect: 'none' }} title={t('Arraste para ajustar')}
        onPointerDown={(e) => { (e.target as HTMLElement).setPointerCapture(e.pointerId); drag.current = { x: e.clientX, v: +value }; }}
        onPointerMove={(e) => { if (drag.current) onChange(clampv(+(drag.current.v + (e.clientX - drag.current.x) * step * (e.shiftKey ? 0.1 : 0.5)).toFixed(dec))); }}
        onPointerUp={() => { if (drag.current) { drag.current = null; onCommit?.(); } }}>{label}</span>
      <input className="inp" inputMode="decimal" aria-label={label} value={shown} style={{ textAlign: 'right' }}
        onFocus={(e) => { setTxt(String(+(+value).toFixed(dec))); e.target.select(); }}
        onChange={(e) => { setTxt(e.target.value); const v = parseFloat(e.target.value.replace(',', '.')); if (!isNaN(v)) onChange(clampv(v)); }}
        onBlur={() => { setTxt(null); onCommit?.(); }} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'ArrowUp') { e.preventDefault(); onChange(clampv(+value + step)); } if (e.key === 'ArrowDown') { e.preventDefault(); onChange(clampv(+value - step)); } }} />
      {unit && <span className="lbl" style={{ width: 14 }}>{unit}</span>}
      {anim !== false && onKey && <button className="ib sm" style={{ '--fam': 'var(--c-cam)', width: 24, height: 24 } as any} onClick={onKey} aria-label={t('Alternar keyframe')} title={t('Alternar keyframe')}><Ic n="key" s={14} style={{ fill: keyed ? 'currentColor' : 'none', color: keyed ? 'var(--c-cam)' : 'var(--mute)' }} /></button>}
    </div>
  );
}

export function useOutside(ref: React.RefObject<HTMLElement | null>, cb: () => void) {
  useEffect(() => { const f = (e: PointerEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) cb(); }; document.addEventListener('pointerdown', f, true); return () => document.removeEventListener('pointerdown', f, true); });
}
export function Pop({ x, y, onClose, children, w = 240 }: { x: number; y: number; onClose: () => void; children: ReactNode; w?: number }) {
  const ref = useRef<HTMLDivElement>(null); useOutside(ref, onClose);
  const [pos, setPos] = useState({ left: x, top: y });
  useLayoutEffect(() => { const r = ref.current!.getBoundingClientRect(); setPos({ left: Math.max(4, Math.min(x, innerWidth - r.width - 4)), top: Math.max(4, Math.min(y, innerHeight - r.height - 4)) }); }, [x, y]);
  return <div ref={ref} className="pop" style={{ ...pos, width: w, maxHeight: '80dvh', overflow: 'auto' }}>{children}</div>;
}
export function ColorField({ value, onChange, label, allowNone, onCommit }: { value: string; onChange: (c: string) => void; label?: string; allowNone?: boolean; onCommit?: () => void }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const palette = useApp((s) => s.project?.palette ?? []);
  const [hex, setHex] = useState(value);
  useEffect(() => setHex(value), [value, pos]);
  const rgb = value && value !== 'none' ? hex2rgb(value) : [0, 0, 0], hsl = rgb2hsl(rgb[0], rgb[1], rgb[2]);
  const set = (c: string) => { onChange(c); };
  const sw = (c: string) => <button key={c} onClick={() => set(c)} title={c} style={{ width: 24, height: 24, background: c, border: '1px solid var(--line)', borderRadius: 3 }} />;
  const Sl = ({ l, v, max, f, bg }: { l: string; v: number; max: number; f: (v: number) => void; bg?: string }) => (<div className="row"><span className="lbl" style={{ width: 14 }}>{l}</span><input type="range" min={0} max={max} value={Math.round(v)} onChange={(e) => f(+e.target.value)} onPointerUp={onCommit} style={{ flex: 1, background: bg, accentColor: 'var(--accent)' }} /><span style={{ width: 28, textAlign: 'right', fontSize: 11 }}>{Math.round(v)}</span></div>);
  return (
    <>
      <button className="row" onClick={(e) => { const r = (e.currentTarget as HTMLElement).getBoundingClientRect(); setPos({ x: r.left, y: r.bottom + 4 }); }} style={{ gap: 6, background: 'none', border: 0, padding: 0 }}>
        <span className="checker" style={{ width: 28, height: 24, borderRadius: 3, border: '1px solid var(--line)', display: 'inline-block', position: 'relative', overflow: 'hidden' }}><span style={{ position: 'absolute', inset: 0, background: value === 'none' ? 'transparent' : value }} />{value === 'none' && <span style={{ position: 'absolute', left: 0, top: 11, width: 28, height: 2, background: 'red', transform: 'rotate(-30deg)' }} />}</span>
        {label && <span className="lbl">{label}</span>}
      </button>
      {pos && (
        <Pop x={pos.x} y={pos.y} onClose={() => { setPos(null); onCommit?.(); }} w={252}>
          <div className="grid gap-2">
            <div className="row">
              <input type="color" value={value === 'none' ? '#000000' : value} onChange={(e) => set(e.target.value)} style={{ width: 44, height: 32, padding: 0, border: '1px solid var(--line)' }} aria-label={t('Seletor de cor')} />
              <input className="inp" value={hex} onChange={(e) => { setHex(e.target.value); const c = normColor(e.target.value); if (/^#[0-9a-f]{6}$/i.test(c) && e.target.value.length >= 4) set(c); }} aria-label="HEX" />
              {allowNone && <button className="btn sm" onClick={() => set('none')}>{t('Nenhum')}</button>}
            </div>
            <Sl l="R" v={rgb[0]} max={255} f={(v) => set(rgb2hex(v, rgb[1], rgb[2]))} bg="linear-gradient(90deg,#000,#f00)" />
            <Sl l="G" v={rgb[1]} max={255} f={(v) => set(rgb2hex(rgb[0], v, rgb[2]))} bg="linear-gradient(90deg,#000,#0f0)" />
            <Sl l="B" v={rgb[2]} max={255} f={(v) => set(rgb2hex(rgb[0], rgb[1], v))} bg="linear-gradient(90deg,#000,#00f)" />
            <Sl l="H" v={hsl[0]} max={360} f={(v) => set(hsl2hex(v, hsl[1] || 60, hsl[2]))} bg="linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)" />
            <Sl l="S" v={hsl[1]} max={100} f={(v) => set(hsl2hex(hsl[0], v, hsl[2]))} />
            <Sl l="L" v={hsl[2]} max={100} f={(v) => set(hsl2hex(hsl[0], hsl[1], v))} bg="linear-gradient(90deg,#000,#fff)" />
            {palette.length > 0 && <div><div className="lbl">{t('Cores do projeto')}</div><div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>{palette.map(sw)}</div></div>}
            {Object.entries(PALETTES).map(([n, cs]) => <div key={n}><div className="lbl">{n}</div><div className="row" style={{ flexWrap: 'wrap', gap: 4 }}>{cs.map(sw)}</div></div>)}
            <button className="btn sm" onClick={() => { if (value !== 'none') useApp.getState().mutate('Adicionar cor à paleta', (p) => { if (!p.palette.includes(value)) p.palette.push(value); }); }}>{t('Guardar cor no projeto')}</button>
          </div>
        </Pop>
      )}
    </>
  );
}
export function Modal({ title, onClose, children, footer, wide }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [onClose]);
  return (
    <div className="modal-bg" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" role="dialog" aria-label={title} style={wide ? { width: 'min(100%, 980px)' } : undefined}>
        <div className="mh"><span className="flex-1">{title}</span><IBtn icon="close" label={t('Fechar')} onClick={onClose} sm /></div>
        <div className="mb">{children}</div>
        {footer && <div className="mf">{footer}</div>}
      </div>
    </div>
  );
}
export function ContextMenu() {
  const m = useApp((s) => s.menu), set = useApp((s) => s.set);
  const ref = useRef<HTMLDivElement>(null); useOutside(ref, () => m && set({ menu: null }));
  const [pos, setPos] = useState({ left: 0, top: 0 });
  useLayoutEffect(() => { if (m && ref.current) { const r = ref.current.getBoundingClientRect(); setPos({ left: Math.max(4, Math.min(m.x - 10, innerWidth - r.width - 4)), top: Math.max(4, Math.min(m.y - r.height - 12 < 4 ? m.y + 12 : m.y - r.height - 12, innerHeight - r.height - 4)) }); } }, [m]);
  if (!m) return null;
  return (
    <div ref={ref} className="pop" style={{ ...pos, padding: 4, minWidth: 180,maxHeight:"75dvh",overflowY:"auto" }}>
      {m.items.map((it, i) => <button key={i} className="btn" style={{ width: '100%', border: 0, background: 'transparent', justifyContent: 'flex-start', color: it.danger ? 'var(--danger)' : undefined }} onClick={() => { set({ menu: null }); it.run(); }}>{it.label}</button>)}
    </div>
  );
}
export function Toasts() {
  const ts = useApp((s) => s.toasts);
  return <div style={{ position: 'fixed', left: 0, right: 0, bottom: 'calc(var(--ctl) * 2 + 20px)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, zIndex: 80, pointerEvents: 'none' }}>{ts.map((x) => <div key={x.id} className={`toast ${x.kind}`} role="status">{x.msg}</div>)}</div>;
}
export const Empty = ({ children }: { children: ReactNode }) => <div className="lbl" style={{ padding: 14, textAlign: 'center' }}>{children}</div>;
export function Hint({ children }: { children: ReactNode }) {
  const learn = useApp((s) => s.settings.learn);
  return learn ? <div className="lbl" style={{ padding: '4px 8px', background: 'color-mix(in srgb, var(--accent) 10%, transparent)', borderRadius: 4, lineHeight: 1.35 }}>{children}</div> : null;
}
