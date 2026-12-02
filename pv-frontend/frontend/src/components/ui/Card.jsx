import { useRef } from 'react'

// Interactive cards tilt toward the cursor and show a soft spotlight (values drive CSS variables).
export default function Card({ as: Tag = 'div', interactive = false, className = '', children, onMouseMove, onMouseLeave, ...rest }) {
  const frame = useRef(0)

  const handleMove = (e) => {
    onMouseMove?.(e)
    if (!interactive) return
    const el = e.currentTarget
    const { clientX, clientY } = e
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      const r = el.getBoundingClientRect()
      const px = (clientX - r.left) / r.width
      const py = (clientY - r.top) / r.height
      el.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`)
      el.style.setProperty('--my', `${(py * 100).toFixed(1)}%`)
      el.style.setProperty('--ry', `${((px - 0.5) * 5).toFixed(2)}deg`)
      el.style.setProperty('--rx', `${((0.5 - py) * 5).toFixed(2)}deg`)
    })
  }

  const handleLeave = (e) => {
    onMouseLeave?.(e)
    if (!interactive) return
    cancelAnimationFrame(frame.current)
    e.currentTarget.style.setProperty('--rx', '0deg')
    e.currentTarget.style.setProperty('--ry', '0deg')
  }

  return (
    <Tag
      className={`pv-card ${interactive ? 'pv-card--interactive' : ''} ${className}`.trim()}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      {...rest}
    >
      {children}
    </Tag>
  )
}
