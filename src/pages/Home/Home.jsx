import { useProducts } from '../../context/ProductContext';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { ProductCardSkeleton } from '../../components/ProductCard/ProductCardSkeleton';
import { Link } from 'react-router-dom';
import { Smartphone, Truck, RefreshCw, ArrowRight } from 'lucide-react';
import { categories } from '../../utils/categories';
import { HeroSlider } from '../../components/HeroSlider/HeroSlider';
import './Home.css';

export function Home() {
  const { products, loading } = useProducts();

  // Best sellers are the products staff marked as trending; until any are, show the newest.
  const newestFirst = [...products].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const trending = newestFirst.filter(p => p.trending);
  const bestSellers = (trending.length > 0 ? trending : newestFirst).slice(0, 8);
  // Hero rotates through the best products that have photos.
  const heroProducts = (trending.length > 0 ? trending : newestFirst).filter(p => p.image_url);
  const shown = new Set(bestSellers.map(p => p.id));
  const moreProducts = newestFirst.filter(p => !shown.has(p.id)).slice(0, 8);
  const seasonalProducts = products
    .filter(p => p.tags?.some(tag => ['summer', 'winter', 'spring', 'fall'].includes(tag)))
    .slice(0, 4);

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
        <div className="hero-inner">
          <p className="hero-kicker">Kamukunji Gateway Mall, Nairobi</p>
          <h1>Kitchenware for homes and hotels</h1>
          <p>
            Cookware, plates, knives, tea sets and more. Pay with M‑Pesa. Delivery is free.
          </p>
          <div className="hero-actions">
            <Link to="/category/cookware" className="btn-solid">Shop cookware</Link>
            <Link to="/offers" className="btn-ghost">See offers</Link>
          </div>
        </div>
        <HeroSlider products={heroProducts} />
      </section>

      <nav className="category-rail" aria-label="Shop by category">
        {categories.map(([slug, label]) => (
          <Link key={slug} to={`/category/${slug}`} className="category-pill">{label}</Link>
        ))}
      </nav>

      <section className="home-section">
        <div className="section-head">
          <h2>{trending.length > 0 ? 'Best sellers' : 'Our products'}</h2>
        </div>
        {loading ? skeletons : bestSellers.length > 0 ? grid(bestSellers) : (
          <p className="empty-note">Products are being added. Please check back soon.</p>
        )}
      </section>

      {!loading && seasonalProducts.length > 0 && (
        <section className="home-section">
          <div className="section-head">
            <h2>Season bundles</h2>
            <Link to="/season-bundling" className="section-link">
              View all <ArrowRight size={16} />
            </Link>
          </div>
          {grid(seasonalProducts)}
        </section>
      )}

      {!loading && moreProducts.length > 0 && (
        <section className="home-section">
          <div className="section-head">
            <h2>More to explore</h2>
          </div>
          {grid(moreProducts)}
        </section>
      )}

      <section className="trust-section" aria-label="Why shop with us">
        <div className="trust-item">
          <Smartphone size={22} />
          <div>
            <h3>Pay with M-Pesa</h3>
            <p>A prompt goes to your phone</p>
          </div>
        </div>
        <div className="trust-item">
          <Truck size={22} />
          <div>
            <h3>Free delivery</h3>
            <p>On every order</p>
          </div>
        </div>
        <div className="trust-item">
          <RefreshCw size={22} />
          <div>
            <h3>7-day returns</h3>
            <p>If something isn't right</p>
          </div>
        </div>
      </section>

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
