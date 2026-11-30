import { chromium } from 'playwright';
import fs from 'node:fs/promises';
import path from 'node:path';

const outDir = path.resolve('public/downloads');
await fs.mkdir(outDir, { recursive: true });
const qrData = (await fs.readFile(path.resolve('public/images/qr-portfolio.png'))).toString('base64');

const profile = {
  name: 'Aji Bimantoro',
  headline: {
    id: 'Full-Stack Developer & Digital Marketer',
    en: 'Full-Stack Developer & Digital Marketer',
  },
  location: {
    id: 'Sidoarjo, Jawa Timur, Indonesia',
    en: 'Sidoarjo, East Java, Indonesia',
  },
  email: 'ajibimantoro10@gmail.com',
  phone: '0878-5678-0933',
  linkedin: 'linkedin.com/in/ajibimantoro',
  portfolio: 'ajibimantoro.netlify.app',
};

const summary = {
  id: 'Full-stack developer dan digital marketer dengan pengalaman membangun ERP, profil perusahaan, dan platform e-commerce, serta merancang kampanye Google Ads, Meta Ads, SEO, dan konten. Terbiasa bekerja dari database dan API sampai akuisisi traffic dan optimasi konversi.',
  en: 'Full-stack developer and digital marketer with experience building ERPs, company profiles, and e-commerce platforms, as well as planning Google Ads, Meta Ads, SEO, and content campaigns. Comfortable working from databases and APIs through to traffic acquisition and conversion optimization.',
};

const experience = [
  {
    company: 'PT. Sentosa Illahi Persada',
    location: 'Surabaya, Indonesia',
    period: { id: 'Apr 2026 — Jul 2026', en: 'Apr 2026 — Jul 2026' },
    role: { id: 'Web & Advertising', en: 'Web & Advertising' },
    points: {
      id: [
        'Membangun dan meluncurkan website Cahaya Madinah, Creatives IP, dan Enviro Facility.',
        'Merencanakan dan mengoptimalkan kampanye Meta Ads untuk Cahaya Madinah.',
        'Melakukan keyword research dan menulis artikel SEO untuk meningkatkan traffic organik.',
        'Menganalisis performa website dan iklan untuk memberikan rekomendasi ROI.',
      ],
      en: [
        'Built and launched the Cahaya Madinah, Creatives IP, and Enviro Facility websites.',
        'Planned and optimized Meta Ads campaigns for Cahaya Madinah.',
        'Conducted keyword research and wrote SEO articles to grow organic traffic.',
        'Analyzed website and campaign performance to recommend ROI improvements.',
      ],
    },
  },
  {
    company: 'CV. Dewa Rackindo',
    location: 'Gresik, Indonesia',
    period: { id: 'Sep 2025 — Mar 2026', en: 'Sep 2025 — Mar 2026' },
    role: { id: 'Web & Advertising', en: 'Web & Advertising' },
    points: {
      id: [
        'Menyusun kalender konten Instagram dan copywriting sesuai gaya komunikasi merek.',
        'Memproduksi aset visual, konten video, dan reel pendek.',
        'Mengelola Google Ads, mengoptimalkan penargetan dan bidding, serta menganalisis ROI.',
        'Menerapkan SEO, menulis blog, dan mengelola operasional Shopee.',
      ],
      en: [
        'Planned Instagram content calendars and wrote copy aligned with the brand voice.',
        'Produced visual assets, video content, and short-form reels.',
        'Managed Google Ads, improved targeting and bidding, and analyzed ROI.',
        'Applied SEO, wrote blog content, and handled Shopee operations.',
      ],
    },
  },
  {
    company: 'MyDevTeam',
    location: 'Surabaya, Indonesia',
    period: { id: 'Mar 2025 — Agu 2025', en: 'Mar 2025 — Aug 2025' },
    role: { id: 'IT Developer Internship', en: 'IT Developer Internship' },
    points: {
      id: [
        'Mengembangkan ERP Renaja dan Sanwa dengan Ruby on Rails.',
        'Membangun website Renaja.co.id, Qonnected, Elang Nusa Air, dan All Insurance dengan PHP Native.',
        'Menangani pengembangan backend, frontend, dan full-stack.',
      ],
      en: [
        'Developed the Renaja and Sanwa ERPs with Ruby on Rails.',
        'Built Renaja.co.id, Qonnected, Elang Nusa Air, and All Insurance websites with native PHP.',
        'Handled backend, frontend, and full-stack development.',
      ],
    },
  },
  {
    company: 'Lembaga Amil Zakat Yatim Mandiri',
    location: 'Surabaya, Indonesia',
    period: { id: 'Okt 2023 — Feb 2024', en: 'Oct 2023 — Feb 2024' },
    role: { id: 'Staff IT', en: 'IT Staff' },
    points: {
      id: [
        'Memperbarui website majalah dan donasi Yatim Mandiri dengan Next.js.',
        'Membuat aplikasi admin untuk majalah dengan Next.js.',
        'Menangani pengembangan backend, frontend, dan full-stack.',
      ],
      en: [
        'Updated the Yatim Mandiri web magazine and donation website with Next.js.',
        'Built a magazine admin application with Next.js.',
        'Handled backend, frontend, and full-stack development.',
      ],
    },
  },
  {
    company: 'RSU Haji Surabaya',
    location: 'Surabaya, Indonesia',
    period: { id: 'Feb 2021 — Jul 2021', en: 'Feb 2021 — Jul 2021' },
    role: { id: 'IT Support Intern', en: 'IT Support Intern' },
    points: {
      id: [
        'Mengelola ruang server, memperbaiki perangkat lunak, dan menangani gangguan WiFi.',
        'Melakukan crimping kabel UTP, instalasi LAN, dan perakitan PC.',
        'Membuat simulasi jaringan dan memprioritaskan permintaan dukungan IT.',
      ],
      en: [
        'Managed the server room, repaired software, and resolved WiFi issues.',
        'Crimped UTP cables, installed LAN connections, and assembled PCs.',
        'Built a network simulation and prioritized IT support requests.',
      ],
    },
  },
];

const skills = {
  id: {
    build: 'JavaScript, TypeScript, React, Next.js, Node.js, PHP, Laravel, Ruby on Rails, HTML, CSS, SCSS, Tailwind CSS, MySQL, PostgreSQL, MongoDB, Prisma, REST API, Git',
    grow: 'Google Ads, Meta Ads, TikTok Ads, Shopee Ads, Google Analytics, SEO, Content Planning, Copywriting, Scriptwriting, Social Media Management, Marketplace Operations, Canva, CapCut',
  },
  en: {
    build: 'JavaScript, TypeScript, React, Next.js, Node.js, PHP, Laravel, Ruby on Rails, HTML, CSS, SCSS, Tailwind CSS, MySQL, PostgreSQL, MongoDB, Prisma, REST API, Git',
    grow: 'Google Ads, Meta Ads, TikTok Ads, Shopee Ads, Google Analytics, SEO, Content Planning, Copywriting, Scriptwriting, Social Media Management, Marketplace Operations, Canva, CapCut',
  },
};

const education = {
  id: [
    { school: 'UPN Veteran Jawa Timur', degree: 'S1 Teknik Informatika', period: '2014 — 2021', note: 'IPK 3.06 / 4.00' },
    { school: 'SMA Hang Tuah 2 Sidoarjo', degree: 'Sekolah Menengah Atas', period: '2010 — 2013', note: '' },
  ],
  en: [
    { school: 'UPN Veteran Jawa Timur', degree: 'Bachelor of Informatics Engineering', period: '2014 — 2021', note: 'GPA 3.06 / 4.00' },
    { school: 'SMA Hang Tuah 2 Sidoarjo', degree: 'Senior High School', period: '2010 — 2013', note: '' },
  ],
};

const projects = {
  id: [
    {
      name: 'Media Jaya Rak',
      role: 'Full-Stack Developer',
      year: '2026',
      desc: 'Website profil perusahaan untuk produsen rak dan display toko, menampilkan produk dan layanan.',
      stack: 'Astro, Tailwind CSS, Hostinger',
    },
    {
      name: 'Renaja',
      role: 'Full-Stack Developer',
      year: '2025',
      desc: 'Platform sewa perlengkapan bayi dan mainan dengan katalog, transaksi, dan pengelolaan operasional.',
      stack: 'Ruby on Rails, PostgreSQL, Tailwind CSS',
    },
    {
      name: 'Qonnected',
      role: 'Full-Stack Developer',
      year: '2025',
      desc: 'Website teknologi HR untuk absensi, payroll, dan pengelolaan tim.',
      stack: 'PHP, MySQL, JavaScript',
    },
    {
      name: 'Cahaya Madinah',
      role: 'Web Developer & Digital Marketer',
      year: '2026',
      desc: 'Website travel umrah dengan kampanye Meta Ads, riset kata kunci, dan artikel SEO.',
      stack: 'Meta Ads, SEO, Web Development',
    },
    {
      name: 'Yatim Mandiri',
      role: 'IT Staff',
      year: '2024',
      desc: 'Website majalah, donasi, dan admin konten untuk Lembaga Amil Zakat Yatim Mandiri.',
      stack: 'Next.js, React, Content Admin',
    },
    {
      name: 'Sanwa ERP',
      role: 'Full-Stack Developer',
      year: '2025',
      desc: 'ERP internal untuk inventori, pengadaan, keuangan, dan alur kerja operasional.',
      stack: 'Ruby on Rails, PostgreSQL',
    },
    {
      name: 'Creatives IP',
      role: 'Web Developer',
      year: '2026',
      desc: 'Portal pemesanan dan pengalaman klien untuk ekosistem travel Cahaya Madinah.',
      stack: 'Web portal, Booking flow, UX',
    },
  ],
  en: [
    {
      name: 'Media Jaya Rak',
      role: 'Full-Stack Developer',
      year: '2026',
      desc: 'A company profile website for a manufacturer of racks and store displays, showcasing products and services.',
      stack: 'Astro, Tailwind CSS, Hostinger',
    },
    {
      name: 'Renaja',
      role: 'Full-Stack Developer',
      year: '2025',
      desc: 'Baby gear and toy rental platform with catalog, transactions, and operations.',
      stack: 'Ruby on Rails, PostgreSQL, Tailwind CSS',
    },
    {
      name: 'Qonnected',
      role: 'Full-Stack Developer',
      year: '2025',
      desc: 'HR technology website for attendance, payroll, and team management.',
      stack: 'PHP, MySQL, JavaScript',
    },
    {
      name: 'Cahaya Madinah',
      role: 'Web Developer & Digital Marketer',
      year: '2026',
      desc: 'Umrah travel website with Meta Ads campaigns, keyword research, and SEO articles.',
      stack: 'Meta Ads, SEO, Web Development',
    },
    {
      name: 'Yatim Mandiri',
      role: 'IT Staff',
      year: '2024',
      desc: 'Web magazine, donation site, and content admin for a national zakat institution.',
      stack: 'Next.js, React, Content Admin',
    },
    {
      name: 'Sanwa ERP',
      role: 'Full-Stack Developer',
      year: '2025',
      desc: 'Internal ERP for inventory, purchasing, finance, and operational workflows.',
      stack: 'Ruby on Rails, PostgreSQL',
    },
    {
      name: 'Creatives IP',
      role: 'Web Developer',
      year: '2026',
      desc: 'Booking portal and client experience for the Cahaya Madinah travel ecosystem.',
      stack: 'Web portal, Booking flow, UX',
    },
  ],
};

const certifications = {
  id: [
    'Harisenin.com — Full Stack Developer Bootcamp (2022–2023)',
    'Sanbercode — React JS Web Frontend (2023)',
    'Coding Studio — Fundamental Jaringan Komputer (2022)',
    'Coding Studio — Dasar Command Linux (2022)',
    'Eduwork — Social Media Specialist Bootcamp (2025–2026)',
    'MySkill — Digital Marketing Bootcamp (2026)',
  ],
  en: [
    'Harisenin.com — Full Stack Developer Bootcamp (2022–2023)',
    'Sanbercode — React JS Web Frontend (2023)',
    'Coding Studio — Computer Networking Fundamentals (2022)',
    'Coding Studio — Linux Command Basics (2022)',
    'Eduwork — Social Media Specialist Bootcamp (2025–2026)',
    'MySkill — Digital Marketing Bootcamp (2026)',
  ],
};

const labels = {
  id: {
    summary: 'Ringkasan',
    experience: 'Pengalaman',
    skills: 'Keahlian',
    build: 'Build',
    grow: 'Grow',
    projects: 'Proyek Pilihan',
    projectsIntro: 'Sebagian website dan produk digital yang sudah saya luncurkan.',
    soft: 'Soft Skills',
    qrTitle: 'Portfolio live',
    qrText: 'Scan untuk melihat karya lengkap dan versi terbaru.',
    education: 'Pendidikan',
    certifications: 'Sertifikasi & Bootcamp',
    languages: 'Bahasa',
    languageValue: 'Bahasa Indonesia (Native), English (Intermediate)',
    softValue: 'Analytical Thinking, Problem Solving, Attention to Detail, Team Collaboration, Time Management, Communication',
  },
  en: {
    summary: 'Summary',
    experience: 'Experience',
    skills: 'Skills',
    build: 'Build',
    grow: 'Grow',
    projects: 'Selected Projects',
    projectsIntro: 'A selection of websites and digital products I have shipped.',
    soft: 'Soft Skills',
    qrTitle: 'Live portfolio',
    qrText: 'Scan to view the full portfolio and latest work.',
    education: 'Education',
    certifications: 'Certifications & Bootcamps',
    languages: 'Languages',
    languageValue: 'Indonesian (Native), English (Intermediate)',
    softValue: 'Analytical Thinking, Problem Solving, Attention to Detail, Team Collaboration, Time Management, Communication',
  },
};

function html(lang) {
  const l = labels[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8" />
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,600&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; }
  body {
    font-family: Inter, Arial, sans-serif;
    color: #1b1916;
    font-size: 9.2pt;
    line-height: 1.45;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  .page { padding: 0; }
  header { display: flex; justify-content: space-between; gap: 24px; padding-bottom: 10px; border-bottom: 2px solid #1b1916; }
  h1 { margin: 0; font-family: Fraunces, Georgia, serif; font-size: 26pt; font-weight: 500; letter-spacing: -0.04em; line-height: 1; }
  .headline { margin-top: 4px; color: #0b5d61; font-size: 8pt; font-weight: 600; letter-spacing: 0.12em; text-transform: uppercase; }
  .contact { flex: 0 0 44%; text-align: right; font-size: 7.4pt; color: #5d574d; line-height: 1.6; white-space: normal; overflow-wrap: anywhere; }
  .contact strong { color: #1b1916; font-weight: 500; }
  .section { margin-top: 14px; }
  .section-title { display: flex; align-items: center; gap: 8px; margin-bottom: 7px; color: #8a8173; font-size: 7pt; font-weight: 600; letter-spacing: 0.16em; text-transform: uppercase; }
  .section-title::after { content: ""; flex: 1; height: 1px; background: #ded5c6; }
  .summary { max-width: 100%; color: #3d3933; }
  .item { break-inside: avoid; margin-bottom: 10px; }
  .item-head { display: flex; justify-content: space-between; gap: 16px; align-items: baseline; }
  .item-company { font-family: Fraunces, Georgia, serif; font-size: 12.5pt; font-weight: 500; letter-spacing: -0.02em; }
  .item-period { color: #8a8173; font-size: 7.2pt; white-space: nowrap; }
  .item-role { margin-top: 1px; color: #0b5d61; font-size: 7.4pt; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; }
  .item-role span { color: #8a8173; font-weight: 400; text-transform: none; letter-spacing: 0; }
  ul { margin: 4px 0 0; padding-left: 12px; }
  li { margin-bottom: 2px; color: #3d3933; }
  li::marker { color: #0b5d61; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 26px; }
  .skill-label { color: #1b1916; font-weight: 600; font-size: 8pt; margin-bottom: 2px; }
  .skill-text { color: #4b463e; font-size: 8.2pt; line-height: 1.5; }
  .edu { display: flex; justify-content: space-between; gap: 12px; margin-bottom: 6px; }
  .edu-name { font-weight: 600; font-size: 8.8pt; }
  .edu-degree { color: #5d574d; font-size: 8pt; }
  .edu-note { color: #8a8173; font-size: 7.4pt; white-space: nowrap; text-align: right; }
  .cert-list { display: grid; grid-template-columns: 1fr 1fr; gap: 3px 24px; padding: 0; margin: 0; list-style: none; }
  .cert-list li { position: relative; padding-left: 10px; color: #4b463e; font-size: 7.8pt; }
  .cert-list li::before { content: ""; position: absolute; left: 0; top: 0.55em; width: 3px; height: 3px; border-radius: 50%; background: #0b5d61; }
  .page-break { break-before: page; }
  .project-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 7px 24px; }
  .project { break-inside: avoid; padding-bottom: 6px; border-bottom: 1px solid #eee8dd; }
  .project-head { display: flex; justify-content: space-between; gap: 10px; align-items: baseline; }
  .project-name { font-family: Fraunces, Georgia, serif; font-size: 10.5pt; font-weight: 500; letter-spacing: -0.02em; }
  .project-year { color: #8a8173; font-size: 7pt; white-space: nowrap; }
  .project-role { margin-top: 1px; color: #0b5d61; font-size: 6.8pt; font-weight: 600; letter-spacing: 0.04em; text-transform: uppercase; }
  .project-desc { margin-top: 2px; color: #4b463e; font-size: 7.6pt; line-height: 1.4; }
  .project-stack { margin-top: 2px; color: #8a8173; font-size: 6.8pt; }
  .portfolio-note { margin-top: 8px; color: #8a8173; font-size: 7pt; }
  .section-intro { margin: -2px 0 8px; color: #5d574d; font-size: 7.8pt; }
  .qr-block { display: flex; align-items: center; gap: 14px; margin-top: 18px; padding-top: 10px; border-top: 1px solid #ded5c6; }
  .qr-block img { width: 62px; height: 62px; }
  .qr-title { color: #1b1916; font-weight: 600; font-size: 8.2pt; }
  .qr-text { color: #5d574d; font-size: 7.4pt; margin-top: 2px; }
  .qr-url { color: #0b5d61; font-size: 7pt; margin-top: 3px; }
  .footer { margin-top: 16px; padding-top: 8px; border-top: 1px solid #ded5c6; color: #9a9183; font-size: 6.8pt; letter-spacing: 0.08em; text-transform: uppercase; display: flex; justify-content: space-between; }
</style>
</head>
<body>
<div class="page">
  <header>
    <div>
      <h1>${profile.name}</h1>
      <div class="headline">${profile.headline[lang]}</div>
    </div>
    <div class="contact">
      ${profile.location[lang]}<br />
      ${profile.phone} · <strong>${profile.email}</strong><br />
      ${profile.linkedin} · ${profile.portfolio}
    </div>
  </header>

  <section class="section">
    <div class="section-title">${l.summary}</div>
    <p class="summary">${summary[lang]}</p>
  </section>

  <section class="section">
    <div class="section-title">${l.experience}</div>
    ${experience.map((item) => `
      <div class="item">
        <div class="item-head">
          <div class="item-company">${item.company}</div>
          <div class="item-period">${item.period[lang]}</div>
        </div>
        <div class="item-role">${item.role[lang]} <span>· ${item.location}</span></div>
        <ul>${item.points[lang].map((point) => `<li>${point}</li>`).join('')}</ul>
      </div>
    `).join('')}
  </section>

  <section class="section">
    <div class="section-title">${l.skills}</div>
    <div class="two-col">
      <div>
        <div class="skill-label">${l.build}</div>
        <div class="skill-text">${skills[lang].build}</div>
      </div>
      <div>
        <div class="skill-label">${l.grow}</div>
        <div class="skill-text">${skills[lang].grow}</div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="section-title">${l.education}</div>
    ${education[lang].map((item) => `
      <div class="edu">
        <div>
          <div class="edu-name">${item.school}</div>
          <div class="edu-degree">${item.degree}</div>
        </div>
        <div class="edu-note">${item.period}${item.note ? `<br />${item.note}` : ''}</div>
      </div>
    `).join('')}
  </section>

  <section class="section page-break">
    <div class="section-title">${l.projects}</div>
    <p class="section-intro">${l.projectsIntro}</p>
    <div class="project-grid">
      ${projects[lang].map((project) => `
        <div class="project">
          <div class="project-head">
            <span class="project-name">${project.name}</span>
            <span class="project-year">${project.year}</span>
          </div>
          <div class="project-role">${project.role}</div>
          <div class="project-desc">${project.desc}</div>
          <div class="project-stack">${project.stack}</div>
        </div>
      `).join('')}
    </div>
    <div class="portfolio-note">Portfolio lengkap: ${profile.portfolio}</div>
  </section>

  <section class="section">
    <div class="section-title">${l.certifications}</div>
    <ul class="cert-list">
      ${certifications[lang].map((cert) => `<li>${cert}</li>`).join('')}
    </ul>
  </section>

  <section class="section">
    <div class="two-col">
      <div>
        <div class="section-title">${l.languages}</div>
        <div class="skill-text">${l.languageValue}</div>
      </div>
      <div>
        <div class="section-title">${l.soft}</div>
        <div class="skill-text">${l.softValue}</div>
      </div>
    </div>
  </section>

  <div class="qr-block">
    <img src="data:image/png;base64,${qrData}" alt="QR code portfolio" />
    <div>
      <div class="qr-title">${l.qrTitle}</div>
      <div class="qr-text">${l.qrText}</div>
      <div class="qr-url">${profile.portfolio}</div>
    </div>
  </div>

  <div class="footer">
    <span>${profile.name} — CV 2026</span>
    <span>${profile.email}</span>
  </div>
</div>
</body>
</html>`;
}

const browser = await chromium.launch({ headless: true });
const context = await browser.newContext();
for (const lang of ['id', 'en']) {
  const page = await context.newPage();
  await page.setContent(html(lang), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({
    path: path.join(outDir, `Aji-Bimantoro-CV-${lang.toUpperCase()}.pdf`),
    format: 'A4',
    printBackground: true,
    margin: { top: '16mm', bottom: '16mm', left: '16mm', right: '16mm' },
    displayHeaderFooter: false,
  });
  console.log('pdf', lang);
  await page.close();
}
await browser.close();
