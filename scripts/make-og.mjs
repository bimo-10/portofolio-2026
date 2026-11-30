import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const portrait = (await fs.readFile(path.resolve('public/images/profile/aji-portrait.webp'))).toString('base64');

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:ital,opsz,wght@0,9..144,300..700;1,9..144,300..700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<style>
*{box-sizing:border-box}html,body{margin:0;padding:0;width:1200px;height:630px;overflow:hidden;background:#f7f2e8;font-family:Inter,sans-serif;color:#161411}
.canvas{position:relative;width:1200px;height:630px;overflow:hidden;background:#f7f2e8}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(22,20,17,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(22,20,17,.08) 1px,transparent 1px);background-size:75px 75px;opacity:.5}
.top{position:absolute;top:42px;left:58px;right:58px;display:flex;justify-content:space-between;align-items:center;font-family:'JetBrains Mono',monospace;font-size:12px;letter-spacing:.16em;text-transform:uppercase;color:#6e675c}
.eyebrow{display:flex;align-items:center;gap:8px}.dot{width:7px;height:7px;border-radius:50%;background:#c2410c}
.left{position:absolute;left:58px;bottom:66px;width:690px}
h1{font-family:Fraunces,serif;font-weight:450;font-size:108px;line-height:.84;letter-spacing:-.06em;margin:0}
h1 em{color:#c2410c;font-style:italic}
.role{margin-top:22px;font-family:'JetBrains Mono',monospace;font-size:14px;letter-spacing:.12em;text-transform:uppercase;color:#161411;display:flex;gap:9px;align-items:center}
.role::before{content:'';width:7px;height:7px;border-radius:50%;background:#c2410c}
.tagline{max-width:560px;margin-top:17px;color:#6e675c;font-size:18px;line-height:1.5}
.bottom{position:absolute;left:58px;bottom:34px;display:flex;gap:22px;font-family:'JetBrains Mono',monospace;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#8c8477}
.photo-wrap{position:absolute;right:58px;top:72px;width:360px;height:486px;border:1px solid #161411;background:#f0e7d7;box-shadow:16px 16px 0 #e8c9b4}
.photo-wrap::before{content:'';position:absolute;inset:9px;border:1px solid rgba(247,242,232,.6);z-index:2;pointer-events:none}
.photo{width:100%;height:100%;overflow:hidden}
.photo img{width:100%;height:100%;object-fit:cover;object-position:center 22%}
.stamp{position:absolute;right:0;bottom:0;background:#161411;color:#f7f2e8;padding:9px 12px;font-family:'JetBrains Mono',monospace;font-size:10px;letter-spacing:.12em;z-index:3}
</style>
</head>
<body>
<div class="canvas">
  <div class="grid"></div>
  <div class="top">
    <div class="eyebrow"><span class="dot"></span>Portfolio 2026 — Sidoarjo, Indonesia</div>
    <div>Full-stack developer &amp; digital marketer</div>
  </div>
  <div class="left">
    <h1>Aji<br /><em>Bimantoro</em></h1>
    <div class="role">Full-Stack Developer &amp; Digital Marketer</div>
    <p class="tagline">Saya membangun website yang tidak hanya rapi di balik layar, tapi juga mendatangkan traffic, leads, dan penjualan.</p>
  </div>
  <div class="bottom">
    <span>10+ websites</span><span>5 companies</span><span>Build + Grow</span>
  </div>
  <div class="photo-wrap">
    <div class="photo"><img src="data:image/webp;base64,${portrait}" alt="Aji Bimantoro" /></div>
    <div class="stamp">AB / 2026</div>
  </div>
</div>
</body>
</html>`;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(500);
await page.screenshot({ path: path.resolve('public/images/og.jpg'), type: 'jpeg', quality: 92 });
console.log('og created');
await browser.close();
