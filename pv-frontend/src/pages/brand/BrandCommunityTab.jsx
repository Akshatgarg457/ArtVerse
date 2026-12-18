import { useCallback, useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import Dialog from '../../components/common/Dialog';
import DesignProductMockup from '../../components/design/DesignProductMockup';
import {
  fetchBrandCommunityDesign,
  fetchBrandCommunityDesigns,
  fetchBrandCommunitySummary,
} from '../../services/brand';
import { getApiErrorMessage } from '../../utils/apiError';
import { expressDesignInterest, fetchBrandDesignInterests } from '../../services/designInterests';
import { formatCount, formatDateTime, formatPrice } from '../../utils/format';
import { EmptyState, ErrorBlock, MetricCard, MetricSkeleton, PanelSkeleton } from './brandUi';
import './BrandCommunityTab.css';

const PAGE_SIZE = 24;

function CommunityDetailDialog({ designId, onClose }) {
  const [state, setState] = useState({ loading: true, detail: null, error: '' });

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandCommunityDesign(designId, { signal: controller.signal })
      .then((detail) => {
        if (!controller.signal.aborted) setState({ loading: false, detail, error: '' });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setState({ loading: false, detail: null, error: getApiErrorMessage(error) });
        }
      });
    return () => controller.abort();
  }, [designId]);

  return (
    <Dialog title="Community design" eyebrow="Customer creation" onClose={onClose} className="cm-brand-community__dialog">
      {state.loading ? (
        <PanelSkeleton rows={4} />
      ) : state.error ? (
        <ErrorBlock message={state.error} />
      ) : (
        (() => {
          const { design, likers, comments } = state.detail;
          return (
            <div className="cm-brand-community-detail">
              <div className="cm-brand-community-detail__media">
                <DesignProductMockup design={design} loadMissingArtwork preferSavedPreview />
              </div>

              <div className="cm-brand-community-detail__info">
                <h3>{design.name}</h3>
                {design.description && <p>{design.description}</p>}
                <dl className="cm-brand-community-detail__facts">
                  <div><dt>Product</dt><dd>{design.productName || '—'}</dd></div>
                  <div><dt>Created by</dt><dd>{design.username || 'Customer'}</dd></div>
                  <div><dt>Published</dt><dd>{formatDateTime(design.createdAt)}</dd></div>
                  <div><dt>Engagement</dt><dd>{formatCount(design.likeCount)} likes · {formatCount(design.commentCount)} comments · {formatCount(design.remixCount)} recreations</dd></div>
                </dl>
              </div>

              <section className="cm-brand-community-detail__section">
                <h4>Liked by {formatCount(likers.length)} {likers.length === 1 ? 'person' : 'people'}</h4>
                {likers.length === 0 ? (
                  <p className="cm-brand-community-detail__muted">No likes yet.</p>
                ) : (
                  <ul className="cm-brand-community-detail__people">
                    {likers.map((liker) => (
                      <li key={`${liker.userId}-${liker.likedAt}`}>
                        <span className="cm-brand-community-detail__dot" aria-hidden="true">
                          {(liker.displayName || '?').slice(0, 1).toUpperCase()}
                        </span>
                        <span className="cm-brand-community-detail__person">
                          <strong>{liker.displayName || 'Customer'}</strong>
                          <span>{formatDateTime(liker.likedAt)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="cm-brand-community-detail__section">
                <h4>Comments ({formatCount(comments.length)})</h4>
                {comments.length === 0 ? (
                  <p className="cm-brand-community-detail__muted">No comments yet.</p>
                ) : (
                  <ul className="cm-brand-community-detail__comments">
                    {comments.map((comment) => (
                      <li key={comment.id}>
                        <div className="cm-brand-community-detail__comment-head">
                          <strong>{comment.userDisplayName || 'Customer'}</strong>
                          <span>{formatDateTime(comment.createdAt)}</span>
                        </div>
                        <p>{comment.content}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          );
        })()
      )}
    </Dialog>
  );
}

export function BrandCommunityTab() {
  const [reloadKey, setReloadKey] = useState(0);
  const [page, setPage] = useState(0);
  const [summary, setSummary] = useState({ key: null, data: null, error: '' });
  const [feed, setFeed] = useState({ key: null, data: null, error: '' });
  const [detailId, setDetailId] = useState(null);
  const [interestTarget, setInterestTarget] = useState(null);
  const [interestMessage, setInterestMessage] = useState('');
  const [interestError, setInterestError] = useState('');
  const [sendingInterest, setSendingInterest] = useState(false);
  const [interestRequests, setInterestRequests] = useState([]);

  const retry = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      fetchBrandCommunitySummary({ signal: controller.signal }),
      fetchBrandCommunityDesigns({ page, size: PAGE_SIZE, signal: controller.signal }),
    ])
      .then(([summaryData, feedPage]) => {
        if (controller.signal.aborted) return;
        setSummary({ key: reloadKey, data: summaryData, error: '' });
        setFeed({ key: `${reloadKey}:${page}`, data: feedPage, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        const message = getApiErrorMessage(error);
        setSummary({ key: reloadKey, data: null, error: message });
        setFeed({ key: `${reloadKey}:${page}`, data: null, error: message });
      });
    return () => controller.abort();
  }, [reloadKey, page]);

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandDesignInterests({ signal: controller.signal })
      .then(items => { if (!controller.signal.aborted) setInterestRequests(items); })
      .catch(() => {});
    return () => controller.abort();
  }, [reloadKey]);

  const sendInterest = async event => {
    event.preventDefault();
    if (!interestMessage.trim() || !interestTarget) return;
    setSendingInterest(true);
    setInterestError('');
    try {
      const request = await expressDesignInterest(interestTarget.id, interestMessage.trim());
      setInterestRequests(items => [request, ...items.filter(item => item.id !== request.id)]);
      setInterestTarget(null);
      setInterestMessage('');
    } catch (error) {
      setInterestError(getApiErrorMessage(error));
    } finally {
      setSendingInterest(false);
    }
  };

  const isLoading = feed.key !== `${reloadKey}:${page}`;
  const designs = feed.data?.content ?? [];
  const totalPages = feed.data?.totalPages ?? 0;

  return (
    <>
      {summary.error && !summary.data ? (
        <ErrorBlock message={summary.error} onRetry={retry} />
      ) : !summary.data ? (
        <MetricSkeleton count={4} />
      ) : (
        <div className="cm-brand-metrics">
          <MetricCard label="Published Designs" value={formatCount(summary.data.publishedDesigns)} sub="on your products" />
          <MetricCard label="Total Likes" value={formatCount(summary.data.totalLikes)} />
          <MetricCard label="Comments" value={formatCount(summary.data.totalComments)} />
          <MetricCard label="Recreations" value={formatCount(summary.data.totalRemixes)} sub="customer copies" />
        </div>
      )}

      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Discover published designs</h2>
          <Button variant="ghost" size="sm" onClick={retry}>Refresh</Button>
        </div>

        {isLoading ? (
          <PanelSkeleton rows={4} />
        ) : feed.error ? (
          <ErrorBlock message={feed.error} onRetry={retry} />
        ) : designs.length === 0 ? (
          <EmptyState
            title="No community designs yet"
            text="Creators' shared designs appear here for feedback and licensing requests."
          />
        ) : (
          <div className="cm-brand-community-grid">
            {designs.map((design) => (
              <article className="cm-brand-community-card" key={design.id}>
                <button
                  type="button"
                  className="cm-brand-community-card__media"
                  onClick={() => setDetailId(design.id)}
                  aria-label={`Open details for ${design.name}`}
                >
                  <DesignProductMockup design={design} loadMissingArtwork preferSavedPreview />
                </button>
                <div className="cm-brand-community-card__body">
                  <h3>{design.name}</h3>
                  <p className="cm-brand-community-card__meta">
                    {design.productName || 'Custom design'} · by {design.username || 'Customer'}
                  </p>
                  <div className="cm-brand-community-card__stats">
                    <span>{formatCount(design.likeCount)} likes</span>
                    <span>{formatCount(design.commentCount)} comments</span>
                    <span>{formatCount(design.remixCount)} recreations</span>
                  </div>
                  <div className="cm-brand-community-card__actions">
                    <Button variant="outline" size="sm" onClick={() => setDetailId(design.id)}>
                      View likes
                    </Button>
                    {(() => {
                      const request = interestRequests.find(item => item.designId === design.id);
                      return request ? <span className="cm-brand-community-card__interest-status">
                        {request.status === 'TERMS_PROPOSED'
                          ? `Terms proposed: ${request.licenseType === 'EXCLUSIVE' ? 'exclusive' : 'nonexclusive'} · ₹${formatPrice(request.askingPrice)}`
                          : request.status === 'DECLINED' ? 'Request declined' : 'Interest sent'}
                      </span> : <Button variant="outline" size="sm" onClick={() => {
                        setInterestTarget(design);
                        setInterestError('');
                      }}>Express interest</Button>;
                    })()}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 && (
          <div className="cm-brand-community-pager">
            <Button variant="outline" size="sm" disabled={page === 0} onClick={() => setPage((p) => Math.max(p - 1, 0))}>
              Previous
            </Button>
            <span>Page {page + 1} of {totalPages}</span>
            <Button
              variant="outline"
              size="sm"
              disabled={page + 1 >= totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        )}
      </div>

      {detailId && <CommunityDetailDialog designId={detailId} onClose={() => setDetailId(null)} />}

      {interestTarget && <Dialog title={`Ask about ${interestTarget.name}`} eyebrow="Licensing request"
        onClose={() => setInterestTarget(null)}>
        <p>Tell the creator how your brand would use this design. Sending interest does not buy or license it.</p>
        <form className="cm-brand-community__interest-form" onSubmit={sendInterest}>
          <label htmlFor="brand-interest-message">Message to creator</label>
          <textarea id="brand-interest-message" maxLength={1000} required rows={4}
            value={interestMessage} onChange={event => setInterestMessage(event.target.value)}
            placeholder="We would like to discuss using this design on our products." />
          {interestError && <p role="alert">{interestError}</p>}
          <Button type="submit" variant="primary" disabled={sendingInterest || !interestMessage.trim()}>
            {sendingInterest ? 'Sending…' : 'Send interest'}
          </Button>
        </form>
      </Dialog>}

    </>
  );
}
