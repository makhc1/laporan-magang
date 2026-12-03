import { useEffect, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

gsap.registerPlugin(ScrollTrigger)
ScrollTrigger.config({
  ignoreMobileResize: true,
  limitCallbacks: true,
})

let lenisInstance = null
let tickerCallback = null
let refreshRafId = null
let resizeDebounceId = null
let scrollLockCount = 0

const scrollListeners = new Set()
let nativeScrollRafId = null
let nativeFallbackAttached = false

export function prefersReducedMotion() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => prefersReducedMotion())

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined
    const mql = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = (event) => setReduced(event.matches)
    setReduced(mql.matches)
    if (mql.addEventListener) {
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    }
    mql.addListener(onChange)
    return () => mql.removeListener(onChange)
  }, [])

  return reduced
}

export function getLenis() {
  return lenisInstance
}

function getCurrentScrollSnapshot() {
  if (lenisInstance) {
    return {
      scroll: lenisInstance.scroll,
      limit: lenisInstance.limit,
      progress: lenisInstance.progress,
      velocity: lenisInstance.velocity,
      direction: lenisInstance.direction,
    }
  }
  if (typeof window === 'undefined') {
    return { scroll: 0, limit: 0, progress: 0, velocity: 0, direction: 0 }
  }
  const scroll = window.scrollY || window.pageYOffset || 0
  const doc = document.documentElement
  const limit = Math.max(0, doc.scrollHeight - window.innerHeight)
  const progress = limit > 0 ? Math.min(1, Math.max(0, scroll / limit)) : 0
  return { scroll, limit, progress, velocity: 0, direction: 0 }
}

function notifyScrollListeners(snapshot) {
  scrollListeners.forEach((listener) => {
    listener(snapshot)
  })
}

function onNativeScroll() {
  if (lenisInstance || nativeScrollRafId !== null) return
  nativeScrollRafId = window.requestAnimationFrame(() => {
    nativeScrollRafId = null
    notifyScrollListeners(getCurrentScrollSnapshot())
  })
}

function ensureNativeScrollFallback() {
  if (typeof window === 'undefined' || nativeFallbackAttached) return
  window.addEventListener('scroll', onNativeScroll, { passive: true })
  window.addEventListener('resize', onNativeScroll, { passive: true })
  nativeFallbackAttached = true
}

function teardownNativeScrollFallbackIfUnused() {
  if (!nativeFallbackAttached || scrollListeners.size > 0) return
  window.removeEventListener('scroll', onNativeScroll)
  window.removeEventListener('resize', onNativeScroll)
  if (nativeScrollRafId !== null) {
    window.cancelAnimationFrame(nativeScrollRafId)
    nativeScrollRafId = null
  }
  nativeFallbackAttached = false
}

/**
 * Subscribe to unified scroll updates (Lenis rAF callback or rAF-coalesced native fallback).
 * Avoids attaching separate scroll listeners and prevents layout thrashing during smooth scroll.
 */
export function subscribeScroll(listener) {
  scrollListeners.add(listener)
  if (!lenisInstance) {
    ensureNativeScrollFallback()
  }
  listener(getCurrentScrollSnapshot())

  return () => {
    scrollListeners.delete(listener)
    teardownNativeScrollFallbackIfUnused()
  }
}

export function refreshScrollTriggers() {
  if (typeof window === 'undefined') return
  if (refreshRafId !== null) {
    window.cancelAnimationFrame(refreshRafId)
  }
  refreshRafId = window.requestAnimationFrame(() => {
    refreshRafId = null
    lenisInstance?.resize()
    ScrollTrigger.refresh()
    notifyScrollListeners(getCurrentScrollSnapshot())
  })
}

export function acquireScrollLock() {
  if (typeof document === 'undefined') return
  scrollLockCount += 1
  if (scrollLockCount === 1) {
    document.body.style.overflow = 'hidden'
    lenisInstance?.stop()
  }
}

export function releaseScrollLock() {
  if (typeof document === 'undefined') return
  scrollLockCount = Math.max(0, scrollLockCount - 1)
  if (scrollLockCount === 0) {
    document.body.style.overflow = ''
    lenisInstance?.start()
  }
}

export function pauseSmoothScroll() {
  acquireScrollLock()
}

export function resumeSmoothScroll() {
  releaseScrollLock()
}

function resolveTargetTop(target, offset = 0) {
  if (target === 0 || target === 'top') return 0
  if (typeof target === 'number') return Math.max(0, target + offset)
  const el = typeof target === 'string' ? document.querySelector(target) : target
  if (!el) return null
  const rect = el.getBoundingClientRect()
  const baseY = lenisInstance ? lenisInstance.scroll : window.scrollY
  return Math.max(0, rect.top + baseY + offset)
}

export function scrollToTarget(
  target,
  { offset = -76, immediate = false, force = false } = {},
) {
  if (typeof window === 'undefined') return
  const reduced = immediate || prefersReducedMotion()

  if (lenisInstance) {
    const destTop = resolveTargetTop(target, offset)
    if (destTop === null) return

    const distance = Math.abs(destTop - lenisInstance.scroll)
    const adaptiveDuration = Math.min(1.15, Math.max(0.6, distance / 2400))

    lenisInstance.scrollTo(destTop, {
      immediate: reduced,
      force,
      duration: reduced ? 0 : adaptiveDuration,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    })
    return
  }

  const destTop = resolveTargetTop(target, offset)
  if (destTop === null) return
  window.scrollTo({
    top: destTop,
    behavior: reduced ? 'auto' : 'smooth',
  })
}

export function initSmoothScroll() {
  if (typeof window === 'undefined') {
    return () => {}
  }

  if (lenisInstance) {
    return () => {}
  }

  const lenis = new Lenis({
    // Frame-rate-independent exponential damping (consistent across 60Hz/120Hz/144Hz/240Hz)
    lerp: 0.088,
    smoothWheel: true,
    wheelMultiplier: 1,
    touchMultiplier: 1.25,
    syncTouch: false,
    autoResize: true,
    allowNestedScroll: true,
    stopInertiaOnNavigate: true,
    respectReducedMotion: true,
    prevent: (node) =>
      Boolean(
        node instanceof Element &&
          node.closest('[data-lenis-prevent], [role="dialog"], [aria-modal="true"]'),
      ),
  })

  lenisInstance = lenis
  if (scrollLockCount > 0) {
    lenis.stop()
  }

  const unsubscribeLenisScroll = lenis.on('scroll', (instance) => {
    ScrollTrigger.update()
    notifyScrollListeners({
      scroll: instance.scroll,
      limit: instance.limit,
      progress: instance.progress,
      velocity: instance.velocity,
      direction: instance.direction,
    })
  })

  tickerCallback = (time) => {
    lenis.raf(time * 1000)
  }

  gsap.ticker.add(tickerCallback)
  gsap.ticker.lagSmoothing(0)

  const onResize = () => {
    if (resizeDebounceId !== null) window.clearTimeout(resizeDebounceId)
    resizeDebounceId = window.setTimeout(() => {
      resizeDebounceId = null
      lenis.resize()
      ScrollTrigger.refresh()
      notifyScrollListeners(getCurrentScrollSnapshot())
    }, 150)
  }
  window.addEventListener('resize', onResize, { passive: true })

  // Sync initial scroll state for subscribers
  notifyScrollListeners(getCurrentScrollSnapshot())

  return () => {
    window.removeEventListener('resize', onResize)
    if (resizeDebounceId !== null) {
      window.clearTimeout(resizeDebounceId)
      resizeDebounceId = null
    }
    if (refreshRafId !== null) {
      window.cancelAnimationFrame(refreshRafId)
      refreshRafId = null
    }
    unsubscribeLenisScroll()
    if (tickerCallback) {
      gsap.ticker.remove(tickerCallback)
      tickerCallback = null
    }
    lenis.destroy()
    lenisInstance = null
    if (scrollListeners.size > 0) {
      ensureNativeScrollFallback()
    }
  }
}

export { gsap, ScrollTrigger }
