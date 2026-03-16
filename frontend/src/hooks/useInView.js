import { useEffect, useRef, useState } from 'react'

const defaultOptions = {
  rootMargin: '0px 0px -80px 0px',
  threshold: 0.1,
}

/**
 * Returns [ref, isInView]. Attach ref to element; when it enters viewport, isInView becomes true.
 * Use with .reveal-in / .is-visible for scroll-triggered animations.
 */
export function useInView(options = {}) {
  const ref = useRef(null)
  const [isInView, setIsInView] = useState(false)
  const opts = { ...defaultOptions, ...options }

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) setIsInView(true)
      },
      opts
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [opts.rootMargin, opts.threshold])

  return [ref, isInView]
}
