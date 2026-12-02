import { useState, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Heart, MessageCircle, Repeat2, ArrowLeft, Send, Image } from 'lucide-react'
import { designService }    from '../../services/designService.js'
import { communityService } from '../../services/communityService.js'
import { useApi }           from '../../hooks/useApi.js'
import { useAuth }          from '../../hooks/useAuth.js'
import { useToast }         from '../../hooks/useToast.js'
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js'
import { Button }           from '../../components/ui/Button.jsx'
import DataState            from '../../components/feedback/DataState.jsx'
import { formatDate }       from '../../utils/format.js'

export default function DesignDetailPage() {
  const { designId } = useParams()
  const { isAuthenticated, user } = useAuth()
  const toast = useToast()

  const fetchDesign   = useCallback(() => designService.get(designId), [designId])
  const fetchComments = useCallback(() => communityService.getComments(designId), [designId])

  const { data: design,   loading: dLoading, error: dError }   = useApi(fetchDesign,   [designId])
  const { data: commPage, loading: cLoading, reload: reloadC }  = useApi(fetchComments, [designId])

  useDocumentTitle(design?.name ?? 'Design')

  const [liked,      setLiked]    = useState(false)
  const [likeCount,  setLikeCount]= useState(0)
  const [comment,    setComment]  = useState('')
  const [posting,    setPosting]  = useState(false)
  const [liking,     setLiking]   = useState(false)

  async function toggleLike() {
    if (!isAuthenticated) { toast.info('Sign in to like designs'); return }
    setLiking(true)
    try {
      const res = await communityService.toggleLike(designId)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch (e) { toast.error(e.userMessage ?? 'Could not update like') }
    finally { setLiking(false) }
  }

  async function submitComment(e) {
    e.preventDefault()
    if (!comment.trim()) return
    if (!isAuthenticated) { toast.info('Sign in to comment'); return }
    setPosting(true)
    try {
      await communityService.addComment(designId, comment)
      setComment('')
      reloadC()
    } catch (e) { toast.error(e.userMessage ?? 'Could not post comment') }
    finally { setPosting(false) }
  }

  const comments = commPage?.items ?? []

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 'var(--space-5)' }}>
      <Link to="/community" className="pv-row" style={{ color: 'var(--text-muted)', marginBottom: 'var(--space-5)', display: 'inline-flex', textDecoration: 'none', fontSize: 'var(--fs-sm)', fontWeight: 600 }}>
        <ArrowLeft size={16} /> Back to community
      </Link>

      <DataState loading={dLoading} error={dError}>
        {design && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-7)', alignItems: 'flex-start' }}>
            {/* Preview */}
            <div>
              <div className="pv-product-detail__main-img" style={{ borderRadius: 'var(--radius-xl)', overflow: 'hidden', aspectRatio: '1', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {design.frontPreviewUrl
                  ? <img src={design.frontPreviewUrl} alt={`${design.name} – front`} style={{ width: '100%', objectFit: 'contain', padding: 'var(--space-4)' }} />
                  : <Image size={64} color="var(--text-subtle)" />
                }
              </div>
              {design.backPreviewUrl && (
                <div style={{ marginTop: 'var(--space-3)', borderRadius: 'var(--radius-lg)', overflow: 'hidden', border: '1px solid var(--border)', aspectRatio: '1', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <img src={design.backPreviewUrl} alt={`${design.name} – back`} style={{ width: '100%', objectFit: 'contain', padding: 'var(--space-3)' }} />
                </div>
              )}
            </div>

            {/* Info */}
            <div>
              <h1 style={{ fontSize: 'var(--fs-3xl)', marginBottom: 'var(--space-2)' }}>{design.name}</h1>
              <p className="pv-muted" style={{ marginBottom: 'var(--space-3)' }}>
                by <strong>{design.ownerName}</strong> · {formatDate(design.createdAt)}
              </p>
              {design.productName && <p className="pv-muted">Product: {design.productName}</p>}
              {design.description && <p style={{ marginTop: 'var(--space-3)', fontSize: 'var(--fs-sm)' }}>{design.description}</p>}

              {/* Actions */}
              <div className="pv-row" style={{ marginTop: 'var(--space-5)', flexWrap: 'wrap' }}>
                <button className={`pv-btn pv-btn--secondary${liked ? ' pv-btn--accent' : ''}`} onClick={toggleLike} disabled={liking}>
                  <Heart size={16} fill={liked ? 'currentColor' : 'none'} />
                  {likeCount > 0 ? likeCount : ''} Like{likeCount !== 1 ? 's' : ''}
                </button>
                {isAuthenticated && user?.id !== design.ownerId && (
                  <Link to={`/studio/create?remixId=${design.id}`} className="pv-btn pv-btn--secondary">
                    <Repeat2 size={16} /> Remix
                  </Link>
                )}
                {design.productId && (
                  <Link to={`/marketplace/${design.productId}`} className="pv-btn pv-btn--primary">
                    Buy this product
                  </Link>
                )}
              </div>

              <hr className="pv-divider" />

              {/* Comments */}
              <h2 style={{ fontSize: 'var(--fs-lg)', marginBottom: 'var(--space-4)' }}>
                <MessageCircle size={18} style={{ display: 'inline', marginRight: 8, verticalAlign: 'middle' }} aria-hidden="true" />
                Comments
              </h2>

              {isAuthenticated && (
                <form onSubmit={submitComment} style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-4)' }}>
                  <input className="pv-input" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="Add a comment…" aria-label="Comment" />
                  <Button type="submit" loading={posting} leftIcon={<Send size={14} />}>Post</Button>
                </form>
              )}

              <DataState loading={cLoading} isEmpty={comments.length === 0}
                empty={{ title: 'No comments yet', description: 'Be the first to comment!' }}>
                <div>
                  {comments.map((c) => (
                    <div key={c.id} className="pv-review">
                      <div className="pv-review__header">
                        <span className="pv-review__name">{c.authorName}</span>
                        <span className="pv-review__date">{formatDate(c.createdAt, true)}</span>
                      </div>
                      <p style={{ fontSize: 'var(--fs-sm)' }}>{c.content}</p>
                    </div>
                  ))}
                </div>
              </DataState>
            </div>
          </div>
        )}
      </DataState>
    </div>
  )
}
