import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import { useAuth } from '../../context/AuthContext';
import { fetchMyDesign } from '../../services/designs';
import { getApiErrorMessage } from '../../utils/apiError';
import { parseDesignData } from '../../utils/designData';
import EnhancedDesignWorkspace from './EnhancedDesignWorkspace';
import './DesignStudioPage.css';

function parseId(value) {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function StudioLoading() {
  return (
    <section className="cm-studio">
      <div className="cm-container">
        <div className="cm-studio__loading" role="status" aria-live="polite">
          <span className="cm-sr-only">Loading your design…</span>
          <span className="cm-skeleton cm-studio__loading-title" />
          <div className="cm-studio__loading-grid" aria-hidden="true">
            <span className="cm-skeleton cm-studio__loading-canvas" />
            <div className="cm-studio__loading-panel">
              <span className="cm-skeleton cm-studio__loading-line" />
              <span className="cm-skeleton cm-studio__loading-line" />
              <span className="cm-skeleton cm-studio__loading-line cm-studio__loading-line--short" />
              <span className="cm-skeleton cm-studio__loading-block" />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function StudioState({ title, message, onRetry, notFound = false }) {
  return (
    <section className="cm-studio">
      <div className="cm-container cm-studio__state-wrap">
        <div className="cm-studio__state" role={notFound ? undefined : 'alert'}>
          <span className="cm-studio__state-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.4">
              <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 17.5v-11Z" />
              <path d="M8 15.5 11 12l2.2 2.2L15 12l3 3.5" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="9" cy="9" r="1.2" />
            </svg>
          </span>
          <h1>{title}</h1>
          <p>{message}</p>
          <div className="cm-studio__state-actions">
            {onRetry && (
              <Button variant="primary" onClick={onRetry}>
                Try again
              </Button>
            )}
            <Button to="/designs" variant={onRetry ? 'outline' : 'primary'}>
              My Designs
            </Button>
            <Button to="/design-studio" variant="outline">
              Start a new design
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function DesignStudioPage() {
  const [searchParams] = useSearchParams();
  const { logout } = useAuth();
  const [initialDesignParam] = useState(() => searchParams.get('designId'));
  const [initialDesignId] = useState(() => parseId(initialDesignParam));
  const [initialProductId] = useState(() => parseId(searchParams.get('productId')));

  const [reloadKey, setReloadKey] = useState(0);
  const [boot, setBoot] = useState({
    key: null,
    status: 'idle',
    design: null,
    canvasJson: null,
    meta: null,
    error: '',
    notFound: false,
  });

  const designId = initialDesignId;
  const hasInvalidDesignId = initialDesignParam !== null && designId === null;
  const requestKey = `${designId ?? 'new'}:${reloadKey}`;
  const isLoading = designId !== null && boot.key !== requestKey;

  useEffect(() => {
    if (designId === null) return undefined;

    const controller = new AbortController();

    fetchMyDesign(designId, { signal: controller.signal })
      .then((design) => {
        if (controller.signal.aborted) return;

        const parsed = parseDesignData(design.designData);
        if (parsed.error) {
          setBoot({
            key: requestKey,
            status: 'invalid',
            design: null,
            canvasJson: null,
            meta: null,
            error: parsed.error,
            notFound: false,
          });
          return;
        }

        setBoot({
          key: requestKey,
          status: 'ready',
          design,
          canvasJson: parsed.canvasJson,
          meta: parsed.meta,
          error: '',
          notFound: false,
        });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;

        if (error.response?.status === 401) {
          logout();
          return;
        }

        setBoot({
          key: requestKey,
          status: 'error',
          design: null,
          canvasJson: null,
          meta: null,
          error: getApiErrorMessage(error),
          notFound: error.response?.status === 404,
        });
      });

    return () => controller.abort();
  }, [designId, requestKey, logout]);

  if (hasInvalidDesignId) {
    return (
      <StudioState
        title="This design link is not valid"
        message="The design id in this address could not be understood. Open one of your saved designs instead."
      />
    );
  }

  if (isLoading) {
    return <StudioLoading />;
  }

  if (boot.status === 'error') {
    return (
      <StudioState
        title={boot.notFound ? 'Design not found' : 'We could not load this design'}
        message={
          boot.notFound
            ? 'This design does not exist, or it belongs to another account.'
            : boot.error
        }
        notFound={boot.notFound}
        onRetry={boot.notFound ? undefined : () => setReloadKey((key) => key + 1)}
      />
    );
  }

  if (boot.status === 'invalid') {
    return (
      <StudioState
        title="This design could not be opened"
        message={`${boot.error} Start a new design or open a different one from My Designs.`}
      />
    );
  }

  return (
    <EnhancedDesignWorkspace
      initialDesign={boot.design}
      initialCanvasJson={boot.canvasJson}
      initialMeta={boot.meta}
      initialProductId={initialProductId}
    />
  );
}

export default DesignStudioPage;
