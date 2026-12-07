import { useCallback } from 'react';
import { usePrefs, type Language } from '@/stores/prefs';
import { bg } from '@/locales/bg';
import { en } from '@/locales/en';

export type TKey = keyof typeof en;
const dictionaries: Record<Language, Record<TKey, string>> = { en, bg };

export function translate(lang: Language, key: TKey, vars?: Record<string, string | number>): string {
  const s = dictionaries[lang][key];
  return vars ? s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? `{${k}}`)) : s;
}

export function useT() {
  const lang = usePrefs((s) => s.language);
  const t = useCallback(
    (key: TKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  );
  return { t, lang };
}
