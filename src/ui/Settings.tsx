import { useApp } from '../core/store';
import { Modal, Seg, Field, Num, Hint } from './widgets';
import { LANGS, t } from '../i18n';

export function SettingsModal({ onClose }: { onClose: () => void }) {
  const S = useApp(); const s = S.settings; const set = S.setSettings;
  return (
    <Modal title={t('Preferências')} onClose={onClose}>
      <div className="grid gap-3">
        <Field label={t('Idioma')}><Seg value={s.lang} opts={Object.entries(LANGS).map(([k, v]) => [k, v.name] as [string, string])} onChange={(v) => set({ lang: v })} /></Field>
        <Field label={t('Tema')}><select className="inp" aria-label={t('Tema')} value={s.theme} onChange={e=>set({theme:e.target.value as typeof s.theme})}>
          <option value="light">{t('Claro')}</option><option value="dark">{t('Escuro')}</option>
          <option value="navy">{t('Azul-noturno')}</option><option value="amoled">{t('Preto AMOLED')}</option>
        </select></Field>
        <Field label={t('Densidade')}><Seg value={s.density} opts={[['compact', t('Compacta')], ['normal', t('Normal')], ['comfy', t('Confortável')]]} onChange={(v) => set({ density: v })} /></Field>
        <Num label={t('Controlos (px)')} anim={false} dec={0} value={s.ctl} min={30} max={60} onChange={(v) => set({ ctl: Math.round(v) })} />
        <Num label={t('Ícones (px)')} anim={false} dec={0} value={s.iconSize} min={14} max={32} onChange={(v) => set({ iconSize: Math.round(v) })} />
        <Field label={t('Cor de destaque')}><div className="row">{['#2f6fed', '#0e9f8e', '#d6336c', '#8a4de0', '#e07a1f'].map((c) => <button key={c} onClick={() => set({ accent: c })} aria-label={c} style={{ width: 28, height: 28, background: c, borderRadius: 4, border: s.accent === c ? '3px solid var(--ink)' : '1px solid var(--line)' }} />)}<input type="color" value={s.accent} onChange={(e) => set({ accent: e.target.value })} /></div></Field>
        <hr style={{ borderColor: 'var(--line)' }} />
        <Field label={t('Modo de desempenho')}><Seg value={s.quality} opts={[['full', t('Completo')], ['balanced', t('Equilibrado')], ['light', t('Leve')]]} onChange={(v) => set({ quality: v })} /></Field>
        <Hint>{t('Equilibrado: sem distorção. Leve: sem filtros (sombras, brilhos, desfoques), onion skin e sobreposições reduzidos durante a reprodução. Afeta só a pré-visualização — a exportação usa sempre qualidade total.')}</Hint>
        <label className="row"><input type="checkbox" checked={s.learn} onChange={(e) => set({ learn: e.target.checked })} />{t('Modo de aprendizagem (dicas e tutorial)')}</label>
        <label className="row"><input type="checkbox" checked={s.autoKey} onChange={(e) => set({ autoKey: e.target.checked })} />{t('Auto-key ativo por omissão')}</label>
        <label className="row"><input type="checkbox" checked={s.stickyTool} onChange={(e) => set({ stickyTool: e.target.checked })} />{t('Manter a ferramenta após criar uma forma')}</label>
        <label className="row"><input type="checkbox" checked={s.gestures} onChange={(e) => set({ gestures: e.target.checked })} />{t('Dois dedos também rodam a vista')}</label>
        <label className="row"><input type="checkbox" checked={s.touchLens} onChange={e=>set({touchLens:e.target.checked})} />{t('Lupa ao desenhar com o dedo')}</label>
        <Field label={t('Interpolação nova')}><select className="inp" value={s.interp} onChange={(e) => set({ interp: e.target.value })}>{[['linear', 'Linear'], ['easeInOut', 'Ease in/out'], ['easeIn', 'Ease in'], ['easeOut', 'Ease out'], ['hold', 'Hold']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></Field>
        <Num label={t('Auto-guardar (ms)')} anim={false} dec={0} step={100} value={s.autosave} min={500} max={20000} onChange={(v) => set({ autosave: Math.round(v) })} />
        <Num label={t('Versões auto')} anim={false} dec={0} value={s.versionsMax} min={1} max={50} onChange={(v) => set({ versionsMax: Math.round(v) })} />
      </div>
    </Modal>
  );
}
