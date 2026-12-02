import { useEffect, useRef, useState } from 'react';
import { fetchDesignLikeCount, likeDesign, unlikeDesign } from '../../services/community';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount } from '../../utils/format';
import './DesignCard.css';

function DesignLikeControl({ designId, designName, refreshToken, onUnauthorized }) {
  const [count, setCount] = useState(null);
  const [countRequestKey, setCountRequestKey] = useState(null);
  const [countError, setCountError] = useState('');
  const [countReloadKey, setCountReloadKey] = useState(0);

  const [hasLiked, setHasLiked] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pendingRef = useRef(false);

  const countKey = `${refreshToken}:${countReloadKey}`;
  const isCountLoading = countRequestKey !== countKey;

  useEffect(() => {
    const controller = new AbortController();

    fetchDesignLikeCount(designId, { signal: controller.signal })
      .then((value) => {
        if (controller.signal.aborted) return;
        const numericCount = Number(value.likeCount);
        setCount(Number.isFinite(numericCount) ? numericCount : null);
        setHasLiked(Boolean(value.likedByCurrentUser));
        setCountError('');
        setCountRequestKey(countKey);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          onUnauthorized();
          return;
        }
        setCount(null);
        setCountError(getApiErrorMessage(error));
        setCountRequestKey(countKey);
      });

    return () => controller.abort();
  }, [designId, countKey, onUnauthorized]);

  const retryCount = () => setCountReloadKey((key) => key + 1);

  const handleLike = async () => {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPending(true);
    setFeedback(null);

    const removing = hasLiked;

    try {
      if (removing) {
        await unlikeDesign(designId);
        setHasLiked(false);
        setCount((current) =>
          typeof current === 'number' ? Math.max(0, current - 1) : current,
        );
        setFeedback({ tone: 'success', message: 'Like removed.' });
      } else {
        await likeDesign(designId);
        setHasLiked(true);
        setCount((current) => (typeof current === 'number' ? current + 1 : current));
        setFeedback({ tone: 'success', message: 'Design liked.' });
      }

      if (count === null) {
        retryCount();
      }
    } catch (error) {
      const status = error.response?.status;

      if (status === 401) {
        onUnauthorized();
        return;
      }

      if (status === 409 && !removing) {
        setHasLiked(true);
        setFeedback({
          tone: 'warning',
          message:
            'You have already liked this design. The like count has been refreshed.',
        });
        retryCount();
      } else if (status === 404 && removing) {
        setHasLiked(false);
        setFeedback({
          tone: 'warning',
          message: 'This like was already removed. The like count has been refreshed.',
        });
        retryCount();
      } else if (status === 404) {
        setFeedback({
          tone: 'error',
          message: 'This design is no longer available in the community.',
        });
      } else {
        setFeedback({ tone: 'error', message: getApiErrorMessage(error) });
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  let buttonLabel = hasLiked ? 'Unlike' : 'Like';
  if (pending) {
    buttonLabel = hasLiked ? 'Removing…' : 'Saving…';
  }

  return (
    <div className="cm-like">
      <div className="cm-like__row">
        <button
          type="button"
          className={`cm-like__button ${hasLiked ? 'is-liked' : ''}`.trim()}
          onClick={handleLike}
          disabled={pending}
          aria-pressed={hasLiked}
          aria-label={`${hasLiked ? 'Unlike' : 'Like'} ${designName}`}
        >
          {pending ? (
            <span className="cm-like__spinner" aria-hidden="true" />
          ) : (
            <svg
              viewBox="0 0 24 24"
              width="16"
              height="16"
              fill={hasLiked ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.9"
              aria-hidden="true"
            >
              <path
                d="M20.4 5.6a5.2 5.2 0 0 0-7.4 0L12 6.6l-1-1a5.2 5.2 0 0 0-7.4 7.4l1 1L12 21l7.4-7 1-1a5.2 5.2 0 0 0 0-7.4Z"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
          {buttonLabel}
        </button>

        <span className="cm-like__count" aria-live="polite" aria-atomic="true">
          {isCountLoading ? (
            <>
              <span className="cm-skeleton cm-like__count-skeleton" aria-hidden="true" />
              <span className="cm-sr-only">Loading like count…</span>
            </>
          ) : typeof count === 'number' ? (
            `${formatCount(count)} ${count === 1 ? 'like' : 'likes'}`
          ) : (
            'Likes unavailable'
          )}
        </span>
      </div>

      {countError && !isCountLoading && (
        <p className="cm-like__message is-error" role="status">
          {countError}{' '}
          <button type="button" className="cm-like__text-button" onClick={retryCount}>
            Retry count
          </button>
        </p>
      )}

      {feedback && (
        <p
          className={`cm-like__message is-${feedback.tone}`}
          role={feedback.tone === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      )}
    </div>
  );
}

export default DesignLikeControl;
