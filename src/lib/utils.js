export const pad = (n) => String(n).padStart(2, '0')

export const fmtDate = (date) => {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${date}T00:00:00`))
  } catch {
    return date
  }
}

export const fmtDateOnly = (date) => {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(`${date}T00:00:00`))
  } catch {
    return date
  }
}

export const fmtDay = (date) => {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
    }).format(new Date(`${date}T00:00:00`))
  } catch {
    return ''
  }
}

export const fmtShort = (date) => {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(new Date(`${date}T00:00:00`))
  } catch {
    return date
  }
}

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
