import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { scrollToTarget } from '../lib/smoothScroll'
import { ArrowUpIcon } from './Icons'

export default function BackToTop() {
  const [visible, setVisible] = useState(false)
  const reduce = useReducedMotion()

  useEffect(() => {
    const onScroll = () => {
      setVisible(window.scrollY > 360)
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const scrollTop = () => {
    scrollToTarget(0, { offset: 0, immediate: Boolean(reduce) })
  }

  return (
    <AnimatePresence>
      {visible ? (
        <motion.button
          key="back-to-top"
          type="button"
          onClick={scrollTop}
          initial={reduce ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 12 }}
          transition={{ duration: 0.18 }}
          aria-label="Kembali ke bagian atas halaman"
          title="Kembali ke atas"
          className="no-print fixed bottom-6 right-6 z-40 flex h-12 w-12 items-center justify-center rounded border border-[#b88a2e] bg-[#8f181b] text-white transition-colors hover:border-[#d4a84f] hover:bg-[#6e1114]"
          style={{ boxShadow: 'var(--shadow-float)' }}
        >
          <ArrowUpIcon size={18} />
        </motion.button>
      ) : null}
    </AnimatePresence>
  )
}
