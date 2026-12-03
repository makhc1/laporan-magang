import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { DOC_CATEGORIES, KEMHAN_DOC_POLICY } from '../data/seed'
import {
  acquireScrollLock,
  gsap,
  refreshScrollTriggers,
  releaseScrollLock,
} from '../lib/smoothScroll'
import {
  fmtDateOnly,
  isDirectVideoUrl,
  pad,
  parseYouTubeEmbedUrl,
} from '../lib/utils'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  ExpandIcon,
  ExternalLinkIcon,
  PlayIcon,
  ShieldLockIcon,
} from './Icons'

function GalleryImage({ src, alt, onError }) {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  if (!src || failed) {
    return (
      <div className="flex aspect-[16/10] w-full flex-col items-center justify-center gap-2 bg-[var(--bg-subtle)] px-4 text-center text-[var(--text-muted)]">
        <ShieldLockIcon size={24} />
        <span className="font-mono text-[11px]">
          {src ? 'Gambar tidak dapat dimuat' : 'Slot foto belum diunggah'}
        </span>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      width="800"
      height="500"
      loading="lazy"
      decoding="async"
      onError={() => {
        setFailed(true)
        onError?.()
      }}
      className="aspect-[16/10] w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
    />
  )
}

function ImageLightbox({ photos, index, memberMap, onClose, onNavigate }) {
  const photo = index !== null ? photos[index] : null
  const total = photos.length

  useEffect(() => {
    if (!photo) return undefined
    acquireScrollLock()
    const onKey = (event) => {
      if (event.key === 'Escape') {
        onClose()
      } else if (event.key === 'ArrowLeft' && total > 1) {
        onNavigate((index - 1 + total) % total)
      } else if (event.key === 'ArrowRight' && total > 1) {
        onNavigate((index + 1) % total)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      releaseScrollLock()
    }
  }, [index, onClose, onNavigate, photo, total])

  if (!photo) return null

  const author = memberMap.get(photo.memberId)

  return (
    <div
      data-lenis-prevent
      className="modal-backdrop-enter fixed inset-0 z-[95] flex items-center justify-center bg-black/80 p-3 backdrop-blur-[2px] sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="lightbox-title"
        onClick={(e) => e.stopPropagation()}
        className="modal-card-enter surface-card flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden"
        style={{ boxShadow: 'var(--shadow-modal)' }}
      >
        {/* Header Lightbox */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--border-rule)] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
            <span className="font-semibold text-[var(--brand-red)]">
              Foto {pad(index + 1)} / {pad(total)}
            </span>
            <span className="status-pill status-neutral">{photo.category}</span>
            {photo.date ? (
              <span className="text-[var(--text-muted)]">{fmtDateOnly(photo.date)}</span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)] text-[var(--text-primary)] transition-colors hover:border-[var(--brand-red)]"
            aria-label="Tutup lightbox foto"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Area Gambar Utama */}
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-auto bg-[#120d0e] p-3 sm:p-5">
          {photo.imageUrl ? (
            <img
              src={photo.imageUrl}
              alt={photo.title}
              width="1280"
              height="800"
              className="max-h-[58vh] w-auto max-w-full rounded-[2px] object-contain"
            />
          ) : (
            <div className="flex h-64 w-full flex-col items-center justify-center gap-2 text-center text-white/75">
              <ShieldLockIcon size={28} />
              <span className="font-mono text-xs">Foto belum diunggah pada slot ini.</span>
            </div>
          )}

          {total > 1 ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate((index - 1 + total) % total)}
                aria-label="Foto sebelumnya"
                className="absolute left-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded border border-white/25 bg-black/65 text-white transition-colors hover:border-[#d4a84f] hover:bg-[#8f181b]"
              >
                <ChevronLeftIcon size={20} />
              </button>
              <button
                type="button"
                onClick={() => onNavigate((index + 1) % total)}
                aria-label="Foto berikutnya"
                className="absolute right-3 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded border border-white/25 bg-black/65 text-white transition-colors hover:border-[#d4a84f] hover:bg-[#8f181b]"
              >
                <ChevronRightIcon size={20} />
              </button>
            </>
          ) : null}
        </div>

        {/* Caption & Navigasi Bawah */}
        <div className="border-t border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-4 sm:px-6">
          <h3
            id="lightbox-title"
            className="font-serif text-lg font-semibold leading-snug text-[var(--text-primary)] sm:text-xl"
          >
            {photo.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text-secondary)]">
            {photo.caption}
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-rule)] pt-3 text-xs">
            <div className="font-mono text-[var(--text-muted)]">
              {author ? `Dokumentasi oleh: ${author.fullName || author.name}` : 'Tim XI RPL SMKN 20 Jakarta'}
              {photo.classification ? ` · ${photo.classification}` : ''}
            </div>
            <div className="flex items-center gap-2">
              {total > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={() => onNavigate((index - 1 + total) % total)}
                    className="btn-ghost-sm min-h-[40px] text-xs"
                  >
                    Sebelumnya
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate((index + 1) % total)}
                    className="btn-ghost-sm min-h-[40px] text-xs"
                  >
                    Berikutnya
                  </button>
                </>
              ) : null}
              <button type="button" onClick={onClose} className="btn-primary min-h-[40px] text-xs">
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function DocumentationGallery({
  company,
  documentations,
  members = [],
  session,
  onNavigateSection,
  onOpenDashboard,
}) {
  const sectionRef = useRef(null)
  const [activeCategory, setActiveCategory] = useState('Semua')
  const [lightboxIndex, setLightboxIndex] = useState(null)
  const [policyExpanded, setPolicyExpanded] = useState(false)

  const photos = useMemo(
    () => (Array.isArray(documentations?.photos) ? documentations.photos : []),
    [documentations?.photos],
  )
  const video = documentations?.video || null

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const categoryCounts = useMemo(() => {
    const map = new Map()
    for (const cat of DOC_CATEGORIES) map.set(cat, 0)
    for (const photo of photos) {
      const cat = photo.category || 'Lainnya'
      map.set(cat, (map.get(cat) || 0) + 1)
    }
    return map
  }, [photos])

  const filteredPhotos = useMemo(() => {
    if (activeCategory === 'Semua') return photos
    return photos.filter((p) => p.category === activeCategory)
  }, [activeCategory, photos])

  const youtubeEmbedUrl = useMemo(
    () => parseYouTubeEmbedUrl(video?.videoUrl),
    [video?.videoUrl],
  )
  const isDirectVideo = useMemo(
    () => isDirectVideoUrl(video?.videoUrl),
    [video?.videoUrl],
  )

  const closeLightbox = useCallback(() => setLightboxIndex(null), [])

  useEffect(() => {
    setLightboxIndex(null)
    refreshScrollTriggers()
  }, [activeCategory, photos.length])

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap="docs-chapter"]', {
          x: -20,
          opacity: 0,
          duration: 0.55,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: section,
            start: 'top 86%',
            once: true,
            fastScrollEnd: true,
          },
        })

        const videoCard = section.querySelector('[data-gsap="docs-video"]')
        if (videoCard) {
          gsap.from(videoCard, {
            y: 22,
            opacity: 0,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: videoCard,
              start: 'top 87%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }
      }, section)

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  return (
    <section
      id="dokumentasi"
      ref={sectionRef}
      className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)] py-16 md:py-20"
    >
      <div className="editorial-container">
        {/* Header Bagian 03 */}
        <div
          data-gsap="docs-chapter"
          className="chapter-rule mb-8 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="chapter-index">03</span>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Menu 3 · Dokumentasi Kegiatan
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="status-pill status-done">
              {photos.length} Foto · {video ? '1 Video' : '0 Video'}
            </span>
            {session ? (
              <button
                type="button"
                onClick={() => onOpenDashboard?.('docs')}
                className="btn-ghost-sm no-print text-xs"
              >
                Kelola Dokumentasi
              </button>
            ) : null}
          </div>
        </div>

        {/* Judul & Ringkasan */}
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="editorial-heading text-3xl md:text-4xl">
              Galeri Foto Berizin &amp; Video Dokumentasi
            </h2>
            <p className="mt-2 max-w-[68ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Kumpulan bukti dokumentasi kegiatan magang yang mematuhi protokol pengamanan
              Kementerian Pertahanan RI: menampilkan foto berizin di area lobi bersama pembimbing
              dan tim serta tangkapan layar keluaran proyek non-rahasia.
            </p>
          </div>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            Klik foto mana saja untuk membuka Image Lightbox
          </span>
        </div>

        {/* Strip Protokol Pengamanan Area Terbatas Kemhan RI */}
        <div className="mb-8 overflow-hidden rounded border border-[var(--brand-red)]/30 bg-[var(--brand-red-soft)]/55">
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5 text-xs">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--brand-red)]/35 bg-[var(--bg-surface)] text-[var(--brand-red)]">
                <ShieldLockIcon size={16} />
              </span>
              <div className="min-w-0">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-red)]">
                  Protokol Area Terbatas Kemhan RI
                </span>
                <p className="text-xs text-[var(--text-secondary)]">
                  Pengambilan gambar ruang kerja internal, server, dan dokumen kedinasan dilarang;
                  galeri ini khusus menampilkan dokumentasi lobi berizin dan hasil kerja non-rahasia.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setPolicyExpanded((v) => !v)}
              aria-expanded={policyExpanded}
              className="btn-ghost-sm no-print shrink-0 bg-[var(--bg-surface)] text-xs"
            >
              {policyExpanded ? 'Tutup Rincian Aturan' : 'Baca 4 Aturan Keamanan'}
            </button>
          </div>

          <div
            data-open={policyExpanded}
            aria-hidden={!policyExpanded}
            className="disclosure-panel border-t border-[var(--brand-red)]/20 bg-[var(--bg-surface)]"
          >
            <div className="disclosure-inner">
              <div className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5">
                {KEMHAN_DOC_POLICY.rules.map((rule, idx) => (
                  <div key={rule.title} className="subtle-panel p-3.5">
                    <div className="font-mono text-[11px] font-semibold text-[var(--brand-red)]">
                      0{idx + 1} · {rule.title}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                      {rule.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Blok Video Dokumentasi (Minimal 1 Video) */}
        {video ? (
          <div
            data-gsap="docs-video"
            className="surface-card card-ceremonial-top mb-10 overflow-hidden"
          >
            <div className="grid items-stretch lg:grid-cols-12">
              <div className="bg-[#120d0e] lg:col-span-7">
                {youtubeEmbedUrl ? (
                  <iframe
                    src={youtubeEmbedUrl}
                    title={video.title}
                    width="1280"
                    height="720"
                    loading="lazy"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="aspect-video h-full w-full border-0"
                  />
                ) : isDirectVideo ? (
                  <video
                    controls
                    preload="metadata"
                    playsInline
                    poster={video.posterUrl || '/hero/fotosatu.webp'}
                    width="1280"
                    height="720"
                    className="aspect-video h-full w-full bg-black object-contain"
                  >
                    <source src={video.videoUrl} type="video/mp4" />
                    Browser Anda tidak mendukung pemutaran video HTML5.
                  </video>
                ) : (
                  <div className="flex aspect-video h-full flex-col items-center justify-center gap-3 p-6 text-center text-white">
                    <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#d4a84f] bg-[#8f181b]">
                      <PlayIcon size={24} />
                    </div>
                    <p className="max-w-[38ch] text-xs text-white/80">
                      Tautan video belum dipasang. Tambahkan tautan YouTube atau file MP4 melalui
                      Dashboard pada tab Dokumentasi.
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-col justify-between p-6 lg:col-span-5">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    <span className="status-pill status-revision">Video Dokumentasi</span>
                    {video.category ? (
                      <span className="status-pill status-neutral">{video.category}</span>
                    ) : null}
                    {video.date ? (
                      <span className="text-[var(--text-muted)]">{fmtDateOnly(video.date)}</span>
                    ) : null}
                  </div>

                  <h3 className="editorial-heading mt-3 text-xl md:text-2xl">{video.title}</h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {video.caption}
                  </p>
                </div>

                <div className="no-print mt-5 flex flex-wrap gap-2.5 border-t border-[var(--border-rule)] pt-4">
                  {video.externalUrl || company?.youtube ? (
                    <a
                      href={video.externalUrl || company.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline text-xs"
                    >
                      <span>Kanal YouTube Kemhan RI</span>
                      <ExternalLinkIcon size={14} />
                    </a>
                  ) : null}
                  <a
                    href="#kegiatan"
                    onClick={(e) => {
                      e.preventDefault()
                      onNavigateSection?.('#kegiatan')
                    }}
                    className="btn-ghost-sm text-xs"
                  >
                    Lihat Daily Activity
                  </a>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        {/* Filter Kategori Galeri Foto */}
        <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter kategori dokumentasi foto">
            <button
              type="button"
              aria-pressed={activeCategory === 'Semua'}
              onClick={() => setActiveCategory('Semua')}
              className={`filter-tab min-h-[40px] text-xs ${
                activeCategory === 'Semua' ? 'filter-tab-active' : ''
              }`}
            >
              Semua ({photos.length})
            </button>
            {DOC_CATEGORIES.map((category) => {
              const count = categoryCounts.get(category) || 0
              const isActive = activeCategory === category
              return (
                <button
                  key={category}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setActiveCategory(category)}
                  className={`filter-tab min-h-[40px] text-xs ${
                    isActive ? 'filter-tab-active' : ''
                  }`}
                >
                  {category} ({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* Grid Galeri Foto Semantik (<figure> & <figcaption>) */}
        {filteredPhotos.length ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredPhotos.map((photo, idx) => {
              const author = memberMap.get(photo.memberId)
              return (
                <figure
                  key={photo.id}
                  className="surface-card group flex flex-col overflow-hidden transition-colors hover:border-[var(--brand-red)]"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    aria-label={`Perbesar foto ${idx + 1}: ${photo.title}`}
                    className="relative block w-full overflow-hidden border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] text-left"
                  >
                    <GalleryImage src={photo.imageUrl} alt={photo.title} />
                    <span className="no-print absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 rounded border border-white/25 bg-black/70 px-2.5 py-1 font-mono text-[11px] font-medium text-white transition-colors group-hover:bg-[#8f181b]">
                      <ExpandIcon size={13} />
                      <span>Perbesar</span>
                    </span>
                  </button>

                  <figcaption className="flex flex-1 flex-col justify-between p-4">
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
                        <span className="font-semibold text-[var(--brand-red)]">
                          {photo.code || `DOK-${pad(idx + 1)}`}
                        </span>
                        <span className="status-pill status-neutral">{photo.category}</span>
                      </div>

                      <h4 className="mt-2 font-serif text-base font-semibold leading-snug text-[var(--text-primary)]">
                        {photo.title}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {photo.caption}
                      </p>
                    </div>

                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-[var(--border-rule)] pt-2.5 font-mono text-[11px] text-[var(--text-muted)]">
                      <span>{photo.date ? fmtDateOnly(photo.date) : 'Okt - Nov 2026'}</span>
                      <span>{author ? author.name : 'Tim XI RPL'}</span>
                    </div>
                  </figcaption>
                </figure>
              )
            })}
          </div>
        ) : (
          <div className="surface-card p-8 text-center">
            <p className="font-serif text-lg font-semibold text-[var(--text-primary)]">
              Belum ada foto pada kategori {activeCategory}
            </p>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              Pilih kategori lain atau tampilkan seluruh galeri dokumentasi.
            </p>
            <button
              type="button"
              onClick={() => setActiveCategory('Semua')}
              className="btn-outline mt-4 text-xs"
            >
              Tampilkan Semua Foto ({photos.length})
            </button>
          </div>
        )}
      </div>

      {/* Image Lightbox Modal (Fitur JS #4) */}
      <ImageLightbox
        photos={filteredPhotos}
        index={lightboxIndex}
        memberMap={memberMap}
        onClose={closeLightbox}
        onNavigate={setLightboxIndex}
      />
    </section>
  )
}

export default memo(DocumentationGallery)
