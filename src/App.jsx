import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import Nav, { NAV_ITEMS } from './components/Nav'
import Hero from './components/Hero'
import CompanyProfile from './components/CompanyProfile'
import DailyActivity from './components/DailyActivity'
import DocumentationGallery from './components/DocumentationGallery'
import StudentProfiles from './components/StudentProfiles'
import Footer from './components/Footer'
import BackToTop from './components/BackToTop'
import Dashboard from './components/Dashboard'
import LoginPage from './components/LoginPage'
import { useData } from './lib/useData'
import { getAuthSession, logout, saveSession } from './lib/auth'
import {
  initSmoothScroll,
  pauseSmoothScroll,
  refreshScrollTriggers,
  resumeSmoothScroll,
  scrollToTarget,
} from './lib/smoothScroll'

const THEME_KEY = 'kuathan-theme'

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY)
    if (saved === 'dark' || saved === 'light') return saved
  } catch {
    /* abaikan */
  }
  return 'light'
}

const prefersReduced = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

const squadPath = (id, view = '') => {
  const enc = encodeURIComponent(id)
  if (view === 'dashboard' || view === 'admin') return `/squad/${enc}/dashboard`
  if (view === 'login') return `/squad/${enc}/login`
  return `/squad/${enc}`
}

export default function App({ defaultView = '' }) {
  const { data, api, isLoading, isSyncing, syncStatus, syncError } = useData()
  const { memberId, '*': sub = '' } = useParams()
  const navigate = useNavigate()

  const [theme, setTheme] = useState(getInitialTheme)
  const [activeSection, setActiveSection] = useState('perusahaan')
  const [session, setSession] = useState(getAuthSession)
  const [dashboardTab, setDashboardTab] = useState('journals')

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

  // Active Navigation Scroll Spy (Fitur JS #8 + Poin Bonus)
  useEffect(() => {
    const ids = NAV_ITEMS.map((item) => item.id)
    const updateActive = () => {
      const offset = 150
      let current = ids[0]
      for (const id of ids) {
        const el = document.getElementById(id)
        if (!el) continue
        const top = el.getBoundingClientRect().top
        if (top <= offset) {
          current = id
        }
      }
      setActiveSection(current)
    }

    updateActive()
    window.addEventListener('scroll', updateActive, { passive: true })
    window.addEventListener('resize', updateActive, { passive: true })
    return () => {
      window.removeEventListener('scroll', updateActive)
      window.removeEventListener('resize', updateActive)
    }
  }, [])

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

  // Inisialisasi smooth scrolling (Lenis + GSAP ScrollTrigger)
  useEffect(() => {
    const cleanup = initSmoothScroll()
    return cleanup
  }, [])

  // Perbarui posisi ScrollTrigger setelah sinkronisasi data selesai
  useEffect(() => {
    refreshScrollTriggers()
  }, [data.journals.length, data.documentations?.photos?.length, members.length])

  // Kunci gulir background saat modal Dashboard / Login terbuka
  useEffect(() => {
    document.body.style.overflow = modalOpen ? 'hidden' : ''
    if (modalOpen) pauseSmoothScroll()
    else resumeSmoothScroll()
    return () => {
      document.body.style.overflow = ''
      resumeSmoothScroll()
    }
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
    document.body.style.overflow = ''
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
      const scrollNow = () => {
        scrollToTarget(selector, {
          offset: selector === '#beranda' ? 0 : -76,
          immediate: prefersReduced(),
        })
      }

      if (modalOpen) {
        closeOverlay()
        window.requestAnimationFrame(scrollNow)
      } else {
        scrollNow()
      }
    },
    [closeOverlay, modalOpen],
  )

  const handlePrint = useCallback(() => {
    window.print()
  }, [])

  return (
    <>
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
        onOpenDashboard={() => openDashboard('journals')}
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
          onRetrySync={() => api.refresh()}
          session={session}
          onOpenDashboard={openDashboard}
          onOpenLogin={openLogin}
        />

        {/* Menu 3: Dokumentasi (Protokol Area Terbatas Kemhan RI) */}
        <DocumentationGallery
          company={data.company}
          onNavigateSection={navigateSection}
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
        session={session}
        onNavigateSection={navigateSection}
        onOpenDashboard={openDashboard}
        onOpenLogin={openLogin}
        onPrint={handlePrint}
      />

      <BackToTop />

      {/* Overlay Login */}
      {loginRequested ? (
        <LoginPage
          members={members}
          logoUrl={data.company?.logoUrl}
          onSuccess={handleLoginSuccess}
          onCancel={closeOverlay}
        />
      ) : null}

      {/* Overlay Dashboard */}
      {dashboardOpen && activeMember ? (
        <Dashboard
          session={session}
          data={data}
          api={api}
          memberId={activeMember.id}
          initialTab={dashboardTab}
          syncStatus={syncStatus}
          syncError={syncError}
          isSyncing={isSyncing}
          onMemberChange={(id) => selectMember(id, 'dashboard')}
          onClose={closeOverlay}
          onLogout={handleLogout}
        />
      ) : null}
    </>
  )
}
