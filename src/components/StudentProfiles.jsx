import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap, refreshScrollTriggers } from '../lib/smoothScroll'
import { getInitials, pad } from '../lib/utils'
import { ExternalLinkIcon } from './Icons'

function StudentPortrait({ member }) {
  const [failed, setFailed] = useState(false)
  const frameRef = useRef(null)
  const imgRef = useRef(null)
  const src = member.photoUrl

  useEffect(() => {
    setFailed(false)
  }, [src])

  useLayoutEffect(() => {
    const frame = frameRef.current
    const img = imgRef.current
    if (!frame || !img || !src || failed) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.fromTo(
          img,
          { yPercent: -5, scale: 1.08 },
          {
            yPercent: 5,
            scale: 1.08,
            ease: 'none',
            scrollTrigger: {
              trigger: frame,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          },
        )
      }, frame)
      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [src, failed, member.id])

  if (!src || failed) {
    return (
      <div
        className="flex aspect-[4/5] w-full flex-col items-center justify-center rounded border border-[var(--brand-gold)]/60 bg-[#8f181b] text-white"
        role="img"
        aria-label={`Inisial profil ${member.name}`}
      >
        <span className="font-serif text-5xl font-bold">{getInitials(member.name)}</span>
        <span className="mt-2 font-mono text-xs tracking-[0.06em] text-white/80">
          {member.studentClass}
        </span>
      </div>
    )
  }

  return (
    <div
      ref={frameRef}
      className="overflow-hidden rounded border border-[var(--border-rule)] bg-[var(--bg-subtle)]"
    >
      <img
        ref={imgRef}
        data-parallax="student-portrait"
        src={src}
        alt={`Foto profil ${member.name}, ${member.role}`}
        width="360"
        height="450"
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className="aspect-[4/5] w-full object-cover object-top"
      />
    </div>
  )
}

function StudentProfiles({
  members,
  activeMember,
  journals,
  projects,
  session,
  onSelectMember,
  onOpenDashboard,
}) {
  const sectionRef = useRef(null)

  const journalCountByMember = useMemo(() => {
    const counts = new Map()
    for (const j of journals) {
      counts.set(j.memberId, (counts.get(j.memberId) || 0) + 1)
    }
    return counts
  }, [journals])

  const memberProjects = useMemo(
    () => (activeMember ? projects.filter((p) => p.memberId === activeMember.id) : []),
    [activeMember, projects],
  )

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap="students-chapter"]', {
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

        const tabs = section.querySelectorAll('[data-gsap="member-tab"]')
        if (tabs.length) {
          gsap.from(tabs, {
            y: 18,
            opacity: 0,
            duration: 0.48,
            stagger: 0.06,
            ease: 'power2.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: tabs[0],
              start: 'top 88%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }

        const tableBox = section.querySelector('[data-gsap="student-table"]')
        if (tableBox) {
          gsap.from(tableBox, {
            y: 22,
            opacity: 0,
            duration: 0.6,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
            scrollTrigger: {
              trigger: tableBox,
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

  useEffect(() => {
    refreshScrollTriggers()
  }, [activeMember?.id])

  if (!activeMember) return null

  const memberJournalCount = journalCountByMember.get(activeMember.id) || 0
  const socialLinks = [
    activeMember.social?.github
      ? { label: 'GitHub', href: activeMember.social.github }
      : null,
    activeMember.social?.linkedin
      ? { label: 'LinkedIn', href: activeMember.social.linkedin }
      : null,
    activeMember.social?.email
      ? {
          label: 'Email',
          href: activeMember.social.email.startsWith('mailto:')
            ? activeMember.social.email
            : `mailto:${activeMember.social.email}`,
        }
      : null,
  ].filter(Boolean)

  return (
    <section
      id="tentang"
      ref={sectionRef}
      className="border-b border-[var(--border-rule)] bg-[var(--bg-canvas)] py-16 md:py-20"
    >
      <div className="editorial-container">
        {/* Header Bagian 04 */}
        <div
          data-gsap="students-chapter"
          className="chapter-rule mb-8 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="chapter-index">04</span>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Menu 4 · Tentang Kami (Profil Peserta Didik)
            </span>
          </div>
          {session ? (
            <button
              type="button"
              onClick={() => onOpenDashboard('profile')}
              className="btn-ghost-sm no-print"
            >
              Lengkapi Profil Siswa
            </button>
          ) : null}
        </div>

        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="editorial-heading text-3xl md:text-4xl">
              Profil Peserta Didik Kelas XI RPL
            </h2>
            <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Portofolio lengkap lima siswa peserta magang industri SMK Negeri 20 Jakarta beserta
              kompetensi keahlian, perangkat kerja yang dikuasai, pengalaman lapangan, dan hasil
              proyek masing-masing.
            </p>
          </div>
        </div>

        {/* Pemilih 5 Anggota Tim */}
        <div
          role="tablist"
          aria-label="Pilih profil peserta didik"
          className="no-print mb-8 grid gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5"
        >
          {members.map((m, idx) => {
            const isSelected = m.id === activeMember.id
            const count = journalCountByMember.get(m.id) || 0
            return (
              <button
                key={m.id}
                data-gsap="member-tab"
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => onSelectMember(m.id)}
                className={`flex min-h-[68px] flex-col justify-between rounded border p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-[#8f181b] border-b-2 border-b-[#d4a84f] bg-[#8f181b] text-white'
                    : 'border-[var(--border-rule)] bg-[var(--bg-surface)] text-[var(--text-primary)] hover:border-[var(--brand-red)] hover:bg-[var(--bg-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                  <span className={isSelected ? 'text-[#f0d186]' : 'text-[var(--brand-gold-text)]'}>
                    {pad(idx + 1)}
                  </span>
                  <span className={isSelected ? 'text-white/80' : 'text-[var(--text-muted)]'}>
                    {count} jurnal
                  </span>
                </div>
                <div className="mt-1">
                  <div className="font-serif text-lg font-semibold leading-tight">{m.name}</div>
                  <div
                    className={`truncate text-xs ${
                      isSelected ? 'text-white/85' : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {m.role}
                  </div>
                </div>
              </button>
            )
          })}
        </div>

        {/* Kartu Portofolio Utama Anggota Terpilih */}
        <article
          key={activeMember.id}
          role="tabpanel"
          className="surface-card tabpanel-enter overflow-hidden"
        >
            <div className="grid lg:grid-cols-12">
              {/* Kolom Kiri (4 cols): Foto & Biodata Akademik */}
              <div className="border-b border-[var(--border-rule)] bg-[var(--bg-elevated)] p-6 lg:col-span-4 lg:border-b-0 lg:border-r">
                <div className="mx-auto max-w-[260px] lg:max-w-none">
                  <StudentPortrait member={activeMember} />
                </div>

                <div className="mt-5 border-t border-[var(--border-rule)] pt-4">
                  <div className="font-mono text-[11px] uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
                    {activeMember.role} · {activeMember.division}
                  </div>
                  <h3 className="editorial-heading mt-1 text-2xl text-[var(--text-primary)]">
                    {activeMember.fullName || activeMember.name}
                  </h3>
                </div>

                <dl className="mt-4 divide-y divide-[var(--border-rule)] text-xs">
                  {activeMember.nis && activeMember.nis !== '[ISI NIS]' ? (
                    <div className="grid grid-cols-[100px_1fr] gap-2 py-2.5">
                      <dt className="font-mono text-[var(--text-muted)]">NIS</dt>
                      <dd className="font-mono font-medium text-[var(--text-primary)]">
                        {activeMember.nis}
                      </dd>
                    </div>
                  ) : null}
                  <div className="grid grid-cols-[100px_1fr] gap-2 py-2.5">
                    <dt className="font-mono text-[var(--text-muted)]">Kelas</dt>
                    <dd className="font-medium text-[var(--text-primary)]">
                      {activeMember.studentClass || 'XI RPL'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2 py-2.5">
                    <dt className="font-mono text-[var(--text-muted)]">Jurusan</dt>
                    <dd className="text-[var(--text-secondary)]">
                      {activeMember.major || 'Rekayasa Perangkat Lunak (RPL)'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2 py-2.5">
                    <dt className="font-mono text-[var(--text-muted)]">Sekolah</dt>
                    <dd className="text-[var(--text-secondary)]">
                      {activeMember.school || 'SMK Negeri 20 Jakarta'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2 py-2.5">
                    <dt className="font-mono text-[var(--text-muted)]">Magang</dt>
                    <dd className="text-[var(--text-secondary)]">
                      {activeMember.placement || 'Ditjen Kuathan Kementerian Pertahanan RI'}
                    </dd>
                  </div>
                  <div className="grid grid-cols-[100px_1fr] gap-2 py-2.5">
                    <dt className="font-mono text-[var(--text-muted)]">Kontribusi</dt>
                    <dd className="font-mono text-[var(--brand-forest)]">
                      {memberJournalCount} jurnal · {memberProjects.length} proyek
                    </dd>
                  </div>
                </dl>

                {/* Tautan Sosial Profesional (Hanya muncul bila diisi, atau pengingat saat login) */}
                {socialLinks.length || session ? (
                  <div className="mt-4 border-t border-[var(--border-rule)] pt-4">
                    <div className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                      Kontak &amp; Media Sosial Profesional
                    </div>
                    {socialLinks.length ? (
                      <div className="mt-2.5 flex flex-wrap gap-2">
                        {socialLinks.map((link) => (
                          <a
                            key={link.label}
                            href={link.href}
                            target={link.href.startsWith('mailto:') ? undefined : '_blank'}
                            rel={link.href.startsWith('mailto:') ? undefined : 'noopener noreferrer'}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded border border-[var(--border-strong)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-navy)] hover:bg-[var(--brand-navy-soft)]"
                          >
                            <span>{link.label}</span>
                            <ExternalLinkIcon size={12} />
                          </a>
                        ))}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onOpenDashboard('profile')}
                        className="btn-ghost-sm no-print mt-2 text-xs"
                      >
                        Tambah GitHub / LinkedIn / Email
                      </button>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Kolom Kanan (8 cols): Ringkasan, Kompetensi, Software/Tools, Pengalaman, Proyek */}
              <div className="space-y-7 p-6 md:p-8 lg:col-span-8">
                <div>
                  <h4 className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--brand-crimson)]">
                    Ringkasan Peran Selama Magang
                  </h4>
                  <p className="mt-2 text-base leading-relaxed text-[var(--text-primary)]">
                    {activeMember.bio}
                  </p>
                </div>

                {/* Bidang Kompetensi & Software/Tools */}
                <div className="grid gap-6 border-t border-[var(--border-rule)] pt-6 md:grid-cols-2">
                  <div>
                    <h4 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                      Bidang Kompetensi Dikuasai
                    </h4>
                    <ul className="mt-3 space-y-2.5 text-sm text-[var(--text-secondary)]">
                      {(activeMember.competencies || []).map((skill, idx) => (
                        <li key={skill} className="flex gap-2.5">
                          <span className="font-mono text-xs font-semibold text-[var(--brand-crimson)]">
                            {pad(idx + 1)}
                          </span>
                          <span>{skill}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                      Software &amp; Tools Digunakan
                    </h4>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(activeMember.tools || []).map((tool) => (
                        <span
                          key={tool}
                          className="rounded-[3px] border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-2.5 py-1 font-mono text-xs text-[var(--text-primary)]"
                        >
                          {tool}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Pengalaman & Keterampilan Selama Magang */}
                <div className="border-t border-[var(--border-rule)] pt-6">
                  <h4 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                    Pengalaman &amp; Keterampilan Selama Magang
                  </h4>
                  <p className="mt-2.5 rounded border-l-2 border-l-[var(--brand-navy)] bg-[var(--bg-subtle)] px-4 py-3.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {activeMember.experience}
                  </p>
                </div>

                {/* Proyek / Hasil Karya Anggota */}
                <div className="border-t border-[var(--border-rule)] pt-6">
                  <div className="mb-3 flex items-baseline justify-between gap-2">
                    <h4 className="font-serif text-xl font-semibold text-[var(--text-primary)]">
                      Proyek &amp; Keluaran Kerja
                    </h4>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {memberProjects.length} proyek tercatat
                    </span>
                  </div>

                  {memberProjects.length ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {memberProjects.map((proj) => (
                        <div key={proj.id} className="subtle-panel p-4">
                          <div className="font-mono text-[11px] font-semibold text-[var(--brand-forest)]">
                            {proj.metric}
                          </div>
                          <h5 className="mt-1 font-serif text-lg font-semibold text-[var(--text-primary)]">
                            {proj.title}
                          </h5>
                          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                            {proj.desc}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-1.5">
                            {(proj.tags || []).map((tag) => (
                              <span key={tag} className="status-pill status-neutral">
                                {tag}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded border border-dashed border-[var(--border-rule)] p-4 text-center font-mono text-xs text-[var(--text-muted)]">
                      Belum ada proyek yang ditambahkan untuk anggota ini.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </article>

        {/* Tabel Ringkasan Seluruh Anggota (terutama membantu penilai & mode cetak PDF) */}
        <div data-gsap="student-table" className="surface-card mt-8 overflow-x-auto">
          <div className="border-b border-[var(--border-rule)] bg-[var(--bg-subtle)] px-5 py-3">
            <h3 className="font-serif text-base font-semibold text-[var(--text-primary)]">
              Daftar Lengkap Tim Peserta Magang (Kelas XI RPL SMKN 20 Jakarta)
            </h3>
          </div>
          <table className="w-full min-w-[640px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border-rule)] font-mono uppercase text-[var(--text-muted)]">
                <th className="px-4 py-2.5">No</th>
                <th className="px-4 py-2.5">Nama</th>
                <th className="px-4 py-2.5">NIS / Kelas</th>
                <th className="px-4 py-2.5">Peran &amp; Divisi</th>
                <th className="px-4 py-2.5">Tools Utama</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-rule)]">
              {members.map((m, i) => (
                <tr key={m.id} className="align-top">
                  <td className="px-4 py-2.5 font-mono text-[var(--text-muted)]">{pad(i + 1)}</td>
                  <td className="px-4 py-2.5 font-semibold text-[var(--text-primary)]">
                    {m.fullName || m.name}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-[var(--text-secondary)]">
                    {m.nis && m.nis !== '[ISI NIS]'
                      ? `${m.nis} · ${m.studentClass || 'XI RPL'}`
                      : m.studentClass || 'XI RPL'}
                  </td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                    {m.role} ({m.division})
                  </td>
                  <td className="px-4 py-2.5 text-[var(--text-secondary)]">
                    {(m.tools || []).slice(0, 4).join(', ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}

export default memo(StudentProfiles)
