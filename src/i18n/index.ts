// i18n: o texto-fonte está em português; cada idioma adicional é um dicionário PT→idioma (ex.: en.ts). Para acrescentar um idioma, crie um ficheiro e registe-o aqui.
import { en } from './en';
export const LANGS: Record<string, { name: string; dict: Record<string, string> }> = { pt: { name: 'Português', dict: {} }, en: { name: 'English', dict: en } };
let cur = 'pt';
export const setLang = (l: string) => { cur = LANGS[l] ? l : 'pt'; };
export const getLang = () => cur;
export function t(s: string, vars?: Record<string, string | number>): string {
  let r = LANGS[cur].dict[s] ?? s;
  if (vars) for (const k in vars) r = r.replace(`{${k}}`, String(vars[k]));
  return r;
}
