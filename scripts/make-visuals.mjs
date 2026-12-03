import { chromium } from "playwright";
import fs from "node:fs/promises";
import path from "node:path";

const outDir = path.resolve("public/images/projects");
await fs.mkdir(outDir, { recursive: true });

const baseCss = `
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300..700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
*{box-sizing:border-box}body{margin:0;width:1440px;height:900px;overflow:hidden;font-family:Inter,sans-serif}
.canvas{position:relative;width:1440px;height:900px;overflow:hidden}
.grid{position:absolute;inset:0;background-image:linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px);background-size:60px 60px;opacity:.55}
.eyebrow{font-family:'JetBrains Mono',monospace;font-size:13px;letter-spacing:.18em;text-transform:uppercase}
.title{font-family:Fraunces,serif;font-weight:500;letter-spacing:-.05em;line-height:.9}
.card{background:#fff;border-radius:18px;box-shadow:0 30px 80px rgba(0,0,0,.28);overflow:hidden;border:1px solid rgba(0,0,0,.06)}
.browser{display:flex;align-items:center;gap:7px;padding:13px 16px;border-bottom:1px solid #eee;background:#faf8f4}
.dot{width:8px;height:8px;border-radius:50%;background:#d9d3c7}
.url{flex:1;margin-left:10px;height:22px;border-radius:5px;background:#f0ece4;color:#aca497;font:11px 'JetBrains Mono',monospace;display:flex;align-items:center;padding:0 10px}
`;

const covers = [
  {
    slug: "sanwa",
    html: `
    <div class="canvas" style="background:#111b2e;color:#f2eee5">
      <div class="grid"></div>
      <div style="position:absolute;left:80px;top:80px;right:80px;display:flex;justify-content:space-between;align-items:flex-start">
        <div class="eyebrow" style="color:#9fb0cd">Project cover / ERP system / 2025</div>
        <div class="eyebrow" style="color:#0e6f73">Sanwa Internal</div>
      </div>
      <div style="position:absolute;left:80px;top:170px;width:600px">
        <div class="title" style="font-size:150px;color:#f2eee5">SANWA</div>
        <div style="margin-top:28px;font-size:20px;line-height:1.5;color:#aebbd0;max-width:460px">ERP operations workspace for inventory, purchasing, and internal workflows.</div>
        <div style="margin-top:38px;display:flex;gap:10px">
          ${["Ruby on Rails", "PostgreSQL", "ERP"].map((t) => `<span style="padding:9px 14px;border:1px solid rgba(255,255,255,.22);border-radius:999px;font:12px 'JetBrains Mono',monospace;color:#d6dfef">${t}</span>`).join("")}
        </div>
      </div>
      <div style="position:absolute;right:76px;top:150px;width:620px;transform:rotate(-2deg)">
        <div class="card" style="background:#fbfaf7">
          <div class="browser"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">sanwa.mydevteam.id/dashboard</span></div>
          <div style="display:flex;height:520px">
            <div style="width:150px;background:#15213a;padding:22px 16px;color:#8ea3c4">
              <div style="font:600 15px Inter;color:#fff;margin-bottom:26px">SANWA</div>
              ${["Overview", "Inventory", "Purchasing", "Finance", "Reports", "Settings"].map((x, i) => `<div style="font-size:12px;padding:10px 10px;border-radius:7px;margin-bottom:5px;${i === 0 ? "background:#223252;color:#fff" : ""}">${x}</div>`).join("")}
            </div>
            <div style="flex:1;padding:26px 24px;background:#f7f5f0">
              <div style="display:flex;justify-content:space-between;align-items:center"><div style="font:600 18px Inter;color:#1a2233">Good morning, Aji</div><div style="width:32px;height:32px;border-radius:50%;background:#0e6f73;color:#fff;display:grid;place-items:center;font-size:11px">AB</div></div>
              <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:22px">
                ${[
                  ["Inventory", "In stock", "Synced"],
                  ["Purchasing", "Orders", "Tracked"],
                  ["Finance", "Ledger", "Closed"],
                ]
                  .map(
                    ([a, b, c]) =>
                      `<div style="background:#fff;border:1px solid #e8e2d8;border-radius:10px;padding:14px"><div style="font-size:10px;color:#8d887e;text-transform:uppercase;letter-spacing:.1em">${a}</div><div style="font:600 20px Inter;color:#1a2233;margin-top:8px">${b}</div><div style="font:11px 'JetBrains Mono';color:#8a7a5f;margin-top:5px">${c}</div></div>`,
                  )
                  .join("")}
              </div>
              <div style="background:#fff;border:1px solid #e8e2d8;border-radius:10px;margin-top:14px;padding:16px">
                <div style="font:600 12px Inter;color:#1a2233;margin-bottom:12px">Recent transactions</div>
                ${[1, 2, 3, 4, 5].map((i) => `<div style="display:flex;align-items:center;gap:10px;padding:9px 0;border-top:1px solid #f1ede5"><div style="width:22px;height:22px;border-radius:5px;background:#e9edf4"></div><div style="height:7px;border-radius:3px;background:#e8e2d8;width:${90 + i * 16}px"></div><div style="margin-left:auto;height:7px;border-radius:3px;background:#e8e2d8;width:48px"></div></div>`).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style="position:absolute;left:80px;bottom:66px;font:12px 'JetBrains Mono',monospace;color:#7f91ae">FULL-STACK DEVELOPMENT / INTERNAL PRODUCT</div>
    </div>`,
  },
  {
    slug: "creative-sip",
    html: `
    <div class="canvas" style="background:#0c4a42;color:#f7f0df">
      <div class="grid"></div>
      <div style="position:absolute;left:80px;top:80px;right:80px;display:flex;justify-content:space-between" class="eyebrow">
        <span style="color:#b8d8cd">Project cover / Travel portal / 2026</span><span style="color:#e8c878">Creatives IP</span>
      </div>
      <div style="position:absolute;left:80px;top:170px;width:560px">
        <div class="title" style="font-size:118px">CREATIVES<br/><span style="color:#e8c878">IP</span></div>
        <div style="margin-top:28px;font-size:20px;line-height:1.5;color:#b9d5cc;max-width:450px">A booking portal and client experience for Cahaya Madinah's Umrah travel ecosystem.</div>
        <div style="margin-top:38px;display:flex;gap:10px">
          ${["Web portal", "Booking flow", "Meta Ads"].map((t) => `<span style="padding:9px 14px;border:1px solid rgba(255,255,255,.22);border-radius:999px;font:12px 'JetBrains Mono',monospace;color:#d9e8e2">${t}</span>`).join("")}
        </div>
      </div>
      <div style="position:absolute;right:76px;top:160px;width:630px;transform:rotate(2deg)">
        <div class="card" style="background:#fbf8f1">
          <div class="browser"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">creativesip.id</span></div>
          <div style="padding:26px;background:#f5efe3">
            <div style="display:flex;justify-content:space-between;align-items:center;padding-bottom:18px;border-bottom:1px solid #e6dcc9">
              <div style="font-family:Fraunces,serif;font-size:24px;color:#0c4a42">Cahaya Madinah</div>
              <div style="display:flex;gap:14px;font-size:10px;color:#6f7f78">PAKET &nbsp; TESTIMONI &nbsp; KONTAK</div>
            </div>
            <div style="display:grid;grid-template-columns:1.1fr .9fr;gap:18px;margin-top:20px">
              <div style="border-radius:12px;overflow:hidden;background:#0c4a42;padding:28px;color:#fff;position:relative">
                <div style="font:11px 'JetBrains Mono';letter-spacing:.16em;color:#e8c878">UMRAH 2026</div>
                <div style="font-family:Fraunces,serif;font-size:36px;line-height:1.05;margin-top:10px">Ibadah nyaman,<br/>hati tenang.</div>
                <div style="margin-top:18px;display:inline-block;background:#e8c878;color:#123b35;padding:10px 16px;border-radius:999px;font-size:11px;font-weight:600">Lihat paket</div>
                <div style="position:absolute;right:-20px;bottom:-30px;width:150px;height:150px;border:1px solid rgba(255,255,255,.18);border-radius:50%"></div>
              </div>
              <div style="display:grid;gap:12px">
                ${[
                  ["9 Hari", "Umrah Reguler"],
                  ["12 Hari", "Umrah Plus Turki"],
                  ["Private", "Family Package"],
                ]
                  .map(
                    ([a, b]) =>
                      `<div style="background:#fff;border:1px solid #e6dcc9;border-radius:10px;padding:14px"><div style="font:600 10px Inter;color:#c39a4c;text-transform:uppercase;letter-spacing:.1em">${a}</div><div style="font:600 13px Inter;color:#173f38;margin-top:5px">${b}</div><div style="display:flex;justify-content:space-between;margin-top:10px"><div style="height:5px;width:70px;background:#eee4d3;border-radius:3px"></div><div style="height:5px;width:24px;background:#c39a4c;border-radius:3px"></div></div></div>`,
                  )
                  .join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style="position:absolute;left:80px;bottom:66px;font:12px 'JetBrains Mono',monospace;color:#8db8aa">WEB DEVELOPMENT / CLIENT PORTAL</div>
    </div>`,
  },
  {
    slug: "enviro-facility",
    html: `
    <div class="canvas" style="background:#16291f;color:#f1eee3">
      <div class="grid"></div>
      <div style="position:absolute;left:80px;top:80px;right:80px;display:flex;justify-content:space-between" class="eyebrow">
        <span style="color:#a9c0a6">Project cover / Corporate site / 2026</span><span style="color:#d4b16e">Enviro Facility</span>
      </div>
      <div style="position:absolute;left:80px;top:170px;width:640px">
        <div class="title" style="font-size:104px">ENVIRO<br/><span style="color:#d4b16e">FACILITY</span></div>
        <div style="margin-top:28px;font-size:20px;line-height:1.5;color:#b3c5b0;max-width:480px">A corporate website for environmental facility services, built around clarity and trust.</div>
        <div style="margin-top:38px;display:flex;gap:10px">
          ${["Corporate profile", "SEO", "Web design"].map((t) => `<span style="padding:9px 14px;border:1px solid rgba(255,255,255,.22);border-radius:999px;font:12px 'JetBrains Mono',monospace;color:#dbe5d8">${t}</span>`).join("")}
        </div>
      </div>
      <div style="position:absolute;right:80px;top:160px;width:600px;transform:rotate(-1.5deg)">
        <div class="card" style="background:#f5f2e9">
          <div class="browser"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">envirofacility.id</span></div>
          <div style="padding:26px">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ded8c9;padding-bottom:16px">
              <div style="font:600 18px Inter;color:#274434">ENVIRO<span style="color:#b18b4d">FACILITY</span></div>
              <div style="display:flex;gap:12px;font-size:9px;color:#778477">SOLUSI &nbsp; PROYEK &nbsp; TENTANG &nbsp; KONTAK</div>
            </div>
            <div style="margin-top:20px;display:grid;grid-template-columns:1.2fr .8fr;gap:16px">
              <div style="background:#274434;border-radius:12px;padding:26px;color:#fff">
                <div style="font:10px 'JetBrains Mono';letter-spacing:.16em;color:#d4b16e">ENVIRONMENTAL SERVICES</div>
                <div style="font-family:Fraunces,serif;font-size:34px;line-height:1.08;margin-top:12px">Solusi fasilitas<br/>yang bertanggung jawab.</div>
                <div style="margin-top:22px;height:1px;background:rgba(255,255,255,.18)"></div>
                <div style="display:flex;gap:8px;margin-top:16px">${[1, 2, 3].map(() => `<div style="height:7px;width:52px;border-radius:4px;background:#4f6a59"></div>`).join("")}</div>
              </div>
              <div style="display:grid;gap:10px">
                ${["Water treatment", "Waste management", "Facility care"].map((x, i) => `<div style="background:#fff;border:1px solid #ded8c9;border-radius:10px;padding:14px"><div style="width:26px;height:26px;border-radius:7px;background:${i === 1 ? "#d4b16e" : "#e7e2d5"};margin-bottom:10px"></div><div style="font:600 11px Inter;color:#274434">${x}</div><div style="height:5px;background:#eee9dd;border-radius:3px;margin-top:8px"></div></div>`).join("")}
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style="position:absolute;left:80px;bottom:66px;font:12px 'JetBrains Mono',monospace;color:#8ea58b">WEB DEVELOPMENT / CORPORATE PROFILE</div>
    </div>`,
  },
  {
    slug: "dewa-rackindo",
    html: `
    <div class="canvas" style="background:#0b4f52;color:#f3f0e7">
      <div class="grid" style="opacity:.35"></div>
      <div style="position:absolute;left:80px;top:80px;right:80px;display:flex;justify-content:space-between" class="eyebrow">
        <span style="color:#f4c9b1">Project cover / Growth campaign / 2025–2026</span><span style="color:#f3f0e7">Dewa Rackindo</span>
      </div>
      <div style="position:absolute;left:80px;top:170px;width:620px">
        <div class="title" style="font-size:112px">DEWA<br/>RACKINDO</div>
        <div style="margin-top:28px;font-size:20px;line-height:1.5;color:#f5d2bf;max-width:480px">Content, paid ads, SEO, and marketplace operations for a growing retail brand.</div>
        <div style="margin-top:36px;display:flex;flex-wrap:wrap;gap:9px;max-width:500px">
          ${["Google Ads", "Meta Ads", "TikTok Ads", "Shopee", "SEO", "Content"].map((t) => `<span style="padding:9px 14px;border:1px solid rgba(255,255,255,.3);border-radius:999px;font:12px 'JetBrains Mono',monospace;color:#fff0e4">${t}</span>`).join("")}
        </div>
      </div>
      <div style="position:absolute;right:80px;top:140px;width:600px;transform:rotate(1.5deg)">
        <div class="card" style="background:#f3f0e7">
          <div class="browser"><span class="dot"></span><span class="dot"></span><span class="dot"></span><span class="url">campaign / monthly report</span></div>
          <div style="padding:28px">
            <div style="display:flex;justify-content:space-between;align-items:flex-start">
              <div><div style="font:10px 'JetBrains Mono';letter-spacing:.16em;color:#a06a4b">PERFORMANCE OVERVIEW</div><div style="font-family:Fraunces,serif;font-size:29px;color:#101a1a;margin-top:8px">Reach that converts.</div></div>
              <div style="background:#101a1a;color:#f3f0e7;border-radius:8px;padding:8px 12px;font:11px Inter">Last 30 days</div>
            </div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin-top:22px">
              ${[
                ["Google Ads", "Search"],
                ["Meta Ads", "Social"],
                ["SEO", "Organic"],
              ]
                .map(
                  ([a, b]) =>
                    `<div style="border:1px solid #d5d1c5;border-radius:10px;padding:13px"><div style="font-size:9px;color:#5e6b64;text-transform:uppercase;letter-spacing:.1em">${a}</div><div style="font:600 18px Inter;color:#101a1a;margin-top:7px">${b}</div><div style="height:4px;width:46px;border-radius:3px;background:#0e6f73;margin-top:9px"></div></div>`,
                )
                .join("")}
            </div>
            <div style="display:grid;grid-template-columns:1.3fr .7fr;gap:14px;margin-top:14px">
              <div style="border:1px solid #d5d1c5;border-radius:10px;padding:16px">
                <div style="font:600 11px Inter;color:#101a1a;margin-bottom:16px">Channel mix</div>
                <div style="display:flex;align-items:flex-end;gap:12px;height:132px">
                  ${[52, 78, 44, 96, 70, 88, 62].map((h, i) => `<div style="flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;gap:5px"><div style="height:${h}%;background:${i === 3 ? "#0e6f73" : "#c9e2de"};border-radius:4px 4px 0 0"></div><div style="font:8px 'JetBrains Mono';color:#5e6b64;text-align:center">${["G", "M", "T", "S", "IG", "SEO", "EM"][i]}</div></div>`).join("")}
                </div>
              </div>
              <div style="background:#101a1a;border-radius:10px;padding:16px;color:#f3f0e7">
                <div style="font:10px 'JetBrains Mono';color:#c9b39d">CONTENT</div>
                <div style="font-family:Fraunces,serif;font-size:24px;line-height:1.1;margin-top:12px">Post.<br/>Reel.<br/>Report.</div>
                <div style="margin-top:20px;display:flex;gap:6px">${[1, 2, 3, 4].map((i) => `<div style="width:22px;height:22px;border-radius:5px;background:${i === 1 ? "#0e6f73" : "#1a2625"}"></div>`).join("")}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style="position:absolute;left:80px;bottom:66px;font:12px 'JetBrains Mono',monospace;color:#f1bda3">DIGITAL MARKETING / CONTENT & PAID ADS</div>
    </div>`,
  },
];

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
});
for (const cover of covers) {
  const page = await context.newPage();
  await page.setContent(
    `<!doctype html><html><head><style>${baseCss}</style></head><body>${cover.html}</body></html>`,
    { waitUntil: "networkidle" },
  );
  await page.waitForTimeout(800);
  await page.screenshot({
    path: path.join(outDir, `${cover.slug}-cover.png`),
    animations: "disabled",
  });
  console.log("cover", cover.slug);
  await page.close();
}
await browser.close();
