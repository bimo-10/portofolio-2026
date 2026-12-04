import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';
import starlight from '@astrojs/starlight';
import starlightLlmsTxt from 'starlight-llms-txt';
import tailwindcss from '@tailwindcss/vite';

const site = 'https://ajibimantoro.netlify.app';

export default defineConfig({
  site,
  integrations: [
    // Starlight must be registered before MDX (Expressive Code hooks into Markdown first).
    starlight({
      // Per-language title: with locales inferred from Astro i18n, a plain string leaves the default locale blank.
      title: { id: 'Aji Bimantoro — Dokumentasi', en: 'Aji Bimantoro — Docs' },
      description:
        'Layanan, proses kerja, dan teknologi Aji Bimantoro, Full-Stack Developer & Digital Marketer di Sidoarjo, Indonesia.',
      // Locales are inferred from Astro's `i18n` config below (id = default, unprefixed; en = /en/).
      // The portfolio ships its own bilingual 404 page.
      disable404Route: true,
      logo: { src: './public/favicon.svg', alt: 'AB' },
      favicon: '/favicon.svg',
      social: [{ icon: 'linkedin', label: 'LinkedIn', href: 'https://www.linkedin.com/in/ajibimantoro/' }],
      sidebar: [
        { label: 'Dokumentasi', translations: { en: 'Docs' }, items: [{ autogenerate: { directory: 'docs' } }] },
      ],
      customCss: [
        '@fontsource-variable/inter/wght.css',
        '@fontsource-variable/fraunces/opsz.css',
        '@fontsource-variable/jetbrains-mono/wght.css',
        './src/styles/starlight.css',
      ],
      plugins: [
        starlightLlmsTxt({
          projectName: 'Aji Bimantoro',
          description:
            'Aji Bimantoro is a Full-Stack Developer & Digital Marketer based in Sidoarjo, East Java, Indonesia, who builds websites and web apps and runs Google Ads, Meta Ads, and SEO campaigns.',
          optionalLinks: [
            { label: 'Portfolio (Indonesian)', url: `${site}/`, description: 'Projects, experience, and contact' },
            { label: 'Portfolio (English)', url: `${site}/en/`, description: 'Projects, experience, and contact' },
            { label: 'Notes', url: `${site}/en/notes/`, description: 'Case studies and articles' },
          ],
        }),
      ],
    }),
    mdx(),
    react(),
    sitemap({
      filter: (page) => !page.includes('/404') && !page.includes('/thanks/'),
      i18n: {
        defaultLocale: 'id',
        locales: {
          id: 'id',
          en: 'en',
        },
      },
    }),
  ],
  i18n: {
    locales: ['id', 'en'],
    defaultLocale: 'id',
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
