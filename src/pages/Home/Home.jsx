import { useProducts } from '../../context/ProductContext';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { ProductCardSkeleton } from '../../components/ProductCard/ProductCardSkeleton';
import { HeroSlider } from '../../components/HeroSlider/HeroSlider';
import { Link } from 'react-router-dom';
import { Smartphone, Truck, RefreshCw, ArrowRight, MessageCircle } from 'lucide-react';
import { categories } from '../../utils/categories';
import { whatsappLink } from '../../config/business';
import './Home.css';

const BULK_MESSAGE = 'Hello Cookware, I am interested in a bulk quote for my hotel, restaurant or business.';

export function Home() {
  const { products, loading } = useProducts();

  const newestFirst = [...products].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  // "Featured" = products staff marked as trending; until any are, show the newest.
  const trending = newestFirst.filter(p => p.trending);
  const featured = (trending.length > 0 ? trending : newestFirst).slice(0, 8);
  const heroProducts = featured.filter(p => p.image_url);
  const shown = new Set(featured.map(p => p.id));
  const moreProducts = newestFirst.filter(p => !shown.has(p.id)).slice(0, 8);
  const seasonalProducts = products
    .filter(p => p.tags?.some(tag => ['summer', 'winter', 'spring', 'fall'].includes(tag)))
    .slice(0, 4);

  // Shop-by-category tiles: only categories that really have products, each with a product photo.
  const categoryTiles = categories
    .map(([slug, label]) => {
      const inCategory = newestFirst.filter(p => p.category_slug === slug && p.image_url);
      return { slug, label, count: newestFirst.filter(p => p.category_slug === slug).length, image: inCategory[0]?.image_url };
    })
    .filter(t => t.count > 0);

  // A photo for the hotels block: prefer a dinner/cutlery product.
  const bulkPhoto = (newestFirst.find(p => p.category_slug === 'plates' && p.image_url)
    || newestFirst.find(p => p.image_url))?.image_url;

  const grid = (list) => (
    <div className="products-grid">
      {list.map(p => <ProductCard key={p.id} product={p} />)}
    </div>
  );

  const skeletons = (
    <div className="products-grid">
      {Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)}
    </div>
  );

  return (
    <div className="home-container">
      <section className="hero">
        <div className="hero-copy">
          <p className="hero-kicker">Kamukunji Gateway Mall, Nairobi</p>
          <h1>Beautiful kitchenware for homes and hotels</h1>
          <p className="hero-lede">
            Tea sets, dinner sets, cutlery and kitchen essentials, chosen to last. Pay with M{'\u2011'}Pesa.
          </p>
          <div className="hero-actions">
            <a href="#shop" className="btn-solid">Shop now</a>
            <Link to="/offers" className="btn-ghost">See offers</Link>
          </div>
        </div>
        <div className="hero-media">
          <HeroSlider products={heroProducts} />
        </div>
      </section>

      <section className="trust-section" aria-label="Why shop with us">
        <div className="trust-item">
          <Smartphone size={22} />
          <div><h3>Pay with M{'\u2011'}Pesa</h3><p>A prompt goes to your phone</p></div>
        </div>
        <div className="trust-item">
          <Truck size={22} />
          <div><h3>Free delivery</h3><p>On every order</p></div>
        </div>
        <div className="trust-item">
          <RefreshCw size={22} />
          <div><h3>7-day returns</h3><p>If something isn't right</p></div>
        </div>
      </section>

      {categoryTiles.length > 0 && (
        <section className="home-section" aria-labelledby="shop-by-category">
          <div className="section-head"><h2 id="shop-by-category">Shop by category</h2></div>
          <div className="category-tiles">
            {categoryTiles.map(t => (
              <Link key={t.slug} to={`/category/${t.slug}`} className="category-tile">
                {t.image && <img src={t.image} alt="" loading="lazy" />}
                <span className="category-tile-label">{t.label}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="home-section" id="shop">
        <div className="section-head">
          <h2>{trending.length > 0 ? 'Featured products' : 'New arrivals'}</h2>
        </div>
        {loading ? skeletons : featured.length > 0 ? grid(featured) : (
          <p className="empty-note">Products are being added. Please check back soon.</p>
        )}
      </section>

      <section className="split-feature" aria-labelledby="bulk-title">
        {bulkPhoto && <img src={bulkPhoto} alt="" loading="lazy" />}
        <div className="split-copy">
          <p className="hero-kicker">For hotels, restaurants and caterers</p>
          <h2 id="bulk-title">Buying in bulk?</h2>
          <p>Tell us what you need and how many. We will send you a quote for your business.</p>
          <a className="btn-solid btn-solid-dark" href={whatsappLink(BULK_MESSAGE)} target="_blank" rel="noopener noreferrer">
            <MessageCircle size={18} /> Ask for a bulk quote
          </a>
        </div>
      </section>

      {!loading && seasonalProducts.length > 0 && (
        <section className="home-section">
          <div className="section-head">
            <h2>Season bundles</h2>
            <Link to="/season-bundling" className="section-link">View all <ArrowRight size={16} /></Link>
          </div>
          {grid(seasonalProducts)}
        </section>
      )}

      {!loading && moreProducts.length > 0 && (
        <section className="home-section">
          <div className="section-head"><h2>More to explore</h2></div>
          {grid(moreProducts)}
        </section>
      )}

      <Link to="/loyalty" className="loyalty-strip">
        <div>
          <h2>Earn points on every order</h2>
          <p>See how the loyalty program works</p>
        </div>
        <ArrowRight size={22} />
      </Link>
    </div>
  );
}
