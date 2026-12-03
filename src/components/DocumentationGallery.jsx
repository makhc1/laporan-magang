import { memo, useLayoutEffect, useRef } from 'react'
import { KEMHAN_DOC_POLICY } from '../data/seed'
import { gsap } from '../lib/smoothScroll'
import { ExternalLinkIcon, ShieldLockIcon } from './Icons'

function DocumentationGallery({
  company,
  onNavigateSection,
}) {
  const sectionRef = useRef(null)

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

        const panel = section.querySelector('[data-gsap="docs-restricted"]')
        if (panel) {
          gsap.from(panel, {
            y: 24,
            opacity: 0,
            duration: 0.62,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: panel,
              start: 'top 86%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }

        const rules = section.querySelectorAll('[data-gsap="docs-rule"]')
        if (rules.length) {
          gsap.from(rules, {
            y: 18,
            opacity: 0,
            duration: 0.48,
            stagger: 0.065,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: rules[0],
              start: 'top 88%',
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
          className="chapter-rule mb-10 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="chapter-index">03</span>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Menu 3 · Protokol Dokumentasi Kemhan RI
            </span>
          </div>
          <span className="status-pill status-revision">RESTRICTED · DILARANG MEMOTRET</span>
        </div>

        {/* Panel Utama Pemberitahuan Protokol Pengamanan */}
        <div
          data-gsap="docs-restricted"
          className="surface-card card-ceremonial-top overflow-hidden"
        >
          {/* Strip klasifikasi atas */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-rule)] bg-[var(--brand-red-soft)] px-6 py-3 font-mono text-xs">
            <span className="inline-flex items-center gap-2 font-semibold uppercase tracking-[0.08em] text-[var(--brand-red)]">
              <ShieldLockIcon size={16} />
              <span>{KEMHAN_DOC_POLICY.classification}</span>
            </span>
            <span className="text-[var(--text-secondary)]">
              Ditjen Kuathan · Kementerian Pertahanan RI
            </span>
          </div>

          <div className="p-6 md:p-8 lg:p-10">
            <div className="grid items-start gap-8 lg:grid-cols-12">
              {/* Kolom Kiri: Pernyataan Restricted */}
              <div className="lg:col-span-7">
                <div className="inline-flex items-center gap-2 rounded border border-[var(--brand-red)]/40 bg-[var(--brand-red-soft)] px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-[var(--brand-red)]">
                  <span>Akses Visual Terbatas (No Photography / No Recording)</span>
                </div>

                <h2 className="editorial-heading mt-4 text-2xl md:text-3xl lg:text-[2.15rem]">
                  {KEMHAN_DOC_POLICY.headline}
                </h2>

                <p className="mt-4 max-w-[62ch] text-sm leading-relaxed text-[var(--text-secondary)] md:text-[15px]">
                  {KEMHAN_DOC_POLICY.summary}
                </p>

                <div className="no-print mt-6 flex flex-wrap gap-3">
                  <a
                    href="#kegiatan"
                    onClick={(e) => {
                      e.preventDefault()
                      onNavigateSection?.('#kegiatan')
                    }}
                    className="btn-primary text-xs"
                  >
                    Lihat Catatan di Daily Activity
                  </a>

                  {company?.website ? (
                    <a
                      href={company.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline text-xs"
                    >
                      <span>Situs Resmi Ditjen Kuathan</span>
                      <ExternalLinkIcon size={14} />
                    </a>
                  ) : null}

                  {company?.youtube ? (
                    <a
                      href={company.youtube}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-outline text-xs"
                    >
                      <span>YouTube Kemhan RI</span>
                      <ExternalLinkIcon size={14} />
                    </a>
                  ) : null}
                </div>
              </div>

              {/* Kolom Kanan: Stempel Status Pengamanan */}
              <div className="lg:col-span-5">
                <div className="subtle-panel flex flex-col justify-between p-6">
                  <div className="flex items-start justify-between gap-3 border-b border-[var(--border-rule)] pb-4">
                    <div>
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-gold-text)]">
                        Status Dokumentasi
                      </div>
                      <div className="mt-1 font-serif text-xl font-semibold text-[var(--text-primary)]">
                        RESTRICTED AREA
                      </div>
                    </div>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded border border-[var(--brand-red)]/40 bg-[var(--brand-red-soft)] text-[var(--brand-red)]">
                      <ShieldLockIcon size={22} />
                    </div>
                  </div>

                  <dl className="divide-y divide-[var(--border-rule)] text-xs">
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="font-mono text-[var(--text-muted)]">Foto Dalam Gedung</dt>
                      <dd className="font-mono font-semibold text-[var(--brand-red)]">
                        Tidak Diperkenankan
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="font-mono text-[var(--text-muted)]">Foto Ruang Kerja</dt>
                      <dd className="font-mono font-semibold text-[var(--brand-red)]">
                        Tidak Diperkenankan
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="font-mono text-[var(--text-muted)]">Rekaman Video</dt>
                      <dd className="font-mono font-semibold text-[var(--brand-red)]">
                        Tidak Diperkenankan
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-3 py-2.5">
                      <dt className="font-mono text-[var(--text-muted)]">Alasan Pembatasan</dt>
                      <dd className="text-right font-medium text-[var(--text-primary)]">
                        Kerahasiaan Negara &amp; Objek Vital
                      </dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>

            {/* 4 Poin Ketentuan Pengamanan */}
            <div className="mt-8 grid gap-4 border-t border-[var(--border-rule)] pt-7 sm:grid-cols-2">
              {KEMHAN_DOC_POLICY.rules.map((rule, idx) => (
                <article
                  key={rule.title}
                  data-gsap="docs-rule"
                  className="subtle-panel p-4"
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] font-semibold text-[var(--brand-crimson)]">
                    <span>0{idx + 1}</span>
                    <span className="uppercase tracking-[0.05em] text-[var(--brand-gold-text)]">
                      Protokol Keamanan
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-serif text-base font-semibold text-[var(--text-primary)]">
                    {rule.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                    {rule.detail}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default memo(DocumentationGallery)
