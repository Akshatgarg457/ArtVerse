import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import SessionLoading from '../../components/auth/SessionLoading';
import Button from '../../components/common/Button';
import CommentDialog from '../../components/community/CommentDialog';
import DesignCard from '../../components/community/DesignCard';
import RemixDialog from '../../components/community/RemixDialog';
import SearchField from '../../components/search/SearchField';
import { useAuth } from '../../context/AuthContext';
import { fetchPublicDesigns } from '../../services/community';
import { getApiErrorMessage } from '../../utils/apiError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import './CommunityPage.css';

const SKELETON_CARDS = [0, 1, 2];

function CommunitySkeleton() {
  return (
    <div className="cm-community__grid" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading community designs…</span>
      {SKELETON_CARDS.map((item) => (
        <div className="cm-community__skeleton-card" key={item} aria-hidden="true">
          <span className="cm-skeleton cm-community__skeleton-media" />
          <div className="cm-community__skeleton-body">
            <span className="cm-skeleton cm-community__skeleton-line cm-community__skeleton-line--title" />
            <span className="cm-skeleton cm-community__skeleton-line cm-community__skeleton-line--short" />
            <span className="cm-skeleton cm-community__skeleton-line" />
            <span className="cm-skeleton cm-community__skeleton-line cm-community__skeleton-line--short" />
          </div>
        </div>
      ))}
    </div>
  );
}

function CommunityState({ title, message, tone = 'default', children, notice }) {
  const isError = tone === 'error';

  return (
    <div className="cm-community__state" role={isError ? 'alert' : undefined}>
      <span
        className={`cm-community__state-icon ${isError ? 'is-error' : ''}`.trim()}
        aria-hidden="true"
      >
        {isError ? (
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
            <path d="M12 9.5v4.5" strokeLinecap="round" />
            <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
            <circle cx="9" cy="8.5" r="3" />
            <path d="M3.5 19a5.5 5.5 0 0 1 11 0" strokeLinecap="round" />
            <circle cx="17" cy="9.5" r="2.3" />
            <path d="M15.2 14.4A4.6 4.6 0 0 1 20.5 19" strokeLinecap="round" />
          </svg>
        )}
      </span>
      <h2>{title}</h2>
      <p>{message}</p>
      {notice && (
        <p className="cm-community__notice" role="alert">
          {notice}
        </p>
      )}
      {children}
    </div>
  );
}

function timestamp(value) {
  const time = new Date(value || 0).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function CommunityPage() {
  const { user, isAuthenticated, isInitializing, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [reloadKey, setReloadKey] = useState(0);
  const [feed, setFeed] = useState({ key: null, designs: [], error: '' });
  const [commentTarget, setCommentTarget] = useState(null);
  const [remixTarget, setRemixTarget] = useState(null);
  const [sessionNotice, setSessionNotice] = useState('');
  const [searchInput, setSearchInput] = useState('');

  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const activeSearch = debouncedSearch.trim();
  const isSearchPending = searchInput.trim() !== activeSearch;

  const requestKey = reloadKey;
  const currentPath = `${location.pathname}${location.search}`;

  const handleUnauthorized = useCallback(() => {
    setCommentTarget(null);
    setRemixTarget(null);
    setSessionNotice(
      'Your session expired. Sign in again to continue where you left off.',
    );
    logout();
  }, [logout]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;

    const controller = new AbortController();

    fetchPublicDesigns({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setFeed({
          key: requestKey,
          designs: Array.isArray(data) ? data : [],
          error: '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          handleUnauthorized();
          return;
        }
        setFeed({
          key: requestKey,
          designs: [],
          error: getApiErrorMessage(error),
        });
      });

    return () => controller.abort();
  }, [isAuthenticated, requestKey, handleUnauthorized]);

  const goToLogin = () => navigate('/login', { state: { from: currentPath } });
  const goToRegister = () => navigate('/register', { state: { from: currentPath } });

  if (isInitializing) {
    return (
      <section className="cm-community">
        <div className="cm-container">
          <SessionLoading label="Checking your session…" />
        </div>
      </section>
    );
  }

  const isLoading = isAuthenticated && feed.key !== requestKey;
  const matchesQuery = (design) => {
    if (!activeSearch) return true;
    const haystack = `${design.name ?? ''} ${design.productName ?? ''}`.toLowerCase();
    return haystack.includes(activeSearch.toLowerCase());
  };
  const matches = feed.designs.filter(matchesQuery);
  const designs = matches.slice().sort((a, b) => {
    const timeDifference = timestamp(b.createdAt) - timestamp(a.createdAt);
    if (timeDifference !== 0) return timeDifference;
    return (b.id ?? 0) - (a.id ?? 0);
  });
  const suggestions = activeSearch
    ? matches.slice(0, 4).map((design) => ({
        id: design.id,
        label: design.name || 'Untitled design',
        hint: design.productName || undefined,
      }))
    : [];

  return (
    <section className="cm-community">
      <div className="cm-container">
        <header className="cm-community__header">
          <div>
            <span className="cm-eyebrow">ProductVerse community</span>
            <h1 className="cm-community__title">Community</h1>
            <p className="cm-community__subtitle">
              Discover designs published by ProductVerse creators. Like your favorites, join the
              conversation, or remix a design into your own private copy.
            </p>
          </div>
          {isAuthenticated ? (
            <Button to="/design-studio" variant="primary">
              Create a design
            </Button>
          ) : (
            <Button variant="primary" onClick={goToLogin}>
              Sign in
            </Button>
          )}
        </header>

        {isAuthenticated && (
          <div className="cm-community__search">
            <SearchField
              label="Search community designs"
              placeholder="Search designs by name or product…"
              value={searchInput}
              onChange={setSearchInput}
              suggestions={suggestions}
              onSuggestionSelect={(item) => setSearchInput(item.label)}
              emptyMessage={activeSearch ? `No designs match "${activeSearch}"` : ''}
              busy={isSearchPending}
            />
          </div>
        )}

        {!isAuthenticated ? (
          <CommunityState
            title="Sign in to explore community designs"
            message="The community feed, likes, comments and remixes are available to signed-in accounts. You'll return to this page after signing in."
            notice={sessionNotice}
          >
            <div className="cm-community__state-actions">
              <Button variant="primary" onClick={goToLogin}>
                Sign in
              </Button>
              <Button variant="outline" onClick={goToRegister}>
                Create an account
              </Button>
            </div>
          </CommunityState>
        ) : isLoading ? (
          <CommunitySkeleton />
        ) : feed.error ? (
          <CommunityState
            tone="error"
            title="We couldn't load community designs"
            message={feed.error}
          >
            <div className="cm-community__state-actions">
              <Button variant="primary" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
              <Button to="/marketplace" variant="outline">
                Browse products
              </Button>
            </div>
          </CommunityState>
        ) : feed.designs.length === 0 ? (
          <CommunityState
            title="No community designs yet"
            message="No designers have published a design yet. Publish your own to start the community feed."
          >
            <div className="cm-community__state-actions">
              <Button to="/design-studio" variant="primary">
                Open the Design Studio
              </Button>
              <Button to="/marketplace" variant="outline">
                Browse products
              </Button>
            </div>
          </CommunityState>
        ) : designs.length === 0 ? (
          <CommunityState
            title="No designs match your search"
            message={`Nothing matches "${activeSearch}". Try a different term or clear the search to see every published design.`}
          >
            <div className="cm-community__state-actions">
              <Button variant="outline" onClick={() => setSearchInput('')}>
                Clear search
              </Button>
            </div>
          </CommunityState>
        ) : (
          <>
            <div className="cm-community__summary">
              <span aria-live="polite" aria-atomic="true">
                {activeSearch
                  ? `${designs.length} of ${feed.designs.length} ${
                      feed.designs.length === 1 ? 'design' : 'designs'
                    } match "${activeSearch}"`
                  : `${designs.length} published ${designs.length === 1 ? 'design' : 'designs'}`}
              </span>
              <button
                type="button"
                className="cm-community__refresh"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Refresh
              </button>
            </div>

            <ul className="cm-community__grid" aria-label="Published community designs">
              {designs.map((design) => (
                <li className="cm-community__grid-item" key={design.id}>
                  <DesignCard
                    design={design}
                    currentUserId={user?.id}
                    refreshToken={reloadKey}
                    onOpenComments={setCommentTarget}
                    onOpenRemix={setRemixTarget}
                    onUnauthorized={handleUnauthorized}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {isAuthenticated && commentTarget && (
        <CommentDialog
          design={commentTarget}
          currentUserId={user?.id}
          onClose={() => setCommentTarget(null)}
          onUnauthorized={handleUnauthorized}
        />
      )}

      {isAuthenticated && remixTarget && (
        <RemixDialog
          design={remixTarget}
          onClose={() => setRemixTarget(null)}
          onUnauthorized={handleUnauthorized}
        />
      )}
    </section>
  );
}

export default CommunityPage;
