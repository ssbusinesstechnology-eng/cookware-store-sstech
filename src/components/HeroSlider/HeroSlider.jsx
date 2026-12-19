import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import './HeroSlider.css';

const INTERVAL_MS = 4500;

// Rotating showcase of products for the home page hero.
export function HeroSlider({ products }) {
  const slides = products.filter(p => p.image_url).slice(0, 5);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  const count = slides.length;
  const reduceMotion = typeof window !== 'undefined'
    && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (count < 2 || paused || reduceMotion) return undefined;
    const timer = setInterval(() => setIndex(i => (i + 1) % count), INTERVAL_MS);
    return () => clearInterval(timer);
  }, [count, paused, reduceMotion]);

  if (count === 0) return null;
  const current = index % count;

  return (
    <div
      className="hero-slider"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.map((p, i) => (
        <Link
          key={p.id}
          to={`/product/${p.id}`}
          className={`hero-slide ${i === current ? 'is-active' : ''}`}
          aria-hidden={i !== current}
          tabIndex={i === current ? 0 : -1}
        >
          <img src={p.image_url} alt={p.name} loading={i === 0 ? 'eager' : 'lazy'} fetchpriority={i === 0 ? 'high' : undefined} decoding="async" />
          <span className="hero-slide-label">{p.name}</span>
        </Link>
      ))}

      {count > 1 && (
        <div className="hero-dots">
          {slides.map((p, i) => (
            <button
              key={p.id}
              type="button"
              className={i === current ? 'is-active' : ''}
              onClick={() => setIndex(i)}
              aria-label={`Show ${p.name}`}
              aria-current={i === current}
            />
          ))}
        </div>
      )}
    </div>
  );
}
