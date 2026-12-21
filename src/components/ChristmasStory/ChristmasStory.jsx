import { useEffect, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { useCurrency } from '../../context/CurrencyContext';
import { whatsappLink, christmas } from '../../config/business';
import './ChristmasStory.css';

// Small seeded random so the tree and sky are the same on every visit.
const rand = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ramp = (p, a, b) => clamp((p - a) / (b - a));

const TREE_TIERS = [
  { apex: 30, base: 140, hw: 82 },
  { apex: 90, base: 232, hw: 116 },
  { apex: 168, base: 332, hw: 146 },
];
const LIGHTS = Array.from({ length: 70 }, (_, i) => {
  const t = TREE_TIERS[Math.floor(rand(i + 1) * 3)];
  const y = t.apex + 14 + rand(i + 50) * (t.base - t.apex - 18);
  const spread = ((y - t.apex) / (t.base - t.apex)) * t.hw * 0.86;
  return { x: 150 + (rand(i + 99) * 2 - 1) * spread, y, c: i % 9 === 0 ? 'red' : i % 2 ? 'gold' : 'warm', d: (i % 7) * -0.5 };
});
const STARS = Array.from({ length: 34 }, (_, i) => ({ x: rand(i + 7) * 100, y: rand(i + 31) * 52, s: 1 + rand(i + 3) * 2, d: rand(i) * -4 }));

function Gift({ className = '', style }) {
  return <span className={`xs-gift ${className}`} style={style} aria-hidden="true" />;
}
function Bauble({ className = '', style }) {
  return <span className={`xs-bauble ${className}`} style={style} aria-hidden="true" />;
}

// A scroll-driven Christmas scene: open the gift, look down on the table, step out to the lit tree.
export function ChristmasStory({ products }) {
  const root = useRef(null);
  const { formatPrice } = useCurrency();
  const picks = useMemo(() => products.filter(p => p.image_url && p.in_stock && Number(p.stock_quantity) > 0).slice(0, 6), [products]);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    let raf = 0;
    const update = () => {
      raf = 0;
      const hdr = document.querySelector('.header')?.offsetHeight || 0;
      const r = el.getBoundingClientRect();
      const travel = r.height - (window.innerHeight - hdr);
      const p = clamp(-(r.top - hdr) / Math.max(travel, 1));
      const s = el.style;
      s.setProperty('--hdr', `${hdr}px`);
      s.setProperty('--p', p.toFixed(4));
      // Act 1: the gift box opens up and fades into the table
      s.setProperty('--a1', ramp(p, 0, 0.36).toFixed(4));
      s.setProperty('--o1', (1 - ramp(p, 0.22, 0.38)).toFixed(3));
      // Act 2: the table, seen from above, drifts and turns
      s.setProperty('--a2', ramp(p, 0.2, 0.7).toFixed(4));
      s.setProperty('--o2', (ramp(p, 0.2, 0.38) * (1 - ramp(p, 0.58, 0.72))).toFixed(3));
      // Act 3: step out to the lit tree
      s.setProperty('--a3', ramp(p, 0.6, 1).toFixed(4));
      s.setProperty('--o3', ramp(p, 0.6, 0.76).toFixed(3));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [picks.length]);

  if (picks.length < 3) return null;
  const disc = (set) => set.map((p, i) => (
    <Link key={p.id} to={`/product/${p.id}`} className={`xs-tile xs-tile-${i}`} aria-label={`${p.name}, ${formatPrice(p.price)}`}>
      <img src={p.image_url} alt="" loading="lazy" decoding="async" />
    </Link>
  ));

  return (
    <section className="xstory" ref={root} aria-labelledby="xs-title">
      <div className="xs-stage">
        {/* Act 1: flat-lay, one big gift */}
        <div className="xs-layer xs-flat">
          <div className="xs-wreath" />
          <Gift className="xs-c1" /><Gift className="xs-c2" />
          <Bauble className="xs-b1" /><Bauble className="xs-b2 red" /><Bauble className="xs-b3" />
          <div className="xs-bigbox"><i className="xs-bow" /></div>
        </div>

        {/* Act 2: the table from above */}
        <div className="xs-layer xs-table">
          <div className="xs-group">
            <div className="xs-disc xs-d1">{disc(picks.slice(0, 2))}<Gift className="xs-g1" /><Bauble className="xs-bb1 red" /></div>
            <div className="xs-disc xs-d2">{disc(picks.slice(2, 4))}<Gift className="xs-g2" /><Bauble className="xs-bb2" /></div>
            <div className="xs-disc xs-d3">{disc(picks.slice(4, 6))}<Gift className="xs-g3" /><Bauble className="xs-bb3 red" /></div>
          </div>
        </div>

        {/* Act 3: night, the lit tree, products below it */}
        <div className="xs-layer xs-night">
          {STARS.map((s, i) => <i key={i} className="xs-star" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, animationDelay: `${s.d}s` }} />)}
          <svg className="xs-tree" viewBox="0 0 300 400" aria-hidden="true">
            <defs>
              <linearGradient id="xsg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d6b43" /><stop offset="1" stopColor="#0d3b27" /></linearGradient>
              <radialGradient id="xsglow"><stop offset="0" stopColor="#ffe9a0" stopOpacity="0.55" /><stop offset="1" stopColor="#ffe9a0" stopOpacity="0" /></radialGradient>
            </defs>
            <ellipse cx="150" cy="200" rx="170" ry="210" fill="url(#xsglow)" />
            <rect x="136" y="326" width="28" height="44" fill="#4b2e1a" />
            {TREE_TIERS.map((t, i) => <polygon key={i} points={`150,${t.apex} ${150 - t.hw},${t.base} ${150 + t.hw},${t.base}`} fill="url(#xsg)" />)}
            {LIGHTS.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r="2.6" className={`xs-light ${l.c}`} style={{ animationDelay: `${l.d}s` }} />)}
            <polygon className="xs-topstar" points="150,2 156,18 173,18 159,28 164,45 150,35 136,45 141,28 127,18 144,18" />
          </svg>
          <ul className="xs-row">
            {picks.slice(0, 4).map(p => (
              <li key={p.id}><Link to={`/product/${p.id}`}><img src={p.image_url} alt={p.name} loading="lazy" decoding="async" /></Link></li>
            ))}
          </ul>
          <div className="xs-snow" />
        </div>

        {/* Words, one set per act */}
        <div className="xs-copy xs-copy-1"><p>Christmas at Cookware</p><h2 id="xs-title">Everything for the Christmas table, wrapped and ready</h2></div>
        <div className="xs-copy xs-copy-2"><p>Gifts that get used</p><h2>Tea sets, dinner sets and cutlery chosen to be given</h2></div>
        <div className="xs-copy xs-copy-3">
          <p>Set the table. Pay with M-Pesa.</p>
          <h2>Make this Christmas the one everyone gathers for</h2>
          <div className="xs-actions">
            <Link className="btn-solid xs-btn" to="/#shop">Shop the gifts</Link>
            <a className="btn-ghost xs-btn-ghost" href={whatsappLink(christmas.giftMessage)} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /> Help me choose</a>
          </div>
        </div>
      </div>
    </section>
  );
}
