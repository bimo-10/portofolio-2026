import { ui, type Ui } from './ui';
import site from '../content/site.json';
import type { Locale } from '../data/content';

export type Lang = Locale;

export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  return first === 'en' ? 'en' : 'id';
}

type Plain = Record<string, unknown>;

function isPlain(value: unknown): value is Plain {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

// Editable copy from src/content/site.json (managed in the CMS) overrides the
// defaults in ui.ts; empty strings fall back to the default.
function deepMerge(base: Plain, override: unknown): Plain {
  if (!isPlain(override)) return base;
  const out: Plain = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (isPlain(value) && isPlain(base[key])) out[key] = deepMerge(base[key] as Plain, value);
    else if (typeof value === 'string' && value.trim() !== '') out[key] = value;
  }
  return out;
}

const merged = {
  id: deepMerge(ui.id as unknown as Plain, site.copy?.id) as unknown as Ui,
  en: deepMerge(ui.en as unknown as Plain, site.copy?.en) as unknown as Ui,
};

export function useTranslations(lang: Lang): Ui {
  return merged[lang];
}

export function localizePath(lang: Lang, path = '/'): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  if (lang === 'id') return normalized;
  return normalized === '/' ? '/en/' : `/en${normalized}`;
}

export function otherLang(lang: Lang): Lang {
  return lang === 'id' ? 'en' : 'id';
}

export function homePath(lang: Lang): string {
  return lang === 'id' ? '/' : '/en/';
}
