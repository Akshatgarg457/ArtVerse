import { useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { Heart, MessageCircle, Repeat2, Image } from 'lucide-react'
import { communityService } from '../../services/communityService.js'
import { useApi } from '../../hooks/useApi.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import DataState  from '../../components/feedback/DataState.jsx'
import { Reveal, Stagger, StaggerItem } from '../../motion/Reveal.jsx'

function DesignCard({ item }) {
  return (
    <Link to={`/community/${item.designId}`} className="pv-design-card" style={{ textDecoration: 'none' }}>
      <div className="pv-design-card__img">
        {item.frontPreviewUrl
          ? <img src={item.frontPreviewUrl} alt={item.name} loading="lazy" />
          : <Image size={40} color="var(--text-subtle)" aria-hidden="true" />
        }
      </div>
      <div className="pv-design-card__body">
        <p className="pv-design-card__name">{item.name}</p>
        <p className="pv-design-card__meta">by {item.ownerName}</p>
        {item.productName && <p className="pv-design-card__meta" style={{ marginTop: 2 }}>{item.productName}</p>}
        <div className="pv-design-card__stats">
          <span><Heart size={12} aria-hidden="true" /> {item.likeCount}</span>
          <span><MessageCircle size={12} aria-hidden="true" /> {item.commentCount}</span>
          <span><Repeat2 size={12} aria-hidden="true" /> {item.remixCount}</span>
        </div>
      </div>
    </Link>
  )
}

const TABS = [
  { key: 'recent',  label: 'Recent' },
  { key: 'popular', label: 'Popular' },
]

export default function CommunityPage() {
  useDocumentTitle('Community')

  const [tab,  setTab]  = useState('recent')
  const [page, setPage] = useState(0)

  const fetch = useCallback(() => {
    if (tab === 'popular') return communityService.popularFeed({ page })
    return communityService.feed({ page })
  }, [tab, page])

  const { data, loading, error, reload } = useApi(fetch, [tab, page])

  const items      = data?.items      ?? []
  const totalPages = data?.totalPages ?? 1

  return (
    <div>
      <Reveal>
        <div className="pv-hero" style={{ padding: 'var(--space-7) 0 var(--space-5)' }}>
          <div className="pv-hero__eyebrow">✨ Community</div>
          <h1 className="pv-hero__title" style={{ fontSize: 'clamp(1.8rem,4vw,3rem)' }}>
            Discover <em>designs</em>
          </h1>
          <p className="pv-hero__sub">See what others are creating and remix their work.</p>
        </div>
      </Reveal>

      <div className="pv-tabs" style={{ marginBottom: 'var(--space-5)' }}>
        {TABS.map((t) => (
          <button key={t.key} className={`pv-tab${tab === t.key ? ' active' : ''}`}
            onClick={() => { setTab(t.key); setPage(0) }}>
            {t.label}
          </button>
        ))}
      </div>

      <DataState
        loading={loading} error={error} onRetry={reload}
        isEmpty={items.length === 0}
        empty={{ icon: Image, title: 'No designs yet', description: 'Be the first to publish a design!' }}
      >
        <Stagger>
          <div className="pv-design-grid">
            {items.map((item) => (
              <StaggerItem key={item.designId}>
                <DesignCard item={item} />
              </StaggerItem>
            ))}
          </div>
        </Stagger>

        {totalPages > 1 && (
          <div className="pv-pagination">
            <button className="pv-page-btn" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>‹</button>
            {Array.from({ length: totalPages }).map((_, i) => (
              <button key={i} className={`pv-page-btn${i === page ? ' active' : ''}`} onClick={() => setPage(i)}>{i + 1}</button>
            ))}
            <button className="pv-page-btn" disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>›</button>
          </div>
        )}
      </DataState>
    </div>
  )
}
