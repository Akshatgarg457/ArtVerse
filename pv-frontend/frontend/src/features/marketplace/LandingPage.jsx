import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform } from 'framer-motion'
import { ArrowRight, Box, Brush, Heart, Share2, ShoppingBag, Sparkles, Users } from 'lucide-react'
import { Card, LinkButton } from '../../components/ui/index.js'
import DataState from '../../components/feedback/DataState.jsx'
import ProductMockup from '../../components/products/ProductMockup.jsx'
import ProductCard, { ProductGridSkeleton } from '../../components/products/ProductCard.jsx'
import DesignCard from '../../components/designs/DesignCard.jsx'
import { CATEGORIES } from '../design-studio/categoryConfig.js'
import { productService } from '../../services/productService.js'
import { communityService } from '../../services/communityService.js'
import { useApi } from '../../hooks/useApi.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { Reveal, Stagger, StaggerItem } from '../../motion/Reveal.jsx'
import SplitText from '../../motion/SplitText.jsx'
import Magnetic from '../../motion/Magnetic.jsx'
import { EASE_OUT, fadeUp, scaleIn, stagger } from '../../motion/presets.js'

const STEPS = [
  { title: 'Pick a product', text: 'Choose a T-shirt, hoodie, watch or school bag from the catalog.' },
  { title: 'Design it', text: 'Use the editor to add text, images and shapes, or start from an AI-assisted draft when it is enabled.' },
  { title: 'Preview it', text: 'Check front and back in 2D, and rotate the T-shirt in 3D.' },
  { title: 'Share or order', text: 'Publish to the community, or add your design to the cart and check out.' },
]

const BENEFITS = [
  { icon: Brush, title: 'Independent front and back', text: 'Each side keeps its own artwork and undo history.' },
  { icon: Box, title: '3D T-shirt preview', text: 'See your artwork wrapped on the garment and rotate it.' },
  { icon: Users, title: 'Community feed', text: 'Like, comment on and remix designs from other creators.' },
  { icon: ShoppingBag, title: 'Real checkout', text: 'Orders and totals come from the server, not from the browser.' },
]

const MARQUEE = ['T-shirts', 'Hoodies', 'Watches', 'School bags', 'Front and back canvases', '3D preview', 'Community feed', 'Real checkout']
const SHIRT_COLORS = ['#167d78', '#1f3a8a', '#e4572e', '#6b2d8b', '#14202b']

function HeroArt({ rotateX, rotateY }) {
  const [colorIndex, setColorIndex] = useState(0)
  const reduce = useReducedMotion()

  useEffect(() => {
    if (reduce) return undefined
    const timer = setInterval(() => setColorIndex((i) => (i + 1) % SHIRT_COLORS.length), 2800)
    return () => clearInterval(timer)
  }, [reduce])

  const chipMotion = (delay, duration) => ({
    initial: { opacity: 0, scale: 0.5 },
    animate: { opacity: 1, scale: 1, y: [0, -9, 0] },
    transition: {
      opacity: { delay, duration: 0.4 },
      scale: { delay, type: 'spring', stiffness: 300, damping: 14 },
      y: { delay: delay + 0.4, duration, repeat: Infinity, ease: 'easeInOut' },
    },
  })

  return (
    <motion.div
      className="pv-hero__stage"
      style={{ rotateX, rotateY, transformPerspective: 1000 }}
      initial={{ opacity: 0, scale: 0.88, y: 60 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 1.1, ease: EASE_OUT, delay: 0.35 }}
    >
      <motion.div
        className="pv-hero__art"
        aria-hidden="true"
        animate={{ y: [0, -12, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ProductMockup category="tshirt" color={SHIRT_COLORS[colorIndex]} label="Sample T-shirt mockup">
          <g transform="translate(300 320)" fill="none">
            <motion.circle
              r="62" stroke="#f59e0b" strokeWidth="10" strokeDasharray="16 11" strokeLinecap="round"
              animate={{ rotate: 360 }} transition={{ duration: 18, repeat: Infinity, ease: 'linear' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
            <motion.path
              d="M-40 18 L-12 -22 L8 6 L22 -14 L44 18 Z" fill="#ffffff"
              animate={{ scale: [1, 1.1, 1] }} transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
              style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
            />
          </g>
        </ProductMockup>
        <motion.span className="pv-hero__chip" style={{ left: '-4%', top: '18%' }} {...chipMotion(1.3, 4.6)}>Front + back</motion.span>
        <motion.span className="pv-hero__chip" style={{ right: '-3%', bottom: '24%' }} {...chipMotion(1.6, 5.4)}>3D preview</motion.span>
      </motion.div>
    </motion.div>
  )
}

export default function LandingPage() {
  useDocumentTitle()
  const products = useApi(() => productService.list({ size: 4, sort: 'newest' }), [])
  const designs = useApi(() => communityService.feed({ size: 4 }), [])
  const reduce = useReducedMotion()

  // The hero artwork leans toward the cursor.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 110, damping: 16 })
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 110, damping: 16 })
  const onMove = (e) => {
    if (reduce) return
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onLeave = () => { mx.set(0); my.set(0) }

  return (
    <>
      <section className="pv-hero" onMouseMove={onMove} onMouseLeave={onLeave}>
        <span className="pv-hero__orb pv-hero__orb--a" aria-hidden="true" />
        <span className="pv-hero__orb pv-hero__orb--b" aria-hidden="true" />
        <span className="pv-hero__orb pv-hero__orb--c" aria-hidden="true" />
        <div className="pv-container pv-hero__inner">
          <div>
            <SplitText as="h1" text="Make something only you would wear." delay={0.25} />
            <motion.div variants={stagger(0.14, 1.1)} initial="hidden" animate="show">
              <motion.p className="lead" variants={fadeUp}>ProductVerse is where you design your own T-shirts, hoodies, watches and school bags, share them with a community of creators, and order the ones you love.</motion.p>
              <motion.div className="pv-row" variants={fadeUp}>
                <Magnetic><LinkButton to="/studio" size="lg" rightIcon={<ArrowRight size={18} aria-hidden="true" />}>Start creating</LinkButton></Magnetic>
                <Magnetic><LinkButton to="/marketplace" size="lg" variant="secondary">Explore marketplace</LinkButton></Magnetic>
              </motion.div>
            </motion.div>
          </div>
          <HeroArt rotateX={rotateX} rotateY={rotateY} />
        </div>
      </section>

      <div className="pv-marquee" aria-hidden="true">
        <div className="pv-marquee__track">
          {[...MARQUEE, ...MARQUEE].map((item, i) => (
            <span key={`${item}-${i}`} className="pv-marquee__item"><Sparkles size={16} />{item}</span>
          ))}
        </div>
      </div>

      <section className="pv-container pv-section" aria-labelledby="cats">
        <Reveal className="pv-section__head"><h2 id="cats">What do you want to design?</h2><p>Four product types, each with its own print area.</p></Reveal>
        <Stagger className="pv-grid">
          {CATEGORIES.map((c) => (
            <StaggerItem key={c.id} variants={scaleIn}>
              <Card interactive>
                <Link to={`/marketplace?category=${c.id}`} className="pv-cat-card">
                  <div className="pv-cat-card__art"><ProductMockup category={c.id} color="#e5e7eb" label={c.label} /></div>
                  <div className="pv-card__body"><h3 style={{ fontSize: 'var(--fs-lg)', marginBottom: 4 }}>{c.label}</h3><p className="pv-muted" style={{ margin: 0, fontSize: 'var(--fs-sm)' }}>{c.description}</p></div>
                </Link>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="pv-container pv-section" aria-labelledby="how">
        <Reveal className="pv-section__head"><h2 id="how">How it works</h2></Reveal>
        <Stagger as="ol" className="pv-steps" gap={0.14}>
          {STEPS.map((s) => <StaggerItem as="li" key={s.title}><h3>{s.title}</h3><p>{s.text}</p></StaggerItem>)}
        </Stagger>
      </section>

      <section className="pv-container pv-section" aria-labelledby="featured">
        <Reveal className="pv-row pv-spread" style={{ marginBottom: 'var(--space-5)' }}>
          <h2 id="featured" style={{ margin: 0 }}>New in the marketplace</h2>
          <Link to="/marketplace" className="pv-link-arrow">See all products <ArrowRight size={16} aria-hidden="true" /></Link>
        </Reveal>
        <DataState loading={products.loading} error={products.error} onRetry={products.reload} skeleton={<ProductGridSkeleton count={4} />} isEmpty={!products.data?.items.length} empty={{ title: 'No products yet', description: 'Products appear here once they are added to the catalog.' }}>
          <Stagger className="pv-grid">{products.data?.items.map((p) => <StaggerItem key={p.id}><ProductCard product={p} /></StaggerItem>)}</Stagger>
        </DataState>
      </section>

      <section className="pv-container pv-section" aria-labelledby="community">
        <Reveal className="pv-row pv-spread" style={{ marginBottom: 'var(--space-5)' }}>
          <h2 id="community" style={{ margin: 0 }}>From the community</h2>
          <Link to="/community" className="pv-link-arrow">Open the feed <ArrowRight size={16} aria-hidden="true" /></Link>
        </Reveal>
        <DataState loading={designs.loading} error={designs.error} onRetry={designs.reload} isEmpty={!designs.data?.items.length} empty={{ icon: Heart, title: 'No shared designs yet', description: 'Be the first to publish a design to the community.', action: <LinkButton to="/studio" variant="secondary">Start a design</LinkButton> }}>
          <Stagger className="pv-grid">{designs.data?.items.map((d) => <StaggerItem key={d.id}><DesignCard design={d} to={`/community/${encodeURIComponent(d.id)}`} /></StaggerItem>)}</Stagger>
        </DataState>
      </section>

      <section className="pv-container pv-section" aria-labelledby="why">
        <Reveal className="pv-section__head"><h2 id="why">Built for makers</h2></Reveal>
        <Stagger className="pv-grid pv-grid--wide" gap={0.1}>
          {BENEFITS.map(({ icon: Icon, title, text }) => (
            <StaggerItem key={title}>
              <div className="pv-feature"><span className="pv-feature__icon"><Icon size={22} aria-hidden="true" /></span><div><h3>{title}</h3><p>{text}</p></div></div>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      <section className="pv-container pv-section" aria-labelledby="creators">
        <Reveal variants={scaleIn} className="pv-cta-band">
          <div>
            <h2 id="creators">Share your designs with other creators</h2>
            <p>Publish a design to the community, collect likes and comments, and let others remix it when you allow it.</p>
          </div>
          <div className="pv-row" style={{ justifyContent: 'flex-end' }}>
            <Magnetic><LinkButton to="/register" variant="accent" size="lg" leftIcon={<Sparkles size={18} aria-hidden="true" />}>Create an account</LinkButton></Magnetic>
            <Magnetic><LinkButton to="/community" variant="secondary" size="lg" leftIcon={<Share2 size={18} aria-hidden="true" />}>Browse designs</LinkButton></Magnetic>
          </div>
        </Reveal>
      </section>
    </>
  )
}
