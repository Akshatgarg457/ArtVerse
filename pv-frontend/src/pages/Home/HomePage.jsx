import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '../../components/common/Button';
import ProductCard from '../../components/marketplace/ProductCard';
import SectionHeading from '../../components/common/SectionHeading';
import { fetchActiveCategories, fetchMarketplaceProducts } from '../../services/catalog';
import { fetchPublicDesigns } from '../../services/community';
import { ProductSilhouette } from '../../components/design/ProductSilhouettes';
import DesignProductMockup from '../../components/design/DesignProductMockup';
import './Home.css';

const CATEGORIES = [
  {
    accent: 'cm-home__category-icon--teal',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M8 4 4 6.5 5.5 10l2-.8V20h9V9.2l2 .8L20 6.5 16 4a4 4 0 0 1-8 0Z" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    accent: 'cm-home__category-icon--amber',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M9 4a3 3 0 0 1 6 0c2.5.8 4 2.6 4 5v11h-4v-6M9 4C6.5 4.8 5 6.6 5 9v11h4v-6M9 4c0 2 1.3 3.5 3 3.5S15 6 15 4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    accent: 'cm-home__category-icon--plum',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <circle cx="12" cy="12" r="5.5" />
        <path d="M12 9.5V12l1.8 1.8M9.5 6.8 9 3h6l-.5 3.8M9.5 17.2 9 21h6l-.5-3.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    accent: 'cm-home__category-icon--teal',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
        <path d="M7 8V6a5 5 0 0 1 10 0v2M5 8h14v12H5V8Zm3 4h8M9 8v3m6-3v3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

function categoryArtwork(name = '') {
  const label = name.toLowerCase();
  if (label.includes('hoodie')) return { categoryId: 'hoodie', typeId: 'pullover', color: '#d7c4a1' };
  if (label.includes('watch')) return { categoryId: 'watch', typeId: 'classic', color: '#a995da' };
  if (label.includes('bag')) return { categoryId: 'bag', typeId: 'school-bag', color: '#7ccac2' };
  if (label.includes('shirt') || label.includes('tee')) {
    return { categoryId: 't-shirt', typeId: 'oversized', color: '#b2ded9' };
  }
  return null;
}

const STEPS = [
  {
    number: '01',
    title: 'Customize',
    text: 'Pick a product in the Design Studio and make it yours with colors, graphics and text.',
  },
  {
    number: '02',
    title: 'Share',
    text: 'Publish your design to the community and gather feedback from other creators.',
  },
  {
    number: '03',
    title: 'Discover',
    text: 'Browse designs the community loves and find products made for people like you.',
  },
  {
    number: '04',
    title: 'Shop',
    text: 'Order community designs or your own creations directly from the marketplace.',
  },
];

function HomePage() {
  const [homeData, setHomeData] = useState({
    categories: [],
    products: [],
    designs: [],
    loading: true,
    errors: {},
  });

  useEffect(() => {
    const controller = new AbortController();
    Promise.allSettled([
      fetchActiveCategories({ signal: controller.signal }),
      fetchMarketplaceProducts({ signal: controller.signal }),
      fetchPublicDesigns({ signal: controller.signal }),
    ]).then(([categoriesResult, productsResult, designsResult]) => {
      if (controller.signal.aborted) return;

      const results = [categoriesResult, productsResult, designsResult];
      const errors = {};
      results.forEach((result, index) => {
        if (result.status === 'rejected') {
          const reason = result.reason;
          errors[['categories', 'products', 'designs'][index]] =
            reason?.response?.data?.message ||
            reason?.message ||
            'This section could not be loaded.';
        }
      });

      setHomeData({
        categories: categoriesResult.status === 'fulfilled' ? categoriesResult.value : [],
        products: productsResult.status === 'fulfilled' ? productsResult.value.slice(0, 4) : [],
        designs: designsResult.status === 'fulfilled' ? designsResult.value.slice(0, 4) : [],
        loading: false,
        errors,
      });
    });

    return () => controller.abort();
  }, []);

  return (
    <>
      <section className="cm-home__hero">
        <div className="cm-container cm-home__hero-grid">
          <div className="cm-home__hero-copy">
            <span className="cm-eyebrow">Community-driven marketplace</span>
            <h1 className="cm-home__hero-title">Design. Customize. Share. Shop.</h1>
            <p className="cm-home__hero-subtitle">
              Create unique products, share your designs with the community, and discover products
              made for you.
            </p>
            <div className="cm-home__hero-actions">
              <Button to="/marketplace" variant="primary" size="lg">
                Explore Marketplace
              </Button>
              <Button to="/design-studio" variant="outline" size="lg">
                Create a Design
              </Button>
            </div>
            <ul className="cm-home__hero-stats">
              <li>
                <strong>Design Studio</strong>
                <span>Interactive live customizer</span>
              </li>
              <li>
                <strong>Product catalog</strong>
                <span>Browse active products</span>
              </li>
              <li>
                <strong>Community</strong>
                <span>Share, discover &amp; remix</span>
              </li>
            </ul>
          </div>

          <div className="cm-home__hero-visual" aria-hidden="true">
            <div className="cm-home__hero-card cm-home__hero-card--main">
              <div className="cm-home__hero-swatch" />
              <div className="cm-home__hero-card-lines">
                <span className="cm-home__hero-line cm-home__hero-line--wide" />
                <span className="cm-home__hero-line" />
              </div>
            </div>
            <div className="cm-home__hero-badge cm-home__hero-badge--top">Shared with the community</div>
            <div className="cm-home__hero-badge cm-home__hero-badge--bottom">Added to cart</div>
          </div>
        </div>
      </section>

      <section className="cm-section cm-section--surface">
        <div className="cm-container">
          <SectionHeading
            eyebrow="Categories"
            title="Start with a product you love"
            subtitle="Browse available categories, then make a product your own."
          />
          <div className="cm-home__categories">
            {homeData.loading ? (
              <p role="status">Loading categories…</p>
            ) : homeData.errors.categories ? (
              <p role="status">{homeData.errors.categories}</p>
            ) : homeData.categories.length === 0 ? (
              <p>No product categories are available yet.</p>
            ) : homeData.categories.map((category, index) => (
              <Link
                key={category.id}
                to={`/marketplace?categoryId=${encodeURIComponent(category.id)}`}
                className={`cm-home__category cm-home__category--${categoryArtwork(category.name)?.categoryId || 'other'}`}
              >
                <span className="cm-home__category-copy">
                  <span className={`cm-home__category-icon ${CATEGORIES[index % CATEGORIES.length].accent}`}>
                    {CATEGORIES[index % CATEGORIES.length].icon}
                  </span>
                  <h3>{category.name}</h3>
                  <p>{category.description || 'Explore products in this category.'}</p>
                  <span className="cm-home__category-cta">Explore category <span aria-hidden="true">↗</span></span>
                </span>
                {categoryArtwork(category.name) && (
                  <span className="cm-home__category-art" aria-hidden="true">
                    <ProductSilhouette {...categoryArtwork(category.name)} />
                  </span>
                )}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="cm-section">
        <div className="cm-container">
          <SectionHeading
            eyebrow="Marketplace"
            title="Explore active products"
            subtitle="Browse real products from the ProductVerse catalog."
          />
          {homeData.loading ? (
            <p role="status">Loading products…</p>
          ) : homeData.errors.products ? (
            <p role="status">{homeData.errors.products}</p>
          ) : homeData.products.length === 0 ? (
            <p>No active products are available yet.</p>
          ) : (
            <div className="cm-market__grid">
              {homeData.products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="cm-section">
        <div className="cm-container">
          <SectionHeading
            eyebrow="How it works"
            title="From idea to order in four steps"
            subtitle="ProductVerse connects creation, community and commerce in one place."
          />
          <ol className="cm-home__steps">
            {STEPS.map((step) => (
              <li key={step.number} className="cm-home__step">
                <span className="cm-home__step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="cm-section cm-section--surface">
        <div className="cm-container">
          <SectionHeading
            eyebrow="Community"
            title="Made by the Community"
            subtitle="Real designs from real creators — liked, remixed and ordered by everyone."
          />
          {homeData.loading ? (
            <p role="status">Loading published designs…</p>
          ) : homeData.errors.designs ? (
            <p role="status">{homeData.errors.designs}</p>
          ) : homeData.designs.length === 0 ? (
            <p>No community designs have been published yet.</p>
          ) : (
            <div className="cm-home__designs">
              {homeData.designs.map((design) => (
                <article key={design.id} className="cm-home__design">
                  <div className="cm-home__design-thumb">
                    <DesignProductMockup design={design} loadMissingArtwork preferSavedPreview />
                  </div>
                  <div className="cm-home__design-meta">
                    <div>
                      <h3>{design.name}</h3>
                      <p>by {design.username || 'ProductVerse creator'}</p>
                    </div>
                    <span className="cm-home__design-likes">
                      <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                        <path d="M12 20.5s-7.5-4.7-7.5-10A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.9c0 5.3-7.5 10-7.5 10Z" />
                      </svg>
                      {design.likeCount}
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
          <div className="cm-home__designs-cta">
            <Button to="/community" variant="outline">
              Visit the Community
            </Button>
          </div>
        </div>
      </section>

      <section className="cm-home__cta">
        <div className="cm-container cm-home__cta-inner">
          <h2>Ready to make something yours?</h2>
          <p>
            Join ProductVerse today — design your first product, share it with the community and
            turn your creativity into something people can wear.
          </p>
          <div className="cm-home__cta-actions">
            <Button to="/register" variant="light" size="lg">
              Get Started Free
            </Button>
            <Button to="/design-studio" variant="ghost" size="lg" className="cm-home__cta-ghost">
              Open Design Studio
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

export default HomePage;
