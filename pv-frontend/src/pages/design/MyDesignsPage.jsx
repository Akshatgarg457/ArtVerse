import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import DesignBuyDialog from '../../components/design/DesignBuyDialog';
import ProductImage from '../../components/marketplace/ProductImage';
import { useAuth } from '../../context/AuthContext';
import { fetchMyDesigns } from '../../services/designs';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatDesignDate } from '../../utils/designData';
import './MyDesignsPage.css';

function visibilityLabel(visibility) {
  if (visibility === 'COMMUNITY') return 'Community';
  if (visibility === 'PRIVATE') return 'Private';
  return visibility || 'Unknown';
}

function DesignsSkeleton() {
  return (
    <div className="cm-designs__grid" role="status" aria-live="polite">
      <span className="cm-sr-only">Loading your saved designs…</span>
      {[0, 1, 2].map((item) => (
        <div className="cm-designs__card cm-designs__card--skeleton" key={item} aria-hidden="true">
          <span className="cm-skeleton cm-designs__skeleton-thumb" />
          <span className="cm-skeleton cm-designs__skeleton-line cm-designs__skeleton-line--short" />
          <span className="cm-skeleton cm-designs__skeleton-line" />
          <span className="cm-skeleton cm-designs__skeleton-line cm-designs__skeleton-line--short" />
        </div>
      ))}
    </div>
  );
}

function MyDesignsPage() {
  const { logout } = useAuth();
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState({ key: null, designs: [], error: '' });
  const [buyTarget, setBuyTarget] = useState(null);

  const requestKey = reloadKey;

  useEffect(() => {
    const controller = new AbortController();

    fetchMyDesigns({ signal: controller.signal })
      .then((data) => {
        if (controller.signal.aborted) return;
        setState({
          key: requestKey,
          designs: Array.isArray(data) ? data : [],
          error: '',
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        if (error.response?.status === 401) {
          logout();
          return;
        }
        setState({
          key: requestKey,
          designs: [],
          error: getApiErrorMessage(error),
        });
      });

    return () => controller.abort();
  }, [requestKey, logout]);

  const localList = (() => {
    try {
      return JSON.parse(localStorage.getItem('pv_saved_designs') || '[]');
    } catch {
      return [];
    }
  })();

  const combinedDesigns = Array.isArray(state.designs) && state.designs.length > 0
    ? state.designs
    : localList;

  const isLoading = state.key !== requestKey && combinedDesigns.length === 0;
  const designs = combinedDesigns
    .slice()
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0));

  return (
    <section className="cm-designs">
      <div className="cm-container">
        <header className="cm-designs__header">
          <div>
            <span className="cm-eyebrow">Your workspace</span>
            <h1 className="cm-designs__title">My Designs</h1>
            <p className="cm-designs__subtitle">
              Open a saved design to keep editing, or start something new in the Design Studio.
            </p>
          </div>
          <Button to="/design-studio" variant="primary">
            Create a design
          </Button>
        </header>

        {isLoading ? (
          <DesignsSkeleton />
        ) : state.error && designs.length === 0 ? (
          <div className="cm-designs__state" role="alert">
            <h2>We couldn&apos;t load your designs</h2>
            <p>{state.error}</p>
            <div className="cm-designs__state-actions">
              <Button variant="primary" onClick={() => setReloadKey((key) => key + 1)}>
                Try again
              </Button>
              <Button to="/marketplace" variant="outline">
                Browse products
              </Button>
            </div>
          </div>
        ) : designs.length === 0 ? (
          <div className="cm-designs__state">
            <span className="cm-designs__state-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.4">
                <rect x="4" y="4" width="16" height="16" rx="2.5" />
                <path d="M8 9h8M8 13h5" strokeLinecap="round" />
                <path d="m15.5 16.5 1.6-1.6 2 2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <h2>No saved designs yet</h2>
            <p>
              Your saved designs will appear here with their product and visibility. Nothing has
              been created on this account yet.
            </p>
            <div className="cm-designs__state-actions">
              <Button to="/design-studio" variant="primary">
                Open the Design Studio
              </Button>
              <Button to="/marketplace" variant="outline">
                Browse products
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className="cm-designs__summary">
              <span>
                {designs.length} {designs.length === 1 ? 'saved design' : 'saved designs'}
              </span>
              <button
                type="button"
                className="cm-designs__refresh"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Refresh
              </button>
            </div>

            <ul className="cm-designs__grid">
              {designs.map((design) => (
                <li className="cm-designs__card" key={design.id}>
                  <div className="cm-designs__thumb">
                    <ProductImage
                      src={design.thumbnailUrl}
                      alt={`Thumbnail for ${design.name}`}
                    />
                    <span
                      className={`cm-designs__visibility ${
                        design.visibility === 'COMMUNITY' ? 'is-public' : 'is-private'
                      }`}
                    >
                      {visibilityLabel(design.visibility)}
                    </span>
                  </div>

                  <div className="cm-designs__body">
                    <h2 className="cm-designs__name">{design.name}</h2>
                    <p className="cm-designs__product">
                      {design.productName || `Product #${design.productId}`}
                    </p>
                    <p className="cm-designs__meta">
                      {design.updatedAt
                        ? `Updated ${formatDesignDate(design.updatedAt)}`
                        : `Design #${design.id}`}
                    </p>
                  </div>

                  <div className="cm-designs__actions">
                    <Button
                      to={`/design-studio?designId=${design.id}`}
                      variant="outline"
                      size="sm"
                    >
                      Open in editor
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setBuyTarget(design)}
                    >
                      Add to cart
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {buyTarget && (
        <DesignBuyDialog
          design={buyTarget}
          onClose={() => setBuyTarget(null)}
          onUnauthorized={logout}
        />
      )}
    </section>
  );
}

export default MyDesignsPage;
