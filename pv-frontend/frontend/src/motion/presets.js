// Shared easing curves and animation variants. Keep every duration and curve here
// so the whole app moves with the same rhythm.
export const EASE_OUT = [0.22, 1, 0.36, 1]
export const EASE_IN_OUT = [0.76, 0, 0.24, 1]
export const SPRING = { type: 'spring', stiffness: 320, damping: 26 }
export const SPRING_BOUNCY = { type: 'spring', stiffness: 420, damping: 18 }

// `custom` is an optional delay in seconds: <Reveal delay={0.2} />
export const fadeUp = {
  hidden: { opacity: 0, y: 32 },
  show: (delay = 0) => ({ opacity: 1, y: 0, transition: { duration: 0.75, ease: EASE_OUT, delay } }),
}

export const fadeIn = {
  hidden: { opacity: 0 },
  show: (delay = 0) => ({ opacity: 1, transition: { duration: 0.6, ease: 'easeOut', delay } }),
}

export const scaleIn = {
  hidden: { opacity: 0, scale: 0.92, y: 24 },
  show: (delay = 0) => ({ opacity: 1, scale: 1, y: 0, transition: { duration: 0.8, ease: EASE_OUT, delay } }),
}

export const slideLeft = {
  hidden: { opacity: 0, x: -40 },
  show: (delay = 0) => ({ opacity: 1, x: 0, transition: { duration: 0.75, ease: EASE_OUT, delay } }),
}

export const slideRight = {
  hidden: { opacity: 0, x: 40 },
  show: (delay = 0) => ({ opacity: 1, x: 0, transition: { duration: 0.75, ease: EASE_OUT, delay } }),
}

export const stagger = (gap = 0.08, delay = 0) => ({
  hidden: {},
  show: { transition: { staggerChildren: gap, delayChildren: delay } },
})
