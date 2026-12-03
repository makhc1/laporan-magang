import { memo, useEffect, useRef, useState } from 'react'
import {
  scrollToTarget,
  subscribeScroll,
  usePrefersReducedMotion,
} from '../lib/smoothScroll'
import { ArrowUpIcon } from './Icons'

function BackToTop() {
  const [visible, setVisible] = useState(false)
  const visibleRef = useRef(false)
  const reduce = usePrefersReducedMotion()

  useEffect(() => {
    return subscribeScroll(({ scroll }) => {
      const next = scroll > 360
      if (next !== visibleRef.current) {
        visibleRef.current = next
        setVisible(next)
      }
    })
  }, [])

  const scrollTop = () => {
    scrollToTarget(0, { offset: 0, immediate: reduce })
  }

  return (
    <button
      type="button"
      onClick={scrollTop}
      aria-label="Kembali ke bagian atas halaman"
      aria-hidden={!visible}
      tabIndex={visible ? 0 : -1}
      title="Kembali ke atas"
      className={`no-print fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded border border-[#b88a2e] bg-[#8f181b] text-white transition-[opacity,transform,background-color,border-color] duration-200 hover:border-[#d4a84f] hover:bg-[#6e1114] ${
        visible
          ? 'pointer-events-auto translate-y-0 opacity-100'
          : 'pointer-events-none translate-y-3 opacity-0'
      }`}
      style={{ boxShadow: 'var(--shadow-float)' }}
    >
      <ArrowUpIcon size={18} />
    </button>
  )
}

export default memo(BackToTop)
