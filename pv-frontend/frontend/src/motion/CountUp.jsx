import { useEffect, useRef, useState } from 'react'
import { animate, useReducedMotion } from 'framer-motion'

function toNumber(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  if (typeof value === 'string' && /^-?\d+(\.\d+)?$/.test(value.trim())) return Number(value)
  return null
}

/** Counts up to a numeric value. Non-numeric values are shown as they are. */
export default function CountUp({ value, duration = 1.3 }) {
  const reduce = useReducedMotion()
  const target = toNumber(value)
  const [shown, setShown] = useState(target == null || reduce ? target : 0)
  const current = useRef(0)

  useEffect(() => {
    if (target == null) return undefined
    if (reduce) { setShown(target); return undefined }
    const controls = animate(current.current, target, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { current.current = v; setShown(v) },
    })
    return () => controls.stop()
  }, [target, duration, reduce])

  if (target == null) return <>{value}</>
  const decimals = Number.isInteger(target) ? 0 : 2
  return <>{Number(shown ?? 0).toLocaleString(undefined, { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}</>
}
