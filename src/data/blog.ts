import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from './content';
import { projects } from './content';

export type Post = CollectionEntry<'blog'>;
export type PostType = Post['data']['type'];

/** Base path of the notes section per locale. */
export function notesPath(lang: Locale): string {
  return lang === 'id' ? '/catatan/' : '/en/notes/';
}

/** File name without the language folder, e.g. "id/media-jaya-rak" → "media-jaya-rak". */
export function postSlug(post: Post): string {
  return post.id.split('/').pop() ?? post.id;
}

export function postHref(post: Post): string {
  return `${notesPath(post.data.lang)}${postSlug(post)}/`;
}

/** Published posts for a locale, newest first. Drafts are visible only in `astro dev`. */
export async function getPosts(lang: Locale): Promise<Post[]> {
  const posts = await getCollection(
    'blog',
    (post) => post.data.lang === lang && (import.meta.env.DEV || !post.data.draft),
  );
  return posts.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getTranslation(post: Post): Promise<Post | undefined> {
  const other: Locale = post.data.lang === 'id' ? 'en' : 'id';
  const posts = await getPosts(other);
  return posts.find((candidate) => candidate.data.translationKey === post.data.translationKey);
}

export function readingTime(body: string | undefined): number {
  const words = (body ?? '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function formatPostDate(lang: Locale, date: Date): string {
  return new Intl.DateTimeFormat(lang === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function relatedProject(post: Post) {
  return post.data.project ? projects.find((project) => project.id === post.data.project) : undefined;
}
