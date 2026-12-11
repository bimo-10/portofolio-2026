import { chromium } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";

const sites = [
  { slug: "renaja-app", url: "https://renaja.mydevteam.id" },
  { slug: "renaja-co", url: "https://renaja.co.id" },
  { slug: "qonnected", url: "https://qonnected.id" },
  { slug: "elang-nusa-air", url: "https://elangnusaair.com" },
  { slug: "sanwa", url: "https://sanwa.mydevteam.id" },
  { slug: "all-insurance", url: "https://allinsurance.co.id" },
  { slug: "cahaya-madinah", url: "https://cahayamadinah.id" },
  { slug: "creative-sip", url: "https://creativesip.id" },
  { slug: "yatim-mandiri", url: "https://yatimmandiri.org" },
  { slug: "enviro-facility", url: "https://envirofacility.com" },
  { slug: "dewa-rackindo", url: "https://dewarackindo.com" },
];

const outDir = path.resolve("public/images/projects");
await fs.mkdir(outDir, { recursive: true });

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  locale: "id-ID",
  timezoneId: "Asia/Jakarta",
});

for (const site of sites) {
  const page = await context.newPage();
  const file = path.join(outDir, `${site.slug}.png`);
  try {
    await page.goto(site.url, {
      waitUntil: "domcontentloaded",
      timeout: 45000,
    });
    await page.waitForTimeout(3000);
    // Give late-loading carousels a moment; don't fail the run on animations.
    await page.screenshot({
      path: file,
      animations: "disabled",
      timeout: 20000,
    });
    console.log(`OK   ${site.slug}`);
  } catch (error) {
    console.log(`FAIL ${site.slug}: ${error.message.split("\n")[0]}`);
  } finally {
    await page.close();
  }
}

await browser.close();
