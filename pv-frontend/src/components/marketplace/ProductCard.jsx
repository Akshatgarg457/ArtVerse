import { Link } from 'react-router-dom';
import ProductImage from './ProductImage';
import { formatCount, formatPrice } from '../../utils/format';
import './ProductCard.css';

function ProductCard({ product, voteCount = null }) {
  const hasVoteCount = typeof voteCount === 'number';

  return (
    <article className="cm-product-card">
      <Link to={`/marketplace/${product.id}`} className="cm-product-card__link">
        <div className="cm-product-card__media">
          <ProductImage src={product.imageUrl} alt={product.name} />
        </div>
        <div className="cm-product-card__body">
          {(product.categoryName || hasVoteCount) && (
            <div className="cm-product-card__meta">
              {product.categoryName && (
                <span className="cm-product-card__category">{product.categoryName}</span>
              )}
              {hasVoteCount && (
                <span className="cm-product-card__votes">
                  <svg
                    viewBox="0 0 24 24"
                    width="14"
                    height="14"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    aria-hidden="true"
                  >
                    <path d="M12 19V5M6 11l6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {formatCount(voteCount)} {voteCount === 1 ? 'vote' : 'votes'}
                </span>
              )}
            </div>
          )}
          <h3 className="cm-product-card__name">{product.name}</h3>
          {product.description && (
            <p className="cm-product-card__description">{product.description}</p>
          )}
          <div className="cm-product-card__footer">
            <span className="cm-product-card__price">
              <span className="cm-product-card__price-label">Base price</span>
              <strong>{formatPrice(product.basePrice)}</strong>
            </span>
            <span className="cm-product-card__more">
              View details <span aria-hidden="true">&rarr;</span>
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default ProductCard;
