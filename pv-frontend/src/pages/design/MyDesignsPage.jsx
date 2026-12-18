import { useEffect, useState } from 'react';
import Button from '../../components/common/Button';
import DesignProductMockup from '../../components/design/DesignProductMockup';
import DesignBuyDialog from '../../components/design/DesignBuyDialog';
import { useAuth } from '../../context/AuthContext';
import { fetchMyDesigns, publishDesign } from '../../services/designs';
import { declineDesignInterest, fetchMyDesignInterests, proposeDesignTerms } from '../../services/designInterests';
import { getApiErrorMessage } from '../../utils/apiError';
import { formatDesignDate } from '../../utils/designData';
import './MyDesignsPage.css';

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
  const [activeView, setActiveView] = useState('private');
  const [publishingId, setPublishingId] = useState(null);
  const [actionError, setActionError] = useState('');
  const [interests, setInterests] = useState([]);
  const [terms, setTerms] = useState({});
  const [interestPending, setInterestPending] = useState(null);
  const [cartDesign, setCartDesign] = useState(null);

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

  useEffect(() => {
    const controller = new AbortController();
    fetchMyDesignInterests({ signal: controller.signal })
      .then(items => { if (!controller.signal.aborted) setInterests(items); })
      .catch(() => {});
    return () => controller.abort();
  }, [requestKey]);

  // Match cached previews only to IDs returned for this owner. The legacy browser
  // cache is shared across accounts, so unmatched local entries stay hidden.
  let cachedDesigns = [];
  try { cachedDesigns = JSON.parse(localStorage.getItem('pv_saved_designs') || '[]'); } catch { /* ignore damaged cache */ }
  const cachedById = new Map(cachedDesigns.map(item => [String(item.id), item]));
  const combinedDesigns = state.designs.map(design => {
    const cached = cachedById.get(String(design.id));
    return { ...cached, ...design,
      categoryId: cached?.categoryId,
      typeId: cached?.typeId,
      color: cached?.color,
      frontPreviewUrl: design.frontPreviewUrl || cached?.frontPreviewUrl,
      backPreviewUrl: design.backPreviewUrl || cached?.backPreviewUrl,
      thumbnailUrl: design.thumbnailUrl || cached?.thumbnailUrl,
    };
  });
  const isLoading = state.key !== requestKey;
  const seenCopies = new Set();
  const designs = combinedDesigns
    .slice()
    .sort((a, b) => new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0))
    .filter(design => {
      const artwork = design.frontArtworkJson || design.backArtworkJson || design.editorStateJson;
      if (!artwork) return true;
      const fingerprint = JSON.stringify([
        design.name?.trim().toLowerCase(), design.productId, design.selectedSleeveType || design.typeName,
        design.frontArtworkJson, design.backArtworkJson,
      ]);
      if (seenCopies.has(fingerprint)) return false;
      seenCopies.add(fingerprint);
      return true;
    });
  const visibleDesigns = designs.filter(design =>
    activeView === 'shared' ? design.status === 'PUBLISHED' : design.status !== 'PUBLISHED',
  );

  const shareDesign = async design => {
    if (!design.status) {
      setActionError('Open this design in the editor and save it to your account before sharing.');
      return;
    }
    setPublishingId(design.id);
    setActionError('');
    try {
      const shared = await publishDesign(design.id);
      setState(current => ({ ...current, designs: current.designs.map(item =>
        String(item.id) === String(design.id) ? { ...item, ...shared } : item,
      ) }));
      setActiveView('shared');
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setPublishingId(null);
    }
  };

  const updateInterest = async (interest, action) => {
    setInterestPending(interest.id);
    setActionError('');
    try {
      const draft = terms[interest.id] || {};
      const updated = action === 'decline'
        ? await declineDesignInterest(interest.id)
        : await proposeDesignTerms(interest.id, draft.licenseType || 'NON_EXCLUSIVE', Number(draft.askingPrice));
      setInterests(items => items.map(item => item.id === updated.id ? updated : item));
    } catch (error) {
      setActionError(getApiErrorMessage(error));
    } finally {
      setInterestPending(null);
    }
  };

  return (
    <section className="cm-designs">
      <div className="cm-container">
        <header className="cm-designs__header">
          <div>
            <span className="cm-eyebrow">Your workspace</span>
            <h1 className="cm-designs__title">My Designs</h1>
            <p className="cm-designs__subtitle">
              Keep designs private, or share them with the community for feedback.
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
            <div className="cm-designs__views" role="tablist" aria-label="My design visibility">
              <button type="button" role="tab" aria-selected={activeView === 'private'}
                className={activeView === 'private' ? 'is-active' : ''} onClick={() => setActiveView('private')}>
                Private designs ({designs.filter(design => design.status !== 'PUBLISHED').length})
              </button>
              <button type="button" role="tab" aria-selected={activeView === 'shared'}
                className={activeView === 'shared' ? 'is-active' : ''} onClick={() => setActiveView('shared')}>
                Shared in community ({designs.filter(design => design.status === 'PUBLISHED').length})
              </button>
            </div>
            {actionError && <p className="cm-designs__action-error" role="alert">{actionError}</p>}
            <div className="cm-designs__summary">
              <span>
                {visibleDesigns.length} {visibleDesigns.length === 1 ? 'design' : 'designs'}
              </span>
              <button
                type="button"
                className="cm-designs__refresh"
                onClick={() => setReloadKey((key) => key + 1)}
              >
                Refresh
              </button>
            </div>

            {visibleDesigns.length === 0 ? <div className="cm-designs__state">
              <h2>{activeView === 'private' ? 'No private designs' : 'Nothing shared yet'}</h2>
              <p>{activeView === 'private' ? 'Create a design in the studio to keep it here.' : 'Share one of your private designs to invite feedback.'}</p>
            </div> : <ul className="cm-designs__grid">
              {visibleDesigns.map((design) => (
                <li className="cm-designs__card" key={design.id}>
                  <div className="cm-designs__thumb">
                    <DesignProductMockup design={design} />
                    <span
                      className={`cm-designs__visibility ${
                        design.status === 'PUBLISHED' ? 'is-public' : 'is-private'
                      }`}
                    >
                      {design.status === 'PUBLISHED' ? 'Community' : 'Private'}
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
                    <Button variant="outline" size="sm" onClick={() => setCartDesign(design)}>
                      Add to cart
                    </Button>
                    {design.status === 'PUBLISHED' ? (
                      <Button to="/community" variant="primary" size="sm">View feedback</Button>
                    ) : (
                      <Button variant="primary" size="sm" disabled={publishingId === design.id}
                        onClick={() => shareDesign(design)}>
                        {publishingId === design.id ? 'Sharing…' : 'Share to community'}
                      </Button>
                    )}
                  </div>
                  {design.status === 'PUBLISHED' && interests.filter(item => String(item.designId) === String(design.id)).map(interest => (
                    <div className="cm-designs__interest" key={interest.id}>
                      <strong>{interest.brandName} is interested</strong>
                      <p>{interest.message}</p>
                      {interest.status === 'DECLINED' ? <span>Declined</span> : interest.status === 'TERMS_PROPOSED' ? (
                        <span>Proposed: {interest.licenseType === 'EXCLUSIVE' ? 'exclusive' : 'nonexclusive'} · ₹{interest.askingPrice}. The brand has been notified.</span>
                      ) : <div className="cm-designs__interest-actions">
                        <label>License
                          <select value={terms[interest.id]?.licenseType || 'NON_EXCLUSIVE'}
                            onChange={event => setTerms(current => ({ ...current, [interest.id]: { ...current[interest.id], licenseType: event.target.value } }))}>
                            <option value="NON_EXCLUSIVE">Nonexclusive</option>
                            <option value="EXCLUSIVE">Exclusive</option>
                          </select>
                        </label>
                        <label>Price in ₹
                          <input type="number" min="1" step="0.01" value={terms[interest.id]?.askingPrice || ''}
                            onChange={event => setTerms(current => ({ ...current, [interest.id]: { ...current[interest.id], askingPrice: event.target.value } }))} />
                        </label>
                        <p>License applies worldwide without an end date. Your choice above controls exclusivity.</p>
                        <Button size="sm" variant="primary" disabled={interestPending === interest.id || !(Number(terms[interest.id]?.askingPrice) >= 1)}
                          onClick={() => updateInterest(interest, 'terms')}>Propose terms</Button>
                        <Button size="sm" variant="ghost" disabled={interestPending === interest.id}
                          onClick={() => updateInterest(interest, 'decline')}>Decline</Button>
                      </div>}
                    </div>
                  ))}
                </li>
              ))}
            </ul>}
          </>
        )}
      </div>
      {cartDesign && <DesignBuyDialog design={cartDesign} onClose={() => setCartDesign(null)} onUnauthorized={logout} />}

    </section>
  );
}

export default MyDesignsPage;
