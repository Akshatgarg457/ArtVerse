import { Link } from 'react-router-dom'
import { Heart, MessageCircle, Repeat2, Image } from 'lucide-react'

export default function DesignCard({ item }) {
  const href = item.designId ? `/community/${item.designId}` : '#'
  return (
    <Link to={href} className="pv-design-card" style={{ textDecoration: 'none' }}>
      <div className="pv-design-card__img">
        {item.frontPreviewUrl
          ? <img src={item.frontPreviewUrl} alt={item.name ?? item.designName} loading="lazy" />
          : <Image size={36} color="var(--text-subtle)" aria-hidden="true" />
        }
      </div>
      <div className="pv-design-card__body">
        <p className="pv-design-card__name">{item.name ?? item.designName}</p>
        <p className="pv-design-card__meta">by {item.ownerName ?? item.ownerDisplayName}</p>
        <div className="pv-design-card__stats">
          <span><Heart size={11} aria-hidden="true" style={{ display: 'inline', marginRight: 3 }} />{item.likeCount ?? 0}</span>
          <span><MessageCircle size={11} aria-hidden="true" style={{ display: 'inline', marginRight: 3 }} />{item.commentCount ?? 0}</span>
          <span><Repeat2 size={11} aria-hidden="true" style={{ display: 'inline', marginRight: 3 }} />{item.remixCount ?? 0}</span>
        </div>
      </div>
    </Link>
  )
}
