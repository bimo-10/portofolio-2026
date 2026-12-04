import projectsData from '../content/projects.json';
import experienceData from '../content/experience.json';
import educationData from '../content/education.json';
import certificationsData from '../content/certifications.json';
import skillsData from '../content/skills.json';
import profileData from '../content/profile.json';
import downloadsData from '../content/downloads.json';
import seoData from '../content/seo.json';
import siteData from '../content/site.json';

export type Locale = 'id' | 'en';
export type Localized<T> = Record<Locale, T>;

export type ProjectCategory = 'web-app' | 'company' | 'growth';
export type ProjectStatus = 'live' | 'internal' | 'portal' | 'offline' | 'campaign';

export interface Project {
  id: string;
  order: number;
  published: boolean;
  featured: boolean;
  category: ProjectCategory;
  year: string;
  status: ProjectStatus;
  url: string;
  image: string;
  cover: boolean;
  stack: string[];
  title: Localized<string>;
  role: Localized<string>;
  description: Localized<string>;
  features?: { id: string; en: string }[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  location: string;
  start: string;
  end: string | null;
  role: Localized<string>;
  summary: Localized<string>;
  highlights: Localized<string[]>;
  stack: string[];
}

export interface EducationItem {
  id: string;
  institution: string;
  location: string;
  start: string;
  end: string | null;
  degree: Localized<string>;
  grade: string;
  highlights: Localized<string[]>;
}

export interface CertificationItem {
  id: string;
  issuer: string;
  title: Localized<string>;
  start: string;
  end: string | null;
  type: 'bootcamp' | 'certification';
  credentialUrl: string;
  credentialId: string;
  description: Localized<string>;
}

export interface SkillGroup {
  id: string;
  label: Localized<string>;
  items: string[];
}

export interface Skills {
  groups: SkillGroup[];
  soft: Localized<string>;
  languages: { name: Localized<string>; level: Localized<string> }[];
}

export interface Profile {
  name: string;
  email: string;
  linkedin: string;
  whatsapp: string;
  location: Localized<string>;
  photo: string;
  /** Transparent cut-out portrait for the hero; falls back to the framed photo when the file is missing. */
  cutout?: string;
  headline: Localized<string>;
  tagline: Localized<string>;
  bio: Localized<string[]>;
  stats: { value: string; label: Localized<string> }[];
}

export interface Downloads {
  cv: Record<Locale, string>;
  version: string;
  updated: string;
  labels: Localized<string>;
}

export interface Seo {
  title: Localized<string>;
  description: Localized<string>;
  ogImage: string;
}

export interface Site {
  /** Words scrolling in the homepage ticker band. */
  ticker: string[];
  /** Per-locale overrides for marketing copy in src/i18n/ui.ts (merged in useTranslations). */
  copy: Localized<Record<string, Record<string, string>>>;
}

export const site = siteData as Site;
export const profile = profileData as Profile;
export const downloads = downloadsData as Downloads;
export const seo = seoData as Seo;
export const skills = skillsData as Skills;
export const education = (educationData as unknown as { items: EducationItem[] }).items;
export const certifications = (certificationsData as unknown as { items: CertificationItem[] }).items;
export const experience = (experienceData as unknown as { items: ExperienceItem[] }).items;

export const projects: Project[] = (projectsData as unknown as { items: Project[] }).items
  .filter((project) => project.published)
  .sort((a, b) => a.order - b.order);

export function localize<T>(value: Localized<T>, lang: Locale): T {
  return value[lang] ?? value.id;
}

export function formatMonthYear(lang: Locale, date: string): string {
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatPeriod(lang: Locale, start: string, end: string | null): string {
  const formatter = new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    month: 'short',
    year: 'numeric',
  });
  const startLabel = formatter.format(new Date(start));
  if (!end) {
    return `${startLabel} — ${lang === 'id' ? 'Sekarang' : 'Present'}`;
  }
  return `${startLabel} — ${formatter.format(new Date(end))}`;
}

export function formatYear(date: string): string {
  return new Intl.DateTimeFormat('en-US', { year: 'numeric' }).format(new Date(date));
}

export function cvHref(lang: Locale): string {
  const path = downloads.cv[lang];
  return `${path}?v=${encodeURIComponent(downloads.version)}`;
}

export function absoluteUrl(path: string, site: URL | undefined): string {
  const base = site ?? new URL('https://ajibimantoro.netlify.app');
  return new URL(path, base).toString();
}
