# Website Laporan Kegiatan Magang Industri (Ditjen Kuathan Kemhan RI)

Website laporan kegiatan Praktik Kerja Lapangan (PKL) siswa Kelas XI Rekayasa Perangkat Lunak (RPL) **SMK Negeri 20 Jakarta** di **Direktorat Jenderal Kekuatan Pertahanan (Ditjen Kuathan) Kementerian Pertahanan Republik Indonesia** untuk periode **1 Oktober sampai 30 November 2026**.

## Identitas Tim Siswa

- **Sekolah:** SMK Negeri 20 Jakarta (Jl. Melati No. 24, Cilandak Barat, Jakarta Selatan)
- **Kelas / Jurusan:** XI Rekayasa Perangkat Lunak (RPL)
- **Instansi Penempatan:** Direktorat Jenderal Kekuatan Pertahanan (Ditjen Kuathan) Kementerian Pertahanan RI, Jl. Tanah Abang Timur No. 7, Jakarta Pusat 10110
- **Anggota Kelompok (5 Siswa):**
  1. **Ahmad** (Pengembangan Web / Web Developer)
  2. **Abimanyu** (Jaringan LAN / Network Admin)
  3. **Rafly** (E-Arsip & Database / Database Engineer)
  4. **Fero** (Dashboard & Monitoring / Dashboard Analyst)
  5. **Alfi** (Desain & Laporan / UI/UX & Dokumentasi)

## Kelengkapan 4 Menu Utama

1. **Menu 1: Biodata Instansi / Perusahaan (`#perusahaan`)**
   - Menampilkan profil resmi Ditjen Kuathan Kemhan RI: nama instansi, monogram/slot logo, alamat Jl. Tanah Abang Timur No. 7, bidang usaha dan mandat, sejarah singkat, tugas pokok dan 5 fungsi utama, visi dan misi, struktur organisasi Eselon I dan II (Setditjen, Dit SDM, Dit Mat, Dit Fasjas, Dit Kes), kontak resmi, serta biodata pembimbing industri yang dapat disunting di Dashboard.
2. **Menu 2: Daily Activity / Jurnal Kegiatan (`#kegiatan`)**
   - Memuat 24 entri kronologis (melebihi syarat minimal 20 entri) selama 1 Oktober sampai 30 November 2026 dengan **5 komponen wajib** pada setiap entri: **Tanggal, Hari, Aktivitas, Deskripsi, dan Hasil**.
   - Dilengkapi pencarian kata kunci, filter bulan (Oktober / November / Semua), filter per anggota, pilihan tampilan **Timeline Interaktif**, **Tabel 5 Kolom**, dan **Kalender Kegiatan**, modal rincian aktivitas, serta grafik statistik berbasis data nyata.
3. **Menu 3: Dokumentasi (`#dokumentasi`)**
   - Memuat galeri **10 slot foto** berketerangan (caption) lengkap mencakup seluruh kategori (*Lingkungan Kerja, Aktivitas Pekerjaan, Briefing / Diskusi, Proses Pengerjaan Proyek, Hasil Kerja, Tim & Pembimbing*) dengan **Image Lightbox** bernavigasi keyboard.
   - Memuat **1 dokumentasi video** yang mendukung pemutaran file video langsung (MP4/WebM) maupun embed YouTube.
4. **Menu 4: Tentang Kami / Profil Siswa (`#tentang`)**
   - Menampilkan portofolio lengkap masing-masing dari 5 siswa: foto profil, nama lengkap, NIS, kelas, jurusan RPL, nama sekolah, tempat magang, bidang kompetensi yang dikuasai, software/tools yang digunakan, pengalaman magang, proyek hasil kerja, serta tautan media sosial profesional.

## Fitur Interaktif & Poin Bonus

- **8 Fitur Interaktif JavaScript:**
  1. Mobile Navigation (menu hamburger responsif pada layar smartphone dan tablet)
  2. Search Daily Activity (pencarian kata kunci real-time)
  3. Filter Bulan (Oktober 2026, November 2026, Semua)
  4. Image Lightbox (modal perbesar foto dengan navigasi tombol dan keyboard `ArrowLeft`/`ArrowRight`/`Escape`)
  5. Back to Top (tombol kembali cepat ke atas halaman)
  6. Dark / Light Mode (pengubah tema terang dan gelap yang tersimpan otomatis)
  7. Interactive Timeline (akordeon linimasa + modal rincian aktivitas)
  8. Active Navigation / Scroll Spy (penanda otomatis menu yang sedang dilihat)
- **Poin Bonus:**
  - Cetak / Export laporan ke PDF (`@media print` bersih di mode terang maupun gelap)
  - QR Code SVG murni offline menuju tautan website
  - Grafik statistik distribusi bulanan, progres hari kerja, dan kategori kegiatan
  - Kalender kegiatan Oktober dan November 2026
  - Modal detail aktivitas
  - Dashboard pengelolaan mandiri (CRUD Jurnal 5 komponen, Biodata Instansi, Upload Foto/Video, Profil Siswa, Backup/Import JSON) dengan dukungan **Supabase Realtime** sekaligus **Mode Cadangan Lokal (Offline Ready)**.

## Teknologi yang Dipakai

- **HTML5 Semantik** (`header`, `nav`, `main`, `section`, `article`, `figure`, `figcaption`, `footer`)
- **CSS3 & Tailwind CSS 4** (tema terang/gelap berbasis CSS variables, tipografi *Newsreader*, *Plus Jakarta Sans*, *IBM Plex Mono*, dan tata letak cetak PDF)
- **JavaScript (ES2022+) + React 19 + Vite 8**
- **Motion** (animasi transisi ringan yang menghormati `prefers-reduced-motion`)
- **React Router 7** (navigasi URL per anggota `/squad/:memberId`, `/login`, `/dashboard`)
- **Supabase PostgreSQL + LocalStorage Fallback** (tetap berjalan penuh secara lokal tanpa internet maupun tersinkronisasi online)

## Cara Menjalankan Website

### 1. Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Buka alamat yang muncul di terminal (biasanya `http://localhost:5173`). Website langsung berfungsi penuh secara lokal menggunakan penyimpanan browser tanpa perlu konfigurasi tambahan.

### 2. Build Produksi & Pratinjau

```bash
npm run build
npm run preview
```

Hasil build siap dipublikasikan ke Vercel, Netlify, atau GitHub Pages berada di folder `dist/`.

### 3. Sinkronisasi Database Online Supabase (Opsional)

1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** lalu jalankan seluruh isi skrip [supabase/schema.sql](supabase/schema.sql).
3. Salin `.env.example` menjadi `.env.local` dan isi `VITE_SUPABASE_URL` serta `VITE_SUPABASE_ANON_KEY` (gunakan Publishable/Anon Key, bukan Secret Key).
4. Jalankan ulang `npm run dev`.

## Akun Login Dashboard

Klik tombol **Kelola Data / Login Anggota** di navigasi atas atau kunjungi `/login`:

- **Anggota:** username `ahmad`, `abimanyu`, `rafly`, `fero`, atau `alfi` dengan password default `magang2026`.
- **Administrator:** username `admin` dengan password default `pkl2026` (bisa mengelola seluruh anggota, biodata instansi, dan dokumentasi).

## Struktur Proyek

```text
src/
  main.jsx                       Entry React dan definisi rute
  App.jsx                        Koordinator tema, scroll spy, rute, dan bagian utama
  index.css                      Token warna Light/Dark, tipografi editorial, dan @media print
  data/seed.js                   Data awal Ditjen Kuathan, 5 siswa, 24 draf jurnal, 10 foto + 1 video
  lib/
    useData.js                   Manajemen state lokal-first + sinkronisasi Supabase Realtime
    supabase.js                  Klien Supabase dan mapper kompatibel skema lama/baru
    auth.js                      Autentikasi anggota dan administrator
    pkl.js                       Perhitungan hari kerja 1 Oktober sampai 30 November 2026
    utils.js                     Format tanggal/hari Indonesia, parser YouTube, helper
    qrcode.js                    Generator QR Code SVG murni offline (ISO/IEC 18004)
  components/
    Nav.jsx                      Navigasi 4 menu, Scroll Spy, Dark/Light toggle, Mobile Drawer
    Hero.jsx                     Sampul editorial laporan dan lembar identitas dokumen
    CompanyProfile.jsx           Menu 1: Biodata Instansi Ditjen Kuathan Kemhan RI
    DailyActivity.jsx            Menu 2: Jurnal 5 komponen (Timeline, Tabel, Kalender)
    ActivityCharts.jsx           Grafik statistik bulanan, progres, dan kategori
    ActivityModal.jsx            Modal rincian 5 komponen aktivitas
    DocumentationGallery.jsx     Menu 3: Video dokumentasi, galeri 10 foto, dan Image Lightbox
    StudentProfiles.jsx          Menu 4: Profil 5 peserta didik dan daftar proyek
    Footer.jsx                   Kolofon dokumen dan kartu QR Code website
    QrCodeCard.jsx               Komponen SVG QR Code + tombol salin tautan
    BackToTop.jsx                Tombol cepat kembali ke atas halaman
    LoginPage.jsx                Halaman login anggota dan admin
    Dashboard.jsx                Dashboard CRUD Jurnal, Instansi, Dokumentasi, Profil, Backup JSON
    Icons.jsx                    Ikon SVG antarmuka fungsional
supabase/
  schema.sql                     Skema PostgreSQL Supabase lengkap dan idempoten
```
