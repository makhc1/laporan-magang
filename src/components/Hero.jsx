import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { PKL_TOTAL_DAYS } from '../lib/pkl'
import { HERO_TEAM_PHOTOS, SCHOOL_INFO } from '../data/seed'
import { gsap, usePrefersReducedMotion } from '../lib/smoothScroll'
import { pad } from '../lib/utils'
import { PrinterIcon } from './Icons'

function AnimatedCount({ value, suffix = '' }) {
  const numRef = useRef(null)
  const prevRef = useRef(0)

  useEffect(() => {
    const node = numRef.current
    if (!node) return undefined
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reduced) {
      node.textContent = `${value}${suffix}`
      prevRef.current = value
      return undefined
    }

    const counter = { val: prevRef.current }
    const tween = gsap.to(counter, {
      val: value,
      duration: 0.9,
      delay: prevRef.current === 0 ? 0.25 : 0,
      ease: 'power2.out',
      onUpdate: () => {
        node.textContent = `${Math.round(counter.val)}${suffix}`
      },
      onComplete: () => {
        prevRef.current = value
      },
    })
    return () => tween.kill()
  }, [value, suffix])

  return (
    <span ref={numRef}>
      {value}
      {suffix}
    </span>
  )
}

function Hero({
  data,
  syncStatus,
  session,
  onNavigateSection,
  onSelectMember,
  onOpenLogin,
  onOpenDashboard,
  onPrint,
}) {
  const sectionRef = useRef(null)
  const bgLayerRef = useRef(null)
  const copyColRef = useRef(null)
  const cardColRef = useRef(null)
  const reduce = usePrefersReducedMotion()

  const { company, members, journals, documentations } = data
  const photoCount = documentations?.photos?.length || 0

  const customHeroUrl = String(company.heroPhotoUrl || '').trim()
  const slides = customHeroUrl
    ? [{ src: customHeroUrl, label: `Foto latar ${company.shortName}` }]
    : HERO_TEAM_PHOTOS

  const [activeSlide, setActiveSlide] = useState(0)
  const [paused, setPaused] = useState(false)
  const [inView, setInView] = useState(true)
  const [tabVisible, setTabVisible] = useState(
    () => (typeof document === 'undefined' ? true : !document.hidden),
  )
  // Lazy-mount slide 1..N setelah render awal agar tidak menghambat LCP slide 0
  const [mountedSlides, setMountedSlides] = useState(() => [0])

  useEffect(() => {
    setActiveSlide(0)
    setMountedSlides([0])
  }, [customHeroUrl])

  // Pastikan slide aktif & slide berikutnya sudah dimuat sebelum transisi
  useEffect(() => {
    if (slides.length <= 1) return undefined
    const nextIdx = (activeSlide + 1) % slides.length
    setMountedSlides((prev) => {
      if (prev.includes(activeSlide)) return prev
      return [...prev, activeSlide]
    })

    const preloadNext = () => {
      setMountedSlides((prev) => (prev.includes(nextIdx) ? prev : [...prev, nextIdx]))
    }

    if (typeof window !== 'undefined' && 'requestIdleCallback' in window) {
      const id = window.requestIdleCallback(preloadNext, { timeout: 2200 })
      return () => window.cancelIdleCallback(id)
    }
    const timer = window.setTimeout(preloadNext, 1600)
    return () => window.clearTimeout(timer)
  }, [activeSlide, slides.length])

  // Hentikan rotasi slideshow saat Hero di luar viewport atau tab tidak aktif
  useEffect(() => {
    const section = sectionRef.current
    if (!section || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { threshold: 0.05 },
    )
    observer.observe(section)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (reduce || paused || !inView || !tabVisible || slides.length <= 1) return undefined
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length)
    }, 6000)
    return () => window.clearInterval(timer)
  }, [paused, reduce, inView, tabVisible, slides.length])

  // Koreografi masuk GSAP + Multi-Layer Parallax ScrollTrigger (single matchMedia, scrub 1:1 dengan Lenis)
  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        // 1. Koreografi masuk bertahap (Editorial Hero Timeline)
        const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
        tl.from('[data-gsap="hero-topbar"]', {
          y: -12,
          opacity: 0,
          duration: 0.45,
          clearProps: 'transform,opacity',
        })
          .from(
            '[data-gsap="hero-item"]',
            {
              y: 26,
              opacity: 0,
              duration: 0.65,
              stagger: 0.075,
              clearProps: 'transform,opacity',
            },
            '-=0.25',
          )
          .from(
            '[data-gsap="hero-card"]',
            {
              y: 32,
              opacity: 0,
              duration: 0.7,
              clearProps: 'transform,opacity',
            },
            '-=0.52',
          )
          .from(
            '[data-gsap="hero-controls"]',
            {
              y: 14,
              opacity: 0,
              duration: 0.45,
              clearProps: 'transform,opacity',
            },
            '-=0.35',
          )

        // 2. Parallax layer 1: Background foto landscape sinkron langsung dengan Lenis
        if (bgLayerRef.current) {
          gsap.fromTo(
            bgLayerRef.current,
            { yPercent: -6, scale: 1.14 },
            {
              yPercent: 10,
              scale: 1.14,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }
      }, section)

      return () => ctx.revert()
    })

    // 3. Parallax layer 2 & 3 (desktop): terdaftar pada matchMedia yang sama agar bersih saat unmount/StrictMode
    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px)', () => {
      const ctx = gsap.context(() => {
        if (copyColRef.current) {
          gsap.fromTo(
            copyColRef.current,
            { y: 0 },
            {
              y: -24,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }
        if (cardColRef.current) {
          gsap.fromTo(
            cardColRef.current,
            { y: 0 },
            {
              y: 20,
              ease: 'none',
              scrollTrigger: {
                trigger: section,
                start: 'top top',
                end: 'bottom top',
                scrub: true,
              },
            },
          )
        }
      }, section)

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  const currentSlide = slides[activeSlide] || slides[0]

  const statusText =
    syncStatus === 'connected'
      ? 'Tersinkronisasi (Supabase Realtime)'
      : syncStatus === 'loading' || syncStatus === 'syncing'
        ? 'Memuat sinkronisasi data...'
        : 'Mode Lokal Browser (Siap Offline)'

  const handleSelectSlide = (idx) => {
    setMountedSlides((prev) => (prev.includes(idx) ? prev : [...prev, idx]))
    setActiveSlide(idx)
  }

  return (
    <section
      id="beranda"
      ref={sectionRef}
      className="relative overflow-hidden border-b border-[var(--border-rule)] bg-[var(--bg-canvas)] pt-[7.5rem] pb-12 md:pt-[8.5rem] md:pb-16 lg:pt-[9.5rem] lg:pb-20"
    >
      {/* Background Foto Landscape Tim Magang (4 foto asli) + Parallax Layer */}
      <div className="no-print pointer-events-none absolute inset-0 z-0 overflow-hidden" aria-hidden="true">
        <div
          ref={bgLayerRef}
          data-parallax="hero-bg"
          className="absolute inset-0"
        >
          {slides.map((slide, idx) => {
            if (!mountedSlides.includes(idx) && idx !== activeSlide) return null
            const isPrimary = idx === 0
            return (
              <img
                key={slide.src}
                src={slide.src}
                srcSet={slide.srcSet}
                sizes="100vw"
                alt=""
                width="1280"
                height="720"
                loading={isPrimary ? 'eager' : 'lazy'}
                fetchPriority={isPrimary ? 'high' : 'low'}
                decoding={isPrimary ? 'sync' : 'async'}
                className={`absolute inset-0 h-full w-full object-cover object-center ${
                  reduce ? '' : 'transition-opacity duration-700 ease-out'
                } ${idx === activeSlide ? 'opacity-100' : 'opacity-0'}`}
              />
            )
          })}
        </div>
        <div className="hero-photo-scrim absolute inset-0" />
        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[var(--bg-canvas)]/55 via-[var(--bg-canvas)]/20 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[var(--bg-canvas)] to-transparent" />
      </div>

      <div className="editorial-container relative z-10">
        {/* Garis kepala editorial atas */}
        <div
          data-gsap="hero-topbar"
          className="mb-8 flex flex-wrap items-center justify-between gap-2 border-y border-[var(--border-strong)]/70 bg-transparent py-2.5 font-mono text-xs text-[var(--text-primary)]"
        >
          <span>LAPORAN KEGIATAN MAGANG INDUSTRI · {SCHOOL_INFO.grade.toUpperCase()}</span>
          <span className="font-semibold text-[var(--brand-gold-text)]">
            PERIODE 1 OKTOBER - 30 NOVEMBER 2026
          </span>
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Kolom kiri: Judul utama editorial dan ringkasan laporan */}
          <div ref={copyColRef} data-parallax="hero-copy" className="lg:col-span-7">
            <p
              data-gsap="hero-item"
              className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--brand-red)]"
            >
              {SCHOOL_INFO.name} · {SCHOOL_INFO.major}
            </p>

            <h1
              data-gsap="hero-item"
              className="editorial-heading text-[clamp(2.2rem,4.6vw,3.65rem)]"
            >
              Dokumentasi Magang Industri di {company.shortName}
            </h1>

            <p
              data-gsap="hero-item"
              className="mt-5 max-w-[60ch] text-base leading-relaxed text-[var(--text-primary)] md:text-[17px]"
            >
              Arsip kegiatan Praktik Kerja Lapangan (PKL) selama dua bulan oleh lima peserta
              didik kelas XI RPL di {company.name}, {company.parentInstitution}. Website ini
              merangkum profil instansi penempatan, jurnal kegiatan harian terverifikasi,
              dokumentasi foto dan video berizin, serta portofolio kompetensi seluruh anggota tim.
            </p>

            {/* Aksi spesifik kontekstual (R-15) */}
            <div data-gsap="hero-item" className="no-print mt-7 flex flex-wrap gap-3">
              <a
                href="#kegiatan"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigateSection('#kegiatan')
                }}
                className="btn-primary"
              >
                Buka Daily Activity
              </a>
              <a
                href="#perusahaan"
                onClick={(e) => {
                  e.preventDefault()
                  onNavigateSection('#perusahaan')
                }}
                className="btn-outline"
              >
                Baca Biodata Instansi
              </a>
              <button type="button" onClick={onPrint} className="btn-outline">
                <PrinterIcon size={16} />
                <span>Cetak / Export PDF</span>
              </button>
              <button
                type="button"
                onClick={session ? () => onOpenDashboard('journals') : onOpenLogin}
                className="btn-accent"
              >
                {session ? 'Buka Dashboard' : 'Login Anggota'}
              </button>
            </div>

            {/* Baris cepat menuju profil 5 anggota */}
            <div
              data-gsap="hero-item"
              className="mt-9 border-t border-[var(--border-strong)]/80 pt-5"
            >
              <div className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                Tim Peserta Magang ({members.length} Siswa)
              </div>
              <div className="flex flex-wrap gap-2">
                {members.map((m) => (
                  <a
                    key={m.id}
                    href="#tentang"
                    onClick={(e) => {
                      e.preventDefault()
                      onSelectMember(m.id)
                      onNavigateSection('#tentang')
                    }}
                    className="inline-flex min-h-[40px] items-center gap-2 rounded border border-[var(--border-rule)] bg-[var(--bg-surface)]/95 px-3 py-1.5 text-sm transition-colors hover:border-[var(--brand-red)] hover:bg-[var(--bg-subtle)]"
                  >
                    <span className="font-semibold text-[var(--text-primary)]">{m.name}</span>
                    <span className="text-xs text-[var(--text-muted)]">· {m.division}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Kolom kanan: Lembar Kendali Dokumen Resmi */}
          <div
            ref={cardColRef}
            data-parallax="hero-card"
            className="lg:col-span-5"
          >
            <aside
              data-gsap="hero-card"
              className="surface-card card-ceremonial-top bg-[var(--bg-surface)]/95 p-6"
              aria-label="Ringkasan identitas laporan"
            >
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
                <h2 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  Lembar Identitas Laporan
                </h2>
                <span className="font-mono text-[11px] font-semibold text-[var(--brand-gold-text)]">
                  TA 2026
                </span>
              </div>

              <dl className="divide-y divide-[var(--border-rule)] text-sm">
                <div className="grid grid-cols-[110px_1fr] gap-2 py-2.5">
                  <dt className="font-mono text-xs text-[var(--text-muted)]">Instansi</dt>
                  <dd className="font-medium text-[var(--text-primary)]">{company.shortName}</dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-2 py-2.5">
                  <dt className="font-mono text-xs text-[var(--text-muted)]">Alamat</dt>
                  <dd className="text-[var(--text-secondary)]">{company.address}</dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-2 py-2.5">
                  <dt className="font-mono text-xs text-[var(--text-muted)]">Sekolah</dt>
                  <dd className="text-[var(--text-secondary)]">
                    {SCHOOL_INFO.name} ({SCHOOL_INFO.grade})
                  </dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-2 py-2.5">
                  <dt className="font-mono text-xs text-[var(--text-muted)]">Periode</dt>
                  <dd className="text-[var(--text-secondary)]">
                    1 Oktober - 30 November 2026 ({PKL_TOTAL_DAYS} hari kerja)
                  </dd>
                </div>
                <div className="grid grid-cols-[110px_1fr] gap-2 py-2.5">
                  <dt className="font-mono text-xs text-[var(--text-muted)]">Penyimpanan</dt>
                  <dd className="font-mono text-xs text-[var(--brand-forest)]">{statusText}</dd>
                </div>
              </dl>

              {/* Rekap angka nyata berbasis data aplikasi */}
              <div className="mt-5 grid grid-cols-2 gap-3 border-t border-[var(--border-rule)] pt-5">
                <div className="subtle-panel px-3.5 py-3">
                  <div className="font-serif text-2xl font-bold text-[var(--text-primary)]">
                    <AnimatedCount value={journals.length} />
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    Entri Daily Activity
                  </div>
                </div>
                <div className="subtle-panel px-3.5 py-3">
                  <div className="font-serif text-2xl font-bold text-[var(--brand-red)]">
                    <AnimatedCount value={photoCount} suffix=" + 1" />
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    Foto &amp; Video Berizin
                  </div>
                </div>
                <div className="subtle-panel px-3.5 py-3">
                  <div className="font-serif text-2xl font-bold text-[var(--text-primary)]">
                    <AnimatedCount value={members.length} />
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    Siswa Peserta PKL
                  </div>
                </div>
                <div className="subtle-panel px-3.5 py-3">
                  <div className="font-serif text-2xl font-bold text-[var(--text-primary)]">
                    <AnimatedCount value={PKL_TOTAL_DAYS} />
                  </div>
                  <div className="font-mono text-[11px] text-[var(--text-muted)]">
                    Hari Kerja Okt-Nov
                  </div>
                </div>
              </div>
            </aside>
          </div>
        </div>

        {/* Kontrol Pemilih Foto Background Landscape + Tombol Jeda (R-39) */}
        {slides.length > 1 ? (
          <div
            data-gsap="hero-controls"
            className="no-print mt-8 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-rule)] bg-[var(--bg-surface)]/92 px-4 py-2.5 text-xs"
            aria-label="Kontrol foto latar belakang Hero"
          >
            <div className="flex min-w-0 items-center gap-2 font-mono text-[var(--text-secondary)]">
              <span className="font-semibold text-[var(--brand-gold-text)]">
                Foto {pad(activeSlide + 1)}/{pad(slides.length)}
              </span>
              <span className="truncate">{currentSlide.label}</span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <div className="flex items-center gap-1" role="group" aria-label="Pilih foto latar">
                {slides.map((slide, idx) => {
                  const isActive = idx === activeSlide
                  return (
                    <button
                      key={slide.src}
                      type="button"
                      onClick={() => handleSelectSlide(idx)}
                      aria-label={`Tampilkan foto latar ${idx + 1}: ${slide.label}`}
                      aria-pressed={isActive}
                      className={`min-h-[36px] min-w-[36px] rounded border px-2 font-mono text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-[#8f181b] bg-[#8f181b] text-white'
                          : 'border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--brand-red)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {pad(idx + 1)}
                    </button>
                  )
                })}
              </div>

              {!reduce ? (
                <button
                  type="button"
                  onClick={() => setPaused((v) => !v)}
                  aria-pressed={paused}
                  aria-label={
                    paused ? 'Putar pergantian foto latar otomatis' : 'Jeda pergantian foto latar'
                  }
                  className="btn-ghost-sm min-h-[36px] px-2.5 font-mono text-xs"
                >
                  {paused ? 'Putar' : 'Jeda'}
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </section>
  )
}

export default memo(Hero)
