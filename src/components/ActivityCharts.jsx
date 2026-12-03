import { memo, useLayoutEffect, useMemo, useRef } from 'react'
import { PKL_TOTAL_DAYS } from '../lib/pkl'
import { gsap } from '../lib/smoothScroll'

function ActivityCharts({ journals }) {
  const rootRef = useRef(null)

  const stats = useMemo(() => {
    const oct = journals.filter((j) => j.month === 1).length
    const nov = journals.filter((j) => j.month === 2).length
    const total = journals.length
    const uniqueDays = new Set(journals.map((j) => j.date)).size
    const coveragePct = PKL_TOTAL_DAYS > 0 ? Math.min(100, Math.round((uniqueDays / PKL_TOTAL_DAYS) * 100)) : 0

    const byCategoryMap = new Map()
    for (const j of journals) {
      const cat = j.category || 'Lainnya'
      byCategoryMap.set(cat, (byCategoryMap.get(cat) || 0) + 1)
    }
    const categories = Array.from(byCategoryMap.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6)

    const maxCat = Math.max(1, ...categories.map((c) => c.count))
    const maxMonth = Math.max(1, oct, nov)

    return { oct, nov, total, uniqueDays, coveragePct, categories, maxCat, maxMonth }
  }, [journals])

  useLayoutEffect(() => {
    const root = rootRef.current
    if (!root) return undefined

    const mm = gsap.matchMedia()
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      const ctx = gsap.context(() => {
        gsap.from('[data-gsap="chart-panel"]', {
          y: 22,
          opacity: 0,
          duration: 0.6,
          stagger: 0.1,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: root,
            start: 'top 86%',
            once: true,
            fastScrollEnd: true,
          },
        })

        const bars = root.querySelectorAll('[data-gsap="chart-bar"]')
        if (bars.length) {
          gsap.from(bars, {
            scaleX: 0,
            transformOrigin: 'left center',
            duration: 0.85,
            stagger: 0.06,
            ease: 'power3.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: root,
              start: 'top 84%',
              once: true,
              fastScrollEnd: true,
            },
          })
        }
      }, root)

      return () => ctx.revert()
    })

    return () => mm.revert()
  }, [])

  return (
    <div
      ref={rootRef}
      className="mb-8 grid gap-5 lg:grid-cols-12"
      aria-label="Grafik statistik kegiatan magang"
    >
      {/* Ringkasan & Perbandingan Bulanan */}
      <div data-gsap="chart-panel" className="surface-card p-5 lg:col-span-5">
        <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
          <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
            Statistik Periode Magang
          </h3>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            {stats.total} entri tercatat
          </span>
        </div>

        <div className="mt-4 space-y-4">
          {/* Bar Oktober */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)]">Oktober 2026 (Bulan 1)</span>
              <span className="font-mono font-semibold text-[var(--brand-red)]">
                {stats.oct} entri
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
              <div
                data-gsap="chart-bar"
                className="h-full bg-[#8f181b] transition-[width] duration-300"
                style={{ width: `${Math.round((stats.oct / stats.maxMonth) * 100)}%` }}
              />
            </div>
          </div>

          {/* Bar November */}
          <div>
            <div className="mb-1.5 flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--text-primary)]">November 2026 (Bulan 2)</span>
              <span className="font-mono font-semibold text-[var(--brand-gold-text)]">
                {stats.nov} entri
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
              <div
                data-gsap="chart-bar"
                className="h-full bg-[#b88a2e] transition-[width] duration-300"
                style={{ width: `${Math.round((stats.nov / stats.maxMonth) * 100)}%` }}
              />
            </div>
          </div>

          {/* Cakupan Hari Kerja */}
          <div className="rounded bg-[var(--bg-subtle)] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-mono text-[var(--text-secondary)]">
                Tanggal Terisi ({stats.uniqueDays}/{PKL_TOTAL_DAYS} hari kerja)
              </span>
              <span className="font-mono font-semibold text-[var(--brand-forest)]">
                {stats.coveragePct}%
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-[2px] bg-[var(--bg-surface)]">
              <div
                data-gsap="chart-bar"
                className="h-full bg-[#1f5c42] transition-[width] duration-300"
                style={{ width: `${stats.coveragePct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Distribusi Kategori Aktivitas */}
      <div data-gsap="chart-panel" className="surface-card p-5 lg:col-span-7">
        <div className="flex items-baseline justify-between gap-2 border-b border-[var(--border-rule)] pb-3">
          <h3 className="font-serif text-lg font-semibold text-[var(--text-primary)]">
            Distribusi Kategori Aktivitas
          </h3>
          <span className="font-mono text-xs text-[var(--text-muted)]">
            Berdasarkan data jurnal aktif
          </span>
        </div>

        {stats.categories.length ? (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {stats.categories.map((cat) => (
              <div key={cat.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate font-medium text-[var(--text-primary)]">
                    {cat.name}
                  </span>
                  <span className="font-mono text-[var(--text-secondary)]">{cat.count}</span>
                </div>
                <div className="h-2.5 w-full overflow-hidden rounded-[2px] bg-[var(--bg-subtle)]">
                  <div
                    data-gsap="chart-bar"
                    className="h-full bg-[var(--brand-navy)] transition-[width] duration-300"
                    style={{ width: `${Math.round((cat.count / stats.maxCat) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-6 text-center font-mono text-xs text-[var(--text-muted)]">
            Belum ada data jurnal untuk dihitung pada grafik.
          </p>
        )}
      </div>
    </div>
  )
}

export default memo(ActivityCharts)
