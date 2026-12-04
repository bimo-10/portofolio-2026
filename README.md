# Aji Bimantoro — Portfolio 2026

Portfolio bilingual (Indonesia / English) untuk Aji Bimantoro — Full-Stack Developer & Digital Marketer. Dibangun dengan Astro 7, React 19, Tailwind CSS 4, dan Decap CMS.

## Menjalankan lokal

```bash
npm install
npm run dev
```

Buka `http://localhost:4321`.

Untuk menguji dashboard Decap CMS secara lokal:

```bash
npm run cms
```

Lalu buka `http://localhost:4321/admin/index.html` dan klik **Login**. `decap-server` menulis perubahan langsung ke file konten di repo lokal.

## Build

```bash
npm run build
npm run preview
```

Output static ada di `dist/`. Deploy ke Netlify menggunakan `netlify.toml` (`npm run build`, publish `dist`).

## Struktur konten

| File | Isi |
|---|---|
| `src/content/projects.json` | Daftar project |
| `src/content/profile.json` | Nama, headline, bio, foto, statistik |
| `src/content/downloads.json` | Path CV ID/EN, versi, tanggal update |
| `src/content/experience.json` | Timeline pengalaman |
| `src/content/education.json` | Pendidikan |
| `src/content/certifications.json` | Sertifikasi & bootcamp |
| `src/content/skills.json` | Skill, soft skills, bahasa |
| `src/content/seo.json` | Meta title/description dan OG image |
| `src/content/site.json` | Ticker homepage & judul/intro tiap section (menimpa default di `src/i18n/ui.ts`) |
| `src/content/blog/{id,en}/*.mdx` | Catatan: studi kasus & artikel |
| `src/content/docs/**` | Dokumentasi Starlight (`/docs/`, `/en/docs/`) |

Font, warna, dan motion token ada di `src/styles/global.css`.

## Dashboard (Decap CMS)

Dashboard ada di `/admin/` setelah deploy. Login menggunakan akun GitHub yang punya akses push ke repo.

### Fitur

- Tambah/edit/hapus project, upload gambar, atur urutan, featured, dan publish/unpublish.
- Upload PDF CV Indonesia dan English, lengkap dengan versi untuk cache busting.
- Edit profile, hero, experience, education, certifications, skills, dan SEO.
- Tulis/edit catatan (blog) ID & EN, serta halaman dokumentasi Starlight.
- Ubah teks ticker dan judul/intro tiap section lewat **Teks Situs** (field kosong = teks bawaan).
- Setiap publish membuat commit ke GitHub dan memicu build Netlify (±1–2 menit).
- Riwayat konten tersimpan di Git; rollback build bisa dilakukan dari Netlify.

### Setup produksi (sekali)

1. `backend.repo` di `public/admin/config.yml` sudah diarahkan ke `bimo-10/portofolio-2026` (ganti jika repo pindah).
2. Hubungkan repo tersebut ke site Netlify.
3. Buat GitHub OAuth App:
   - Buka GitHub → Settings → Developer settings → OAuth Apps → New OAuth App.
   - Homepage URL: URL site Netlify.
   - Authorization callback URL: `https://api.netlify.com/auth/done`.
4. Di Netlify: **Site configuration → Security → OAuth → Install provider → GitHub**, lalu isi Client ID dan Client Secret.
5. Deploy ulang. Buka `/admin/` dan login dengan GitHub.
6. Pastikan hanya akun yang punya akses push ke repo yang bisa mengedit.

> `/admin` sudah diberi `noindex` lewat `_headers` dan tidak ditautkan dari situs publik.

### Ganti CV

1. Buka **CV & Downloads** di dashboard.
2. Upload PDF baru untuk CV Indonesia dan/atau English.
3. Pilih file tersebut di field CV.
4. Ubah **Versi** (contoh `2026-12-01`) agar browser tidak memakai cache PDF lama.
5. Publish.

Link download di situs otomatis memakai `?v=<versi>`.

### Tambah project

1. Buka **Projects → Semua project → Add projects**.
2. Isi ID unik, urutan, kategori, tahun, status, URL, gambar, dan konten ID/EN.
3. Publish.

Project dengan `status: offline` atau `campaign` tidak akan menampilkan link publik. Gunakan **Project cover** jika gambar adalah cover desain, bukan screenshot asli.

## Palet

Palette utama: Petrol Editorial — page background warm paper `#F3F0E7`, section `#EAE6DA`, card `#FBF7EE`, ink `#0B1C1B`, petrol cyan `#0B5D61`, aqua `#8FD6D4`, muted `#5E655D`, line `#D8D2C5`, contact/footer `#0B3E3F`. Hindari gradient biru-ungu, neon glow, dan glassmorphism agar tidak terasa seperti template AI.

## Catatan privasi

- Website hanya menampilkan email, LinkedIn, dan kota. Nomor HP tidak ditampilkan di situs; nomor HP hanya ada di PDF CV.
- Dokumen sensitif dari paket lamaran (ijazah, transkrip, SKCK) **tidak** dipublikasikan.
- CV PDF yang dapat diunduh adalah CV profesional yang dibuat khusus, bukan paket lamaran asli.

## Motion & aksesibilitas

- **Work “Living Index”**: preview project berganti mengikuti scroll; hover/focus mengunci preview sementara; counter `01 / 12`.
- **Experience “Year Rail”**: year marker sticky berubah mengikuti role yang sedang dibaca.
- **Credentials “Paper Stack”**: kartu sertifikat sticky dan menumpuk seperti kertas di desktop; grid biasa di mobile.
- **Contact curtain**: band kertas terangkat saat section contact masuk viewport; header ikut inverted.
- **Rail thread**: garis progress cyan mengikuti scroll di samping kiri.
- Hero memakai animasi CSS; konten tetap ada di HTML dan terlihat tanpa JavaScript.
- `prefers-reduced-motion` mematikan parallax, cursor label, ticker, dan reveal panjang.
- Work index punya padanan keyboard focus; filter memakai `aria-pressed`.
- Contact form memakai Netlify Forms; submission tetap berfungsi tanpa JavaScript lewat halaman `/thanks/`.
- Print stylesheet menonaktifkan animasi dan merapikan halaman.

## Kredit aset

- Foto profil menggunakan foto pribadi dengan background Arsenal dihapus dan dikomposisikan ke background cyan/paper. File foto asli tidak disertakan di repo. Foto formal lama tetap tersimpan di `public/images/profile/aji-portrait.webp` sebagai cadangan.
- Screenshot project diambil dari website publik masing-masing.
- Project cover untuk Sanwa, Creatives IP, Enviro Facility, dan Dewa Rackindo adalah visual editorial, bukan screenshot asli.
- Ikon UI menggunakan [Lucide](https://lucide.dev).
- Font: Fraunces, Inter, JetBrains Mono via Fontsource.
