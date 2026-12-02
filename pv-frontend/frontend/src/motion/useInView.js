import { useEffect, useRef, useState } from 'react'

/**
 * Returns [ref, inView]. Falls back to "visible" when IntersectionObserver is unavailable
 * (old browsers, jsdom tests) so content is never stuck invisible.
 */
export function useInView({ once = true, margin = '0px 0px -10% 0px', amount = 0.12 } = {}) {
  const ref = useRef(null)
  const [inView, setInView] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true)
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true)
          if (once) observer.disconnect()
        } else if (!once) {
          setInView(false)
        }
      },
      { rootMargin: margin, threshold: amount },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [once, margin, amount])

  return [ref, inView]
}
