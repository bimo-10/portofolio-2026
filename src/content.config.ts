import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { docsLoader } from '@astrojs/starlight/loaders';
import { docsSchema } from '@astrojs/starlight/schema';

// One Markdown/MDX file per language per post: src/content/blog/{id,en}/<slug>.md
// `translationKey` links the Indonesian and English versions of the same post.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    lang: z.enum(['id', 'en']),
    translationKey: z.string(),
    type: z.enum(['case-study', 'article']),
    project: z.string().optional(),
    cover: z.string().optional(),
    tags: z.array(z.string()).default([]),
    draft: z.boolean().default(false),
  }),
});

// Starlight docs: src/content/docs/docs/* → /docs/…, src/content/docs/en/docs/* → /en/docs/…
const docs = defineCollection({ loader: docsLoader(), schema: docsSchema() });

export const collections = { blog, docs };
