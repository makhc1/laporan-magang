# Website Laporan Kegiatan Magang Industri (Ditjen Kuathan Kemhan RI)

Website laporan kegiatan Praktik Kerja Lapangan (PKL) siswa Kelas XI Rekayasa Perangkat Lunak (RPL) **SMK Negeri 20 Jakarta** di **Direktorat Jenderal Kekuatan Pertahanan (Ditjen Kuathan) Kementerian Pertahanan Republik Indonesia** untuk periode **1 Oktober sampai 30 November 2026**.

## Identitas Tim Siswa

- **Sekolah:** SMK Negeri 20 Jakarta (Jl. Melati No. 24, Cilandak Barat, Jakarta Selatan 12430)
- **Kelas / Jurusan:** XI Rekayasa Perangkat Lunak (RPL)
- **Instansi Penempatan:** Direktorat Jenderal Kekuatan Pertahanan (Ditjen Kuathan) Kementerian Pertahanan RI, Jl. Tanah Abang Timur No. 7, Gambir, Jakarta Pusat 10110
- **Pembimbing Industri:** Mayor Surono (Pembimbing Magang, Tata Usaha (TU) Setditjen Kuathan Kemhan RI)
- **Anggota Kelompok (5 Siswa):**
  1. **Ahmad Putra Ramadhan** (NIS: `14425`) · Insiptala / IT Helper & Support
  2. **Abimanyu Wisnu Mukti** (NIS: `14424`) · TU / Administrasi TU SDM
  3. **Rafly Maulana Ismail** (NIS: `14452`) · TU / Adminsitrasi TU Materiil
  4. **Fero Safa Wahyudi** (NIS: `14436`) ·  Insiptala / Administrasi Insiptala
  5. **Alfi Masrur Kurnianto** (NIS: `14445`) · TU / Administrasi Fasjas

## Kelengkapan 4 Menu Utama

1. **Menu 1: Biodata Instansi / Perusahaan (`#perusahaan`)**
   - Menampilkan profil resmi Ditjen Kuathan Kemhan RI: nama instansi, logo resmi Kemhan RI, alamat lengkap Jl. Tanah Abang Timur No. 7 Gambir Jakarta Pusat 10110, bidang usaha, sejarah singkat, tugas pokok dan 5 fungsi utama, visi dan misi, struktur organisasi Eselon I dan II (Dirjen, Setditjen, Dit SDM, Dit Mat, Dit Fasjas, Dit Kes), tautan kanal resmi (Website, YouTube, Instagram Kemhan RI), serta biodata pembimbing industri yang dapat disunting melalui Dashboard.
2. **Menu 2: Daily Activity / Jurnal Kegiatan (`#kegiatan`)**
   - Memuat jurnal kegiatan kronologis selama periode 1 Oktober sampai 30 November 2026 (24 entri seed offline, tersinkronisasi penuh dengan data live Supabase) dengan **5 komponen wajib** pada setiap entri: **Tanggal, Hari, Aktivitas, Deskripsi, dan Hasil**.
   - Dilengkapi pencarian kata kunci real-time, filter bulan (Oktober / November / Semua), filter per anggota, 3 pilihan tampilan (**Timeline Interaktif**, **Tabel 5 Kolom**, dan **Kalender Kegiatan** dengan modal multi-entri per tanggal), modal rincian aktivitas, serta grafik statistik periode dan distribusi kategori.
3. **Menu 3: Dokumentasi (`#dokumentasi`)**
   - Menyertakan keterangan **Protokol Area Terbatas Kemhan RI** (larangan pemotretan ruang kerja internal, server, dan dokumen rahasia).
   - Menampilkan **1 video dokumentasi lokal MP4** (`public/video/dokumentasi-magang-2026.mp4`) yang diputar langsung di website (serta mendukung embed YouTube melalui Dashboard) dan tautan kanal YouTube resmi Kemhan RI.
   - Menampilkan galeri **10 foto berizin dan tangkapan layar hasil kerja non-rahasia** lengkap dengan keterangan (`<figure>` / `<figcaption>`), filter 6 kategori (*Lingkungan Kerja, Aktivitas Pekerjaan, Briefing / Diskusi, Proses Pengerjaan Proyek, Hasil Kerja, Tim & Pembimbing*), serta **Image Lightbox** dengan navigasi tombol dan keyboard (`ArrowLeft`, `ArrowRight`, `Escape`).
4. **Menu 4: Tentang Kami / Profil Siswa (`#tentang`)**
   - Menampilkan portofolio lengkap masing-masing dari 5 siswa: foto profil, nama lengkap, NIS, kelas XI RPL, jurusan RPL, nama sekolah SMK Negeri 20 Jakarta, tempat magang, bidang kompetensi yang dikuasai, software/tools yang digunakan, pengalaman magang, proyek hasil kerja, tabel ringkasan tim, serta tautan media sosial profesional.

## Fitur Interaktif JavaScript (8 dari 8 Opsi) & Poin Bonus

- **8 Fitur Interaktif JavaScript:**
  1. **Mobile Navigation:** Menu hamburger responsif pada layar smartphone dan tablet
  2. **Search Daily Activity:** Pencarian jurnal kegiatan real-time lintas tanggal, judul, deskripsi, hasil, dan anggota
  3. **Filter Bulan:** Penyaring kegiatan Oktober 2026, November 2026, atau Semua
  4. **Image Lightbox:** Modal perbesar foto galeri dengan navigasi klik dan keyboard (`ArrowLeft` / `ArrowRight` / `Escape`)
  5. **Back to Top:** Tombol cepat kembali ke bagian atas halaman
  6. **Dark / Light Mode:** Pengubah tema terang dan gelap yang tersimpan otomatis di `localStorage`
  7. **Interactive Timeline:** Akordeon linimasa kegiatan + modal rincian 5 komponen
  8. **Active Navigation (Scroll Spy):** Penanda otomatis menu bagian yang sedang dilihat
- **Poin Bonus Terimplementasi:**
  - Animasi loading awal (`LoadingScreen`) yang menghormati `prefers-reduced-motion`
  - Animasi scroll dan parallax halus (GSAP ScrollTrigger + Lenis)
  - Grafik statistik distribusi bulanan, cakupan 43 hari kerja, dan kategori kegiatan
  - Kalender kegiatan Oktober dan November 2026 (mendukung banyak entri per tanggal)
  - Modal detail aktivitas
  - QR Code SVG murni offline (ISO/IEC 18004) menuju alamat website
  - Cetak / Export laporan ke PDF (`@media print` bersih untuk mode terang maupun gelap)
  - Dashboard pengelolaan mandiri (CRUD Jurnal 5 komponen, Biodata Instansi, Dokumentasi Foto/Video, Profil Siswa, Backup/Import JSON) dengan dukungan **Supabase Realtime** + **Mode Cadangan Lokal (Offline Ready)**

## Teknologi yang Dipakai

- **React 19 + Vite 8 (JavaScript ES2022+):** Framework utama berbasis komponen dengan JSX yang merender struktur **HTML5 semantik** (`header`, `nav`, `main`, `section`, `article`, `aside`, `figure`, `figcaption`, `table`, `dl`, `video`, `footer`) serta build produksi statis siap deploy
- **Tailwind CSS 4 + CSS3:** Sistem token warna Merah-Putih-Emas Kemhan RI (Light/Dark via CSS variables), tipografi *Newsreader*, *Plus Jakarta Sans*, *IBM Plex Mono*, responsivitas multi-perangkat, dan tata letak cetak `@media print`
- **React Router 7:** Navigasi rute anggota (`/squad/:memberId`), `/login`, dan `/dashboard`
- **GSAP ScrollTrigger & Lenis:** Animasi scroll dan smooth scrolling yang menghormati `prefers-reduced-motion`
- **Supabase PostgreSQL + LocalStorage Fallback:** Sinkronisasi realtime saat online dan tetap berjalan penuh secara lokal saat offline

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

Hasil build produksi berada di folder `dist/` dan siap dipublikasikan ke Vercel, Netlify, atau GitHub Pages.

### 3. Sinkronisasi Database Online Supabase (Opsional)

1. Buat proyek baru di [supabase.com](https://supabase.com).
2. Buka **SQL Editor** lalu jalankan seluruh isi skrip `supabase/schema.sql`.
3. Salin `.env.example` menjadi `.env.local` dan isi `VITE_SUPABASE_URL` serta `VITE_SUPABASE_ANON_KEY` (gunakan Publishable/Anon Key, bukan Secret Key).
4. Jalankan ulang `npm run dev`.

## Link Website Online

- **Repositori GitHub:** `https://github.com/makhc1/laporan-magang`
- **Tautan Publikasi Online:** *(Isi URL Vercel / GitHub Pages setelah proses deploy terbaru)*

## Akun Login Dashboard

Klik tombol **Kelola Data / Login Anggota** di navigasi atas atau kunjungi `/login`:

- **Anggota:** username `ahmad`, `abimanyu`, `rafly`, `fero`, atau `alfi` dengan password default `magang2026`.
- **Administrator:** username `admin` dengan password default `pkl2026` (dapat mengelola seluruh anggota, biodata instansi, dan dokumentasi).

## Struktur Proyek

```text
public/
  logo-kemhan.webp / .png        Logo resmi Kementerian Pertahanan RI
  hero/                          4 foto asli tim & pembimbing di lobi Ditjen Kuathan
  docs/                          6 tangkapan layar keluaran proyek non-rahasia (WebP)
  video/                         Video dokumentasi lokal MP4 (dokumentasi-magang-2026.mp4)
  characters/                    Aset gambar profil anggota
screenshots/                     6 tangkapan layar pengumpulan (desktop, mobile, 4 menu utama)
src/
  main.jsx                       Entry React dan definisi rute
  App.jsx                        Koordinator tema, scroll spy, rute, dan seluruh bagian utama
  index.css                      Token warna Light/Dark, tipografi editorial, dan @media print
  data/seed.js                   Data awal Ditjen Kuathan, 5 siswa (nama lengkap + NIS), 24 jurnal, 10 foto + 1 video
  lib/
    useData.js                   Manajemen state lokal-first + sinkronisasi Supabase Realtime
    supabase.js                  Klien Supabase dan mapper kompatibel skema lama/baru
    auth.js                      Autentikasi anggota dan administrator
    pkl.js                       Perhitungan 43 hari kerja 1 Oktober sampai 30 November 2026
    utils.js                     Format tanggal/hari Indonesia, parser YouTube, helper video
    qrcode.js                    Generator QR Code SVG murni offline (ISO/IEC 18004)
    smoothScroll.js              Integrasi Lenis + GSAP ScrollTrigger + scroll lock
  components/
    LoadingScreen.jsx            Animasi loading awal ringan (menghormati prefers-reduced-motion)
    Nav.jsx                      Navigasi 4 menu, Scroll Spy, Dark/Light toggle, Mobile Drawer
    Hero.jsx                     Sampul editorial laporan dan lembar identitas dokumen
    CompanyProfile.jsx           Menu 1: Biodata Instansi Ditjen Kuathan Kemhan RI
    DailyActivity.jsx            Menu 2: Jurnal 5 komponen (Timeline, Tabel, Kalender)
    ActivityCharts.jsx           Grafik statistik bulanan, progres 43 hari kerja, dan kategori
    ActivityModal.jsx            Modal rincian 5 komponen (mendukung multi-entri per tanggal)
    DocumentationGallery.jsx     Menu 3: Protokol Kemhan, video MP4/YouTube, galeri 10 foto + Lightbox
    StudentProfiles.jsx          Menu 4: Profil 5 peserta didik (nama lengkap, NIS, kompetensi, proyek)
    Footer.jsx                   Kolofon dokumen, nama 5 siswa, peta lokasi, dan kartu QR Code
    QrCodeCard.jsx               Komponen SVG QR Code + tombol salin tautan
    BackToTop.jsx                Tombol cepat kembali ke atas halaman
    LoginPage.jsx                Halaman login anggota dan admin
    Dashboard.jsx                Dashboard CRUD Jurnal, Instansi, Dokumentasi, Profil, Backup JSON
    Icons.jsx                    Ikon SVG antarmuka fungsional
supabase/
  schema.sql                     Skema PostgreSQL Supabase lengkap dan idempoten
