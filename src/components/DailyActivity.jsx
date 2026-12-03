import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { gsap, refreshScrollTriggers } from '../lib/smoothScroll'
import { byDate, fmtDateOnly, fmtDay, pad } from '../lib/utils'
import ActivityCharts from './ActivityCharts'
import ActivityModal from './ActivityModal'
import {
  CalendarIcon,
  ChevronRightIcon,
  SearchIcon,
  TableIcon,
  TimelineIcon,
} from './Icons'

const MONTHS_META = [
  { year: 2026, monthIndex: 9, label: 'Oktober 2026', monthNum: 1 },
  { year: 2026, monthIndex: 10, label: 'November 2026', monthNum: 2 },
]
const WEEKDAY_HEADERS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min']
const INITIAL_VISIBLE_ENTRIES = 15
const PAGE_STEP_ENTRIES = 20

function CalendarMonth({ year, monthIndex, label, entriesByDate, onSelectDate }) {
  const firstDay = new Date(year, monthIndex, 1)
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate()
  // Konversi Minggu=0..Sabtu=6 menjadi Senin=0..Minggu=6
  const startOffset = (firstDay.getDay() + 6) % 7
  const cells = []

  for (let i = 0; i < startOffset; i += 1) cells.push(null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dateStr = `${year}-${pad(monthIndex + 1)}-${pad(day)}`
    cells.push({ day, dateStr, entries: entriesByDate.get(dateStr) || [] })
  }

  return (
    <div className="surface-card p-5">
      <div className="mb-4 flex items-center justify-between border-b border-[var(--border-rule)] pb-2.5">
        <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">{label}</h3>
        <span className="font-mono text-xs text-[var(--text-muted)]">Senin - Minggu</span>
      </div>

      <div className="grid grid-cols-7 gap-1.5 text-center font-mono text-[11px] font-semibold text-[var(--text-muted)]">
        {WEEKDAY_HEADERS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1.5">
        {cells.map((cell, idx) => {
          if (!cell) {
            return <div key={`empty-${idx}`} className="h-12" aria-hidden="true" />
          }
          const hasEntries = cell.entries.length > 0
          return (
            <button
              key={cell.dateStr}
              type="button"
              disabled={!hasEntries}
              onClick={() => hasEntries && onSelectDate(cell.entries)}
              className={`flex h-12 flex-col items-center justify-center rounded border text-xs transition-colors ${
                hasEntries
                  ? 'border-[#8f181b] bg-[var(--brand-red-soft)] font-semibold text-[var(--text-primary)] hover:border-[#b88a2e] hover:bg-[var(--brand-gold-soft)]'
                  : 'border-[var(--border-rule)] bg-[var(--bg-subtle)]/50 text-[var(--text-muted)]'
              }`}
              title={
                hasEntries
                  ? `${fmtDateOnly(cell.dateStr)}: ${cell.entries.map((e) => e.title).join(', ')}`
                  : `${fmtDateOnly(cell.dateStr)}: belum ada kegiatan`
              }
            >
              <span className="font-mono">{cell.day}</span>
              {hasEntries ? (
                <span className="mt-0.5 font-mono text-[10px] text-[var(--brand-crimson)]">
                  {cell.entries.length} entri
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const TimelineEntry = memo(function TimelineEntry({ journal, member, index, onOpenDetail }) {
  const [open, setOpen] = useState(index < 2)
  const [hasOpened, setHasOpened] = useState(index < 2)

  const toggleOpen = () => {
    setHasOpened(true)
    setOpen((v) => !v)
  }

  const handleTransitionEnd = (event) => {
    if (event.target === event.currentTarget && event.propertyName === 'grid-template-rows') {
      refreshScrollTriggers()
    }
  }

  return (
    <article className="timeline-node surface-card mb-3.5 overflow-hidden">
      <div className="flex items-start justify-between gap-3 p-4 md:p-5">
        <button
          type="button"
          onClick={toggleOpen}
          aria-expanded={open}
          className="flex flex-1 items-start justify-between gap-3 text-left"
        >
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-xs">
              <span className="font-semibold text-[var(--brand-crimson)]">
                {fmtDay(journal.date)}
              </span>
              <span className="text-[var(--text-muted)]">·</span>
              <span className="text-[var(--text-primary)]">{fmtDateOnly(journal.date)}</span>
              <span className="status-pill status-neutral">{journal.category}</span>
              {member ? (
                <span className="status-pill status-neutral">{member.name}</span>
              ) : null}
              {journal.isDraft ? (
                <span className="status-pill status-progress">Draf</span>
              ) : null}
            </div>
            <h4 className="mt-2 font-serif text-lg font-semibold leading-snug text-[var(--text-primary)] md:text-xl">
              {journal.title}
            </h4>
          </div>

          <span
            className={`mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded border border-[var(--border-rule)] text-[var(--text-secondary)] transition-transform duration-200 ${
              open ? 'rotate-90 border-[var(--brand-navy)] text-[var(--brand-navy)]' : ''
            }`}
            aria-hidden="true"
          >
            <ChevronRightIcon size={16} />
          </span>
        </button>
      </div>

      <div
        data-open={open}
        aria-hidden={!open}
        onTransitionEnd={handleTransitionEnd}
        className={`disclosure-panel bg-[var(--bg-elevated)] ${
          open ? 'border-t border-[var(--border-rule)]' : ''
        }`}
      >
        <div className="disclosure-inner">
          {hasOpened ? (
            <div className="space-y-3 p-4 text-sm md:p-5">
              <div>
                <div className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--text-muted)]">
                  Deskripsi Kegiatan
                </div>
                <p className="mt-1 leading-relaxed text-[var(--text-secondary)]">{journal.desc}</p>
              </div>

              <div className="rounded border-l-2 border-l-[var(--brand-forest)] bg-[var(--bg-surface)] px-3.5 py-2.5">
                <div className="font-mono text-[11px] uppercase tracking-[0.05em] text-[var(--brand-forest)]">
                  Hasil / Keluaran
                </div>
                <p className="mt-0.5 font-medium text-[var(--text-primary)]">
                  {journal.result || 'Tersimpan sebagai keluaran kegiatan harian.'}
                </p>
              </div>

              <div className="no-print flex flex-wrap items-center justify-between gap-2 pt-1">
                <span
                  className={`status-pill ${
                    journal.status === 'Selesai'
                      ? 'status-done'
                      : journal.status === 'Revisi'
                        ? 'status-revision'
                        : 'status-progress'
                  }`}
                >
                  Status: {journal.status}
                </span>
                <button
                  type="button"
                  tabIndex={open ? 0 : -1}
                  onClick={() => onOpenDetail(journal)}
                  className="btn-ghost-sm text-xs"
                >
                  Buka Modal Rincian
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
})

function DailyActivity({
  journals,
  members,
  isLoading,
  syncStatus,
  syncError,
  onRetrySync,
  session,
  onOpenDashboard,
  onOpenLogin,
}) {
  const sectionRef = useRef(null)
  const [monthFilter, setMonthFilter] = useState(0) // 0=Semua, 1=Oktober, 2=November
  const [memberFilter, setMemberFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [viewMode, setViewMode] = useState('timeline') // 'timeline' | 'table' | 'calendar'
  const [modalState, setModalState] = useState(null) // { entries: Journal[], index: number }
  const [visibleLimit, setVisibleLimit] = useState(INITIAL_VISIBLE_ENTRIES)

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members])

  const sortedAll = useMemo(() => [...journals].sort(byDate), [journals])

  const memberCounts = useMemo(() => {
    const map = new Map()
    for (const j of sortedAll) {
      map.set(j.memberId, (map.get(j.memberId) || 0) + 1)
    }
    return map
  }, [sortedAll])

  const indexedJournals = useMemo(
    () =>
      sortedAll.map((j) => {
        const memberName = memberMap.get(j.memberId)?.name || ''
        return {
          journal: j,
          searchText: `${j.date} ${fmtDateOnly(j.date)} ${fmtDay(j.date)} ${j.title} ${j.desc} ${j.result || ''} ${j.category} ${memberName}`.toLowerCase(),
        }
      }),
    [memberMap, sortedAll],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const result = []
    for (const item of indexedJournals) {
      const j = item.journal
      if (monthFilter && j.month !== monthFilter) continue
      if (memberFilter !== 'all' && j.memberId !== memberFilter) continue
      if (q && !item.searchText.includes(q)) continue
      result.push(j)
    }
    return result
  }, [indexedJournals, memberFilter, monthFilter, query])

  const openSingleModal = useCallback((journal) => {
    setModalState(journal ? { entries: [journal], index: 0 } : null)
  }, [])

  const openDateModal = useCallback((entries) => {
    if (!Array.isArray(entries) || !entries.length) return
    setModalState({ entries, index: 0 })
  }, [])

  const selectModalIndex = useCallback((nextIdx) => {
    setModalState((prev) => (prev ? { ...prev, index: nextIdx } : null))
  }, [])

  const handleCloseModal = useCallback(() => setModalState(null), [])

  const visibleJournals = useMemo(
    () => filtered.slice(0, visibleLimit),
    [filtered, visibleLimit],
  )
  const remainingCount = Math.max(0, filtered.length - visibleJournals.length)

  // Reset paginasi saat filter / pencarian / tampilan berubah agar DOM tetap ringkas
  useEffect(() => {
    setVisibleLimit(INITIAL_VISIBLE_ENTRIES)
  }, [monthFilter, memberFilter, query, viewMode])

  // Tampilkan seluruh entri terfilter saat pengguna mencetak / ekspor PDF
  useEffect(() => {
    const onBeforePrint = () => setVisibleLimit(Number.MAX_SAFE_INTEGER)
    window.addEventListener('beforeprint', onBeforePrint)
    return () => window.removeEventListener('beforeprint', onBeforePrint)
  }, [])

  const entriesByDate = useMemo(() => {
    const map = new Map()
    for (const j of filtered) {
      const list = map.get(j.date) || []
      list.push(j)
      map.set(j.date, list)
    }
    return map
  }, [filtered])

  const octCount = useMemo(
    () =>
      sortedAll.filter(
        (j) => j.month === 1 && (memberFilter === 'all' || j.memberId === memberFilter),
      ).length,
    [memberFilter, sortedAll],
  )
  const novCount = useMemo(
    () =>
      sortedAll.filter(
        (j) => j.month === 2 && (memberFilter === 'all' || j.memberId === memberFilter),
      ).length,
    [memberFilter, sortedAll],
  )

  const hasDraftEntries = useMemo(() => journals.some((j) => j.isDraft), [journals])

  const resetFilters = () => {
    setMonthFilter(0)
    setMemberFilter('all')
    setQuery('')
  }

  useLayoutEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap="activity-chapter"]', {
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

        gsap.from('[data-gsap="activity-head"]', {
          y: 24,
          opacity: 0,
          duration: 0.6,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '[data-gsap="activity-head"]',
            start: 'top 86%',
            once: true,
            fastScrollEnd: true,
          },
        })
      }, section)

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  useEffect(() => {
    refreshScrollTriggers()
  }, [viewMode, monthFilter, memberFilter, filtered.length, visibleLimit])

  return (
    <section
      id="kegiatan"
      ref={sectionRef}
      className="border-b border-[var(--border-rule)] bg-[var(--bg-canvas)] py-16 md:py-20"
    >
      <div className="editorial-container">
        {/* Header Bagian 02 */}
        <div
          data-gsap="activity-chapter"
          className="chapter-rule mb-8 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <span className="chapter-index">02</span>
            <span className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
              Menu 2 · Daily Activity (Jurnal Kegiatan)
            </span>
          </div>
          <div className="no-print flex flex-wrap items-center gap-2">
            {session ? (
              <button
                type="button"
                onClick={() => onOpenDashboard('journals')}
                className="btn-primary text-xs"
              >
                Kelola Jurnal di Dashboard
              </button>
            ) : (
              <button type="button" onClick={onOpenLogin} className="btn-outline text-xs">
                Login untuk Input Jurnal
              </button>
            )}
          </div>
        </div>

        <div
          data-gsap="activity-head"
          className="mb-8 flex flex-wrap items-end justify-between gap-4"
        >
          <div>
            <h2 className="editorial-heading text-3xl md:text-4xl">
              Jurnal Kegiatan Harian (1 Okt - 30 Nov 2026)
            </h2>
            <p className="mt-2 max-w-[66ch] text-sm leading-relaxed text-[var(--text-secondary)]">
              Catatan kronologis kegiatan magang yang disusun urut berdasarkan tanggal dan memuat
              lima komponen wajib: Tanggal, Hari, Aktivitas, Deskripsi, serta Hasil.
            </p>
          </div>
          <div className="font-mono text-xs text-[var(--text-muted)]">
            Menampilkan <strong className="text-[var(--text-primary)]">{filtered.length}</strong>{' '}
            dari <strong className="text-[var(--text-primary)]">{sortedAll.length}</strong> entri
          </div>
        </div>

        {/* Status Error / Offline Non-Blocking (R-27) */}
        {syncStatus === 'offline' && syncError ? (
          <div
            role="status"
            className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--brand-ochre)]/40 bg-[var(--brand-ochre-soft)] px-4 py-3 text-xs text-[var(--text-primary)]"
          >
            <span>
              <strong>Mode Cadangan Lokal:</strong> {syncError}
            </span>
            <button type="button" onClick={onRetrySync} className="btn-ghost-sm text-xs">
              Coba Sinkron Ulang
            </button>
          </div>
        ) : null}

        {/* Catatan jujur bila masih ada entri draf template (R-38) */}
        {hasDraftEntries ? (
          <div className="no-print mb-6 rounded border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-4 py-3 text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="text-[var(--text-primary)]">Catatan Keterbukaan Data:</strong> Entri
            berlabel <span className="status-pill status-progress mx-1">Draf</span> adalah template
            kronologis awal agar 24 entri periode Oktober sampai November 2026 langsung siap ditinjau.
            Setiap anggota dapat menyunting atau menggantinya dengan catatan lapangan asli melalui
            Dashboard.
          </div>
        ) : null}

        {/* Grafik Statistik Kegiatan Magang (Poin Bonus) */}
        <ActivityCharts journals={filtered} />

        {/* Bilah Kontrol: Pencarian, Filter Bulan, Filter Anggota, dan Mode Tampilan */}
        <div className="no-print surface-card mb-7 space-y-4 p-4 md:p-5">
          <div className="grid gap-4 lg:grid-cols-12">
            {/* Search Daily Activity (Fitur JS #2) */}
            <div className="lg:col-span-5">
              <label htmlFor="daily-activity-search" className="field-label">
                <span>Pencarian Jurnal Kegiatan</span>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]">
                    <SearchIcon size={17} />
                  </span>
                  <input
                    id="daily-activity-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari tanggal, aktivitas, deskripsi, hasil..."
                    className="field-input pl-10"
                  />
                </div>
              </label>
            </div>

            {/* Filter Bulan (Fitur JS #3) */}
            <div className="lg:col-span-4">
              <div className="mb-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
                Filter Bulan
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter bulan kegiatan">
                {[
                  { value: 0, label: `Semua (${octCount + novCount})` },
                  { value: 1, label: `Oktober (${octCount})` },
                  { value: 2, label: `November (${novCount})` },
                ].map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={monthFilter === opt.value}
                    onClick={() => setMonthFilter(opt.value)}
                    className={`filter-tab ${monthFilter === opt.value ? 'filter-tab-active' : ''}`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Mode Tampilan: Timeline / Tabel / Kalender */}
            <div className="lg:col-span-3">
              <div className="mb-1.5 text-[13px] font-semibold text-[var(--text-secondary)]">
                Tampilan Jurnal
              </div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Pilih tampilan jurnal">
                <button
                  type="button"
                  aria-pressed={viewMode === 'timeline'}
                  onClick={() => setViewMode('timeline')}
                  className={`filter-tab ${viewMode === 'timeline' ? 'filter-tab-active' : ''}`}
                >
                  <TimelineIcon size={15} />
                  <span>Timeline</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'table'}
                  onClick={() => setViewMode('table')}
                  className={`filter-tab ${viewMode === 'table' ? 'filter-tab-active' : ''}`}
                >
                  <TableIcon size={15} />
                  <span>Tabel</span>
                </button>
                <button
                  type="button"
                  aria-pressed={viewMode === 'calendar'}
                  onClick={() => setViewMode('calendar')}
                  className={`filter-tab ${viewMode === 'calendar' ? 'filter-tab-active' : ''}`}
                >
                  <CalendarIcon size={15} />
                  <span>Kalender</span>
                </button>
              </div>
            </div>
          </div>

          {/* Filter Anggota */}
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-rule)] pt-3.5">
            <span className="font-mono text-xs text-[var(--text-muted)]">Anggota:</span>
            <button
              type="button"
              aria-pressed={memberFilter === 'all'}
              onClick={() => setMemberFilter('all')}
              className={`filter-tab min-h-[36px] py-1 text-xs ${
                memberFilter === 'all' ? 'filter-tab-active' : ''
              }`}
            >
              Semua Tim ({sortedAll.length})
            </button>
            {members.map((m) => {
              const count = memberCounts.get(m.id) || 0
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={memberFilter === m.id}
                  onClick={() => setMemberFilter(m.id)}
                  className={`filter-tab min-h-[36px] py-1 text-xs ${
                    memberFilter === m.id ? 'filter-tab-active' : ''
                  }`}
                >
                  {m.name} ({count})
                </button>
              )
            })}
          </div>
        </div>

        {/* Loading State (R-27) */}
        {isLoading && !sortedAll.length ? (
          <div
            role="status"
            aria-live="polite"
            className="surface-card space-y-3 p-8 text-center font-mono text-sm text-[var(--text-muted)]"
          >
            Memuat data jurnal kegiatan magang...
          </div>
        ) : !filtered.length ? (
          /* Empty State (R-27) */
          <div className="surface-card p-10 text-center">
            <p className="font-serif text-xl font-semibold text-[var(--text-primary)]">
              Tidak ada entri jurnal yang cocok
            </p>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              Ubah kata kunci pencarian atau pilih filter bulan dan anggota lain.
            </p>
            <button type="button" onClick={resetFilters} className="btn-outline mt-5 text-xs">
              Reset Semua Filter
            </button>
          </div>
        ) : viewMode === 'timeline' ? (
          /* Mode 1: Interactive Timeline */
          <>
            <div className="editorial-timeline">
              {visibleJournals.map((journal, index) => (
                <TimelineEntry
                  key={journal.id}
                  journal={journal}
                  member={memberMap.get(journal.memberId)}
                  index={index}
                  onOpenDetail={openSingleModal}
                />
              ))}
            </div>

            {filtered.length > INITIAL_VISIBLE_ENTRIES ? (
              <div className="no-print mt-6 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
                <span className="font-mono text-[var(--text-muted)]">
                  Menampilkan <strong className="text-[var(--text-primary)]">{visibleJournals.length}</strong>{' '}
                  dari <strong className="text-[var(--text-primary)]">{filtered.length}</strong> entri
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {remainingCount > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((n) => n + PAGE_STEP_ENTRIES)}
                        className="btn-primary min-h-[40px] py-2 text-xs"
                      >
                        Tampilkan {Math.min(PAGE_STEP_ENTRIES, remainingCount)} Berikutnya
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleLimit(filtered.length)}
                        className="btn-outline min-h-[40px] py-2 text-xs"
                      >
                        Tampilkan Semua ({filtered.length})
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(INITIAL_VISIBLE_ENTRIES)}
                      className="btn-ghost-sm text-xs"
                    >
                      Ringkas ke {INITIAL_VISIBLE_ENTRIES} Entri Awal
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </>
        ) : viewMode === 'table' ? (
          /* Mode 2: Tabel Formal 5 Komponen Wajib */
          <>
            <div className="surface-card overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-[var(--border-strong)] bg-[var(--bg-subtle)] font-mono text-xs uppercase tracking-[0.04em] text-[var(--text-secondary)]">
                    <th className="px-4 py-3">Tanggal</th>
                    <th className="px-4 py-3">Hari</th>
                    <th className="px-4 py-3">Aktivitas</th>
                    <th className="px-4 py-3">Deskripsi</th>
                    <th className="px-4 py-3">Hasil</th>
                    <th className="no-print px-4 py-3 text-right">Rincian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-rule)]">
                  {visibleJournals.map((journal) => {
                    const m = memberMap.get(journal.memberId)
                    return (
                      <tr
                        key={journal.id}
                        className="align-top transition-colors hover:bg-[var(--bg-subtle)]/60"
                      >
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs font-medium text-[var(--text-primary)]">
                          {fmtDateOnly(journal.date)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3.5 font-mono text-xs text-[var(--brand-crimson)]">
                          {fmtDay(journal.date)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[var(--text-primary)]">
                            {journal.title}
                          </div>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <span className="status-pill status-neutral">{journal.category}</span>
                            {m ? <span className="status-pill status-neutral">{m.name}</span> : null}
                          </div>
                        </td>
                        <td className="max-w-[280px] px-4 py-3.5 text-xs leading-relaxed text-[var(--text-secondary)]">
                          {journal.desc}
                        </td>
                        <td className="max-w-[240px] px-4 py-3.5 text-xs font-medium leading-relaxed text-[var(--text-primary)]">
                          {journal.result}
                        </td>
                        <td className="no-print whitespace-nowrap px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openSingleModal(journal)}
                            className="btn-ghost-sm text-xs"
                          >
                            Detail
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {filtered.length > INITIAL_VISIBLE_ENTRIES ? (
              <div className="no-print mt-5 flex flex-wrap items-center justify-between gap-3 rounded border border-[var(--border-rule)] bg-[var(--bg-surface)] px-4 py-3 text-xs">
                <span className="font-mono text-[var(--text-muted)]">
                  Menampilkan <strong className="text-[var(--text-primary)]">{visibleJournals.length}</strong>{' '}
                  dari <strong className="text-[var(--text-primary)]">{filtered.length}</strong> baris
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  {remainingCount > 0 ? (
                    <>
                      <button
                        type="button"
                        onClick={() => setVisibleLimit((n) => n + PAGE_STEP_ENTRIES)}
                        className="btn-primary min-h-[40px] py-2 text-xs"
                      >
                        Tampilkan {Math.min(PAGE_STEP_ENTRIES, remainingCount)} Berikutnya
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleLimit(filtered.length)}
                        className="btn-outline min-h-[40px] py-2 text-xs"
                      >
                        Tampilkan Semua ({filtered.length})
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setVisibleLimit(INITIAL_VISIBLE_ENTRIES)}
                      className="btn-ghost-sm text-xs"
                    >
                      Ringkas ke {INITIAL_VISIBLE_ENTRIES} Baris Awal
                    </button>
                  )}
                </div>
              </div>
            ) : null}
          </>
        ) : (
          /* Mode 3: Kalender Kegiatan Oktober & November 2026 (Poin Bonus) */
          <div className="space-y-4">
            <p className="text-xs text-[var(--text-secondary)]">
              Klik tanggal yang ditandai untuk membuka rincian 5 komponen kegiatan pada hari
              tersebut.
            </p>
            <div className="grid gap-6 lg:grid-cols-2">
              {MONTHS_META.filter((m) => !monthFilter || monthFilter === m.monthNum).map((m) => (
                <CalendarMonth
                  key={m.label}
                  year={m.year}
                  monthIndex={m.monthIndex}
                  label={m.label}
                  entriesByDate={entriesByDate}
                  onSelectDate={openDateModal}
                />
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Modal Detail Aktivitas (mendukung banyak entri pada 1 tanggal di Kalender) */}
      <ActivityModal
        entries={modalState?.entries || []}
        activeIndex={modalState?.index || 0}
        memberMap={memberMap}
        onSelectIndex={selectModalIndex}
        onClose={handleCloseModal}
      />
    </section>
  )
}

export default memo(DailyActivity)
