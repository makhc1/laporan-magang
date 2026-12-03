import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Nav, { NAV_ITEMS } from './components/Nav'
import Hero from './components/Hero'
import CompanyProfile from './components/CompanyProfile'
import DailyActivity from './components/DailyActivity'
import DocumentationGallery from './components/DocumentationGallery'
import StudentProfiles from './components/StudentProfiles'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'
import LoadingScreen from './components/LoadingScreen'
import { useData } from './lib/useData'
import { getAuthSession, logout, saveSession } from './lib/auth'
import {
  acquireScrollLock,
  initSmoothScroll,
  prefersReducedMotion,
  refreshScrollTriggers,
  releaseScrollLock,
  scrollToTarget,
  subscribeScroll,
} from './lib/smoothScroll'

const Dashboard = lazy(() => import('./components/Dashboard'))
const LoginPage = lazy(() => import('./components/LoginPage'))

const THEME_KEY = 'kuathan-theme'
const NAV_SECTION_IDS = NAV_ITEMS.map((item) => item.id)

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* abaikan */
  }
  return 'light'
}

const squadPath = (id, view = '') => {
  const enc = encodeURIComponent(id)
  if (view === 'dashboard' || view === 'admin') return `/squad/${enc}/dashboard`
  if (view === 'login') return `/squad/${enc}/login`
  return `/squad/${enc}`
}

function OverlayFallback({ label }) {
  return (
    <div
      role="status"
      aria-live="polite"
      data-lenis-prevent
      className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--bg-canvas)]/95 font-mono text-xs text-[var(--text-secondary)]"
    >
      {label}
    </div>
  )
}

export default function App({ defaultView = '' }) {
  const { data, api, isLoading, isSyncing, syncStatus, syncError } = useData()
  const { memberId, '*': sub = '' } = useParams()
  const navigate = useNavigate()

  const [theme, setTheme] = useState(getInitialTheme)
  const [activeSection, setActiveSection] = useState('perusahaan')
  const [session, setSession] = useState(getAuthSession)
  const [dashboardTab, setDashboardTab] = useState('journals')

  const activeSectionRef = useRef('perusahaan')
  const sectionOffsetsRef = useRef([])

  const members = data.members
  const normalizedSub = sub.replace(/\/$/, '')

  const dashboardRequested =
    defaultView === 'dashboard' ||
    normalizedSub === 'admin' ||
    normalizedSub === 'dashboard'

  const loginRequested =
    defaultView === 'login' ||
    normalizedSub === 'login' ||
    (dashboardRequested && !session)

  const dashboardOpen = dashboardRequested && Boolean(session)
  const modalOpen = loginRequested || dashboardOpen

  const defaultMember =
    session?.role === 'member'
      ? members.find((m) => m.id === session.memberId) ?? members[0]
      : members.find((m) => m.id === memberId) ?? members[0]

  const activeMember = members.find((m) => m.id === memberId) ?? defaultMember

  // Sinkronkan tema terang / gelap pada <html data-theme="...">
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(THEME_KEY, theme)
    } catch {
      /* abaikan */
    }
  }, [theme])

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }, [])

  // Hitung ulang posisi vertikal tiap seksi hanya saat layout berubah (bukan pada setiap scroll frame)
  const measureSectionOffsets = useCallback(() => {
    const baseY = window.scrollY || window.pageYOffset || 0
    const measured = []
    for (const id of NAV_SECTION_IDS) {
      const el = document.getElementById(id)
      if (!el) continue
      measured.push({
        id,
        top: el.getBoundingClientRect().top + baseY,
      })
    }
    sectionOffsetsRef.current = measured
  }, [])

  // Active Navigation Scroll Spy bebas reflow (sinkron langsung dengan Lenis)
  useEffect(() => {
    let resizeTimer = null

    const computeActive = (scrollY) => {
      const entries = sectionOffsetsRef.current
      if (!entries.length) return
      const probe = scrollY + 160
      let current = entries[0].id
      for (let i = 0; i < entries.length; i += 1) {
        if (entries[i].top <= probe) {
          current = entries[i].id
        }
      }
      if (current !== activeSectionRef.current) {
        activeSectionRef.current = current
        setActiveSection(current)
      }
    }

    const syncMeasurements = () => {
      measureSectionOffsets()
      computeActive(window.scrollY || window.pageYOffset || 0)
    }

    syncMeasurements()

    const unsubscribeScroll = subscribeScroll(({ scroll }) => {
      computeActive(scroll)
    })

    const onResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
      resizeTimer = window.setTimeout(syncMeasurements, 150)
    }

    let ro = null
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        if (resizeTimer !== null) window.clearTimeout(resizeTimer)
        resizeTimer = window.setTimeout(syncMeasurements, 120)
      })
      ro.observe(document.body)
    }

    window.addEventListener('resize', onResize, { passive: true })
    return () => {
      unsubscribeScroll()
      window.removeEventListener('resize', onResize)
      ro?.disconnect()
      if (resizeTimer !== null) window.clearTimeout(resizeTimer)
    }
  }, [measureSectionOffsets])

  // Sinkronkan sesi login dengan perubahan nama profil
  useEffect(() => {
    if (!session || session.role !== 'member' || !members.length) return
    const current = members.find((m) => m.id === session.memberId)
    if (!current) {
      logout()
      setSession(null)
      return
    }
    if (current.name !== session.name) {
      const updated = { ...session, name: current.name }
      saveSession(updated)
      setSession(updated)
    }
  }, [members, session])

  // Inisialisasi smooth scrolling (Lenis lerp damping + GSAP ScrollTrigger)
  useEffect(() => {
    const cleanup = initSmoothScroll()

    // Tangani deep-link hash awal (#perusahaan, #kegiatan, dll.) dengan offset navbar yang tepat
    const hash = window.location.hash
    if (hash && hash.length > 1) {
      window.requestAnimationFrame(() => {
        scrollToTarget(hash, {
          offset: hash === '#beranda' ? 0 : -76,
          immediate: prefersReducedMotion(),
        })
      })
    }

    return cleanup
  }, [])

  // Perbarui posisi ScrollTrigger & cache offset seksi setelah sinkronisasi data selesai
  useEffect(() => {
    refreshScrollTriggers()
    const rafId = window.requestAnimationFrame(measureSectionOffsets)
    return () => window.cancelAnimationFrame(rafId)
  }, [
    data.journals.length,
    data.documentations?.photos?.length,
    members.length,
    measureSectionOffsets,
  ])

  // Kunci gulir background secara ref-counted saat modal Dashboard / Login terbuka
  useEffect(() => {
    if (!modalOpen) return undefined
    acquireScrollLock()
    return () => releaseScrollLock()
  }, [modalOpen])

  // Update judul dokumen halaman
  useEffect(() => {
    const inst = data.company?.shortName || 'Ditjen Kuathan Kemhan RI'
    document.title = `Laporan Magang Industri | ${inst} - SMKN 20 Jakarta`
  }, [data.company?.shortName])

  const selectMember = useCallback(
    (id, view = '') => {
      if (!id) return
      navigate(squadPath(id, view), { replace: true })
    },
    [navigate],
  )

  const closeOverlay = useCallback(() => {
    navigate(squadPath(activeMember?.id || members[0]?.id || 'ahmad', ''), { replace: true })
  }, [activeMember?.id, members, navigate])

  const openLogin = useCallback(() => {
    navigate(squadPath(activeMember?.id || members[0]?.id || 'ahmad', 'login'), { replace: true })
  }, [activeMember?.id, members, navigate])

  const openDashboard = useCallback(
    (initialTabName = 'journals') => {
      if (typeof initialTabName === 'string' && initialTabName) {
        setDashboardTab(initialTabName)
      }
      if (!session) {
        openLogin()
        return
      }
      const targetId = session.role === 'member' ? session.memberId : activeMember?.id
      navigate(squadPath(targetId || members[0]?.id || 'ahmad', 'dashboard'), { replace: true })
    },
    [activeMember?.id, members, navigate, openLogin, session],
  )

  const openJournalsDashboard = useCallback(() => {
    openDashboard('journals')
  }, [openDashboard])

  const handleRetrySync = useCallback(() => {
    api.refresh()
  }, [api])

  const handleDashboardMemberChange = useCallback(
    (id) => {
      selectMember(id, 'dashboard')
    },
    [selectMember],
  )

  const handleLoginSuccess = useCallback(
    (userSession) => {
      setSession(userSession)
      const targetId = userSession.role === 'member' ? userSession.memberId : activeMember?.id
      navigate(squadPath(targetId || members[0]?.id || 'ahmad', 'dashboard'), { replace: true })
    },
    [activeMember?.id, members, navigate],
  )

  const handleLogout = useCallback(() => {
    logout()
    setSession(null)
    closeOverlay()
  }, [closeOverlay])

  const navigateSection = useCallback(
    (selector) => {
      const scrollNow = (force = false) => {
        scrollToTarget(selector, {
          offset: selector === '#beranda' ? 0 : -76,
          immediate: prefersReducedMotion(),
          force,
        })
      }

      if (modalOpen) {
        closeOverlay()
        window.requestAnimationFrame(() => scrollNow(true))
      } else {
        scrollNow(false)
      }
    },
    [closeOverlay, modalOpen],
  )

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  return (
    <>
      <LoadingScreen logoUrl={data.company?.logoUrl} />

      <Nav
        activeSection={activeSection}
        logoUrl={data.company?.logoUrl}
        theme={theme}
        onToggleTheme={toggleTheme}
        session={session}
        dashboardOpen={dashboardOpen}
        loginOpen={loginRequested}
        onNavigateSection={navigateSection}
        onOpenLogin={openLogin}
        onOpenDashboard={openJournalsDashboard}
        onLogout={handleLogout}
        onPrint={handlePrint}
      />

      <main>
        <Hero
          data={data}
          syncStatus={syncStatus}
          session={session}
          onNavigateSection={navigateSection}
          onSelectMember={selectMember}
          onOpenLogin={openLogin}
          onOpenDashboard={openDashboard}
          onPrint={handlePrint}
        />

        {/* Menu 1: Biodata Perusahaan / Instansi */}
        <CompanyProfile
          company={data.company}
          session={session}
          onOpenDashboard={openDashboard}
        />

        {/* Menu 2: Daily Activity (Jurnal Kegiatan) */}
        <DailyActivity
          journals={data.journals}
          members={members}
          isLoading={isLoading}
          syncStatus={syncStatus}
          syncError={syncError}
          onRetrySync={handleRetrySync}
          session={session}
          onOpenDashboard={openDashboard}
          onOpenLogin={openLogin}
        />

        {/* Menu 3: Dokumentasi (Galeri Foto Berizin, Video & Protokol Kemhan RI) */}
        <DocumentationGallery
          company={data.company}
          documentations={data.documentations}
          members={members}
          session={session}
          onNavigateSection={navigateSection}
          onOpenDashboard={openDashboard}
        />

        {/* Menu 4: Tentang Kami (Profil Siswa 5 Anggota) */}
        <StudentProfiles
          members={members}
          activeMember={activeMember}
          journals={data.journals}
          projects={data.projects}
          session={session}
          onSelectMember={selectMember}
          onOpenDashboard={openDashboard}
        />
      </main>

      <Footer
        company={data.company}
        members={members}
        session={session}
        onNavigateSection={navigateSection}
        onOpenDashboard={openDashboard}
        onOpenLogin={openLogin}
        onPrint={handlePrint}
      />

      <BackToTop />

      {/* Overlay Login (lazy-loaded on demand) */}
      {loginRequested ? (
        <Suspense fallback={<OverlayFallback label="Memuat portal login..." />}>
          <LoginPage
            members={members}
            logoUrl={data.company?.logoUrl}
            onSuccess={handleLoginSuccess}
            onCancel={closeOverlay}
          />
        </Suspense>
      ) : null}

      {/* Overlay Dashboard (lazy-loaded on demand) */}
      {dashboardOpen && activeMember ? (
        <Suspense fallback={<OverlayFallback label="Memuat dashboard pengelolaan..." />}>
          <Dashboard
            session={session}
            data={data}
            api={api}
            memberId={activeMember.id}
            initialTab={dashboardTab}
            syncStatus={syncStatus}
            syncError={syncError}
            isSyncing={isSyncing}
            onMemberChange={handleDashboardMemberChange}
            onClose={closeOverlay}
            onLogout={handleLogout}
          />
        </Suspense>
      ) : null}
    </>
  )
}
