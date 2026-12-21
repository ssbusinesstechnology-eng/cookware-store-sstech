import { useState } from 'react';
import { useProducts } from '../../context/ProductContext';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { ProductCardSkeleton } from '../../components/ProductCard/ProductCardSkeleton';
import { HeroSlider } from '../../components/HeroSlider/HeroSlider';
import { Link } from 'react-router-dom';
import { Smartphone, Truck, RefreshCw, ArrowRight, MessageCircle } from 'lucide-react';
import { categories } from '../../utils/categories';
import { whatsappLink } from '../../config/business';
import { useReveal } from '../../utils/useReveal';
import { useParallax } from '../../utils/useParallax';
import { usePageMeta } from '../../utils/usePageMeta';
import { ChristmasStory } from '../../components/ChristmasStory/ChristmasStory';
import { isChristmas, christmas } from '../../config/business';
import { useCurrency } from '../../context/CurrencyContext';
import './Home.css';

const BULK_MESSAGE = 'Hello Cookware, I am interested in a bulk quote for my hotel, restaurant or business.';

const LIGHT_POINTS = Array.from({ length: 19 }, (_, n) => [Math.round(n * (1200 / 18)), Math.round(14 + 12 * Math.sin(n * 0.9))]);

export function Home() {
  const { products, loading } = useProducts();
  const { formatPrice } = useCurrency();
  const [tab, setTab] = useState('featured');

  const newestFirst = [...products].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  // "Featured" = products staff marked as trending; until any are, show the newest.
  const trending = newestFirst.filter(p => p.trending);
  const featured = (trending.length > 0 ? trending : newestFirst).slice(0, 6);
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

  // Shelf showcase: a "Featured" tab plus one tab per category that has products.
  const shelfProducts = (tab === 'featured' ? featured : newestFirst.filter(p => p.category_slug === tab))
    .filter(p => p.image_url)
    .slice(0, 6);

  useReveal([loading, products.length, tab]);
  useParallax([loading, products.length, tab]);
  usePageMeta({});
  const xmas = isChristmas();
  const giftPicks = (products || []).filter(p => p.image_url && p.in_stock && Number(p.stock_quantity) > 0).slice(0, 6);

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
      <section className={`hero ${xmas ? 'hero-xmas' : ''}`}>
        {xmas && (
          <div className="xmas-deco" aria-hidden="true">
            <svg className="xmas-lights" viewBox="0 0 1200 70" preserveAspectRatio="none">
              <polyline points={LIGHT_POINTS.map(([x, y]) => `${x},${y}`).join(' ')} fill="none" stroke="#8c7a52" strokeWidth="1.5" />
              {LIGHT_POINTS.map(([x, y], n) => (
                <circle key={n} cx={x} cy={y + 5} r="4.5" className={`bulb bulb-${n % 3}`} style={{ animationDelay: `${(n % 5) * -0.7}s` }} />
              ))}
            </svg>
            <span className="bauble bauble-gold" style={{ '--left': '2.4%', '--drop': '30px', '--size': '42px', '--delay': '0s' }} />
            <span className="bauble bauble-red" style={{ '--left': '46%', '--drop': '24px', '--size': '38px', '--delay': '-1.6s' }} />
            <span className="bauble bauble-gold bauble-small" style={{ '--left': '95%', '--drop': '60px', '--size': '44px', '--delay': '-3s' }} />
          </div>
        )}
        <div className="hero-copy">
          <p className="hero-kicker">{xmas ? 'Merry Christmas from Kamukunji Gateway Mall, Nairobi' : 'Kamukunji Gateway Mall, Nairobi'}</p>
          <h1>{xmas ? 'Set a Christmas table worth gathering around' : 'Beautiful kitchenware for homes and hotels'}</h1>
          <p className="hero-lede">
            {xmas
              ? 'Tea sets, dinner sets and cutlery for the table, and gifts that will be used long after the holidays. Pay with M\u2011Pesa.'
              : 'Tea sets, dinner sets, cutlery and kitchen essentials, chosen to last. Pay with M\u2011Pesa.'}
          </p>
          <div className="hero-actions">
            <a href="#shop" className="btn-solid">Shop now</a>
            <Link to="/offers" className="btn-ghost">See offers</Link>
          </div>
        </div>
        <div className="hero-media" data-depth="-0.08">
          <HeroSlider products={heroProducts} />
        </div>
      </section>

      {xmas && <ChristmasStory products={products} />}

      {xmas && giftPicks.length > 0 && (
        <section className="gifting reveal" aria-labelledby="gift-title">
          <div className="gifting-copy">
            <p className="hero-kicker">Christmas gifting</p>
            <h2 id="gift-title">Gifts for the table, the kitchen and the host</h2>
            <p>Tell us your budget and who it is for, and we will suggest a set and keep it ready for collection or delivery.</p>
            <a className="btn-solid btn-berry" href={whatsappLink(christmas.giftMessage)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> Help me choose a gift
            </a>
          </div>
          <ul className="gifting-picks">
            {giftPicks.map(p => (
              <li key={p.id} className="gift-card">
                <Link to={`/product/${p.id}`}>
                  <span className="gift-photo"><img src={p.image_url} alt={p.name} loading="lazy" decoding="async" /></span>
                  <span>{p.name}</span>
                  <em>{formatPrice(p.price)}</em>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map(n => (
            <ul key={n}>
              {categories.map(([slug, label]) => <li key={slug}>{label}</li>)}
            </ul>
          ))}
        </div>
      </div>

      <section className="trust-section reveal" aria-label="Why shop with us">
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

      <section className="home-section reveal" id="shop" aria-labelledby="shelf-title">
        <div className="section-head shelf-head">
          <h2 id="shelf-title">What's on our shelf</h2>
          <p>Pick a category to see what is in stock.</p>
        </div>

        {loading ? skeletons : products.length === 0 ? (
          <p className="empty-note">Products are being added. Please check back soon.</p>
        ) : (
          <>
            <div className="shelf-tabs" role="tablist" aria-label="Product categories">
              <button type="button" role="tab" aria-selected={tab === 'featured'}
                className={tab === 'featured' ? 'is-active' : ''} onClick={() => setTab('featured')}>
                {trending.length > 0 ? 'Featured' : 'New'}
              </button>
              {categoryTiles.map(t => (
                <button key={t.slug} type="button" role="tab" aria-selected={tab === t.slug}
                  className={tab === t.slug ? 'is-active' : ''} onClick={() => setTab(t.slug)}>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="shelf-grid" role="tabpanel">
              {shelfProducts.map((p, i) => (
                <Link key={p.id} to={`/product/${p.id}`} className="shelf-item" data-depth={[0.12, -0.1, 0.18][i % 3]}>
                  <span className="shelf-photo"><img src={p.image_url} alt={p.name} loading="lazy" /></span>
                  <span className="shelf-name">{p.name}</span>
                  <span className="shelf-price">{formatPrice(p.price)}</span>
                </Link>
              ))}
            </div>

            {tab !== 'featured' && (
              <div className="shelf-more">
                <Link to={`/category/${tab}`} className="section-link">See everything in this category <ArrowRight size={16} /></Link>
              </div>
            )}
          </>
        )}
      </section>

      <section className="split-feature reveal" aria-labelledby="bulk-title">
        {bulkPhoto && <img src={bulkPhoto} alt="" loading="lazy" />}
        <div className="split-copy">
          <p className="hero-kicker">For hotels, restaurants and caterers</p>
          <h2 id="bulk-title">Buying in bulk?</h2>
          <p>List what you need and how many. We will send you one price for the whole order.</p>
          <div className="hero-actions">
            <Link className="btn-solid btn-solid-dark" to="/trade">Open the trade desk</Link>
            <a className="btn-ghost" href={whatsappLink(BULK_MESSAGE)} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> WhatsApp us
            </a>
          </div>
        </div>
      </section>

      {!loading && seasonalProducts.length > 0 && (
        <section className="home-section reveal">
          <div className="section-head">
            <h2>Season bundles</h2>
            <Link to="/season-bundling" className="section-link">View all <ArrowRight size={16} /></Link>
          </div>
          {grid(seasonalProducts)}
        </section>
      )}

      {!loading && moreProducts.length > 0 && (
        <section className="home-section reveal">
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
