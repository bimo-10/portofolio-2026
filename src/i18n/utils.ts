import { ui } from './ui';
import type { Locale } from '../data/content';

export type Lang = Locale;

export function getLangFromUrl(url: URL): Lang {
  const [, first] = url.pathname.split('/');
  return first === 'en' ? 'en' : 'id';
}

export function useTranslations(lang: Lang) {
  return ui[lang];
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
