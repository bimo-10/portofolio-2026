// Generates the static brand assets from src/data/logo-mark.json:
// favicon, mark + lockup SVGs, the CMS logo, and PNG icons (via Playwright).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve('.');
const mark = JSON.parse(await readFile(path.join(root, 'src/data/logo-mark.json'), 'utf8'));

const COLORS = {
  ink: '#0b1c1b',
  petrol: '#0b5d61',
  cyan: '#8fd6d4',
  paper: '#fbf7ee',
  muted: '#5e655d',
};

/** The mark's drawing, in its own 60×62 coordinate space. */
function markShapes({ fg, accent, strokeWidth = mark.strokeWidth }) {
  return [
    `<g fill="none" stroke="${fg}" stroke-width="${strokeWidth}" stroke-linecap="round" stroke-linejoin="round">`,
    `<path d="${mark.chart}"/>`,
    `<path d="${mark.b}"/>`,
    `<path d="${mark.arrow}" stroke="${accent}"/>`,
    `</g>`,
    `<circle cx="${mark.dot.cx}" cy="${mark.dot.cy}" r="${mark.dot.r}" fill="${accent}"/>`,
  ].join('');
}

/** Mark centred on a square tile; `scale` is the share of the tile the mark fills. */
function tile({ size = 64, radius = 14, bg, fg, accent, scale = 0.72, strokeWidth }) {
  const s = (size * scale) / 62;
  const tx = (size - 60 * s) / 2;
  const ty = (size - 62 * s) / 2;
  const rect = bg ? `<rect width="${size}" height="${size}" rx="${radius}" fill="${bg}"/>` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${rect}<g transform="translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})">${markShapes({ fg, accent, strokeWidth })}</g></svg>\n`;
}

function bareMark({ fg, accent }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${mark.viewBox}">${markShapes({ fg, accent })}</svg>\n`;
}

function lockup({ fg, accent, sub }) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 124">
  <g transform="translate(6 12) scale(1.6129)">${markShapes({ fg, accent })}</g>
  <text x="128" y="66" font-family="Fraunces, Georgia, 'Times New Roman', serif" font-size="46" letter-spacing="-1" fill="${fg}">Aji Bimantoro</text>
  <text x="130" y="98" font-family="'JetBrains Mono', ui-monospace, monospace" font-size="13" letter-spacing="3.2" fill="${sub}">WEB DEVELOPER · DIGITAL MARKETER</text>
</svg>\n`;
}

const files = {
  'public/favicon.svg': tile({ bg: COLORS.ink, fg: COLORS.paper, accent: COLORS.cyan, scale: 0.74, strokeWidth: 6.5 }),
  'public/brand/logo-mark.svg': bareMark({ fg: COLORS.ink, accent: COLORS.petrol }),
  'public/brand/logo-mark-light.svg': bareMark({ fg: COLORS.paper, accent: COLORS.cyan }),
  'public/brand/logo-tile.svg': tile({ bg: COLORS.ink, fg: COLORS.paper, accent: COLORS.cyan }),
  'public/brand/logo-lockup.svg': lockup({ fg: COLORS.ink, accent: COLORS.petrol, sub: COLORS.muted }),
  'public/brand/logo-lockup-dark.svg': lockup({ fg: COLORS.paper, accent: COLORS.cyan, sub: 'rgba(251,247,238,0.65)' }),
  'public/images/logo-admin.svg': lockup({ fg: COLORS.ink, accent: COLORS.petrol, sub: COLORS.muted }),
};

await mkdir(path.join(root, 'public/brand'), { recursive: true });
for (const [file, svg] of Object.entries(files)) {
  await writeFile(path.join(root, file), svg, 'utf8');
  console.log('wrote', file);
}

// PNG icons. Apple applies its own rounding, so the touch icon is full-bleed.
const pngs = [
  { file: 'public/apple-touch-icon.png', size: 180, svg: tile({ size: 180, radius: 0, bg: COLORS.ink, fg: COLORS.paper, accent: COLORS.cyan, scale: 0.62 }) },
  { file: 'public/brand/logo-512.png', size: 512, svg: tile({ size: 512, radius: 112, bg: COLORS.ink, fg: COLORS.paper, accent: COLORS.cyan }) },
];

const browser = await chromium.launch();
for (const { file, size, svg } of pngs) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(
    `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
  );
  await page.screenshot({ path: path.join(root, file), omitBackground: true });
  await page.close();
  console.log('wrote', file);
}
await browser.close();
