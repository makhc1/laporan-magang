import { memo, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gsap } from '../lib/smoothScroll'
import { ExternalLinkIcon, MapPinIcon } from './Icons'

function BuildingPortraitCard({ company, session, onOpenDashboard }) {
  const [imgFailed, setImgFailed] = useState(false)
  const photoUrl = String(company.buildingPhotoUrl || '').trim()

  useEffect(() => {
    setImgFailed(false)
  }, [photoUrl])

  const hasValidPhoto = Boolean(photoUrl) && !imgFailed

  return (
    <figure className="surface-card card-ceremonial-top overflow-hidden">
      <div className="relative bg-[var(--bg-subtle)]">
        {hasValidPhoto ? (
          <img
            src={photoUrl}
            alt={`Foto portrait gedung ${company.shortName || company.name}`}
            width="480"
            height="600"
            loading="lazy"
            decoding="async"
            onError={() => setImgFailed(true)}
            className="aspect-[4/5] w-full object-cover object-center"
          />
        ) : (
          <div
            className="flex aspect-[4/5] w-full flex-col items-center justify-center p-6 text-center"
            role="img"
            aria-label="Placeholder foto portrait gedung Ditjen Kuathan Kemhan RI"
          >
            <div className="flex h-full w-full flex-col items-center justify-center rounded border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)]/75 px-5 py-6">
              <span className="flex h-12 w-12 items-center justify-center rounded border border-[var(--brand-red)]/35 bg-[var(--brand-red-soft)] text-[var(--brand-red)]">
                <MapPinIcon size={22} />
              </span>
              <span className="mt-4 font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--brand-gold-text)]">
                Slot Foto Gedung · Portrait 4:5
              </span>
              <p className="mt-1.5 font-serif text-lg font-semibold leading-snug text-[var(--text-primary)]">
                Gedung Ditjen Kuathan Kemhan RI
              </p>
              <p className="mt-2 max-w-[26ch] text-xs leading-relaxed text-[var(--text-muted)]">
                Placeholder foto portrait gedung instansi. Unggah foto asli melalui Dashboard atau
                pasang file gambar di proyek.
              </p>
              {session ? (
                <button
                  type="button"
                  onClick={() => onOpenDashboard?.('company')}
                  className="btn-outline no-print mt-4 text-xs"
                >
                  Unggah Foto Gedung
                </button>
              ) : null}
            </div>
          </div>
        )}
      </div>

      <figcaption className="border-t border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-3">
        <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[var(--brand-red)]">
          <span>Lingkungan Gedung Instansi</span>
          <span className="text-[var(--text-muted)]">
            {hasValidPhoto ? 'Jakarta Pusat' : 'Placeholder'}
          </span>
        </div>
        <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
          {company.buildingPhotoCaption ||
            `Lingkungan kawasan ${company.name}, ${company.address}`}
        </p>
      </figcaption>
    </figure>
  )
}

function CompanyProfile({ company, session, onOpenDashboard }) {
  const sectionRef = useRef(null)
  const isSupervisorPlaceholder =
    company.supervisorPlaceholder ||
    String(company.supervisorName || '').includes('[ISI')

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap="company-chapter"]', {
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

        gsap.from('[data-gsap="company-sidebar"]', {
          y: 28,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '[data-gsap="company-sidebar"]',
            start: 'top 86%',
            once: true,
            fastScrollEnd: true,
          },
        })

        section.querySelectorAll('[data-gsap="company-block"]').forEach((block) => {
          gsap.from(block, {
            y: 26,
            opacity: 0,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: block,
              start: 'top 87%',
              once: true,
              fastScrollEnd: true,
            },
          })
        })

        const orgCards = section.querySelectorAll('[data-gsap="org-card"]')
        if (orgCards.length) {
          gsap.from(orgCards, {
            y: 22,
            opacity: 0,
            duration: 0.52,
            stagger: 0.07,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: orgCards[0],
              start: 'top 88%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }
      }, section)

      return () => ctx.revert()
    })

    mm.add('(prefers-reduced-motion: no-preference) and (min-width: 1024px)', () => {
      const ctx = gsap.context(() => {
        const eselonLead = section.querySelector('[data-parallax="eselon-lead"]')
        if (eselonLead) {
          gsap.fromTo(
            eselonLead,
            { y: 12 },
            {
              y: -10,
              ease: 'none',
              scrollTrigger: {
                trigger: eselonLead,
                start: 'top bottom',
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

  return (
    <section
      id="perusahaan"
      ref={sectionRef}
      className="border-b border-[var(--border-rule)] bg-[var(--bg-surface)] py-16 md:py-20"
    >
      <div className="editorial-container">
        {/* Header Bagian 01 */}
        <div
          data-gsap="company-chapter"
          className="chapter-rule mb-10 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="chapter-index">01</span>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Menu 1 · Biodata Perusahaan / Instansi
            </span>
          </div>
          {session ? (
            <button
              type="button"
              onClick={() => onOpenDashboard('company')}
              className="btn-ghost-sm no-print"
            >
              Sunting Biodata Instansi
            </button>
          ) : null}
        </div>

        <div className="grid items-start gap-10 lg:grid-cols-12">
          {/* Kolom Kiri (4 kolom): Foto Portrait Gedung + Kartu Identitas Instansi + Pembimbing Industri */}
          <div data-gsap="company-sidebar" className="space-y-6 lg:col-span-4">
            <div className="mx-auto max-w-[340px] lg:max-w-none">
              <BuildingPortraitCard
                company={company}
                session={session}
                onOpenDashboard={onOpenDashboard}
              />
            </div>

            <div className="subtle-panel p-6">
              {/* Logo / Monogram Jujur */}
              <div className="mb-5 flex items-center gap-4">
                {company.logoUrl ? (
                  <img
                    src={company.logoUrl}
                    alt={`Logo resmi ${company.parentInstitution || company.shortName}`}
                    width="72"
                    height="72"
                    loading="lazy"
                    decoding="async"
                    className="h-[72px] w-[72px] shrink-0 object-contain"
                  />
                ) : (
                  <div
                    className="flex h-[72px] w-[72px] shrink-0 flex-col items-center justify-center rounded border border-[var(--brand-gold)] bg-[#8f181b] text-white"
                    role="img"
                    aria-label="Monogram teks Ditjen Kuathan Kemhan RI"
                  >
                    <span className="font-serif text-2xl font-bold leading-none">DK</span>
                    <span className="mt-1 font-mono text-[9px] tracking-[0.08em] text-white/80">
                      KEMHAN RI
                    </span>
                  </div>
                )}
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-[var(--brand-crimson)]">
                    {company.parentInstitution}
                  </div>
                  <h2 className="mt-0.5 font-serif text-xl font-semibold leading-snug text-[var(--text-primary)]">
                    {company.name}
                  </h2>
                </div>
              </div>

              {!company.logoUrl ? (
                <p className="mb-4 rounded border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-[11px] text-[var(--text-muted)]">
                  Catatan aset: memakai monogram teks sementara. Logo resmi instansi dapat diunggah
                  melalui Dashboard pada tab Biodata Instansi.
                </p>
              ) : null}

              <dl className="space-y-3.5 border-t border-[var(--border-rule)] pt-4 text-sm">
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    Alamat Kantor
                  </dt>
                  <dd className="mt-0.5 text-[var(--text-primary)]">{company.address}</dd>
                </div>
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    Bidang Usaha / Sektor
                  </dt>
                  <dd className="mt-0.5 text-[var(--text-secondary)]">{company.sector}</dd>
                </div>
                {company.phone ? (
                  <div>
                    <dt className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                      Telepon / Fax Resmi
                    </dt>
                    <dd className="mt-0.5 font-mono text-xs text-[var(--text-primary)]">
                      {company.phone}
                    </dd>
                  </div>
                ) : null}
                <div>
                  <dt className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                    Tautan &amp; Kanal Resmi
                  </dt>
                  <dd className="mt-1.5 flex flex-wrap gap-2">
                    {company.website ? (
                      <a
                        href={company.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)] transition-colors hover:bg-[var(--brand-navy-soft)]"
                      >
                        <span>Situs Ditjen Kuathan</span>
                        <ExternalLinkIcon size={13} />
                      </a>
                    ) : null}
                    {company.youtube ? (
                      <a
                        href={company.youtube}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)] transition-colors hover:bg-[var(--brand-navy-soft)]"
                      >
                        <span>YouTube Kemhan RI</span>
                        <ExternalLinkIcon size={13} />
                      </a>
                    ) : null}
                    {company.instagram ? (
                      <a
                        href={company.instagram}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)] transition-colors hover:bg-[var(--brand-navy-soft)]"
                      >
                        <span>Instagram Kemhan RI</span>
                        <ExternalLinkIcon size={13} />
                      </a>
                    ) : null}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Kartu Pembimbing Industri (Wajib Menu 1) */}
            <div className="surface-card border-l-4 border-l-[#8f181b] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-gold-text)]">
                  Pembimbing Industri
                </span>
                {isSupervisorPlaceholder ? (
                  <span className="status-pill status-progress">Perlu Diisi</span>
                ) : (
                  <span className="status-pill status-done">Terisi</span>
                )}
              </div>

              <div className="mt-2.5 font-serif text-lg font-semibold text-[var(--text-primary)]">
                {company.supervisorName}
              </div>
              <div className="mt-1 text-sm text-[var(--text-secondary)]">
                {company.supervisorTitle}
              </div>
              {company.supervisorUnit ? (
                <div className="mt-1.5 font-mono text-xs text-[var(--text-muted)]">
                  Unit: {company.supervisorUnit}
                </div>
              ) : null}

              {isSupervisorPlaceholder ? (
                <p className="mt-3 text-xs leading-relaxed text-[var(--text-muted)]">
                  Lengkapi nama dan jabatan pembimbing lapangan asli pada tab Biodata Instansi di
                  Dashboard sebelum presentasi.
                </p>
              ) : null}
            </div>
          </div>

          {/* Kolom Kanan (8 kolom): Sejarah Singkat, Tugas & Fungsi, Visi Misi, Struktur Organisasi */}
          <div className="space-y-10 lg:col-span-8">
            {/* Sejarah Singkat */}
            <div data-gsap="company-block">
              <h3 className="editorial-heading text-2xl md:text-3xl">
                Sejarah Singkat &amp; Mandat Kelembagaan
              </h3>
              <p className="mt-4 text-[16px] leading-[1.78] text-[var(--text-secondary)]">
                {company.history}
              </p>
            </div>

            {/* Tugas Pokok & Fungsi */}
            <div data-gsap="company-block" className="border-t border-[var(--border-rule)] pt-8">
              <h3 className="editorial-heading text-2xl">Tugas Pokok &amp; Fungsi Utama</h3>
              <p className="mt-3 rounded border-l-2 border-l-[var(--brand-navy)] bg-[var(--bg-subtle)] px-4 py-3 text-sm leading-relaxed text-[var(--text-primary)]">
                <strong>Tugas Pokok:</strong> {company.duties}
              </p>

              <ol className="mt-5 divide-y divide-[var(--border-rule)] border-y border-[var(--border-rule)]">
                {(company.functions || []).map((fnText, idx) => (
                  <li key={fnText} className="grid grid-cols-[36px_1fr] gap-3 py-3 text-sm">
                    <span className="font-mono text-xs font-semibold text-[var(--brand-crimson)]">
                      0{idx + 1}
                    </span>
                    <span className="text-[var(--text-secondary)]">{fnText}</span>
                  </li>
                ))}
              </ol>
            </div>

            {/* Visi & Misi */}
            <div
              data-gsap="company-block"
              className="grid gap-6 border-t border-[var(--border-rule)] pt-8 md:grid-cols-2"
            >
              <div className="subtle-panel p-5">
                <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  Visi Instansi
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {company.vision}
                </p>
              </div>
              <div className="subtle-panel p-5">
                <h3 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                  Misi Utama
                </h3>
                <ul className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {(company.missions || []).map((mission, idx) => (
                    <li key={mission} className="flex gap-2.5">
                      <span className="font-mono text-xs font-semibold text-[var(--brand-navy)]">
                        {idx + 1}.
                      </span>
                      <span>{mission}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Struktur Organisasi Eselon I & II */}
            <div data-gsap="company-block" className="border-t border-[var(--border-rule)] pt-8">
              <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="editorial-heading text-2xl">Struktur Organisasi</h3>
                <span className="font-mono text-xs text-[var(--text-muted)]">
                  Susunan Eselon I dan II Ditjen Kuathan
                </span>
              </div>

              {/* Pimpinan Eselon I */}
              {company.orgStructure?.[0] ? (
                <div
                  data-parallax="eselon-lead"
                  className="mb-4 rounded border-2 border-[#8f181b] bg-[var(--brand-red-soft)] p-4"
                >
                  <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--brand-red)]">
                    {company.orgStructure[0].code} · Pimpinan Eselon I
                  </div>
                  <div className="mt-1 font-serif text-lg font-semibold text-[var(--text-primary)]">
                    {company.orgStructure[0].unit}
                  </div>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    {company.orgStructure[0].desc}
                  </p>
                </div>
              ) : null}

              {/* Unsur Pelaksana Eselon II */}
              <div className="grid gap-3.5 sm:grid-cols-2">
                {(company.orgStructure || []).slice(1).map((item) => (
                  <article
                    key={item.code}
                    data-gsap="org-card"
                    className="surface-card flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.05em] text-[var(--brand-gold-text)]">
                        {item.code}
                      </div>
                      <h4 className="mt-1 font-serif text-base font-semibold text-[var(--text-primary)]">
                        {item.unit}
                      </h4>
                      <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                        {item.desc}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

export default memo(CompanyProfile)
