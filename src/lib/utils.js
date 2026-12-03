export const pad = (n) => String(n).padStart(2, '0')

const fullDateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const dateOnlyFormatter = new Intl.DateTimeFormat('id-ID', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

const dayOnlyFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
})

const shortDateFormatter = new Intl.DateTimeFormat('id-ID', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})

const fullDateCache = new Map()
const dateOnlyCache = new Map()
const dayOnlyCache = new Map()
const shortDateCache = new Map()

function formatCached(cache, formatter, date, fallback) {
  if (!date) return fallback
  const cached = cache.get(date)
  if (cached !== undefined) return cached
  try {
    const formatted = formatter.format(new Date(`${date}T00:00:00`))
    cache.set(date, formatted)
    return formatted
  } catch {
    return fallback
  }
}

export const fmtDate = (date) => formatCached(fullDateCache, fullDateFormatter, date, date)

export const fmtDateOnly = (date) => formatCached(dateOnlyCache, dateOnlyFormatter, date, date)

export const fmtDay = (date) => formatCached(dayOnlyCache, dayOnlyFormatter, date, '')

export const fmtShort = (date) => formatCached(shortDateCache, shortDateFormatter, date, date)

export const STATUS_COLORS = {
  Selesai: '#1f5c42',
  Berjalan: '#7a540e',
  Revisi: '#8f181b',
}

export const byDate = (a, b) => {
  if (a.date === b.date) return String(a.id).localeCompare(String(b.id))
  return a.date < b.date ? -1 : 1
}

export const autoTitle = (desc, maxWords = 9) => {
  const clean = String(desc || '')
    .replace(/\s+/g, ' ')
    .trim()
  if (!clean) return 'Kegiatan Magang'

  const words = clean.split(' ')
  const slice = words.slice(0, maxWords).join(' ')
  const title = slice.charAt(0).toUpperCase() + slice.slice(1)
  return words.length > maxWords ? `${title}...` : title
}

/**
 * Mengubah URL YouTube standar (watch?v=, youtu.be/, shorts/, embed/) menjadi URL embed resmi.
 * Mengembalikan null jika bukan tautan video YouTube spesifik.
 */
export function parseYouTubeEmbedUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase()
    let videoId = ''

    if (host === 'youtu.be') {
      videoId = parsed.pathname.split('/').filter(Boolean)[0] || ''
    } else if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v') || ''
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || ''
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || ''
      }
    }

    if (/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
      return `https://www.youtube-nocookie.com/embed/${videoId}`
    }
    return null
  } catch {
    return null
  }
}

export function isDirectVideoUrl(url) {
  const raw = String(url || '').trim()
  if (!raw) return false
  if (raw.startsWith('data:video/') || raw.startsWith('blob:')) return true
  return /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(raw)
}

export function getInitials(name) {
  const parts = String(name || '')
    .replace(/\[.*?\]/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (!parts.length) return 'SW'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase()
}

export const LEGACY_RESULT_FALLBACK = 'Tersimpan sebagai keluaran kegiatan harian.'

/**
 * Menghasilkan ringkasan keluaran (Hasil) yang spesifik dan relevan berdasarkan judul,
 * deskripsi, dan kategori kegiatan ketika kolom result belum tersedia pada skema lama.
 */
export function deriveJournalResult({ title = '', desc = '', category = '' } = {}) {
  const text = `${category} ${title} ${desc}`.toLowerCase()

  if (text.includes('kecelakaan')) {
    return 'Izin sakit tercatat dan telah dikonfirmasi resmi kepada pembimbing lapangan.'
  }
  if (text.includes('asesmen bakat') || text.includes('abm')) {
    return 'Kegiatan Asesmen Bakat Minat (ABM) di sekolah diikuti dengan izin resmi dari pembimbing.'
  }
  if (text.includes('psikotes')) {
    return 'Kegiatan psikotes di sekolah diikuti dengan keterangan izin resmi kepada pembimbing.'
  }
  if (text.includes('pertandingan') || text.includes('tanding')) {
    return 'Izin mengikuti kegiatan pertandingan tercatat resmi dengan persetujuan pembimbing.'
  }
  if (text.includes('izin sakit') || category.toLowerCase() === 'izin / sakit') {
    return 'Ketidakhadiran karena izin/sakit tercatat resmi dengan pemberitahuan ke pembimbing.'
  }
  if (text.includes('work from home') || text.includes('wfh')) {
    if (text.includes('zoom')) {
      return 'Sesi rapat daring Zoom bagi pegawai WFH berjalan lancar tanpa gangguan koneksi.'
    }
    return 'Tugas magang jarak jauh (WFH) terlaksana sesuai arahan divisi dan dilaporkan tepat waktu.'
  }
  if (text.includes('pamitan') || text.includes('penutupan')) {
    return 'Seluruh tugas hari terakhir rampung dan penutupan magang terlaksana tertib bersama staf unit.'
  }
  if (text.includes('dfir')) {
    return 'Modul perangkat bantu DFIR bertambah fungsinya dan siap diuji untuk analisis teknis dokumen.'
  }
  if (text.includes('si-arsip')) {
    return 'Progres pengembangan aplikasi web SI-ARSIP tercatat dan fitur berjalan sesuai kebutuhan arsip.'
  }
  if (text.includes('digital signage')) {
    return 'Skrip tampilan digital signage selesai dibangun dan siap digunakan pada layar informasi internal.'
  }
  if (text.includes('truenas') || text.includes('server nas')) {
    return 'Konfigurasi penyimpanan Server NAS berjalan stabil dan siap digunakan oleh unit kerja.'
  }
  if (text.includes('videotron')) {
    return 'Materi tampilan videotron selesai disunting dan tampil sesuai pengaturan di area instansi.'
  }
  if (text.includes('running text')) {
    return 'Pembaruan teks berjalan (running text) berhasil diterapkan dan tampil akurat.'
  }
  if (text.includes('logo kemhan')) {
    return 'Draf final elemen visual logo Kementerian Pertahanan selesai disusun dan siap pakai.'
  }
  if (text.includes('penyuntingan aset foto') || text.includes('mengedit foto')) {
    return 'Berkas foto dokumentasi selesai disunting dan siap digunakan untuk kebutuhan visual unit.'
  }
  if (text.includes('ruang server')) {
    return 'Memahami tata letak ruang server serta prosedur keamanan operasional perangkat server instansi.'
  }
  if (text.includes('briefing') || text.includes('tata tertib') || text.includes('aturan')) {
    return 'Memahami tata tertib Kementerian Pertahanan RI, etika kerja, dan alur tugas pada divisi penempatan.'
  }
  if (text.includes('perkenalan') || text.includes('orientasi') || text.includes('pengenalan') || text.includes('observasi')) {
    return 'Mengenal lingkungan kerja, ruangan unit, serta alur tugas dasar yang akan dijalankan selama magang.'
  }
  if (text.includes('bios') || text.includes('instalasi ulang windows')) {
    return 'Sistem operasi Windows berhasil diinstal ulang dan pengaturan BIOS laptop kembali normal.'
  }
  if (text.includes('reset password') || text.includes('kata sandi')) {
    return 'Akses perangkat laptop berhasil dipulihkan dan siap digunakan kembali oleh pegawai.'
  }
  if (text.includes('crimping') || text.includes('kabel lan') || text.includes('jalur kabel')) {
    return 'Kabel dan koneksi jaringan LAN berhasil diperbaiki sehingga perangkat kembali terhubung stabil.'
  }
  if (text.includes('baterai')) {
    return 'Baterai laptop selesai diganti dan daya perangkat kembali berfungsi optimal.'
  }
  if (text.includes('komputer server')) {
    return 'Pemeriksaan dan perawatan komputer server selesai dilakukan untuk menjaga kestabilan layanan.'
  }
  if (text.includes('printer')) {
    return 'Perangkat printer berhasil dikonfigurasi dan teruji dapat mencetak dokumen dengan baik.'
  }
  if (text.includes('smartboard')) {
    return 'Aplikasi dashboard berhasil terpasang dan berjalan lancar pada smartboard TV TU SDM.'
  }
  if (text.includes('aplikasi input surat') || text.includes('aplikasi input data')) {
    return 'Aplikasi pencatatan surat terbaru berhasil terpasang dan siap dipakai tanpa kendala performa.'
  }
  if (text.includes('pembersihan') || text.includes('cleaning') || text.includes('membersihkan')) {
    return 'Komponen perangkat keras PC bersih dari debu dan performa perangkat kembali optimal.'
  }
  if (text.includes('upgrade') || text.includes('peningkatan')) {
    return 'Peningkatan perangkat komputer pegawai selesai dikerjakan dan teruji berjalan stabil.'
  }
  if (text.includes('perawatan') || text.includes('service')) {
    return 'Perangkat komputer kerja selesai diperiksa dan kembali siap menunjang aktivitas pegawai.'
  }
  if (text.includes('pengantaran') && text.includes('laptop')) {
    return 'Perangkat laptop diterima dengan baik dan aman oleh pegawai di ruangan tujuan.'
  }
  if (text.includes('operator') || text.includes('zoom')) {
    return 'Perangkat presentasi dan rapat daring beroperasi lancar sesuai jadwal tanpa kendala teknis.'
  }
  if (text.includes('perpustakaan')) {
    return 'Data koleksi buku tercatat rapi pada sistem inventaris perpustakaan Ditjen Kuathan.'
  }
  if (text.includes('backup') || text.includes('flashdisk')) {
    return 'Seluruh catatan surat akhir periode terbarui dan tersimpan aman pada media cadangan flashdisk.'
  }
  if (text.includes('disposisi')) {
    return 'Lembar disposisi surat tercatat lengkap pada aplikasi pengelolaan surat TU SDM.'
  }
  if (text.includes('migrasi') || text.includes('memindahkan') || text.includes('pemindahan')) {
    return 'Berkas dan data arsip surat terpindah rapi ke sistem penyimpanan baru tanpa ada file tertinggal.'
  }
  if (text.includes('verifikasi') || text.includes('rekonsiliasi') || text.includes('pencocokan') || text.includes('pengecekan')) {
    return 'Kesesuaian dan kelengkapan data surat fisik maupun digital terverifikasi dengan akurat.'
  }
  if (text.includes('penamaan berkas') || text.includes('standardisasi')) {
    return 'Struktur penamaan berkas arsip surat menjadi seragam sehingga mudah ditelusuri kembali.'
  }
  if (text.includes('penelusuran') || text.includes('pencarian')) {
    return 'Arsip surat yang dicari berhasil ditemukan berdasarkan nomor surat dan tanggal penerbitan.'
  }
  if (text.includes('takah')) {
    return 'Surat masuk dan tata naskah (takah) tercatat, dipindai, serta diterima oleh ruangan tujuan.'
  }
  if (text.includes('fotokopi') || text.includes('penggandaan') || text.includes('pencetakan')) {
    return 'Dokumen kerja selesai dicetak dan digandakan dengan rapi untuk kebutuhan administrasi unit.'
  }
  if (text.includes('revisi')) {
    return 'Perbaikan dan revisi dokumen operasional selesai disusun sesuai catatan staf unit.'
  }
  if (text.includes('surat') || text.includes('arsip') || text.includes('dokumen')) {
    return 'Berkas surat dan catatan administrasi terdata tertib pada sistem arsip unit penempatan.'
  }

  return 'Kegiatan operasional harian terlaksana dengan tertib sesuai arahan pembimbing lapangan.'
}
