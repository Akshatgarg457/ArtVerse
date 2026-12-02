import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import { fetchBrandAnalytics, fetchBrandReviews, replyToBrandReview } from '../../services/brand';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount, formatDateTime, formatPrice } from '../../utils/format';
import {
  EmptyState,
  ErrorBlock,
  MetricCard,
  MetricSkeleton,
  PanelSkeleton,
} from './brandUi';

function Stars({ rating }) {
  return (
    <span className="cm-brand-stars" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((value) => (
        <span key={value} className={value <= rating ? 'is-filled' : ''}>★</span>
      ))}
    </span>
  );
}

export function BrandReviewsTab({ toast }) {
  const [reloadKey, setReloadKey] = useState(0);
  const [rating, setRating] = useState('');
  const [state, setState] = useState({ key: null, reviews: [], error: '' });
  const [replyDrafts, setReplyDrafts] = useState({});
  const [savingId, setSavingId] = useState(null);

  const requestKey = `${reloadKey}:${rating}`;

  useEffect(() => {
    const controller = new AbortController();
    fetchBrandReviews({ rating: rating ? Number(rating) : undefined, size: 100, signal: controller.signal })
      .then((page) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, reviews: page.content, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, reviews: [], error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey, rating]);

  const submitReply = async (review) => {
    const reply = (replyDrafts[review.id] ?? '').trim();
    if (!reply) return;
    setSavingId(review.id);
    try {
      await replyToBrandReview(review.id, reply);
      toast('success', 'Reply posted');
      setReplyDrafts((current) => ({ ...current, [review.id]: '' }));
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast('error', getApiErrorMessage(error));
    } finally {
      setSavingId(null);
    }
  };

  if (state.key !== requestKey) return <PanelSkeleton rows={4} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  return (
    <div className="cm-brand-panel">
      <div className="cm-brand-panel__header">
        <h2 className="cm-brand-panel__title">Reviews ({state.reviews.length})</h2>
        <select value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Filter reviews by rating">
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} stars</option>)}
        </select>
      </div>
      <p className="cm-brand-panel__hint">
        Reviews are moderated by the platform. You can reply publicly, but you cannot delete customer reviews.
      </p>

      {state.reviews.length === 0 ? (
        <EmptyState title="No reviews yet" text="Reviews on your published products will appear here." />
      ) : (
        <div className="cm-brand-reviews">
          {state.reviews.map((review) => (
            <article key={review.id} className="cm-brand-review">
              <header className="cm-brand-review__head">
                <div>
                  <div className="cm-brand-review__title">{review.title || 'Review'}</div>
                  <div className="cm-brand-review__meta">
                    <Stars rating={review.rating} /> · {review.customerName} · {formatDateTime(review.createdAt)}
                  </div>
                </div>
                <span className="cm-brand-review__product">{review.productName}</span>
              </header>
              <p className="cm-brand-review__body">{review.body}</p>

              {review.brandReply ? (
                <div className="cm-brand-review__reply">
                  <div className="cm-brand-review__reply-head">Your reply · {formatDateTime(review.brandRepliedAt)}</div>
                  <p>{review.brandReply}</p>
                </div>
              ) : (
                <div className="cm-brand-review__reply-form">
                  <textarea
                    rows={2}
                    maxLength={2000}
                    placeholder="Write a public reply…"
                    value={replyDrafts[review.id] ?? ''}
                    onChange={(e) => setReplyDrafts((current) => ({ ...current, [review.id]: e.target.value }))}
                    aria-label={`Reply to review by ${review.customerName}`}
                  />
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={savingId === review.id || !(replyDrafts[review.id] ?? '').trim()}
                    onClick={() => submitReply(review)}
                  >
                    {savingId === review.id ? 'Posting…' : 'Post reply'}
                  </Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

const RANGE_OPTIONS = [
  { value: 'today', label: 'Today' },
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: 'month', label: 'This month' },
  { value: 'custom', label: 'Custom range' },
];

export function BrandAnalyticsTab() {
  const [range, setRange] = useState('30d');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: '' });

  const requestKey = `${range}:${fromDate}:${toDate}:${reloadKey}`;

  useEffect(() => {
    const controller = new AbortController();
    const params = {};
    if (range === 'custom') {
      if (!fromDate) return () => controller.abort();
      params.from = new Date(`${fromDate}T00:00:00Z`).toISOString();
      if (toDate) params.to = new Date(`${toDate}T23:59:59Z`).toISOString();
    }

    fetchBrandAnalytics(range, { ...params, signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, data, error: '' });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setState({ key: requestKey, data: null, error: getApiErrorMessage(error) });
      });
    return () => controller.abort();
  }, [requestKey, range, fromDate, toDate]);

  if (state.key !== requestKey) return <MetricSkeleton count={6} />;
  if (state.error) return <ErrorBlock message={state.error} onRetry={() => setReloadKey((k) => k + 1)} />;

  const data = state.data;
  const monthly = data.monthly ?? [];
  const maxRevenue = Math.max(1, ...monthly.map((point) => Number(point.revenue) || 0));

  return (
    <>
      <div className="cm-brand-panel">
        <div className="cm-brand-panel__header">
          <h2 className="cm-brand-panel__title">Sales Analytics</h2>
          <div className="cm-brand-panel__actions">
            <select value={range} onChange={(e) => setRange(e.target.value)} aria-label="Analytics range">
              {RANGE_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            {range === 'custom' && (
              <>
                <input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} aria-label="From date" />
                <input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} aria-label="To date" />
              </>
            )}
          </div>
        </div>
        <p className="cm-brand-panel__hint">
          Gross sales include paid orders only. Commission is {formatPrice(data.commissionPercent)}% of gross sales
          (configured by the platform) and is deducted to calculate your net payout.
        </p>
      </div>

      <div className="cm-brand-metrics">
        <MetricCard label="Gross Sales" value={`₹${formatPrice(data.grossSales)}`} />
        <MetricCard label="Commission" value={`₹${formatPrice(data.commissionAmount)}`} sub={`${formatPrice(data.commissionPercent)}% of gross`} />
        <MetricCard label="Net Payout" value={`₹${formatPrice(data.netPayout)}`} />
        <MetricCard label="Paid Orders" value={formatCount(data.orders)} />
        <MetricCard label="Average Order Value" value={`₹${formatPrice(data.averageOrderValue)}`} />
      </div>

      <div className="cm-brand-grid-2">
        <div className="cm-brand-panel">
          <div className="cm-brand-panel__header">
            <h2 className="cm-brand-panel__title">Monthly Revenue</h2>
          </div>
          {monthly.length === 0 ? (
            <EmptyState title="No paid revenue in this window" />
          ) : (
            <div className="cm-brand-bars">
              {monthly.map((point) => (
                <div key={point.month} className="cm-brand-bars__item">
                  <div className="cm-brand-bars__value">₹{formatPrice(point.revenue)}</div>
                  <div className="cm-brand-bars__track">
                    <div className="cm-brand-bars__fill" style={{ height: `${Math.max(4, (Number(point.revenue) / maxRevenue) * 100)}%` }} />
                  </div>
                  <div className="cm-brand-bars__label">{point.month}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="cm-brand-panel">
          <div className="cm-brand-panel__header">
            <h2 className="cm-brand-panel__title">Best Sellers</h2>
          </div>
          {(data.bestSellers ?? []).length === 0 ? (
            <EmptyState title="No sales in this window" />
          ) : (
            <ol className="cm-brand-ranking">
              {data.bestSellers.map((item, index) => (
                <li key={item.productName} className="cm-brand-ranking__item">
                  <span className="cm-brand-ranking__rank">{index + 1}</span>
                  <span className="cm-brand-ranking__name">{item.productName}</span>
                  <span className="cm-brand-ranking__meta">{formatCount(item.units)} sold · ₹{formatPrice(item.revenue)}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
    </>
  );
}
