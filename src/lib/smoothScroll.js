import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)

let lenisInstance = null
let tickerCallback = null

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function getLenis() {
  return lenisInstance
}

export function refreshScrollTriggers() {
  if (typeof window === 'undefined') return
  window.requestAnimationFrame(() => {
    ScrollTrigger.refresh()
  })
}

export function pauseSmoothScroll() {
  lenisInstance?.stop()
}

export function resumeSmoothScroll() {
  lenisInstance?.start()
}

export function scrollToTarget(target, { offset = -76, immediate = false } = {}) {
  if (typeof window === 'undefined') return
  const reduced = immediate || prefersReducedMotion()

  if (lenisInstance && !reduced) {
    lenisInstance.scrollTo(target, {
      offset,
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
    return
  }

  if (target === 0 || target === 'top') {
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' })
    return
  }

  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (el && typeof el.scrollIntoView === 'function') {
    el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' })
  }
}

export function initSmoothScroll() {
  if (typeof window === 'undefined' || prefersReducedMotion()) {
    return () => {}
  }

  if (lenisInstance) {
    return () => {}
  }

  const lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.35,
    prevent: (node) =>
      Boolean(
        node instanceof Element &&
          node.closest('[data-lenis-prevent], [role="dialog"], [aria-modal="true"]'),
      ),
  })

  lenisInstance = lenis
  document.documentElement.classList.add('lenis', 'lenis-smooth')

  lenis.on('scroll', ScrollTrigger.update)

  tickerCallback = (time) => {
    lenis.raf(time * 1000)
  }

  gsap.ticker.add(tickerCallback)
  gsap.ticker.lagSmoothing(0)

  const onResize = () => ScrollTrigger.refresh()
  window.addEventListener('resize', onResize, { passive: true })

  return () => {
    window.removeEventListener('resize', onResize)
    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback)
      tickerCallback = null
    }
    lenis.destroy()
    lenisInstance = null
    document.documentElement.classList.remove('lenis', 'lenis-smooth', 'lenis-stopped')
  }
}

export { gsap, ScrollTrigger }
