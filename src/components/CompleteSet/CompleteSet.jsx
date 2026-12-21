import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import './CompleteSet.css';

// "Complete the setup": pair the current product with items from other categories
// and add the whole selection to the cart in one tap.
export function CompleteSet({ product, products }) {
  const { addToCart } = useCart();
  const { formatPrice } = useCurrency();
  const picks = useMemo(
    () => products
      .filter(p => p.id !== product.id && p.category_slug !== product.category_slug && p.image_url && p.in_stock && Number(p.stock_quantity) > 0)
      .slice(0, 3),
    [products, product]
  );
  const [chosen, setChosen] = useState(() => new Set(picks.map(p => p.id)));
  const [added, setAdded] = useState(false);
  if (picks.length === 0) return null;

  const selected = picks.filter(p => chosen.has(p.id));
  const total = Number(product.price) + selected.reduce((s, p) => s + Number(p.price), 0);
  const toggle = (id) => setChosen(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const addAll = () => {
    addToCart(product, 1);
    selected.forEach(p => addToCart(p, 1));
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  return (
    <section className="complete-set" aria-labelledby="complete-title">
      <h2 id="complete-title">Complete the setup</h2>
      <ul>
        <li className="cs-main">
          <img src={product.image_url} alt="" width="72" height="72" />
          <span>{product.name}<em>{formatPrice(product.price)}</em></span>
        </li>
        {picks.map(p => (
          <li key={p.id} className={chosen.has(p.id) ? 'is-on' : ''}>
            <button type="button" className="cs-check" onClick={() => toggle(p.id)} aria-pressed={chosen.has(p.id)} aria-label={`Include ${p.name}`}>
              {chosen.has(p.id) && <Check size={14} />}
            </button>
            <Link to={`/product/${p.id}`}><img src={p.image_url} alt="" width="72" height="72" loading="lazy" decoding="async" /></Link>
            <span>{p.name}<em>{formatPrice(p.price)}</em></span>
          </li>
        ))}
      </ul>
      <div className="cs-total">
        <span>Together <strong>{formatPrice(total)}</strong></span>
        <button type="button" className="page-cta" onClick={addAll}>{added ? 'Added to cart' : `Add ${selected.length + 1} items to cart`}</button>
      </div>
    </section>
  );
}
