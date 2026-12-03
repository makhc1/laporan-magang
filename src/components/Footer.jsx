import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SCHOOL_INFO } from '../data/seed'
import { gsap } from '../lib/smoothScroll'
import { NAV_ITEMS } from './Nav'
import QrCodeCard from './QrCodeCard'
import { ExternalLinkIcon, MapPinIcon, PrinterIcon } from './Icons'

const FOOTER_MAPS = [
  {
    id: 'smkn20',
    tag: 'Sekolah Asal',
    name: SCHOOL_INFO.name,
    address: 'Jl. Melati No. 24, Cilandak Barat, Jakarta Selatan 12430',
    embedUrl:
      'https://www.google.com/maps?q=SMK+Negeri+20+Jakarta,+Jl.+Melati+No.24,+Cilandak+Barat,+Jakarta+Selatan&hl=id&z=16&output=embed',
    openUrl:
      'https://www.google.com/maps/search/?api=1&query=SMK+Negeri+20+Jakarta+Jl+Melati+No+24+Cilandak+Barat+Jakarta+Selatan',
  },
  {
    id: 'ditjen-kuathan',
    tag: 'Instansi Penempatan',
    name: 'Ditjen Kuathan Kemhan RI',
    address: 'Jl. Tanah Abang Timur No. 7, Gambir, Jakarta Pusat 10110',
    embedUrl:
      'https://www.google.com/maps?q=Ditjen+Kuathan+Kemhan+RI,+Jl.+Tanah+Abang+Timur+No.7,+Gambir,+Jakarta+Pusat&hl=id&z=16&output=embed',
    openUrl:
      'https://www.google.com/maps/search/?api=1&query=Ditjen+Kuathan+Kemhan+RI+Jl+Tanah+Abang+Timur+No+7+Gambir+Jakarta+Pusat',
  },
]

function Footer({
  company,
  members = [],
  session,
  onNavigateSection,
  onOpenDashboard,
  onOpenLogin,
  onPrint,
}) {
  const footerRef = useRef(null)
  const mapsSentinelRef = useRef(null)
  const [mapsReady, setMapsReady] = useState(false)

  // Muat iframe Google Maps hanya saat pengguna mendekati footer (menghemat bandwidth & beban render awal)
  useEffect(() => {
    if (mapsReady) return undefined
    const target = mapsSentinelRef.current
    if (!target || typeof IntersectionObserver === 'undefined') {
      setMapsReady(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setMapsReady(true)
          observer.disconnect()
        }
      },
      { rootMargin: '500px 0px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [mapsReady])

  useLayoutEffect(() => {
    const footer = footerRef.current
    if (!footer) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap="footer-col"]', {
          y: 20,
          opacity: 0,
          duration: 0.55,
          stagger: 0.09,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: footer,
            start: 'top 90%',
            once: true,
            fastScrollEnd: true,
          },
        })
      }, footer)
      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  return (
    <footer
      ref={footerRef}
      className="border-t-2 border-t-[#8f181b] bg-[var(--bg-surface)] py-12 text-sm text-[var(--text-secondary)]"
    >
      <div className="editorial-container">
        {/* 3 Zona Kolofon Laporan (Bukan footer SaaS 4 kolom generik) */}
        <div className="grid gap-8 border-b border-[var(--border-rule)] pb-10 lg:grid-cols-12">
          {/* Zona 1: Kolofon Dokumen & Atribusi Resmi */}
          <div data-gsap="footer-col" className="lg:col-span-5">
            <div className="flex items-center gap-3">
              <img
                src={company?.logoUrl || '/logo-kemhan.webp'}
                alt="Logo Kementerian Pertahanan RI"
                width="40"
                height="40"
                loading="lazy"
                decoding="async"
                className="h-10 w-10 shrink-0 object-contain"
              />
              <div>
                <div className="font-serif text-lg font-semibold text-[var(--text-primary)]">
                  Laporan Magang Industri 2026
                </div>
                <div className="font-mono text-[11px] text-[var(--text-muted)]">
                  {SCHOOL_INFO.name} · {SCHOOL_INFO.major}
                </div>
              </div>
            </div>

            <p className="mt-4 max-w-[48ch] text-xs leading-relaxed text-[var(--text-secondary)]">
              Disusun sebagai pemenuhan Ujian Praktik Laporan Kegiatan Magang Industri periode 1
              Oktober sampai 30 November 2026 di {company.name}, {company.parentInstitution}.
            </p>
            <p className="mt-2 font-mono text-[11px] text-[var(--text-muted)]">
              Sekolah: {SCHOOL_INFO.address}
            </p>
            {members.length ? (
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                <strong className="font-semibold text-[var(--text-primary)]">Tim XI RPL:</strong>{' '}
                {members.map((m) => m.fullName || m.name).join(', ')}
              </p>
            ) : null}
            <div className="mt-3 flex flex-wrap gap-3 text-xs">
              {SCHOOL_INFO.website ? (
                <a
                  href={SCHOOL_INFO.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--brand-navy)] hover:underline"
                >
                  <span>Situs SMKN 20 Jakarta</span>
                  <ExternalLinkIcon size={12} />
                </a>
              ) : null}
              {company?.website ? (
                <a
                  href={company.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[var(--brand-navy)] hover:underline"
                >
                  <span>Situs Ditjen Kuathan</span>
                  <ExternalLinkIcon size={12} />
                </a>
              ) : null}
            </div>
          </div>

          {/* Zona 2: Navigasi Langsung 4 Menu Utama & Aksi Cepat */}
          <div data-gsap="footer-col" className="lg:col-span-3">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
              Indeks Bagian
            </div>
            <ul className="mt-3 space-y-2 text-xs">
              {NAV_ITEMS.map((item) => (
                <li key={item.id}>
                  <a
                    href={item.href}
                    onClick={(e) => {
                      e.preventDefault()
                      onNavigateSection(item.href)
                    }}
                    className="inline-flex items-center gap-2 py-1 text-[var(--text-secondary)] transition-colors hover:text-[var(--brand-navy)]"
                  >
                    <span className="font-mono text-[11px] text-[var(--text-muted)]">
                      {item.code}
                    </span>
                    <span className="font-medium">{item.label}</span>
                  </a>
                </li>
              ))}
            </ul>

            <div className="no-print mt-4 flex flex-wrap gap-2">
              <button type="button" onClick={onPrint} className="btn-ghost-sm text-xs">
                <PrinterIcon size={14} />
                <span>Cetak PDF</span>
              </button>
              <button
                type="button"
                onClick={session ? () => onOpenDashboard('journals') : onOpenLogin}
                className="btn-ghost-sm text-xs"
              >
                {session ? 'Buka Dashboard' : 'Login Anggota'}
              </button>
            </div>
          </div>

          {/* Zona 3: QR Code Tautan Website (Poin Bonus) */}
          <div data-gsap="footer-col" className="lg:col-span-4">
            <QrCodeCard compact />
          </div>
        </div>

        {/* Peta Lokasi: SMKN 20 Jakarta & Ditjen Kuathan Kemhan RI */}
        <div
          ref={mapsSentinelRef}
          data-gsap="footer-col"
          className="border-b border-[var(--border-rule)] py-8"
          aria-label="Peta lokasi sekolah dan instansi magang"
        >
          <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
              <MapPinIcon size={14} />
              <span>Peta Lokasi</span>
            </div>
            <span className="font-mono text-[11px] text-[var(--text-muted)]">
              SMKN 20 Jakarta &amp; Ditjen Kuathan Kemhan RI
            </span>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {FOOTER_MAPS.map((loc) => (
              <div
                key={loc.id}
                className="subtle-panel flex flex-col overflow-hidden"
              >
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-rule)] px-4 py-3">
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-gold-text)]">
                      {loc.tag}
                    </div>
                    <div className="mt-0.5 font-serif text-base font-semibold text-[var(--text-primary)]">
                      {loc.name}
                    </div>
                    <p className="mt-0.5 font-mono text-[11px] text-[var(--text-muted)]">
                      {loc.address}
                    </p>
                  </div>

                  <a
                    href={loc.openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="no-print inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--brand-red)] hover:text-[var(--brand-red)] sm:min-h-[36px] sm:px-2.5 sm:py-1"
                  >
                    <span>Buka Maps</span>
                    <ExternalLinkIcon size={12} />
                  </a>
                </div>

                <div className="no-print bg-[var(--bg-canvas)]">
                  {mapsReady ? (
                    <iframe
                      src={loc.embedUrl}
                      title={`Peta lokasi ${loc.name}`}
                      width="600"
                      height="220"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                      className="footer-map-frame"
                    />
                  ) : (
                    <div
                      className="flex h-[220px] items-center justify-center font-mono text-xs text-[var(--text-muted)]"
                      aria-hidden="true"
                    >
                      Memuat peta lokasi...
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Baris Hak Cipta & Pengesahan */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] text-[var(--text-muted)]">
          <span>
            &copy; 2026 Tim Magang XI RPL {SCHOOL_INFO.name} · Penempatan {company.shortName}
          </span>
          <span>Siap dijalankan lokal maupun publikasi online</span>
        </div>
      </div>
    </footer>
  )
}

export default memo(Footer)
