import { memo, useEffect, useState } from 'react'
import { prefersReducedMotion } from '../lib/smoothScroll'

function LoadingScreen({ logoUrl }) {
  const [phase, setPhase] = useState(() => (prefersReducedMotion() ? 'done' : 'visible'))

  useEffect(() => {
    if (phase === 'done') return undefined
    const fadeTimer = window.setTimeout(() => setPhase('fading'), 520)
    const doneTimer = window.setTimeout(() => setPhase('done'), 780)
    return () => {
      window.clearTimeout(fadeTimer)
      window.clearTimeout(doneTimer)
    }
  }, [phase])

  if (phase === 'done') return null

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Memuat portal laporan magang"
      className={`no-print fixed inset-0 z-[120] flex flex-col items-center justify-center bg-[var(--bg-canvas)] px-6 text-center transition-opacity duration-200 ${
        phase === 'fading' ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="flex w-full max-w-xs flex-col items-center">
        <img
          src={logoUrl || '/logo-kemhan.webp'}
          alt=""
          width="56"
          height="56"
          className="h-14 w-14 object-contain"
        />
        <div className="mt-4 font-serif text-lg font-semibold text-[var(--text-primary)]">
          Laporan Magang Industri
        </div>
        <div className="mt-1 font-mono text-[11px] text-[var(--text-muted)]">
          Ditjen Kuathan Kemhan RI · SMKN 20 Jakarta
        </div>
        <div className="mt-5 h-[3px] w-full overflow-hidden rounded-full bg-[var(--border-rule)]">
          <div className="loading-bar-fill h-full bg-gradient-to-r from-[#8f181b] via-[#8f181b] to-[#d4a84f]" />
        </div>
      </div>
    </div>
  )
}

export default memo(LoadingScreen)
