import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../../components/common/Button';
import ProductCard from '../../components/marketplace/ProductCard';
import SearchField from '../../components/search/SearchField';
import { fetchActiveCategories, fetchMarketplaceProducts } from '../../services/catalog';
import { getApiErrorMessage } from '../../utils/apiError';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import './MarketplacePage.css';

const SORT_OPTIONS = [
  { value: '', label: 'Default order' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
];

const SKELETON_CARDS = Array.from({ length: 8 }, (_, index) => index);

function ProductGridSkeleton() {
  return (
    <div className="cm-market__grid" aria-hidden="true">
      {SKELETON_CARDS.map((card) => (
        <div key={card} className="cm-market__skeleton-card">
          <span className="cm-skeleton cm-market__skeleton-media" />
          <div className="cm-market__skeleton-body">
            <span className="cm-skeleton cm-market__skeleton-line cm-market__skeleton-line--chip" />
            <span className="cm-skeleton cm-market__skeleton-line" />
            <span className="cm-skeleton cm-market__skeleton-line cm-market__skeleton-line--short" />
            <span className="cm-skeleton cm-market__skeleton-line cm-market__skeleton-line--price" />
          </div>
        </div>
      ))}
    </div>
  );
}

function EmptyState({ filtered, onClearFilters }) {
  return (
    <div className="cm-market__state">
      <span className="cm-market__state-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
          <circle cx="11" cy="11" r="6.5" />
          <path d="m16 16 4 4" strokeLinecap="round" />
        </svg>
      </span>
      <h2>{filtered ? 'No matching products' : 'No products yet'}</h2>
      <p>
        {filtered
          ? 'No active products match the current search and filters. Try a different term or reset the filters.'
          : 'There are no active products in the marketplace right now. Check back soon.'}
      </p>
      {filtered && (
        <Button variant="outline" onClick={onClearFilters}>
          Clear filters
        </Button>
      )}
    </div>
  );
}

function ErrorState({ message, onRetry }) {
  return (
    <div className="cm-market__state" role="alert">
      <span className="cm-market__state-icon cm-market__state-icon--error" aria-hidden="true">
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" strokeWidth="1.5">
          <path d="M12 4 2.8 20h18.4L12 4Z" strokeLinejoin="round" />
          <path d="M12 9.5v4.5" strokeLinecap="round" />
          <circle cx="12" cy="17" r="0.9" fill="currentColor" stroke="none" />
        </svg>
      </span>
      <h2>We couldn&apos;t load the marketplace</h2>
      <p>{message}</p>
      <Button variant="primary" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

function MarketplacePage() {
  const [searchParams] = useSearchParams();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput, 350);
  const activeSearch = debouncedSearch.trim();

  const [categoryId, setCategoryId] = useState(() => searchParams.get('categoryId') || '');
  const [sort, setSort] = useState('');
  const [reloadKey, setReloadKey] = useState(0);
  const [recentSearches, setRecentSearches] = useState([]);

  const [products, setProducts] = useState([]);
  const [productsRequestKey, setProductsRequestKey] = useState(null);
  const [productsError, setProductsError] = useState('');

  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState('');
  const [categoriesReloadKey, setCategoriesReloadKey] = useState(0);


  const requestKey = `${categoryId}|${activeSearch}|${sort}|${reloadKey}`;
  const isLoading = productsRequestKey !== requestKey;
  const isSearchPending = searchInput.trim() !== activeSearch;
  const isUpdating = isLoading || isSearchPending;
  const hasActiveFilters = searchInput.trim() !== '' || categoryId !== '' || sort !== '';
  const selectedCategory = categories.find((category) => String(category.id) === categoryId);

  useEffect(() => {
    const controller = new AbortController();

    fetchActiveCategories({ signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return;
        setCategories(items);
        setCategoriesError('');
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setCategories([]);
        setCategoriesError(getApiErrorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, [categoriesReloadKey]);

  useEffect(() => {
    const controller = new AbortController();
    const key = `${categoryId}|${activeSearch}|${sort}|${reloadKey}`;

    fetchMarketplaceProducts({
      categoryId: categoryId || undefined,
      search: activeSearch || undefined,
      sort: sort || undefined,
      signal: controller.signal,
    })
      .then((items) => {
        if (controller.signal.aborted) return;
        setProducts(items);
        setProductsError('');
        setProductsRequestKey(key);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setProducts([]);
        setProductsError(getApiErrorMessage(error));
        setProductsRequestKey(key);
      });

    return () => controller.abort();
  }, [categoryId, activeSearch, sort, reloadKey]);

  const clearFilters = () => {
    setSearchInput('');
    setCategoryId('');
    setSort('');
  };

  const commitRecent = (term) => {
    const text = term.trim();
    if (!text) return;
    setRecentSearches((current) => [
      text,
      ...current.filter((item) => item.toLowerCase() !== text.toLowerCase()),
    ].slice(0, 5));
  };

  const retryCategories = () => {
    setCategoriesLoading(true);
    setCategoriesError('');
    setCategoriesReloadKey((key) => key + 1);
  };

  const retryProducts = () => {
    setReloadKey((key) => key + 1);
  };

  let resultsMessage = `${products.length} ${products.length === 1 ? 'product' : 'products'}`;
  if (isUpdating) {
    resultsMessage = 'Updating results…';
  } else if (productsError) {
    resultsMessage = 'Products could not be loaded.';
  }

  return (
    <section className="cm-market">
      <div className="cm-market__hero">
        <div className="cm-container cm-market__hero-inner">
          <span className="cm-eyebrow">Marketplace</span>
          <h1 className="cm-market__title">Find something made for you</h1>
          <p className="cm-market__subtitle">
            Browse every active product in the ProductVerse catalogue, search by name, filter by
            category and compare prices.
          </p>
          <div className="cm-market__hero-search">
            <SearchField
              variant="hero"
              label="Search products"
              placeholder="Search products by name…"
              value={searchInput}
              onChange={setSearchInput}
              onSubmit={commitRecent}
              onRecentSelect={setSearchInput}
              recents={recentSearches}
              busy={isUpdating}
            />
          </div>
        </div>
      </div>

      <div className="cm-container cm-market__body">
        <div className="cm-market__toolbar">
          <div className="cm-market__field">
            <label htmlFor="marketplace-category">Category</label>
            <select
              id="marketplace-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.target.value)}
              disabled={categoriesLoading}
            >
              <option value="">All categories</option>
              {categories.map((category) => (
                <option key={category.id} value={String(category.id)}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          <div className="cm-market__field">
            <label htmlFor="marketplace-sort">Sort by</label>
            <select
              id="marketplace-sort"
              value={sort}
              onChange={(event) => setSort(event.target.value)}
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="cm-market__clear"
            onClick={clearFilters}
            disabled={!hasActiveFilters}
          >
            Clear filters
          </button>
        </div>

        {categoriesError && (
          <p className="cm-market__inline-error" role="status">
            <span>Category filters are unavailable. {categoriesError}</span>
            <button type="button" className="cm-market__text-button" onClick={retryCategories}>
              Retry
            </button>
          </p>
        )}

        {!categoriesLoading && !categoriesError && categories.length === 0 && (
          <p className="cm-market__hint">No categories are available yet.</p>
        )}

        <div className="cm-market__summary">
          <p className="cm-market__count" aria-live="polite" aria-atomic="true">
            {resultsMessage}
          </p>
          {selectedCategory && (
            <p className="cm-market__active-filter">
              Category: <strong>{selectedCategory.name}</strong>
            </p>
          )}
        </div>

        <div className="cm-market__results" aria-busy={isLoading}>
          {isLoading ? (
            <>
              <span className="cm-sr-only" role="status">
                Loading products…
              </span>
              <ProductGridSkeleton />
            </>
          ) : productsError ? (
            <ErrorState message={productsError} onRetry={retryProducts} />
          ) : products.length === 0 ? (
            <EmptyState filtered={hasActiveFilters} onClearFilters={clearFilters} />
          ) : (
            <div className="cm-market__grid">
              {products.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export default MarketplacePage;
