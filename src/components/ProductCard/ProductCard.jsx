import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check } from 'lucide-react';
import { categoryLabel } from '../../utils/categories';
import { useCurrency } from '../../context/CurrencyContext';
import { useCart } from '../../context/CartContext';
import './ProductCard.css';

const FALLBACK_IMAGE = '/placeholders/image-placeholder.svg';

export function ProductCard({ product }) {
  const { formatPrice } = useCurrency();
  const { addToCart } = useCart();
  const [added, setAdded] = useState(false);

  const soldOut = !product.in_stock || product.stock_quantity <= 0;
  const lowStock = !soldOut && product.stock_quantity <= (product.low_stock_threshold || 5);
  const to = `/product/${product.id}`;

  const handleImageError = (e) => {
    if (!e.target.src.endsWith(FALLBACK_IMAGE)) e.target.src = FALLBACK_IMAGE;
  };

  const handleAdd = () => {
    addToCart(product, 1);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  return (
    <div className="product-card">
      <Link to={to} className="product-image" aria-label={`View details for ${product.name}`}>
        <img src={product.image_url} alt={product.name} loading="lazy" decoding="async" width="600" height="600" onError={handleImageError} />
        <span className="product-view">View product</span>
        {soldOut && <span className="product-tag product-tag-out">Sold out</span>}
        {lowStock && <span className="product-tag product-tag-low">Only {product.stock_quantity} left</span>}
      </Link>

      <div className="product-info">
        <Link to={to} className="product-text" tabIndex={-1}>
          <span className="product-category">{categoryLabel(product.category_slug)}</span>
          <h3 className="product-name">{product.name}</h3>
        </Link>
        <div className="product-bottom">
          <p className="product-price">{formatPrice(product.price)}</p>
          {!soldOut && (
            <button
              type="button"
              className={`product-add ${added ? 'is-added' : ''}`}
              onClick={handleAdd}
              aria-label={added ? `${product.name} added to cart` : `Add ${product.name} to cart`}
            >
              {added ? <Check size={18} /> : <Plus size={18} />}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
