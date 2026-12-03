import { memo, useEffect, useRef, useState } from 'react'
import { subscribeScroll } from '../lib/smoothScroll'
import { CloseIcon, MenuIcon, MoonIcon, PrinterIcon, SunIcon } from './Icons'

export const NAV_ITEMS = [
  { id: 'perusahaan', href: '#perusahaan', code: '01', label: 'Biodata Instansi' },
  { id: 'kegiatan', href: '#kegiatan', code: '02', label: 'Daily Activity' },
  { id: 'dokumentasi', href: '#dokumentasi', code: '03', label: 'Dokumentasi' },
  { id: 'tentang', href: '#tentang', code: '04', label: 'Tentang Kami' },
]

function Nav({
  activeSection,
  logoUrl,
  theme,
  onToggleTheme,
  session,
  dashboardOpen,
  loginOpen,
  onNavigateSection,
  onOpenLogin,
  onOpenDashboard,
  onLogout,
  onPrint,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const scrolledRef = useRef(false)
  const progressBarRef = useRef(null)

  useEffect(() => {
    return subscribeScroll(({ scroll, progress }) => {
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scale3d(${progress}, 1, 1)`
      }
      const nextScrolled = scroll > 20
      if (nextScrolled !== scrolledRef.current) {
        scrolledRef.current = nextScrolled
        setScrolled(nextScrolled)
      }
    })
  }, [])

  useEffect(() => {
    if (!mobileOpen) return undefined
    const onKey = (event) => {
      if (event.key === 'Escape') setMobileOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [mobileOpen])

  const handleLinkClick = (event, href) => {
    event.preventDefault()
    setMobileOpen(false)
    onNavigateSection(href)
  }

  const isFrosted = scrolled || mobileOpen

  return (
    <header className="no-print fixed inset-x-0 top-0 z-50">
      {/* Lapisan latar transparan -> frosted berbasis opacity (GPU-composited, bebas jank backdrop-filter) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 -z-10 border-b border-[var(--border-nav-scrolled)] bg-[var(--bg-nav-scrolled)] backdrop-blur-md backdrop-saturate-150 transition-opacity duration-200 ${
          isFrosted ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Indikator progres gulir tipis 2px Merah-Emas di tepi atas (sinkron 1:1 dengan Lenis) */}
      <span
        ref={progressBarRef}
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] origin-left bg-gradient-to-r from-[#8f181b] via-[#8f181b] to-[#d4a84f]"
        style={{ transform: 'scale3d(0, 1, 1)' }}
        aria-hidden="true"
      />

      <div className="editorial-container flex h-[4.5rem] items-center justify-between gap-3">
        {/* Identitas dokumen */}
        <a
          href="#beranda"
          onClick={(e) => handleLinkClick(e, '#beranda')}
          className="flex min-w-0 items-center gap-3 text-left"
        >
          <img
            src={logoUrl || '/logo-kemhan.webp'}
            alt="Logo Kementerian Pertahanan RI"
            width="40"
            height="40"
            decoding="async"
            className="h-10 w-10 shrink-0 object-contain"
          />
          <span className="min-w-0">
            <span className="block truncate font-serif text-[17px] font-semibold leading-tight text-[var(--text-primary)]">
              Laporan Magang
            </span>
            <span className="block truncate font-mono text-[11px] text-[var(--text-muted)]">
              Ditjen Kuathan · SMKN 20 Jakarta
            </span>
          </span>
        </a>

        {/* Navigasi desktop: 4 Menu Utama + Active Scroll Spy */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Navigasi utama">
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id
            return (
              <a
                key={item.id}
                href={item.href}
                onClick={(e) => handleLinkClick(e, item.href)}
                aria-current={isActive ? 'location' : undefined}
                className={`relative flex min-h-[44px] items-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="font-mono text-[11px] text-[var(--brand-gold-text)]">
                  {item.code}
                </span>
                <span>{item.label}</span>
                {isActive ? (
                  <span
                    className="absolute inset-x-3 bottom-0 h-[2px] bg-[var(--brand-red)]"
                    aria-hidden="true"
                  />
                ) : null}
              </a>
            )
          })}
        </nav>

        {/* Aksi kanan: Theme toggle, Print PDF, Auth/Dashboard, Mobile Hamburger */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-11 w-11 items-center justify-center rounded border border-[var(--border-strong)]/60 bg-[var(--bg-surface)]/45 text-[var(--text-primary)] transition-colors hover:border-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]/80"
            aria-label={theme === 'dark' ? 'Ubah ke Mode Terang' : 'Ubah ke Mode Gelap'}
            aria-pressed={theme === 'dark'}
            title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}
          >
            {theme === 'dark' ? <SunIcon size={18} /> : <MoonIcon size={18} />}
          </button>

          <button
            type="button"
            onClick={onPrint}
            className="hidden h-11 items-center gap-1.5 rounded border border-[var(--border-strong)]/60 bg-[var(--bg-surface)]/45 px-3 text-xs font-semibold text-[var(--text-primary)] transition-colors hover:border-[var(--brand-navy)] hover:bg-[var(--bg-subtle)]/80 xl:inline-flex"
            title="Cetak atau simpan laporan ke PDF"
          >
            <PrinterIcon size={16} />
            <span>Cetak PDF</span>
          </button>

          {session ? (
            <div className="hidden items-center gap-2 sm:flex">
              <button
                type="button"
                onClick={onOpenDashboard}
                className="btn-primary text-xs"
              >
                {dashboardOpen ? 'Tutup Dashboard' : `Dashboard (${session.name})`}
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="btn-outline text-xs"
              >
                Keluar
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenLogin}
              className="btn-primary hidden text-xs sm:inline-flex"
            >
              {loginOpen ? 'Tutup Login' : 'Kelola Data'}
            </button>
          )}

          {/* Tombol Mobile Navigation (Hamburger) */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-11 w-11 items-center justify-center rounded border border-[var(--border-strong)]/60 bg-[var(--bg-surface)]/45 text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-subtle)]/80 lg:hidden"
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
          >
            {mobileOpen ? <CloseIcon size={20} /> : <MenuIcon size={20} />}
          </button>
        </div>
      </div>

      {/* Panel Mobile Navigation Drawer */}
      <div
        id="mobile-navigation-drawer"
        data-open={mobileOpen}
        aria-hidden={!mobileOpen}
        className={`disclosure-panel bg-[var(--bg-surface)] lg:hidden ${
          mobileOpen ? 'border-t border-[var(--border-rule)]' : ''
        }`}
      >
        <div className="disclosure-inner">
          <nav
            className="editorial-container flex flex-col gap-1.5 py-4"
            aria-label="Navigasi mobile"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeSection === item.id
              return (
                <a
                  key={item.id}
                  href={item.href}
                  tabIndex={mobileOpen ? 0 : -1}
                  onClick={(e) => handleLinkClick(e, item.href)}
                  aria-current={isActive ? 'location' : undefined}
                  className={`flex min-h-[46px] items-center justify-between rounded px-3.5 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--brand-navy-soft)] font-semibold text-[var(--brand-navy)]'
                      : 'text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className="font-mono text-xs text-[var(--brand-crimson)]">
                      {item.code}
                    </span>
                    <span>{item.label}</span>
                  </span>
                  {isActive ? (
                    <span className="font-mono text-[11px] uppercase">Aktif</span>
                  ) : null}
                </a>
              )
            })}

            <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[var(--border-rule)] pt-3 sm:grid-cols-2">
              <button
                type="button"
                tabIndex={mobileOpen ? 0 : -1}
                onClick={() => {
                  setMobileOpen(false)
                  onPrint()
                }}
                className="btn-outline w-full justify-center text-xs"
              >
                <PrinterIcon size={16} />
                <span>Cetak / Export PDF</span>
              </button>
              {session ? (
                <div className="flex gap-2">
                  <button
                    type="button"
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => {
                      setMobileOpen(false)
                      onOpenDashboard()
                    }}
                    className="btn-primary flex-1 text-xs"
                  >
                    Dashboard ({session.name})
                  </button>
                  <button
                    type="button"
                    tabIndex={mobileOpen ? 0 : -1}
                    onClick={() => {
                      setMobileOpen(false)
                      onLogout()
                    }}
                    className="btn-outline text-xs"
                  >
                    Keluar
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  tabIndex={mobileOpen ? 0 : -1}
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenLogin()
                  }}
                  className="btn-primary w-full text-xs"
                >
                  Masuk Dashboard Anggota
                </button>
              )}
            </div>
          </nav>
        </div>
      </div>
    </header>
  )
}

export default memo(Nav)
