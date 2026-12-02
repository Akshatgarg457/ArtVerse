import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Button from '../common/Button';
import { useAuth } from '../../context/AuthContext';
import {
  addProductVote,
  fetchProductVoteCount,
  removeProductVote,
} from '../../services/voting';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatCount } from '../../utils/format';
import './ProductVotePanel.css';

function ProductVotePanel({ productId, productName }) {
  const { isAuthenticated, isInitializing } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [count, setCount] = useState(null);
  const [countRequestKey, setCountRequestKey] = useState(null);
  const [countError, setCountError] = useState('');
  const [countReloadKey, setCountReloadKey] = useState(0);

  const [hasVoted, setHasVoted] = useState(false);
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const pendingRef = useRef(false);

  const countKey = String(countReloadKey);
  const isCountLoading = countRequestKey !== countKey;

  useEffect(() => {
    const controller = new AbortController();

    fetchProductVoteCount(productId, { signal: controller.signal })
      .then((value) => {
        if (controller.signal.aborted) return;
        setCount(value);
        setCountError('');
        setCountRequestKey(countKey);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setCount(null);
        setCountError(getApiErrorMessage(error));
        setCountRequestKey(countKey);
      });

    return () => controller.abort();
  }, [productId, countKey]);

  const reloadCount = () => setCountReloadKey((key) => key + 1);

  const goToLogin = () => {
    const from = `${location.pathname}${location.search}`;
    navigate('/login', { state: { from } });
  };

  const handleVote = async () => {
    if (pendingRef.current) return;

    pendingRef.current = true;
    setPending(true);
    setFeedback(null);

    try {
      if (hasVoted) {
        await removeProductVote(productId);
        setHasVoted(false);
        setCount((current) =>
          typeof current === 'number' ? Math.max(0, current - 1) : current,
        );
        setFeedback({ tone: 'success', message: 'Your vote was removed.' });
        if (count === null) reloadCount();
      } else {
        await addProductVote(productId);
        setHasVoted(true);
        setCount((current) => (typeof current === 'number' ? current + 1 : current));
        setFeedback({ tone: 'success', message: 'Your vote was added.' });
        if (count === null) reloadCount();
      }
    } catch (error) {
      const status = error.response?.status;

      if (status === 409 && !hasVoted) {
        setHasVoted(true);
        setFeedback({
          tone: 'warning',
          message:
            'You have already voted for this product. Use Remove vote if you want to withdraw it.',
        });
        if (count === null) reloadCount();
      } else if (status === 404 && hasVoted) {
        setHasVoted(false);
        setFeedback({
          tone: 'warning',
          message: 'No vote was found to remove. The vote count has been refreshed.',
        });
        reloadCount();
      } else if (status === 401) {
        setFeedback({
          tone: 'error',
          message: 'Your session has expired. Sign in again to vote.',
        });
      } else {
        setFeedback({ tone: 'error', message: getApiErrorMessage(error) });
      }
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  };

  let buttonLabel = 'Vote for this product';
  if (isInitializing) {
    buttonLabel = 'Checking session…';
  } else if (!isAuthenticated) {
    buttonLabel = 'Sign in to vote';
  } else if (pending) {
    buttonLabel = hasVoted ? 'Removing vote…' : 'Saving vote…';
  } else if (hasVoted) {
    buttonLabel = 'Remove vote';
  }

  return (
    <section className="cm-vote" aria-labelledby="product-votes-title">
      <div className="cm-vote__head">
        <div>
          <h2 className="cm-vote__title" id="product-votes-title">
            Community votes
          </h2>
          <p className="cm-vote__subtitle">
            One vote per account. You can remove your vote at any time.
          </p>
        </div>

        <div className="cm-vote__count" aria-live="polite" aria-atomic="true">
          {isCountLoading ? (
            <>
              <span className="cm-skeleton cm-vote__count-skeleton" aria-hidden="true" />
              <span className="cm-sr-only">Loading vote count…</span>
            </>
          ) : typeof count === 'number' ? (
            <>
              <strong>{formatCount(count)}</strong>
              <span>{count === 1 ? 'vote' : 'votes'}</span>
            </>
          ) : (
            <>
              <strong aria-hidden="true">—</strong>
              <span>votes</span>
              <span className="cm-sr-only">Vote count unavailable</span>
            </>
          )}
        </div>
      </div>

      {countError && !isCountLoading && (
        <p className="cm-vote__count-error" role="status">
          {countError}{' '}
          <button type="button" className="cm-vote__text-button" onClick={reloadCount}>
            Retry count
          </button>
        </p>
      )}

      {!isCountLoading && count === 0 && !hasVoted && (
        <p className="cm-vote__empty">
          No votes yet. Be the first to vote for {productName || 'this product'}.
        </p>
      )}

      {isInitializing ? (
        <Button variant="primary" disabled>
          Checking session…
        </Button>
      ) : isAuthenticated ? (
        <Button
          variant={hasVoted ? 'outline' : 'primary'}
          onClick={handleVote}
          disabled={pending}
        >
          {pending && <span className="cm-vote__spinner" aria-hidden="true" />}
          {buttonLabel}
        </Button>
      ) : (
        <>
          <Button variant="primary" onClick={goToLogin}>
            Sign in to vote
          </Button>
          <p className="cm-vote__signin-note">
            Voting is available to signed-in accounts.
          </p>
        </>
      )}

      {pending ? (
        <p className="cm-vote__feedback is-neutral" role="status">
          {hasVoted ? 'Removing your vote…' : 'Saving your vote…'}
        </p>
      ) : feedback ? (
        <p
          className={`cm-vote__feedback is-${feedback.tone}`}
          role={feedback.tone === 'error' ? 'alert' : 'status'}
        >
          {feedback.message}
        </p>
      ) : null}
    </section>
  );
}

export default ProductVotePanel;
