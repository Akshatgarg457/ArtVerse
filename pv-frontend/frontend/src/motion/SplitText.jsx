import { motion } from 'framer-motion'
import { EASE_OUT } from './presets.js'

/** Headline whose words rise out of a mask one after another. Plays on mount. */
export default function SplitText({ text, as = 'h1', className, delay = 0, gap = 0.07, ...rest }) {
  const Tag = motion[as] ?? motion.h1
  const words = text.split(' ')
  return (
    <Tag
      className={className}
      aria-label={text}
      initial="hidden"
      animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: gap, delayChildren: delay } } }}
      {...rest}
    >
      {words.map((word, i) => (
        <span key={`${word}-${i}`} aria-hidden="true">
          <span className="pv-split__mask">
            <motion.span
              className="pv-split__word"
              variants={{
                hidden: { y: '115%', rotate: 5 },
                show: { y: 0, rotate: 0, transition: { duration: 0.85, ease: EASE_OUT } },
              }}
            >
              {word}
            </motion.span>
          </span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  )
}
