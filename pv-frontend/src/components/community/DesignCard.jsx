import Button from '../common/Button';
import DesignProductMockup from '../design/DesignProductMockup';
import DesignLikeControl from './DesignLikeControl';
import { formatDesignDate } from '../../utils/designData';
import './DesignCard.css';

function DesignCard({
  design,
  currentUserId,
  refreshToken,
  onOpenComments,
  onOpenRemix,
  onUnauthorized,
}) {
  const isOwn = design.userId != null && design.userId === currentUserId;
  const createdLabel = formatDesignDate(design.createdAt);
  const updatedLabel = formatDesignDate(design.updatedAt);
  const createdTime = new Date(design.createdAt || 0).getTime();
  const updatedTime = new Date(design.updatedAt || 0).getTime();
  const showUpdated =
    Boolean(updatedLabel) &&
    Number.isFinite(createdTime) &&
    Number.isFinite(updatedTime) &&
    updatedTime - createdTime > 1000;
  const creatorLabel = design.username || 'Unknown creator';
  const productLabel =
    design.productName || (design.productId != null ? `Product #${design.productId}` : '—');

  return (
    <article className="cm-community-card">
      <div className="cm-community-card__media">
        <DesignProductMockup design={design} loadMissingArtwork preferSavedPreview />
        <span className="cm-community-card__badge">Community</span>
      </div>

      <div className="cm-community-card__body">
        <div className="cm-community-card__heading">
          <h2 className="cm-community-card__name">{design.name}</h2>
          {isOwn && <span className="cm-community-card__own">Your design</span>}
        </div>

        <p className="cm-community-card__creator">by {creatorLabel}</p>

        <dl className="cm-community-card__meta">
          <div>
            <dt>Product</dt>
            <dd>{productLabel}</dd>
          </div>
          <div>
            <dt>Shared</dt>
            <dd>{createdLabel || '—'}</dd>
          </div>
          {showUpdated && (
            <div className="cm-community-card__meta-wide">
              <dt>Updated</dt>
              <dd>{updatedLabel}</dd>
            </div>
          )}
        </dl>

        <div className="cm-community-card__actions">
          <DesignLikeControl
            designId={design.id}
            designName={design.name}
            refreshToken={refreshToken}
            onUnauthorized={onUnauthorized}
          />

          <div className="cm-community-card__secondary-actions">
            <Button variant="outline" size="sm" onClick={() => onOpenComments(design)}>
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.9"
                aria-hidden="true"
              >
                <path
                  d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H8l-4 3v-4.6A7.5 7.5 0 0 1 4 11.5 7.5 7.5 0 0 1 11.5 4h1A7.5 7.5 0 0 1 20 11.5Z"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Comments
            </Button>

            {!isOwn && (
              <Button variant="primary" size="sm" onClick={() => onOpenRemix(design)}>
                Remix
              </Button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default DesignCard;
