import { motion } from 'framer-motion'
import { fadeUp, stagger } from './presets.js'
import { useInView } from './useInView.js'

/** Fades/slides its children in the first time they scroll into view. */
export function Reveal({ as = 'div', variants = fadeUp, delay = 0, className, children, ...rest }) {
  const [ref, inView] = useInView()
  const Comp = motion[as] ?? motion.div
  return (
    <Comp
      ref={ref}
      className={className}
      variants={variants}
      custom={delay}
      initial="hidden"
      animate={inView ? 'show' : 'hidden'}
      {...rest}
    >
      {children}
    </Comp>
  )
}

/** Container that staggers its <StaggerItem> children when it scrolls into view. */
export function Stagger({ as = 'div', gap = 0.09, delay = 0, className = '', children, ...rest }) {
  const [ref, inView] = useInView({ amount: 0.08 })
  const Comp = motion[as] ?? motion.div
  return (
    <Comp
      ref={ref}
      className={`${className} pv-motion`.trim()}
      variants={stagger(gap, delay)}
      initial="hidden"
      animate={inView ? 'show' : 'hidden'}
      {...rest}
    >
      {children}
    </Comp>
  )
}

export function StaggerItem({ as = 'div', variants = fadeUp, className = '', children, ...rest }) {
  const Comp = motion[as] ?? motion.div
  const cls = as === 'div' ? `pv-stagger-item ${className}` : className
  return (
    <Comp className={cls.trim() || undefined} variants={variants} {...rest}>
      {children}
    </Comp>
  )
}
