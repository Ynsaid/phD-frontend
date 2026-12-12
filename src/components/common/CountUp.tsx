import { useEffect, useRef, useState } from 'react'

interface CountUpProps {
  value: number
  format?: (n: number) => string
  duration?: number
}

export default function CountUp({ value, format = String, duration = 1500 }: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const current = useRef(0)
  const [inView, setInView] = useState(false)
  const [display, setDisplay] = useState(0)

  // Start once, when the number becomes visible
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        setInView(true)
        observer.disconnect()
      }
    }, { threshold: 0.3 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Animate from the last shown number to the new value
  useEffect(() => {
    if (!inView) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      current.current = value
      setDisplay(value)
      return
    }
    const from = current.current
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      current.current = Math.round(from + (value - from) * eased)
      setDisplay(current.current)
      if (progress < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [inView, value, duration])

  return <>
    <span ref={ref} aria-hidden>{format(display)}</span>
    <span className="sr-only">{format(value)}</span>
  </>
}